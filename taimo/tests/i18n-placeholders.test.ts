import fs from 'fs';
import { expect, it } from 'vitest';

// En los 20 idiomas, cada texto lleva los mismos huecos ({amount}, {name}…) que en inglés:
// si falta uno, la app enseñaría «{amount}» o perdería el importe.
const flat = (o: unknown, p = '', out: Record<string, string> = {}) => {
  if (typeof o === 'string') out[p] = o;
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) flat(v, p ? `${p}.${k}` : k, out);
  return out;
};
const holes = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join();

it('los 20 idiomas tienen todos los textos con los mismos huecos', async () => {
  const load = async (f: string) => {
    const m = await import(`../src/i18n/locales/${f}`);
    return flat(m.default ?? Object.values(m)[0]);
  };
  const files = fs.readdirSync('src/i18n/locales').filter((f) => f.endsWith('.ts'));
  expect(files.length).toBe(20);
  const en = await load('en.ts');
  const problems: string[] = [];
  for (const f of files) {
    const t = await load(f);
    for (const [k, v] of Object.entries(en)) {
      if (t[k] === undefined) problems.push(`${f} ${k}: falta`);
      else if (holes(t[k]) !== holes(v)) problems.push(`${f} ${k}: ${holes(t[k])} ≠ ${holes(v)}`);
      else if (/\{[^}]*$|undefined/.test(t[k])) problems.push(`${f} ${k}: raro`);
    }
  }
  expect(problems).toEqual([]);
});
