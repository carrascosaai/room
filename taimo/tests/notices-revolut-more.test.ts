import { describe, expect, it } from 'vitest';
import { parseIncoming } from '../src/domain/incoming';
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
      'Scheduled payment\nTomorrow we will send €300 to Landlord',
      'Payment declined ❌\nYour payment of €21.78 to Claude failed because your balance is too low',
      'Balance below €30 👀\nTop up now to make sure your next transaction goes through',
      'Top-up of €100 completed',
      'Ana requested €12 for Dinner',
    ]) expect(parseBankNotice(t, 'Revolut', { home: 'EUR' }), t).toBeNull();
  });

  it('los pagos de verdad siguen apuntándose', () => {
    expect(parseBankNotice('Pago con tarjeta\nHas pagado 12,40 € en Mercadona 🛒', 'Revolut', { home: 'EUR' })).toMatchObject({ amount: 1240, merchant: 'Mercadona' });
    expect(parseBankNotice('Has enviado 10 € a Laura García', 'Revolut', { home: 'EUR' })?.amount).toBe(1000);
    expect(parseBankNotice('Netflix\nHas pagado 13,99 € en Netflix 📺', 'Revolut', { home: 'EUR' })?.merchant).toBe('Netflix');
  });

  it('en inglés: pagos sí, lo recibido va aparte', () => {
    expect(parseBankNotice('Apple\nYou paid €0.99 at Apple ⚒️\n⚠️ Pocket EUR balance: €27.97', 'Revolut', { home: 'EUR' })).toMatchObject({ amount: 99, merchant: 'Apple' });
    expect(parseIncoming({ text: 'Laura García sent you €15' }, 'a')).toMatchObject({ amount: 1500 });
    expect(parseIncoming({ text: 'You received €20 from Laura García' }, 'b')).toMatchObject({ amount: 2000, from: 'Laura García' });
    expect(parseIncoming({ text: 'You got paid 20 EUR by Laura García' }, 'c')).toMatchObject({ amount: 2000, from: 'Laura García' });
    expect(parseBankNotice('Laura García sent you €15', 'Revolut', { home: 'EUR' })).toBeNull();
  });
});
