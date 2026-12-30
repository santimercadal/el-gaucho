import assert from 'node:assert/strict';
import { ASPECTO_INICIAL } from '../src/arte/personaje.ts';
import { avanzar, crearMundo } from '../src/sim/mundo.ts';
import type { Aviso, Mundo, Orden } from '../src/sim/tipos.ts';
import type { Punto } from '../src/sim/mapa.ts';

export const QUIETO: Orden = { dir: { x: 0, y: 0 }, accion: false, agachado: false };
export const APRETAR: Orden = { ...QUIETO, accion: true };

export const nuevo = (semilla = 1): Mundo => crearMundo(semilla, 'Cruz', ASPECTO_INICIAL);

/** Corre segundos de juego y junta los avisos. */
export function correr(m: Mundo, segundos: number, orden: Orden = QUIETO, cada?: () => void): Aviso[] {
  const avisos: Aviso[] = [];
  for (let i = 0; i < Math.round(segundos / 0.05); i++) {
    cada?.();
    avisos.push(...avanzar(m, orden, 0.05));
  }
  return avisos;
}
/** Un golpe de botón: apretar y soltar. */
export function tocar(m: Mundo): Aviso[] {
  return [...avanzar(m, APRETAR, 0.05), ...avanzar(m, QUIETO, 0.05)];
}
/** Sin peones ni víboras que molesten. */
export function despejar(m: Mundo): void {
  m.peones = [];
  m.viboras = [];
}
export function poner(m: Mundo, p: Punto): void { m.jugador.pos = { x: p.x, y: p.y }; }
export const carteles = (a: Aviso[]): string => a.map((q) => (q.tipo === 'cartel' ? q.texto : '')).join(' | ');
export function hay(a: Aviso[], tipo: Aviso['tipo']): void {
  assert.ok(a.some((q) => q.tipo === tipo), `falta el aviso ${tipo}`);
}
