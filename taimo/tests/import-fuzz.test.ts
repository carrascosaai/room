import { expect, it } from 'vitest';
import { readBackup } from '../src/domain/backup';
import { parseBankFile } from '../src/domain/bankfiles';
import { parseBankCsv } from '../src/domain/csv';

// Archivos de extracto o de copia rotos, cortados o raros: nunca deben colgar la app
// ni crear gastos con importes o fechas imposibles.
let seed = 11;
let seen = 0;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const cell = () => pick(['', '"', '""', '12,40', '-12,40', '1.234,56', 'NaN', '1e400', '-0', '17/12/2026', '2026-02-30', '31/31/31', 'MERCADONA', '=cmd()', '\u0000', 'ñ', ';', '"a;b"', ' ', '99999999999999']);
const line = () => Array.from({ length: 1 + Math.floor(rnd() * 7) }, cell).join(pick([';', ',', '\t']));

it('extractos basura: no fallan y los gastos tienen sentido (3000 archivos)', () => {
  for (let k = 0; k < 3000; k++) {
    const head = pick(['Fecha;Concepto;Importe', 'Date,Description,Amount', 'F. Valor\tMovimiento\tImporte\tSaldo', '', 'OFXHEADER:100', '<OFX>']);
    const text = [head, ...Array.from({ length: Math.floor(rnd() * 12) }, line)].join(pick(['\n', '\r\n', '\r']));
    for (const e of [...parseBankCsv(text).expenses, ...parseBankFile(text).rows]) {
      {
        seen++;
        expect(Number.isFinite(e.amount)).toBe(true);
        expect(Math.abs(e.amount)).toBeLessThan(1e12);
        expect(Number.isNaN(Date.parse(e.date))).toBe(false);
      }
    }
  }
  expect(seen).toBeGreaterThan(20);
}, 60_000);

it('copias rotas o de otra app dan null', () => {
  for (const t of ['', '{', 'null', '[]', '{"app":"taimo"}', '{"app":"taimo","state":{"expenses":"x"}}', '{"app":"otra","state":{}}', '\uFEFF{"app":"taimo","version":2,"state":{}}']) {
    expect(readBackup(t)).toBeNull();
  }
});
