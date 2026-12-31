/** Lo de la pelea que no se guarda: qué está haciendo cada soldado en este momento, y qué tenés vos entre manos. */
import { CUADRO_INICIAL, elegirCuadro, type Cuadro } from './andar.ts';
import type { Momento } from './guerra-campo.ts';
import { montado } from './caballos.ts';
import { dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { CAMPO_PELEA } from './numeros-guerra.ts';
import type { Fase, Soldado } from './tipos-guerra.ts';
import type { Mirada, Mundo } from './tipos.ts';

export type Modo = 'puesto' | 'avanza' | 'trenza' | 'carga' | 'vuelve' | 'apunta' | 'manada' | 'pide' | 'corre';
export type Cabeza = {
  cuadro: Cuadro; modo: Modo; /** Rumbo del que va lanzado. */ rumbo: number; meta: Punto | null; contra: Soldado | 'vos' | null;
  /** Segundos que faltan para que baje el golpe o salga el tiro; 0: nada. */ aviso: number; /** Hasta poder pegar o tirar otra vez. */ espera: number;
  /** Boleado o golpeado: no hace nada. */ aturdido: number; /** Le paraste el golpe: ahora entra entero. */ abierto: number; anda: 0 | 1 | 2;
};
const cabezas = new WeakMap<Soldado, Cabeza>();
export function cabeza(s: Soldado): Cabeza {
  let c = cabezas.get(s);
  if (!c) cabezas.set(s, (c = { cuadro: { ...CUADRO_INICIAL, vista: 'costado' }, modo: 'puesto', rumbo: 0, meta: null, contra: null, aviso: 0, espera: 1 + (s.n % 7) * 0.4, aturdido: 0, abierto: 0, anda: 0 }));
  return c;
}
export const miradaSoldado = (s: Soldado): Mirada => { const { vista, espejo, paso } = cabeza(s).cuadro; return { vista, espejo, paso }; };

export type Rato = {
  fase: Fase | null; antes: Punto; /** Tu velocidad de verdad, en px por segundo, y hacia dónde. */ vel: number; dir: Punto;
  ristre: boolean; /** Hasta poder pegar de nuevo, y hasta que te pueda entrar otro golpe. */ cd: number; respiro: number;
  /** Lo que se mantiene apretado. */ sosten: { clave: string; t: number } | null;
  /** Tiros de cañón en el aire. */ balas: { de: Punto; a: Punto; t: number }[]; canones: number[]; fogonazo: number[];
  /** Hasta la próxima descarga de cada lado. */ descarga: [number, number]; apuntan: [number, number];
  proxCarga: number; caida: number; /** Lo que empujaste el ánimo de cada lado. */ empuje: [number, number];
  /** Segundos frenado entre varios; y segundos desde que te gritaron. */ entre: number; rendite: number; /** Segundos que contestan en el desbande porque pegaste. */ resiste: number;
  susto: number; avisoManada: boolean; vinieron: number; roban: number; proxPide: number; manadaPerdida: boolean;
  humo: { pos: Punto; t: number }[]; ayudan: number; caen: number; aviso: string;
};
const ratos = new WeakMap<Mundo, Rato>();
export function rato(m: Mundo): Rato {
  let r = ratos.get(m);
  if (!r) ratos.set(m, (r = {
    fase: null, antes: { ...m.jugador.pos }, vel: 0, dir: { x: 1, y: 0 }, ristre: false, cd: 0, respiro: 0, sosten: null, balas: [], canones: [3, 5, 6, 8], fogonazo: [0, 0, 0, 0],
    descarga: [3, 5], apuntan: [0, 0], proxCarga: 2, caida: 1, empuje: [0, 0], entre: 0, rendite: 0, resiste: 0, susto: 0, avisoManada: false, vinieron: 0, roban: 0, proxPide: 6, manadaPerdida: false,
    humo: [], ayudan: 4, caen: 5, aviso: '',
  }));
  return r;
}
export const olvidarRato = (m: Mundo): void => { ratos.delete(m); };

export const enPie = (s: Soldado): boolean => s.estado === 'fila' || s.estado === 'corre';
/** Con la vida que tiene, ¿pelea? Quien cuida caballos o venda no se mete. */
export function andarA(s: Soldado, a: Punto, v: number, dt: number): number {
  const c = cabeza(s);
  const dx = a.x - s.pos.x;
  const dy = a.y - s.pos.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) { parar(s); return d; }
  const paso = Math.min(d, v * dt);
  s.pos.x += (dx / d) * paso;
  s.pos.y += (dy / d) * paso;
  c.cuadro = elegirCuadro(c.cuadro, { x: dx, y: dy }, dt);
  c.anda = v > 110 ? 2 : 1;
  return d - paso;
}
export function mirarHacia(s: Soldado, a: Punto): void {
  const c = cabeza(s);
  if (a.x !== s.pos.x || a.y !== s.pos.y) c.cuadro = { ...elegirCuadro(c.cuadro, { x: a.x - s.pos.x, y: a.y - s.pos.y }, 0), paso: 0, tiempo: 0 };
  c.anda = 0;
}
export function parar(s: Soldado): void { const c = cabeza(s); if (c.anda || c.cuadro.paso) { c.anda = 0; c.cuadro = { ...c.cuadro, paso: 0, tiempo: 0 }; } }

/** ¿Los de ese lado te tienen por blanco? Mirando de lejos, no; metido en el medio, los dos. */
export function teQuieren(m: Mundo, { q, fase }: Momento, lado: 0 | 1): boolean {
  const b = m.guerra.batalla;
  if (!b || m.muerte || fase === 'junta' || fase === 'despues') return false;
  if (b.lado !== null) return b.lado !== lado && !b.cerrada;
  const { x, y } = m.jugador.pos;
  return Math.abs(x - q.pos.x) < CAMPO_PELEA.medioX && Math.abs(y - q.pos.y) < CAMPO_PELEA.medioY;
}
/** El mejor de una lista según a cuánto queda. */
export function masCerca(de: Punto, gente: readonly Soldado[], radio: number, sirve: (s: Soldado) => boolean): Soldado | null {
  let r: Soldado | null = null;
  let d = radio;
  for (const s of gente) {
    if (Math.abs(s.pos.x - de.x) > d || !sirve(s)) continue;
    const e = dist(s.pos, de);
    if (e <= d) { r = s; d = e; }
  }
  return r;
}
export const aCaballo = (m: Mundo): boolean => montado(m) !== null;
