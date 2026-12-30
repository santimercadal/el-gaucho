/**
 * Los que van y vienen por las calles de Montevideo. No se guardan: dónde está cada uno sale de la hora.
 * Puro: no cambia el Mundo ni gasta azar de la partida.
 */
import type { Aspecto } from '../arte/personaje.ts';
import { sitiada } from './bandos.ts';
import { habitante, persona, type Origen } from './charla-pais.ts';
import { llueve } from './clima.ts';
import type { Punto } from './mapa.ts';
import { CIUDAD } from './sitios.ts';
import { azar as deCelda } from '../arte/lienzo.ts';
import { MINUTOS_DIA } from './tiempo.ts';
import type { Mirada, Mundo } from './tipos.ts';
import { CALLES, FILAS, enCiudad } from './traza.ts';

export type Paseante = { id: string; aspecto: Aspecto; guri: boolean; pos: Punto; mirada: Mirada; /** Está en la calle a esta hora. */ anda: boolean };
type Vuelta = { id: string; aspecto: Aspecto; guri: boolean; esquinas: Punto[]; largo: number; paso: number; fase: number; sale: number; entra: number; seco: boolean; ronda: boolean };

const CUANTOS = 18;
/** Los últimos dos son la ronda de soldados: andan también de noche. */
const RONDA = 2;
const ORIGENES: readonly Origen[] = ['criollo', 'criollo', 'canario', 'africano', 'africano', 'guarani', 'portugues'];
const SOLDADO = CIUDAD.gente.findIndex((g) => g.oficio === 'soldado');

/** Una vuelta a la manzana, o a varias. La plaza se rodea: en el medio está el mercado. */
function vuelta(i: number): Vuelta {
  const al = (k: number, n: number): number => Math.floor(deCelda(i, k, 811) * n);
  const ronda = i >= CUANTOS - RONDA;
  let f = al(1, FILAS.length - 1);
  let g = Math.min(FILAS.length - 1, f + 1 + al(2, 3));
  if (ronda) [f, g] = i % 2 ? [0, 2] : [3, 6];
  const cruzaPlaza = f <= 3 && g >= 3;
  const lado = al(3, 2);
  const [c, d] = cruzaPlaza || ronda ? [CALLES[0], CALLES[2]] : lado ? [CALLES[0], CALLES[1]] : [CALLES[1], CALLES[2]];
  const [dx, dy] = [al(4, 9) - 4, 41 + al(5, 6)];
  const [x0, x1, y0, y1] = [c + dx, d + dx, FILAS[f]! + dy, FILAS[g]! + dy];
  const esquinas = [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
  if (al(6, 2)) esquinas.reverse();
  const mujer = al(7, 2) === 1;
  return {
    id: `paseante-${i}`, aspecto: ronda ? habitante(CIUDAD, SOLDADO).aspecto : persona(8110 + i * 37, ORIGENES[al(8, ORIGENES.length)]!, mujer).aspecto,
    guri: !ronda && i % 6 === 5, esquinas, largo: 2 * (x1 - x0 + y1 - y0), paso: (ronda ? 9 : 10 + al(9, 5)) * (i % 6 === 5 ? 1.5 : 1), fase: deCelda(i, 10, 811),
    sale: ronda ? 0 : 390 + al(11, 210), entra: ronda ? MINUTOS_DIA : 1050 + al(12, 210), seco: al(13, 3) === 0, ronda,
  };
}
let vueltas: Vuelta[] | null = null;

/** Todos, estén o no en la calle: quien dibuja decide cuándo aparecen y se van sin que se note. */
export function paseantes(m: Mundo): Paseante[] {
  const p = m.jugador.pos;
  if (!enCiudad(p.x, p.y) && !enCiudad(p.x - 420, p.y)) return [];
  const hora = m.minuto % MINUTOS_DIA;
  const cerrada = sitiada(m.minuto);
  return (vueltas ??= Array.from({ length: CUANTOS }, (_, i) => vuelta(i))).map((v) => {
    let d = (v.fase * v.largo + m.minuto * v.paso) % v.largo;
    let k = 0;
    let [a, b] = [v.esquinas[0]!, v.esquinas[1]!];
    for (; k < 4; k++) {
      [a, b] = [v.esquinas[k]!, v.esquinas[(k + 1) % 4]!];
      const tramo = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
      if (d < tramo) break;
      d -= tramo;
    }
    const [sx, sy] = [Math.sign(b.x - a.x), Math.sign(b.y - a.y)];
    return {
      id: v.id, aspecto: v.aspecto, guri: v.guri, pos: { x: a.x + sx * d, y: a.y + sy * d },
      mirada: { vista: sx ? 'costado' : sy > 0 ? 'frente' : 'espalda', espejo: sx < 0, paso: ([0, 1, 0, 2] as const)[Math.floor(d / 6) % 4]! },
      anda: v.ronda || (hora >= v.sale && hora < v.entra && (!llueve(m.clima) || v.seco) && (!cerrada || v.seco)),
    };
  });
}
