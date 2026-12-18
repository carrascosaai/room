import { describe, expect, it } from 'vitest';
import { initialState, reducer } from '../src/store/store';

// Modo discreto: el ojo de la tarjeta del mes oculta las cantidades y se recuerda.
describe('modo discreto', () => {
  it('se enciende y se apaga sin tocar nada más', () => {
    const on = reducer(initialState, { type: 'setHideAmounts', on: true });
    expect(on.profile.hideAmounts).toBe(true);
    expect(on.expenses).toBe(initialState.expenses);
    const off = reducer(on, { type: 'setHideAmounts', on: false });
    expect(off.profile.hideAmounts).toBe(false);
  });
});
