import rules from '../../modules/taimo-capture/android/src/main/assets/taimo_payment_rules.json';

import type { CapturePayload } from './capture';
import { categorize } from './categorize';
import { parseAmount } from './money';
import type { CategoryId, Cents } from './types';

/**
 * Lector universal de avisos de pago. Las reglas (apps conocidas, palabras en
 * ~25 idiomas, símbolos y códigos de moneda) están en un JSON que comparten
 * esta función y el lector nativo de Android (TaimoNotificationListener.kt),
 * para que los dos decidan lo mismo.
 */

/** Lo que guarda el lector de notificaciones de Android (sin interpretar). */
export interface RawNotification {
  package: string;
  title: string;
  text: string;
  /** ISO 8601 */
  postedAt: string;
}

/** Bancos y carteras que conocemos por nombre (en el resto de apps se exige más). */
export const PAYMENT_APPS: Record<string, string> = rules.apps;
const WALLETS = new Set(rules.wallets);
const DENY = new Set(rules.deny);
const PURCHASE = new RegExp(rules.purchase, 'iu');
const NOT_PURCHASE = new RegExp(rules.notPurchase, 'iu');
/** «tarjeta», «card»…: sueltas no prueban un pago (un anuncio dice «pide tu tarjeta»). */
const CARD_WORDS = new RegExp(rules.cardWords, 'giu');
/** Dice que ya has pagado algo (sin contar las palabras de tarjeta sueltas). */
const saysPaid = (text: string) => PURCHASE.test(text.replace(CARD_WORDS, ' '));
/** «Starbucks\n-4,50 €»: un importe en negativo es dinero que sale. */
const NEGATIVE_AMOUNT = /(?:^|[\s(])[-−](?:\p{Sc}\s?)?\d/mu;
/** Mensajes de dinero que te llega o que no son un pago: el aviso de «Paga tu parte», códigos… */
const NOT_SPENT = /mesa-pagado|te he pagado|i['’]ve paid you|paid you|\bc[oó]digo\b|\bcode\b|\bpin\b|\botp\b|contraseña/iu;
const BALANCE = new RegExp(`(${rules.balance})[^\\d]{0,25}$`, 'iu');
const CARD_HINT = new RegExp(rules.cardHint, 'iu');
/** Lo que solo pone un banco: los últimos números de la tarjeta o Apple/Google Pay. Un SMS de un amigo («he pagado la cena con la tarjeta») no lo lleva. */
const CARD_DIGITS = new RegExp(rules.cardDigits, 'iu');
/** Apps que por su nombre son de un banco o cartera aunque no estén en la lista (Ibercaja, Caja Rural, Pibank…). */
const BANK_APP = new RegExp(rules.bankApp, 'i');
/** «12,40 € en MERCADONA», «MERCADONA · 12,40 €»: en apps de banco, un comercio con importe ya es un pago. */
const MERCHANT_HINT = new RegExp(rules.merchantHint, 'mu');
const AMBIGUOUS: Record<string, string[]> = rules.ambiguous;

/**
 * Los 4 últimos dígitos de la tarjeta o cuenta, si el aviso los dice:
 * «tarjeta ***1234», «terminada en 1234», «Visa ··1234», «ending in 1234», «cuenta ES12 …5678».
 */
const CARD_END = /(?:[*•·x]{2,}\s?|(?:terminada|acabada|finalizada)\s+en\s+|ending(?:\s+in)?\s+|endet\s+auf\s+|se\s+termine\s+par\s+|\btarjeta\s+(?:n[º°.]?\s*)?|\bcard\s+|\bcuenta\s+)(\d{4})(?![.,]?\d)/iu;
export function cardEnding(text: string): string | undefined {
  return text.match(CARD_END)?.[1];
}

/** Nombre de la cuenta para «Tus cuentas»: banco o cartera y, si se sabe, los 4 últimos dígitos («BBVA ··1234»). */
export function accountName(bank: string | undefined, text: string): string | undefined {
  const name = (bank ?? '').trim().slice(0, 32);
  if (!name) return undefined;
  const end = cardEnding(text);
  return end ? `${name} ··${end}` : name;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const SYMBOLS = new Map<string, string>(rules.symbols.map(([s, c]) => [s, c]));
for (const [word, code] of [
  ['euros', 'EUR'],
  ['euro', 'EUR'],
  ['eur', 'EUR'],
  ['dólares', 'USD'],
  ['dollars', 'USD'],
  ['kronor', 'SEK'],
  ['kroner', 'NOK'],
] as const) {
  SYMBOLS.set(word, code);
}
for (const code of rules.codes) SYMBOLS.set(code, code);
const TOKEN = [...SYMBOLS.keys()].sort((a, b) => b.length - a.length).map(escape).join('|');
/** 1.234,56 · 1,234.56 · 1 234,56 · 1'234.50 · 12,5 · 12.- · 3000 */
const NUM = "(?:\\d{1,2}(?:,\\d{2})+,\\d{3}|\\d{1,3}(?:[ \\u00a0\\u202f.,'’]\\d{3})+|\\d+)(?:[.,]\\d{1,2})?(?:[.,]-)?";
const SYM_FIRST = new RegExp(`(${TOKEN})\\s?(-)?\\s?(${NUM})`, 'g');
const NUM_FIRST = new RegExp(`(-)?(${NUM})\\s?(${TOKEN})`, 'g');
const isLetter = (ch: string | undefined) => !!ch && /\p{L}/u.test(ch);

export interface Money {
  amount: Cents;
  currency: string;
  /** Texto tal cual aparece ("¥3,000", "12,40 €"). */
  raw: string;
  index: number;
}

/** "$" en México son pesos; "kr" en Noruega, coronas noruegas… */
function resolveCurrency(token: string, home: string): string {
  const options = AMBIGUOUS[token];
  if (options) return options.includes(home) ? home : options[0];
  return SYMBOLS.get(token) ?? SYMBOLS.get(token.toLowerCase()) ?? token;
}

/**
 * Todos los importes con moneda de un texto, en orden. Se saltan los saldos
 * ("Saldo disponible: 1.234 €") y los números de tarjeta ("**** 1234 EUR").
 */
export function findAllMoney(text: string, home = 'EUR'): Money[] {
  const found: Money[] = [];
  const push = (index: number, raw: string, token: string, num: string, numStart: number) => {
    const before = text[index - 1];
    const tokenStart = raw.indexOf(token) + index;
    const tokenEnd = tokenStart + token.length;
    // Los símbolos con letras ("kr", "Rs", "EUR") no pueden ir pegados a otras letras.
    if (isLetter(token[0]) && isLetter(text[tokenStart - 1])) return;
    if (isLetter(token[token.length - 1]) && isLetter(text[tokenEnd])) return;
    if (/[\d*xX•·]/.test(text[numStart - 1] ?? '')) return;
    if (/\d/.test(before ?? '')) return;
    if (BALANCE.test(text.slice(Math.max(0, index - 40), index))) return;
    const amount = parseAmount(num.replace(/[   '’]/g, '').replace(/[.,]-$/, ''));
    if (!amount) return;
    found.push({ amount, currency: resolveCurrency(token, home), raw: raw.trim(), index });
  };
  for (const m of text.matchAll(SYM_FIRST)) push(m.index!, m[0], m[1], m[3], m.index! + m[0].lastIndexOf(m[3]));
  for (const m of text.matchAll(NUM_FIRST)) push(m.index!, m[0], m[3], m[2], m.index! + m[0].indexOf(m[2]));
  return found.sort((a, b) => a.index - b.index).filter((m, i, all) => i === 0 || m.index >= all[i - 1].index + all[i - 1].raw.length);
}

export function findMoney(text: string, home = 'EUR'): Money | null {
  return findAllMoney(text, home)[0] ?? null;
}

// «Saldo disponible: 1.234,56 €», «Saldo del Pocket EUR: 27,97 €», «Available balance: €27.97».
// No vale «Saldo por debajo de 30 €» (es un aviso, no tu saldo) ni el límite de la tarjeta.
const BALANCE_LABEL = /(?:saldo|balance|kontostand|solde|beschikbaar saldo|tillgängligt saldo|saldo disponível)(?![^\n\d]{0,20}(?:por debajo|below|under|bajo|low|m[ií]nimo|minimum|insuficiente|insufficient))[^\d\n€$£+−.!?-]{0,28}/giu;

/** El saldo que trae el aviso, en céntimos (negativo si está en números rojos). null si no lo trae. */
export function findBalance(text: string, home = 'EUR'): { amount: Cents; currency: string } | null {
  for (const m of text.matchAll(BALANCE_LABEL)) {
    const rest = text.slice(m.index! + m[0].length, m.index! + m[0].length + 24);
    // «Nuevo saldo: 0,00 €»: un cero no es un importe para findAllMoney.
    const zero = rest.match(/^\s*[-−]?\s*0(?:[.,]0{1,2})?\s*(€|eur\b)/iu);
    if (zero) return { amount: 0, currency: 'EUR' };
    const money = findAllMoney(rest, home)[0];
    if (!money || money.index > 3) continue;
    const negative = /^\s*[-−]/.test(rest);
    return { amount: negative ? -money.amount : money.amount, currency: money.currency };
  }
  return null;
}

// "en MERCADONA", "at Starbucks", "chez Carrefour", "bei REWE", "presso Esselunga", "em Pingo Doce", "bij Albert Heijn"…
const AT_MERCHANT =
  /(?:^|\s)(?:en|at|chez|bei|presso|em|bij|hos|w|u|в|στο|στην|to VPA|towards|merchant:?|info:?)\s+([^\n,;·|]+?)(?=\s+(?:con|coa|cunha|amb|com|with|avec|mit|on|am|op|på|dnia|el día|using|via\s+(?:apple|google|samsung|garmin|fitbit|paypal|nfc)|por|para|par|per|pour|für|for|was|is|in|has|have|using|del|from|kl|um|à|à las|a las|at \d)\b|\s+(?:el|le|il|on|am|op|em|o|den|der|the|du|del|de)\s+\d|\s+\d|\s*[,;·|]|\.(?=\s|$)|\s*$)/gimu;
// "Starbucks · 4,50 €" / "MERCADONA - 12,40 €"
const DASH_MERCHANT = /^([^\n·|]+?)\s*[·|–-]\s*(?=\S*\d)/mu;
// Bizum y recibos: "… a Lucía", "… de ENDESA", "… to Pret" (con mayúscula, para no coger "de 12 €").
const TO_MERCHANT = /(?:^|\s)(?:a|de|to|from|à|an|von)\s+(\p{Lu}[\p{L}\d&'’.\- ]{1,40}?)\s*(?=[.,;:!\n]|\s+(?:con|coa|amb|por|vía|via|with|using|by)\b|$)/gmu;
// Euskera: «EROSKI-n», «BAR TXIKI-an» (el comercio en mayúsculas con la terminación «-n»).
const BASQUE_MERCHANT = /(?:^|\s)(\p{Lu}[\p{Lu}\d&'’. ]{1,40}?)-(?:n|an|en|ean)(?=[\s.,;:!]|$)/gu;
// «Destinatario: Lucía», «Beneficiario: ENDESA», «Recipient: Tom».
const LABEL_MERCHANT = /(?:destinatari[oa]|beneficiari[oa]|comercio|recipient|payee|empfänger|bénéficiaire)\s*:\s*([^\n.,;]{2,40})/iu;
/** «terminada en 1234 en BAR PEPE»: si un trozo no vale, se prueba con lo que va tras el último «en». */
const LAST_AT = /\s+(?:en|at|chez|bei|presso|em|bij)\s+/iu;

const BIZUM = /\bbizum\b/i;

// «en tu cuenta», «en el extranjero», «on your card»: no son el comercio.
const NOT_NAME = /^(?:(?:tu|su|mi|your|my|la|el|the)\s+)?(?:cuenta|tarjeta|account|card|extranjero|abroad|m[oó]vil|app|banco|bank)\b/iu;
const isName = (c: string | undefined): boolean =>
  !!c && c.length >= 2 && /\p{L}/u.test(c) && !NOT_NAME.test(c.trim()) && !CARD_HINT.test(c) && !PURCHASE.test(c) && !findMoney(c);

/** «cuenta:   MERCADONA» → «MERCADONA»; «MERCADONA:» → «MERCADONA»; «Mercadona (ES)» → «Mercadona». */
function cleanName(c: string | undefined): string | undefined {
  if (!c) return c;
  const afterLabel = c.includes(':') ? c.slice(c.lastIndexOf(':') + 1) : c;
  const out = tidyName(afterLabel.trim() ? afterLabel : c);
  // «el extranjero:   (23»: si detrás de «:» no queda nada, vale lo de delante.
  return out || tidyName(c.includes(':') ? c.slice(0, c.lastIndexOf(':')) : c) || undefined;
}

function tidyName(c: string): string {
  return c
    // «en PRET A MANGER»: la preposición que se ha colado delante no es del nombre.
    .replace(/^\s*(?:en|at|chez|bei|presso|em|bij)\s+(?=\p{Lu})/u, '')
    .replace(/\s*\((?:[A-Z]{2,3})\)\s*$/u, '')
    // «AMAZON.COM (23,10 €)»: el importe convertido entre paréntesis no es parte del nombre.
    .replace(/\s*\(\s*[\d\p{Sc}][^)]*\)?\s*$/u, '')
    // «Apple ⚒️», «Mercadona 🛒»: los emojis que pone el banco (Revolut) no son del nombre.
    .replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{200D}\u{20E3}]+/gu, ' ')
    .replace(/[\s:;,.\-–·|]+$/u, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function firstName(re: RegExp, s: string): string | null {
  const matches = re.global ? [...s.matchAll(re)] : [s.match(re)];
  for (const m of matches) {
    const candidate = cleanName(m?.[1]?.trim());
    if (candidate && isName(candidate)) return candidate.slice(0, 48);
    const last = candidate?.split(LAST_AT).pop()?.trim();
    if (last && last !== candidate && isName(last)) return last.slice(0, 48);
  }
  return null;
}

/** Saca el comercio de frases típicas en muchos idiomas; si no, el título del aviso. */
function extractMerchant(title: string, text: string, raw: string): string | null {
  const original = `${title}\n${text}`;
  const full = original.replace(raw, ' ');
  const found = firstName(AT_MERCHANT, full) ?? firstName(DASH_MERCHANT, original);
  if (found) return found;
  const at = original.indexOf(raw);
  if (at >= 0) {
    // «Compra 9,40 € BM SUPERMERCADOS»: el comercio justo detrás del importe.
    const after = original.slice(at + raw.length).match(/^\s*(?:(?:EUR|USD|GBP|CHF)\b\s*)?(?:[-–·|:]\s*)?(?!(?:EUR|USD|GBP|CHF)\b)(\p{Lu}[\p{L}\d&'’.\- ]{1,40}?)\s*(?=[.,;:!\n]|$)/u)?.[1]?.trim();
    if (after && isName(after)) return after.slice(0, 48);
    // «Operación con tarjeta: MERCADONA 12,40 €»: el comercio justo antes del importe, tras «:».
    const before = original.slice(0, at).match(/:\s*(\p{Lu}[\p{L}\d&'’.\- ]{1,40}?)\s*[,·-]?\s*$/u)?.[1]?.trim();
    if (before && isName(before)) return before.slice(0, 48);
  }
  // «a Lucía», «de ENDESA»: solo en el texto (el título suele ser el banco, «Caja de Ingenieros»).
  const to = firstName(LABEL_MERCHANT, text) ?? firstName(TO_MERCHANT, text.replace(raw, ' ')) ?? firstName(BASQUE_MERCHANT, text);
  if (to) return to;
  // En Google Wallet el título suele ser el comercio y el texto el importe.
  const t = title.trim();
  if (t && !findMoney(t) && !PURCHASE.test(t) && !CARD_HINT.test(t)) return t.slice(0, 48);
  return null;
}

export interface ParseOptions {
  learned?: Record<string, CategoryId>;
  /** Tu moneda: resuelve "$" o "kr" y es la moneda por defecto. */
  home?: string;
  /** Nombre a usar si el aviso no dice el comercio. */
  defaultMerchant?: string;
  /** Apps que el usuario ha pedido ignorar. */
  ignored?: string[];
}

/**
 * Fecha que trae el propio aviso («Compra del 31/12 a las 23:50»). Solo se usa si
 * es de un día anterior a cuando llegó el aviso y como mucho de 7 días antes: así
 * una compra del 31 de diciembre avisada el 1 de enero cuenta en diciembre.
 * (`findDate` es para texto pegado a mano: pide el año y no mira la hora.)
 */
export function noticeDate(text: string, postedAt: string): string {
  const arrived = new Date(postedAt);
  if (Number.isNaN(arrived.getTime())) return postedAt;
  const m = text.match(/(?:^|[\s(])(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}|\d{2}))?(?![\d/,.-])(?:,?\s+(?:a las\s+|at\s+)?(\d{1,2})[:.h](\d{2}))?/);
  if (!m) return postedAt;
  const day = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return postedAt;
  const yearOf = (y: string | undefined) => (y ? (y.length === 2 ? 2000 + Number(y) : Number(y)) : arrived.getFullYear());
  let when = new Date(yearOf(m[3]), month - 1, day, m[4] ? Number(m[4]) : 12, m[5] ? Number(m[5]) : 0);
  // «31/12» leído el 1 de enero es del año anterior.
  if (!m[3] && when.getTime() > arrived.getTime() + 86_400_000) when = new Date(when.getFullYear() - 1, month - 1, day, when.getHours(), when.getMinutes());
  if (when.getDate() !== day) return postedAt;
  const sameDay = when.getFullYear() === arrived.getFullYear() && when.getMonth() === arrived.getMonth() && when.getDate() === arrived.getDate();
  const ageDays = (arrived.getTime() - when.getTime()) / 86_400_000;
  if (sameDay || ageDays < 0 || ageDays > 7) return postedAt;
  return when.toISOString();
}

/**
 * Convierte una notificación de pago de cualquier banco, cartera o SMS del
 * mundo en un gasto, o null si no es un pago con tarjeta. En las apps que
 * conocemos basta con el importe y una palabra de pago; en cualquier otra
 * (incluidos los SMS del banco) se exige además una pista de tarjeta o cuenta.
 */
export function parsePaymentNotification(n: RawNotification, opts: ParseOptions = {}): (CapturePayload & { currency: string }) | null {
  if (DENY.has(n.package) || opts.ignored?.includes(n.package)) return null;
  const full = `${n.title}\n${n.text}`;
  if (NOT_PURCHASE.test(full)) return null;
  const money = findMoney(full, opts.home);
  if (!money) return null;
  const known = n.package in PAYMENT_APPS || BANK_APP.test(n.package);
  if (known) {
    if (!WALLETS.has(n.package) && !saysPaid(full) && !MERCHANT_HINT.test(full) && !NEGATIVE_AMOUNT.test(full)) return null;
  } else if (!PURCHASE.test(full) || !CARD_HINT.test(full) || !(CARD_DIGITS.test(full) || MERCHANT_HINT.test(full))) {
    // Cualquier otra app (los SMS del banco): palabra de pago, tarjeta y algo que solo pone un banco.
    return null;
  }
  const merchant = extractMerchant(n.title, n.text, money.raw) ?? opts.defaultMerchant ?? 'Card payment';
  return {
    amount: money.amount,
    currency: money.currency,
    merchant,
    card: PAYMENT_APPS[n.package] ?? (n.title.trim().slice(0, 32) || undefined),
    category: categorize(merchant, opts.learned ?? {}),
    source: 'notificacion',
    date: noticeDate(full, n.postedAt),
    app: n.package,
    account: accountName(PAYMENT_APPS[n.package] ?? n.title, full),
    ...balanceOf(full, opts.home),
    ...(BIZUM.test(full) ? { bizum: true } : {}),
  };
}

/**
 * Fecha escrita en el aviso («el 13/10/2026», «on 2026-10-13», «13.10.26»), como
 * 'YYYY-MM-DD'. Se lee día/mes/año (como en casi todo el mundo) salvo que el
 * segundo número no pueda ser un mes. Fechas imposibles o muy en el futuro: nada.
 */
export function findDate(text: string, now = new Date()): string | null {
  const pad = (n: number) => String(n).padStart(2, '0');
  const valid = (y: number, m: number, d: number) => {
    const date = new Date(Date.UTC(y, m - 1, d));
    if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
    // Un pago no puede ser de dentro de más de un día (ni de hace más de 2 años).
    const ms = date.getTime() - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    if (ms > 86_400_000 || ms < -2 * 366 * 86_400_000) return null;
    return `${y}-${pad(m)}-${pad(d)}`;
  };
  const iso = /(?:^|[^\d])(\d{4})-(\d{1,2})-(\d{1,2})(?![\d])/.exec(text);
  if (iso) {
    const r = valid(Number(iso[1]), Number(iso[2]), Number(iso[3]));
    if (r) return r;
  }
  for (const m of text.matchAll(/(?:^|[^\d.,])(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?![\d])/g)) {
    let [a, b] = [Number(m[1]), Number(m[2])];
    const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    if (b > 12 && a <= 12) [a, b] = [b, a];
    const r = valid(y, b, a);
    if (r) return r;
  }
  return null;
}

/**
 * Texto pegado por el usuario (el aviso del banco, un SMS, un correo): como lo
 * pega a propósito, basta con encontrar un importe. Si además parece un pago
 * con tarjeta, se saca también el comercio y la categoría.
 */
export function parsePastedPayment(
  text: string,
  opts: ParseOptions & { now?: Date } = {},
): { amount: number; currency: string; merchant: string | null; category?: CategoryId; date?: string } | null {
  const clean = text.trim().slice(0, 600);
  if (!clean) return null;
  // La fecha del aviso, si la dice (si no, el gasto queda con la de hoy).
  const date = findDate(clean, opts.now) ?? undefined;
  const strict = parsePaymentNotification({ package: 'clipboard', title: '', text: clean, postedAt: new Date().toISOString() }, { ...opts, defaultMerchant: '' });
  if (strict) return { amount: strict.amount, currency: strict.currency, merchant: strict.merchant || null, category: strict.category, date };
  // Sin pinta de pago: si es dinero que te llega (devolución, Bizum recibido, nómina…) o un código, no es un gasto.
  if (NOT_PURCHASE.test(clean) || NOT_SPENT.test(clean)) return null;
  const money = findMoney(clean, opts.home);
  if (!money) return null;
  const [first, ...rest] = clean.split('\n');
  const merchant = extractMerchant(first, rest.join('\n'), money.raw);
  return { amount: money.amount, currency: money.currency, merchant, category: merchant ? categorize(merchant, opts.learned ?? {}) : undefined, date };
}

/**
 * iPhone (iOS 27+): aviso del banco que llega por la automatización de Atajos
 * «Cuando recibo una notificación de [app del banco]» → «Registrar aviso del
 * banco en Taimo». Como el usuario eligió esa app, basta con que parezca un
 * pago (no exige pista de tarjeta), pero se descartan ingresos, Bizum
 * recibidos, códigos y saldos igual que al pegar un aviso.
 */
export function parseBankNotice(
  text: string,
  app: string,
  opts: ParseOptions & { now?: Date; postedAt?: string } = {},
): (CapturePayload & { currency: string }) | null {
  // Llega solo, sin que nadie lo elija: tiene que decir que ya has pagado.
  // Un anuncio («La recompensa de 70 € te espera») no es un pago.
  if (!saysPaid(text) && !MERCHANT_HINT.test(text) && !NEGATIVE_AMOUNT.test(text)) return null;
  const r = parsePastedPayment(text, opts);
  if (!r) return null;
  const bank = app.trim().slice(0, 32);
  // «Has pagado 9,99 € a Netflix» / «You paid £5 to Pret»: el comercio va tras «a»/«to» (con mayúscula).
  const toWhom = r.merchant ? null : text.match(/\b(?:a|to)\s+(\p{Lu}[\p{L}\d&'’.\- ]{1,40}?)\s*(?:[.,;:!\n]|$)/u)?.[1];
  const found = r.merchant ?? toWhom ?? null;
  const merchant = found ? tidyMerchant(found) : opts.defaultMerchant ?? 'Card payment';
  return {
    amount: r.amount,
    currency: r.currency,
    merchant,
    card: bank || undefined,
    category: r.category ?? categorize(merchant, opts.learned ?? {}),
    source: 'notificacion',
    date: noticeDate(text, opts.postedAt ?? (opts.now ?? new Date()).toISOString()),
    app: bank ? `ios:${bank}` : undefined,
    account: accountName(bank, text),
    ...balanceOf(text, opts.home),
    ...(BIZUM.test(text) ? { bizum: true } : {}),
  };
}

/** Solo el saldo en tu moneda (en otra no se puede comparar con nada). */
function balanceOf(text: string, home = 'EUR'): { balance?: Cents } {
  const b = findBalance(text, home);
  return b && b.currency === home && Math.abs(b.amount) <= 100_000_000 ? { balance: b.amount } : {};
}

/**
 * El comercio tal como se pegó, pero sin gritar: «BURGER KING» → «Burger King».
 * Si ya viene con mayúsculas y minúsculas («McDonald's»), se deja igual.
 */
export function tidyMerchant(name: string): string {
  const s = name.trim();
  if (/\p{Ll}/u.test(s) || !/\p{Lu}/u.test(s)) return s;
  return s.toLowerCase().replace(/(^|[\s\-/&.(])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}
