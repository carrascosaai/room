import { describe, expect, it } from 'vitest';
import { lowBalances } from '../src/domain/lowBalance';
import type { Expense } from '../src/domain/types';

let n = 0;
const sub = (merchant: string, amount: number, date: string, account = 'Revolut'): Expense => ({ id: `l${++n}`, amount, merchant, category: 'suscripciones', date, source: 'notificacion', account });
const today = new Date('2026-12-18T12:00:00');
// Netflix el 20 y Claude el 21 de cada mes, desde Revolut.
const expenses = [
  sub('Netflix', 1399, '2026-10-20T09:00:00'), sub('Netflix', 1399, '2026-11-20T09:00:00'),
  sub('Claude', 2178, '2026-10-21T09:00:00'), sub('Claude', 2178, '2026-11-21T09:00:00'),
  sub('Spotify', 1099, '2026-10-20T09:00:00', 'BBVA ··1234'), sub('Spotify', 1099, '2026-11-20T09:00:00', 'BBVA ··1234'),
];

describe('Saldo que no llega para los cobros que vienen', () => {
  it('avisa si el saldo de la cuenta no llega para sus cobros de los próximos días', () => {
    const r = lowBalances({ expenses, accounts: { Revolut: { balance: { amount: 2797, date: '2026-12-18T07:23:00' } } } }, today);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ account: 'Revolut', balance: 2797, due: 3577, names: ['Netflix', 'Claude'] });
    expect(r[0].date.slice(0, 10)).toBe('2026-12-21');
  });

  it('no avisa si llega, si el saldo es viejo o si ya lo has visto', () => {
    expect(lowBalances({ expenses, accounts: { Revolut: { balance: { amount: 10000, date: '2026-12-18T07:23:00' } } } }, today)).toEqual([]);
    expect(lowBalances({ expenses, accounts: { Revolut: { balance: { amount: 100, date: '2026-12-10T07:23:00' } } } }, today)).toEqual([]);
    const id = lowBalances({ expenses, accounts: { Revolut: { balance: { amount: 2797, date: '2026-12-18T07:23:00' } } } }, today)[0].id;
    expect(lowBalances({ expenses, accounts: { Revolut: { balance: { amount: 2797, date: '2026-12-18T07:23:00' } } }, checkedTransfers: [id] }, today)).toEqual([]);
  });

  it('solo cuenta los cobros de esa cuenta', () => {
    // BBVA solo tiene Spotify (10,99 €) y le quedan 20 €: llega.
    expect(lowBalances({ expenses, accounts: { 'BBVA ··1234': { balance: { amount: 2000, date: '2026-12-18T07:23:00' } } } }, today)).toEqual([]);
  });
});
