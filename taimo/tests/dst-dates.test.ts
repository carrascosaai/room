/**
 * Cambio de hora en España (29-03-2026: día de 23 h; 25-10-2026: día de 25 h)
 * e importes raros. Las pruebas corren con la hora de Madrid.
 */
process.env.TZ = 'Europe/Madrid';

import { describe, expect, it } from 'vitest';

import { addDays, dayCount, daysBetween } from '../src/domain/dates';
import { parseAmount } from '../src/domain/money';
import { monthKey } from '../src/domain/budget';

describe('días de reloj con cambio de hora (Madrid)', () => {
  it('la zona horaria de la prueba es la de Madrid', () => {
    expect(new Date('2026-07-01T12:00:00Z').getTimezoneOffset()).toBe(-120);
    expect(new Date('2026-01-01T12:00:00Z').getTimezoneOffset()).toBe(-60);
  });

  it('el día del cambio de primavera cuenta como un día', () => {
    expect(daysBetween(new Date(2026, 2, 29), new Date(2026, 2, 30))).toBe(1);
    expect(addDays(new Date(2026, 2, 29), 1).getDate()).toBe(30);
    expect(addDays(new Date(2026, 2, 30, 0, 30), -1).getDate()).toBe(29);
  });

  it('octubre entero son 31 días, no 32 (tiene un día de 25 h)', () => {
    expect(dayCount(new Date(2026, 9, 1), new Date(2026, 10, 1))).toBe(31);
    expect(dayCount(new Date(2026, 2, 1), new Date(2026, 3, 1))).toBe(31);
  });

  it('un pago a las 23:30 del 31 de diciembre es de diciembre', () => {
    expect(monthKey('2026-12-31T22:30:00Z')).toBe('2026-12');
    expect(monthKey('2026-12-31T23:30:00Z')).toBe('2027-01');
  });
});

describe('importes raros', () => {
  it('solo cuenta el primer número', () => {
    expect(parseAmount('12,50 € (antes 15,00 €)')).toBe(1250);
    expect(parseAmount('Total: 8,90 EUR, propina 1,00')).toBe(890);
  });

  it('miles con espacio, espacio fino, punto o apóstrofo', () => {
    expect(parseAmount('1 234,56')).toBe(123456);
    expect(parseAmount('1\u00a0234,56 €')).toBe(123456);
    expect(parseAmount('1\u202f234,56 €')).toBe(123456);
    expect(parseAmount("1'234.50")).toBe(123450);
    expect(parseAmount('1.234.567,89')).toBe(123456789);
  });

  it('decimales sin cero delante y céntimos', () => {
    expect(parseAmount(',99')).toBe(99);
    expect(parseAmount('.5')).toBe(50);
    expect(parseAmount('0,01')).toBe(1);
  });

  it('cantidades absurdas no se apuntan', () => {
    expect(parseAmount('99999999999999999999')).toBeNull();
    expect(parseAmount(1e12)).toBeNull();
    expect(parseAmount('999.999.999,99')).toBe(99999999999);
  });

  it('sin número, nada', () => {
    expect(parseAmount('gratis')).toBeNull();
    expect(parseAmount('')).toBeNull();
    expect(parseAmount(Number.NaN)).toBeNull();
  });
});

import { periodStats } from '../src/domain/stats';
import { dailyStreak, evaluateChallenge } from '../src/domain/challenges';
import type { Expense } from '../src/domain/types';

const exp = (id: string, local: Date, amount = 1000): Expense =>
  ({ id, amount, merchant: 'BAR', category: 'comer', date: local.toISOString(), source: 'manual', updatedAt: local.toISOString() }) as Expense;

describe('las cuentas de la app con cambio de hora', () => {
  it('la media diaria de octubre divide entre 31 días', () => {
    const s = { expenses: [exp('a', new Date(2026, 9, 10, 12), 3100)], groups: [] };
    const st = periodStats(s, 'month', new Date(2026, 9, 15), new Date(2026, 11, 1));
    expect(st.days).toBe(31);
  });

  it('reto «3 días sin gastar» que cruza el cambio de primavera', () => {
    // Del 28 al 31 de marzo; solo se gasta el 30 a las 00:30 (justo después del día de 23 h).
    const s = { expenses: [exp('a', new Date(2026, 2, 30, 0, 30))], groups: [] };
    const r = evaluateChallenge({ id: 'c', kind: 'noSpendDays', start: '2026-03-28', days: 4 }, s, new Date(2026, 3, 1, 12));
    // 28, 29 y 31 sin gastos: ganado (antes el pago de las 00:30 caía en el día 29).
    expect(r.count).toBe(3);
    expect(r.status).toBe('won');
  });

  it('día del reto bien contado después del cambio de hora', () => {
    const s = { expenses: [], groups: [] };
    const r = evaluateChallenge({ id: 'c', kind: 'noSpendDays', start: '2026-10-24', days: 7 }, s, new Date(2026, 9, 26, 0, 10));
    expect(r.day).toBe(3);
  });

  it('la racha no se corta por el día de 25 horas', () => {
    const days = [20, 21, 22, 23, 24, 25, 26, 27].map((d, i) => exp('e' + i, new Date(2026, 9, d, 12), 100));
    const s = { expenses: days, groups: [], budgets: { comer: 31000 } } as never;
    expect(dailyStreak(s, new Date(2026, 9, 27, 20))).toBe(8);
  });
});
