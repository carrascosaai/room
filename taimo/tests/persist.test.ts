import { describe, expect, it } from 'vitest';

import { CHUNK, loadChunked, saveChunked, type KV } from '../src/store/persist';

const mem = () => {
  const m = new Map<string, string>();
  const kv: KV & { m: Map<string, string> } = { m, getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v) };
  return kv;
};

describe('guardar en trozos (Android no lee valores de más de 2 MB)', () => {
  it('un estado pequeño se guarda tal cual y se lee igual', async () => {
    const kv = mem();
    await saveChunked(kv, 'k', '{"a":1}');
    expect(kv.m.get('k')).toBe('{"a":1}');
    expect(await loadChunked(kv, 'k')).toBe('{"a":1}');
  });
  it('años de pagos (5 MB) se parten en trozos pequeños y se leen enteros', async () => {
    const kv = mem();
    const big = JSON.stringify({ expenses: Array.from({ length: 20000 }, (_, i) => ({ id: `e${i}`, amount: i, merchant: 'MERCADONA VALENCIA 1234', date: '2026-12-17T10:00:00.000Z' })) });
    expect(big.length).toBeGreaterThan(1_500_000);
    await saveChunked(kv, 'k', big);
    for (const v of kv.m.values()) expect(v.length).toBeLessThanOrEqual(CHUNK);
    expect(await loadChunked(kv, 'k')).toBe(big);
    // Guardar otra vez usa el otro juego de trozos y sigue leyéndose bien.
    const bigger = big.replace('e1"', 'x1"');
    await saveChunked(kv, 'k', bigger);
    expect(await loadChunked(kv, 'k')).toBe(bigger);
  });
  it('si el móvil se apaga a medio guardar, queda la copia anterior completa', async () => {
    const kv = mem();
    const one = 'x'.repeat(CHUNK * 2 + 5);
    await saveChunked(kv, 'k', one);
    let writes = 0;
    const flaky: KV = { getItem: kv.getItem, setItem: async (k, v) => { if (++writes > 1) throw new Error('apagado'); await kv.setItem(k, v); } };
    await expect(saveChunked(flaky, 'k', 'y'.repeat(CHUNK * 2 + 5))).rejects.toThrow();
    expect(await loadChunked(kv, 'k')).toBe(one);
  });
  it('si falta un trozo, avisa (no devuelve datos a medias)', async () => {
    const kv = mem();
    await saveChunked(kv, 'k', 'z'.repeat(CHUNK + 1));
    kv.m.delete('k:a1');
    await expect(loadChunked(kv, 'k')).rejects.toThrow();
  });
});

describe('guardar solo lo último', () => {
  it('20 cambios seguidos se escriben como mucho 2 veces y gana el último', async () => {
    const { coalescingSaver } = await import('../src/store/persist');
    const writes: string[] = [];
    let release: () => void = () => {};
    const saver = coalescingSaver(async (json) => {
      writes.push(json);
      // La primera escritura tarda (como un móvil lento).
      if (writes.length === 1) await new Promise<void>((r) => (release = r));
    });
    for (let i = 1; i <= 20; i++) saver.save({ n: i });
    await new Promise((r) => setTimeout(r, 0));
    release();
    await saver.flush();
    expect(writes.length).toBeLessThanOrEqual(2);
    expect(JSON.parse(writes[writes.length - 1])).toEqual({ n: 20 });
  });

  it('un cambio que llega durante una escritura se guarda después', async () => {
    const { coalescingSaver } = await import('../src/store/persist');
    const writes: string[] = [];
    let release: () => void = () => {};
    const saver = coalescingSaver(async (json) => {
      writes.push(json);
      if (writes.length === 1) await new Promise<void>((r) => (release = r));
    });
    saver.save({ n: 1 });
    await new Promise((r) => setTimeout(r, 0));
    saver.save({ n: 2 });
    release();
    await saver.flush();
    expect(writes.map((w) => JSON.parse(w).n)).toEqual([1, 2]);
  });

  it('si una escritura falla, la siguiente se hace igual', async () => {
    const { coalescingSaver } = await import('../src/store/persist');
    const writes: number[] = [];
    const saver = coalescingSaver(async (json) => {
      const n = JSON.parse(json).n;
      writes.push(n);
      if (n === 1) throw new Error('disco lleno');
    });
    saver.save({ n: 1 });
    await saver.flush();
    saver.save({ n: 2 });
    await saver.flush();
    expect(writes).toEqual([1, 2]);
  });
});
