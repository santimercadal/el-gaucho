/** Cuánto mata y cuánto suma cada carta del truco uruguayo, según la muestra. Reglas en docs/truco-uruguayo.md. */
import { naipe, numeroDe, paloDe, type Naipe } from './naipes.ts';
import type { Sena } from './tipos-juegos.ts';

/** Lo que valen las piezas para el envido y la flor. */
const PIEZAS: Readonly<Record<number, number>> = { 2: 30, 4: 29, 5: 28, 11: 27, 10: 27 };
const ORDEN_PIEZAS = [10, 11, 5, 4, 2];
const ORDEN_COMUNES = [4, 5, 6, 7, 10, 11, 12, 1, 2, 3];
/** De menor a mayor. */
const MATAS: readonly Naipe[] = [naipe('oro', 7), naipe('espada', 7), naipe('basto', 1), naipe('espada', 1)];
/** La fuerza de un 3: de acá para arriba es tener con qué. */
export const FUERZA_TRES = 10;
export const FUERZA_MATA = 11;
export const FUERZA_PIEZA = 15;

/** Qué pieza es (2, 4, 5, 11 o 10), o 0. Con una pieza de muestra, el 12 de ese palo ocupa su lugar. */
export function piezaDe(n: Naipe, muestra: Naipe): number {
  if (paloDe(n) !== paloDe(muestra)) return 0;
  const numero = numeroDe(n) === 12 ? numeroDe(muestra) : numeroDe(n);
  return PIEZAS[numero] ? numero : 0;
}
/** Cuánto mata, de 1 (un 4 común) a 19 (el 2 de la muestra). Iguales son parda. */
export function fuerzaDe(n: Naipe, muestra: Naipe): number {
  const pieza = piezaDe(n, muestra);
  if (pieza) return FUERZA_PIEZA + ORDEN_PIEZAS.indexOf(pieza);
  const mata = MATAS.indexOf(n);
  return mata >= 0 ? FUERZA_MATA + mata : 1 + ORDEN_COMUNES.indexOf(numeroDe(n));
}
const comun = (n: Naipe): number => (n % 10 < 7 ? (n % 10) + 1 : 0);
const deLaPieza = (n: Naipe, muestra: Naipe): number => PIEZAS[piezaDe(n, muestra)] ?? 0;
/** Los tantos del envido. Se llama miles de veces por decisión: sin listas de paso. */
export function tantosDe(cartas: readonly Naipe[], muestra: Naipe): number {
  let pieza = 0, cual = -1, r = 0;
  for (const n of cartas) { const p = deLaPieza(n, muestra); if (p > pieza) [pieza, cual] = [p, n]; }
  for (const n of cartas) {
    if (pieza) { if (n !== cual) r = Math.max(r, comun(n)); continue; }
    r = Math.max(r, comun(n));
    for (const o of cartas) if (o > n && paloDe(o) === paloDe(n)) r = Math.max(r, 20 + comun(n) + comun(o));
  }
  return pieza + r;
}
/** Las cartas que alcanza con mostrar para probar el envido: las menos que dan los mismos tantos. */
export function pruebaDe(cartas: readonly Naipe[], muestra: Naipe): Naipe[] {
  const real = tantosDe(cartas, muestra);
  const pares = cartas.flatMap((a, i) => [[a], ...cartas.slice(i + 1).map((b) => [a, b])]).sort((a, b) => a.length - b.length);
  return pares.find((p) => tantosDe(p, muestra) === real) ?? [...cartas];
}

/** Los tantos de la flor, o null si no hay. */
export function florDe(cartas: readonly Naipe[], muestra: Naipe): number | null {
  if (cartas.length !== 3) return null;
  const piezas = cartas.filter((n) => piezaDe(n, muestra)).map((n) => PIEZAS[piezaDe(n, muestra)]!).sort((a, b) => b - a);
  const comunes = cartas.filter((n) => !piezaDe(n, muestra));
  if (piezas.length < 2 && comunes.some((n) => paloDe(n) !== paloDe(comunes[0]!))) return null;
  const suma = comunes.reduce((s, n) => s + comun(n), 0);
  return piezas.length ? piezas.reduce((s, p, i) => s + (i ? p % 10 : p), suma) : suma + 20;
}
/** Con lo que se vio, ¿ya se sabe que tenía flor? Dos piezas alcanzan. */
export const florALaVista = (vistas: readonly Naipe[], muestra: Naipe): boolean =>
  florDe(vistas, muestra) !== null || vistas.filter((n) => piezaDe(n, muestra)).length >= 2;

/** Todo lo que se puede llegar a tener, de menor a mayor. */
const POSIBLES = {
  envido: Array.from({ length: 38 }, (_, i) => i).filter((n) => n < 8 || n > 19),
  flor: Array.from({ length: 28 }, (_, i) => i + 20),
};
/** Los cuatro números entre los que se elige al decir los tantos: el bueno y tres que confunden. No dice cuál es cuál. */
export function opcionesDeTantos(cartas: readonly Naipe[], muestra: Naipe, por: 'envido' | 'flor', sal: number): number[] {
  const todos = POSIBLES[por];
  const real = por === 'envido' ? tantosDe(cartas, muestra) : florDe(cartas, muestra);
  let h = cartas.reduce((s, n) => Math.imul(s ^ (n + 1), 0x01000193), (sal ^ 0x811c9dc5) >>> 0) >>> 0;
  const dado = (n: number): number => { h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = (h ^ (h >>> 12)) >>> 0; return h % n; };
  const bueno = real === null ? dado(todos.length) : todos.indexOf(real);
  const r = [bueno];
  let abajo = bueno, arriba = bueno;
  for (let van = dado(4), i = 0; i < 3; i++) {
    const baja = abajo === 0 ? false : arriba === todos.length - 1 ? true : i < van;
    if (baja) r.push((abajo = Math.max(0, abajo - 1 - dado(3))));
    else r.push((arriba = Math.min(todos.length - 1, arriba + 1 + dado(3))));
  }
  return r.map((i) => todos[i]!).sort((a, b) => a - b);
}

const SENA: readonly [Sena, (n: Naipe, muestra: Naipe) => boolean][] = [
  ['dos', (n, m) => piezaDe(n, m) === 2], ['cuatro', (n, m) => piezaDe(n, m) === 4], ['cinco', (n, m) => piezaDe(n, m) === 5],
  ['once', (n, m) => piezaDe(n, m) === 11], ['diez', (n, m) => piezaDe(n, m) === 10],
  ['as', (n) => n === MATAS[3] || n === MATAS[2]], ['siete', (n) => n === MATAS[1] || n === MATAS[0]],
  ['tres', (n) => numeroDe(n) === 3], ['dosComun', (n, m) => numeroDe(n) === 2 && !piezaDe(n, m)],
];
export const SENAS: readonly Sena[] = [...SENA.map(([s]) => s), 'nada'];
/** La seña de verdad: la de la carta más alta. */
export const senaDe = (cartas: readonly Naipe[], muestra: Naipe): Sena => SENA.find(([, es]) => cartas.some((n) => es(n, muestra)))?.[0] ?? 'nada';
/** ¿Esa carta es la que dice la seña? */
export const calzaSena = (que: Sena, n: Naipe, muestra: Naipe): boolean => SENA.find(([s]) => s === que)?.[1](n, muestra) ?? false;
