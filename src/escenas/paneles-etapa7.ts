/** El panel de lo que sabés: cinco ramas y lo que abre cada una. Sin Phaser. */
import { DESTREZAS, RAMAS, frenada, nivelRama, puede, type Destreza } from '../sim/destrezas.ts';
import type { Mundo } from '../sim/tipos.ts';
import { mensaje } from './paneles-comun.ts';
import type { Estado, Panel, Parrafo } from './paneles.ts';

/** Cuánto se sabe, dicho. */
export const comoSabe = (v: number): string => (v < 1 ? 'nada' : v < 15 ? 'apenas' : v < 35 ? 'algo' : v < 55 ? 'te defendés' : v < 75 ? 'mucho' : 'como pocos');
const falta = (v: number): string => (v < 8 ? 'un poco más' : v < 25 ? 'bastante más' : 'mucho más');
const pide = (m: Mundo, q: Destreza): string => `Pide ${falta(q.umbral - m.yo.sabe[q.saber])} de ${q.saber}.`;

export function saberes(m: Mundo, e: Extract<Estado, { tipo: 'saberes' }>): Panel {
  const rama = RAMAS.find((r) => r.id === e.rama);
  if (!rama) return {
    titulo: 'Lo que sabés',
    parrafos: [{ texto: 'Se aprende haciendo, y del que sabe.', tono: 'tenue' }, ...mensaje(e.mensaje)],
    lista: RAMAS.map((r) => ({ id: `r:${r.id}`, rotulo: r.nombre, detalle: comoSabe(nivelRama(m.yo.sabe, r.id)), barra: nivelRama(m.yo.sabe, r.id) / 100 })),
    pie: [], cerrar: true,
  };
  const suyas = DESTREZAS.filter((q) => q.rama === rama.id);
  const sigue = suyas.find((q) => !puede(m, q.id));
  const parrafos: Parrafo[] = [{ texto: rama.sube, tono: 'tenue' }];
  // Una sola cosa por vez: lo que se preguntó, o lo que viene.
  if (e.mensaje) parrafos.push({ texto: e.mensaje });
  else parrafos.push({ texto: sigue ? `Lo que sigue: ${sigue.nombre}. ${pide(m, sigue)}` : 'De esta rama ya no te queda nada por abrir.' });
  if (frenada(m.yo.sabe, rama.id)) parrafos.push({ texto: 'Con dos ramas fuertes, esta ya sube despacio.', tono: 'alerta' });
  return {
    titulo: `${rama.nombre}: ${comoSabe(nivelRama(m.yo.sabe, rama.id))}`,
    parrafos,
    lista: suyas.map((q) => ({ id: `d:${q.id}`, rotulo: q.nombre, detalle: puede(m, q.id) ? 'la tenés' : 'todavía no', tenue: !puede(m, q.id), barra: Math.min(1, m.yo.sabe[q.saber] / q.umbral) })),
    pie: [{ id: 'volver', rotulo: 'Volver' }], cerrar: true,
  };
}
/** Lo que se lee al tocar una destreza. */
export function explica(m: Mundo, id: string): string {
  const q = DESTREZAS.find((x) => x.id === id);
  if (!q) return '';
  return `${q.nombre}. ${q.que}${puede(m, q.id) ? '' : ` ${pide(m, q)}`}`;
}
