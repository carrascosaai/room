import { describe, expect, it } from 'vitest';
import { categorize } from '../src/domain/categorize';
import { parseBankNotice, parsePaymentNotification } from '../src/domain/notifications';

// Avisos reales de Revolut que llegaron al iPhone de Fernando por Atajos (18-12-2026).
describe('Avisos reales de Revolut', () => {
  it('pago en Apple: importe bueno (no el saldo del Pocket) y sin emoji en el nombre', () => {
    const r = parseBankNotice('Apple\nHas pagado 0,99 € en Apple ⚒️\n⚠️ Saldo del Pocket EUR: 27,97 €', 'Revolut', { home: 'EUR' });
    expect(r).toMatchObject({ amount: 99, merchant: 'Apple' });
    expect(r?.category).not.toBe('otros');
    const a = parsePaymentNotification({ package: 'com.revolut.revolut', title: 'Apple', text: 'Has pagado 0,99 € en Apple ⚒️\n⚠️ Saldo del Pocket EUR: 27,97 €', postedAt: '2026-12-18T12:00:00.000Z' }, { home: 'EUR' });
    expect(a).toMatchObject({ amount: 99, merchant: 'Apple' });
  });

  it('lo que no es un pago no se apunta', () => {
    for (const text of [
      'Saldo por debajo de €30 👀\nSaldo por debajo de €30 👀\nRecarga tu cuenta ahora para pagar tu próxima transacción sin problemas',
      'Pago rechazado ❌\nPago rechazado ❌\nTu pago de 21,78 € a Claude ha fallado porque el saldo es demasiado bajo. Añade dinero y vuelve a intentarlo',
      'Dale al play y revive 2026\nDale al play y revive 2026\n¿Ahorrador o disfrutón? Descúbrelo en My Recap.',
      'Airport Rides ya está aquí\nAirport Rides ya está aquí\nCanjea tus RevPoints: hasta 100 % menos en viajes. Sujeto a Términos y Condiciones',
      'Airport Rides ya está aquí\nCanjea tus RevPoints: hasta 30 € menos en tu trayecto al aeropuerto',
      'Reserva tu traslado al aeropuerto desde 25 € con Revolut',
      'La recompensa de 70 € te espera\nInvita a tus amigos a unirse a Revolut y llévate 70 € por cada registro válido hasta el 3 de enero. Sujeto a los Términos',
    ]) {
      expect(parseBankNotice(text, 'Revolut', { home: 'EUR' }), text).toBeNull();
      // Lo mismo en Android (aviso de la app de Revolut).
      const [title, ...body] = text.split('\n');
      expect(parsePaymentNotification({ package: 'com.revolut.revolut', title, text: body.join('\n'), postedAt: '2026-12-18T12:00:00.000Z' }, { home: 'EUR' }), text).toBeNull();
    }
  });

  it('«Apple» a secas es App Store o iCloud; «Apple Pay» es solo la forma de pago', () => {
    expect(categorize('Apple')).toBe('suscripciones');
    expect(categorize('APPLE STORE MADRID')).toBe('compras');
    expect(categorize('Apple Pay')).toBe('otros');
    expect(categorize('APPLE PAY MERCADONA')).toBe('super');
    expect(categorize('Applebee s')).not.toBe('suscripciones');
  });
});
