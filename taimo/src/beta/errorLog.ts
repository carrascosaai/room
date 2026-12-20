import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Registro de fallos, solo en el móvil. Guarda los últimos fallos de la app para
 * poder mandarlos con «Danos tu opinión», sin datos de dinero: se quitan los
 * números (importes, tarjetas, fechas), el texto entre comillas (comercios,
 * nombres, trozos de avisos) y las palabras en MAYÚSCULAS (comercios del banco).
 * Nunca se envía solo: lo manda la persona si quiere.
 */

export type ErrorEntry = { at: string; name: string; message: string; where: string; count: number };

const KEY = 'taimo.errors.v1';
const MAX = 10;
let entries: ErrorEntry[] = [];
let loaded = false;

/** Quita de un texto cualquier cosa que pueda ser un dato de la persona. */
export function scrub(text: string, max = 160): string {
  return String(text ?? '')
    .replace(/(["'«“`])[^"'»”`]*(["'»”`])/g, '$1…$2') // entre comillas
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '@…') // correos
    .replace(/https?:\/\/\S+/g, 'url…') // enlaces (pueden llevar códigos de grupo)
    .replace(/\b\p{Lu}[\p{Lu}\d&'.-]{2,}\b/gu, 'ABC') // MAYÚSCULAS: comercios del extracto
    .replace(/\d+/g, '#') // importes, tarjetas, fechas, teléfonos
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/** Primera línea útil de la pila: el archivo o la función, sin rutas largas. */
export function whereFrom(stack: string | undefined): string {
  const line = String(stack ?? '')
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l.startsWith('at ') || /@/.test(l));
  if (!line) return '';
  let name = line.replace(/^at\s+/, '').split(/[\s@(]/)[0] ?? '';
  // Sin nombre de función: solo el archivo, sin carpetas ni línea.
  if (name.includes('/')) name = (name.split('/').pop() ?? '').split(/[:?]/)[0];
  return scrub(name, 60);
}

/** Apunta un fallo. Si es el mismo que el último, solo suma uno. */
export function recordError(error: unknown, now = new Date()): ErrorEntry {
  const e = error instanceof Error ? error : new Error(typeof error === 'string' ? error : 'unknown');
  const entry: ErrorEntry = { at: now.toISOString(), name: scrub(e.name || 'Error', 40), message: scrub(e.message), where: whereFrom(e.stack), count: 1 };
  const last = entries[0];
  if (last && last.name === entry.name && last.message === entry.message && last.where === entry.where) {
    last.count += 1;
    last.at = entry.at;
  } else {
    entries = [entry, ...entries].slice(0, MAX);
  }
  AsyncStorage.setItem(KEY, JSON.stringify(entries)).catch(() => {});
  return entries[0];
}

/** Los fallos guardados, el más reciente primero. */
export async function loadErrors(): Promise<ErrorEntry[]> {
  if (loaded) return entries;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const saved = raw ? (JSON.parse(raw) as ErrorEntry[]) : [];
    if (Array.isArray(saved)) {
      const clean = saved
        .filter((x) => x && typeof x.at === 'string' && typeof x.message === 'string')
        .map((x) => ({ at: x.at, name: scrub(x.name, 40), message: scrub(x.message), where: scrub(x.where ?? '', 60), count: Math.max(1, Number(x.count) || 1) }));
      // Los de esta sesión primero; luego los de antes.
      entries = [...entries, ...clean].slice(0, MAX);
    }
  } catch {
    // Si no se puede leer, se empieza de cero.
  }
  return entries;
}

export function clearErrors(): void {
  entries = [];
  AsyncStorage.removeItem(KEY).catch(() => {});
}

/** Texto para «Danos tu opinión»: como mucho 3 fallos, cortos. */
export function errorSummary(list: ErrorEntry[], limit = 3): string[] {
  return list.slice(0, limit).map((x) => `${x.at.slice(0, 16).replace('T', ' ')} ${x.name}: ${x.message}${x.where ? ` (${x.where})` : ''}${x.count > 1 ? ` ×${x.count}` : ''}`);
}

let installed = false;

/** Escucha los fallos que no se han recogido en ningún sitio (sin quitar el aviso normal). */
export function installErrorLog(): void {
  if (installed) return;
  installed = true;
  const g = globalThis as unknown as { ErrorUtils?: { getGlobalHandler: () => (e: unknown, fatal?: boolean) => void; setGlobalHandler: (h: (e: unknown, fatal?: boolean) => void) => void } };
  const eu = g.ErrorUtils;
  if (!eu) return;
  const previous = eu.getGlobalHandler();
  eu.setGlobalHandler((error, fatal) => {
    try {
      recordError(error);
    } catch {
      // Nunca romper el aviso normal por el registro.
    }
    previous?.(error, fatal);
  });
}

/** Solo para pruebas. */
export function _resetErrorLog(): void {
  entries = [];
  loaded = false;
}
