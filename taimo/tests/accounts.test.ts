import { describe, expect, it } from 'vitest';

import { knownAccounts, ownerTotals } from '../src/domain/budget';
import { accountName, cardEnding, parseBankNotice, parsePaymentNotification } from '../src/domain/notifications';
import type { AppState, Expense } from '../src/domain/types';
import { expenseFromCapture, initialState, reducer } from '../src/store/store';

const day = new Date().toISOString();

describe('de qué cuenta o tarjeta es cada pago', () => {
  it('lee los 4 últimos dígitos sin confundirlos con el importe', () => {
    expect(cardEnding('Compra con tarjeta ***1234 de 12,40 EUR en MERCADONA')).toBe('1234');
    expect(cardEnding('Pago con tu tarjeta terminada en 5678')).toBe('5678');
    expect(cardEnding('Visa ··9012')).toBe('9012');
    expect(cardEnding('Card ending in 3456: £5.00 at Pret')).toBe('3456');
    expect(cardEnding('Compra con tarjeta 1234,56 €')).toBeUndefined();
    expect(cardEnding('Compra de 12,40 € en Mercadona')).toBeUndefined();
    expect(accountName('BBVA', 'tarjeta ***1234')).toBe('BBVA ··1234');
    expect(accountName('Revolut', 'Pagaste 5 €')).toBe('Revolut');
  });

  it('el aviso trae la cuenta (Android e iPhone)', () => {
    const a = parseBankNotice('Compra con tarjeta ***4321 por 20,00 € en ZARA', 'Santander');
    expect(a?.account).toBe('Santander ··4321');
  });

  it('una cuenta de la empresa hace que sus pagos no cuenten, también los de antes', () => {
    let s: AppState = {
      ...initialState,
      expenses: [
        { id: 'a', amount: 5000, merchant: 'Amazon', category: 'compras', date: day, source: 'notificacion', account: 'BBVA ··1111' },
        { id: 'b', amount: 300, merchant: 'Bar', category: 'comer', date: day, source: 'notificacion', account: 'Revolut' },
      ] as Expense[],
    };
    s = reducer(s, { type: 'setAccountWhose', account: 'BBVA ··1111', whose: 'work' });
    expect(s.expenses.find((e) => e.id === 'a')!.whose).toBe('work');
    expect(s.expenses.find((e) => e.id === 'b')!.whose).toBeUndefined();
    const next = expenseFromCapture(s, { amount: 999, merchant: 'Office', category: 'compras', source: 'notificacion', date: day, account: 'BBVA ··1111' });
    expect(next.expense.whose).toBe('work');
    expect(next.expense.account).toBe('BBVA ··1111');
    const month = day.slice(0, 7);
    expect(ownerTotals(s.expenses, month)).toEqual({ mine: 300, halfTotal: 0, halfMine: 0, work: 5000, all: 5300 });
    expect(knownAccounts(s).map((x) => x.name)).toEqual(['BBVA ··1111', 'Revolut']);
    // Volver a «Mío» lo deshace.
    s = reducer(s, { type: 'setAccountWhose', account: 'BBVA ··1111' });
    expect(s.expenses.find((e) => e.id === 'a')!.whose).toBeUndefined();
  });

  it('el aviso de Android guarda la cuenta', () => {
    const p = parsePaymentNotification({ package: 'com.bbva.bbvacontigo', title: 'BBVA', text: 'Compra con tarjeta ***2222 de 12,40 € en MERCADONA', postedAt: day });
    expect(p?.account).toMatch(/··2222$/);
  });
});

describe('anuncios del banco no son pagos', () => {
  it('la promo de Revolut «La recompensa de 70 € te espera» se ignora (aviso real en iPhone)', () => {
    const t = 'La recompensa de 70 € te espera\nInvita a tus amigos a unirse a Revolut y llévate 70 € por cada registro válido hasta el 3 de enero. Sujeto a los Términos y Condiciones de Invitaciones';
    expect(parseBankNotice(t, 'Revolut')).toBeNull();
    expect(parsePaymentNotification({ package: 'com.revolut.revolut', title: 'La recompensa de 70 € te espera', text: t, postedAt: day })).toBeNull();
    expect(parseBankNotice('Has pagado 12,40 € en Deza', 'Revolut')?.amount).toBe(1240);
  });
});
