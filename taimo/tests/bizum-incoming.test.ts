import { describe, expect, it } from 'vitest';
import { incomingMatch, parseIncoming, sameName } from '../src/domain/incoming';
import { pendingKind } from '../src/domain/capture';
import { parsePaymentNotification } from '../src/domain/notifications';
import { balances } from '../src/domain/groups';
import { initialState, reducer } from '../src/store/store';
import type { AppState, Group } from '../src/domain/types';

const at = '2026-12-18T10:00:00.000Z';
const now = new Date('2026-12-18T12:00:00Z');

// Bizum que te mandan: no es un gasto, sirve para saldar lo que te deben en un grupo.
describe('Bizum recibidos', () => {
  it('se leen el importe y quién lo manda', () => {
    expect(parseIncoming({ title: 'BBVA', text: 'Has recibido un Bizum de 25,00 € de LAURA GARCIA', postedAt: at }, 'i1')).toMatchObject({ amount: 2500, from: 'LAURA GARCIA' });
    expect(parseIncoming({ title: 'CaixaBank', text: 'Laura te ha enviado 12 € por Bizum', postedAt: at }, 'i2')).toMatchObject({ amount: 1200, from: 'Laura' });
    expect(parseIncoming({ title: 'Santander', text: 'Bizum recibido de 30,00 €. Ordenante: PEDRO LOPEZ', postedAt: at }, 'i3')).toMatchObject({ amount: 3000, from: 'PEDRO LOPEZ' });
  });

  it('también lo que te mandan por Revolut (sin Bizum)', () => {
    expect(parseIncoming({ title: 'Revolut', text: 'Laura García te ha enviado 15 €', postedAt: at }, 'r1')).toMatchObject({ amount: 1500, from: 'Laura García' });
    expect(parseIncoming({ title: 'Revolut', text: 'Has recibido 20,00 € de LAURA GARCIA', postedAt: at }, 'r2')).toMatchObject({ amount: 2000, from: 'LAURA GARCIA' });
    expect(parsePaymentNotification({ package: 'com.revolut.revolut', title: 'Revolut', text: 'Laura García te ha enviado 15 €', postedAt: at })).toBeNull();
    // La nómina no es un amigo que te paga.
    expect(parseIncoming({ title: 'BBVA', text: 'Has recibido tu nómina de 1.850,00 €' }, 'x')).toBeNull();
    // Un reembolso de una tienda va aparte (refund), nunca como dinero de un amigo.
    expect(parseIncoming({ title: 'Revolut', text: 'Has recibido un reembolso de 20 € de Amazon' }, 'x')).toMatchObject({ amount: 2000, from: 'Amazon', refund: true });
  });

  it('un Bizum enviado o un pago no son Bizum recibidos', () => {
    expect(parseIncoming({ title: 'BBVA', text: 'Has enviado un Bizum de 25,00 € a LAURA GARCIA' }, 'x')).toBeNull();
    expect(parseIncoming({ title: 'BBVA', text: 'Pago con tarjeta de 25,00 € en ZARA' }, 'x')).toBeNull();
    expect(parseIncoming({ title: 'BBVA', text: 'Paga con Bizum de forma segura' }, 'x')).toBeNull();
  });

  it('nunca se apunta como gasto', () => {
    expect(parsePaymentNotification({ package: 'com.bbva.bbvacontigo', title: 'BBVA', text: 'Has recibido un Bizum de 25,00 € de LAURA GARCIA', postedAt: at })).toBeNull();
  });

  it('lo que guarda Android con kind=incoming va aparte', () => {
    expect(pendingKind({ package: 'com.bbva.bbvacontigo', kind: 'incoming' }, 'android')).toBe('incoming');
    expect(pendingKind({ package: 'com.bbva.bbvacontigo' }, 'android')).toBe('notification');
  });

  it('nombres que encajan y que no', () => {
    expect(sameName('LAURA GARCIA', 'Laura')).toBe(true);
    expect(sameName('LAURA GARCIA LOPEZ', 'Laura G.')).toBe(true);
    expect(sameName('LAURA GARCIA', 'Laura Pérez')).toBe(false);
    expect(sameName('PEDRO', 'Laura')).toBe(false);
  });
});

describe('saldar la deuda del grupo con el Bizum', () => {
  const group: Group = {
    id: 'g1', name: 'Piso', currency: 'EUR', updatedAt: at,
    members: [{ id: 'me', name: 'Fernando', isMe: true }, { id: 'l', name: 'Laura' }, { id: 'p', name: 'Pedro' }],
  } as Group;
  const base: AppState = {
    ...initialState,
    groups: [group],
    expenses: [{ id: 'e1', amount: 7500, merchant: 'Compra', category: 'super', date: at, source: 'manual', groupId: 'g1', paidBy: 'me', shares: { me: 2500, l: 2500, p: 2500 } }],
  };

  it('Laura te manda 25 € y te debía 25 €: se propone saldarlo', () => {
    const s = reducer(base, { type: 'addIncoming', incoming: { id: 'i1', amount: 2500, from: 'LAURA GARCIA', date: at } });
    const m = incomingMatch(s, now);
    expect(m).toMatchObject({ amount: 2500, member: { id: 'l' }, group: { id: 'g1' } });
    const paid = reducer(reducer(s, { type: 'addSettlement', settlement: { id: 's1', groupId: 'g1', from: 'l', to: 'me', amount: m!.amount, date: at } }), { type: 'checkTransfer', id: 'i1' });
    expect(balances(group, paid.expenses, paid.settlements).l).toBe(0);
    expect(incomingMatch(paid, now)).toBeNull();
  });

  it('nunca marca más de lo que debía', () => {
    const s = reducer(base, { type: 'addIncoming', incoming: { id: 'i1', amount: 9000, from: 'Laura', date: at } });
    expect(incomingMatch(s, now)?.amount).toBe(2500);
  });

  it('alguien que no está en tus grupos, uno viejo o ya contestado: nada', () => {
    const a = reducer(base, { type: 'addIncoming', incoming: { id: 'i1', amount: 2500, from: 'MARTA RUIZ', date: at } });
    expect(incomingMatch(a, now)).toBeNull();
    const b = reducer(base, { type: 'addIncoming', incoming: { id: 'i2', amount: 2500, from: 'Laura', date: '2026-11-01T10:00:00Z' } });
    expect(incomingMatch(b, now)).toBeNull();
    const c = reducer(reducer(base, { type: 'addIncoming', incoming: { id: 'i3', amount: 2500, from: 'Laura', date: at } }), { type: 'checkTransfer', id: 'i3' });
    expect(incomingMatch(c, now)).toBeNull();
  });

  it('el mismo Bizum avisado dos veces se guarda una', () => {
    let s = reducer(base, { type: 'addIncoming', incoming: { id: 'i1', amount: 2500, from: 'Laura', date: at } });
    s = reducer(s, { type: 'addIncoming', incoming: { id: 'i2', amount: 2500, from: 'Laura', date: at } });
    expect(s.incoming).toHaveLength(1);
  });
  it('transferencias normales que te llegan', () => {
    for (const [text, from] of [
      ['Has recibido una transferencia de 25,00 € de LAURA GARCIA', 'LAURA GARCIA'],
      ['Transferencia recibida de LAURA GARCIA por 25,00 €', 'LAURA GARCIA'],
      ['Laura García te ha hecho una transferencia de 25 €', 'Laura García'],
      ['Ingreso por transferencia de LAURA GARCIA 25,00 €', 'LAURA GARCIA'],
      ['Transferencia inmediata recibida\n25,00 € de Laura García', 'Laura García'],
      ['You received a transfer of €25.00 from Laura Garcia', 'Laura Garcia'],
    ]) expect(parseIncoming({ text }, 'x'), text).toMatchObject({ amount: 2500, from });
    expect(parseIncoming({ text: 'Transferencia emitida a LAURA GARCIA 25,00 €' }, 'x')).toBeNull();
    expect(parseIncoming({ text: 'Has enviado una transferencia de 25 € a LAURA' }, 'x')).toBeNull();
  });
});
