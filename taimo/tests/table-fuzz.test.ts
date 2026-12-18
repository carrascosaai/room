import { describe, expect, it } from 'vitest';
import { encodeJson } from '@/domain/b64';
import { MAX_ITEMS, MAX_PEOPLE, billTotal, claimAmount, decodeBill, decodeClaim } from '@/domain/table';

// Enlaces de «Paga tu parte» hechos a mala idea o rotos: nunca deben colgar la app
// ni dar cuentas absurdas.
let seed = 7;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const junk = (): unknown =>
  pick<() => unknown>([
    () => null,
    () => undefined,
    () => NaN,
    () => Infinity,
    () => -1,
    () => 1e20,
    () => 3.7,
    () => Math.floor(rnd() * 5000),
    () => '',
    () => 'x'.repeat(5000),
    () => '<script>alert(1)</script>',
    () => [junk(), junk()],
    () => ({ a: junk() }),
    () => true,
    () => '__proto__',
  ])();

describe('enlaces de mesa a mala idea', () => {
  it('nunca lanza error ni da datos fuera de rango (5000 intentos)', () => {
    for (let k = 0; k < 5000; k++) {
      const raw: Record<string, unknown> = {
        id: pick([junk(), 'abc', 'x'.repeat(100)]),
        c: pick([junk(), 'EUR', 'eur', 'EURO']),
        n: pick([junk(), 2, 0, 31, 30]),
        i: pick([junk(), Array.from({ length: Math.floor(rnd() * 80) }, () => pick([[junk(), junk()], ['Cañas', 250], junk()]))]),
        s: junk(),
        x: junk(),
        p: pick([junk(), { bizum: junk(), iban: 'ES12' }]),
        m: junk(),
        t: junk(),
        d: junk(),
      };
      const bill = decodeBill(encodeJson(raw));
      if (bill) {
        expect(bill.i.length).toBeLessThanOrEqual(MAX_ITEMS);
        expect(bill.n).toBeGreaterThanOrEqual(1);
        expect(bill.n).toBeLessThanOrEqual(MAX_PEOPLE);
        expect(Number.isFinite(billTotal(bill))).toBe(true);
        expect(billTotal(bill)).toBeGreaterThan(0);
        expect(Number.isFinite(claimAmount(bill, [0, 1, 2, 999, -1]))).toBe(true);
        for (const [name] of bill.i) expect(name.length).toBeLessThanOrEqual(40);
      }
      const claim = decodeClaim(encodeJson({ b: junk(), w: junk(), a: junk(), i: junk(), u: junk(), k: junk() }));
      if (claim) {
        expect(claim.a).toBeGreaterThan(0);
        expect(claim.w.length).toBeLessThanOrEqual(40);
      }
    }
  }, 60_000);

  it('texto que no es un enlace válido da null', () => {
    for (const s of ['', '#', '#%%%', 'https://x.es/#', 'ñññ', '#bnVsbA', '#W10', '?d=', 'a'.repeat(10000)]) {
      expect(decodeBill(s)).toBeNull();
      expect(decodeClaim(s)).toBeNull();
    }
  });
});
