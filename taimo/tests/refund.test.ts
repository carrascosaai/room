import { describe, expect, it } from 'vitest';
import { parseIncoming, parseRefund, refundMatch, incomingMatch } from '../src/domain/incoming';
import { parseBankNotice, parsePaymentNotification } from '../src/domain/notifications';
import { initialState, reducer } from '../src/store/store';
import type { AppState, Expense } from '../src/domain/types';

const at = '2026-12-10T10:00:00.000Z';
const now = new Date('2026-12-11T10:00:00Z');
const buy = (id: string, merchant: string, amount: number, date: string, extra: Partial<Expense> = {}): Expense => ({ id, merchant, amount, date, category: 'ropa' as Expense['category'], source: 'notificacion', ...extra });
const withBuys = (...e: Expense[]): AppState => ({ ...initialState, expenses: e });

describe('Devoluciones de tiendas', () => {
  it('lee los avisos de devolución', () => {
    for (const [title, text, shop] of [
      ['BBVA', 'Devolución de 29,99 € en ZARA', 'ZARA'],
      ['CaixaBank', 'Abono de compra ZARA 29,99 €', 'ZARA'],
      ['ING', 'Te hemos devuelto 29,99 € de tu compra en ZARA', 'ZARA'],
      ['Revolut', 'Reembolso de Amazon: 29,99 €', 'Amazon'],
      ['Revolut', 'Refund of €29.99 from Amazon', 'Amazon'],
      ['Revolut', 'Amazon te ha devuelto 29,99 €', 'Amazon'],
      ['Openbank', 'Devolución recibida\n+29,99 € AMAZON EU', 'AMAZON EU'],
      ['Santander', 'Anulación de compra en ZARA por 29,99 €', 'ZARA'],
    ]) expect(parseIncoming({ title, text }, 'r'), text).toMatchObject({ amount: 2999, from: shop, refund: true });
  });

  it('no son devoluciones de tiendas ni gastos', () => {
    for (const text of ['Devolución de recibo de 54,30 € de ENDESA', 'Tienes una devolución pendiente de 300 €', 'Devoluciones gratis en 30 días', 'Devolución de tu Bizum de 25 €'])
      expect(parseRefund({ title: 'BBVA', text }, 'r'), text).toBeNull();
    for (const text of ['Devolución de 29,99 € en ZARA', 'Refund of €29.99 from Amazon']) {
      expect(parseBankNotice(text, 'BBVA', { home: 'EUR' })).toBeNull();
      expect(parsePaymentNotification({ package: 'com.bbva.bbvacontigo', title: 'BBVA', text, postedAt: at }, { home: 'EUR' })).toBeNull();
    }
    expect(parseRefund({ title: 'Revolut', text: 'Refund of $29.99 from Amazon' }, 'r', 'EUR')).toBeNull();
  });

  it('encuentra la compra en esa tienda y prefiere el mismo importe', () => {
    let s = withBuys(buy('a', 'Zara', 4999, '2026-12-01T10:00:00Z'), buy('b', 'ZARA ESPAÑA', 2999, '2026-11-20T10:00:00Z'), buy('c', 'Mercadona', 2999, '2026-12-05T10:00:00Z'));
    s = reducer(s, { type: 'addIncoming', incoming: { id: 'r1', amount: 2999, from: 'ZARA', date: at, refund: true } });
    expect(refundMatch(s, now)?.expense.id).toBe('b');
    expect(incomingMatch(s, now)).toBeNull();
  });

  it('sin compra parecida, de otra tienda, más pequeña o de un grupo: nada', () => {
    const inc = { id: 'r1', amount: 2999, from: 'ZARA', date: at, refund: true };
    for (const e of [buy('a', 'Mango', 4999, '2026-12-01T10:00:00Z'), buy('a', 'Zara', 1000, '2026-12-01T10:00:00Z'), buy('a', 'Zara', 4999, '2026-06-01T10:00:00Z'), buy('a', 'Zara', 4999, '2026-12-01T10:00:00Z', { groupId: 'g' })])
      expect(refundMatch(reducer(withBuys(e), { type: 'addIncoming', incoming: inc }), now)).toBeNull();
  });

  it('contestada, ya no se pregunta', () => {
    let s = reducer(withBuys(buy('a', 'Zara', 4999, '2026-12-01T10:00:00Z')), { type: 'addIncoming', incoming: { id: 'r1', amount: 2999, from: 'ZARA', date: at, refund: true } });
    expect(refundMatch(s, now)?.expense.id).toBe('a');
    s = reducer(s, { type: 'checkTransfer', id: 'r1' });
    expect(refundMatch(s, now)).toBeNull();
  });

  it('la devolución se guarda al reabrir la app', () => {
    const s = reducer(initialState, { type: 'addIncoming', incoming: { id: 'r1', amount: 2999, from: 'ZARA', date: at, refund: true } });
    expect(s.incoming?.[0].refund).toBe(true);
  });
});
