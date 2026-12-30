/** Movimiento del personaje: puro, sin Phaser. */
import type { Vista } from '../arte/personaje.ts';
import { libre, type Punto } from './mapa.ts';

export const VELOCIDAD = 64;
/** Segundos. Un tirón del navegador no hace saltar paredes. */
export const PASO_MAXIMO = 0.05;
const DURACION_CUADRO = 0.14;
const CICLO = [1, 0, 2, 0] as const;

export type Choque = (x: number, y: number) => boolean;

/** veces: cuántas veces más rápido que a pie. */
export function mover(desde: Punto, dir: Punto, dt: number, esLibre: Choque = libre, veces = 1): Punto {
  const largo = Math.hypot(dir.x, dir.y);
  if (!largo || !(dt > 0)) return { x: desde.x, y: desde.y };
  const avance = (VELOCIDAD * veces * Math.min(dt, PASO_MAXIMO)) / largo;
  const tramos = Math.ceil(VELOCIDAD * Math.max(1, veces) * PASO_MAXIMO);
  let { x, y } = desde;
  // En tramos cortos y un eje por vez: se arrima a la pared y se desliza por ella.
  for (let i = 0; i < tramos; i++) {
    const nx = x + (dir.x * avance) / tramos;
    if (nx !== x && esLibre(nx, y)) x = nx;
    const ny = y + (dir.y * avance) / tramos;
    if (ny !== y && esLibre(x, ny)) y = ny;
  }
  return { x, y };
}

export type Cuadro = { vista: Vista; espejo: boolean; paso: 0 | 1 | 2; tiempo: number };
export const CUADRO_INICIAL: Cuadro = { vista: 'frente', espejo: false, paso: 0, tiempo: 0 };

/** El costado dibujado mira a la derecha; hacia la izquierda va espejado. */
export function elegirCuadro(anterior: Cuadro, dir: Punto, dt: number): Cuadro {
  if (!dir.x && !dir.y) return { ...anterior, paso: 0, tiempo: 0 };
  const lado = Math.abs(dir.x) >= Math.abs(dir.y) - 1e-9;
  const tiempo = anterior.tiempo + Math.max(0, Math.min(dt, PASO_MAXIMO));
  return {
    vista: lado ? 'costado' : dir.y < 0 ? 'espalda' : 'frente',
    espejo: lado && dir.x < 0,
    paso: CICLO[Math.floor(tiempo / DURACION_CUADRO) % CICLO.length]!,
    tiempo,
  };
}
