import { describe, expect, it } from 'vitest';
import { parseBankNotice } from '../src/domain/notifications';

// Avisos típicos de Revolut que no son un pago hecho.
describe('Revolut: recargas, pagos programados y peticiones', () => {
  it('no se apuntan', () => {
    for (const t of [
      'Recarga completada\nSe han añadido 100 € a tu cuenta con Apple Pay',
      'Se ha añadido 50 € a tu cuenta',
      'Pago programado\nMañana enviaremos 300 € a Casero',
      'Gasto compartido\nAna te ha pedido 12 € por Cena',
      'Laura ha solicitado 20 € a través de Revolut',
    ]) expect(parseBankNotice(t, 'Revolut', { home: 'EUR' }), t).toBeNull();
  });

  it('los pagos de verdad siguen apuntándose', () => {
    expect(parseBankNotice('Pago con tarjeta\nHas pagado 12,40 € en Mercadona 🛒', 'Revolut', { home: 'EUR' })).toMatchObject({ amount: 1240, merchant: 'Mercadona' });
    expect(parseBankNotice('Has enviado 10 € a Laura García', 'Revolut', { home: 'EUR' })?.amount).toBe(1000);
    expect(parseBankNotice('Netflix\nHas pagado 13,99 € en Netflix 📺', 'Revolut', { home: 'EUR' })?.merchant).toBe('Netflix');
  });
});
