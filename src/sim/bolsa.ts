/** La bolsa: bultos, peso y carne que se pasa. */
import { CARNE, PESO, TOPES } from './numeros.ts';
import { fechaDe } from './tiempo.ts';
import type { Articulo, Bulto, Mundo } from './tipos.ts';

export const esCarne = (a: Articulo): boolean => a === 'carneCruda' || a === 'carneAsada';
/** Lo que se echa a perder, además de la carne. */
const vence = (a: Articulo): boolean => esCarne(a) || a === 'leche';

/** La carne pasada se ve en la bolsa: la escena pregunta acá. */
export function pasada(b: Bulto, minuto: number): boolean {
  if (b.articulo === 'leche') return minuto - b.nacio >= CARNE.leche;
  if (!esCarne(b.articulo)) return false;
  const limite = b.articulo === 'carneAsada' ? CARNE.asada : fechaDe(b.nacio).estacion === 'verano' ? CARNE.crudaVerano : CARNE.cruda;
  return minuto - b.nacio >= limite;
}

export const tiene = (m: Mundo, articulo: Articulo): boolean => m.jugador.bolsa.some((b) => b.articulo === articulo);
/** Un cuchillo de verdad: para carnear, cavar y matar víboras. */
export const tieneCuchillo = (m: Mundo): boolean => tiene(m, 'facon') || tiene(m, 'caronero');
/** Algo con qué cortar: un cuchillo o, a falta de él, una piedra. */
export const tieneFilo = (m: Mundo): boolean => tieneCuchillo(m) || tiene(m, 'piedra') || tiene(m, 'hachaPiedra');
export const pesoDe = (bolsa: Bulto[]): number => bolsa.reduce((s, b) => s + PESO[b.articulo] * b.cantidad, 0);
export const peso = (m: Mundo): number => pesoDe(m.jugador.bolsa);

/** Junta con un bulto igual o abre otro. false si no entra. */
export function agregar(bolsa: Bulto[], nuevo: Bulto): boolean {
  const igual = bolsa.find((b) => b.articulo === nuevo.articulo && b.calidad === nuevo.calidad
    && (!vence(b.articulo) || b.nacio === nuevo.nacio) && b.cantidad + nuevo.cantidad <= TOPES.cantidad);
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

/** Gasta el uso de una herramienta, de a partes de 1. Devuelve true si se rompió una. */
export function desgastar(m: Mundo, indice: number, cuanto: number): boolean {
  const b = m.jugador.bolsa[indice]!;
  const queda = b.calidad * b.cantidad - cuanto;
  const enteras = Math.ceil(queda - 1e-6);
  if (enteras <= 0) { m.jugador.bolsa.splice(indice, 1); return true; }
  const rota = enteras < b.cantidad;
  b.cantidad = enteras;
  b.calidad = Math.min(1, queda / enteras);
  return rota;
}

/**
 * Pasa de un bulto de origen a destino lo que dé el peso (kilos: el máximo del destino) y el lugar.
 * Devuelve cuántas unidades pasaron; el resto queda donde estaba.
 */
export function traspasar(origen: Bulto[], b: Bulto, destino: Bulto[], kilos: number): number {
  const porPeso = Math.floor((kilos - pesoDe(destino)) / PESO[b.articulo] + 1e-9);
  let van = Math.max(0, Math.min(b.cantidad, porPeso));
  if (!van) return 0;
  if (!agregar(destino, { ...b, cantidad: van })) {
    // Sin lugar para otro bulto: se completa uno igual, si lo hay.
    const igual = destino.find((q) => q.articulo === b.articulo && q.calidad === b.calidad && q.nacio === b.nacio && q.cantidad < TOPES.cantidad);
    if (!igual) return 0;
    van = Math.min(van, TOPES.cantidad - igual.cantidad);
    igual.cantidad += van;
  }
  b.cantidad -= van;
  if (!b.cantidad) origen.splice(origen.indexOf(b), 1);
  return van;
}
