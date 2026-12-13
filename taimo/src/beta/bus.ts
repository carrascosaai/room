import type { BetaProps } from '@/domain/betaEvents';

/**
 * Puente entre la lógica de la app y las estadísticas de la beta: el almacén
 * avisa aquí de lo que pasa y `stats.ts` (que sí depende del móvil) lo envía.
 * Así la lógica no carga nada de React Native y se puede probar sin móvil.
 */
type Sink = (event: string, props?: BetaProps) => void;
let sink: Sink | null = null;

export function setBetaSink(fn: Sink): void {
  sink = fn;
}

export function emitBeta(event: string, props?: BetaProps): void {
  sink?.(event, props);
}
