import { describe, expect, it } from 'vitest';
import { parsePaymentNotification } from '../src/domain/notifications';
import { transfersToCheck } from '../src/domain/scam';
import { expenseFromCapture, initialState, reducer } from '../src/store/store';
import type { Expense } from '../src/domain/types';

const now = new Date('2026-12-18T12:00:00Z');
const ex = (id: string, merchant: string, amount: number, date: string, extra: Partial<Expense> = {}): Expense => ({ id, merchant, amount, date, category: 'otros', source: 'notificacion', bizum: true, ...extra });

// «¿Has comprobado este Bizum?»: mucho dinero, hace poco, a alguien nuevo.
describe('Bizum grandes a alguien nuevo', () => {
  it('el aviso del banco marca el pago como Bizum', () => {
    const p = parsePaymentNotification({ package: 'com.bbva.bbvacontigo', title: 'BBVA', text: 'Has enviado un Bizum de 300,00 € a LAURA GARCIA', postedAt: now.toISOString() });
    expect(p?.bizum).toBe(true);
    const { expense } = expenseFromCapture(initialState, p!);
    expect(expense.bizum).toBe(true);
    const card = parsePaymentNotification({ package: 'com.bbva.bbvacontigo', title: 'BBVA', text: 'Pago con tarjeta *1234 de 300,00 € en ZARA', postedAt: now.toISOString() });
    expect(card?.bizum).toBeUndefined();
  });

  it('300 € a alguien nuevo hace poco: hay que preguntar', () => {
    expect(transfersToCheck([ex('a', 'LAURA GARCIA', 30000, '2026-12-18T10:00:00Z')], [], now).map((e) => e.id)).toEqual(['a']);
  });

  it('poco dinero, hace días, ya comprobado o a alguien de siempre: no', () => {
    const list = [
      ex('poco', 'ANA', 2500, '2026-12-18T10:00:00Z'),
      ex('viejo', 'PEDRO', 30000, '2026-12-10T10:00:00Z'),
      ex('visto', 'LUIS', 30000, '2026-12-18T09:00:00Z'),
      ex('antes', 'MARTA', 2000, '2026-11-01T10:00:00Z'),
      ex('marta', 'Marta', 30000, '2026-12-18T11:00:00Z'),
      ex('tarjeta', 'ZARA', 30000, '2026-12-18T11:00:00Z', { bizum: undefined }),
    ];
    expect(transfersToCheck(list, ['visto'], now)).toEqual([]);
  });

  it('«Lo conozco» lo quita para siempre', () => {
    const s = reducer({ ...initialState, expenses: [ex('a', 'LAURA', 30000, '2026-12-18T10:00:00Z')] }, { type: 'checkTransfer', id: 'a' });
    expect(transfersToCheck(s.expenses, s.checkedTransfers, now)).toEqual([]);
  });
});
