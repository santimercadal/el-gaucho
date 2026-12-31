/** Tu gente en la pelea: quién entra, qué hace al lado tuyo, quién cae y cómo se lo saca de ahí. */
import { cartel } from './avisos.ts';
import { rancho } from './casas.ts';
import { grupoDeCompanero, odiaDe, seVaDicho } from './charla-bandos.ts';
import { nombreDeCompanero, oa } from './charla-seguidores.ts';
import { aprendeVos } from './destrezas.ts';
import { puestosDe, type Momento } from './guerra-campo.ts';
import { cabeza, masCerca, rato, teQuieren } from './guerra-rato.ts';
import { caer, entre, pelean } from './guerra-soldados.ts';
import { dist } from './lugares.ts';
import { TUYOS } from './numeros-guerra.ts';
import { caeCompanero, companero, herido, quererCompanero } from './seguidores.ts';
import { azar } from './tiempo.ts';
import type { Companero, Mundo } from './tipos.ts';
import type { TuyoCaido } from './tipos-guerra.ts';

/** Los que están peleando al lado tuyo. */
export const conVos = (m: Mundo): Companero[] => {
  const b = m.guerra.batalla;
  return !b || b.lado === null || !m.companeros.length ? [] : m.companeros.filter((c) =>
    c.hace === 'sigue' && c.pos && !herido(m, c) && !b.noVan.includes(c.id) && dist(c.pos, m.jugador.pos) < TUYOS.radio);
};
/** Al presentarte, cada cual decide. Devuelve lo que contesta el primero que no entra. */
export function quienVa(m: Mundo, { q }: Momento, lado: 0 | 1): string {
  const b = m.guerra.batalla!;
  const con = q.lados[lado];
  b.noVan = m.companeros.filter((c) => c.hace === 'sigue' && con !== 'ingles' && odiaDe(c.id, m.minuto).includes(con)).map((c) => c.id);
  const no = b.noVan[0];
  return no && con !== 'ingles' ? `${nombreDeCompanero(no)} se queda afuera. ${seVaDicho(grupoDeCompanero(no), con)}` : '';
}
export function moverTuyos(m: Mundo, k: Momento, dt: number): void {
  const b = m.guerra.batalla!;
  for (const t of b.tuyos) if (t.cargado) t.pos = { x: m.jugador.pos.x - 6, y: m.jugador.pos.y + 1 };
  if (b.lado === null || (k.fase !== 'choque' && k.fase !== 'desbande')) return;
  const van = conVos(m);
  if (!van.length) return;
  const r = rato(m);
  const ps = puestosDe(k.q);
  const enemigo = (1 - b.lado) as 0 | 1;
  const suelto = (n: number): boolean => ps[n]!.lado === enemigo && pelean(ps[n]!);
  if ((r.ayudan -= dt) <= 0) {
    r.ayudan = entre(m, TUYOS.ayuda);
    const c = van[Math.floor(azar(m) * van.length)]!;
    const s = masCerca(c.pos!, b.gente, TUYOS.pelea, (q) => q.estado === 'fila' && suelto(q.n));
    if (s) { s.vida -= 50; cabeza(s).aturdido = 1.2; if (s.vida <= 0) caer(m, s); }
  }
  if ((r.caen -= dt) > 0 || !teQuieren(m, k, enemigo)) return;
  r.caen = TUYOS.cada;
  const c = van[Math.floor(azar(m) * van.length)]!;
  if (!masCerca(c.pos!, b.gente, TUYOS.pelea, (q) => q.estado === 'fila' && suelto(q.n)) || azar(m) >= TUYOS.cae) return;
  b.tuyos.push({ id: c.id, pos: { ...c.pos! }, cargado: false });
  caeCompanero(m, c, false);
  c.pos = null;
  cartel(m, `Cayó ${nombreDeCompanero(c.id)}. Está viv${oa(c.id)}. Sacal${oa(c.id)} de ahí.`);
}
/** A salvo: en la carreta, o lejos del campo con vos. */
export function salvarTuyo(m: Mundo, t: TuyoCaido): void {
  const b = m.guerra.batalla!;
  b.tuyos = b.tuyos.filter((q) => q !== t);
  const c = companero(m, t.id);
  if (!c) return;
  b.hizo.salvo++;
  quererCompanero(c, TUYOS.lealtad * 2);
  if (rancho(m)) { c.hace = 'rancho'; c.pos = null; } else c.pos = { ...m.jugador.pos };
  cartel(m, rancho(m) ? `${nombreDeCompanero(c.id)} va en la carreta, para el rancho.` : `${nombreDeCompanero(c.id)} se salva. Que descanse.`);
}
/** Terminó, o te fuiste: el que quedó en el suelo se arregla solo, o no. */
export function dejarTuyos(m: Mundo): void {
  const b = m.guerra.batalla;
  if (!b) return;
  for (const t of [...b.tuyos]) {
    if (t.cargado) { salvarTuyo(m, t); continue; }
    b.tuyos = b.tuyos.filter((q) => q !== t);
    const c = companero(m, t.id);
    if (!c) continue;
    c.pos = { ...t.pos };
    if (azar(m) < TUYOS.muereSolo) { caeCompanero(m, c, true); continue; }
    quererCompanero(c, TUYOS.dejado);
    c.hace = rancho(m) ? 'rancho' : 'sigue';
    c.pos = null;
    cartel(m, `${nombreDeCompanero(c.id)} se arrastró hasta un monte. Volvió, y no te habla.`);
  }
}
/** Pelearon con vos hasta el final. */
export function pagarTuyos(m: Mundo): void {
  const van = conVos(m);
  for (const c of van) quererCompanero(c, TUYOS.lealtad);
  if (van.length) aprendeVos(m, 'palabra', TUYOS.palabra);
}
