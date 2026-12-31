/** Tu parte en cada cuadro: el campo que se arma al llegar, cómo venís, quién te baja, la caballada, irse y rendirse. */
import { avisar, cartel } from './avisos.ts';
import { BANDO_PELEA, GRITOS } from './charla-guerra.ts';
import { caballoNuevo } from './caballos.ts';
import { laBatalla } from './campanas.ts';
import { correrBolas } from './guerra-bolas.ts';
import { manada, momento, puestosDe, sePelea, type Momento } from './guerra-campo.ts';
import { cerrar } from './guerra-cierre.ts';
import { bajarte } from './guerra-dano.ts';
import { anotarCampo } from './guerra-dibujo.ts';
import { armarGente, batallaNueva } from './guerra-estado.ts';
import { SUELTO, enemigo } from './guerra-mano.ts';
import { caerPreso } from './guerra-preso.ts';
import { aCaballo, cabeza, masCerca, olvidarRato, rato, teQuieren, type Rato } from './guerra-rato.ts';
import { montaSoldado, moverSoldados, pelean } from './guerra-soldados.ts';
import { dejarTuyos, moverTuyos } from './guerra-tuyos.ts';
import { dist } from './lugares.ts';
import { BAJAR, CABALLADA, CAMPO_PELEA, RENDITE } from './numeros-guerra.ts';
import { azar } from './tiempo.ts';
import type { EnCurso, Fase, Soldado } from './tipos-guerra.ts';
import type { Mundo } from './tipos.ts';
import { choque, lugarLibre } from './vivo.ts';

/** Campos con lo que frena ya anotado. */
const armados = new WeakMap<Mundo, string>();
function desarmar(m: Mundo, b: EnCurso): void {
  b.gente = [];
  b.carga = -1;
  m.caballos = m.caballos.filter((c) => c.id > SUELTO);
  if (armados.delete(m)) anotarCampo(m, null, m.jugador.pos);
  olvidarRato(m);
}
/** Terminó el día, o la partida saltó de fecha. */
function terminar(m: Mundo, b: EnCurso): void {
  // Se presentó y no estuvo al final: eso es haberse ido.
  if (!b.cerrada && b.lado !== null) cerrar(m, laBatalla(b.id)!, 'huyo', 'frente');
  desarmar(m, b);
  dejarTuyos(m);
  m.guerra.batalla = null;
}

/** Pone el campo al día con el reloj. Sin batalla ese día, o lejos, sale enseguida. */
export function alDia(m: Mundo): { b: EnCurso; k: Momento } | null {
  const k = momento(m.minuto);
  let b = m.guerra.batalla;
  if (b && b.id !== k?.q.id) { terminar(m, b); b = null; }
  if (!k) return null;
  const d = dist(m.jugador.pos, k.q.pos);
  if (b?.gente.length && d > CAMPO_PELEA.olvida) desarmar(m, b);
  if (d > CAMPO_PELEA.arma && !b?.gente.length) return null;
  if (!b) {
    b = m.guerra.batalla = batallaNueva(k.q);
    // Quien ya tuvo su cuenta de hoy no la hace dos veces.
    b.cerrada = m.guerra.hechas.some((h) => h.id === k.q.id);
  }
  if (!b.gente.length) b.gente = armarGente(k);
  if (armados.get(m) !== k.q.id) { armados.set(m, k.q.id); anotarCampo(m, k, k.q.pos); }
  return { b, k };
}
/** El reloj saltó (un rato durmiendo, un pedido largo): la gente queda como estaría a esta hora. */
export function saltar(m: Mundo): void {
  const b = m.guerra.batalla;
  const k = momento(m.minuto);
  if (!b?.gente.length || k?.q.id !== b.id) return;
  b.gente = armarGente(k);
  b.carga = -1;
}

const DICHO: Record<Exclude<Fase, 'junta'>, string> = {
  frente: 'Empezó el fuego. El que apunta se arrodilla antes.', choque: 'Se vienen encima. No te quedes parado en el medio.',
  desbande: 'Un lado se quebró. Corren, o levantan las manos.', despues: 'Terminó. Queda la gente en el suelo, y la tarde.',
};
function cambiarDeFase(m: Mundo, b: EnCurso, k: Momento, r: Rato): void {
  const antes = r.fase;
  r.fase = k.fase;
  if (antes === null) {
    const [a, c] = k.q.lados;
    if (!b.cerrada) cartel(m, `${k.q.nombre[0]!.toUpperCase()}${k.q.nombre.slice(1)}: ${BANDO_PELEA(a, k.q.mes)} contra ${BANDO_PELEA(c, k.q.mes)}.`);
    return;
  }
  if (k.fase === 'junta') return;
  cartel(m, k.fase === 'desbande' && b.lado !== null && !b.cerrada && b.lado !== k.q.gana ? 'Se quebró tu línea. Salí de ahí, y no mires.' : DICHO[k.fase]);
  if (k.fase === 'despues') cerrar(m, k.q, 'firme', k.fase);
}

/** Cuántos tenés encima, frenado y montado: así se cae de un caballo. */
function teBajan(m: Mundo, b: EnCurso, k: Momento, r: Rato, dt: number): void {
  if (!aCaballo(m) || r.vel > BAJAR.lento || !sePelea(k.fase) || k.fase === 'frente') { r.entre = Math.max(0, r.entre - dt * 2); return; }
  const ps = puestosDe(k.q);
  const n = b.gente.filter((s) => s.estado === 'fila' && pelean(ps[s.n]!) && teQuieren(m, k, ps[s.n]!.lado) && enemigo({ ...b, lado: b.lado ?? ((1 - ps[s.n]!.lado) as 0 | 1) }, k, s) && dist(s.pos, m.jugador.pos) < BAJAR.radio);
  if (n.length < BAJAR.cuantos) { r.entre = Math.max(0, r.entre - dt); return; }
  const antes = r.entre;
  r.entre += dt;
  if (antes < BAJAR.aviso && r.entre >= BAJAR.aviso) avisar(m, { tipo: 'grito', donde: { ...n[0]!.pos }, texto: m.yo.genero === 'ella' ? GRITOS.baja : GRITOS.bajen });
  if (r.entre >= BAJAR.segundos) bajarte(m);
}

/** Los caballos de tu lado: se asustan con el cañón, y vienen a llevárselos. */
function cuidarManada(m: Mundo, b: EnCurso, k: Momento, r: Rato, dt: number): void {
  if (b.papel !== 'caballada' || b.lado === null || b.cerrada || !sePelea(k.fase)) return;
  const en = manada(k.q, b.lado);
  if (r.manadaPerdida) {
    if (r.aviso !== 'perdida') { r.aviso = 'perdida'; avisar(m, { tipo: 'relincho', donde: en }); cartel(m, 'La caballada se fue al galope. Ahora van todos a pie.'); }
    return;
  }
  if (k.fase !== 'desbande') r.susto = Math.min(100, r.susto + CABALLADA.sube * dt);
  if (r.susto > CABALLADA.avisa && !r.avisoManada) { r.avisoManada = true; avisar(m, { tipo: 'relincho', donde: en }); cartel(m, 'Los caballos se espantan. Arrimate y hablales.'); }
  if (r.susto >= 100) { r.manadaPerdida = true; return; }
  const ps = puestosDe(k.q);
  const { q } = k;
  const va = (m.minuto - Math.floor(m.minuto / 1440) * 1440) / 60;
  const parte = (va - q.empieza) / (q.termina - q.empieza);
  if (r.vinieron < CABALLADA.vienen.length && parte >= CABALLADA.vienen[r.vinieron]!) {
    r.vinieron++;
    const van = b.gente.filter((s) => ps[s.n]!.lado !== b.lado && s.estado === 'fila' && pelean(ps[s.n]!) && montaSoldado(ps[s.n]!, s) && cabeza(s).contra !== 'vos').slice(0, 2);
    for (const s of van) Object.assign(cabeza(s), { modo: 'manada', contra: null, aviso: 0 });
    if (van.length) { avisar(m, { tipo: 'grito', donde: { ...en }, texto: GRITOS.manada }); cartel(m, 'Vienen por los caballos. Cruzateles.'); }
  }
  if ((r.proxPide -= dt) > 0) return;
  r.proxPide = CABALLADA.pide[0] + azar(m) * (CABALLADA.pide[1] - CABALLADA.pide[0]);
  const s = b.gente.find((c) => ps[c.n]!.lado === b.lado && c.estado === 'fila' && c.aPie && ps[c.n]!.caballo >= 0 && cabeza(c).modo !== 'pide')
    // Si no le bajaron el caballo a nadie, alguno lo perdió solo.
    ?? b.gente.find((c) => ps[c.n]!.lado === b.lado && c.estado === 'fila' && ps[c.n]!.clase === 'jinete' && !ps[c.n]!.reserva && cabeza(c).contra !== 'vos' && cabeza(c).modo !== 'pide');
  if (!s || b.gente.some((c) => cabeza(c).modo === 'pide')) return;
  s.aPie = true;
  Object.assign(cabeza(s), { modo: 'pide', contra: null, aviso: 0 });
}

/** Perdieron, y te alcanzaron a pie o flojo: te gritan, y tenés unos segundos. */
function teRinden(m: Mundo, b: EnCurso, k: Momento, r: Rato, dt: number): void {
  const j = m.jugador;
  const lado = b.lado;
  if (lado === null || b.cerrada || k.fase !== 'desbande' || lado === k.q.gana) { r.rendite = 0; return; }
  const cerca = masCerca(j.pos, b.gente, r.rendite > 0 ? RENDITE.suelta : RENDITE.radio, (s: Soldado) => s.estado === 'fila' && enemigo(b, k, s));
  if (!cerca || (r.rendite === 0 && r.vel >= RENDITE.lento && j.cuerpo.salud >= RENDITE.flojo)) { r.rendite = 0; return; }
  if (r.rendite === 0) { avisar(m, { tipo: 'grito', donde: { ...cerca.pos }, texto: GRITOS.rendite[k.q.lados[1 - lado]!] }); cartel(m, 'Te tienen. Corré, o levantá las manos.'); }
  r.rendite += dt;
  if (r.rendite >= RENDITE.segundos) caerPreso(m, k, lado);
}

/** Los que quedaron sin jinete, después. */
function dejarSueltos(m: Mundo, b: EnCurso, k: Momento): void {
  if (k.fase !== 'despues') return;
  for (let i = 0; i < b.sueltos; i++) {
    const id = SUELTO - i;
    if (m.caballos.some((c) => c.id === id)) continue;
    const pos = lugarLibre({ x: k.q.pos.x + (i - 1) * 150 + 20, y: k.q.pos.y + (i % 2 ? 150 : -160) }, choque(m));
    m.caballos.push(caballoNuevo({ id, pos, semilla: ((k.q.mes * 7 + i * 13) % 97) / 97, dueno: 'ajeno', manso: 100, recado: true }));
  }
}

export function moverVos(m: Mundo, dt: number): void {
  correrBolas(m, dt);
  const v = alDia(m);
  const r = v || m.guerra.batalla ? rato(m) : null;
  if (!v || !r) return;
  const { b, k } = v;
  const j = m.jugador;
  const dx = j.pos.x - r.antes.x;
  const dy = j.pos.y - r.antes.y;
  const ahora = Math.hypot(dx, dy) / dt;
  if (ahora < 420) r.vel += (ahora - r.vel) * Math.min(1, dt * 9);
  if (ahora > 8 && ahora < 420) r.dir = { x: dx / (ahora * dt), y: dy / (ahora * dt) };
  r.antes = { ...j.pos };
  r.cd = Math.max(0, r.cd - dt);
  r.respiro = Math.max(0, r.respiro - dt);
  r.resiste = Math.max(0, r.resiste - dt);
  if (r.fase !== k.fase) cambiarDeFase(m, b, k, r);
  const lejos = dist(j.pos, k.q.pos);
  if (j.durmiendo && sePelea(k.fase) && lejos < CAMPO_PELEA.seFue) { j.durmiendo = false; cartel(m, '¡Arriba! Empezaron los tiros.'); }

  // El que va a la rastra viene atrás.
  const s = b.gente[b.carga];
  if (s) s.pos = { x: j.pos.x - r.dir.x * 14, y: j.pos.y - r.dir.y * 10 - 1 };
  moverSoldados(m, k, dt);
  if (m.muerte) return;
  moverTuyos(m, k, dt);
  teBajan(m, b, k, r, dt);
  if (m.muerte) return;
  cuidarManada(m, b, k, r, dt);
  dejarSueltos(m, b, k);
  if (b.lado !== null && !b.cerrada && k.fase !== 'junta') {
    if (lejos > CAMPO_PELEA.aviso && r.aviso !== 'lejos' && k.fase !== 'desbande') { r.aviso = 'lejos'; cartel(m, 'Unos pasos más y es irse.'); }
    if (lejos < CAMPO_PELEA.aviso - 60 && r.aviso === 'lejos') r.aviso = '';
    if (lejos > CAMPO_PELEA.seFue) {
      // Con la línea quebrada ya no se huye: se sale.
      cerrar(m, k.q, k.fase === 'desbande' || k.fase === 'despues' ? 'firme' : 'huyo', k.fase);
      return;
    }
  }
  teRinden(m, b, k, r, dt);
}
