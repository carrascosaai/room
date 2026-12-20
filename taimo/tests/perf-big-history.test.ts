import { expect, it } from 'vitest';
import { initialState, reducer } from '../src/store/store';
import type { AppState, Expense, CategoryId } from '../src/domain/types';
import { monthForecast, categoryTrend, detectSubscriptions, suggestBudgets, monthRecap } from '../src/domain/insights';
import { findMoneyBack } from '../src/domain/moneyback';
import { periodStats } from '../src/domain/stats';
import { safeToSpendToday } from '../src/domain/today';
import { monthSummary, knownAccounts, rolloverCarry } from '../src/domain/budget';
import { reviewQueue } from '../src/domain/review';
import { smallHabits, achievements, monthHeatmap } from '../src/domain/habits';
import { upcomingCharges } from '../src/domain/calendar';
import { lowBalances } from '../src/domain/lowBalance';
import { yearRecap } from '../src/domain/yearRecap';
import { CATEGORIES } from '../src/domain/categories';

const merchants = ['MERCADONA', 'CARREFOUR', 'NETFLIX', 'REPSOL', 'ZARA', 'BAR PEPE', 'METRO MADRID', 'AMAZON', 'SPOTIFY', 'FARMACIA LOPEZ', 'RENFE', 'GLOVO'];
function big(n: number): AppState {
  const now = new Date('2026-12-20T12:00:00Z').getTime();
  const expenses: Expense[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(now - Math.floor((i / n) * 3 * 365 * 864e5));
    const m = merchants[i % merchants.length];
    expenses.push({ id: 'e' + i, amount: 100 + ((i * 37) % 9000), merchant: m, category: CATEGORIES[i % CATEGORIES.length].id as CategoryId, date: d.toISOString(), source: i % 3 ? 'notificacion' : 'manual', app: i % 2 ? 'com.bbva.bbvacontigo' : undefined, account: i % 2 ? 'BBVA ··1234' : undefined, updatedAt: d.toISOString() } as Expense);
  }
  return { ...initialState, onboarded: true, expenses, budgets: { super: 40000, comer: 20000 } as AppState['budgets'] };
}
// Historial enorme (20.000 pagos en 3 años): nada debe tardar tanto que se note.
// Límite muy holgado (en local todo va por debajo de 80 ms) para que CI no falle por máquinas lentas.
it('con 20.000 pagos todo responde rápido', () => {
  const s = big(20000);
  const today = new Date('2026-12-20T12:00:00Z');
  const slow: string[] = [];
  const t = (name: string, f: () => unknown) => { const a = performance.now(); f(); const ms = performance.now() - a; if (ms > 2000) slow.push(`${name}: ${ms.toFixed(0)} ms`); };
  t('monthForecast', () => monthForecast(s as never, today));
  t('categoryTrend', () => categoryTrend(s as never, today));
  t('detectSubscriptions', () => detectSubscriptions(s.expenses, today));
  t('suggestBudgets', () => suggestBudgets(s as never, today));
  t('monthRecap', () => monthRecap(s as never, today, today));
  t('findMoneyBack', () => findMoneyBack(s, today));
  t('periodStats', () => (periodStats as any)(s, 'month', today));
  t('safeToSpendToday', () => safeToSpendToday(s as never, today));
  t('monthSummary', () => monthSummary(s as never, today));
  t('rolloverCarry', () => rolloverCarry(s as never, today));
  t('knownAccounts', () => knownAccounts(s));
  t('reviewQueue', () => reviewQueue(s.expenses, today));
  t('smallHabits', () => smallHabits(s as never, today));
  t('achievements', () => achievements(s, today));
  t('monthHeatmap', () => monthHeatmap(s as never, today));
  t('upcomingCharges', () => (upcomingCharges as any)(s, today));
  t('lowBalances', () => lowBalances(s, today));
  t('yearRecap', () => yearRecap(s as never, 2026, today));
  t('reducer addExpense', () => reducer(s, { type: 'addExpense', expense: { id: 'x', amount: 500, merchant: 'MERCADONA', category: 'super', date: today.toISOString(), source: 'notificacion', updatedAt: today.toISOString() } } as never));
  t('reducer 50 adds', () => { let st = s; for (let i = 0; i < 50; i++) st = reducer(st, { type: 'addExpense', expense: { id: 'y' + i, amount: 500 + i, merchant: 'LIDL', category: 'super', date: today.toISOString(), source: 'manual', updatedAt: today.toISOString() } } as never); });
  expect(slow).toEqual([]);
  // Lo guardado no debe pasar de unos 6 MB con 20.000 pagos.
  expect(JSON.stringify(s).length).toBeLessThan(6_000_000);
}, 120000);
