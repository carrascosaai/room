import { describe, expect, it } from 'vitest';
import { parseCashWithdrawal, parseIncoming } from '../src/domain/incoming';
import { parseBankNotice } from '../src/domain/notifications';

// iPhone (Atajos, iOS 27): el texto del aviso llega solo, sin título aparte.
describe('Avisos del banco en iPhone que no son pagos', () => {
  it('Bizum recibido: no es gasto y se guarda para saldar deudas', () => {
    const text = 'BBVA\nHas recibido un Bizum de 25,00 € de LAURA GARCIA';
    expect(parseBankNotice(text, 'BBVA', { home: 'EUR' })).toBeNull();
    expect(parseIncoming({ text }, 'x')).toMatchObject({ amount: 2500 });
  });

  it('Cajero: no es gasto y va al monedero', () => {
    const text = 'Santander\nRetirada de efectivo en cajero de 50,00 €';
    expect(parseBankNotice(text, 'Santander', { home: 'EUR' })).toBeNull();
    expect(parseCashWithdrawal({ text }, 'EUR')).toMatchObject({ amount: 5000 });
  });

  it('Una compra normal sigue siendo un gasto', () => {
    const text = 'BBVA\nCompra de 12,50 € en MERCADONA con tu tarjeta *1234';
    expect(parseBankNotice(text, 'BBVA', { home: 'EUR' })?.amount).toBe(1250);
    expect(parseIncoming({ text }, 'x')).toBeNull();
    expect(parseCashWithdrawal({ text }, 'EUR')).toBeNull();
  });
});
