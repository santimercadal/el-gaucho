/** El calabozo: cómo se entra, qué pasa adentro y las seis salidas. */
import { cartel, reales } from './avisos.ts';
import { tiene } from './bolsa.ts';
import { montado } from './caballos.ts';
import { mandaEnMontevideo, tratarBando } from './bandos.ts';
import { papeleta } from './cabildo-papeles.ts';
import { BANDO_DICHO, MOTIVO, enCelda } from './charla-cabildo.ts';
import { Autoridad, autoridad, tratoCiudad } from './ciudad-despues.ts';
import { MARCADOS } from './charla-pais.ts';
import { nombreDeCompanero } from './charla-seguidores.ts';
import { nombreDe } from './charla.ts';
import { rancho } from './casas.ts';
import { aprendeVos, labia } from './destrezas.ts';
import { CALABOZO, CONDENA, HORAS, LETRADO, PARTIDA } from './numeros-cabildo.ts';
import { ENSENA } from './numeros-gente.ts';
import { RENOMBRE, TOPES, TRATO } from './numeros.ts';
import { elPueblo } from './pais.ts';
import { tuGente } from './seguidores.ts';
import { elSitio } from './sitios.ts';
import { MINUTOS_DIA, azar, fechaDe } from './tiempo.ts';
import { LUGARES_CIUDAD } from './traza.ts';
import type { Mundo } from './tipos.ts';
import { CELDAS, type Celda, type Falta } from './tipos-cabildo.ts';
import { choque, lugarLibre } from './vivo.ts';

const fama = (m: Mundo, cuanto: number): void => { m.fama = Math.max(-100, Math.min(100, m.fama + cuanto)); };
const diaDe = (minuto: number): number => Math.floor(minuto / MINUTOS_DIA);

/** Lo último que contestó el Cabildo: los paneles lo muestran en lugar de todos los carteles juntos. */
const dichos = new WeakMap<Mundo, string>();
export const dichoCabildo = (m: Mundo): string => dichos.get(m) ?? '';
export function contar(m: Mundo, texto: string): void {
  dichos.set(m, texto);
  cartel(m, texto);
}

/** Lo que lleva tiempo: lo corre el núcleo después del pedido, y al final pasa luego. */
type Pendiente = { minutos: number; sirviendo?: boolean; luego?: () => void };
const pendientes = new WeakMap<Mundo, Pendiente>();
export const tardar = (m: Mundo, p: Pendiente): void => { pendientes.set(m, p); };
export function pasarPendiente(m: Mundo, pasar: (m: Mundo, minutos: number) => void): void {
  const p = pendientes.get(m);
  if (!p) return;
  pendientes.delete(m);
  // De a trancos: de un saque, el cuerpo no aguantaría. Si en el medio se cayó preso o se salió, se corta.
  const preso = m.cabildo.preso;
  for (let falta = p.minutos; falta > 0 && !m.muerte && m.cabildo.preso === preso; falta -= CALABOZO.tranco) {
    pasar(m, Math.min(CALABOZO.tranco, falta));
    if (p.sirviendo) comerAdentro(m);
  }
  if (!m.muerte && m.cabildo.preso === preso) p.luego?.();
}

// ---------- Entrar ----------
/** ¿La partida te lleva, además de cobrarte? Raro, y siempre con motivo. debe: lo que quedaría anotado. */
export function seLoLlevan(m: Mundo, k: { alcanza: boolean; alcanzado: boolean; cueros: number; debe: number; enemiga?: boolean }): Falta | null {
  if (!k.alcanza && k.enemiga) return 'bando';
  if (!k.alcanza && k.cueros >= PARTIDA.cueros) return 'cuero';
  if (!k.alcanza && k.debe >= PARTIDA.deuda) return 'deuda';
  return !papeleta(m) && m.buscado >= PARTIDA.buscado && (k.alcanzado || !k.alcanza) ? 'sinPapeles' : null;
}

/** Lo prohibido se pierde: cueros ajenos, caballos robados, los fardos sin sello y el pasquín. */
function requisar(m: Mundo): void {
  const limpio = (b: Mundo['jugador']['bolsa'][number]): boolean => !MARCADOS.includes(b.articulo);
  m.jugador.bolsa = m.jugador.bolsa.filter(limpio);
  const arriba = montado(m);
  const conVos = m.caballos.filter((c) => c.dueno === 'mio' && (c === arriba || c.estado === 'sigue' || Math.hypot(c.pos.x - m.jugador.pos.x, c.pos.y - m.jugador.pos.y) < 420));
  const fuera = elPueblo('montevideo').pos;
  if (conVos.some((c) => c.robado && (c.alforjas || c.carga.length))) cartel(m, 'Los caballos robados se fueron con todo lo que llevaban.');
  m.caballos = m.caballos.filter((c) => !(conVos.includes(c) && c.robado));
  // Los tuyos quedan atados del lado de afuera del portón, y te esperan.
  conVos.filter((c) => !c.robado).forEach((c, i) => {
    c.carga = c.carga.filter(limpio);
    c.estado = 'queda';
    c.pos = lugarLibre({ x: fuera.x + 30 + i * 26, y: fuera.y + 40 }, choque(m));
    c.casa = { ...c.pos };
  });
  m.cabildo.pasquin = null;
  m.ciudad.fardos = {};
}

/** Te llevan al calabozo del Cabildo. false: no se pudo (ya estabas preso o no hay a quién). */
export function prender(m: Mundo, por: Falta): boolean {
  if (m.cabildo.preso || m.muerte) return false;
  requisar(m);
  const otros = CELDAS.filter((c) => !m.cabildo.conocidos.includes(c));
  const de = otros.length ? otros : CELDAS;
  const celda: Celda = de[Math.floor(azar(m) * de.length)]!;
  const desde = m.minuto;
  m.cabildo.preso = { por, desde, hasta: desde + CONDENA[por].dias * MINUTOS_DIA, celda, charlas: 0, aprendio: false, amigo: false, letrado: false, fuga: -1 };
  Object.assign(m, { mesa: null, pinas: null, cruce: null, cobrador: null, faena: null });
  m.ciudad.changa = null;
  for (const c of m.companeros) if (c.hace === 'sigue' && rancho(m)) { c.hace = 'rancho'; c.pos = null; }
  if (m.perro.estado === 'sigue') m.perro.estado = 'queda';
  Object.assign(m.jugador, { pos: lugarLibre(LUGARES_CIUDAD.calabozo, choque(m)), durmiendo: false, agachado: false });
  fama(m, CALABOZO.fama);
  contar(m, `Al calabozo del Cabildo. ${MOTIVO[por]}`);
  return true;
}

// ---------- Salir ----------
function comerAdentro(m: Mundo): void {
  const c = m.jugador.cuerpo;
  for (const k of ['comida', 'agua', 'sueno', 'calor', 'salud'] as const) c[k] = Math.max(c[k], CALABOZO.piso[k]);
}
export type Salida = 'cumplio' | 'pago' | 'amigo' | 'letrado' | 'leva' | 'fuga';
export function liberar(m: Mundo, como: Salida, texto: string): void {
  const p = m.cabildo.preso;
  if (!p) return;
  const c = m.jugador.cuerpo;
  if (m.minuto - p.desde >= MINUTOS_DIA) {
    c.comida = Math.min(c.comida, CALABOZO.flaco.comida);
    c.salud = Math.min(c.salud, CALABOZO.flaco.salud);
  }
  if (como === 'fuga') m.buscado = Math.max(m.buscado, CALABOZO.fuga.buscado);
  else m.buscado = 0;
  if (como === 'cumplio' || como === 'pago' || como === 'leva' || p.por === 'deuda') m.cabildo.multa = 0;
  m.cabildo.preso = null;
  m.cobrador = null;
  const afuera = elPueblo('montevideo').pos;
  m.jugador.pos = lugarLibre(como === 'fuga' ? { x: afuera.x + 40, y: afuera.y + 160 } : { x: LUGARES_CIUDAD.cabildo.x, y: LUGARES_CIUDAD.cabildo.y + 40 }, choque(m));
  contar(m, texto);
}

/** Con el reloj, adentro: se come lo que dan, y el día que toca se sale. */
export function correrPreso(m: Mundo): void {
  const p = m.cabildo.preso;
  if (!p || m.muerte) return;
  comerAdentro(m);
  if (m.minuto >= p.hasta - 1) liberar(m, 'cumplio', 'Cumpliste. Te devuelven lo tuyo, menos lo prohibido, y salís flaco a la plaza.');
}

export const precioSalida = (m: Mundo): number => (m.cabildo.preso ? CONDENA[m.cabildo.preso.por].multa + m.cabildo.multa : 0);

export type Amigo = { quien: 'companero' | 'vecino' | 'sitio' | 'celda'; id: string; nombre: string };
/** Quién hablaría por vos, el que más cerca te tiene primero. */
export function amigoQueHabla(m: Mundo): Amigo | null {
  const c = tuGente(m).filter((q) => q.lealtad >= CALABOZO.amigo.lealtad).sort((a, b) => b.lealtad - a.lealtad)[0];
  if (c) return { quien: 'companero', id: c.id, nombre: nombreDeCompanero(c.id) };
  const v = m.vecinos.filter((q) => m.trato[q.quien] >= TRATO.amigo).sort((a, b) => m.trato[b.quien] - m.trato[a.quien])[0];
  if (v) return { quien: 'vecino', id: v.quien, nombre: nombreDe(v.quien) };
  const s = Object.entries(m.renombre).filter(([id, r]) => r >= RENOMBRE.amigo && elSitio(id)).sort((a, b) => b[1] - a[1])[0];
  if (s) return { quien: 'sitio', id: s[0], nombre: `Un vecino de ${elSitio(s[0])!.nombre}` };
  // Uno que ya estuvo adentro con vos también se acuerda.
  const k = m.cabildo.conocidos.find((q) => q !== m.cabildo.preso?.celda);
  return k ? { quien: 'celda', id: k, nombre: enCelda(k).nombre } : null;
}

function esperarRespuesta(m: Mundo, minutos: number, chance: number, si: () => void, no: () => void): void {
  const p = m.cabildo.preso!;
  const vencia = p.hasta;
  const sale = azar(m) < chance;
  // Mientras se espera no se sale solo: primero se sabe qué contestaron.
  p.hasta = Math.max(p.hasta, m.minuto + minutos + CALABOZO.tranco);
  tardar(m, {
    minutos, luego: () => {
      p.hasta = vencia;
      if (sale) return si();
      no();
      if (m.minuto >= vencia - 1) correrPreso(m);
    },
  });
}

function pagar(m: Mundo): boolean {
  const debe = precioSalida(m);
  if (m.jugador.plata < debe) { contar(m, 'No te alcanza la plata.'); return false; }
  m.jugador.plata -= debe;
  liberar(m, 'pago', `Pagaste ${reales(debe)}. El alcaide los contó dos veces y abrió.`);
  return true;
}

function cumplir(m: Mundo): boolean {
  const p = m.cabildo.preso!;
  contar(m, 'Te sentaste a esperar. Los días pasan igual, adentro y afuera.');
  tardar(m, { minutos: Math.ceil(p.hasta - m.minuto) });
  return true;
}

function amigo(m: Mundo): boolean {
  const p = m.cabildo.preso!;
  const a = amigoQueHabla(m);
  if (p.amigo) { contar(m, 'Ya hablaron por vos, y no alcanzó.'); return false; }
  if (!a) { contar(m, 'No tenés quien dé la cara por vos.'); return false; }
  p.amigo = true;
  const K = CALABOZO.amigo;
  if (a.quien === 'companero') { const c = m.companeros.find((q) => q.id === a.id)!; c.lealtad = Math.max(0, c.lealtad - K.cuestaLealtad); }
  if (a.quien === 'vecino') { const q = a.id as keyof Mundo['trato']; m.trato[q] = Math.max(-100, m.trato[q] - K.cuestaTrato); }
  if (a.quien === 'sitio') m.renombre[a.id] = (m.renombre[a.id] ?? 0) - K.cuestaRenombre;
  const chance = K.base - CONDENA[p.por].dias * K.porDia + m.fama / K.fama;
  esperarRespuesta(m, K.minutos, chance,
    () => liberar(m, 'amigo', `${a.nombre} habló con ${autoridad()} y puso la cara. Estás en la calle, y le debés una.`),
    () => contar(m, `${a.nombre} habló con ${autoridad()}. «Que cumpla», fue toda la respuesta.`));
  return true;
}

function defensa(m: Mundo, como: string): boolean {
  const p = m.cabildo.preso!;
  if (p.letrado) { contar(m, '«Ya presenté el escrito. Más no hay.»'); return false; }
  if (como === 'favor') {
    if (m.cabildo.favor !== null) { contar(m, '«Primero cumplí con el favor que me debés.»'); return false; }
    m.cabildo.favor = Math.floor(azar(m) * LETRADO.favores.length);
  } else {
    if (m.jugador.plata < LETRADO.defensa) { contar(m, 'No te alcanza la plata.'); return false; }
    m.jugador.plata -= LETRADO.defensa;
  }
  p.letrado = true;
  esperarRespuesta(m, CALABOZO.defensa.minutos, CALABOZO.defensa.chance + (labia(m) ? CALABOZO.defensa.labia : 0),
    () => liberar(m, 'letrado', `El escrito ${tratoCiudad('letrado').replace('el ', 'del ')} hizo efecto. Te abren con cara de pocos amigos.`),
    () => {
      p.hasta = m.minuto + Math.max(0, p.hasta - m.minuto) / 2;
      contar(m, `${Autoridad()} no te larga, pero el escrito te bajó la condena a la mitad.`);
    });
  return true;
}

export const hayLeva = (m: Mundo): boolean => { const q = mandaEnMontevideo(m.minuto); return q !== null && q !== 'ingles'; };
function leva(m: Mundo): boolean {
  const manda = mandaEnMontevideo(m.minuto);
  const p = m.cabildo.preso!;
  if (manda === 'ingles') { contar(m, 'Los ingleses no toman gente de acá.'); return false; }
  if (!manda) { contar(m, '«Ahora no hay leva. Cumplí, y agradecé.»'); return false; }
  const minutos = CALABOZO.leva.dias * MINUTOS_DIA;
  p.hasta = Math.max(p.hasta, m.minuto + minutos + CALABOZO.tranco);
  tratarBando(m, manda, CALABOZO.leva.bando);
  contar(m, `Te sacan a servir a ${BANDO_DICHO[manda]}: muralla, guardia y pala.`);
  tardar(m, {
    minutos, sirviendo: true, luego: () => {
      m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + CALABOZO.leva.paga);
      liberar(m, 'leva', `Serviste lo pedido. Te largan con ${reales(CALABOZO.leva.paga)} y la causa borrada.`);
    },
  });
  return true;
}

export const esDeNoche = (minuto: number): boolean => { const { hora } = fechaDe(minuto); return hora >= HORAS.noche[0] || hora < HORAS.noche[1]; };
/** La noche es una sola de un día para el otro. */
const nocheDe = (minuto: number): number => diaDe(minuto - HORAS.noche[1] * 60);
export const yaProbo = (m: Mundo): boolean => m.cabildo.preso?.fuga === nocheDe(m.minuto);
export function chanceDeFuga(m: Mundo): number {
  const F = CALABOZO.fuga;
  const p = m.cabildo.preso;
  const ayuda = p && (p.celda === 'portugues' || p.celda === 'charrua') && p.charlas >= 2 ? F.ayuda : 0;
  return Math.min(F.tope, F.chance + (m.yo.sabe['mañas'] / 100) * F.mañas + (m.yo.sabe.monte / 100) * F.monte + ayuda);
}
function fugarse(m: Mundo): boolean {
  const p = m.cabildo.preso!;
  if (!esDeNoche(m.minuto)) { contar(m, 'De día no te movés dos pasos sin que te vean. Esperá la noche.'); return false; }
  if (yaProbo(m)) { contar(m, 'Esta noche el guardia quedó despierto. Otra será.'); return false; }
  p.fuga = nocheDe(m.minuto);
  if (azar(m) < chanceDeFuga(m)) {
    liberar(m, 'fuga', 'Saltaste la tapia, cruzaste las peñas y estás afuera. Ahora te buscan.');
    return true;
  }
  p.hasta = Math.min(p.desde + CALABOZO.tope, p.hasta + CALABOZO.fuga.dias * MINUTOS_DIA);
  const c = m.jugador.cuerpo;
  c.salud = Math.max(CALABOZO.piso.salud, c.salud - CALABOZO.fuga.golpe);
  contar(m, 'Te agarraron en la tapia. Culatazos, y la condena más larga.');
  return true;
}

/** Hasta la noche que viene. */
function esperar(m: Mundo): boolean {
  if (esDeNoche(m.minuto) && !yaProbo(m)) { contar(m, 'Ya es de noche.'); return false; }
  const hoy = diaDe(m.minuto) * MINUTOS_DIA + (HORAS.noche[0] + 1) * 60;
  contar(m, 'Esperaste a que se apagara la última vela.');
  tardar(m, { minutos: (hoy > m.minuto + 60 ? hoy : hoy + MINUTOS_DIA) - m.minuto });
  return true;
}

export function conocer(m: Mundo, quien: Celda): void { if (!m.cabildo.conocidos.includes(quien)) m.cabildo.conocidos.push(quien); }
function conversar(m: Mundo): boolean {
  const p = m.cabildo.preso!;
  const q = enCelda(p.celda);
  const linea = q.charla[p.charlas % q.charla.length]!;
  p.charlas = Math.min(99, p.charlas + 1);
  if (p.charlas === 2) conocer(m, p.celda);
  contar(m, linea);
  tardar(m, { minutos: CALABOZO.charla });
  return true;
}
function aprenderAdentro(m: Mundo): boolean {
  const p = m.cabildo.preso!;
  if (p.aprendio) { contar(m, 'Ya te enseñó lo que podía, con lo que hay acá.'); return false; }
  if (!p.charlas) { contar(m, 'Primero conversen un rato.'); return false; }
  p.aprendio = true;
  conocer(m, p.celda);
  const q = enCelda(p.celda);
  contar(m, q.leccion);
  aprendeVos(m, q.saber, ENSENA.rinde);
  if (p.celda === 'bachiller') m.cabildo.letras = Math.min(LETRADO.lecciones, m.cabildo.letras + 2);
  tardar(m, { minutos: CALABOZO.leccion });
  return true;
}

/** Los pedidos que se hacen desde adentro. null: no es uno de esos. */
export function pedidoPreso(m: Mundo, que: string, dato: string): boolean | null {
  const salidas: Record<string, () => boolean> = {
    pagar: () => pagar(m), cumplir: () => cumplir(m), amigo: () => amigo(m), defensa: () => defensa(m, dato), leva: () => leva(m), fugarse: () => fugarse(m),
    esperar: () => esperar(m), conversar: () => conversar(m), aprender: () => aprenderAdentro(m),
  };
  if (!Object.hasOwn(salidas, que)) return null;
  return !!m.cabildo.preso && !m.muerte && salidas[que]!();
}

/** Devuelve el favor al letrado. */
export function cumplirFavor(m: Mundo): boolean {
  const f = m.cabildo.favor;
  if (f === null) return false;
  const [articulo, cantidad] = LETRADO.favores[f]!;
  if (!tiene(m, articulo) || m.jugador.bolsa.reduce((s, b) => s + (b.articulo === articulo ? b.cantidad : 0), 0) < cantidad) { contar(m, 'Todavía no juntaste lo que te pidió.'); return false; }
  let falta: number = cantidad;
  for (const b of m.jugador.bolsa) {
    if (b.articulo !== articulo || !falta) continue;
    const va = Math.min(falta, b.cantidad);
    b.cantidad -= va;
    falta -= va;
  }
  m.jugador.bolsa = m.jugador.bolsa.filter((b) => b.cantidad > 0);
  m.cabildo.favor = null;
  contar(m, '«Cuentas saldadas. Da gusto tratar con gente de palabra.»');
  return true;
}
