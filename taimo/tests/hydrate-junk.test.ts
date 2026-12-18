import { describe, expect, it } from 'vitest';

import { knownAccounts, monthSummary, ownerTotals } from '../src/domain/budget';
import { initialState, reducer } from '../src/store/store';

// Datos guardados rotos (copia antigua, almacenamiento dañado): la app tiene que abrir igual.
const JUNK: unknown[] = [
  null, 1, 'x', [], {}, { expenses: null }, { expenses: [null, 1, 'a', {}] },
  { expenses: [{ id: 'a', amount: 'x', date: 'bad', category: 'nope', merchant: null }] },
  { expenses: [{ id: 'a', amount: 1e20, date: '2026-12-01', category: 'super', merchant: 'M', whose: 'evil', account: 5 }] },
  { profile: null, budgets: 'x', groups: [{}], accounts: { a: { whose: 'bad' } }, folders: [{ id: 1 }] },
  { groups: [{ id: 'g', members: null }], expenses: [{ id: 'e', amount: 100, date: '2026-12-01', category: 'super', merchant: 'M', groupId: 'g', shares: null }] },
];

describe('datos guardados rotos', () => {
  it.each(JUNK.map((j) => [JSON.stringify(j)?.slice(0, 60), j]))('abre sin fallar: %s', (_, j) => {
    const s = reducer(initialState, { type: 'hydrate', state: j as never });
    expect(() => {
      monthSummary(s, new Date('2026-12-10'));
      ownerTotals(s.expenses, '2026-12');
      knownAccounts(s);
    }).not.toThrow();
    for (const e of s.expenses) {
      expect(Number.isFinite(e.amount)).toBe(true);
      expect(Number.isNaN(new Date(e.date).getTime())).toBe(false);
      expect(e.whose === undefined || e.whose === 'half' || e.whose === 'work').toBe(true);
    }
  });
  it('un gasto bueno al lado de uno roto se conserva', () => {
    const s = reducer(initialState, { type: 'hydrate', state: { expenses: [null, { id: 'b', amount: 1240, date: '2026-12-01T10:00:00Z', category: 'super', merchant: 'Deza', source: 'manual' }] } as never });
    expect(s.expenses).toHaveLength(1);
    expect(s.expenses[0].merchant).toBe('Deza');
  });
});
