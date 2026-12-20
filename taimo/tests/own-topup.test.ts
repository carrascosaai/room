import { describe, expect, it } from 'vitest';

import rules from '../modules/taimo-capture/android/src/main/assets/taimo_payment_rules.json';
import { isOwnTopUp, parseCaptureParams, pendingKind } from '../src/domain/capture';
import { parseBankNotice, parsePaymentNotification } from '../src/domain/notifications';
import { parseTopUp, seesPaymentsFrom, topUpDecision, topUpKey } from '../src/domain/topup';
import { initialState, migrate, reducer } from '../src/store/store';

// Fernando (20-12-2026): pasa dinero de BBVA a su tarjeta digital y con ella recarga
// Revolut. Ese dinero no está gastado hasta que paga con Revolut.
const bbva = (text: string) => parsePaymentNotification({ package: 'com.bbva.bbvacontigo', title: 'BBVA', text, postedAt: new Date().toISOString() } as never);

describe('mover dinero entre tus cuentas no es un gasto', () => {
  it.each([
    'Has recargado 50,00 € en tu tarjeta prepago',
    'Recarga de tu tarjeta digital por 50,00 €',
    'Has enviado 50,00 € a tu tarjeta digital',
    'Has traspasado 50,00 € a tu otra cuenta',
    'Compra de 50,00 € con tu tarjeta ··1234 en REVOLUT',
    'Has pagado 50,00 € en Revolut**4321* con tu tarjeta *1234',
    'Compra de 30,00 € en N26',
    'Compra de 30,00 € en MONZO',
  ])('Android: %s', (text) => expect(bbva(text)).toBeNull());

  it.each([
    'Has recargado 50,00 € en tu tarjeta prepago',
    'Compra de 50,00 € con tu tarjeta ··1234 en REVOLUT',
  ])('iPhone (aviso del banco): %s', (text) => expect(parseBankNotice(text, 'BBVA')).toBeNull());

  it('Revolut avisa de la recarga: tampoco es gasto', () => {
    const r = parsePaymentNotification({ package: 'com.revolut.revolut', title: 'Revolut', text: 'Se han añadido 50,00 € a tu cuenta mediante Apple Pay', postedAt: new Date().toISOString() } as never);
    expect(r).toBeNull();
  });

  it('Apple Pay a «Revolut» (recarga): llega marcado como recarga', () => {
    const p = parseCaptureParams({ amount: '50,00 €', merchant: 'Revolut', card: 'BBVA' });
    expect(p?.topUp).toBe(true);
    expect(p?.topUpKey).toBe('revolut');
  });

  it('pagar CON la tarjeta de Revolut en una tienda sí es gasto', () => {
    const p = parseCaptureParams({ amount: '12,50 €', merchant: 'Mercadona', card: 'Revolut' });
    expect(p?.topUp).toBeUndefined();
    const r = parsePaymentNotification({ package: 'com.revolut.revolut', title: 'Revolut', text: 'Has pagado 12,50 € en Mercadona', postedAt: new Date().toISOString() } as never);
    expect(r?.amount).toBe(1250);
  });

  it.each([
    ['Compra de 20,00 € en RECARGA TARJETA CRTM con tu tarjeta *1234', 2000],
    ['Se ha cargado un importe de 9,99 € en tu tarjeta por NETFLIX', 999],
    ['Compra de 10,00 € en RECARGA MOVIL ORANGE con tu tarjeta *1234', 1000],
    ['Compra de 25,00 € en PAYPAL *AMAZON', 2500],
  ])('sigue siendo gasto: %s', (text, amount) => expect(bbva(text)?.amount).toBe(amount));

  it('isOwnTopUp', () => {
    expect(isOwnTopUp('Revolut')).toBe(true);
    expect(isOwnTopUp('REVOLUT**4321*')).toBe(true);
    expect(isOwnTopUp('Wise Europe')).toBe(true);
    expect(isOwnTopUp('Revolution Burger')).toBe(false);
    expect(isOwnTopUp('Wisecup Coffee')).toBe(false);
    expect(isOwnTopUp('Mercadona')).toBe(false);
  });
});

// Fernando (20-12-2026): «a lo mejor alguien que se meta algo en la tarjeta virtual sí quiere que sea un gasto».
describe('se pregunta una vez por cada destino', () => {
  const INCOMING = new RegExp(rules.incoming, 'iu');
  const ATM = new RegExp(rules.atm, 'iu');

  it.each([
    ['Has recargado 50,00 € en tu tarjeta prepago', 'card'],
    ['Recarga de tu tarjeta digital por 50,00 €', 'card'],
    ['Has enviado 50,00 € a tu tarjeta digital', 'card'],
    ['Compra de 50,00 € con tu tarjeta ··1234 en REVOLUT', 'revolut'],
    ['Has pagado 50,00 € en Revolut**4321* con tu tarjeta *1234', 'revolut'],
    ['Compra de 30,00 € en N26', 'n26'],
  ])('%s → %s', (text, key) => {
    const t = parseTopUp({ text, postedAt: '2026-12-20T10:00:00.000Z' }, 'x');
    expect(t?.key).toBe(key);
    expect(t?.amount).toBeGreaterThan(0);
    // No se confunde con dinero que te llega ni con el cajero (Android mira esas reglas antes).
    expect(INCOMING.test(text)).toBe(false);
    expect(ATM.test(text)).toBe(false);
  });

  it.each(['Se han añadido 50,00 € a tu cuenta mediante Apple Pay', 'Has pagado 12,30 € en MERCADONA con tu tarjeta *1234', 'Has traspasado 50,00 € a tu cuenta de ahorro'])(
    'no es recarga por la que preguntar: %s',
    (text) => expect(parseTopUp({ text }, 'x')).toBeNull(),
  );

  it('topUpKey no confunde nombres parecidos', () => {
    expect(topUpKey('REVOLUT**4321*')).toBe('revolut');
    expect(topUpKey('Revolution Burger')).toBeNull();
    expect(topUpKey('Wisecup')).toBeNull();
  });

  it('Android deja las recargas en su propia cola', () => expect(pendingKind({ kind: 'topup', package: 'com.bbva.bbvacontigo' }, 'android')).toBe('topup'));

  it('sin respuesta se pregunta; «Sí» no apunta nada; «No» apunta las recargas como gasto', () => {
    const t1 = { id: 't1', amount: 5000, key: 'revolut', date: '2026-12-20T10:00:00.000Z' };
    const t2 = { id: 't2', amount: 2000, key: 'revolut', date: '2026-12-21T10:00:00.000Z' };
    const t3 = { id: 't3', amount: 3000, key: 'card', date: '2026-12-21T10:00:00.000Z' };
    expect(topUpDecision(initialState.topUpRules, 'revolut')).toBe('ask');
    let s = [t1, t2, t3].reduce((st, topUp) => reducer(st, { type: 'addTopUp', topUp }), initialState);
    s = reducer(s, { type: 'addTopUp', topUp: t1 });
    expect(s.topUps).toHaveLength(3);

    const track = reducer(s, { type: 'answerTopUp', key: 'revolut', choice: 'track', label: 'Revolut' });
    expect(track.expenses).toHaveLength(0);
    expect(track.topUps?.map((x) => x.id)).toEqual(['t3']);
    expect(topUpDecision(track.topUpRules, 'revolut')).toBe('track');

    const spend = reducer(s, { type: 'answerTopUp', key: 'revolut', choice: 'spend', label: 'Revolut' });
    expect(spend.expenses.map((e) => [e.merchant, e.amount, e.category])).toEqual([['Revolut', 5000, 'otros'], ['Revolut', 2000, 'otros']]);
    expect(topUpDecision(spend.topUpRules, 'revolut')).toBe('spend');

    // Se puede cambiar después en «Tus cuentas».
    const changed = reducer(spend, { type: 'setTopUpRule', key: 'revolut', choice: 'track' });
    expect(topUpDecision(changed.topUpRules, 'revolut')).toBe('track');
    expect(topUpDecision(reducer(changed, { type: 'setTopUpRule', key: 'revolut', choice: null }).topUpRules, 'revolut')).toBe('ask');
  });

  it('se guarda y se limpia al cargar', () => {
    const raw = { ...initialState, topUps: [{ id: 'a', amount: 100, key: 'revolut', date: '2026-12-20' }, { id: 1 }], topUpRules: { revolut: { choice: 'track' }, raro: { choice: 'x' } } };
    const m = migrate(JSON.parse(JSON.stringify(raw)));
    expect(m.topUps).toHaveLength(1);
    expect(Object.keys(m.topUpRules ?? {})).toEqual(['revolut']);
  });

  it('propone «Sí» si ya ve pagos de Revolut en el móvil', () => {
    expect(seesPaymentsFrom([{ id: 'e', amount: 1, merchant: 'Mercadona', category: 'super', date: '2026-12-20', source: 'notificacion', app: 'com.revolut.revolut' }], 'revolut')).toBe(true);
    expect(seesPaymentsFrom([], 'revolut')).toBe(false);
  });
});
