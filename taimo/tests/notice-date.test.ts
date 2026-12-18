import { expect, it } from 'vitest';
import { noticeDate, parsePaymentNotification } from '../src/domain/notifications';

// Llega el 1 de enero a las 9:00 (hora del móvil).
const arrived = new Date(2027, 0, 1, 9, 0).toISOString();
const local = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min).toISOString();

it.each([
  ['Compra del 31/12 en MERCADONA', local(2026, 12, 31)],
  ['Compra de 12,40 € el 31/12/2026 a las 23:50 en MERCADONA', local(2026, 12, 31, 23, 50)],
  ['31-12-26 23:50 Pago 12,40 € MERCADONA', local(2026, 12, 31, 23, 50)],
  ['Pago de 12,40 € en MERCADONA', arrived],
  ['Pago de 12,40 € el 01/01 en MERCADONA', arrived],
  ['Pago de 12,40 € el 15/11 en MERCADONA', arrived],
  ['Cuota 3/6 de tu compra en MEDIAMARKT', arrived],
  ['Pago de 12,40 € en MERCADONA, tarjeta válida hasta 12/29', arrived],
  ['Pago de 12,40 € el 30/02 en MERCADONA', arrived],
])('%s', (text, want) => {
  expect(noticeDate(text, arrived)).toBe(want);
});

it('el pago avisado al día siguiente cuenta en su día', () => {
  const r = parsePaymentNotification({ package: 'com.bbva.bbvacontigo', title: 'BBVA', text: 'Compra con tarjeta de 12,40 € en MERCADONA el 31/12', postedAt: arrived });
  expect(r?.date).toBe(local(2026, 12, 31));
});
