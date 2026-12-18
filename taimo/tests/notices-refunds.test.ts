import { describe, expect, it } from 'vitest';
import { parsePaymentNotification } from '../src/domain/notifications';

const at = new Date().toISOString();
const parse = (pkg: string, title: string, text: string) => parsePaymentNotification({ package: pkg, title, text, postedAt: at });

// Dinero que vuelve, operaciones denegadas o anuladas: nada de esto es un gasto.
describe('devoluciones y operaciones que no son gastos', () => {
  const no: [string, string, string][] = [
    ['com.bbva.bbvacontigo', 'BBVA', 'Te han devuelto 12,40 € de tu compra en ZARA'],
    ['com.bbva.bbvacontigo', 'BBVA', 'Hemos devuelto 30,00 € a tu tarjeta *1234 (AMAZON)'],
    ['com.bbva.bbvacontigo', 'BBVA', 'Devolución de 12,40 € en AMAZON'],
    ['com.bbva.bbvacontigo', 'BBVA', 'Has recibido un Bizum de 25,00 € de LAURA GARCIA'],
    ['es.bancosantander.apps', 'Santander', 'Operación denegada: compra de 45,90 € en ZARA. Saldo insuficiente'],
    ['es.lacaixa.mobile.android.newwapicon', 'CaixaBank', 'Compra anulada de 9,99 € en NETFLIX.COM'],
    ['es.ingdirect.android', 'ING', 'Tu tarjeta ha sido rechazada en AMAZON por 30 €'],
    ['com.revolut.revolut', 'Revolut', 'Has recibido 20 € de Pedro'],
  ];
  for (const [pkg, title, text] of no) it(`no: ${text}`, () => expect(parse(pkg, title, text)).toBeNull());

  const yes: [string, string, string, number][] = [
    ['com.bbva.bbvacontigo', 'BBVA', 'Pago con tarjeta *1234 de 3,20 € en CAFETERIA LUNA. Saldo disponible 1.234,56 €', 320],
    ['es.bancosantander.apps', 'Santander', 'Se ha cargado un recibo de 54,20 € de IBERDROLA', 5420],
    ['es.ingdirect.android', 'ING', 'Recibo domiciliado de 35 € de VODAFONE', 3500],
  ];
  for (const [pkg, title, text, cents] of yes) it(`sí: ${text}`, () => expect(parse(pkg, title, text)?.amount).toBe(cents));
});

describe('nombres de comercio que no lo son', () => {
  it('«en tu cuenta» no es el comercio', () => {
    expect(parse('com.bbva.bbvacontigo', 'BBVA', 'Cuota del préstamo: 250,00 € cargados en tu cuenta')?.merchant).not.toMatch(/cuenta/i);
  });
  it('«en el extranjero» no es el comercio', () => {
    expect(parse('es.bancosantander.apps', 'Santander', 'Compra en el extranjero: 25,00 USD (23,10 €) en AMAZON.COM')?.merchant).toBe('AMAZON.COM');
  });
  it('«EUR» detrás del importe no es el comercio', () => {
    expect(parse('com.paypal.android.p2pmobile', 'PayPal', 'Has enviado 15,00 € EUR a Vinted')?.merchant).toBe('Vinted');
  });
  it('«¿Has hecho tú esta compra?» es una pregunta del banco, no un pago', () => {
    expect(parse('es.bancosantander.apps', 'Santander', '¿Has hecho tú esta compra de 300 € en APPLE.COM? Responde SI o NO')).toBeNull();
  });
});
