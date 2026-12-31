/** Los que pelean: formar, tirar, cargar, trenzarse, caer, correr. Se mueven derecho y sin buscar caminos: el campo está limpio. */
import { montado } from './caballos.ts';
import { avisar } from './avisos.ts';
import type { Punto } from './mapa.ts';
import { GRITOS } from './charla-guerra.ts';
import { canonesDe, manada, puestosDe, type Momento, type Puesto } from './guerra-campo.ts';
import { parteCaida } from './guerra-estado.ts';
import { andarA, cabeza, enPie, masCerca, mirarHacia, parar, rato, teQuieren, type Rato } from './guerra-rato.ts';
import { golpeBajo, teDan } from './guerra-dano.ts';
import { dist } from './lugares.ts';
import { ANIMO, CABALLADA, CANON, CAMPO_PELEA, CUERPO_A_CUERPO, FUSIL, LANZA_ENEMIGA, TROPA } from './numeros-guerra.ts';
import { azar } from './tiempo.ts';
import type { EnCurso, Soldado } from './tipos-guerra.ts';
import type { Mundo } from './tipos.ts';

export const entre = (m: Mundo, [a, b]: readonly [number, number]): number => a + azar(m) * (b - a);
const elegir = <T>(m: Mundo, l: readonly T[]): T => l[Math.floor(azar(m) * l.length)]!;
const adentro = (lado: 0 | 1): number => (lado === 0 ? -1 : 1);
export const pelean = (p: Puesto): boolean => p.clase === 'infante' || p.clase === 'jinete' || p.clase === 'lanza';
/** Con los heridos o los caballos se es menos blanco. */
const atras = (m: Mundo): boolean => m.guerra.batalla?.papel === 'heridos' || m.guerra.batalla?.papel === 'caballada';
const puesto = (p: Puesto, { q }: Momento): Punto => ({ x: q.pos.x + p.en.x, y: q.pos.y + p.en.y });
export const montaSoldado = (p: Puesto, s: Soldado): boolean => p.caballo >= 0 && !s.aPie && s.estado !== 'rendido';

/** Cae: herido si puede, y queda ahí. */
export function caer(m: Mundo, s: Soldado, muere = azar(m) < TROPA.muere): void {
  Object.assign(s, { estado: muere ? 'muerto' : 'caido', vida: 0, aPie: true, atendido: false });
  Object.assign(cabeza(s), { modo: 'puesto', aviso: 0, contra: null, meta: null, anda: 0 });
}

/** 0 a 100. Lo lleva el reloj hacia lo que pasó de verdad; quien juega lo mueve un poco, un rato. */
export function animoDe(m: Mundo, { q, fase, t }: Momento, lado: 0 | 1): number {
  const gana = q.gana === lado;
  const quebrado = fase === 'desbande' || fase === 'despues';
  if (quebrado && !gana) return 0;
  const fondo = fase === 'junta' ? 80 : fase === 'frente' ? 80 - (gana ? 15 : 22) * t : quebrado ? 85 : gana ? 65 - 20 * Math.sin(Math.PI * t) : 58 - 40 * t;
  return Math.round(Math.max(gana ? ANIMO.gana : 8, Math.min(100, fondo + rato(m).empuje[lado])));
}

// ---------- El fuego ----------
/** Con qué chance te entra un tiro desde ahí. */
export function chanceDeTiro(m: Mundo, desde: Punto): number {
  const r = rato(m);
  const d = dist(desde, m.jugador.pos);
  if (d >= FUSIL.lejos) return 0;
  const andar = r.vel < 12 ? FUSIL.quieto : r.vel > 140 ? FUSIL.galope : 1 - (r.vel / 140) * 0.4;
  return FUSIL.acierta * (1 - d / FUSIL.lejos) * andar * (m.jugador.agachado ? FUSIL.agachado : 1);
}
function tirar(m: Mundo, k: Momento, s: Soldado, p: Puesto, suena: boolean): void {
  const c = cabeza(s);
  const aVos = c.contra === 'vos' && teQuieren(m, k, p.lado);
  const acerto = aVos && azar(m) < chanceDeTiro(m, s.pos);
  const j = m.jugador.pos;
  const hasta = aVos ? { x: j.x + (acerto ? 0 : 16), y: j.y + (acerto ? 0 : 8) } : { x: s.pos.x - adentro(p.lado) * (200 + azar(m) * 90), y: s.pos.y + (azar(m) - 0.5) * 60 };
  if (suena || aVos) avisar(m, { tipo: 'disparo', desde: { ...s.pos }, hasta, acerto });
  if (acerto) teDan(m, entre(m, FUSIL.saca), 'bala', '¡Te dieron!');
  Object.assign(c, { modo: k.fase === 'frente' ? 'puesto' : 'avanza', aviso: 0, contra: null, espera: entre(m, FUSIL.suelto) });
}
/** Uno que apunta se arrodilla: se lo ve antes de que tire. */
function apuntar(m: Mundo, k: Momento, s: Soldado, p: Puesto): void {
  const b = m.guerra.batalla!;
  const teApuntan = b.gente.filter((q) => cabeza(q).modo === 'apunta' && cabeza(q).contra === 'vos').length;
  const poco = atras(m) ? 0.25 : 0.7;
  const aVos = teQuieren(m, k, p.lado) && teApuntan < FUSIL.aVos && dist(s.pos, m.jugador.pos) < FUSIL.lejos * 0.85 && azar(m) < poco;
  Object.assign(cabeza(s), { modo: 'apunta', aviso: FUSIL.apunta, contra: aVos ? 'vos' : null });
}
/** Las descargas cerradas: la voz, un momento, y los tiros. */
function descargas(m: Mundo, k: Momento, ps: readonly Puesto[], r: Rato, dt: number): void {
  const { gente } = m.guerra.batalla!;
  for (const lado of [0, 1] as const) {
    if ((r.descarga[lado] -= dt) > 0) continue;
    r.descarga[lado] = entre(m, FUSIL.cada);
    const linea = gente.filter((s) => s.estado === 'fila' && ps[s.n]!.lado === lado && ps[s.n]!.clase === 'infante' && !cabeza(s).aturdido);
    if (!linea.length) continue;
    for (const s of linea) if (azar(m) < 0.75) apuntar(m, k, s, ps[s.n]!);
    const jefe = gente.find((s) => ps[s.n]!.lado === lado && ps[s.n]!.clase === 'oficial' && enPie(s)) ?? linea[0]!;
    if (dist(jefe.pos, m.jugador.pos) < 420) avisar(m, { tipo: 'grito', donde: { ...jefe.pos }, texto: GRITOS.apunten[k.q.lados[lado]] });
  }
}
/** El cañón se oye, y se ve dónde va a caer, antes de que caiga. */
function canones(m: Mundo, k: Momento, r: Rato, dt: number): void {
  const j = m.jugador.pos;
  canonesDe(k.q).forEach((c, i) => {
    r.fogonazo[i] = Math.max(0, (r.fogonazo[i] ?? 0) - dt);
    if (k.fase !== 'frente' && !(k.fase === 'choque' && k.t < 0.6)) return;
    if ((r.canones[i] = (r.canones[i] ?? 4) - dt) > 0) return;
    r.canones[i] = entre(m, CANON.cada);
    const aVos = teQuieren(m, k, c.lado) && Math.abs(j.x - c.pos.x) > 90 && dist(j, c.pos) < 700 && azar(m) < CANON.aVos * (k.fase === 'choque' ? CANON.choque : 1) * (atras(m) ? CANON.atras : 1);
    const a = aVos ? { x: j.x + r.dir.x * r.vel * 0.5, y: j.y + r.dir.y * r.vel * 0.5 }
      : { x: c.pos.x - adentro(c.lado) * (300 + azar(m) * 150), y: k.q.pos.y + (azar(m) - 0.5) * 240 };
    r.balas.push({ de: { ...c.pos }, a, t: CANON.aviso });
    r.fogonazo[i] = 0.35;
    if (dist(a, j) < 260) avisar(m, { tipo: 'grito', donde: { ...a }, texto: GRITOS.bala });
  });
  for (const b of [...r.balas]) {
    if ((b.t -= dt) > 0) continue;
    r.balas.splice(r.balas.indexOf(b), 1);
    avisar(m, { tipo: 'disparo', desde: b.de, hasta: b.a, acerto: false, canon: true });
    r.humo.push({ pos: b.a, t: 0 });
    if (r.humo.length > 8) r.humo.shift();
    r.susto = Math.min(100, r.susto + CABALLADA.canon);
    const d = dist(b.a, j);
    if (d < CANON.radio && !m.muerte) teDan(m, CANON.saca * (1 - (d / CANON.radio) * 0.5) * (m.jugador.agachado ? 0.55 : 1), 'metralla', 'La bala picó al lado tuyo.');
  }
  for (const h of r.humo) h.t += dt;
  if (r.humo[0] && r.humo[0].t > 4) r.humo.shift();
}

// ---------- Los que caen, y los que llegan ----------
/** Cuántos tienen que haber caído a esta hora lo dice el reloj. Lo de quien juega va aparte. */
function caidas(m: Mundo, k: Momento, ps: readonly Puesto[], b: EnCurso, r: Rato, dt: number): void {
  if ((r.caida -= dt) > 0) return;
  r.caida = 0.5;
  for (const lado of [0, 1] as const) {
    const suyos = b.gente.filter((s) => ps[s.n]!.lado === lado && pelean(ps[s.n]!));
    const forman = suyos.filter((s) => !ps[s.n]!.reserva).length;
    const cayeron = suyos.filter((s) => s.estado === 'caido' || s.estado === 'muerto').length;
    const quedan = suyos.filter((s) => s.estado === 'fila');
    const minimo = TROPA.minimo[lado === k.q.gana ? 1 : 0];
    if (cayeron < Math.round(forman * parteCaida(k.q, lado, k.fase, k.t)) && quedan.length > minimo) {
      // Uno que esté en lo peor, y si se puede, no el que tenés al lado.
      const cerca = quedan.filter((s) => dist(s.pos, m.jugador.pos) > 70 && (k.fase === 'frente' || Math.abs(s.pos.x - k.q.pos.x) < 200));
      const s = elegir(m, cerca.length ? cerca : quedan);
      if (s && s.n !== b.carga) caer(m, s);
    }
    if (k.fase !== 'choque' || quedan.length >= minimo) continue;
    // Entran los de atrás. Al que gana nunca se le vacía el campo: los que cayeron lejos dejan su lugar a otros.
    const lejos = (s: Soldado): boolean => dist(s.pos, m.jugador.pos) > 330 && s.n !== b.carga;
    const s = suyos.find((q) => q.estado === 'fuera' && ps[q.n]!.reserva) ?? (lado === k.q.gana ? suyos.find((q) => (q.estado === 'muerto' || q.estado === 'caido') && lejos(q)) : undefined);
    if (!s) continue;
    Object.assign(s, { estado: 'fila', vida: 100, aPie: false, atendido: false, pos: { x: k.q.pos.x + adentro(lado) * CAMPO_PELEA.rx, y: k.q.pos.y + ps[s.n]!.en.y } });
    Object.assign(cabeza(s), { modo: ps[s.n]!.caballo >= 0 ? 'vuelve' : 'avanza', espera: 0, aviso: 0, contra: null, meta: null });
  }
}

// ---------- El entrevero ----------
const suelto = (b: EnCurso, ps: readonly Puesto[], lado: 0 | 1) => (s: Soldado): boolean => ps[s.n]!.lado === lado && s.estado === 'fila' && pelean(ps[s.n]!) && s.n !== b.carga;

/** De a pie: se arrima al más cercano y pega con aviso. */
function trenzarse(m: Mundo, k: Momento, ps: readonly Puesto[], b: EnCurso, s: Soldado, dt: number): void {
  const p = ps[s.n]!;
  const c = cabeza(s);
  const j = m.jugador.pos;
  const vosCerca = teQuieren(m, k, p.lado) && dist(s.pos, j) < (b.papel === 'heridos' ? 34 : 110);
  if (c.modo === 'apunta') {
    mirarHacia(s, c.contra === 'vos' ? j : { x: s.pos.x - adentro(p.lado) * 100, y: s.pos.y });
    if ((c.aviso -= dt) <= 0) tirar(m, k, s, p, azar(m) < 0.4);
    return;
  }
  c.espera -= dt;
  if (vosCerca) {
    const conVos = b.gente.filter((q) => q !== s && cabeza(q).contra === 'vos' && cabeza(q).modo === 'trenza').length;
    if (c.contra === 'vos' || conVos < CUERPO_A_CUERPO.juntos) {
      c.contra = 'vos';
      c.modo = 'trenza';
      if (c.aviso > 0) {
        mirarHacia(s, j);
        if ((c.aviso -= dt) <= 0) { c.aviso = 0; golpeBajo(m, s, entre(m, CUERPO_A_CUERPO.saca)); c.espera = entre(m, CUERPO_A_CUERPO.cada); }
        return;
      }
      const d = dist(s.pos, j);
      if (d > CUERPO_A_CUERPO.alcance - 6) andarA(s, j, TROPA.corre, dt);
      else { mirarHacia(s, j); if (c.espera <= 0) c.aviso = CUERPO_A_CUERPO.aviso; }
      return;
    }
  } else if (c.contra === 'vos') Object.assign(c, { contra: null, modo: 'avanza', aviso: 0 });
  if (p.clase === 'infante' && c.espera <= 0 && azar(m) < 0.02) { apuntar(m, k, s, p); return; }
  const otro = c.contra && c.contra !== 'vos' && enPie(c.contra) && dist(c.contra.pos, s.pos) < 130 ? c.contra : masCerca(s.pos, b.gente, TROPA.busca, suelto(b, ps, (1 - p.lado) as 0 | 1));
  if (otro) {
    c.contra = otro;
    c.modo = 'trenza';
    if (dist(otro.pos, s.pos) > TROPA.junto) andarA(s, otro.pos, TROPA.marcha * 1.3, dt);
    else {
      mirarHacia(s, otro.pos);
      // Amagues: un paso adelante y uno atrás.
      if (c.espera <= 0) { s.pos.x += Math.sign(otro.pos.x - s.pos.x || 1) * (azar(m) < 0.5 ? 4 : -5); c.espera = 0.5 + azar(m); }
    }
    return;
  }
  Object.assign(c, { contra: null, modo: 'avanza' });
  // El frente se corre hacia donde afloja el que pierde.
  const empuja = (k.q.gana === 0 ? 1 : -1) * k.t * 90;
  andarA(s, { x: k.q.pos.x + empuja + adentro(p.lado) * (10 + (s.n % 4) * 12), y: k.q.pos.y + p.en.y * 0.8 }, TROPA.marcha, dt);
}

/** A caballo: se carga derecho, se pasa de largo, se da la vuelta y se vuelve. */
function cargar(m: Mundo, k: Momento, ps: readonly Puesto[], b: EnCurso, s: Soldado, r: Rato, dt: number): void {
  const p = ps[s.n]!;
  const c = cabeza(s);
  const j = m.jugador.pos;
  const casa = { x: k.q.pos.x + adentro(p.lado) * (230 + (s.n % 3) * 26), y: k.q.pos.y + p.en.y };
  if (c.modo === 'manada') { irPorLaManada(k, s, p, r, dt); return; }
  if (c.modo !== 'carga') {
    if (andarA(s, casa, TROPA.paso * 1.4, dt) > 6) { c.modo = 'vuelve'; return; }
    mirarHacia(s, { x: k.q.pos.x, y: s.pos.y });
    if ((c.espera -= dt) > 0) return;
    // Contra vos, de a uno y desde lejos: se lo ve venir de frente.
    const d = dist(s.pos, j);
    const aVos = teQuieren(m, k, p.lado) && r.proxCarga <= 0 && d > 130 && d < LANZA_ENEMIGA.lejos && azar(m) < (atras(m) ? 0.2 : 0.75);
    const blanco = aVos ? null : elegir(m, b.gente.filter(suelto(b, ps, (1 - p.lado) as 0 | 1)));
    const a = aVos ? j : blanco?.pos ?? { x: k.q.pos.x - adentro(p.lado) * 120, y: casa.y };
    Object.assign(c, { modo: 'carga', contra: aVos ? 'vos' : blanco ?? null, rumbo: Math.atan2(a.y - s.pos.y, a.x - s.pos.x), aviso: 0, espera: 4 });
    if (aVos) { r.proxCarga = entre(m, LANZA_ENEMIGA.cada); avisar(m, { tipo: 'grito', donde: { ...s.pos }, texto: elegir(m, GRITOS.carga[k.q.lados[p.lado]]) }); }
    return;
  }
  const a = c.contra === 'vos' ? j : c.contra?.pos;
  c.espera -= dt;
  if (a) {
    // Lanzado dobla poco: correrse a un costado a tiempo alcanza.
    let giro = Math.atan2(a.y - s.pos.y, a.x - s.pos.x) - c.rumbo;
    giro = Math.atan2(Math.sin(giro), Math.cos(giro));
    if (Math.abs(giro) > 1.5) c.contra = null;
    else c.rumbo += Math.max(-TROPA.dobla * dt, Math.min(TROPA.dobla * dt, giro));
    if (c.contra === 'vos' && dist(s.pos, j) < LANZA_ENEMIGA.alcance) {
      c.contra = null;
      if (teQuieren(m, k, p.lado) && Math.abs(-Math.sin(c.rumbo) * (j.x - s.pos.x) + Math.cos(c.rumbo) * (j.y - s.pos.y)) < LANZA_ENEMIGA.desvia)
        teDan(m, entre(m, LANZA_ENEMIGA.saca) * (r.vel < 20 ? LANZA_ENEMIGA.frena : 1), 'lanza', 'Te entró una lanza.');
    }
  }
  const lejos = { x: s.pos.x + Math.cos(c.rumbo) * 100, y: s.pos.y + Math.sin(c.rumbo) * 100 };
  andarA(s, lejos, TROPA.carga, dt);
  if (c.espera <= 0 || Math.abs(s.pos.x - k.q.pos.x) > 330 || Math.abs(s.pos.y - k.q.pos.y) > 250) Object.assign(c, { modo: 'vuelve', contra: null, espera: entre(m, [1.5, 4]) });
}

/** Los que vienen a llevarse la caballada de tu lado. */
function irPorLaManada(k: Momento, s: Soldado, p: Puesto, r: Rato, dt: number): void {
  const a = manada(k.q, (1 - p.lado) as 0 | 1);
  if (andarA(s, { x: a.x, y: a.y + 22 }, TROPA.paso * 1.7, dt) > 6) return;
  mirarHacia(s, a);
  if ((r.roban += dt) < CABALLADA.roba) return;
  r.roban = 0;
  r.manadaPerdida = true;
  r.susto = 100;
  cabeza(s).modo = 'vuelve';
}

/** Un cuadro de toda la gente. */
export function moverSoldados(m: Mundo, k: Momento, dt: number): void {
  const b = m.guerra.batalla!;
  const r = rato(m);
  const ps = puestosDe(k.q);
  const { fase, q } = k;
  const pelea = fase === 'choque' || fase === 'desbande';
  r.proxCarga -= dt;
  if (fase === 'frente') descargas(m, k, ps, r, dt);
  canones(m, k, r, dt);
  if (fase === 'frente' || fase === 'choque') caidas(m, k, ps, b, r, dt);
  if (fase === 'junta' || fase === 'frente') r.humo.length = Math.min(r.humo.length, 8);
  const pierde = (1 - q.gana) as 0 | 1;
  for (const s of b.gente) {
    if (!enPie(s) || s.n === b.carga) continue;
    const p = ps[s.n]!;
    const c = cabeza(s);
    if (c.abierto > 0) c.abierto -= dt;
    if (c.aturdido > 0) { c.aturdido -= dt; c.aviso = 0; parar(s); continue; }
    if (c.modo === 'pide' && s.estado === 'fila') {
      const a = manada(q, p.lado);
      if (andarA(s, { x: a.x - adentro(p.lado) * 40, y: a.y + 24 }, TROPA.corre, dt) <= 4) mirarHacia(s, m.jugador.pos);
      continue;
    }
    if (s.estado === 'corre') { huir(m, k, s, p, dt); continue; }
    if (!pelean(p) || p.reserva && fase !== 'choque' && fase !== 'desbande') { quieto(m, k, s, p, dt); continue; }
    if (!pelea) {
      if (c.modo === 'apunta') {
        mirarHacia(s, c.contra === 'vos' ? m.jugador.pos : { x: q.pos.x, y: s.pos.y });
        if ((c.aviso -= dt) <= 0) tirar(m, k, s, p, s.n % 3 === 0);
      } else if (fase === 'despues') quieto(m, k, s, p, dt);
      else enSuLugar(m, k, s, p, dt);
      continue;
    }
    if (fase === 'desbande' && p.lado === pierde) { quebrarse(m, s); continue; }
    if (fase === 'desbande') { perseguir(m, k, ps, b, s, p, dt); continue; }
    if (montaSoldado(p, s)) cargar(m, k, ps, b, s, r, dt);
    else trenzarse(m, k, ps, b, s, dt);
  }
  if (pelea) separar(b, montado(m) ? null : m.jugador.pos);
}

function enSuLugar(m: Mundo, k: Momento, s: Soldado, p: Puesto, dt: number): void {
  if (andarA(s, puesto(p, k), p.caballo >= 0 ? TROPA.paso : TROPA.marcha, dt) > 2) return;
  const c = cabeza(s);
  // En la fila se mira al frente; con vos al lado, a vos.
  if ((c.espera -= dt) <= 0) { c.espera = 1.5 + azar(m) * 3; mirarHacia(s, dist(s.pos, m.jugador.pos) < 46 ? m.jugador.pos : { x: k.q.pos.x, y: s.pos.y }); }
}
function quieto(m: Mundo, k: Momento, s: Soldado, p: Puesto, dt: number): void {
  if (p.reserva) { s.estado = 'fuera'; return; }
  // Después, los que quedan vuelven a juntarse de su lado.
  const a = k.fase === 'despues' && pelean(p) ? { x: k.q.pos.x + p.en.x * 0.7, y: k.q.pos.y + p.en.y } : puesto(p, k);
  if (andarA(s, a, p.caballo >= 0 ? TROPA.paso : TROPA.marcha, dt) > 2) return;
  if (dist(s.pos, m.jugador.pos) < 60) mirarHacia(s, m.jugador.pos);
}
/** Se quiebra el lado que pierde: unos levantan las manos, los demás corren. */
function quebrarse(m: Mundo, s: Soldado): void {
  const c = cabeza(s);
  Object.assign(c, { modo: 'corre', aviso: 0, contra: null });
  if (azar(m) < TROPA.rinde) { s.estado = 'rendido'; s.aPie = true; parar(s); } else s.estado = 'corre';
}
function huir(m: Mundo, k: Momento, s: Soldado, p: Puesto, dt: number): void {
  const v = montaSoldado(p, s) ? TROPA.carga * 0.85 : TROPA.huye;
  andarA(s, { x: s.pos.x + adentro(p.lado) * 100, y: s.pos.y + ((s.n % 5) - 2) * 12 }, v, dt);
  if (Math.abs(s.pos.x - k.q.pos.x) > CAMPO_PELEA.rx && dist(s.pos, m.jugador.pos) > 280) s.estado = 'fuera';
}
/** El que gana corre un trecho. Si perdiste, te buscan a vos. */
function perseguir(m: Mundo, k: Momento, ps: readonly Puesto[], b: EnCurso, s: Soldado, p: Puesto, dt: number): void {
  const c = cabeza(s);
  const j = m.jugador.pos;
  const monta = montaSoldado(p, s);
  if (teQuieren(m, k, p.lado) && dist(s.pos, j) < 420 && (s.n % 3 === 0 || dist(s.pos, j) < 120)) {
    c.contra = 'vos';
    // Más despacio que vos al galope, más ligero que vos a pie.
    if (dist(s.pos, j) > CUERPO_A_CUERPO.alcance - 4 && !c.aviso) { andarA(s, j, monta ? 122 : TROPA.corre * 0.8, dt); return; }
    mirarHacia(s, j);
    // Te quieren entero: pegan solo si seguís pegando.
    c.espera -= dt;
    if (c.aviso > 0) { if ((c.aviso -= dt) <= 0) { c.aviso = 0; golpeBajo(m, s, entre(m, CUERPO_A_CUERPO.saca)); c.espera = entre(m, CUERPO_A_CUERPO.cada); } }
    else if (rato(m).resiste > 0 && c.espera <= 0) Object.assign(c, { aviso: CUERPO_A_CUERPO.aviso, modo: 'trenza' });
    return;
  }
  c.contra = null;
  const otro = masCerca(s.pos, b.gente, 260, (q) => ps[q.n]!.lado !== p.lado && q.estado === 'corre');
  if (otro && Math.abs(s.pos.x - k.q.pos.x) < 430) andarA(s, otro.pos, monta ? 105 : TROPA.marcha * 1.4, dt);
  else parar(s);
}
/** Nadie parado encima de otro, ni tapándote si andás a pie. */
function separar(b: EnCurso, vos: Punto | null): void {
  const g = b.gente;
  for (let i = 0; i < g.length; i++) {
    const a = g[i]!;
    if (a.estado !== 'fila') continue;
    const vx = vos ? a.pos.x - vos.x : 0;
    const vy = vos ? (a.pos.y - vos.y) * 1.4 : 0;
    const v = Math.hypot(vx, vy);
    if (vos && v < TROPA.deVos) {
      const f = (TROPA.deVos - v) * 0.3;
      a.pos.x += (v ? vx / v : i % 2 ? 1 : -1) * f; a.pos.y += (v ? vy / v : 0) * f;
    }
    for (let k = i + 1; k < g.length; k++) {
      const o = g[k]!;
      if (o.estado !== 'fila') continue;
      const dx = o.pos.x - a.pos.x;
      if (dx > TROPA.separa || dx < -TROPA.separa) continue;
      const dy = (o.pos.y - a.pos.y) * 1.4;
      const d = Math.hypot(dx, dy);
      if (d >= TROPA.separa) continue;
      const f = (TROPA.separa - d) * (vos ? 0.16 : 0.08);
      const ux = d ? dx / d : i % 2 ? 1 : -1;
      const uy = d ? dy / d : 0;
      a.pos.x -= ux * f; a.pos.y -= uy * f;
      o.pos.x += ux * f; o.pos.y += uy * f;
    }
  }
}
