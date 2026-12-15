import { describe, expect, it } from 'vitest';

import { parseCaptureParams } from '../src/domain/capture';

const now = new Date('2026-12-15T10:00:00Z');

describe('enlace de captura con el texto del aviso del banco (iPhone, iOS 27)', () => {
  it('apunta un pago con tarjeta a partir del texto', () => {
    const p = parseCaptureParams({ text: 'Compra con tarjeta 12,40 EUR en MERCADONA', app: 'BBVA' }, {}, now, 'Pago', 'EUR');
    expect(p).not.toBeNull();
    expect(p!.amount).toBe(1240);
    expect(p!.merchant.toLowerCase()).toContain('mercadona');
    expect(p!.source).toBe('notificacion');
    expect(p!.card).toBe('BBVA');
  });

  it('no apunta dinero recibido ni códigos', () => {
    expect(parseCaptureParams({ text: 'Has recibido un Bizum de 20,00 € de Ana', app: 'BBVA' }, {}, now)).toBeNull();
    expect(parseCaptureParams({ text: 'Tu código de verificación es 123456', app: 'BBVA' }, {}, now)).toBeNull();
  });

  it('rechaza textos enormes', () => {
    expect(parseCaptureParams({ text: 'Compra 1,00 € ' + 'x'.repeat(700) }, {}, now)).toBeNull();
  });

  it('el enlace de Apple Pay sigue igual', () => {
    expect(parseCaptureParams({ amount: '5,00 €', merchant: 'Pret' }, {}, now)!.amount).toBe(500);
  });
});
