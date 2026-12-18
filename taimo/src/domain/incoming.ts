import rules from '../../modules/taimo-capture/android/src/main/assets/taimo_payment_rules.json';

import { normalizeMerchant } from './categorize';
import { balances, suggestTransfers } from './groups';
import { findAllMoney, findMoney } from './notifications';
import type { AppState, Cents, Expense, Group, Member } from './types';

/**
 * Bizum que te mandan («Has recibido un Bizum de 25 € de LAURA GARCIA»). No son
 * gastos: sirven para marcar como pagada la deuda de esa persona en un grupo.
 * Solo se guarda el importe, el nombre y la fecha, y se borran a los 30 días.
 */
export interface IncomingTransfer {
  id: string;
  amount: Cents;
  from: string;
  date: string;
  /** Llegó por Bizum (si no, p. ej. por Revolut). */
  bizum?: boolean;
  /** Es una devolución de una tienda (`from` es la tienda). */
  refund?: boolean;
}

const INCOMING = new RegExp(rules.incoming, 'iu');
const KEEP_DAYS = 30;
const ASK_DAYS = 14;
export const MAX_INCOMING = 30;

/** «… de LAURA GARCIA», «LAURA te ha enviado…», «Ordenante: Laura». */
const FROM_LABEL = /(?:ordenante|remitente|emisor|enviado por|from|paid by|\bby)\s*:?\s*(\p{L}[\p{L} .'’-]{1,40}?)\s*(?=[.,;:!\n(]|$)/iu;
const FROM_DE = /\bde\s+(\p{Lu}[\p{L} .'’-]{1,40}?)\s*(?=[.,;:!\n(]|\s+(?:por|con|concepto|via|vía)\b|$)/u;
const FROM_START = /(?:^|\n)\s*(\p{Lu}[\p{L} .'’-]{1,40}?)\s+(?:te\s+ha(?:n)?\s+(?:enviado|mandado|hecho)|sent you)/u;

const REFUND = new RegExp(rules.refund, 'iu');
const REFUND_ALL = new RegExp(rules.refund, 'giu');
const REFUND_NOT = new RegExp(rules.refundNot, 'iu');
/** La tienda: «en ZARA», «de Amazon», «from Amazon», «comercio: ZARA». */
const SHOP_AFTER = /(?:^|[\s:])(?:en|de|from|by|at|comercio:?)\s+(\p{Lu}[\p{L}\d&.'’-]*(?:[ ]+(?:\p{Lu}|\d)[\p{L}\d&.'’-]*){0,3})/u;
/** Si no lo dice así, la primera palabra en mayúsculas («+29,99 € AMAZON EU»). */
const SHOP_CAPS = /(?:^|[\s:])(\p{Lu}[\p{Lu}\d&.'’-]+(?:[ ]+[\p{Lu}\d&.'’-]+){0,3})(?=[\s.,;:!]|$)/u;

/** «Devolución de 29,99 € en ZARA»: dinero que te devuelve una tienda. null si no lo es. */
export function parseRefund(raw: { title?: string; text?: string; postedAt?: string }, id: string, home = 'EUR'): IncomingTransfer | null {
  const full = `${raw.title ?? ''}\n${raw.text ?? ''}`;
  if (!REFUND.test(full) || REFUND_NOT.test(full)) return null;
  const money = findMoney(full, home);
  if (!money || money.currency !== home || money.amount <= 0 || money.amount > 10_000_000) return null;
  const clean = (s: string) => s.replace(money.raw, ' ').replace(REFUND_ALL, ' ').replace(/[·•*.]{1,4}\s?\d{3,4}\b/g, ' ').replace(/[+−-]\s/g, ' ');
  const title = (raw.title ?? '').trim().toLowerCase();
  const pick = (s: string) => {
    const before = s.match(/(?:^|\n)\s*(\p{Lu}[\p{L}\d&.'’-]*(?:[ ]+\p{Lu}[\p{L}\d&.'’-]*){0,3})\s+te\s+ha(?:n)?\s+devuelto/u)?.[1];
    if (before) return before;
    for (const re of [SHOP_AFTER, SHOP_CAPS]) {
      const m = clean(s).match(re)?.[1]?.trim();
      if (m && m.toLowerCase() !== title && !/^(?:eur|usd|gbp|tarjeta|cuenta|card)$/i.test(m)) return m;
    }
    return '';
  };
  const from = pick(raw.text ?? '') || pick(full);
  if (!from) return null;
  const date = raw.postedAt && !Number.isNaN(new Date(raw.postedAt).getTime()) ? raw.postedAt : new Date().toISOString();
  return { id, amount: money.amount, from: from.replace(/[.\s]+$/, '').slice(0, 40), date, refund: true };
}

/** Lee un aviso de Bizum o transferencia recibida (o una devolución de una tienda). null si no lo es o no dice quién lo manda. */
export function parseIncoming(raw: { title?: string; text?: string; postedAt?: string }, id: string, home = 'EUR'): IncomingTransfer | null {
  const refund = parseRefund(raw, id, home);
  if (refund) return refund;
  const full = `${raw.title ?? ''}\n${raw.text ?? ''}`;
  if (!INCOMING.test(full)) return null;
  const money = findMoney(full);
  if (!money || money.amount <= 0 || money.amount > 100_000_000) return null;
  const rest = full.replace(money.raw, ' ');
  const from = (rest.match(FROM_LABEL)?.[1] ?? rest.match(FROM_START)?.[1] ?? rest.match(FROM_DE)?.[1] ?? '').trim();
  if (!from || /\bbizum\b/i.test(from)) return null;
  const date = raw.postedAt && !Number.isNaN(new Date(raw.postedAt).getTime()) ? raw.postedAt : new Date().toISOString();
  return { id, amount: money.amount, from: from.slice(0, 40), date, ...(/\bbizum\b/i.test(full) ? { bizum: true } : {}) };
}

/** Añade uno nuevo (sin repetir) y borra los viejos. */
export function addIncoming(list: IncomingTransfer[] | undefined, item: IncomingTransfer, now = new Date()): IncomingTransfer[] {
  const since = now.getTime() - KEEP_DAYS * 86_400_000;
  const same = (a: IncomingTransfer) => a.amount === item.amount && a.from === item.from && Math.abs(new Date(a.date).getTime() - new Date(item.date).getTime()) < 10 * 60_000;
  const kept = (list ?? []).filter((a) => new Date(a.date).getTime() >= since && !same(a));
  return [...kept, item].slice(-MAX_INCOMING);
}

const words = (s: string) => normalizeMerchant(s).split(' ').filter((w) => w.length >= 2);

/** ¿El nombre del Bizum es este miembro? «LAURA GARCIA» ↔ «Laura»; «Laura G.» ↔ «LAURA GARCIA LOPEZ». */
export function sameName(bizumName: string, member: string): boolean {
  const a = words(bizumName);
  const b = words(member);
  if (!a.length || !b.length || a[0] !== b[0]) return false;
  // Con más de una palabra en los dos, la segunda tiene que encajar (o ser la inicial).
  if (a.length > 1 && b.length > 1) return a[1].startsWith(b[1]) || b[1].startsWith(a[1]);
  return true;
}

export interface IncomingMatch {
  incoming: IncomingTransfer;
  group: Group;
  member: Member;
  me: Member;
  /** Lo que se marca como pagado: lo recibido, sin pasar de lo que te debía. */
  amount: Cents;
}

/**
 * El primer Bizum recibido (de las últimas 2 semanas, sin contestar) que encaja
 * con alguien de un grupo que te debe dinero. Si el nombre encaja con dos
 * personas distintas, no se adivina.
 */
export function incomingMatch(state: AppState, now = new Date()): IncomingMatch | null {
  const since = now.getTime() - ASK_DAYS * 86_400_000;
  const done = new Set(state.checkedTransfers ?? []);
  for (const inc of [...(state.incoming ?? [])].reverse()) {
    if (inc.refund || done.has(inc.id) || new Date(inc.date).getTime() < since) continue;
    const found: IncomingMatch[] = [];
    for (const group of state.groups) {
      const me = group.members.find((m) => m.isMe);
      if (!me) continue;
      const owed = suggestTransfers(balances(group, state.expenses, state.settlements)).filter((t) => t.to === me.id);
      for (const t of owed) {
        const member = group.members.find((m) => m.id === t.from);
        if (member && sameName(inc.from, member.name)) found.push({ incoming: inc, group, member, me, amount: Math.min(inc.amount, t.amount) });
      }
    }
    const people = new Set(found.map((f) => normalizeMerchant(f.member.name)));
    if (found.length && people.size === 1) {
      // Si te debe en varios grupos, el que tenga una deuda igual a lo recibido; si no, el primero.
      return found.find((f) => f.amount === f.incoming.amount && f.amount > 0) ?? found[0];
    }
  }
  return null;
}

export interface RefundMatch {
  refund: IncomingTransfer;
  expense: Expense;
}

/** ¿Es la misma tienda? «AMAZON EU» ↔ «Amazon», «ZARA ESPAÑA» ↔ «Zara». */
function sameShop(a: string, b: string): boolean {
  const x = words(a);
  const y = words(b);
  if (!x.length || !y.length) return false;
  if (x[0] === y[0]) return true;
  const long = (w: string) => w.length >= 4;
  return (long(y[0]) && x.includes(y[0])) || (long(x[0]) && y.includes(x[0]));
}

/**
 * La primera devolución de una tienda (últimas 2 semanas, sin contestar) que
 * encaja con un gasto tuyo en esa tienda de los 120 días anteriores, por lo
 * menos igual de grande. Si hay uno con el mismo importe, ese.
 */
export function refundMatch(state: AppState, now = new Date()): RefundMatch | null {
  const since = now.getTime() - ASK_DAYS * 86_400_000;
  const done = new Set(state.checkedTransfers ?? []);
  for (const inc of [...(state.incoming ?? [])].reverse()) {
    const t = new Date(inc.date).getTime();
    if (!inc.refund || done.has(inc.id) || Number.isNaN(t) || t < since) continue;
    const fits = state.expenses.filter((e) => {
      const d = new Date(e.date).getTime();
      return !e.groupId && !e.original && !e.items?.length && e.amount >= inc.amount && d <= t + 86_400_000 && d >= t - 120 * 86_400_000 && sameShop(e.merchant, inc.from);
    });
    const newest = (list: Expense[]) => [...list].sort((a, b) => b.date.localeCompare(a.date))[0];
    const expense = newest(fits.filter((e) => e.amount === inc.amount)) ?? newest(fits);
    if (expense) return { refund: inc, expense };
  }
  return null;
}

const ATM = new RegExp(rules.atm, 'iu');
const ATM_NOT = new RegExp(rules.atmNot, 'iu');

/** «Retirada de efectivo de 50,00 € en cajero»: lo que has sacado (va al monedero). null si no lo es. */
/** Lo que va justo antes de un importe que es la comisión («Comisión: 2,00 €», «fee of €2»). */
const FEE_BEFORE = /(?<!\bsin )(?<!\bno )(?<!\bwithout )(?:comisi[oó]n|commission|\bfee\b|geb[uü]hr|gastos)[^\d\n]{0,45}$/iu;

/** Separa lo sacado del cajero y la comisión (si el aviso la dice). */
function atmAmounts(raw: { title?: string; text?: string }, home: string): { amount: Cents; fee: Cents } | null {
  const full = `${raw.title ?? ''}\n${raw.text ?? ''}`;
  if (!ATM.test(full) || ATM_NOT.test(full)) return null;
  let amount = 0;
  let fee = 0;
  for (const m of findAllMoney(full, home)) {
    // Solo en tu moneda: lo sacado en otro país no cabe en tu monedero sin convertir.
    if (m.currency !== home || m.amount <= 0 || m.amount > 10_000_000) continue;
    if (FEE_BEFORE.test(full.slice(Math.max(0, m.index - 60), m.index))) fee ||= m.amount;
    else amount ||= m.amount;
  }
  return amount || fee ? { amount, fee } : null;
}

/** «Retirada de efectivo de 50,00 € en cajero»: lo que has sacado (va al monedero). null si no lo es. */
export function parseCashWithdrawal(raw: { title?: string; text?: string; postedAt?: string }, home = 'EUR'): { amount: Cents; date: string } | null {
  const got = atmAmounts(raw, home);
  if (!got?.amount) return null;
  const date = raw.postedAt && !Number.isNaN(new Date(raw.postedAt).getTime()) ? raw.postedAt : new Date().toISOString();
  return { amount: got.amount, date };
}

/** La comisión del cajero («Comisión: 2,00 €»), que sí es un gasto. 0 si el aviso no la dice. */
export function atmFee(raw: { title?: string; text?: string }, home = 'EUR'): Cents {
  return atmAmounts(raw, home)?.fee ?? 0;
}

const SALARY = new RegExp(rules.salary, 'iu');
const SALARY_NOT = new RegExp(rules.salaryNot, 'iu');

/** La nómina que te ha llegado: solo importe y fecha. No es un gasto. */
export interface Salary {
  amount: Cents;
  date: string;
}

/** Lee un aviso de nómina recibida («Has recibido tu nómina de 1.850,00 €»). null si no lo es o es publicidad. */
export function parseSalary(raw: { title?: string; text?: string; postedAt?: string }, home = 'EUR'): Salary | null {
  const full = `${raw.title ?? ''}\n${raw.text ?? ''}`;
  if (!SALARY.test(full) || SALARY_NOT.test(full)) return null;
  const money = findMoney(full, home);
  if (!money || money.currency !== home || money.amount <= 0 || money.amount > 10_000_000) return null;
  const date = raw.postedAt && !Number.isNaN(new Date(raw.postedAt).getTime()) ? raw.postedAt : new Date().toISOString();
  return { amount: money.amount, date };
}

/** Días que se enseña «desde la nómina» (después ya no tiene sentido). */
export const SALARY_DAYS = 40;

/** Lo que llevas gastado desde que cobraste (null si no hay nómina reciente). */
export function sinceSalary(salary: Salary | undefined, spentSince: (fromIso: string) => Cents, now: Date = new Date()): { date: string; spent: Cents; left: Cents } | null {
  if (!salary) return null;
  const t = new Date(salary.date).getTime();
  if (Number.isNaN(t) || t > now.getTime() + 3_600_000 || now.getTime() - t > SALARY_DAYS * 86_400_000) return null;
  const spent = spentSince(salary.date);
  return { date: salary.date, spent, left: salary.amount - spent };
}
