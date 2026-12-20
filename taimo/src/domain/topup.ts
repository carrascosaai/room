import rules from '../../modules/taimo-capture/android/src/main/assets/taimo_payment_rules.json';

import { findMoney, noticeDate } from './notifications';
import type { Cents, Expense } from './types';

/**
 * Pasar dinero a otra cuenta o tarjeta tuya (Fernando, 20-12-2026: BBVA → tarjeta
 * digital → recarga de Revolut). Si Taimo también apunta lo que pagas desde esa
 * cuenta, la recarga no es un gasto (se contaría dos veces). Si no (la tarjeta es
 * de tu hijo, o Revolut no está en este móvil), la recarga sí es el gasto.
 * Se pregunta una vez por cada destino y se recuerda.
 */
export type TopUpChoice = 'track' | 'spend';

export interface PendingTopUp {
  id: string;
  amount: Cents;
  /** Destino: «revolut», «n26»… o «card» (tu tarjeta digital, prepago o virtual). */
  key: string;
  date: string;
  /** Banco del que sale (para la cuenta y para ignorar la app). */
  app?: string;
  /** Nombre tal cual llegó (Apple Pay: «Trade Republic»), si no es una marca conocida. */
  name?: string;
}

export const MAX_TOPUPS = 20;

const TOP_UP = new RegExp(rules.topUp, 'iu');

/** Marcas a las que se recarga, con su nombre bonito. */
const BRANDS: [RegExp, string][] = [
  [/^(?:revolut)/i, 'Revolut'],
  [/^(?:transfer)?wise/i, 'Wise'],
  [/^n26/i, 'N26'],
  [/^bunq/i, 'bunq'],
  [/^monzo/i, 'Monzo'],
  [/^starling/i, 'Starling'],
  [/^bnext/i, 'Bnext'],
  [/^vivid/i, 'Vivid'],
  [/^monese/i, 'Monese'],
  [/^skrill/i, 'Skrill'],
  [/^neteller/i, 'Neteller'],
  [/^paysera/i, 'Paysera'],
  [/^wirex/i, 'Wirex'],
  [/^lydia/i, 'Lydia'],
  [/^sumeria/i, 'Sumeria'],
];

/** Destino de la recarga a partir de un nombre («REVOLUT**4321*» → «revolut»), o null. */
export function topUpKey(name: string): string | null {
  const n = name.trim();
  for (const [re, label] of BRANDS) if (re.test(n) && !/^\p{L}/u.test(n.replace(re, '').slice(0, 1))) return label.toLowerCase();
  return null;
}

/** Nombre para enseñar («Revolut»); `card` se traduce aparte («tu otra tarjeta»). */
export function topUpLabel(key: string, name?: string): string {
  return BRANDS.find(([, label]) => label.toLowerCase() === key)?.[1] ?? name ?? key;
}

/** Apple Pay a «Revolut»: la recarga con su destino. */
export function topUpFromMerchant(merchant: string, amount: Cents, date: string, id: string): PendingTopUp {
  const key = topUpKey(merchant);
  return { id, amount, date, key: key ?? merchant.trim().toLowerCase(), ...(key ? {} : { name: merchant.trim() }) };
}

/** Aviso del banco de una recarga a otra cuenta o tarjeta tuya, o null. */
export function parseTopUp(item: { title?: string; text?: string; postedAt?: string }, id: string, home = 'EUR'): PendingTopUp | null {
  const full = `${item.title ?? ''}\n${item.text ?? ''}`;
  if (!TOP_UP.test(full)) return null;
  const money = findMoney(full, home);
  if (!money || money.amount <= 0 || money.currency !== home) return null;
  const brand = full.match(/\b(?:en|at)\s+([\p{L}\d]+)/giu)?.map((m) => topUpKey(m.replace(/^\S+\s+/u, ''))).find(Boolean);
  return {
    id,
    amount: money.amount,
    key: brand ?? 'card',
    date: noticeDate(full, item.postedAt ?? new Date().toISOString()),
  };
}

/** ¿Hay pagos apuntados desde ese destino en este móvil? (para proponer «Sí, apunta cada pago»). */
export function seesPaymentsFrom(expenses: Expense[], key: string): boolean {
  if (key === 'card') return false;
  const label = topUpLabel(key).toLowerCase();
  return expenses.some((e) => (e.app ?? '').toLowerCase().includes(key) || (e.account ?? '').toLowerCase().startsWith(label));
}

/** Qué hacer con una recarga según lo que respondiste para ese destino. */
export function topUpDecision(rules: Record<string, { choice: TopUpChoice }> | undefined, key: string): TopUpChoice | 'ask' {
  return rules?.[key]?.choice ?? 'ask';
}

/** La recarga apuntada como gasto (cuando eliges que lo sea). */
export function topUpExpense(t: PendingTopUp, label: string): Expense {
  return { id: t.id, amount: t.amount, merchant: label, category: 'otros', date: t.date, source: 'notificacion', ...(t.app ? { app: t.app } : {}) };
}
