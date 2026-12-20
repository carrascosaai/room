/**
 * Días de calendario, sin fallar en el cambio de hora (días de 23 o 25 horas).
 * «Un día = 24 horas» se equivoca dos veces al año: este archivo cuenta días como
 * los ve la persona en su reloj.
 */

const DAY = 86_400_000;

/** La misma hora del reloj, n días después (o antes, con n negativo). */
export function addDays(d: Date | number, n: number): Date {
  const x = new Date(d);
  return new Date(x.getFullYear(), x.getMonth(), x.getDate() + n, x.getHours(), x.getMinutes(), x.getSeconds(), x.getMilliseconds());
}

/** El instante como si el reloj no cambiara nunca de hora (para restar días). */
function wall(t: number): number {
  return t - new Date(t).getTimezoneOffset() * 60_000;
}

/** Días de reloj entre dos instantes (con decimales): 1 exacto de medianoche a medianoche, aunque ese día tenga 23 o 25 horas. */
export function daysBetween(start: Date | number, end: Date | number): number {
  return (wall(new Date(end).getTime()) - wall(new Date(start).getTime())) / DAY;
}

/** Cuántos días (empezados) hay en un tramo: al menos 1. */
export function dayCount(start: Date | number, end: Date | number): number {
  return Math.max(1, Math.ceil(daysBetween(start, end) - 1e-9));
}
