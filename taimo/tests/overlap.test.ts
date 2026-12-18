import { describe, expect, it } from 'vitest';
import { findMoneyBack, overlaps } from '../src/domain/moneyback';
import type { Expense } from '../src/domain/types';

const today = new Date('2026-12-18T12:00:00');
let n = 0;
const sub = (merchant: string, amount: number, day = 5): Expense[] =>
  [9, 10, 11].map((m) => ({ id: `e${n++}`, merchant, amount, category: 'suscripciones', date: new Date(2026, m, day, 10).toISOString(), source: 'notificacion' }));

describe('Dos suscripciones para lo mismo', () => {
  it('Spotify y Apple Music: ahorras la más barata', () => {
    const found = overlaps([...sub('Spotify', 1199), ...sub('APPLE MUSIC', 1099, 12), ...sub('Netflix', 1399)], today);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ kind: 'overlap', amount: 1099 * 12, now: 1099 });
    expect(found[0].merchant).toContain('Spotify');
    expect(found[0].merchant).toContain('APPLE MUSIC');
  });

  it('dos gimnasios, dos nubes', () => {
    expect(overlaps([...sub('BASIC FIT', 2999), ...sub('Altafit', 2499, 20)], today)[0]?.now).toBe(2499);
    expect(overlaps([...sub('iCloud+', 299), ...sub('Google One', 199, 9)], today)[0]?.now).toBe(199);
  });

  it('una sola, o de cosas distintas: nada', () => {
    expect(overlaps([...sub('Spotify', 1199)], today)).toHaveLength(0);
    expect(overlaps([...sub('Spotify', 1199), ...sub('Netflix', 1399), ...sub('iCloud', 299)], today)).toHaveLength(0);
    // YouTube Premium y YouTube Music son el mismo servicio.
    expect(overlaps([...sub('YouTube Premium', 1399), ...sub('YouTube Music', 1099, 20)], today)).toHaveLength(0);
  });

  it('una que ya no cobras no cuenta', () => {
    const old = [6, 7].map((m) => ({ id: `o${m}`, merchant: 'Deezer', amount: 1099, category: 'suscripciones' as const, date: new Date(2026, m, 5).toISOString(), source: 'notificacion' as const }));
    expect(overlaps([...sub('Spotify', 1199), ...old], today)).toHaveLength(0);
  });

  it('se puede descartar', () => {
    const expenses = [...sub('Spotify', 1199), ...sub('Tidal', 1099, 12)];
    const item = findMoneyBack({ expenses }, today).find((m) => m.kind === 'overlap')!;
    expect(item).toBeTruthy();
    expect(findMoneyBack({ expenses, moneyBack: { dismissed: [item.id], recovered: [] } }, today).some((m) => m.kind === 'overlap')).toBe(false);
  });
});

it('cuenta en el total encontrado', async () => {
  const { foundTotal } = await import('../src/domain/moneyback');
  expect(foundTotal([{ id: 'x', kind: 'overlap', merchant: 'A + B', amount: 13188, now: 1099 }])).toBe(13188);
});
