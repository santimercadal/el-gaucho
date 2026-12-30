/** La bolsa: bultos, peso y carne que se pasa. */
import { CARNE, PESO, TOPES } from './numeros.ts';
import { fechaDe } from './tiempo.ts';
import type { Articulo, Bulto, Mundo } from './tipos.ts';

export const esCarne = (a: Articulo): boolean => a === 'carneCruda' || a === 'carneAsada';

/** La carne pasada se ve en la bolsa: la escena pregunta acá. */
export function pasada(b: Bulto, minuto: number): boolean {
  if (!esCarne(b.articulo)) return false;
  const limite = b.articulo === 'carneAsada' ? CARNE.asada : fechaDe(b.nacio).estacion === 'verano' ? CARNE.crudaVerano : CARNE.cruda;
  return minuto - b.nacio >= limite;
}

export const tiene = (m: Mundo, articulo: Articulo): boolean => m.jugador.bolsa.some((b) => b.articulo === articulo);
export const peso = (m: Mundo): number => m.jugador.bolsa.reduce((s, b) => s + PESO[b.articulo] * b.cantidad, 0);

/** Junta con un bulto igual o abre otro. false si no entra. */
export function agregar(bolsa: Bulto[], nuevo: Bulto): boolean {
  const igual = bolsa.find((b) => b.articulo === nuevo.articulo && b.calidad === nuevo.calidad
    && (!esCarne(b.articulo) || b.nacio === nuevo.nacio) && b.cantidad + nuevo.cantidad <= TOPES.cantidad);
  if (igual) igual.cantidad += nuevo.cantidad;
  else if (bolsa.length < TOPES.bultos) bolsa.push({ ...nuevo });
  else return false;
  return true;
}

export function dar(m: Mundo, articulo: Articulo, cantidad: number, calidad = 1): boolean {
  return agregar(m.jugador.bolsa, { articulo, cantidad, nacio: Math.floor(m.minuto), calidad });
}

/** Saca una unidad del bulto. */
export function gastar(m: Mundo, indice: number): void {
  const b = m.jugador.bolsa[indice]!;
  if (--b.cantidad <= 0) m.jugador.bolsa.splice(indice, 1);
}
