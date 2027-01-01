/** El viento, como cuenta pura: la misma respuesta para el mismo lugar, minuto y clima. Sin Phaser ni estado. */
import { ruido } from '../arte/lienzo.ts';
import type { Clima } from '../sim/tipos.ts';
import { viento as delMundo } from '../sim/viento.ts';

export type Viento = {
  /** De -1 (sopla para la izquierda de la pantalla) a 1 (para la derecha). */
  fuerza: number;
  /** De 0 a 1: cuánto pega la ráfaga que está pasando por ahí. */
  rafaga: number;
};

const EMPUJE: Record<Clima, number> = { despejado: 0.18, nublado: 0.5, lluvia: 0.45, tormenta: 0.82 };
const acotar = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/**
 * x, y: en píxeles del dibujo. El rumbo cambia de a horas; las ráfagas son manchas que cruzan el campo
 * en el sentido del viento, así que primero mueven un lado de la pantalla y después el otro.
 */
export function viento(x: number, y: number, minuto: number, clima: Clima): Viento {
  // El mismo rumbo que mece el pasto: lluvia, nubes y yuyos van para el mismo lado.
  const q = delMundo(minuto, clima), rumbo = acotar((q.x - q.y) * 0.95, -1, 1);
  const sentido = rumbo >= 0 ? 1 : -1;
  const mancha = ruido(x - sentido * minuto * 38, y * 1.6 + minuto * 4, 190, 312) * 0.75 + ruido(x - sentido * minuto * 60, y + 900, 70, 313) * 0.25;
  const rafaga = acotar((mancha - 0.52) * 3.4, 0, 1);
  return { fuerza: acotar(rumbo * EMPUJE[clima] * (1 + rafaga * 0.55), -1, 1), rafaga };
}
