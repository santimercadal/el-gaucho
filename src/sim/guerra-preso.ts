/** Prisionero de guerra: cómo te agarran, qué se hace adentro y cómo se sale. */
import { cartel } from './avisos.ts';
import { tratarBando } from './bandos.ts';
import { montado } from './caballos.ts';
import { rancho } from './casas.ts';
import { BANDO_PELEA, DICE_GUARDIA } from './charla-guerra.ts';
import { danar } from './cuerpo.ts';
import { aprendeVos, puede } from './destrezas.ts';
import type { Momento } from './guerra-campo.ts';
import { cerrar } from './guerra-cierre.ts';
import { dejarTuyos } from './guerra-tuyos.ts';
import { sumarMerito } from './guerra-grado.ts';
import { olvidarRato } from './guerra-rato.ts';
import { apuntarHecho } from './hechos.ts';
import { PRESO } from './numeros-guerra.ts';
import { MINUTOS_DIA, azar, mesDe } from './tiempo.ts';
import { ARMAS, type Articulo, type Mundo } from './tipos.ts';
import { choque, lugarLibre } from './vivo.ts';

/** Lo último que pasó adentro: el panel lo muestra arriba. */
const dichos = new WeakMap<Mundo, string>();
export const dichoPreso = (m: Mundo): string => dichos.get(m) ?? '';
const contar = (m: Mundo, texto: string): void => { dichos.set(m, texto); cartel(m, texto); };
type Pendiente = { minutos: number; luego: () => void };
const pendientes = new WeakMap<Mundo, Pendiente>();

export function caerPreso(m: Mundo, { q, fase }: Momento, lado: 0 | 1): void {
  const bando = q.lados[1 - lado]!;
  cerrar(m, q, 'preso', fase);
  dejarTuyos(m);
  // El caballo y las armas se los quedan. Así era.
  const arriba = montado(m);
  if (arriba) m.caballos = m.caballos.filter((c) => c !== arriba);
  if (arriba && (arriba.alforjas || arriba.carga.length)) cartel(m, 'El caballo quedó en sus manos, con las alforjas y la carga.');
  m.jugador.bolsa = m.jugador.bolsa.filter((b) => !(ARMAS as readonly Articulo[]).includes(b.articulo) && b.articulo !== 'flecha' && b.articulo !== 'polvora');
  for (const c of m.companeros) if (c.hace === 'sigue' && rancho(m)) { c.hace = 'rancho'; c.pos = null; }
  if (m.perro.estado === 'sigue') m.perro.estado = 'queda';
  Object.assign(m, { mesa: null, pinas: null, cruce: null, cobrador: null, faena: null });
  const s = lado === 0 ? 1 : -1;
  const pos = lugarLibre({ x: q.pos.x + s * (CELDA + PRESO.marcha), y: q.pos.y + 130 }, choque(m));
  Object.assign(m.jugador, { pos, agachado: false, durmiendo: false });
  m.guerra.preso = { bando, pos: { ...pos }, desde: m.minuto, hasta: m.minuto + PRESO.dias * MINUTOS_DIA, fuga: -1, charlas: 0 };
  m.guerra.batalla = null;
  olvidarRato(m);
  apuntarHecho(m, `Te agarraron en ${q.nombre}.`, true);
  contar(m, `Te llevan a pie, con ${BANDO_PELEA(bando, q.mes)}. Se quedan con las armas${arriba ? ' y el caballo' : ''}.`);
}
const CELDA = 260;

export type SalidaPreso = 'cumplio' | 'fuga' | 'sirvio';
export function soltarPreso(m: Mundo, como: SalidaPreso, texto: string): void {
  const p = m.guerra.preso;
  if (!p) return;
  m.guerra.preso = null;
  const a = azar(m) * Math.PI * 2;
  const lejos = como === 'fuga' ? PRESO.fuga.lejos : 90;
  m.jugador.pos = lugarLibre({ x: p.pos.x + Math.cos(a) * lejos, y: p.pos.y + Math.sin(a) * lejos }, choque(m));
  contar(m, texto);
}
export const deNoche = (m: Mundo): boolean => { const h = (m.minuto / 60) % 24; return h >= PRESO.noche[0] || h < PRESO.noche[1]; };
/** Con el reloj: se come lo que dan, y el día que toca se sale. */
export function correrPresoGuerra(m: Mundo): void {
  const p = m.guerra.preso;
  if (!p || m.muerte) return;
  const c = m.jugador.cuerpo;
  for (const k of ['comida', 'agua', 'sueno', 'calor', 'salud'] as const) c[k] = Math.max(c[k], PRESO.piso[k]);
  // Al enganchado que cayó preso no se le puede pedir que aparezca.
  const e = m.tropa.enganche;
  if (e) { e.visto = m.minuto; e.orden = null; if (e.batalla) e.batalla.estuvo = true; }
  if (m.minuto >= p.hasta - 1) soltarPreso(m, 'cumplio', 'Te largan. Dicen que hubo un canje. A vos no te canjearon por nadie.');
}

/** Quien pide que te pases: los ingleses no toman gente. */
export const puedeServir = (m: Mundo): boolean => m.guerra.preso !== null && m.guerra.preso.bando !== 'ingles';
export const chanceFuga = (m: Mundo): number => {
  const F = PRESO.fuga;
  const p = m.guerra.preso!;
  return Math.min(F.tope, F.chance + (puede(m, 'pasoCallado') ? F.monte * (puede(m, 'hacerseHumo') ? 1 : 0.6) : 0) + (m.yo.sabe['mañas'] / 100) * F.mañas + Math.min(3, p.charlas) * 0.05);
};
const noche = (m: Mundo): number => Math.floor((m.minuto - PRESO.noche[1] * 60) / MINUTOS_DIA);
export const yaProbo = (m: Mundo): boolean => m.guerra.preso?.fuga === noche(m);

function fugarse(m: Mundo): boolean {
  const p = m.guerra.preso!;
  if (!deNoche(m)) { contar(m, 'De día te ven hasta los perros. De noche, quién sabe.'); return false; }
  if (yaProbo(m)) { contar(m, 'Hoy ya probaste. Te están mirando fijo.'); return false; }
  p.fuga = noche(m);
  aprendeVos(m, 'monte', 1.5);
  if (azar(m) < chanceFuga(m)) {
    if (p.bando !== 'ingles') tratarBando(m, p.bando, -PRESO.trato);
    apuntarHecho(m, `Te escapaste de ${BANDO_PELEA(p.bando, mesDe(m.minuto))}.`, true);
    soltarPreso(m, 'fuga', 'Te arrastraste entre los caballos. Nadie gritó hasta que ya era tarde.');
    return true;
  }
  p.hasta += PRESO.fuga.dias * MINUTOS_DIA;
  contar(m, 'Un perro te vio primero. Te devuelven a los golpes, y te suman un mes.');
  danar(m, Math.min(PRESO.fuga.golpe, Math.max(0, m.jugador.cuerpo.salud - 8)), 'caida');
  return true;
}

function servir(m: Mundo): boolean {
  const p = m.guerra.preso!;
  const { bando } = p;
  if (bando === 'ingles') return false;
  const suyo = m.bandos.mio?.cual;
  const minutos = PRESO.sirve * MINUTOS_DIA;
  p.hasta = Math.max(p.hasta, m.minuto + minutos + PRESO.tranco * 2);
  contar(m, `Te dan una pala y la cinta de ${BANDO_PELEA(bando, mesDe(m.minuto))}. Es eso o el encierro.`);
  pendientes.set(m, {
    minutos, luego: () => {
      tratarBando(m, bando, PRESO.trato);
      sumarMerito(m, bando, 3);
      // Los tuyos no preguntan si te obligaron.
      if (suyo && suyo !== 'propio' && suyo !== bando) tratarBando(m, suyo, PRESO.contra);
      soltarPreso(m, 'sirvio', 'Serviste lo que pidieron. Una mañana nadie te cuidaba, y te fuiste caminando.');
    },
  });
  return true;
}
/** Lo que se pide desde el panel de preso. */
export function pedidoPreso(m: Mundo, que: string): boolean {
  const p = m.guerra.preso;
  if (!p) return false;
  if (que === 'fugarse') return fugarse(m);
  if (que === 'servir') return servir(m);
  if (que === 'esperar') {
    contar(m, 'Te sentaste contra el poste. Los días pasan igual.');
    pendientes.set(m, { minutos: Math.ceil(p.hasta - m.minuto), luego: () => {} });
    return true;
  }
  if (que === 'noche') {
    if (deNoche(m)) { contar(m, 'Ya es de noche.'); return false; }
    const h = (m.minuto / 60) % 24;
    contar(m, 'Se apagan los fogones de a uno. Queda el del guardia.');
    pendientes.set(m, { minutos: Math.ceil((PRESO.noche[0] + 1 - h) * 60), luego: () => {} });
    return true;
  }
  if (que === 'conversar') {
    contar(m, DICE_GUARDIA[p.bando][p.charlas % DICE_GUARDIA[p.bando].length]!);
    p.charlas = Math.min(99, p.charlas + 1);
    aprendeVos(m, 'palabra', 0.4);
    pendientes.set(m, { minutos: PRESO.tranco, luego: () => {} });
    return true;
  }
  return false;
}
/** De a trancos: de un saque, el cuerpo no aguantaría. */
export function pasarPreso(m: Mundo, pasar: (m: Mundo, minutos: number) => void): void {
  const t = pendientes.get(m);
  if (!t) return;
  pendientes.delete(m);
  const preso = m.guerra.preso;
  for (let falta = t.minutos; falta > 0 && !m.muerte && m.guerra.preso === preso; falta -= PRESO.tranco) pasar(m, Math.min(PRESO.tranco, falta));
  if (!m.muerte && m.guerra.preso === preso) t.luego();
}
