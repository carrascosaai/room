import { categorize, normalizeMerchant } from './categorize';
import { isCategoryId } from './categories';
import { parseAmount } from './money';
import { findMoney, parseBankNotice } from './notifications';
import { parseTopUp, topUpKey, topUpLabel } from './topup';
import type { CategoryId, Cents, Expense, ExpenseSource } from './types';

/**
 * Datos que llegan desde fuera de la app: un Atajo de iOS con el disparador
 * "Transacción" de Wallet abre `taimo://capture?amount=…&merchant=…&card=…`.
 * En Android, más adelante, el lector de notificaciones enviará lo mismo.
 */
export interface CapturePayload {
  amount: Cents;
  merchant: string;
  card?: string;
  category: CategoryId;
  source: ExpenseSource;
  date: string;
  /** Moneda del pago (si no es la tuya, se convierte al guardarlo). */
  currency?: string;
  /** App de Android que avisó del pago. */
  app?: string;
  /** Cuenta o tarjeta del pago («BBVA ··1234»): sirve para saber si es tuya, a medias o de la empresa. */
  account?: string;
  /** El aviso era de un Bizum enviado (dinero a una persona, no a una tienda). */
  bizum?: boolean;
  /** Saldo de la cuenta que trae el aviso, en tu moneda (negativo: números rojos). */
  balance?: Cents;
  /** Recarga de tu propia cuenta (Revolut, N26…): dinero que cambia de sitio, no un gasto. */
  topUp?: boolean;
  /** Destino de la recarga («revolut», «card»…). */
  topUpKey?: string;
}

/**
 * Pagar con la tarjeta de un banco para meter dinero en otra cuenta tuya (Revolut, N26,
 * Wise…) no es gastar: el gasto llega cuando pagas desde esa cuenta.
 */
const TOP_UP = /^(?:revolut|wise|transferwise|n26|bunq|monzo|starling|bnext|vivid(?: money)?|monese|skrill|neteller|paysera|wirex|lydia|sumeria|trade republic|myinvestor|indexa(?: capital)?|binance|coinbase|bit2me)(?![\p{L}])/iu;

export function isOwnTopUp(merchant: string): boolean {
  return TOP_UP.test(merchant.trim());
}

type Params = Record<string, string | string[] | undefined>;

/** Límites para lo que llega por el enlace `taimo://capture` (lo puede abrir cualquiera). */
export const CAPTURE_MAX_MERCHANT = 48;
export const CAPTURE_MAX_CARD = 32;
const CAPTURE_MAX_AMOUNT_TEXT = 40;
const CAPTURE_MAX_NOTICE = 600;
/** 1.000.000,00 en céntimos (el mismo tope que el servidor de grupos). */
export const CAPTURE_MAX_AMOUNT = 100_000_000;

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export function parseCaptureParams(
  params: Params,
  learned: Record<string, CategoryId> = {},
  now: Date = new Date(),
  defaultMerchant = 'Card payment',
  home = 'EUR',
): CapturePayload | null {
  // iPhone (iOS 27+): el Atajo «Cuando recibo una notificación de [banco]» manda el texto del aviso tal cual.
  const notice = first(params.text);
  if (notice !== undefined && first(params.amount) === undefined) {
    if (notice.length > CAPTURE_MAX_NOTICE) return null;
    const r = parseBankNotice(notice, first(params.app) ?? '', { learned, home, now, defaultMerchant });
    // «Has recargado 50 € en tu tarjeta», «Compra en REVOLUT»: dinero a otra cuenta tuya.
    const tu = r ? null : parseTopUp({ text: notice }, '', home);
    if (tu) return { topUp: true, topUpKey: tu.key, amount: tu.amount, merchant: tu.key === 'card' ? defaultMerchant : topUpLabel(tu.key), category: 'otros', source: 'notificacion', date: now.toISOString(), card: first(params.app)?.trim().slice(0, CAPTURE_MAX_CARD) || undefined };
    if (!r || r.amount <= 0 || r.amount > CAPTURE_MAX_AMOUNT) return null;
    return { amount: r.amount, merchant: r.merchant.slice(0, CAPTURE_MAX_MERCHANT), card: r.card, category: r.category, source: 'notificacion', date: now.toISOString(), currency: r.currency, account: r.account, ...(r.balance !== undefined ? { balance: r.balance } : {}), ...(r.bizum ? { bizum: true } : {}) };
  }
  // Wallet manda el importe ya formateado en la moneda del pago: "¥3,000", "$12.34", "12,34 €".
  const rawAmount = first(params.amount) ?? '';
  const money = findMoney(rawAmount, home);
  if (rawAmount.length > CAPTURE_MAX_AMOUNT_TEXT) return null;
  const amount = money?.amount ?? parseAmount(rawAmount);
  // Cualquier app o web puede abrir el enlace: solo importes positivos y razonables.
  if (amount === null || !Number.isFinite(amount) || amount <= 0 || amount > CAPTURE_MAX_AMOUNT) return null;
  const currencyParam = first(params.currency)?.trim().toUpperCase();
  const merchant = (first(params.merchant) ?? '').trim().slice(0, CAPTURE_MAX_MERCHANT).trim() || defaultMerchant;
  const requested = first(params.category);
  const sourceParam = first(params.source);
  return {
    ...(isOwnTopUp(merchant) ? { topUp: true, topUpKey: topUpKey(merchant) ?? merchant.toLowerCase() } : {}),
    amount,
    merchant,
    card: first(params.card)?.trim().slice(0, CAPTURE_MAX_CARD).trim() || undefined,
    category: isCategoryId(requested) ? requested : categorize(merchant, learned),
    source: sourceParam === 'notificacion' ? 'notificacion' : 'applepay',
    date: now.toISOString(),
    currency: currencyParam && /^[A-Z]{3}$/.test(currencyParam) ? currencyParam : money?.currency ?? home,
  };
}

/**
 * Qué es cada cosa que deja el módulo nativo en la cola de pendientes:
 * - Android (lector de notificaciones): `{ package, title, text, postedAt }`.
 * - iPhone, Siri «Apunta en Taimo…»: `{ text, date, source: 'siri' }`.
 * - iPhone, Atajo de Wallet: `{ amount, merchant, card, date, source: 'applepay' }`.
 * - iPhone (iOS 27+), aviso del banco por Atajos: `{ text, app, date, source: 'banknotice' }`.
 * Ojo: las notificaciones de Android también traen `text`, así que no basta con
 * mirar esa clave; lo que las distingue es `package`.
 */
export function pendingKind(item: Record<string, unknown>, platform: string): 'notification' | 'siri' | 'wallet' | 'banknotice' | 'incoming' | 'cash' | 'salary' | 'topup' {
  if (item.kind === 'incoming') return 'incoming';
  if (item.kind === 'salary') return 'salary';
  if (item.kind === 'cash') return 'cash';
  if (item.kind === 'topup') return 'topup';
  if (typeof item.package === 'string' && item.package !== '') return 'notification';
  if (item.source === 'banknotice' && typeof item.text === 'string') return 'banknotice';
  if (item.source === 'siri' && typeof item.text === 'string') return 'siri';
  return platform === 'android' ? 'notification' : 'wallet';
}

/** Ventana para considerar que dos capturas iguales son el mismo pago. */
const DUPLICATE_WINDOW_MS = 3 * 60 * 1000;
/**
 * El aviso del banco puede llegar bastante después que el de Google Wallet o
 * Apple Pay (a veces 20-30 minutos). Si vienen de apps distintas, se miran más
 * minutos: un mismo importe en dos apps distintas casi seguro es el mismo pago.
 */
const CROSS_APP_WINDOW_MS = 45 * 60 * 1000;
const WALLET_APPS = new Set(['com.google.android.apps.walletnfcrel', 'com.samsung.android.spay']);
const isWallet = (app: string | undefined, source: string | undefined) => source === 'applepay' || (!!app && WALLET_APPS.has(app));

/**
 * El mismo pago puede llegar dos veces: el Atajo que se dispara doble, o en
 * Android el aviso de Google Wallet y el del banco a la vez (con el comercio
 * escrito distinto). Mismo importe en pocos minutos y comercio parecido, o
 * ambos automáticos, es el mismo pago.
 */
/** Gasto a mano y aviso del banco del mismo pago: hasta este rato entre uno y otro. */
const MANUAL_THEN_AUTO_MS = 10 * 60_000;

export function findDuplicate(expenses: Expense[], payload: CapturePayload): Expense | undefined {
  const t = new Date(payload.date).getTime();
  const a = normalizeMerchant(payload.merchant);
  return expenses.find((e) => {
    const sameAmount = e.original && payload.currency && e.original.currency === payload.currency ? e.original.amount === payload.amount : e.amount === payload.amount;
    if (!sameAmount) return false;
    const gap = Math.abs(new Date(e.date).getTime() - t);
    const bothAuto = e.source !== 'manual' && e.source !== 'csv' && e.source !== 'fijo';
    const b = normalizeMerchant(e.merchant);
    const similar = a === b || (a.length >= 3 && b.includes(a)) || (b.length >= 3 && a.includes(b));
    // Wallet + banco del mismo pago: mismo importe, apps distintas y poco rato, si el comercio
    // se parece o uno de los dos es la cartera (que a veces escribe el comercio distinto).
    if (bothAuto && e.app !== payload.app && gap < CROSS_APP_WINDOW_MS && (similar || isWallet(e.app, e.source) || isWallet(payload.app, payload.source))) return true;
    // Lo apuntaste a mano al pagar («Compra») y luego llega el aviso del banco («MERCADONA»):
    // mismo importe exacto y pocos minutos, es el mismo pago aunque el nombre no se parezca.
    if (e.source === 'manual' && !e.groupId && gap < MANUAL_THEN_AUTO_MS) return true;
    if (gap >= DUPLICATE_WINDOW_MS) return false;
    return similar || bothAuto;
  });
}
