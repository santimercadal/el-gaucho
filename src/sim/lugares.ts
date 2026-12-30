/** Preguntas sobre dónde se está parado. */
import { CUADRO_INICIAL, type Cuadro } from './andar.ts';
import { OBJETOS, PUESTOS, orillaAgua, type Punto } from './mapa.ts';
import { RADIO } from './numeros.ts';
import type { Mirada } from './tipos.ts';

export const dist = (a: Punto, b: Punto): number => Math.hypot(a.x - b.x, a.y - b.y);
export const FOGONES: Punto[] = OBJETOS.filter((o) => o.tipo === 'fogon');
export const POZOS: Punto[] = OBJETOS.filter((o) => o.tipo === 'pozo');
export const PAJONALES: Punto[] = OBJETOS.filter((o) => o.tipo === 'pajonal');

export const cercaDeFogon = (p: Punto, radio = RADIO.fogon): boolean => FOGONES.some((f) => dist(f, p) <= radio);
/** El alero del rancho de la curandera. */
export const bajoTecho = (p: Punto): boolean => dist(p, PUESTOS.curandera) <= RADIO.techo;
export const hayAgua = (p: Punto): boolean => orillaAgua(p.x, p.y) < RADIO.agua || POZOS.some((q) => dist(q, p) <= RADIO.pozo);
export const enPajonal = (p: Punto): boolean => PAJONALES.some((q) => Math.abs(q.x - p.x) < 14 && p.y > q.y - 18 && p.y < q.y + 5);

/** Vista y espejo según el rumbo, con el ciclo de paso llevado aparte. */
export const miradaDe = (c: Cuadro = CUADRO_INICIAL): Mirada => ({ vista: c.vista, espejo: c.espejo, paso: c.paso });
export const haciaDonde = (mirada: Mirada): Punto =>
  mirada.vista === 'frente' ? { x: 0, y: 1 } : mirada.vista === 'espalda' ? { x: 0, y: -1 } : { x: mirada.espejo ? -1 : 1, y: 0 };
