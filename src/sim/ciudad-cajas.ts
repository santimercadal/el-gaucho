/**
 * Las cajas de choque de los portones. Aparte y sin más imports que la traza, porque las pide vivo.ts, que está en la base de todo:
 * quién pasa lo decide ciudad-porton.ts y lo deja anotado acá.
 */
import { pisaCaja, type Caja } from './cosas.ts';
import type { Mundo } from './tipos.ts';
import { MURO_X, PORTONES } from './traza.ts';

/** abierto: nadie frena. afuera: no entra quien viene del campo. trancado: nadie pasa, de ningún lado. */
export type EstadoPortones = 'abierto' | 'afuera' | 'trancado';
const estados = new WeakMap<Mundo, EstadoPortones>();
/** true si cambió. */
export function anotarPortones(m: Mundo, estado: EstadoPortones): boolean {
  if (estados.get(m) === estado) return false;
  estados.set(m, estado);
  return true;
}
const HUECOS: readonly Caja[] = PORTONES.map((p) => ({ x0: MURO_X - 12, x1: MURO_X + 12, y0: p.y0, y1: p.y1 }));
/** Lo que frena en los portones a quien no tiene paso. Nunca encima de quien está parado en el hueco. */
export function cajasDeCiudad(m: Mundo): Caja[] {
  if ((estados.get(m) ?? 'abierto') === 'abierto') return [];
  const { pos } = m.jugador;
  return HUECOS.filter((c) => !pisaCaja(c, pos.x, pos.y)).map((c) => ({ ...c }));
}
