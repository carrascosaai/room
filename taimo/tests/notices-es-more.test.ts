import { expect, it } from 'vitest';
// Más formatos de bancos españoles: compras online, sin contacto, extranjero, renovaciones y lo que no es un gasto.
import { parseBankNotice, parsePaymentNotification } from '../src/domain/notifications';
const P = (pkg: string, t: string, x: string) => parsePaymentNotification({ package: pkg, title: t, text: x, postedAt: '2026-12-17T10:00:00Z' });
const C: [string, string, string, number | null][] = [
 ['com.openbank.app','Openbank','Compra por internet de 29,99 € en AMAZON EU',2999],
 ['com.openbank.app','Openbank','Compra online 29,99 EUR AMAZON EU SARL',2999],
 ['es.ingdirect.android','ING','Pago sin contacto de 3,20 € en PANADERIA LOLA',320],
 ['es.bankinter.bankingapp','Bankinter','Has realizado una compra de 45,00 € en ZARA con tu tarjeta *1234',4500],
 ['net.inverline.bancosabadell.officelocator.android','Sabadell','Compra en EL CORTE INGLES por 89,90 EUR. Tarjeta ...1234',8990],
 ['com.revolut.revolut','Revolut','Has pagado 4,50 € en Starbucks',450],
 // Sin signo ni palabra de pago podría ser dinero que llega: no se apunta.
 ['com.revolut.revolut','Starbucks','4,50 €',null],
 ['de.number26.android','N26','Pago de 12,00 € en Glovo',1200],
 ['com.imaginbank.app','imagin','Has pagado 7,50 € en Cines Yelmo',750],
 ['es.evobanco.bancamovil','EVO','Compra con tarjeta en LIDL: 23,45 €',2345],
 ['com.bbva.bbvacontigo','BBVA','Se ha renovado tu suscripción a SPOTIFY: 10,99 €',1099],
 ['com.bbva.bbvacontigo','BBVA','Compra de 50,00 USD (46,20 €) en STEAM',5000],
 ['com.bbva.bbvacontigo','BBVA','Pago en el extranjero: 20,00 GBP en PRET A MANGER LONDON',2000],
 ['com.bbva.bbvacontigo','BBVA','Te quedan 120,00 € para llegar a tu límite',null],
 ['com.bbva.bbvacontigo','BBVA','Tu Bizum de 15,00 € a ANA está pendiente de aceptar',null],
 ['com.bbva.bbvacontigo','BBVA','Has solicitado 15,00 € por Bizum a ANA',null],
 ['com.bbva.bbvacontigo','BBVA','Ingreso de 200,00 € en tu cuenta',null],
 ['com.bbva.bbvacontigo','BBVA','Abono de 30,00 € por devolución de ZARA',null],
];
it.each(C)('%s · %s · %s', (pkg, t, x, want) => {
  const r = P(pkg, t, x);
  expect(r?.amount ?? null).toBe(want);
  expect(parseBankNotice(`${t}\n${x}`, t)?.amount ?? null).toBe(want);
  if (r) expect(r.merchant).not.toMatch(/^(?:en|at)\s/);
});
