import { normalizeMerchant } from './categorize';
import { detectSubscriptions, nextCharge } from './insights';
import { accountName, findBalance } from './notifications';
import type { AppState, Cents } from './types';

/**
 * «En Revolut tienes 27,97 € y el día 20 te cobran Netflix (13,99 €) y Claude (21,78 €)».
 * Solo con lo que Taimo ya sabe: el último saldo que dijo un aviso del banco y los
 * cobros fijos que salen de esa misma cuenta. Para que el pago no falle por saldo.
 */
export interface LowBalance {
  id: string;
  account: string;
  balance: Cents;
  due: Cents;
  /** Primer cobro que no cabe (ISO). */
  date: string;
  names: string[];
}

const DAY = 86_400_000;
/** Un saldo de hace más de 3 días ya no dice nada. */
const FRESH_DAYS = 3;
/** Se mira lo que se cobra en los próximos 5 días. */
const AHEAD_DAYS = 5;

export function lowBalances(state: Pick<AppState, 'expenses' | 'accounts' | 'checkedTransfers'>, today: Date = new Date()): LowBalance[] {
  const subs = detectSubscriptions(state.expenses, today);
  if (!subs.length) return [];
  // La cuenta de cada suscripción: la del último pago de ese comercio.
  const accountOf = new Map<string, string>();
  for (const e of [...state.expenses].sort((a, b) => a.date.localeCompare(b.date))) {
    if (e.account && !e.groupId) accountOf.set(normalizeMerchant(e.merchant), e.account);
  }
  const done = new Set(state.checkedTransfers ?? []);
  const out: LowBalance[] = [];
  for (const [account, info] of Object.entries(state.accounts ?? {})) {
    const b = info?.balance;
    if (!b || !Number.isInteger(b.amount)) continue;
    const seen = new Date(b.date).getTime();
    if (Number.isNaN(seen) || today.getTime() - seen > FRESH_DAYS * DAY) continue;
    const coming = subs
      .filter((s) => accountOf.get(normalizeMerchant(s.merchant)) === account)
      .map((s) => ({ s, when: nextCharge(s, today) }))
      // Lo que ya se cobró después del saldo no cuenta; lo que viene en 5 días, sí.
      .filter(({ when }) => when.getTime() > seen && when.getTime() - today.getTime() <= AHEAD_DAYS * DAY)
      .sort((a, b) => a.when.getTime() - b.when.getTime());
    let left = b.amount;
    let first: Date | null = null;
    for (const { s, when } of coming) {
      left -= s.monthly;
      if (left < 0 && !first) first = when;
    }
    if (!first) continue;
    const day = first.toISOString().slice(0, 10);
    const id = `low-${account}-${day}`;
    if (done.has(id)) continue;
    out.push({ id, account, balance: b.amount, due: coming.reduce((sum, c) => sum + c.s.monthly, 0), date: first.toISOString(), names: coming.map((c) => c.s.merchant) });
  }
  return out;
}

/**
 * Nuevo saldo de una cuenta tras un aviso que no es un pago (nómina, Bizum
 * recibido, cajero). Si el aviso dice el saldo, ese; si no, el último conocido
 * más (o menos) el importe. La cuenta del aviso («BBVA») vale para la única
 * tarjeta de ese banco que conoces («BBVA ··1234»).
 */
export function balanceAfter(
  accounts: AppState['accounts'],
  bank: string | undefined,
  text: string,
  delta: Cents,
  date: string,
  home = 'EUR',
): { account: string; amount: Cents } | null {
  const name = accountName(bank, text);
  if (!name) return null;
  let account: string | undefined = accounts?.[name] ? name : undefined;
  if (!account) {
    const same = Object.keys(accounts ?? {}).filter((k) => k === name || k.toLowerCase().startsWith(`${name.toLowerCase()} ··`));
    if (same.length === 1) account = same[0];
  }
  const said = findBalance(text, home);
  if (said && said.currency === home) return { account: account ?? name, amount: said.amount };
  const prev = account ? accounts?.[account]?.balance : undefined;
  if (!account || !prev) return null;
  // Más viejo que el saldo que ya sabes, o el mismo aviso repetido (el Atajo se dispara dos veces): no se toca.
  if (new Date(date).getTime() - new Date(prev.date).getTime() < 10 * 60_000) return null;
  return { account, amount: prev.amount + delta };
}
