import { describe, expect, it } from 'vitest';

import { donationRefund, findMoneyBack, foundTotal, taxYear } from '../src/domain/moneyback';
import type { Expense } from '../src/domain/types';

const e = (merchant: string, amount: number, date: string, category: Expense['category'] = 'otros', note?: string): Expense =>
  ({ id: `${merchant}-${date}-${amount}`, merchant, amount, date: `${date}T10:00:00`, category, currency: 'EUR', source: 'manual', ...(note ? { note } : {}) }) as Expense;

describe('Cazador de la Renta', () => {
  it('Hacienda devuelve 80 % de los primeros 250 € y 40 % del resto', () => {
    expect(donationRefund(10000)).toBe(8000);
    expect(donationRefund(25000)).toBe(20000);
    expect(donationRefund(35000)).toBe(24000);
  });

  it('de enero a junio cuenta el año anterior; de julio en adelante, el actual', () => {
    expect(taxYear(new Date(2027, 3, 10))).toBe(2026);
    expect(taxYear(new Date(2026, 11, 14))).toBe(2026);
  });

  const today = new Date(2026, 11, 14);
  const expenses = [
    e('Cruz Roja', 5000, '2026-03-01'),
    e('UNICEF', 3000, '2026-09-01'),
    e('Escuela Infantil Los Peques', 25000, '2026-10-01'),
    e('Basic-Fit', 2999, '2026-10-02'),
    e('Basic-Fit', 2999, '2026-11-02'),
    e('Transferencia', 75000, '2026-11-01', 'casa', 'Alquiler piso'),
    e('Mercadona', 8000, '2026-11-03', 'super'),
    e('Cruz Roja', 9000, '2025-05-01'),
  ];

  it('encuentra donativos, guardería, deporte y alquiler del año; no el súper ni otros años', () => {
    const items = findMoneyBack({ expenses }, today, { spain: true });
    const byKind = Object.fromEntries(items.map((m) => [m.kind, m]));
    expect(byKind.taxDonation.paid).toBe(8000);
    expect(byKind.taxDonation.amount).toBe(6400);
    expect(byKind.taxNursery.paid).toBe(25000);
    expect(byKind.taxSport.paid).toBe(5998);
    expect(byKind.taxRent.paid).toBe(75000);
    expect(byKind.taxSchool).toBeUndefined();
    expect(items.every((m) => m.year === undefined || m.year === 2026)).toBe(true);
    // Solo los donativos suman como dinero encontrado (el resto depende de la comunidad).
    expect(foundTotal(items)).toBe(6400);
  });

  it('fuera de España no sale nada de la Renta', () => {
    expect(findMoneyBack({ expenses }, today).filter((m) => m.kind.startsWith('tax'))).toEqual([]);
  });

  it('el alquiler solo cuenta en la carpeta Casa (un «alquiler de coche» no)', () => {
    const items = findMoneyBack({ expenses: [e('Alquiler de coches Sixt', 20000, '2026-08-01', 'transporte')] }, today, { spain: true });
    expect(items.find((m) => m.kind === 'taxRent')).toBeUndefined();
  });
});

import { monthSummary } from '../src/domain/budget';

describe('Resumen del mes con carpetas propias', () => {
  it('un gasto en una carpeta creada por ti suma bien (antes daba NaN)', () => {
    const today = new Date(2026, 11, 14);
    const s = monthSummary(
      { expenses: [e('Basic-Fit', 3500, '2026-12-02', 'f_gimnasio' as Expense['category']), e('Mercadona', 1000, '2026-12-03', 'super')], groups: [], budgets: { super: 10000 } } as never,
      today,
    );
    expect(s.spent).toBe(4500);
    expect(s.remaining).toBe(5500);
  });
});
