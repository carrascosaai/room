import type { IconName } from '../ui/Icon';
import type { BuiltinCategoryId, CategoryId, Folder } from './types';
import { setCustomLabels } from '../i18n/core';

export interface CategoryInfo {
  id: CategoryId;
  /** Nombre en español (las de serie se traducen con «cat.<id>»). */
  label: string;
  emoji: string;
  icon: IconName;
  color: string;
}

export const CATEGORIES: (CategoryInfo & { id: BuiltinCategoryId })[] = [
  { id: 'super', label: 'Supermercado', emoji: '🛒', icon: 'cart', color: '#16A34A' },
  { id: 'comer', label: 'Comer fuera', emoji: '🍔', icon: 'utensils', color: '#EA580C' },
  { id: 'ocio', label: 'Ocio', emoji: '🎉', icon: 'ticket', color: '#DB2777' },
  { id: 'deporte', label: 'Deporte', emoji: '⚽', icon: 'activity', color: '#0891B2' },
  { id: 'estudios', label: 'Estudios', emoji: '📚', icon: 'book', color: '#2563EB' },
  { id: 'transporte', label: 'Transporte', emoji: '🚇', icon: 'car', color: '#CA8A04' },
  { id: 'casa', label: 'Casa', emoji: '🏠', icon: 'home', color: '#0D9488' },
  { id: 'compras', label: 'Compras', emoji: '🛍️', icon: 'bag', color: '#D97706' },
  { id: 'salud', label: 'Salud', emoji: '💊', icon: 'heart', color: '#DC2626' },
  { id: 'suscripciones', label: 'Suscripciones', emoji: '🔁', icon: 'repeat', color: '#7C3AED' },
  { id: 'otros', label: 'Otros', emoji: '✨', icon: 'dots', color: '#64748B' },
];

/** Iconos y colores que se pueden elegir para una carpeta propia. */
export const FOLDER_ICONS: IconName[] = [
  'folder', 'coffee', 'plane', 'gift', 'paw', 'baby', 'fuel', 'wifi', 'phone', 'shirt', 'film', 'music',
  'graduation', 'users', 'card', 'cash', 'home', 'car', 'cart', 'utensils', 'heart', 'activity', 'book', 'ticket',
];
export const FOLDER_COLORS = ['#2563EB', '#7C3AED', '#DB2777', '#DC2626', '#EA580C', '#CA8A04', '#16A34A', '#0D9488', '#0891B2', '#64748B'];

const byId = new Map<string, CategoryInfo>(CATEGORIES.map((c) => [c.id, c]));
let custom: CategoryInfo[] = [];
let customById = new Map<string, CategoryInfo>();

export const MAX_FOLDERS = 30;

/** Lo llama el almacén cada vez que cambian las carpetas propias. */
export function setCustomFolders(folders: Folder[] | undefined) {
  const list = folders ?? [];
  if (list.length === custom.length && list.every((f, i) => custom[i] && custom[i].id === f.id && custom[i].label === f.label && custom[i].icon === f.icon && custom[i].color === f.color)) return;
  custom = list.map((f) => ({ id: f.id, label: f.label, emoji: '📁', icon: (f.icon in ICON_SET ? f.icon : 'folder') as IconName, color: f.color }));
  customById = new Map(custom.map((c) => [c.id, c]));
}

const ICON_SET: Record<string, true> = Object.fromEntries(FOLDER_ICONS.map((i) => [i, true]));

setCustomLabels((id) => customById.get(id)?.label);

/** Las de serie y después las propias, en el orden en que se crearon. */
export function allCategories(): CategoryInfo[] {
  return [...CATEGORIES, ...custom];
}

export function category(id: CategoryId): CategoryInfo {
  return byId.get(id) ?? customById.get(id) ?? byId.get('otros')!;
}

export function isBuiltinCategory(id: unknown): id is BuiltinCategoryId {
  return typeof id === 'string' && byId.has(id);
}

export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === 'string' && (byId.has(value) || customById.has(value));
}

/** Limpia una carpeta leída de una copia o del almacenamiento (nombre corto, icono y color válidos). */
export function sanitizeFolder(raw: unknown): Folder | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || !/^f_[A-Za-z0-9_-]{1,40}$/.test(r.id)) return null;
  const label = typeof r.label === 'string' ? r.label.trim().slice(0, 32) : '';
  if (!label) return null;
  const icon = typeof r.icon === 'string' && ICON_SET[r.icon] ? r.icon : 'folder';
  const color = typeof r.color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(r.color) ? r.color : FOLDER_COLORS[0];
  return { id: r.id as Folder['id'], label, icon, color };
}
