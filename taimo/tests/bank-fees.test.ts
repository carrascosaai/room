import { describe, expect, it } from 'vitest';

import { bankFees, findMoneyBack } from '../src/domain/moneyback';
import type { Expense } from '../src/domain/types';

let n = 0;
const ex = (merchant: string, amount: number, date: string): Expense => ({ id: `f${++n}`, amount, merchant, category: 'otros', date, source: 'notificacion' });
const today = new Date('2026-12-18T12:00:00');

describe('Comisiones del banco', () => {
  it('suma las comisiones del último año en un solo aviso', () => {
    const r = bankFees([ex('COMISION MANTENIMIENTO', 500, '2026-12-01T09:00:00'), ex('Comisión mantenimiento', 500, '2026-09-01T09:00:00'), ex('Cuota tarjeta', 3000, '2026-03-02T09:00:00'), ex('Comisión', 400, '2025-06-01T09:00:00')], today);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ kind: 'bankFee', amount: 4000, id: 'fee-2026' });
  });

  it('no avisa si la última comisión es antigua', () => {
    expect(bankFees([ex('COMISION MANTENIMIENTO', 500, '2026-08-01T09:00:00')], today)).toEqual([]);
  });

  it('no confunde comercios normales ni Comisiones Obreras', () => {
    expect(bankFees([ex('Comisiones Obreras', 1200, '2026-12-01T09:00:00'), ex('Mercadona', 3000, '2026-12-10T09:00:00'), ex('Mantenimiento coche', 9000, '2026-12-10T09:00:00')], today)).toEqual([]);
  });

  it('sale en la lista de dinero que es tuyo y se puede descartar', () => {
    const exps = [ex('Overdraft fee', 1500, '2026-12-10T09:00:00')];
    expect(findMoneyBack({ expenses: exps }, today).map((m) => m.kind)).toContain('bankFee');
    expect(findMoneyBack({ expenses: exps, moneyBack: { dismissed: ['fee-2026'], recovered: [] } }, today).map((m) => m.kind)).not.toContain('bankFee');
  });

  it('una comisión mensual no sale además como «suscripción nueva»', () => {
    const exps = [ex('COMISION MANTENIMIENTO', 500, '2026-10-01T09:00:00'), ex('COMISION MANTENIMIENTO', 500, '2026-11-01T09:00:00'), ex('COMISION MANTENIMIENTO', 500, '2026-12-01T09:00:00')];
    const kinds = findMoneyBack({ expenses: exps }, today).map((m) => m.kind);
    expect(kinds).toEqual(['bankFee']);
  });
});
