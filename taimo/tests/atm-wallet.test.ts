import { describe, expect, it } from 'vitest';
import { parseCashWithdrawal } from '../src/domain/incoming';
import { pendingKind } from '../src/domain/capture';
import { parsePaymentNotification } from '../src/domain/notifications';

const at = '2026-12-18T10:00:00.000Z';

// Lo sacado del cajero pasa al monedero de efectivo; no es un gasto.
describe('cajero → monedero', () => {
  it('se lee lo sacado', () => {
    expect(parseCashWithdrawal({ title: 'BBVA', text: 'Retirada de efectivo de 50,00 € en cajero *1234', postedAt: at })).toEqual({ amount: 5000, date: at });
    expect(parseCashWithdrawal({ title: 'Santander', text: 'Has sacado 20 € en el cajero de C/ Mayor' })?.amount).toBe(2000);
    expect(parseCashWithdrawal({ title: 'ING', text: 'Reintegro en cajero: 100,00 EUR' })?.amount).toBe(10000);
  });
  it('comisiones, operaciones denegadas, compras y otra moneda: no', () => {
    expect(parseCashWithdrawal({ title: 'BBVA', text: 'Comisión por retirada de efectivo en cajero: 2,00 €' })).toBeNull();
    expect(parseCashWithdrawal({ title: 'BBVA', text: 'Retirada de efectivo de 50 € denegada' })).toBeNull();
    expect(parseCashWithdrawal({ title: 'BBVA', text: 'Pago con tarjeta de 50 € en MERCADONA' })).toBeNull();
    expect(parseCashWithdrawal({ title: 'Revolut', text: 'ATM withdrawal: £50.00' })).toBeNull();
  });
  it('nunca se apunta como gasto, y Android lo guarda aparte', () => {
    expect(parsePaymentNotification({ package: 'com.bbva.bbvacontigo', title: 'BBVA', text: 'Retirada de efectivo de 50,00 € en cajero *1234', postedAt: at })).toBeNull();
    expect(pendingKind({ package: 'com.bbva.bbvacontigo', kind: 'cash' }, 'android')).toBe('cash');
  });
});
