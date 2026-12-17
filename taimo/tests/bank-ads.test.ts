import { describe, expect, it } from 'vitest';

import { parseBankNotice, parsePaymentNotification } from '../src/domain/notifications';

// Fernando (17-12-2026): «no quiero que cualquier notificación que salta, que es de algo
// de dinero, se apunte». Los anuncios del banco no son pagos, ni en iPhone ni en Android.
const ADS = [
  'Revolut\nLa recompensa de 70 € te espera\nInvita a tus amigos a Revolut y llévate 70 €',
  'BBVA\nConsigue 200 € por domiciliar tu nómina',
  'Revolut\nInvierte desde 1 € en acciones sin comisiones',
  'Revolut\nPide tu tarjeta Metal gratis por tiempo limitado y ahorra 55 €',
  'Santander\nBlack Friday: 20 € para ti al pagar con tu tarjeta',
  'Revolut\nPrueba Premium: 1 mes por 0 €',
  'Revolut\nEnvía dinero al extranjero sin comisiones hasta 1.000 € al mes',
  'Revolut\nTu plan Premium se renovará el 20/12 por 9,99 €',
  'BBVA\nTienes 3,50 € de cashback',
  'Revolut\nTu dinero ya genera intereses: 2,51 % TAE. Has ganado 1,20 € esta semana',
  'Santander\nAprovecha: paga con tu tarjeta en Amazon y te devolvemos 10 €',
  'Revolut\nSolo hoy: tarjeta exclusiva por 5 €. ¡Pídela ya!',
  'CaixaBank\nTu saldo disponible es 1.234,56 €',
  'Revolut\nHas recibido 20 € de Ana',
  'BBVA\nNuevo: paga con Bizum en tiendas online. Hasta 500 € por operación',
];

const REAL: [string, number, string][] = [
  ['Revolut\nHas pagado 12,40 € en Deza', 1240, 'super'],
  ['BBVA\nPago de 12,40 € en DEZA con tu tarjeta ··1234', 1240, 'super'],
  ['Santander\nCompra con tarjeta 1234 por importe de 12,00 EUR en DEZA', 1200, 'super'],
  ['Revolut\nHas gastado 4,50 € en Starbucks', 450, 'comer'],
  ['Revolut\nStarbucks\n-4,50 €', 450, 'comer'],
  ['Revolut\nYou spent €4.50 at Starbucks', 450, 'comer'],
  ['Revolut\nPagado 23,10 € a Mercadona', 2310, 'super'],
];

const android = (t: string) => {
  const [title, ...rest] = t.split('\n');
  return parsePaymentNotification({ package: 'com.revolut.revolut', title, text: rest.join('\n'), postedAt: '2026-12-17T10:00:00Z' });
};

describe('anuncios del banco', () => {
  it.each(ADS)('no se apuntan en iPhone: %s', (ad) => {
    expect(parseBankNotice(ad, 'Revolut')).toBeNull();
  });
  it.each(ADS)('no se apuntan en Android: %s', (ad) => {
    expect(android(ad)).toBeNull();
  });
  it.each(REAL)('un pago de verdad sí: %s', (text, amount, category) => {
    const ios = parseBankNotice(text, 'Revolut');
    expect(ios?.amount).toBe(amount);
    expect(ios?.category).toBe(category);
    expect(android(text)?.amount).toBe(amount);
  });
});
