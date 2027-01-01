/** Hacer cosas con las manos: qué pide cada receta, qué falta, y juntar piedras y varas sin tener hacha. */
import { avisar, cartel } from './avisos.ts';
import { dar, gastar, tiene, tieneCuchillo, tieneFilo } from './bolsa.ts';
import { cercaDeFogon, cortado, dist, indiceDe } from './lugares.ts';
import { objeto as elObjeto, type Tipo } from './mapa.ts';
import { dejarEn } from './montones.ts';
import { JUNTAR, RECETAS, TOPES } from './numeros.ts';
import { avanceDe, sumarTrabajo } from './tala.ts';
import type { AccionPosible, Articulo, Mundo, Receta } from './tipos.ts';

/** Uno de los ingredientes: sirve cualquiera de los artículos, y se pueden mezclar. */
export type Pide = { de: readonly Articulo[]; cuantos: number };
export const pideDe = (que: Receta): readonly Pide[] => RECETAS[que].pide;
const lleva = (m: Mundo, de: readonly Articulo[]): number => m.jugador.bolsa.reduce((s, b) => s + (de.includes(b.articulo) ? b.cantidad : 0), 0);
/** Cada ingrediente con lo que se tiene. */
export const ingredientes = (m: Mundo, que: Receta): (Pide & { hay: number })[] => pideDe(que).map((p) => ({ ...p, hay: lleva(m, p.de) }));
export const pideFilo = (que: Receta): boolean => 'filo' in RECETAS[que];
/** ¿Están los ingredientes y con qué cortar? Lo demás (el fuego, la mesa, el sol) lo dice cada una al hacerla. */
export const alcanzaPara = (m: Mundo, que: Receta): boolean => ingredientes(m, que).every((p) => p.hay >= p.cuantos) && (!pideFilo(que) || tieneFilo(m));

/** Las que se hacen en cualquier lado, sin más que lo que se lleva encima. */
export type DeMano = 'cuerda' | 'tientos' | 'hachaPiedra' | 'lanza' | 'boleadoras' | 'velas' | 'arco' | 'flecha' | 'honda' | 'caronero' | 'maleta';
export const esDeMano = (que: Receta): que is DeMano => 'da' in RECETAS[que];
const HECHO: Record<DeMano, (m: Mundo) => string> = {
  cuerda: () => 'Retorciste la paja. Ya es una cuerda.',
  tientos: () => 'Cortaste el cuero en tientos: salieron tres cuerdas.',
  hachaPiedra: () => 'Ataste la piedra al palo. Es un hacha tosca, pero corta.',
  lanza: (m) => (tieneCuchillo(m) ? 'Le ataste media tijera de esquilar a la vara. Ya es una lanza.' : 'Le sacaste punta con la piedra. Ya es una lanza.'),
  boleadoras: () => 'Retobaste tres piedras. Ya son boleadoras.',
  arco: () => 'Doblaste la vara y le ataste la cuerda. Ya es un arco.',
  flecha: () => 'Sacaste cuatro flechas cortas, con punta de piedra y pluma de ñandú.',
  honda: () => 'Trenzaste la cuerda con un hueco para la piedra. Ya es una honda.',
  caronero: () => 'Acortaste la hoja del sable y le pusiste cabo. Va cruzado bajo las caronas.',
  velas: () => 'Derretiste la grasa y sacaste tres velas.',
  maleta: () => 'Doblaste el cuero y lo cerraste con tientos. Ya es una maleta.',
};
export function hacerAMano(m: Mundo, que: DeMano): boolean {
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (que === 'velas' && !cercaDeFogon(m, m.jugador.pos)) return no('La grasa se derrite al fuego: hace falta un fogón al lado.');
  if (pideFilo(que) && !tieneFilo(m)) return no('Hace falta algo con filo: un facón o una piedra.');
  if (!alcanzaPara(m, que)) return no('Te faltan cosas para hacer eso.');
  const antes = m.jugador.bolsa.map((b) => ({ ...b }));
  // El cartel se arma antes de gastar: la piedra que cortó puede ser la misma que se usa.
  const dicho = HECHO[que](m);
  for (const p of pideDe(que)) {
    let faltan = p.cuantos;
    // Primero lo que va primero en la receta: lo más barato.
    for (const a of p.de) for (; faltan > 0 && tiene(m, a); faltan--) gastar(m, m.jugador.bolsa.findIndex((b) => b.articulo === a));
  }
  const [articulo, cantidad] = RECETAS[que].da;
  if (!dar(m, articulo, cantidad)) { m.jugador.bolsa = antes; return no('No entra más en la bolsa.'); }
  cartel(m, dicho);
  return true;
}

// ---------- Juntar ----------
const PIEDRAS: readonly Tipo[] = ['piedra', 'roca'];
const RAMAS: readonly Tipo[] = ['tala', 'espinillo', 'sauce', 'coronilla'];
const piedrasCerca = indiceDe(PIEDRAS);
const ramasCerca = indiceDe(RAMAS);
function masAMano(m: Mundo, ids: number[], radio: number): number {
  const { pos } = m.jugador;
  let mejor = -1, cerca = radio;
  for (const i of ids) {
    const d = dist(elObjeto(i)!, pos);
    if (d > cerca || cortado(m, i) || m.arboles.some((a) => a.objeto === i && a.estado !== 'herido')) continue;
    mejor = i;
    cerca = d;
  }
  return mejor;
}
/** Piedras sueltas al pie de las rocas y, sin hacha pero con filo, varas de cualquier árbol. */
export function accionJuntar(m: Mundo): AccionPosible | null {
  const { pos } = m.jugador;
  const piedra = masAMano(m, piedrasCerca(pos), JUNTAR.piedra.radio);
  if (piedra >= 0) return { tipo: 'trabajar', tarea: 'piedra', id: piedra, avance: avanceDe(m, 'piedra', piedra, JUNTAR.piedra.segundos) };
  if (!tieneFilo(m)) return null;
  const rama = masAMano(m, ramasCerca(pos), JUNTAR.ramas.radio);
  return rama < 0 ? null : { tipo: 'trabajar', tarea: 'ramas', id: rama, avance: avanceDe(m, 'ramas', rama, JUNTAR.ramas.segundos) };
}
/** Devuelve true al terminar. De ahí no se saca más por dos días. */
export function juntar(m: Mundo, tarea: 'piedra' | 'ramas', id: number, dt: number): boolean {
  const tipo = elObjeto(id)?.tipo;
  if (!tipo || !(tarea === 'piedra' ? PIEDRAS : RAMAS).includes(tipo) || cortado(m, id)) return true;
  const q = JUNTAR[tarea];
  if (!sumarTrabajo(m, tarea, id, dt, q.segundos)) return false;
  m.cortados = m.cortados.filter((c) => c.objeto !== id);
  m.cortados.push({ objeto: id, desde: m.minuto });
  if (m.cortados.length > TOPES.cortados) m.cortados.shift();
  const [articulo, cantidad] = q.da;
  if (dar(m, articulo, cantidad)) avisar(m, { tipo: 'consiguio', articulo, cantidad });
  else dejarEn(m, m.jugador.pos, [{ articulo, cantidad, nacio: Math.floor(m.minuto), calidad: 1 }], 0);
  return true;
}
