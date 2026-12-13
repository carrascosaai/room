import { describe, expect, it } from 'vitest';

import { parsePaymentNotification, type RawNotification } from '../src/domain/notifications';

/**
 * Toda la banca española × todas las formas habituales de avisar de un pago.
 * Los textos son ejemplos escritos imitando el estilo de los avisos (no copias
 * de avisos reales): sirven para asegurar que ninguna forma típica se escapa y
 * que nada que no sea un gasto se apunta.
 */
const BANKS: [string, string][] = [
  ['com.bbva.bbvacontigo', 'BBVA'],
  ['es.bancosantander.apps', 'Santander'],
  ['es.lacaixa.mobile.android.newwapicon', 'CaixaBank'],
  ['com.imaginbank.app', 'imagin'],
  ['es.ingdirect.android', 'ING'],
  ['com.openbank.app', 'Openbank'],
  ['net.inverline.bancosabadell.officelocator.android', 'Sabadell'],
  ['es.bankinter.bankingapp', 'Bankinter'],
  ['com.kutxabank.android', 'Kutxabank'],
  ['es.unicajabanco.app', 'Unicaja'],
  ['com.abanca.bancamovil', 'ABANCA'],
  ['es.evobanco.bancamovil', 'EVO Banco'],
  ['es.ibercaja.ibercajaapp', 'Ibercaja'],
  ['es.cajamar.wefferent', 'Cajamar'],
  ['com.rsi.ruralvia', 'Caja Rural'],
  ['com.laboralkutxa.app', 'Laboral Kutxa'],
  ['es.pibank.app', 'Pibank'],
  ['com.wizink.app', 'WiZink'],
  ['com.revolut.revolut', 'Revolut'],
  ['de.number26.android', 'N26'],
  ['com.bunq.android', 'bunq'],
  ['de.traderepublic.app', 'Trade Republic'],
  ['es.bancocaminos.app', 'Banco Caminos'],
  ['es.cajaingenieros.app', 'Caja de Ingenieros'],
  ['com.cajasiete.app', 'Cajasiete'],
];

const at = '2026-12-13T10:00:00.000Z';
const parse = (pkg: string, title: string, text: string) =>
  parsePaymentNotification({ package: pkg, title, text, postedAt: at } as RawNotification, { home: 'EUR' });

/** Formas de avisar de un pago de 12,40 € en MERCADONA. */
const PAYMENT_TEXTS = [
  'Compra con tarjeta ****1234 de 12,40 € en MERCADONA',
  'Has pagado 12,40 € en MERCADONA con tu tarjeta terminada en 1234',
  'Pago de 12,40 EUR en MERCADONA',
  'Compra de 12,40 € en MERCADONA aprobada',
  'Operación con tarjeta: MERCADONA 12,40 €',
  'Se ha realizado un cargo de 12,40 € en tu tarjeta ...1234 en MERCADONA',
  'Pago con Google Pay de 12,40 € en MERCADONA',
  'Pago con Apple Pay de 12,40 € en MERCADONA',
  'Pago sin contacto 12,40 € MERCADONA',
  'Compra online de 12,40 € en MERCADONA',
  'Has realizado una compra de 12,40 € en MERCADONA',
  'Tarjeta *1234: compra 12,40 EUR MERCADONA',
  'MERCADONA · 12,40 €',
  '12,40 € en MERCADONA',
];

describe('toda la banca: un pago con tarjeta se apunta, con importe y comercio', () => {
  for (const [pkg, bank] of BANKS) {
    it.each(PAYMENT_TEXTS)(`${bank}: %s`, (text) => {
      const r = parse(pkg, bank, text);
      expect(r, `${bank} · ${text}`).not.toBeNull();
      expect(r!.amount).toBe(1240);
      expect(r!.currency).toBe('EUR');
      expect(r!.merchant.toUpperCase()).toContain('MERCADONA');
    });
  }
});

describe('toda la banca: otros pagos típicos', () => {
  for (const [pkg, bank] of BANKS) {
    it(`${bank}: compra en dólares de viaje`, () => {
      const r = parse(pkg, bank, 'Compra con tarjeta de 25,00 USD en STARBUCKS NEW YORK');
      expect(r?.amount).toBe(2500);
      expect(r?.currency).toBe('USD');
    });
    it(`${bank}: importe con miles`, () => {
      expect(parse(pkg, bank, 'Compra con tarjeta de 1.249,00 € en EL CORTE INGLES')?.amount).toBe(124900);
    });
    it(`${bank}: Bizum enviado`, () => {
      const r = parse(pkg, bank, 'Has enviado un Bizum de 15,00 € a Lucía');
      expect(r?.amount).toBe(1500);
      expect(r?.merchant).toContain('Lucía');
    });
    it(`${bank}: recibo domiciliado`, () => {
      const r = parse(pkg, bank, 'Se ha cargado un recibo de 54,30 € de ENDESA');
      expect(r?.amount).toBe(5430);
      expect(r?.merchant.toUpperCase()).toContain('ENDESA');
    });
  }
});

/** Avisos con dinero que NO son un gasto tuyo. */
const NOT_PAYMENT_TEXTS = [
  'Has recibido una transferencia de 500,00 €',
  'Te han devuelto 12,40 € de AMAZON',
  'Tu nómina de 1.500,00 € ya está en tu cuenta',
  'Has recibido un Bizum de 20,00 € de Ana',
  'Ana te pide 10,00 € por Bizum',
  'Compra denegada de 12,40 € en MERCADONA',
  'Se ha anulado la compra de 12,40 € en MERCADONA',
  'Devolución de 12,40 € en tu tarjeta ****1234 de ZARA',
  'Código para confirmar tu compra de 12,40 € en AMAZON: 123456',
  'Introduce el código 482913 para confirmar el pago de 12,40 € en AMAZON',
  'Saldo de tu cuenta: 1.234,56 €',
  'El recibo de 54,30 € de ENDESA se cargará mañana en tu cuenta',
  'Retirada de efectivo de 50,00 € en cajero con tu tarjeta ****1234',
  'Traspaso de 200,00 € entre tus cuentas realizado',
  'Ingreso de 300,00 € en tu cuenta',
  'Has recibido 4,20 € de cashback',
  'Consigue 50 € por traer a un amigo',
];

describe('toda la banca: lo que no es un gasto no se apunta', () => {
  for (const [pkg, bank] of BANKS) {
    it.each(NOT_PAYMENT_TEXTS)(`${bank}: %s`, (text) => {
      expect(parse(pkg, bank, text), `${bank} · ${text}`).toBeNull();
    });
  }
});

describe('carteras y apps de pago', () => {
  it('Google Wallet: el comercio va en el título', () => {
    const r = parse('com.google.android.apps.walletnfcrel', 'MERCADONA', '12,40 € con Visa ••1234');
    expect(r?.amount).toBe(1240);
    expect(r?.merchant).toBe('MERCADONA');
  });
  it('Samsung Wallet', () => {
    const r = parse('com.samsung.android.spay', 'MERCADONA', '12,40 € · Mastercard •1234');
    expect(r?.amount).toBe(1240);
    expect(r?.merchant).toContain('MERCADONA');
  });
  it('PayPal', () => {
    const r = parse('com.paypal.android.p2pmobile', 'PayPal', 'Has enviado un pago de 12,40 € a Vinted');
    expect(r?.amount).toBe(1240);
    expect(r?.merchant).toContain('Vinted');
  });
  it('Wise en inglés', () => {
    const r = parse('com.transferwise.android', 'Wise', 'You spent 12.40 EUR at MERCADONA');
    expect(r?.amount).toBe(1240);
    expect(r?.merchant).toContain('MERCADONA');
  });
  it('SMS del banco (app de mensajes)', () => {
    const r = parse('com.google.android.apps.messaging', 'BBVA', 'BBVA: Compra con tarjeta ****1234 de 12,40 EUR en MERCADONA el 13/12');
    expect(r?.amount).toBe(1240);
    expect(r?.merchant).toContain('MERCADONA');
  });
  it('Una app que no es de un banco no apunta nada sin tarjeta', () => {
    expect(parse('com.glovo', 'Glovo', 'Tu pedido de 12,40 € está en camino')).toBeNull();
    expect(parse('com.amazon.mShop.android.shopping', 'Amazon', 'Pedido de 12,40 € enviado')).toBeNull();
  });
});

describe('Bizum: los que envías se apuntan, los que recibes o te piden no', () => {
  const SENT: [string, string][] = [
    ['Has enviado un Bizum de 15,00 € a Lucía', 'Lucía'],
    ['Bizum enviado: 15,00 € a Lucía', 'Lucía'],
    ['Bizum de 15,00 € enviado a Lucía', 'Lucía'],
    ['Has enviado 15,00 € a Lucía con Bizum', 'Lucía'],
    ['Envío Bizum 15,00 EUR a LUCIA GARCIA', 'LUCIA GARCIA'],
    ['Bizum realizado. Importe: 15,00 €. Destinatario: Lucía', 'Lucía'],
    ['Pago con Bizum de 15,00 € a Lucía', 'Lucía'],
    ['Has pagado 15,00 € con Bizum en AMAZON', 'AMAZON'],
  ];
  for (const [pkg, bank] of BANKS) {
    it.each(SENT)(`${bank}: %s`, (text, who) => {
      const r = parse(pkg, 'Bizum', text);
      expect(r?.amount).toBe(1500);
      expect(r?.merchant).toBe(who);
    });
    it.each(['Has recibido un Bizum de 15,00 € de Lucía', 'Lucía te ha enviado 15,00 € por Bizum', 'Lucía te pide 15,00 € por Bizum'])(`${bank}: no apunta «%s»`, (text) => {
      expect(parse(pkg, 'Bizum', text)).toBeNull();
    });
  }
});
