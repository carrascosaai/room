import { describe, expect, it } from 'vitest';
import { findMoneyBack, transitPass } from '../src/domain/moneyback';
import type { Expense } from '../src/domain/types';

const today = new Date('2026-12-18T12:00:00');
const rides = (merchant: string, n: number, amount = 170): Expense[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${merchant}${i}`, merchant, amount, category: 'transporte', date: new Date(2026, 11, 18 - (i % 28), 8).toISOString(), source: 'notificacion' }));

describe('Muchos billetes sueltos', () => {
  it('sugiere mirar un abono', () => {
    const r = transitPass([...rides('METRO DE MADRID', 18), ...rides('EMT MADRID', 6, 150)], today);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ kind: 'transitPass', id: 'pass-2026-12', count: 24, amount: 18 * 170 + 6 * 150, merchant: 'METRO DE MADRID' });
    expect(findMoneyBack({ expenses: rides('TMB BARCELONA', 25, 255) }, today).some((m) => m.kind === 'transitPass')).toBe(true);
  });

  it('pocos viajes, billetes caros, taxis o gimnasios: nada', () => {
    expect(transitPass(rides('METRO DE MADRID', 12), today)).toHaveLength(0);
    expect(transitPass(rides('RENFE AVE', 25, 4500), today)).toHaveLength(0);
    expect(transitPass(rides('TAXI MADRID', 25, 900), today)).toHaveLength(0);
    expect(transitPass(rides('METROPOLITAN GYM', 25), today)).toHaveLength(0);
  });
});
