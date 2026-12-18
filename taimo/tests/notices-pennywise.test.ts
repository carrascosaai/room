import { expect, it } from 'vitest';
// Casos que filtra PennyWise (app de referencia), adaptados a bancos de España.
import { parseBankNotice, parsePaymentNotification } from '../src/domain/notifications';
const P = (pkg: string, title: string, text: string) => parsePaymentNotification({ package: pkg, title, text, postedAt: '2026-12-17T10:00:00Z' });
const C: [string, string, string, number | null][] = [
 ['com.bbva.bbvacontigo','BBVA','Fracciona tu compra de 300,00 € en MEDIAMARKT en 3 meses sin intereses',null],
 ['com.bbva.bbvacontigo','BBVA','Aplaza tu compra de 300,00 € en MEDIAMARKT',null],
 ['es.bancosantander.apps','Santander','Financia tu compra de 450,00 € en EL CORTE INGLES',null],
 ['es.lacaixa.mobile.android.newwapicon','CaixaBank','Tu recibo de 54,30 € de ENDESA vence mañana',null],
 ['es.lacaixa.mobile.android.newwapicon','CaixaBank','Próximo cargo: 12,99 € de NETFLIX el 20/12',null],
 ['com.bbva.bbvacontigo','BBVA','Has recibido 3,20 € de cashback por tu compra en REPSOL',null],
 ['com.bbva.bbvacontigo','BBVA','Te devolvemos 1,50 € de tu compra en DIA',null],
 ['es.ingdirect.android','ING','Nueva domiciliación de IBERDROLA dada de alta',null],
 ['es.ingdirect.android','ING','Has activado Bizum: ya puedes enviar dinero',null],
 ['es.bancosantander.apps','Santander','Tu tarjeta está lista: actívala con un primer pago',null],
 ['com.bbva.bbvacontigo','BBVA','Pago de 12,40 € en MERCADONA',1240],
 ['es.bancosantander.apps','Santander','Compra con tarjeta ··1234 por 45,00 € en DECATHLON',4500],
 ['es.lacaixa.mobile.android.newwapicon','CaixaBank','Cargo recibo ENDESA: 54,30 €',5430],
 ['com.bbva.bbvacontigo','BBVA','Retirada de efectivo de 50,00 € en cajero',null],
 ['com.bbva.bbvacontigo','BBVA','Has sacado 50,00 € del cajero',null],
 ['es.bancosantander.apps','Santander','Transferencia enviada de 300,00 € a JUAN PEREZ',null],
 ['es.bancosantander.apps','Santander','Has enviado un Bizum de 15,00 € a ANA',1500],
 ['com.bbva.bbvacontigo','BBVA','Tu saldo es de 1.234,56 €',null],
 ['com.bbva.bbvacontigo','BBVA','Saldo disponible: 1.234,56 €',null],
 ['es.ingdirect.android','ING','Tu nómina de 1.850,00 € ya está en tu cuenta',null],
 ['com.bbva.bbvacontigo','BBVA','Reembolso de 30,00 € de ZARA',null],
 ['com.bbva.bbvacontigo','BBVA','Devolución de compra: 30,00 € ZARA',null],
 ['com.bbva.bbvacontigo','BBVA','Pago con Apple Pay de 3,50 € en STARBUCKS',350],
];
it.each(C)('%s · %s · %s', (pkg, t, x, want) => {
  expect(P(pkg, t, x)?.amount ?? null).toBe(want);
  expect(parseBankNotice(`${t}\n${x}`, t)?.amount ?? null).toBe(want);
});
