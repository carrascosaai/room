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

describe('modo discreto en el widget', () => {
  it('el widget tampoco enseña cantidades', async () => {
    const { widgetData } = await import('../src/widget/data');
    const i18n = { t: (k: string, v?: Record<string, string>) => `${k}${v ? JSON.stringify(v) : ''}`, money: (c: number) => `${c / 100} €` } as never;
    const state = { ...initialState, profile: { ...initialState.profile, hideAmounts: true }, budgets: { super: 30000 } };
    const d = widgetData(state as never, i18n);
    expect(JSON.stringify(d)).not.toMatch(/€/);
    const shown = widgetData({ ...state, profile: { ...state.profile, hideAmounts: false } } as never, i18n);
    expect(JSON.stringify(shown)).toMatch(/€/);
  });
});
