import { expect, it } from 'vitest';
import { parseBankNotice, parsePaymentNotification } from '../src/domain/notifications';
const P = (pkg: string, title: string, text: string) => parsePaymentNotification({ package: pkg, title, text, postedAt: '2026-12-17T10:00:00Z' });
// [pkg, title, text, expectedCents|null]
const C: [string, string, string, number | null][] = [
 // --- no son gastos ---
 ['com.revolut.revolut','Revolut','Has comprado 0,52 acciones de Apple por 100,00 €',null],
 ['com.revolut.revolut','Revolut','Has comprado 0,001 BTC por 85,00 €',null],
 ['com.revolut.revolut','Revolut','Has cambiado 100,00 € a 108,20 US$',null],
 ['com.revolut.revolut','Revolut','Has añadido 50,00 € con tu tarjeta ··1234',null],
 ['com.revolut.revolut','Revolut','Recarga de 50,00 € completada',null],
 ['com.revolut.revolut','Ahorro','0,45 € redondeados a tu hucha',null],
 ['de.number26.android','N26','Has movido 20,00 € a tu Espacio Vacaciones',null],
 ['com.bbva.bbvacontigo','BBVA','Compra de 100,00 € en REVOLUT**1234* con tu tarjeta ··5678',null],
 ['com.bbva.bbvacontigo','BBVA','Se ha cargado el recibo de tu tarjeta de crédito por 450,23 €',null],
 ['es.bancosantander.apps','Santander','Liquidación de tu tarjeta de crédito: 312,40 €',null],
 ['es.bancosantander.apps','Santander','Hemos bloqueado una compra de 300,00 € en ELECTRO X. ¿Has sido tú?',null],
 ['com.bbva.bbvacontigo','BBVA','¿Reconoces esta compra de 89,99 € en AMAZON? Confírmalo en la app',null],
 ['es.lacaixa.mobile.android.newwapicon','CaixaBank','Compra de 0,00 € en APPLE.COM/BILL (verificación de tarjeta)',null],
 ['es.ingdirect.android','ING','Tu tarjeta ··1234 ha sido bloqueada temporalmente',null],
 ['com.bbva.bbvacontigo','BBVA','Tienes una transferencia pendiente de firmar por 200,00 €',null],
 ['es.bancosantander.apps','Santander','Tu préstamo preconcedido de 6.000 € te está esperando',null],
 ['com.paypal.android.p2pmobile','PayPal','Ana te ha pedido 15,00 €',null],
 ['com.paypal.android.p2pmobile','PayPal','Has recibido 15,00 € de Ana',null],
 ['es.bancosantander.apps','Santander','Bizum de 20,00 € recibido de LUIS',null],
 ['com.bbva.bbvacontigo','BBVA','Nómina recibida: 1.850,00 €',null],
 ['es.ingdirect.android','ING','Movimiento: +25,00 € Devolución AMAZON',null],
 ['com.revolut.revolut','Revolut','Pago pendiente de 60,00 € en Hotel Sol (retención)',null],
 ['com.revolut.revolut','Revolut','Tu pago de 12,00 € en Uber ha fallado',null],
 ['com.revolut.revolut','Revolut','Tu suscripción a Revolut Premium (7,99 €) empieza mañana',null],
 ['es.lacaixa.mobile.android.newwapicon','CaixaBank','Mañana se cargará el recibo de ENDESA de 54,30 €',null],
 ['com.bbva.bbvacontigo','BBVA','Has superado tu límite de gasto de 500 € este mes',null],
 ['com.bbva.bbvacontigo','BBVA','Este mes has gastado 820,50 € en total',null],
 ['es.bancosantander.apps','Santander','Resumen semanal: gastos 234,10 €',null],
 ['com.revolut.revolut','Revolut','Has enviado 100,00 € a tu cuenta de BBVA',null],
 ['com.bbva.bbvacontigo','BBVA','Traspaso de 300,00 € a tu cuenta de ahorro',null],
 ['com.google.android.apps.walletnfcrel','Google Wallet','Añade tu tarjeta y consigue 5 €',null],
 ['com.bbva.bbvacontigo','BBVA','Compra de 25,00 € anulada en ZARA',null],
 ['com.revolut.revolut','Revolut','Tu tarjeta virtual de un solo uso: 5,00 € de comisión',null],
 // --- sí son gastos ---
 ['com.bbva.bbvacontigo','BBVA','Pago con tarjeta de 23,45 € en DEZA',2345],
 ['es.bancosantander.apps','Santander','Compra con tarjeta ··1234: 7,80 € en TELEPIZZA',780],
 ['es.lacaixa.mobile.android.newwapicon','CaixaBank','Compra de 15,20 EUR en LIDL CORDOBA',1520],
 ['com.revolut.revolut','Mercadona','Pagado 34,12 €',3412],
 ['com.revolut.revolut','Revolut','Has pagado 9,99 € a Netflix',999],
 ['de.number26.android','N26','Has pagado 4,20 € en BURGER KING',420],
 ['com.google.android.apps.walletnfcrel','Carrefour','23,10 € con Visa ··1234',2310],
 ['com.samsung.android.spay','Samsung Wallet','Pago de 6,50 € en Starbucks',650],
 ['com.paypal.android.p2pmobile','PayPal','Has enviado un pago de 19,99 € a Zalando',1999],
 ['es.bancosantander.apps','Santander','Bizum enviado: 12,00 € a MARIA',1200],
 ['com.bbva.bbvacontigo','BBVA','Recibo de IBERDROLA cargado: 67,30 €',6730],
 ['es.ingdirect.android','ING','Compra en AMAZON MKTPLACE por 45,99 €',4599],
 ['com.revolut.revolut','Revolut','Has pagado 1.234,56 € en El Corte Inglés',123456],
 ['com.revolut.revolut','Revolut','Has pagado 12,00 US$ en Starbucks',1200],
 ['com.imaginbank.app','imagin','Compra de 3,50 € en BAR PEPE',350],
 ['es.bancosantander.apps','Santander','Recarga de móvil 10,00 € Vodafone',1000],
 ['com.bbva.bbvacontigo','BBVA','Compra de 50,00 € en PAYPAL *ZALANDO',5000],
];
// Avisos trampa reales (inversiones, recargas, recibo de la tarjeta, bloqueos, resúmenes…) y pagos de verdad.
it('avisos trampa: no se apuntan; pagos de verdad: sí, con el importe exacto', () => {
  let bad = 0;
  for (const [pkg, title, text, exp] of C) {
    const a = P(pkg, title, text);
    const i = parseBankNotice(`${title}\n${text}`, title);
    const ga = a ? a.amount : null, gi = i ? i.amount : null;
    const okA = exp === null ? ga === null : ga === exp;
    const okI = pkg.includes('wallet') || pkg.includes('spay') ? true : exp === null ? gi === null : gi === exp;
    if (!okA || !okI) { bad++; console.log(`${exp===null?'NO ':'SI '} android=${ga} ios=${gi} | ${title} / ${text} ${a?'→'+a.merchant+'/'+a.category:''}`); }
  }
  expect(bad).toBe(0);
});
