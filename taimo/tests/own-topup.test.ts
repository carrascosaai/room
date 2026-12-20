import { describe, expect, it } from 'vitest';

import { isOwnTopUp, parseCaptureParams } from '../src/domain/capture';
import { parseBankNotice, parsePaymentNotification } from '../src/domain/notifications';

// Fernando (20-12-2026): pasa dinero de BBVA a su tarjeta digital y con ella recarga
// Revolut. Ese dinero no está gastado hasta que paga con Revolut.
const bbva = (text: string) => parsePaymentNotification({ package: 'com.bbva.bbvacontigo', title: 'BBVA', text, postedAt: new Date().toISOString() } as never);

describe('mover dinero entre tus cuentas no es un gasto', () => {
  it.each([
    'Has recargado 50,00 € en tu tarjeta prepago',
    'Recarga de tu tarjeta digital por 50,00 €',
    'Has enviado 50,00 € a tu tarjeta digital',
    'Has traspasado 50,00 € a tu otra cuenta',
    'Compra de 50,00 € con tu tarjeta ··1234 en REVOLUT',
    'Has pagado 50,00 € en Revolut**4321* con tu tarjeta *1234',
    'Compra de 30,00 € en N26',
    'Compra de 30,00 € en MONZO',
  ])('Android: %s', (text) => expect(bbva(text)).toBeNull());

  it.each([
    'Has recargado 50,00 € en tu tarjeta prepago',
    'Compra de 50,00 € con tu tarjeta ··1234 en REVOLUT',
  ])('iPhone (aviso del banco): %s', (text) => expect(parseBankNotice(text, 'BBVA')).toBeNull());

  it('Revolut avisa de la recarga: tampoco es gasto', () => {
    const r = parsePaymentNotification({ package: 'com.revolut.revolut', title: 'Revolut', text: 'Se han añadido 50,00 € a tu cuenta mediante Apple Pay', postedAt: new Date().toISOString() } as never);
    expect(r).toBeNull();
  });

  it('Apple Pay a «Revolut» (recarga): llega marcado como recarga', () => {
    const p = parseCaptureParams({ amount: '50,00 €', merchant: 'Revolut', card: 'BBVA' });
    expect(p?.topUp).toBe(true);
  });

  it('pagar CON la tarjeta de Revolut en una tienda sí es gasto', () => {
    const p = parseCaptureParams({ amount: '12,50 €', merchant: 'Mercadona', card: 'Revolut' });
    expect(p?.topUp).toBeUndefined();
    const r = parsePaymentNotification({ package: 'com.revolut.revolut', title: 'Revolut', text: 'Has pagado 12,50 € en Mercadona', postedAt: new Date().toISOString() } as never);
    expect(r?.amount).toBe(1250);
  });

  it.each([
    ['Compra de 20,00 € en RECARGA TARJETA CRTM con tu tarjeta *1234', 2000],
    ['Se ha cargado un importe de 9,99 € en tu tarjeta por NETFLIX', 999],
    ['Compra de 10,00 € en RECARGA MOVIL ORANGE con tu tarjeta *1234', 1000],
    ['Compra de 25,00 € en PAYPAL *AMAZON', 2500],
  ])('sigue siendo gasto: %s', (text, amount) => expect(bbva(text)?.amount).toBe(amount));

  it('isOwnTopUp', () => {
    expect(isOwnTopUp('Revolut')).toBe(true);
    expect(isOwnTopUp('REVOLUT**4321*')).toBe(true);
    expect(isOwnTopUp('Wise Europe')).toBe(true);
    expect(isOwnTopUp('Revolution Burger')).toBe(false);
    expect(isOwnTopUp('Wisecup Coffee')).toBe(false);
    expect(isOwnTopUp('Mercadona')).toBe(false);
  });
});
