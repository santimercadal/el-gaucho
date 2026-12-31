/**
 * Lo de los hechos que se consulta desde abajo (vecinos, visita, precios): quién se fue del pago, si la tierra vale, cuánto encarece la guerra.
 * No importa casi nada a propósito. Las fechas finas: [a verificar] en docs/etapa-9.md.
 */
import { mes, mesDe } from './tiempo.ts';
import type { Mundo, QuienVecino } from './tipos.ts';

/** ¿Ese vecino del pago se fue con la columna y todavía no volvió? */
export const seFueDelPago = (m: Mundo, quien: QuienVecino): boolean => !!m.gesta.pago?.some((q) => q.quien === quien && m.minuto < q.vuelve);

/** Con los portugueses el papel no vale: de la entrada de Lecor a la vuelta de los orientales. */
export const PORTUGUESES = { desde: mes(1817, 2), hasta: mes(1825, 4) };
/** La suerte de estancia de tu rancho, y vale hoy. */
export function tierraDada(m: Mundo): boolean {
  const t = m.gesta.tierra;
  if (t.estado !== 'plazo' && t.estado !== 'dada') return false;
  const k = mesDe(m.minuto);
  return !t.anulada && !(k >= PORTUGUESES.desde && k < PORTUGUESES.hasta);
}

/** Desde, hasta (sin incluirlo) y cuánto multiplica lo que te cobran. */
const CARESTIA: readonly (readonly [number, number, number])[] = [
  [mes(1806, 7), mes(1807, 10), 1.1], [mes(1811, 2), mes(1814, 7), 1.3], [mes(1815, 1), mes(1816, 8), 1.1], [mes(1816, 8), mes(1820, 3), 1.35], [mes(1825, 4), mes(1828, 9), 1.25],
];
export const carestia = (minuto: number): number => { const k = mesDe(minuto); return CARESTIA.find(([a, b]) => k >= a && k < b)?.[2] ?? 1; };
export const hayGuerra = (minuto: number): boolean => carestia(minuto) > 1;
