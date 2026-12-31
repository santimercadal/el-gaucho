/** Quiénes viven en los rancheríos: nombre, cara y edad. Igual en toda partida. Lo lee también quien se los lleva al rancho. */
import type { Aspecto } from '../arte/personaje.ts';
import { persona, semillaDe } from './charla-pais.ts';
import { GENTE, type Arquetipo } from './charla-sueltos.ts';
import { RANCHERIO } from './numeros-sueltos.ts';

export const idRancherio = (k: number): string => `rancherio-${k}`;
export type Suelto = { id: string; /** Número de rancherío. */ k: number; n: number; nombre: string; aspecto: Aspecto; que: Arquetipo };

const gente = new Map<string, Suelto | null>();
/** 'rancherio-3:5', o null si ese no es nadie. */
export function sueltoDe(id: string): Suelto | null {
  let r = gente.get(id);
  if (r !== undefined) return r;
  const q = /^rancherio-(\d{1,2}):(\d{1,2})$/.exec(id);
  if (!q) return null;
  const k = Number(q[1]);
  const n = Number(q[2]);
  const que = GENTE[n];
  r = null;
  if (que && k < RANCHERIO.cuantos && id === `${idRancherio(k)}:${n}`) {
    const semilla = semillaDe(id);
    const { aspecto } = persona(semilla, que.origen, que.mujer);
    // Ropa gastada: pardos, negros y blancos viejos.
    Object.assign(aspecto, { tela: [5, 6, 0, 5][(k + n) % 4], diseno: 0, chiripa: [5, 6, 3][(k + n * 2) % 3] });
    if (que.edad >= 50) aspecto.pelo = 4;
    r = { id, k, n, nombre: que.nombres[k % 4]!, aspecto, que };
  }
  gente.set(id, r);
  return r;
}
