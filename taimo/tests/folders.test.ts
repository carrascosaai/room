import { describe, expect, it } from 'vitest';

import { category, isCategoryId, sanitizeFolder } from '../src/domain/categories';
import type { CategoryId } from '../src/domain/types';
import { categorize } from '../src/domain/categorize';
import { translate } from '../src/i18n/core';
import en from '../src/i18n/locales/en';
import es from '../src/i18n/locales/es';
import { migrate, reducer } from '../src/store/store';

const base = () => migrate({ onboarded: true });
const folder = { id: 'f_gym' as const, label: 'Gimnasio', icon: 'activity' as const, color: '#7C3AED' };
const expense = (id: string, category: CategoryId, merchant = 'Basic-Fit') => ({ id, amount: 3500, merchant, category, date: '2026-12-10T10:00:00.000Z', source: 'manual' as const });

describe('carpetas propias', () => {
  it('se crean, se reconocen y tienen nombre propio en cualquier idioma', () => {
    const s = reducer(base(), { type: 'addFolder', folder });
    expect(s.folders).toHaveLength(1);
    expect(isCategoryId('f_gym')).toBe(true);
    expect(category('f_gym').label).toBe('Gimnasio');
    expect(translate(es, en, 'es', 'cat.f_gym')).toBe('Gimnasio');
  });

  it('cambiar un pago de carpeta enseña a Taimo para ese comercio', () => {
    let s = reducer(base(), { type: 'addFolder', folder });
    s = reducer(s, { type: 'addExpense', expense: expense('e1', 'deporte') });
    s = reducer(s, { type: 'updateExpense', expense: { ...s.expenses[0], category: 'f_gym' } });
    expect(categorize('BASIC-FIT', s.learnedCategories)).toBe('f_gym');
  });

  it('al borrarla, sus gastos pasan a «Otros» y se olvida lo aprendido', () => {
    let s = reducer(base(), { type: 'addFolder', folder });
    s = reducer(s, { type: 'addExpense', expense: expense('e1', 'deporte') });
    s = reducer(s, { type: 'updateExpense', expense: { ...s.expenses[0], category: 'f_gym' } });
    s = reducer(s, { type: 'setBudget', category: 'f_gym', amount: 5000 });
    s = reducer(s, { type: 'deleteFolder', id: 'f_gym' });
    expect(s.folders).toHaveLength(0);
    expect(s.expenses[0].category).toBe('otros');
    expect(Object.values(s.learnedCategories)).not.toContain('f_gym');
    expect(s.budgets.f_gym).toBeUndefined();
    expect(category('f_gym').id).toBe('otros');
  });

  it('limpia carpetas raras de una copia (id, nombre, icono y color)', () => {
    expect(sanitizeFolder({ id: 'x', label: 'a' })).toBeNull();
    expect(sanitizeFolder({ id: 'f_ok', label: '   ' })).toBeNull();
    expect(sanitizeFolder({ id: 'f_ok', label: 'Casa', icon: 'nope', color: 'red' })).toEqual({ id: 'f_ok', label: 'Casa', icon: 'folder', color: '#2563EB' });
    const s = migrate({ folders: [folder, folder, { id: 'bad' }] as never });
    expect(s.folders).toEqual([folder]);
  });
});
