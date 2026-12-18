import { describe, expect, it } from 'vitest';
import { pendingKind } from '../src/domain/capture';
import { parseSalary, sinceSalary } from '../src/domain/incoming';
import { parseBankNotice, parsePaymentNotification } from '../src/domain/notifications';
import { initialState, reducer } from '../src/store/store';

const at = '2026-12-01T08:00:00.000Z';

describe('Nómina', () => {
  it('lee avisos reales de nómina', () => {
    for (const text of [
      'Has recibido tu nómina de 1.850,00 €',
      'Ingreso de nómina: +1.850,00 EUR en tu cuenta ··1234',
      'Te hemos ingresado la nómina. Importe: 1.850,00 €',
      'Abono de nómina 1.850,00€',
      'Your salary of €1,850.00 has been credited',
      'Transferencia entrante\n+1.850,00 € Nómina diciembre EMPRESA SL',
      'Has recibido la nómina: 1.850,00 €',
      'NÓMINA INGRESADA 1.850,00 EUR',
      'Has recibido una transferencia de ACME SOLUCIONES TECNOLOGICAS SL por 1.850,00 €. Concepto: NOMINA DICIEMBRE 2026',
      'Ingreso recibido\n1.850,00 €\nConcepto: NOMINA DIC',
      'Ya has cobrado la nómina: 1.850,00 €. Si no reconoces este movimiento, llámanos',
      'Tu nómina ha llegado: 1.850,00 €',
      'Abono de haberes 1.850,00 €',
      'Paga extra ingresada: 1.850,00 €',
      'Ingreso de tu pensión: 1.850,00 €',
      'Abono pensión INSS 1.850,00 €',
      'Te hemos ingresado la prestación por desempleo: 1.850,00 €',
      'Ingreso SEPE 1.850,00 €',
      'Has recibido tu sueldo: 1.850,00 €',
      'Payday! Your salary of €1,850.00 has arrived',
      'Your wages of €1,850.00 were paid into your account',
      'Ingrés de nòmina: 1.850,00 €',
    ]) expect(parseSalary({ text, postedAt: at }), text).toEqual({ amount: 185000, date: at });
  });

  it('los anuncios no son nómina', () => {
    for (const text of [
      'Domicilia tu nómina y llévate 200 €',
      'Trae tu nómina y gana hasta 400 €',
      'Anticipo de nómina de hasta 1.000 € sin intereses',
      'Si recibes tu nómina este mes, te regalamos 50 €',
      'Compra de 12,50 € en MERCADONA',
      'Te regalamos 50 € al traer tu nómina',
      'Cobra tu nómina hasta 2 días antes. Gratis.',
      'Get paid up to 2 days early: your salary, €0 fees',
      'Has enviado 800,00 € a Ana. Concepto: nómina enero',
      'Transferencia realizada: Nómina empleada hogar 800,00 €',
      'Aportación a tu plan de pensiones: 100,00 €',
      'Cargo Seguridad Social autónomos 300,00 €',
      'Has pagado 40,00 € en Pensión Rosa',
      'Solicita tu prestación por desempleo online. Ingreso hasta 1.200 €',
      'Recibo de nómina de diciembre disponible: 1.850,00 €',
    ]) expect(parseSalary({ text }), text).toBeNull();
  });

  it('nunca es un gasto', () => {
    expect(parseBankNotice('Has recibido tu nómina de 1.850,00 €', 'BBVA', { home: 'EUR' })).toBeNull();
    expect(parsePaymentNotification({ package: 'com.bbva.bbvacontigo', title: 'BBVA', text: 'Has recibido tu nómina de 1.850,00 €', postedAt: at }, { home: 'EUR' })).toBeNull();
    expect(pendingKind({ kind: 'salary', package: 'com.bbva.bbvacontigo' }, 'android')).toBe('salary');
  });

  it('guarda solo la más reciente', () => {
    let s = reducer(initialState, { type: 'setSalary', salary: { amount: 185000, date: '2026-12-01T08:00:00Z' } });
    s = reducer(s, { type: 'setSalary', salary: { amount: 100, date: '2026-11-01T08:00:00Z' } });
    expect(s.salary?.amount).toBe(185000);
  });

  it('cuenta lo gastado desde la nómina y deja de enseñarlo a los 40 días', () => {
    const now = new Date('2026-12-10T12:00:00Z');
    expect(sinceSalary({ amount: 185000, date: at }, () => 42000, now)).toEqual({ date: at, spent: 42000, left: 143000 });
    expect(sinceSalary({ amount: 185000, date: at }, () => 0, new Date('2027-01-20T12:00:00Z'))).toBeNull();
    expect(sinceSalary(undefined, () => 0, now)).toBeNull();
  });
});
