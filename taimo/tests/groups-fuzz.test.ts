// Miles de repartos al azar: lo repartido suma el total y las transferencias saldan todo.
import { it, expect } from 'vitest';
import { splitEqually, splitByWeights, suggestTransfers, splitByItems } from '../src/domain/groups';
const rnd = (n: number) => Math.floor(Math.random() * n);
it('repartos al azar: nunca se pierde ni sobra un céntimo', () => {
  for (let k = 0; k < 3000; k++) {
    const ids = Array.from({ length: 1 + rnd(12) }, (_, i) => 'm' + i);
    const amt = rnd(10_000_000);
    const eq = splitEqually(amt, ids);
    expect(Object.values(eq).reduce((a, b) => a + b, 0)).toBe(amt);
    const w: Record<string, number> = {}; ids.forEach((i) => (w[i] = Math.random() < 0.2 ? 0 : Math.random() * 5));
    const bw = splitByWeights(amt, w);
    const s = Object.values(bw).reduce((a, b) => a + b, 0);
    if (Object.values(w).some((x) => x > 0)) expect(s).toBe(amt);
    for (const v of Object.values(bw)) expect(Number.isInteger(v) && v >= 0).toBe(true);
    const bal: Record<string, number> = {}; let tot = 0; ids.forEach((i, j) => { if (j < ids.length - 1) { bal[i] = rnd(20000) - 10000; tot += bal[i]; } else bal[i] = -tot; });
    const tr = suggestTransfers(bal);
    const after = { ...bal }; for (const t of tr) { after[t.from] += t.amount; after[t.to] -= t.amount; expect(t.amount).toBeGreaterThan(0); }
    for (const v of Object.values(after)) expect(Math.abs(v)).toBeLessThanOrEqual(0);
    expect(tr.length).toBeLessThanOrEqual(ids.length - 1);
  }
});
