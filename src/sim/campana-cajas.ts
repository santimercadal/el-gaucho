/** Lo que frenan las carpas, carretas y cañones puestos por un tiempo. Aparte y liviano porque lo pide vivo.ts, que está en la base de todo. */
import { pisaCaja, type Caja } from './cosas.ts';
import type { PiezaCampana, Utileria } from './tipos-campana.ts';
import type { Mundo } from './tipos.ts';

const puestas = new WeakMap<Mundo, Partial<Record<PiezaCampana, Caja[]>>>();
/** Cada pieza anota lo suyo cuando cambia, y después llama a cambioEn(m, donde, radio). */
export function anotarUtileria(m: Mundo, de: PiezaCampana, cosas: readonly Utileria[]): void {
  const todas = puestas.get(m) ?? {};
  todas[de] = cosas.flatMap(({ base, pos }) => (base ? [{ x0: pos.x - base[0], x1: pos.x + base[0], y0: pos.y - base[1], y1: pos.y }] : []));
  puestas.set(m, todas);
}
/** Nunca encima de quien está parado ahí. */
export function cajasDeCampana(m: Mundo): Caja[] {
  const { pos } = m.jugador;
  return Object.values(puestas.get(m) ?? {}).flat().filter((c) => !pisaCaja(c, pos.x, pos.y));
}
