import { describe, expect, it } from 'vitest';
import { parseCaptureParams } from '../src/domain/capture';
import { findBalance, parseBankNotice, parsePaymentNotification } from '../src/domain/notifications';
import { initialState, reducer } from '../src/store/store';

describe('Saldo de cada cuenta (lo que dice el aviso)', () => {
  it('lee el saldo del aviso, sin confundirlo con el pago', () => {
    expect(findBalance('Has pagado 0,99 € en Apple ⚒️\n⚠️ Saldo del Pocket EUR: 27,97 €')).toEqual({ amount: 2797, currency: 'EUR' });
    expect(findBalance('Compra de 12,40 € en MERCADONA. Saldo disponible: 1.234,56 €')).toEqual({ amount: 123456, currency: 'EUR' });
    expect(findBalance('You paid €0.99 at Apple. Available balance: €27.97')).toEqual({ amount: 2797, currency: 'EUR' });
    expect(findBalance('Pago de 50,00 €. Saldo: -12,30 €')).toEqual({ amount: -1230, currency: 'EUR' });
    expect(findBalance('Cargo de 30 €. Nuevo saldo: 0,00 €')).toEqual({ amount: 0, currency: 'EUR' });
    expect(findBalance('Compra 12,40 EUR MERCADONA. Saldo actual 1.234,56 EUR')).toEqual({ amount: 123456, currency: 'EUR' });
    expect(findBalance('Tu saldo es de 845,20 €')).toEqual({ amount: 84520, currency: 'EUR' });
  });

  it('no es saldo: avisos de saldo bajo, límite o nada', () => {
    expect(findBalance('Saldo por debajo de €30 👀')).toBeNull();
    expect(findBalance('Your balance is below €30')).toBeNull();
    expect(findBalance('Compra de 12,40 € en MERCADONA')).toBeNull();
    expect(findBalance('Límite disponible de la tarjeta: 2.000 €')).toBeNull();
    expect(findBalance('Consulta tu saldo en la app. Pago de 12 € en Zara')).toBeNull();
    expect(findBalance('Saldo insuficiente para realizar el pago de 20 €')).toBeNull();
  });

  it('va con el pago en iPhone y Android', () => {
    const ios = parseBankNotice('Apple\nHas pagado 0,99 € en Apple ⚒️\n⚠️ Saldo del Pocket EUR: 27,97 €', 'Revolut', { home: 'EUR' });
    expect(ios).toMatchObject({ amount: 99, balance: 2797, account: 'Revolut' });
    const android = parsePaymentNotification({ package: 'com.revolut.revolut', title: 'Apple', text: 'Has pagado 0,99 € en Apple\nSaldo del Pocket EUR: 27,97 €', postedAt: '2026-12-18T07:23:00.000Z' }, { home: 'EUR' });
    expect(android).toMatchObject({ amount: 99, balance: 2797 });
    expect(parseCaptureParams({ text: 'Has pagado 0,99 € en Apple\nSaldo: 27,97 €', app: 'Revolut' })?.balance).toBe(2797);
  });

  it('se guarda en su cuenta y no lo pisa un aviso más viejo', () => {
    let s = reducer(initialState, { type: 'setAccountBalance', account: 'Revolut', amount: 2797, date: '2026-12-18T07:23:00.000Z' });
    s = reducer(s, { type: 'setAccountBalance', account: 'Revolut', amount: 5000, date: '2026-12-17T07:23:00.000Z' });
    expect(s.accounts?.Revolut?.balance).toEqual({ amount: 2797, date: '2026-12-18T07:23:00.000Z' });
    s = reducer(s, { type: 'setAccountWhose', account: 'Revolut', whose: 'half' });
    expect(s.accounts?.Revolut).toMatchObject({ whose: 'half', balance: { amount: 2797 } });
  });
});
