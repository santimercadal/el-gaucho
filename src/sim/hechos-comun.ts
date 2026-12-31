/** Lo que comparten las partes de la pieza «hechos»: la gente que se dibuja, el suelo seco y la comida de la bolsa. */
import type { Aspecto } from '../arte/personaje.ts';
import { pasada } from './bolsa.ts';
import { persona, type Origen } from './charla-pais.ts';
import { orillaHonda, pasoEn } from './terreno.ts';
import type { Punto } from './mapa.ts';
import type { Figurante, Utileria } from './tipos-campana.ts';
import type { Mirada, Mundo } from './tipos.ts';

export const dist = (a: Punto, b: Punto): number => Math.hypot(a.x - b.x, a.y - b.y);
/** En tierra firme, o en un paso. */
export const seco = (p: Punto): boolean => orillaHonda(p.x, p.y) > 4 || !!pasoEn(p.x, p.y);
/** El punto corrido de centro, o el centro mismo si cae en el agua. */
export function aLado(centro: Punto, dx: number, dy: number): Punto {
  const p = { x: Math.round(centro.x + dx), y: Math.round(centro.y + dy) };
  return seco(p) ? p : { x: Math.round(centro.x), y: Math.round(centro.y) };
}

export const mirarHacia = (dx: number, dy: number, paso: Mirada['paso'] = 0): Mirada =>
  Math.abs(dx) > Math.abs(dy) ? { vista: 'costado', espejo: dx < 0, paso } : { vista: dy < 0 ? 'espalda' : 'frente', espejo: false, paso };

const hechos = new Map<number, Aspecto>();
function gente(semilla: number, origen: Origen, mujer: boolean): Aspecto {
  let a = hechos.get(semilla);
  if (!a) hechos.set(semilla, (a = persona(semilla, origen, mujer).aspecto));
  return a;
}
/** Pocos y fijos: cada combinación es una textura. */
export const ASPECTOS: Record<'paisano' | 'paisana' | 'liberto' | 'morena' | 'guarani' | 'guarania' | 'vieja' | 'canario', () => Aspecto> = {
  paisano: () => gente(11, 'criollo', false), paisana: () => gente(12, 'criollo', true), liberto: () => gente(13, 'africano', false), morena: () => gente(14, 'africano', true),
  guarani: () => gente(15, 'guarani', false), guarania: () => gente(16, 'guarani', true), vieja: () => gente(17, 'canario', true), canario: () => gente(18, 'canario', false),
};

export function alguien(id: string, aspecto: Aspecto, pos: Punto, mas: Partial<Figurante> = {}): Figurante {
  return { id: `hechos-${id}`, aspecto, pos, mirada: { vista: 'frente', espejo: false, paso: 0 }, caballo: -1, marcha: 'quieto', arma: 'nada', postura: 'parado', ...mas };
}
export const cosa = (id: string, cuadro: string, pos: Punto, mas: Partial<Utileria> = {}): Utileria => ({ id: `hechos-${id}`, cuadro, pos, espejo: false, ...mas });

export const COMESTIBLES = ['charque', 'galleta', 'pan', 'queso', 'carneAsada', 'carneCruda'] as const;
/** El bulto de comida que se daría: el primero sano de la lista, o -1. */
export function comidaQueDar(m: Mundo): number {
  for (const a of COMESTIBLES) {
    const i = m.jugador.bolsa.findIndex((b) => b.articulo === a && !pasada(b, m.minuto));
    if (i >= 0) return i;
  }
  return -1;
}
export const sumarFama = (m: Mundo, cuanto: number): void => { m.fama = Math.max(-100, Math.min(100, m.fama + cuanto)); };
