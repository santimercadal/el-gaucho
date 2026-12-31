/** Para las pruebas de la pelea: entrar a un campo y jugarlo de distintas maneras. */
import assert from 'node:assert/strict';
import { sumarCaballo } from '../src/sim/caballos.ts';
import { laBatalla, minutoDelMes, type Batalla0, type IdBatalla } from '../src/sim/campanas.ts';
import { momento, puestosDe, type Voz } from '../src/sim/guerra-campo.ts';
import { cabeza, rato } from '../src/sim/guerra-rato.ts';
import { accionPosible, avanzar, pedir } from '../src/sim/mundo.ts';
import type { Punto } from '../src/sim/mapa.ts';
import type { EnCurso, Papel, Soldado } from '../src/sim/tipos-guerra.ts';
import type { Aviso, Mundo, Orden } from '../src/sim/tipos.ts';
import { QUIETO, despejar, nuevo } from './util.ts';

export const lejosDe = (a: Punto, b: Punto): number => Math.hypot(a.x - b.x, a.y - b.y);
export const textos = (a: readonly Aviso[]): string[] => a.flatMap((q) => (q.tipo === 'cartel' ? [q.texto] : []));
export type Campo = { m: Mundo; q: Batalla0; b: EnCurso };

/** En el campo, a esa hora, sin haberse presentado. */
export function llegar(id: IdBatalla, hora?: number, semilla = 7, d: Punto = { x: -300, y: 10 }): Campo {
  const q = laBatalla(id)!;
  const m = nuevo(semilla);
  despejar(m);
  m.semilla = semilla * 7919;
  m.minuto = minutoDelMes(q.mes) + (hora ?? q.empieza - 0.4) * 60;
  m.jugador.pos = { x: q.pos.x + d.x, y: q.pos.y + d.y };
  avanzar(m, QUIETO, 0.05);
  assert.ok(m.guerra.batalla?.gente.length, `${id}: hay gente en el campo`);
  return { m, q, b: m.guerra.batalla };
}
export function ponerEn(m: Mundo, p: Punto): void {
  m.jugador.pos = { x: p.x, y: p.y };
  const c = m.caballos.find((k) => k.estado === 'montado');
  if (c) c.pos = { x: p.x, y: p.y };
}
export function montar(m: Mundo): void {
  const c = sumarCaballo(m, { pos: m.jugador.pos, semilla: 0.3, recado: true })!;
  c.estado = 'montado';
  c.pos = { ...m.jugador.pos };
}
export const elDe = ({ q, b }: Campo, lado: 0 | 1, voz: Voz): Soldado => b.gente[puestosDe(q).findIndex((p) => p.lado === lado && p.voz === voz)]!;
/** Al lado del oficial, y a formar. */
export function presentar(c: Campo, lado: 0 | 1, papel: Papel): boolean {
  const s = elDe(c, lado, 'oficial');
  ponerEn(c.m, { x: s.pos.x + 12, y: s.pos.y + 6 });
  return pedir(c.m, { tipo: 'campana', de: 'guerra', que: 'presentarse', dato: `${s.n}:${papel}` });
}
export function entrarCon(id: IdBatalla, lado: 0 | 1, papel: Papel, semilla = 7): Campo {
  const c = llegar(id, undefined, semilla, { x: lado ? 300 : -300, y: 10 });
  if (papel === 'lanza') montar(c.m);
  assert.ok(presentar(c, lado, papel), `${id}: entra ${papel}`);
  avanzar(c.m, QUIETO, 0);
  return c;
}
/** Salta a esa hora del mismo día sin pasar por el medio. */
export function aLas(m: Mundo, hora: number): void { m.minuto = Math.floor(m.minuto / 1440) * 1440 + hora * 60; }

/** Juega bien, como quien mira la pantalla: se corre de las balas, ataja y no se queda en el medio. */
export function piloto({ m, q, b }: Campo, modo: 'pie' | 'lanza', azar: () => number): Orden {
  const k = momento(m.minuto);
  let dir = { x: 0, y: 0 };
  const orden = (accion = false, agachado = false): Orden => ({ dir, accion, agachado });
  if (!k || !b.gente.length) return orden();
  const j = m.jugador.pos;
  const r = rato(m);
  const ps = puestosDe(q);
  const s = b.lado === 0 ? -1 : 1;
  const casa = { x: q.pos.x + s * 300, y: q.pos.y + 60 };
  const hacia = (p: Punto, v = 1): void => { const e = lejosDe(p, j) || 1; dir = { x: (v * (p.x - j.x)) / e, y: (v * (p.y - j.y)) / e }; };
  if (m.jugador.males.sangrado !== undefined) pedir(m, { tipo: 'vendarse' });
  const bala = r.balas.find((t) => lejosDe(t.a, j) < 70);
  if (bala) { hacia(bala.a, -1); return orden(); }
  if (k.fase === 'junta' || k.fase === 'frente') {
    if (lejosDe(j, casa) > 90) hacia(casa); else if (k.fase === 'frente') dir = { x: 0, y: Math.sin(m.minuto / 4) > 0 ? 1 : -1 };
    return orden();
  }
  if (k.fase === 'despues') return orden();
  if (k.fase === 'desbande' && b.lado !== q.gana) { dir = { x: s, y: 0 }; return orden(false, modo === 'lanza'); }
  const a = accionPosible(m);
  const pulso = Math.floor(m.minuto * 5) % 2 === 0;
  const suelto = (g: Soldado): boolean => g.estado === 'fila' && ps[g.n]!.lado !== b.lado;
  const carga = b.gente.find((g) => cabeza(g).modo === 'carga' && cabeza(g).contra === 'vos' && lejosDe(g.pos, j) < (modo === 'pie' ? 130 : 200));
  if (modo === 'lanza') {
    let v = metas.get(m);
    if (!v || lejosDe(v, j) < 40 || v.hasta < m.minuto) {
      const van = b.gente.filter(suelto);
      const o = van[Math.floor(azar() * van.length)]?.pos ?? q.pos;
      const e = lejosDe(o, j) || 1;
      const dentro = (x: number, c: number, medio: number): number => Math.max(c - medio, Math.min(c + medio, x));
      metas.set(m, (v = { x: dentro(o.x + ((o.x - j.x) / e) * 120, q.pos.x, 280), y: dentro(o.y + ((o.y - j.y) / e) * 120, q.pos.y, 200), hasta: m.minuto + 6 }));
    }
    hacia(carga ? carga.pos : v);
    return orden(a?.tipo === 'gesta', true);
  }
  if (a?.tipo === 'gesta' && a.rotulo.startsWith('Atajar')) return orden(pulso);
  if (carga) {
    // De costado: el que viene lanzado dobla poco.
    const { rumbo } = cabeza(carga);
    const lado = (j.x - carga.pos.x) * -Math.sin(rumbo) + (j.y - carga.pos.y) * Math.cos(rumbo) < 0 ? -1 : 1;
    dir = { x: -Math.sin(rumbo) * lado, y: Math.cos(rumbo) * lado };
    return orden();
  }
  if (a?.tipo === 'gesta') return orden(pulso);
  const cerca = b.gente.filter(suelto).sort((x, y) => lejosDe(x.pos, j) - lejosDe(y.pos, j))[0];
  if (cerca && lejosDe(cerca.pos, j) < 150 && m.jugador.cuerpo.salud > 45) hacia(cerca.pos); else if (lejosDe(j, casa) > 40) hacia(casa);
  return orden();
}
const metas = new WeakMap<Mundo, Punto & { hasta: number }>();

/** Hasta que termine, se muera o caiga preso. */
export function jugar(c: Campo, modo: 'pie' | 'lanza' | 'quieto', azar: () => number = () => 0.5, cada?: () => void): Aviso[] {
  const { m, q } = c;
  const fin = Math.floor(m.minuto / 1440) * 1440 + q.termina * 60 + 5;
  const avisos: Aviso[] = [];
  while (m.minuto < fin && !m.muerte && !m.guerra.preso) { cada?.(); avisos.push(...avanzar(m, modo === 'quieto' ? QUIETO : piloto(c, modo, azar), 0.05)); }
  return avisos;
}
