import { expect, it } from 'vitest';
import { categorize } from '../src/domain/categorize';

it('lo aprendido vale aunque el banco añada la ciudad o la tienda', () => {
  const learned = { 'bar paco': 'comer', 'la tienda': 'compras', zz: 'ocio' } as const;
  expect(categorize('BAR PACO VALENCIA', learned)).toBe('comer');
  expect(categorize('BAR PACO 0231 MADRID', learned)).toBe('comer');
  expect(categorize('BAR PACOS', learned)).not.toBe('ocio');
  expect(categorize('LA TIENDA DE ANA', learned)).toBe('compras');
  // Una clave aprendida corta no se cuela en otros nombres.
  expect(categorize('ZZ TOP STORE', learned)).not.toBe('ocio');
});
