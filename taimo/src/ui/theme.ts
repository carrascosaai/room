// Paleta de Taimo: sobria y profesional. Grises neutros, un solo color de acento
// (azul) y verde/rojo solo para lo que significa algo (bien / mal).
const dark = {
  bg: '#07080B',
  surface: '#121419',
  surfaceAlt: '#1B1E25',
  border: '#23262E',
  primary: '#5B8CFF',
  primaryDark: '#3F6FE8',
  primarySoft: '#141D33',
  /** Verde lima de Taimo: lo que es bueno para tu bolsillo (anillo del mes, dinero encontrado). */
  accent: '#C6F24E',
  /** Texto encima del verde lima. */
  onAccent: '#0A0B0E',
  /** Tarjeta principal (negra, con brillo azul). */
  hero: '#0E1016',
  /** Texto encima del color principal. */
  onPrimary: '#FFFFFF',
  text: '#F4F5F7',
  textMuted: '#A0A6B2',
  textFaint: '#878E9B',
  success: '#34D399',
  warning: '#FBBF24',
  danger: '#F87171',
  white: '#FFFFFF',
  /** Botón de Apple: blanco sobre oscuro, negro sobre claro (como pide Apple). */
  appleBg: '#FFFFFF',
  appleText: '#000000',
};

export type Palette = typeof dark;
export type Scheme = 'dark' | 'light';

const light: Palette = {
  bg: '#E9ECF2',
  surface: '#FFFFFF',
  surfaceAlt: '#ECEEF2',
  border: '#E1E4EA',
  primary: '#2558F0',
  primaryDark: '#1B46C7',
  primarySoft: '#E8EEFE',
  accent: '#3F8F00',
  onAccent: '#FFFFFF',
  hero: '#0E1016',
  onPrimary: '#FFFFFF',
  text: '#0B0D12',
  textMuted: '#555C6B',
  textFaint: '#666D7A',
  success: '#0B8A5F',
  warning: '#B45309',
  danger: '#D92D20',
  white: '#FFFFFF',
  appleBg: '#000000',
  appleText: '#FFFFFF',
};

/** Colores actuales. Se cambian en sitio con applyTheme y la app se vuelve a montar. */
export const colors: Palette = { ...dark };
let current: Scheme = 'dark';

export const scheme = () => current;

export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

// Letra cómoda para cualquier edad (y crece con el tamaño de letra del móvil).
export const font = {
  title: { fontSize: 28, fontWeight: '700' as const, color: colors.text, letterSpacing: -0.4 },
  h2: { fontSize: 19, fontWeight: '600' as const, color: colors.text },
  body: { fontSize: 16, color: colors.text },
  small: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
};

/**
 * Modo sencillo: toda la letra un 18 % más grande. Escala a nivel de módulo
 * (como los colores); los componentes la aplican al pintarse con useFontScale.
 */
const SIMPLE_SCALE = 1.18;
const BASE_SIZE = { title: 28, h2: 19, body: 16, small: 14, smallLine: 20 };
let fontScale = 1;

/** Tamaño de letra con la escala actual: fs(17) → 17, o 20 en modo sencillo. */
export const fs = (size: number) => Math.round(size * fontScale);

export function applyFontScale(simple: boolean) {
  const next = simple ? SIMPLE_SCALE : 1;
  if (next === fontScale) return;
  fontScale = next;
  font.title.fontSize = fs(BASE_SIZE.title);
  font.h2.fontSize = fs(BASE_SIZE.h2);
  font.body.fontSize = fs(BASE_SIZE.body);
  font.small.fontSize = fs(BASE_SIZE.small);
  font.small.lineHeight = fs(BASE_SIZE.smallLine);
}

export function applyTheme(next: Scheme) {
  if (next === current) return;
  current = next;
  Object.assign(colors, next === 'light' ? light : dark);
  font.title.color = colors.text;
  font.h2.color = colors.text;
  font.body.color = colors.text;
  font.small.color = colors.textMuted;
}
