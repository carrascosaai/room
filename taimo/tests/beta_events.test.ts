import { describe, expect, it } from 'vitest';

import { eventForAction } from '../src/domain/betaEvents';

const SECRET = ['Mercadona', 'Lucía', '600111222', 'ES91', 'nota privada'];
const noSecrets = (o: unknown) => {
  const s = JSON.stringify(o);
  for (const x of SECRET) expect(s).not.toContain(x);
  // Ningún importe: solo recuentos pequeños (platos, personas) o textos de tipo.
  expect(s).not.toMatch(/1240|2350/);
};

describe('Beta: qué se mide (nunca datos personales)', () => {
  it('un pago detectado solo dice por dónde llegó y de qué app', () => {
    const ev = eventForAction({ type: 'addExpense', expense: { id: 'x', amount: 1240, merchant: 'Mercadona', source: 'notificacion', app: 'com.bbva.bbvacontigo', note: 'nota privada' } });
    expect(ev).toEqual({ event: 'capture_auto', props: { via: 'android', bank: 'com.bbva.bbvacontigo' } });
    noSecrets(ev);
    expect(eventForAction({ type: 'addExpense', expense: { amount: 2350, merchant: 'Mercadona', source: 'notificacion', app: 'ios:BBVA' } })?.props?.via).toBe('ios_bank');
    expect(eventForAction({ type: 'addExpense', expense: { amount: 2350, merchant: 'Mercadona', source: 'applepay' } })?.props?.via).toBe('apple_pay');
  });

  it('un gasto a mano o una mesa no llevan importes, nombres ni cómo cobras', () => {
    noSecrets(eventForAction({ type: 'addExpense', expense: { amount: 1240, merchant: 'Mercadona', source: 'manual', groupId: 'g' } }));
    const mesa = eventForAction({
      type: 'createTable',
      bill: { id: 'b', m: 'Mercadona', t: 'Lucía', p: { bizum: '600111222', iban: 'ES91' }, i: [['Paella', 2350], ['Vino', 1240]], n: 4 },
      expense: { amount: 3590 },
    });
    expect(mesa).toEqual({ event: 'mesa_created', props: { items: 2, people: 4 } });
    noSecrets(mesa);
    const claim = eventForAction({ type: 'tableClaim', claim: { b: 'b', w: 'Lucía', a: 1240, k: 'cash' } });
    expect(claim).toEqual({ event: 'mesa_claim_applied', props: { cash: true } });
    noSecrets(claim);
  });

  it('lo que no importa para la beta no se mide', () => {
    expect(eventForAction({ type: 'setTheme', theme: 'dark' })).toBeNull();
    expect(eventForAction({ type: 'setPayment', payment: { bizum: '600111222' } })).toBeNull();
    expect(eventForAction({ type: 'hydrate' })).toBeNull();
  });
});
