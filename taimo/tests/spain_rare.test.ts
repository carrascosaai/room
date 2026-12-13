import { describe, expect, it } from 'vitest';

import { parsePaymentNotification, type RawNotification } from '../src/domain/notifications';

/**
 * Casos raros de la vida real: bancos pequeños que Taimo no conoce por nombre,
 * Bizum enviados, recibos domiciliados y avisos que parecen pagos pero no lo son
 * (denegados, anulados, retenciones de gasolinera, cajero). Ejemplos realistas,
 * no copias de avisos reales.
 */
const at = '2026-12-13T10:00:00.000Z';
const n = (pkg: string, title: string, text: string): RawNotification => ({ package: pkg, title, text, postedAt: at });
const parse = (x: RawNotification) => parsePaymentNotification(x, { home: 'EUR' });

const PAYMENTS: [string, RawNotification, number, string][] = [
  // Bancos pequeños sin «tarjeta» en el texto: se reconocen por ser una app de banco.
  ['Ibercaja', n('es.ibercaja.ibercajaapp', 'Ibercaja', 'Has pagado 12,30 € en ALCAMPO'), 1230, 'ALCAMPO'],
  ['Cajamar', n('es.cajamar.wefferent', 'Cajamar', 'Compra de 7,80 € en CONSUM'), 780, 'CONSUM'],
  ['Caja Rural', n('com.rsi.ruralvia', 'Ruralvía', 'Pago de 21,00 EUR en GASOLINERA BP'), 2100, 'GASOLINERA BP'],
  ['Laboral Kutxa', n('com.laboralkutxa.app', 'Laboral Kutxa', 'Compra 9,40 € BM SUPERMERCADOS'), 940, 'BM SUPERMERCADOS'],
  ['Trade Republic', n('de.traderepublic.app', 'Trade Republic', 'Kartenzahlung 15,99 € bei SPOTIFY'), 1599, 'SPOTIFY'],
  ['Wizink', n('com.wizink.app', 'WiZink', 'Compra de 49,90 € en MEDIA MARKT'), 4990, 'MEDIA MARKT'],
  ['Pibank', n('es.pibank.app', 'Pibank', 'Has realizado un pago de 4,50 € en CAFETERIA SOL'), 450, 'CAFETERIA SOL'],
  // Bizum que tú envías: es dinero que sale.
  ['Bizum enviado', n('com.bbva.bbvacontigo', 'Bizum', 'Has enviado un Bizum de 15,00 € a Lucía'), 1500, 'Lucía'],
  ['Bizum enviado (imagin)', n('com.imaginbank.app', 'imagin', 'Bizum enviado: 8,00 € a Carlos'), 800, 'Carlos'],
  // Recibos domiciliados.
  ['Recibo', n('es.lacaixa.mobile.android.newwapicon', 'CaixaBank', 'Se ha cargado un recibo de 54,30 € de ENDESA'), 5430, 'ENDESA'],
  ['Adeudo', n('es.ingdirect.android', 'ING', 'Adeudo de 29,99 € de VODAFONE'), 2999, 'VODAFONE'],
  // Formatos de importe poco habituales.
  ['Importe con EUR delante', n('es.bancosantander.apps', 'Santander', 'Compra con tarjeta EUR 3,20 en BAR MANOLO'), 320, 'BAR MANOLO'],
  ['Miles con punto', n('com.bbva.bbvacontigo', 'BBVA', 'Compra con tu tarjeta ·1234 por 1.249,00 € en EL CORTE INGLES'), 124900, 'EL CORTE INGLES'],
];

describe('casos raros que sí son gastos', () => {
  it.each(PAYMENTS)('%s', (_name, notif, amount, merchant) => {
    const r = parse(notif);
    expect(r, JSON.stringify(notif)).not.toBeNull();
    expect(r!.amount).toBe(amount);
    expect(r!.merchant.toLowerCase()).toContain(merchant.toLowerCase());
  });
});

const NOT_PAYMENTS: [string, RawNotification][] = [
  ['Compra denegada', n('com.bbva.bbvacontigo', 'BBVA', 'Compra denegada de 23,40 € en MERCADONA por saldo insuficiente')],
  ['Compra anulada', n('es.bancosantander.apps', 'Santander', 'Se ha anulado la compra de 12,00 € en ZARA')],
  ['Operación cancelada', n('es.ingdirect.android', 'ING', 'Operación cancelada: 9,99 € en AMAZON')],
  ['Retención gasolinera', n('es.lacaixa.mobile.android.newwapicon', 'CaixaBank', 'Preautorización de 1,00 € en REPSOL con tu tarjeta')],
  ['Cajero', n('com.bbva.bbvacontigo', 'BBVA', 'Retirada de efectivo de 50,00 € en cajero con tu tarjeta ·1234')],
  ['Reintegro', n('es.bancosantander.apps', 'Santander', 'Reintegro en cajero 100,00 EUR tarjeta *5678')],
  ['Bizum pedido', n('com.bbva.bbvacontigo', 'Bizum', 'Ana te pide 10,00 € por Bizum')],
  ['Bizum recibido', n('com.imaginbank.app', 'imagin', 'Te han enviado un Bizum de 8,00 €')],
  ['Traspaso entre tus cuentas', n('es.ingdirect.android', 'ING', 'Traspaso de 200,00 € entre tus cuentas')],
  ['Límite de tarjeta', n('com.bbva.bbvacontigo', 'BBVA', 'Has superado el 80% del límite de tu tarjeta: 800,00 €')],
  ['Banco desconocido, publicidad', n('es.bancopequeno.app', 'Banco Pequeño', 'Gana 50 € con tu nueva cuenta')],
  ['App de tienda (no banco)', n('com.zara.app', 'Zara', 'Tu pedido de 39,95 € está en camino')],
];

describe('casos raros que NO son gastos', () => {
  it.each(NOT_PAYMENTS)('%s', (_name, notif) => {
    expect(parse(notif)).toBeNull();
  });
});
