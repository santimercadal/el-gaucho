/** Almanaque y azar. Un día de juego dura 600 s reales y vale un mes. */
import type { Mundo } from './tipos.ts';

export const MINUTOS_DIA = 1440;
export const MINUTOS_POR_SEGUNDO = MINUTOS_DIA / 600;
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const ANIO_INICIAL = 1797;
const MES_INICIAL = 2; // marzo

export type Estacion = 'verano' | 'otoño' | 'invierno' | 'primavera';
export type Fecha = { dia: number; mes: number; anio: number; hora: number; minuto: number; estacion: Estacion; luz: number };

/** Hemisferio sur. */
const ESTACIONES: Estacion[] = ['verano', 'verano', 'otoño', 'otoño', 'otoño', 'invierno', 'invierno', 'invierno', 'primavera', 'primavera', 'primavera', 'verano'];
const CREPUSCULO = 60;

/** dia: días de juego desde el comienzo, contando desde 1. mes: 0 a 11. luz: 0 noche cerrada, 1 pleno día. */
export function fechaDe(minuto: number): Fecha {
  const dias = Math.floor(minuto / MINUTOS_DIA);
  const meses = MES_INICIAL + dias;
  const mes = meses % 12;
  const delDia = minuto - dias * MINUTOS_DIA;
  // El día más largo es en diciembre (14 h y media) y el más corto en junio (9 h y media).
  const medioDia = 360 + 75 * Math.cos((2 * Math.PI * (mes + 1)) / 12);
  const altura = medioDia - Math.abs(delDia - 720); // minutos desde la salida o hasta la puesta
  return {
    dia: dias + 1, mes, anio: ANIO_INICIAL + Math.floor(meses / 12),
    hora: Math.floor(delDia / 60), minuto: Math.floor(delDia % 60),
    estacion: ESTACIONES[mes]!, luz: Math.max(0, Math.min(1, 0.5 + altura / CREPUSCULO)),
  };
}
export const fecha = (m: Mundo): Fecha => fechaDe(m.minuto);

/** Azar de la partida, entre 0 y 1: avanza la semilla guardada en el Mundo (mulberry32). */
export function azar(m: { semilla: number }): number {
  m.semilla = (m.semilla + 0x6d2b79f5) >>> 0;
  let t = m.semilla;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Meses corridos: enero de 1797 es 0. */
export const mes = (anio: number, m: number): number => (anio - 1797) * 12 + m - 1;
export const mesDe = (minuto: number): number => { const f = fechaDe(minuto); return mes(f.anio, f.mes + 1); };
