import { describe, expect, it } from 'vitest';

import { monthSummary, myShare } from '../src/domain/budget';
import { categorize, merchantKey } from '../src/domain/categorize';
import type { AppState, Expense } from '../src/domain/types';
import { expenseFromCapture, initialState, reducer } from '../src/store/store';

const day = new Date().toISOString();
const exp = (id: string, merchant: string, amount: number, extra: Partial<Expense> = {}): Expense => ({
  id, merchant, amount, category: 'otros', date: day, source: 'notificacion', ...extra,
});

describe('a medias y de la empresa', () => {
  it('a medias cuenta la mitad; de la empresa no cuenta', () => {
    expect(myShare(exp('a', 'Iberdrola', 8001, { whose: 'half' }), [])).toBe(4001);
    expect(myShare(exp('b', 'Amazon', 5000, { whose: 'work' }), [])).toBe(0);
    expect(myShare(exp('c', 'Bar', 300), [])).toBe(300);
    const state = { ...initialState, expenses: [exp('a', 'Iberdrola', 8000, { whose: 'half' }), exp('b', 'Amazon', 5000, { whose: 'work' }), exp('c', 'Bar', 300)] } as AppState;
    expect(monthSummary(state).spent).toBe(4300);
  });

  it('«a medias» se recuerda para ese comercio y se aplica al siguiente pago', () => {
    let s: AppState = { ...initialState, expenses: [exp('a', 'IBERDROLA 1234', 8000, { category: 'casa' })] };
    s = reducer(s, { type: 'updateExpense', expense: { ...s.expenses[0], whose: 'half' } });
    expect(s.learnedWhose).toEqual({ iberdrola: 'half' });
    const next = expenseFromCapture(s, { amount: 7000, merchant: 'IBERDROLA 9876', category: 'casa', source: 'notificacion', date: day });
    expect(next.expense.whose).toBe('half');
  });

  it('«de la empresa» no se recuerda (no todos los pedidos de Amazon son del trabajo)', () => {
    let s: AppState = { ...initialState, expenses: [exp('a', 'Amazon', 5000), exp('b', 'Amazon', 2000)] };
    s = reducer(s, { type: 'updateExpense', expense: { ...s.expenses.find((e) => e.id === 'a')!, whose: 'work' } });
    expect(s.learnedWhose ?? {}).toEqual({});
    expect(s.expenses.find((e) => e.id === 'b')!.whose).toBeUndefined();
  });
});

describe('carpeta correcta', () => {
  it('al cambiar la carpeta, se recuerda sin números de tienda y se mueven los otros pagos de ese comercio', () => {
    let s: AppState = { ...initialState, expenses: [exp('a', 'SUPERMERCADOS EL JAMON 0123', 2000), exp('b', 'SUPERMERCADOS EL JAMON 0456', 1500), exp('c', 'Otra cosa', 900)] };
    s = reducer(s, { type: 'updateExpense', expense: { ...s.expenses.find((e) => e.id === 'a')!, category: 'super' } });
    expect(s.expenses.find((e) => e.id === 'b')!.category).toBe('super');
    expect(s.expenses.find((e) => e.id === 'c')!.category).toBe('otros');
    expect(categorize('SUPERMERCADOS EL JAMON 0789', s.learnedCategories)).toBe('super');
  });

  it('reconoce más supermercados de España sin confundir tiendas', () => {
    for (const m of ['HIPERDINO 23', 'SUPERSOL', 'BONAREA', 'COVIRAN', 'DIA', 'Lupa', 'Family Cash', 'Ametller Origen', 'Supermercado El Árbol']) expect(categorize(m)).toBe('super');
    expect(categorize('Mercado Libre')).toBe('compras');
    expect(merchantKey('MERCADONA 4521 MADRID')).toBe('mercadona madrid');
  });
});

describe('comercios de España', () => {
  it('cada marca de la lista cae en su carpeta', async () => {
    const { CHAINS_ES } = await import('../src/domain/merchants-es');
    for (const [cat, words] of CHAINS_ES) for (const w of words) expect([w, categorize(w)]).toEqual([w, cat]);
  });

  it('avisos reales de bancos españoles', () => {
    const cases: [string, string][] = [
      ['CAFETERIA LA PLAZA', 'comer'], ['METROPOLITAN ABASCAL', 'deporte'], ['METRO DE MADRID', 'transporte'],
      ['CARREFOUR VIAJES', 'ocio'], ['CARREFOUR EXPRESS', 'super'], ['UBER EATS', 'comer'], ['UBER BV', 'transporte'],
      ['REPSOL LUZ Y GAS', 'casa'], ['REPSOL 2345', 'transporte'], ['PELUQUERIA ANA', 'compras'], ['AMAZON PRIME', 'suscripciones'],
      ['BARCELONA SOUVENIRS', 'otros'], ['SUSPENSION', 'otros'], ['MERCADO LIBRE', 'compras'], ['FRUTAS Y VERDURAS PEPI', 'super'], ['DEZA', 'super'], ['SUPERMERCADOS DEZA 12 CORDOBA', 'super'], ['DEZA CALIDAD SA', 'super'],
    ];
    for (const [m, cat] of cases) expect([m, categorize(m)]).toEqual([m, cat]);
  });
});

describe('pagos sin comercio («Pago con tarjeta», el banco)', () => {
  it('cambiar uno de carpeta no mueve los demás ni enseña nada', () => {
    const mk = (id: string, merchant: string) => ({ id, amount: 1000, merchant, category: 'otros' as const, date: '2026-12-10T10:00:00Z', source: 'notificacion' as const });
    let s = reducer(initialState, { type: 'hydrate', state: { ...initialState, expenses: [mk('a', 'Pago con tarjeta'), mk('b', 'Pago con tarjeta'), mk('c', 'BBVA'), mk('d', 'BBVA')] } });
    s = reducer(s, { type: 'updateExpense', expense: { ...s.expenses.find((e) => e.id === 'a')!, category: 'super' } });
    s = reducer(s, { type: 'updateExpense', expense: { ...s.expenses.find((e) => e.id === 'c')!, category: 'comer', whose: 'half' } });
    expect(s.expenses.find((e) => e.id === 'b')!.category).toBe('otros');
    expect(s.expenses.find((e) => e.id === 'd')!.category).toBe('otros');
    expect(s.expenses.find((e) => e.id === 'd')!.whose).toBeUndefined();
    expect(Object.keys(s.learnedCategories)).toHaveLength(0);
    expect(Object.keys(s.learnedWhose ?? {})).toHaveLength(0);
  });
});
