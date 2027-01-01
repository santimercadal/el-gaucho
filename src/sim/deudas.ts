/** La libreta: lo que se debe, lo que te deben, y quién sale a cobrarlo. Ver docs/gente-y-ciudad.md. */
import type { Aspecto } from '../arte/personaje.ts';
import { avisar, cartel, reales } from './avisos.ts';
import { dar, gastar } from './bolsa.ts';
import { andarHacia, rutaVacia, type Ruta } from './camino.ts';
import { montado, nombreCaballo, tirarAlforjas } from './caballos.ts';
import { turna } from './charla-oficios.ts';
import { persona, renombreDe, semillaDe } from './charla-pais.ts';
import { coordenada, entero, lista, mirada, num, propio, uno } from './guardado.ts';
import { aprendeVos, labia as conLabia, puede } from './destrezas.ts';
import { embarazoAvanzado } from './hijos.ts';
import { DESTREZA } from './numeros-gente.ts';
import { dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { PRECIOS, RADIO, TOPES, TRATO } from './numeros.ts';
import { FIADO, MESA, PINAS } from './numeros-pulperia.ts';
import { PARROQUIANOS, conocido, elParroquiano, mesaCerca, presentes, quererMas } from './parroquia.ts';
import { empezarPinas } from './pinas.ts';
import { companero } from './seguidores.ts';
import { elSitio } from './sitios.ts';
import { seVende } from './alambre-traza.ts';
import { azar, fechaDe } from './tiempo.ts';
import type { AccionPosible, Articulo, Deuda, Mirada, Mundo, Pedido } from './tipos.ts';
import { choque, lugarLibre } from './vivo.ts';
import { seSabe } from './voces.ts';
import { valorPorRaza } from './razas-zona.ts';

const no = (m: Mundo, texto: string): false => { cartel(m, texto); return false; };
const fama = (m: Mundo, cuanto: number): void => { m.fama = Math.max(-100, Math.min(100, m.fama + cuanto)); };

// ---------- Quién fía ----------
/** El pulpero que está al lado, el del pago o el de un pueblo. */
export function pulperoCerca(m: Mundo): { con: string; trato: number } | null {
  const { pos } = m.jugador;
  // Al lado de la mesa también sirve: se le grita.
  const radio = mesaCerca(m, MESA.radio + 8) ? 170 : RADIO.trato;
  if (m.vecinos.some((v) => v.quien === 'pulpero' && v.presente && dist(v.pos, pos) <= radio)) return { con: 'pulpero', trato: m.trato.pulpero };
  const g = m.gente.find((q) => q.oficio === 'pulpero' && dist(q.pos, pos) <= radio);
  return g ? { con: g.quien, trato: renombreDe(m, g.sitio) } : null;
}
export function quererPulpero(m: Mundo, con: string, cuanto: number): void {
  if (con === 'pulpero') { m.trato.pulpero = Math.max(-100, Math.min(100, m.trato.pulpero + cuanto)); return; }
  const sitio = con.split(':')[0]!;
  if (elSitio(sitio)) m.renombre[sitio] = Math.max(-100, Math.min(100, renombreDe(m, sitio) + cuanto));
}
const deudaCon = (m: Mundo, con: string): Deuda | undefined => m.deudas.find((d) => d.con === con);
/** 0: recién. 1: atrasada. 2: ya mandan a cobrar. */
export function apuro(m: Mundo, d: Deuda): 0 | 1 | 2 {
  if (m.minuto < d.plazo) return 0;
  if (d.niega) return 2;
  const hace = m.minuto - Math.max(d.desde, d.plazo) + (d.plazo > d.desde ? FIADO.atrasa : 0);
  const pronto = d.clase === 'juego' ? FIADO.juego : 0;
  return hace >= FIADO.mucha - pronto ? 2 : hace >= FIADO.atrasa - pronto ? 1 : 0;
}
/** Lo que se debe en total. Se muestra en negativo, al lado de la plata que se lleva encima. */
export const debeEnTotal = (m: Mundo): number => m.deudas.reduce((s, d) => s + d.cuanto, 0);
export const deudaDeJuego = (m: Mundo): number => m.deudas.reduce((s, d) => s + (d.clase === 'juego' ? d.cuanto : 0), 0);
/** Atrasado, y acá ya se sabe. Con quien le debés, siempre. */
export const malaPaga = (m: Mundo, con: string): boolean => m.deudas.some((d) => apuro(m, d) > 0 && (d.con === con || seSabe(m, d)));
/** Lo que todavía te fían. 0 si estás atrasado, aunque sea con otro, donde ya llegó el cuento. */
export function credito(m: Mundo, con: string): number {
  if (malaPaga(m, con)) return 0;
  if (elParroquiano(con)) return Math.max(0, Math.round(10 + conocido(m, con).aprecio * 0.2 + m.fama * FIADO.fama) - deudaDeJuego(m));
  const trato = con === 'pulpero' ? m.trato.pulpero : renombreDe(m, con.split(':')[0]!);
  if (trato <= TRATO.putea) return 0;
  return Math.max(0, Math.min(FIADO.tope, Math.round(FIADO.base + trato * FIADO.trato + m.fama * FIADO.fama)) - (deudaCon(m, con)?.cuanto ?? 0));
}
export function deber(m: Mundo, con: string, cuanto: number, clase: Deuda['clase']): void {
  if (!(cuanto > 0)) return;
  const d = deudaCon(m, con);
  if (d) { d.cuanto = Math.min(TOPES.plata, d.cuanto + cuanto); if (clase === 'juego') d.clase = 'juego'; return; }
  m.deudas.push({ con, cuanto, clase, desde: m.minuto, plazo: 0, faltas: 0 });
}
const saldar = (m: Mundo, con: string): void => {
  m.deudas = m.deudas.filter((d) => d.con !== con);
  if (m.cobrador?.con === con && m.cobrador.estado !== 'seVa') { m.cobrador.estado = 'seVa'; m.cobrador.hasta = m.minuto + 200; }
};
/** Lo que cobra un parroquiano va a su tirador; lo del mostrador, al pulpero. */
const embolsa = (m: Mundo, con: string, plata: number): void => { if (elParroquiano(con)) conocido(m, con).plata += plata; };
/**
 * Más tiempo antes de llegar a ese apuro. Si ya se había pedido plazo, se estira el plazo; si no, se corre
 * la fecha, así el plazo sigue sin gastar.
 */
function darAire(m: Mundo, d: Deuda, umbral: number): void {
  if (d.plazo) d.plazo = Math.max(d.plazo, m.minuto + FIADO.plazo / 2);
  else d.desde = Math.max(d.desde, m.minuto - umbral + (d.clase === 'juego' ? FIADO.juego : 0) + FIADO.plazo / 2);
}
export const debeJuego = (m: Mundo): Deuda | undefined => m.deudas.find((d) => d.clase === 'juego');

/** Lo que alguien toma en pago, en reales por unidad. */
export function valeEnPago(articulo: Articulo, calidad: number): number {
  const base = (PRECIOS.compra as Partial<Record<Articulo, number>>)[articulo];
  return base ? Math.max(1, Math.round(base * calidad)) : 0;
}

// ---------- Pagar ----------
const cobradorAlLado = (m: Mundo): boolean => !!m.cobrador && m.cobrador.estado !== 'seVa' && dist(m.cobrador.pos, m.jugador.pos) <= RADIO.trato + 12;
/** ¿Está a mano quien puede recibir el pago? */
export function aMano(m: Mundo, con: string): boolean {
  if (m.cobrador?.con === con && cobradorAlLado(m)) return true;
  if (!elParroquiano(con)) return pulperoCerca(m)?.con === con;
  const mesa = mesaCerca(m, 120);
  return !!mesa && presentes(m, mesa.id).some((q) => q.quien.id === con);
}
/** Decir que no: se queda con la plata, pierde el nombre y desde hoy lo buscan. */
function negarse(m: Mundo, d: Deuda): boolean {
  if (d.niega) return no(m, 'Eso ya se lo dijiste.');
  d.niega = true;
  d.plazo = 0;
  fama(m, FIADO.niega.fama);
  if (elParroquiano(d.con)) quererMas(m, d.con, FIADO.niega.trato); else quererPulpero(m, d.con, FIADO.niega.trato);
  if (m.cobrador?.con === d.con) irse(m);
  cartel(m, turna(m, d.con, ['«Está bien. Pero esto se va a saber.»', '«Repetímelo mirándome. Bueno. Ya vas a ver quién se entera.»']));
  return true;
}
function pagar(m: Mundo, con: string, que: 'plata' | 'mitad' | 'trabajo' | 'nada' | number): boolean {
  const d = deudaCon(m, con);
  if (!d) return false;
  if (!aMano(m, con)) return no(m, 'No está acá para cobrarte.');
  if (que === 'nada') return negarse(m, d);
  let vale = 0;
  if (que === 'plata' || que === 'mitad') {
    vale = Math.min(m.jugador.plata, que === 'mitad' ? Math.ceil(d.cuanto / 2) : d.cuanto);
    if (!vale) return no(m, 'No tenés ni un real.');
    m.jugador.plata -= vale;
    embolsa(m, con, vale);
  } else if (que === 'trabajo') {
    if (elParroquiano(con)) return no(m, turna(m, con, ['«¿Trabajo? Yo quiero la plata.»', '«Trabajar, trabajo yo. Vos pagá.»']));
    if (m.jugador.cuerpo.sueno < 25 || m.jugador.cuerpo.salud < 25) return no(m, turna(m, con, ['«Así como estás no me servís ni de estorbo.»', '«Andá a dormir. Te me caés arriba de la mercadería.»']));
    vale = Math.min(FIADO.trabajo, d.cuanto);
  } else {
    const b = m.jugador.bolsa[que];
    const por = b ? valeEnPago(b.articulo, b.calidad) : 0;
    if (!b || !por) return no(m, turna(m, con, ['«Por eso no te tacho ni un real.»', '«Con eso no cobro yo ni cobra nadie.»']));
    vale = Math.min(por, d.cuanto);
    gastar(m, que);
  }
  const cobroMal = apuro(m, d) === 2;
  const corria = seSabe(m, d);
  d.cuanto -= vale;
  // Algo puso: ya no es que no quiere pagar.
  delete d.niega;
  if (d.cuanto > 0) { darAire(m, d, FIADO.mucha); cartel(m, `Quedan ${reales(d.cuanto)}. Algo es algo.`); if (m.cobrador?.con === con) irse(m); return true; }
  saldar(m, con);
  if (elParroquiano(con)) quererMas(m, con, cobroMal ? 1 : 6);
  else quererPulpero(m, con, cobroMal ? 1 : 3);
  cartel(m, m.deudas.length ? 'Cuentas claras con esta. Quedan otras.' : corria ? 'Cuentas claras. Ya no tienen de qué hablar.' : 'Cuentas claras. No debés nada.');
  return true;
}

/** Se cobra con lo que haya: primero la plata, después lo que vale. Lo que falte, se da por perdido. */
export function cobrarseCon(m: Mundo, con: string): void {
  const d = deudaCon(m, con);
  if (!d) return;
  let falta = d.cuanto;
  const plata = Math.min(falta, m.jugador.plata);
  m.jugador.plata -= plata;
  embolsa(m, con, plata);
  falta -= plata;
  for (let i = m.jugador.bolsa.length - 1; i >= 0 && falta > 0; i--) {
    const b = m.jugador.bolsa[i]!;
    const por = valeEnPago(b.articulo, b.calidad);
    for (; por && b.cantidad > 0 && falta > 0; falta -= por) b.cantidad--;
    if (b.cantidad <= 0) m.jugador.bolsa.splice(i, 1);
  }
  saldar(m, con);
}

// ---------- Quien viene a cobrar ----------
/** El pulpero manda a uno; los del juego vienen en persona. */
export const nombreCobrador = (con: string): string => elParroquiano(con)?.nombre ?? 'El Ñato Paz';
let nato: Aspecto | null = null;
export const aspectoCobrador = (): Aspecto => (nato ??= { ...persona(semillaDe('cobrador:nato'), 'criollo', false).aspecto, barba: 2 });
const lejosDe = (m: Mundo, d: number): Punto => {
  const a = azar(m) * Math.PI * 2;
  const { pos } = m.jugador;
  return lugarLibre({ x: Math.round(pos.x + Math.cos(a) * d), y: Math.round(pos.y + Math.sin(a) * d) }, choque(m));
};
function irse(m: Mundo): void {
  if (m.cobrador) { m.cobrador.estado = 'seVa'; m.cobrador.hasta = m.minuto + 200; }
}
/** Te hiciste el distraído: la próxima viene peor. */
function faltar(m: Mundo, d: Deuda): void {
  d.faltas = Math.min(99, d.faltas + 1);
  fama(m, FIADO.falta.fama);
  if (elParroquiano(d.con)) quererMas(m, d.con, FIADO.falta.trato); else quererPulpero(m, d.con, FIADO.falta.trato);
}
/** ¿Anda por donde lo conocen? */
const alcanza = (m: Mundo, d: Deuda): boolean => {
  const { pos } = m.jugador;
  if (d.con === 'pulpero' || elParroquiano(d.con)?.delPago) return Math.hypot(pos.x - 1024, pos.y - 768) < 1700;
  const s = elSitio(d.con.split(':')[0]!);
  return s ? dist(s.pos, pos) < s.radio + 500 : !!mesaCerca(m, 900);
};
function llevarseAnimal(m: Mundo, d: Deuda): boolean {
  let porVaca = FIADO.vaca;
  const caballo = m.caballos.find((c) => c.dueno === 'mio' && c.estado !== 'montado' && c.estado !== 'enlazado');
  if (caballo) {
    m.caballos = m.caballos.filter((c) => c !== caballo);
    // Se llevan el animal, no lo que iba cargado.
    tirarAlforjas(m, caballo);
    cartel(m, `Se cansaron de esperarte: se llevaron ${caballo.nombre ? 'a ' + caballo.nombre : 'tu ' + nombreCaballo(caballo)} por la deuda.`);
  } else {
    const vaca = m.vacas.find((v) => v.mia && v.estado === 'suelta');
    if (!vaca) return false;
    vaca.mia = false; vaca.conDueno = true;
    porVaca = Math.round(FIADO.vaca * valorPorRaza(vaca, fechaDe(m.minuto).anio));
    cartel(m, 'Se cansaron de esperarte: se llevaron una vaca de tu marca por la deuda.');
  }
  d.cuanto -= caballo ? FIADO.caballo : porVaca;
  if (d.cuanto <= 0) saldar(m, d.con);
  else { d.faltas = FIADO.patota; d.plazo = m.minuto + FIADO.plazo; }
  return true;
}
/** Con el reloj: cada hora puede cruzarte alguien a quien le debés. */
export function correrDeudas(m: Mundo, antes: number): void {
  const c = m.cobrador;
  if (c) {
    // A las piñas nadie mira la hora.
    if (m.minuto >= c.hasta && !m.pinas) {
      const d = c.estado !== 'seVa' && deudaCon(m, c.con);
      m.cobrador = null;
      if (d) { faltar(m, d); cartel(m, `${nombreCobrador(d.con)} se cansó de esperar. Va a volver, y no de buen modo.`); }
    }
    return;
  }
  if (Math.floor(m.minuto / 60) === Math.floor(antes / 60)) return;
  const { hora } = fechaDe(m.minuto);
  for (const d of m.deudas) {
    if (apuro(m, d) < 2) continue;
    if (d.faltas >= FIADO.animal && hora < 5 && llevarseAnimal(m, d)) return;
    if (hora < FIADO.desde || hora >= FIADO.hasta || m.jugador.durmiendo || (m.mesa && !m.mesa.fin) || m.pinas || m.visita?.estado === 'espera') continue;
    if (!alcanza(m, d) || azar(m) >= FIADO.cruza) continue;
    // A quien se le tiene respeto no va nadie solo a cobrarle: hace falta juntar gente.
    if (d.faltas < FIADO.patota && puede(m, 'respeto')) { faltar(m, d); return; }
    // Quien anda con vos te lo dice en la cara, no te sale al cruce.
    if (companero(m, d.con)) continue;
    m.cobrador = { con: d.con, pos: lejosDe(m, FIADO.lejos), mirada: { vista: 'frente', espejo: false, paso: 0 }, estado: 'viene',
      cuantos: d.faltas >= FIADO.patota ? Math.min(3, d.faltas) : 1, hasta: m.minuto + FIADO.espera };
    cartel(m, `${nombreCobrador(d.con)} viene para acá. ${d.faltas ? 'No trae cara de charla.' : 'Es por lo que debés.'}`);
    return;
  }
}
const rutas = new WeakMap<Mundo, { ruta: Ruta; t: number }>();
export function moverDeudas(m: Mundo, dt: number): void {
  const c = m.cobrador;
  if (!c) return;
  let r = rutas.get(m);
  if (!r) rutas.set(m, (r = { ruta: rutaVacia(), t: 0 }));
  const { pos } = m.jugador;
  const d = dist(c.pos, pos);
  if (d > FIADO.pierde) {
    const deuda = c.estado !== 'seVa' && deudaCon(m, c.con);
    m.cobrador = null;
    rutas.delete(m);
    if (deuda) { faltar(m, deuda); cartel(m, `Le sacaste el cuerpo a ${nombreCobrador(c.con)}. Por hoy.`); }
    return;
  }
  const llego = d < RADIO.hablar - 6;
  if (c.estado === 'viene' && llego) c.estado = 'espera';
  else if (c.estado === 'espera' && d > RADIO.trato) c.estado = 'viene';
  const meta = c.estado === 'seVa' ? { x: c.pos.x + Math.sign(c.pos.x - pos.x || 1) * 200, y: c.pos.y + 60 } : pos;
  const antes = { ...c.pos };
  if (c.estado !== 'espera') andarHacia(c.pos, meta, c.estado === 'seVa' ? FIADO.anda * 0.6 : FIADO.anda, dt, r.ruta, choque(m));
  const dx = c.estado === 'espera' ? pos.x - c.pos.x : c.pos.x - antes.x;
  const dy = c.estado === 'espera' ? pos.y - c.pos.y : c.pos.y - antes.y;
  const anda = c.pos.x !== antes.x || c.pos.y !== antes.y;
  r.t += dt;
  if (anda || c.estado === 'espera') {
    const vista: Mirada['vista'] = Math.abs(dx) > Math.abs(dy) ? 'costado' : dy > 0 ? 'frente' : 'espalda';
    c.mirada = { vista, espejo: vista === 'costado' && dx < 0, paso: anda ? ((1 + (Math.floor(r.t * 6) % 2)) as 1 | 2) : 0 };
  }
}
export function accionCobrador(m: Mundo): AccionPosible | null {
  const c = m.cobrador;
  return c && c.estado !== 'seVa' && !montado(m) && dist(c.pos, m.jugador.pos) <= RADIO.hablar ? { tipo: 'verCobrador' } : null;
}
/** De que te crean, de 0 a 1. */
const labia = (m: Mundo, saber: 'palabra' | 'mañas'): number => Math.max(0.05, Math.min(0.9, 0.3 + m.yo.sabe[saber] / 200 + m.fama / 300 + (saber === 'palabra' ? conLabia(m) : puede(m, 'caraDePiedra') ? DESTREZA.cara : 0)));
function conCobrador(m: Mundo, que: 'plazo' | 'mentir' | 'pelear'): boolean {
  const c = m.cobrador;
  const d = c && deudaCon(m, c.con);
  if (!c || !d || c.estado === 'seVa' || !cobradorAlLado(m)) return false;
  if (montado(m)) return no(m, turna(m, 'cobrador', ['«Bajate del caballo, que no te voy a hablar desde abajo.»', '«Pie a tierra. Las cuentas se hacen parado.»']));
  const pelear = (): boolean => {
    // A quien está por parir no se le pega: se lleva lo que hay.
    if (embarazoAvanzado(m)) { cobrarseCon(m, d.con); cartel(m, 'Te miró la panza, bajó la mano y se cobró con lo que tenías.'); return true; }
    empezarPinas(m, d.con, 'deuda', c.cuantos);
    return true;
  };
  if (que === 'pelear') return pelear();
  if (que === 'plazo') {
    if (d.plazo) { faltar(m, d); cartel(m, turna(m, 'cobrador', ['«Plazo ya tuviste. Se terminó la libreta.»', '«¿Otro plazo? El primero todavía lo estoy esperando.»'])); return pelear(); }
    if (azar(m) >= labia(m, 'palabra') + 0.25 - d.faltas * 0.2) { cartel(m, turna(m, 'cobrador', ['«No vine a escuchar.»', '«Hablás lindo. Yo cobro feo.»'])); return pelear(); }
    d.plazo = m.minuto + FIADO.plazo;
    aprendeVos(m, 'palabra', 1.5);
    irse(m);
    cartel(m, turna(m, 'cobrador', ['«Dos días. Al tercero no hablo.»', '«Dos días te doy, y porque hoy me duele la mano.»']));
    return true;
  }
  if (que !== 'mentir') return false;
  if (azar(m) < labia(m, 'mañas') - d.faltas * 0.15) {
    darAire(m, d, FIADO.atrasa);
    aprendeVos(m, 'mañas', 2);
    irse(m);
    cartel(m, turna(m, 'cobrador', ['«¿Que ya pagaste? Voy a preguntar.» Y se fue a preguntar.', '«A mí nadie me avisó que pagaste.» Montó y se fue a averiguar.']));
    return true;
  }
  faltar(m, d);
  cartel(m, turna(m, 'cobrador', ['«Mentís mal. Y encima, a mí.»', '«Ese cuento lo oí tres veces esta semana. Mejor contado.»']));
  return pelear();
}
/** Cómo terminó la pelea con quien cobraba. */
export function trasPinasDeuda(m: Mundo, con: string, gano: boolean | null): void {
  const d = deudaCon(m, con);
  if (!d) return;
  if (gano === null) { faltar(m, d); m.cobrador = null; return; }
  if (!gano) { cobrarseCon(m, con); m.cobrador = null; return; }
  // Pegarle a quien le debés no salda nada, pero lo piensa dos veces.
  d.plazo = m.minuto + FIADO.plazo * 2;
  fama(m, PINAS.pegaDebiendo);
  faltar(m, d);
  irse(m);
}

// ---------- Lo que te deben ----------
export function anotarQueDebe(m: Mundo, quien: string, cuanto: number): void {
  if (!(cuanto > 0)) return;
  const q = m.deben.find((x) => x.quien === quien);
  if (q) q.cuanto = Math.min(TOPES.plata, q.cuanto + cuanto);
  else m.deben.push({ quien, cuanto, desde: m.minuto });
}
export function cobrarDe(m: Mundo, quien: string, cuanto: number): number {
  const c = conocido(m, quien);
  const q = m.deben.find((x) => x.quien === quien);
  if (!q) return 0;
  const van = Math.min(c.plata, cuanto, q.cuanto, TOPES.plata - m.jugador.plata);
  c.plata -= van;
  m.jugador.plata += van;
  if ((q.cuanto -= van) <= 0) m.deben = m.deben.filter((x) => x !== q);
  return van;
}
function conDeudor(m: Mundo, quien: string, que: 'cobrar' | 'perdonar' | 'pelear'): boolean {
  const q = m.deben.find((x) => x.quien === quien);
  const p = elParroquiano(quien);
  if (!q || !p || !aMano(m, quien)) return false;
  if (que === 'perdonar') {
    m.deben = m.deben.filter((x) => x !== q);
    quererMas(m, quien, 18);
    fama(m, 2);
    cartel(m, `${p.nombre} se quedó mirándote. Eso no se olvida.`);
    return true;
  }
  if (que === 'cobrar') {
    const van = cobrarDe(m, quien, q.cuanto);
    if (!van) return no(m, turna(m, p.id, ['«Hoy no traje. Mañana, sin falta.»', '«Justo hoy salí sin nada. ¡Qué cosa!»', '«Me acordé de vos toda la semana. De la plata, hoy.»']));
    cartel(m, m.deben.includes(q) ? `Te dio ${reales(van)}. Quedan ${q.cuanto}.` : `Te pagó ${reales(van)}.`);
    return true;
  }
  if (que !== 'pelear') return false;
  if (embarazoAvanzado(m)) return no(m, 'Con la panza así, a las piñas no.');
  if (montado(m)) return no(m, 'Bajate primero.');
  empezarPinas(m, quien, 'cobro', 1);
  return true;
}
/** Le sacaste a golpes lo que te debía. */
export function trasPinasCobro(m: Mundo, quien: string, gano: boolean | null): void {
  quererMas(m, quien, -30);
  if (!gano) return;
  fama(m, -PINAS.fama);
  const van = cobrarDe(m, quien, TOPES.plata);
  m.deben = m.deben.filter((x) => x.quien !== quien);
  cartel(m, van ? `Le sacaste ${reales(van)}. Lo demás, dalo por cobrado.` : 'No tenía nada encima. Por lo menos quedó claro.');
}

/** Fiar del mostrador: lo mismo que se compra, a la libreta. */
function fiar(m: Mundo, articulo: Articulo): boolean {
  const p = pulperoCerca(m);
  const precio = (PRECIOS.venta as Partial<Record<Articulo, number>>)[articulo];
  if (!p || !precio || !seVende(articulo, fechaDe(m.minuto).anio)) return false;
  if (credito(m, p.con) < precio) return no(m, malaPaga(m, p.con) ? turna(m, p.con, ['«Primero lo que debe.»', '«Mire la libreta. ¿Ve su nombre? Eso va primero.»']) : turna(m, p.con, ['«Hasta ahí no llega mi confianza.»', '«Fiado, hasta ahí. De ahí para arriba, contado.»']));
  if (!dar(m, articulo, 1)) return no(m, 'No entra más en la bolsa.');
  deber(m, p.con, precio, 'fiado');
  avisar(m, { tipo: 'consiguio', articulo, cantidad: 1 });
  cartel(m, turna(m, p.con, ['«Va a la libreta.»', '«Lo anoto. Con tinta, no con tiza.»', '«Anotado. Yo no me olvido, y la libreta menos.»']));
  return true;
}
export function pedidoDeudas(m: Mundo, p: Pedido): boolean | null {
  switch (p.tipo) {
    case 'fiar': return fiar(m, p.articulo);
    case 'pagarDeuda': return pagar(m, p.con, p.que);
    case 'cobrador': return conCobrador(m, p.que);
    case 'deudor': return conDeudor(m, p.quien, p.que);
    default: return null;
  }
}

export const deudasNuevas = (): Pick<Mundo, 'deudas' | 'deben' | 'cobrador'> => ({ deudas: [], deben: [], cobrador: null });
const conocida = (v: unknown): v is string => {
  if (typeof v !== 'string' || v.length > 40) return false;
  if (v === 'pulpero' || elParroquiano(v)) return true;
  const [s, n] = v.split(':');
  return elSitio(s!)?.gente[Number(n)]?.oficio === 'pulpero' && v === `${s}:${Number(n)}`;
};
export function validarDeudas(dato: unknown, m: Mundo): void {
  Object.assign(m, deudasNuevas());
  for (const q of lista(propio(dato, 'deudas'), 40)) {
    const con = propio(q, 'con');
    const cuanto = entero(propio(q, 'cuanto'), 1, TOPES.plata, 0);
    if (conocida(con) && cuanto && !deudaCon(m, con)) m.deudas.push({ con, cuanto, clase: uno(propio(q, 'clase'), ['fiado', 'juego'] as const, 'fiado'),
      desde: num(propio(q, 'desde'), 0, m.minuto, m.minuto), plazo: num(propio(q, 'plazo'), 0, m.minuto + FIADO.plazo * 2, 0), faltas: entero(propio(q, 'faltas'), 0, 99, 0), ...(propio(q, 'niega') === true ? { niega: true as const } : {}) });
  }
  for (const q of lista(propio(dato, 'deben'), PARROQUIANOS.length)) {
    const quien = propio(q, 'quien');
    const cuanto = entero(propio(q, 'cuanto'), 1, TOPES.plata, 0);
    if (typeof quien === 'string' && elParroquiano(quien) && cuanto && !m.deben.some((x) => x.quien === quien)) m.deben.push({ quien, cuanto, desde: num(propio(q, 'desde'), 0, m.minuto, m.minuto) });
  }
  const c = propio(dato, 'cobrador');
  const con = propio(c, 'con');
  const pos = coordenada(propio(c, 'pos'));
  if (typeof con === 'string' && deudaCon(m, con) && pos && choque(m)(pos.x, pos.y)) m.cobrador = { con, pos, mirada: mirada(propio(c, 'mirada')),
    estado: uno(propio(c, 'estado'), ['viene', 'espera', 'seVa'] as const, 'viene'), cuantos: entero(propio(c, 'cuantos'), 1, 3, 1), hasta: num(propio(c, 'hasta'), 0, m.minuto + 200, m.minuto) };
}
