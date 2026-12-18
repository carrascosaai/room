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

describe('Comisión del cajero', () => {
  it('separa lo sacado y la comisión', async () => {
    const { atmFee, parseCashWithdrawal } = await import('../src/domain/incoming');
    const text = 'Retirada de efectivo de 50,00 € en cajero. Comisión: 2,00 €';
    expect(parseCashWithdrawal({ title: 'BBVA', text })?.amount).toBe(5000);
    expect(atmFee({ title: 'BBVA', text })).toBe(200);
    expect(parseCashWithdrawal({ title: 'ING', text: 'Has sacado 20 € del cajero (comisión de 1,80 €)' })?.amount).toBe(2000);
    expect(atmFee({ title: 'ING', text: 'Has sacado 20 € del cajero (comisión de 1,80 €)' })).toBe(180);
  });

  it('un aviso solo de comisión no es dinero sacado', async () => {
    const { atmFee, parseCashWithdrawal } = await import('../src/domain/incoming');
    const text = 'Comisión por retirada de efectivo en cajero: 2,00 €';
    expect(parseCashWithdrawal({ title: 'BBVA', text })).toBeNull();
    expect(atmFee({ title: 'BBVA', text })).toBe(200);
    expect(atmFee({ title: 'BBVA', text: 'Retirada de efectivo de 50,00 € en cajero' })).toBe(0);
    const free = 'Retirada en cajero sin comisión de 50,00 €';
    expect(parseCashWithdrawal({ title: 'BBVA', text: free })?.amount).toBe(5000);
    expect(atmFee({ title: 'BBVA', text: free })).toBe(0);
    expect(atmFee({ title: 'BBVA', text: 'Retirada de 50,00 € en cajero. Comisión: 0,00 €' })).toBe(0);
  });

  it('la comisión apuntada cuenta en «Comisiones del banco»', async () => {
    const { bankFees } = await import('../src/domain/moneyback');
    const today = new Date('2026-12-18T12:00:00');
    const e = (merchant: string) => ({ id: merchant, merchant, amount: 200, category: 'otros' as const, date: '2026-12-10T10:00:00', source: 'notificacion' as const });
    for (const m of ['Comisión del cajero', 'ATM fee', 'Comissió del caixer', 'Commissione prelievo', 'Kutxazainaren komisioa']) expect(bankFees([e(m)], today), m).toHaveLength(1);
  });
});
