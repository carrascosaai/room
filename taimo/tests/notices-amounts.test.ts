import { expect, it } from 'vitest';
// Importes escritos de muchas formas (miles con punto o espacio fino, € delante o detrás, saldo al lado…).
import { parsePaymentNotification } from '../src/domain/notifications';
const P = (text: string) => parsePaymentNotification({ package: 'com.bbva.bbvacontigo', title: 'BBVA', text, postedAt: '2026-12-17T10:00:00Z' });
const C: [string, number][] = [
 ['Pago de 1.240 € en MEDIAMARKT', 124000],
 ['Pago de 1.240,00 € en MEDIAMARKT', 124000],
 ['Pago de 1\u202f240,00 € en MEDIAMARKT', 124000],
 ['Pago de 1\u00a0240,00 € en MEDIAMARKT', 124000],
 ['Pago de 1 240,00 € en MEDIAMARKT', 124000],
 ['Pago de EUR 12,40 en MERCADONA', 1240],
 ['Pago de 12.40€ en MERCADONA', 1240],
 ['Pago de €12.40 en MERCADONA', 1240],
 ['Pago de 12,4 € en MERCADONA', 1240],
 ['Pago de 12 € en MERCADONA', 1200],
 ['Pago de 0,99 € en APPLE.COM', 99],
 ['Pago de 12,40 EUR en MERCADONA', 1240],
 ['Pago de 12,40€ en MERCADONA el 17/12/2026 a las 10:32', 1240],
 ['17/12 10:32 Pago de 12,40 € en MERCADONA', 1240],
 ['Pago en MERCADONA 28001 MADRID de 12,40 €', 1240],
 ['Tarjeta 4567 Pago 12,40 € MERCADONA', 1240],
 ['Pago de 12,40 € en MERCADONA. Saldo: 1.234,56 €', 1240],
 ['Saldo: 1.234,56 €. Pago de 12,40 € en MERCADONA', 1240],
 ['Pago de $25.00 en AMAZON.COM (23,10 €)', 2500],
 ['Pago de 25,00 USD en AMAZON.COM', 2500],
 ['Pago de 1.000.000 € en INMOBILIARIA', 100000000],
];
it.each(C)('%s', (x, want) => {
  const r = P(x);
  expect(r?.amount).toBe(want);
  expect(r?.merchant).toMatch(/^[A-Z][A-Z.]+$/);
});
