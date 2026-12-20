/**
 * Guardar el estado en trozos. En Android, AsyncStorage no puede leer un valor de
 * más de ~2 MB (límite de SQLite/CursorWindow): con años de pagos el estado entero
 * no cabría y la app no podría leer tus datos. Por eso, si el texto es grande, se
 * parte en trozos y la clave principal solo dice cuántos hay y en qué juego están.
 */

/** Lo justo de AsyncStorage (así se puede probar con un almacén falso). */
export interface KV {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

/** Tamaño de cada trozo (en caracteres): muy por debajo del límite de 2 MB. */
export const CHUNK = 400_000;
const MARK = '__taimoChunks:';

const partKey = (key: string, set: string, i: number) => `${key}:${set}${i}`;

/** Lee lo guardado con `saveChunked` (o un valor antiguo de una sola pieza). */
export async function loadChunked(store: KV, key: string): Promise<string | null> {
  const head = await store.getItem(key);
  if (head === null || !head.startsWith(MARK)) return head;
  const m = /^(\d{1,4})([ab])$/.exec(head.slice(MARK.length));
  if (!m || Number(m[1]) < 1) throw new Error('trozos inválidos');
  const parts: string[] = [];
  for (let i = 0; i < Number(m[1]); i++) {
    const part = await store.getItem(partKey(key, m[2], i));
    if (part === null) throw new Error('falta un trozo');
    parts.push(part);
  }
  return parts.join('');
}

/**
 * Guarda `value`. Los trozos van alternando entre dos juegos (a/b) y la clave
 * principal se cambia al final: si el móvil se apaga a medias, sigue apuntando a
 * la copia completa anterior.
 */
export async function saveChunked(store: KV, key: string, value: string): Promise<void> {
  if (value.length <= CHUNK) {
    await store.setItem(key, value);
    return;
  }
  const head = await store.getItem(key).catch(() => null);
  const set = head?.startsWith(MARK) && head.endsWith('a') ? 'b' : 'a';
  const n = Math.ceil(value.length / CHUNK);
  for (let i = 0; i < n; i++) await store.setItem(partKey(key, set, i), value.slice(i * CHUNK, (i + 1) * CHUNK));
  await store.setItem(key, `${MARK}${n}${set}`);
}

/**
 * Guarda solo lo último. Si llegan muchos cambios seguidos (p. ej. 20 avisos del
 * banco al abrir la app), no se escribe el estado entero 20 veces: mientras una
 * escritura está en marcha, los cambios nuevos se juntan y se escribe una vez más
 * con el más reciente. Las escrituras nunca se solapan y la última siempre gana.
 */
export function coalescingSaver(write: (json: string) => Promise<void>) {
  let latest: unknown;
  let queued = false;
  let chain: Promise<void> = Promise.resolve();
  return {
    save(value: unknown): Promise<void> {
      latest = value;
      if (queued) return chain;
      queued = true;
      chain = chain
        .then(async () => {
          queued = false;
          await write(JSON.stringify(latest));
        })
        .catch(() => {});
      return chain;
    },
    /** Espera a que termine lo pendiente. */
    flush(): Promise<void> {
      return chain;
    },
  };
}
