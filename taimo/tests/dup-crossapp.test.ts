import { describe, expect, it } from 'vitest';

import { findDuplicate } from '../src/domain/capture';
import { parsePaymentNotification } from '../src/domain/notifications';
import { expenseFromCapture, initialState } from '../src/store/store';
import type { Expense } from '../src/domain/types';

const at = (min: number) => new Date(Date.UTC(2026, 11, 17, 10, min)).toISOString();
const n = (pkg: string, title: string, text: string, min: number) => parsePaymentNotification({ package: pkg, title, text, postedAt: at(min) })!;

describe('el mismo pago avisado por dos apps', () => {
  it('Wallet ahora y el banco 25 minutos después cuentan una vez', () => {
    const wallet = n('com.google.android.apps.walletnfcrel', 'Mercadona', '12,40 €', 0);
    const bank = n('com.bbva.bbvacontigo', 'BBVA', 'Pago con tarjeta de 12,40 € en MERCADONA VALENCIA', 25);
    const { expense } = expenseFromCapture(initialState, wallet);
    expect(findDuplicate([expense as Expense], bank)).toBe(expense);
  });
  it('dos pagos iguales en comercios distintos con dos bancos sí cuentan dos veces', () => {
    const a = n('com.revolut.revolut', 'Revolut', 'Has pagado 2,00 € en Café Central', 0);
    const b = n('com.bbva.bbvacontigo', 'BBVA', 'Pago con tarjeta de 2,00 € en PARKING SABA', 20);
    const { expense } = expenseFromCapture(initialState, a);
    expect(findDuplicate([expense as Expense], b)).toBeUndefined();
  });
  it('dos cafés iguales en el mismo sitio con una hora de diferencia son dos pagos', () => {
    const a = n('com.revolut.revolut', 'Revolut', 'Has pagado 1,50 € en Café Central', 0);
    const b = n('com.revolut.revolut', 'Revolut', 'Has pagado 1,50 € en Café Central', 59);
    const { expense } = expenseFromCapture(initialState, a);
    expect(findDuplicate([expense as Expense], b)).toBeUndefined();
  });
});
