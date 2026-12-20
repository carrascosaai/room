import { describe, expect, it } from 'vitest';
import { categorize } from '../src/domain/categorize';

describe('comercios añadidos (20-12-2026)', () => {
  it('cada marca cae en su carpeta', () => {
    expect(categorize('ACTION ALCALA')).toBe('compras');
    expect(categorize('GOTO MOTOSHARING')).toBe('transporte');
    expect(categorize('DESPEGAR.COM')).toBe('ocio');
    expect(categorize('BARCELO SEVILLA')).toBe('ocio');
    expect(categorize('RIU PALACE')).toBe('ocio');
  });
  it('no se cuelan en nombres parecidos', () => {
    expect(categorize('PAN DE BARCELONA')).not.toBe('ocio');
    expect(categorize('ACTIONAID')).not.toBe('compras');
  });
});
