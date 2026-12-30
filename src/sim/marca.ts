/** Tu marca: dibujarla, ponerla en una vaca y lo que pasa si tapaste otra. */
import { avisar, cartel } from './avisos.ts';
import { entero } from './guardado.ts';
import { cercaDeFogon, dist } from './lugares.ts';
import { MARCA, RADIO } from './numeros.ts';
import { tapado } from './peones.ts';
import { azar } from './tiempo.ts';
import type { AccionPosible, Mundo, Vaca } from './tipos.ts';
import { hecha } from './vivo.ts';

const FILAS = 11;
const viva = (v: Vaca): boolean => v.estado !== 'muerta' && v.estado !== 'osamenta';
const esDibujo = (d: unknown): d is number[] =>
  Array.isArray(d) && d.length === FILAS && d.every((f) => entero(f, 0, 2 ** FILAS - 1, -1) >= 0) && d.some((f) => f !== 0);

export function dibujar(m: Mundo, dibujo: number[]): boolean {
  if (!esDibujo(dibujo)) return false;
  if (m.vacas.some((v) => v.mia && viva(v))) { cartel(m, 'Ya hay animales con tu marca: no se cambia.'); return false; }
  m.marca = [...dibujo];
  return true;
}

const enCorral = (m: Mundo, v: Vaca): boolean =>
  m.obras.some((o) => o.clase === 'corral' && hecha(o) && Math.abs(v.pos.x - o.pos.x) < 50 && v.pos.y > o.pos.y - 66 && v.pos.y < o.pos.y);

const avances = new WeakMap<Vaca, number>();
/** La vaca enlazada que está lista para marcar, haya fuego o no. */
function paraMarcar(m: Mundo): Vaca | null {
  const v = m.marca && m.vacas.find((q) => q.estado === 'enlazada' && !q.mia);
  return v && dist(v.pos, m.jugador.pos) <= RADIO.carnear && enCorral(m, v) ? v : null;
}
/** Está todo para marcar menos el fuego. */
export const faltaFuego = (m: Mundo): boolean => { const v = paraMarcar(m); return !!v && !cercaDeFogon(m, v.pos, MARCA.fuego); };

export function accionMarca(m: Mundo): AccionPosible | null {
  const v = paraMarcar(m);
  if (!v || !cercaDeFogon(m, v.pos, MARCA.fuego)) return null;
  return { tipo: 'trabajar', tarea: 'marcar', id: v.id, avance: Math.min(1, (avances.get(v) ?? 0) / MARCA.segundos) };
}

export function marcar(m: Mundo, id: number, dt: number): boolean {
  const v = m.vacas.find((q) => q.id === id);
  if (!v || v.estado !== 'enlazada' || v.mia) return true;
  const t = (avances.get(v) ?? 0) + dt;
  avances.set(v, t);
  if (t < MARCA.segundos - 1e-6) return false;
  avances.delete(v);
  v.mia = true;
  v.casa = { x: v.pos.x, y: v.pos.y };
  v.estado = 'suelta';
  v.paso = 0;
  cartel(m, v.conDueno ? 'Quedó tu marca encima de la otra. De cerca se nota.' : 'Quedó con tu marca. Es tuya.');
  return true;
}

const vistas = new WeakMap<Vaca, number>();
/** Un peón que ve de cerca una contramarca, a veces la reconoce. */
export function reconocer(m: Mundo): void {
  for (const v of m.vacas) {
    if (!v.mia || !v.conDueno || !viva(v) || (vistas.get(v) ?? 0) > m.minuto) continue;
    const p = m.peones.find((q) => dist(q.pos, v.pos) < MARCA.reconoce && !tapado(q.pos, v.pos, m));
    if (!p) continue;
    vistas.set(v, m.minuto + MARCA.espera);
    if (azar(m) >= MARCA.chance) continue;
    v.mia = false;
    v.casa = null;
    m.buscado = Math.min(100, m.buscado + MARCA.buscado);
    avisar(m, { tipo: 'grito', donde: { x: p.pos.x, y: p.pos.y }, texto: '¡Esa es de la estancia!' });
    cartel(m, 'Reconocieron tu contramarca: reclaman la vaca.');
  }
}

export const validarMarca = (d: unknown): number[] | null => (esDibujo(d) ? [...d] : null);
