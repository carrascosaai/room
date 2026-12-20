import { beforeEach, describe, expect, it, vi } from 'vitest';

const mem = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (k: string) => mem.get(k) ?? null,
    setItem: async (k: string, v: string) => void mem.set(k, v),
    removeItem: async (k: string) => void mem.delete(k),
  },
}));

import { _resetErrorLog, clearErrors, errorSummary, loadErrors, recordError, scrub, whereFrom } from '../src/beta/errorLog';

describe('registro de fallos sin datos de dinero', () => {
  beforeEach(() => {
    mem.clear();
    _resetErrorLog();
  });

  it('quita importes, tarjetas, comercios, nombres, correos y enlaces', () => {
    const s = scrub('Fallo con 12,50 € en MERCADONA tarjeta *1234 de "Laura García" laura@x.es https://taimo.app/g/ABCD1234');
    expect(s).not.toMatch(/\d/);
    expect(s).not.toContain('MERCADONA');
    expect(s).not.toContain('Laura');
    expect(s).not.toContain('laura@');
    expect(s).not.toContain('taimo.app');
  });

  it('el JSON roto no deja ver lo que había dentro', () => {
    const s = scrub(`JSON Parse error: Unexpected token: {"merchant":"BAR PEPE","amount":1250}`);
    expect(s).not.toContain('PEPE');
    expect(s).not.toContain('1250');
  });

  it('deja el mensaje útil para arreglarlo', () => {
    expect(scrub("Cannot read property 'amount' of undefined")).toBe("Cannot read property '…' of undefined");
    expect(scrub('undefined is not a function')).toBe('undefined is not a function');
  });

  it('dice dónde ha fallado, sin rutas', () => {
    expect(whereFrom('TypeError: x\n    at monthSummary (http://x/index.bundle:1:2)\n    at y')).toBe('monthSummary');
    expect(whereFrom('')).toBe('');
    expect(whereFrom('Error\n    at /home/a/b/store.tsx:12:3')).toBe('store.tsx');
  });

  it('el mismo fallo seguido se cuenta, no se repite; guarda como mucho 10', async () => {
    recordError(new TypeError('boom'));
    recordError(new TypeError('boom'));
    expect((await loadErrors())[0].count).toBe(2);
    for (let i = 0; i < 15; i++) recordError(new Error('otro ' + 'abcdefghijklmnop'[i]));
    expect((await loadErrors()).length).toBe(10);
  });

  it('se guarda en el móvil y se recupera al volver a abrir', async () => {
    recordError(new RangeError('fuera de rango'), new Date('2026-12-20T10:00:00Z'));
    await new Promise((r) => setTimeout(r, 0));
    _resetErrorLog();
    const list = await loadErrors();
    expect(list[0].name).toBe('RangeError');
    expect(errorSummary(list)[0]).toMatch(/^2026-12-20 10:00 RangeError: fuera de rango( \([\w.…-]+\))?$/);
  });

  it('lo guardado a mano con datos se vuelve a limpiar al leer', async () => {
    mem.set('taimo.errors.v1', JSON.stringify([{ at: '2026-12-20T10:00:00Z', name: 'Error', message: 'pago de 30 € en ZARA', where: '', count: 1 }]));
    const list = await loadErrors();
    expect(list[0].message).not.toMatch(/30|ZARA/);
  });

  it('se puede borrar', async () => {
    recordError(new Error('x'));
    clearErrors();
    expect(await loadErrors()).toEqual([]);
  });
});
