/**
 * El viento, para lo que se ve: fuerza y rumbo según la hora y el tiempo que hace. Puro y sin azar de la partida:
 * no cambia ninguna regla. Lo usan el pasto y las copas, y lo puede usar la lluvia.
 */
import { ruido } from '../arte/lienzo.ts';
import type { Clima } from './tipos.ts';

/** fuerza: 0 calma, 1 tormenta. x, y: para dónde sopla, en el plano del mundo (largo 1). */
export type Viento = { fuerza: number; x: number; y: number };

const BASE: Record<Clima, number> = { despejado: 0.28, nublado: 0.45, lluvia: 0.65, tormenta: 0.95 };

export function viento(minuto: number, clima: Clima): Viento {
  const fuerza = Math.max(0, Math.min(1, BASE[clima] + (ruido(minuto, 0, 190, 641) - 0.5) * 0.35));
  // Casi siempre entra del sudoeste (el pampero) o del sudeste, y va rolando despacio, de a poco [a verificar].
  const a = -Math.PI / 5 + (ruido(minuto, 7, 900, 642) - 0.5) * 4.6;
  return { fuerza, x: Math.cos(a), y: Math.sin(a) };
}

/**
 * Cuánto sopla en un punto, de 0 a 1: manchones de aire que cruzan el campo. corrido: cuánto avanzaron ya,
 * en píxeles del mundo (lo acumula quien dibuja). Al salir de un ruido sin período, no se repite.
 */
export function rafaga(x: number, y: number, corrido: { x: number; y: number }): number {
  const grande = ruido(x - corrido.x, y - corrido.y, 150, 643);
  const chica = ruido(x - corrido.x * 1.7, y - corrido.y * 1.7, 46, 644);
  return Math.max(0, Math.min(1, (grande * 0.7 + chica * 0.3 - 0.4) * 3.4));
}

/** La estación de un mes (0 es enero), en el hemisferio sur. 0 verano, 1 otoño, 2 invierno, 3 primavera. */
export const estacionDeMes = (mes: number): 0 | 1 | 2 | 3 => ([0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0] as const)[((mes % 12) + 12) % 12]!;
