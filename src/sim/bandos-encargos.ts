/** Lo que te piden los bandos: llevar un parte, juntar caballos, cueros o víveres, y esconder a uno en tu rancho. Con plazo. */
import { azar as deCelda } from '../arte/lienzo.ts';
import { cartel, reales } from './avisos.ts';
import { pasada } from './bolsa.ts';
import { enFrente, enemigosDe, mandaEn, representa, seFia, tratarBando, vigente } from './bandos.ts';
import { prender } from './cabildo.ts';
import { rancho } from './casas.ts';
import { contar } from './carta.ts';
import { turna } from './charla-oficios.ts';
import { habitante, semillaDe } from './charla-pais.ts';
import { entero, num, propio, uno } from './guardado.ts';
import { dist } from './lugares.ts';
import { montonesDe } from './montones.ts';
import { BANDO, ENCARGO } from './numeros-bandos.ts';
import { TOPES } from './numeros.ts';
import { apuntar } from './salud.ts';
import { cuidaTuGente } from './seguidores.ts';
import { SITIOS, abierto, elSitio, type Sitio } from './sitios.ts';
import { MINUTOS_DIA, azar, fechaDe } from './tiempo.ts';
import type { Articulo, Bulto, Caballo, Forastero, Mundo, Obra } from './tipos.ts';
import { BANDOS, CLASES_ENCARGO, type ClaseEncargo, type Encargo } from './tipos-bandos.ts';

const DE_CUERO: readonly Articulo[] = ['cuero', 'cueroSeco', 'cueroMarcado', 'cueroSecoMarcado', 'suela'];
const DE_BOCA: readonly Articulo[] = ['charque', 'galleta', 'pan', 'queso'];
/** Lo que come el escondido. */
const DE_OLLA: readonly Articulo[] = ['carneAsada', 'carneCruda', 'leche', 'pan', 'queso', 'galleta', 'charque'];
/** El sitio y la persona de un 'idDelSitio:n'. */
export function lugarDe(quien: string): { sitio: Sitio; nombre: string } | null {
  const [id, n] = quien.split(':');
  const sitio = elSitio(id ?? '');
  return sitio && /^\d{1,2}$/.test(n ?? '') && sitio.gente[Number(n)] ? { sitio, nombre: habitante(sitio, Number(n)).nombre } : null;
}
/** Fin del día, tantos días más adelante. */
const hasta = (m: Mundo, dias: number): number => (Math.floor(m.minuto / MINUTOS_DIA) + dias + 1) * MINUTOS_DIA - 1;

/** Lo que esa persona te daría hoy, o null. La misma todo el día. */
export function ofertaDe(m: Mundo, g: Forastero): Encargo | null {
  const b = m.bandos;
  const q = representa(m, g);
  if (!q || b.encargo || m.minuto < b.descanso || b.trato[q] <= BANDO.enemigo) return null;
  if (b.mio && b.mio.cual !== 'propio' && enemigosDe(b.mio.cual, m.minuto).includes(q)) return null;
  const dia = Math.floor(m.minuto / MINUTOS_DIA);
  const al = (k: number): number => deCelda(semillaDe(g.quien) + dia, k, 973);
  const clases: ClaseEncargo[] = ['parte', 'parte', 'caballos', 'cueros', 'viveres', ...(rancho(m) ? ['esconder' as const, 'esconder' as const] : [])];
  let clase = clases[Math.floor(al(1) * clases.length)]!;
  let destino = g.quien;
  let cuanto = 1;
  let paga = 0;
  let dias = 0;
  if (clase === 'parte') {
    const { anio } = fechaDe(m.minuto);
    const lejos = SITIOS.filter((s) => (s.clase === 'pueblo' || s.clase === 'posta') && abierto(s, anio) && s.id !== g.sitio)
      .map((s) => ({ s, d: dist(s.pos, g.pos) })).filter((q) => q.d >= ENCARGO.lejos[0] && q.d <= ENCARGO.lejos[1]).sort((a, c) => a.d - c.d);
    const va = lejos[Math.floor(al(2) * Math.min(8, lejos.length))];
    if (va) {
      // En la posta, al maestro; en el pueblo, al pulpero, que siempre está detrás del mostrador.
      destino = `${va.s.id}:${va.s.gente.findIndex((p) => p.oficio === (va.s.clase === 'posta' ? 'posta' : 'pulpero'))}`;
      paga = Math.min(ENCARGO.parte.tope, Math.round(ENCARGO.parte.paga + va.d / ENCARGO.parte.porPx));
      dias = ENCARGO.parte.dias + Math.ceil(va.d / ENCARGO.parte.porDia);
    } else clase = 'viveres';
  }
  if (clase === 'caballos') { cuanto = al(3) < 0.65 ? 1 : 2; paga = cuanto * ENCARGO.caballos.paga; dias = ENCARGO.caballos.dias; }
  if (clase === 'cueros' || clase === 'viveres') {
    const n = ENCARGO[clase];
    cuanto = n.min + Math.floor(al(4) * (n.max - n.min + 1));
    paga = cuanto * n.paga;
    dias = n.dias;
  }
  if (clase === 'esconder') { paga = ENCARGO.esconder.paga; dias = ENCARGO.esconder.dias; }
  return { clase, bando: q, dador: g.quien, destino, cuanto, entregado: 0, desde: Math.floor(m.minuto), plazo: hasta(m, dias), paga, hambre: 0 };
}

export function tomar(m: Mundo, g: Forastero): boolean {
  const e = ofertaDe(m, g);
  if (!e) { cartel(m, turna(m, 'encargo', ['«Hoy no tengo nada para darte.»', '«Hoy, quieto. Estarse quieto también sirve.»'])); return false; }
  m.bandos.encargo = e;
  if (e.clase === 'parte') contar(m, lugarDe(e.destino)!.sitio.pos, 1200);
  cartel(m, e.clase === 'esconder' ? '«Llega de noche a tu rancho. Que coma, y que nadie lo vea.»' : e.clase === 'parte' ? '«Guardalo bien. Si te paran, no sabés leer.»' : turna(m, 'encargo', ['«Contamos con vos.»', '«Andá. Si te preguntan, hoy no hablamos.»']));
  return true;
}

/** ¿Es a quien hay que darle el encargo? */
export function recibe(m: Mundo, g: Forastero): boolean {
  const e = m.bandos.encargo;
  if (!e || e.clase === 'esconder') return false;
  if (e.clase === 'parte') {
    // Si el que lo esperaba anda con vos o ya no está, lo recibe otro del mismo mostrador.
    return g.quien === e.destino || (g.sitio === e.destino.split(':')[0] && m.companeros.some((c) => c.id === e.destino && c.hace !== 'seFue'));
  }
  return g.quien === e.dador || representa(m, g) === e.bando;
}
const cerca = (m: Mundo, q: Caballo): boolean => q.dueno === 'mio' && q.estado !== 'montado' && dist(q.pos, m.jugador.pos) <= ENCARGO.caballo;
export const caballosParaEntregar = (m: Mundo): Caballo[] => m.caballos.filter((q) => cerca(m, q) && !q.recado && !q.carga.length);
/** Saca hasta n unidades de esos artículos, de la bolsa y de las cargas que estén a mano. */
function juntar(m: Mundo, cuales: readonly Articulo[], n: number): number {
  let van = 0;
  const de: Bulto[][] = [m.jugador.bolsa, ...m.caballos.filter((q) => cerca(m, q)).map((q) => q.carga)];
  for (const bolsa of de) for (let i = bolsa.length - 1; i >= 0 && van < n; i--) {
    const b = bolsa[i]!;
    if (!cuales.includes(b.articulo) || pasada(b, m.minuto)) continue;
    const saca = Math.min(b.cantidad, n - van);
    b.cantidad -= saca;
    van += saca;
    if (!b.cantidad) bolsa.splice(i, 1);
  }
  return van;
}

function cumplido(m: Mundo, e: Encargo, dicho: string): void {
  const b = m.bandos;
  const tarda = !!b.dejados.length && b.mio?.cual === e.bando && !seFia(m);
  b.encargo = null;
  b.descanso = Math.floor(m.minuto) + ENCARGO.descanso;
  b.cumplidos[e.bando] = Math.min(9999, b.cumplidos[e.bando] + 1);
  tratarBando(m, e.bando, tarda ? ENCARGO.exito / 2 : ENCARGO.exito);
  m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + e.paga);
  cartel(m, `${dicho} Te dieron ${reales(e.paga)}.`);
  apuntar(m, 'Cumpliste un encargo.');
}
function fallado(m: Mundo, e: Encargo, dicho: string, trato: number = ENCARGO.fallo): void {
  m.bandos.encargo = null;
  m.bandos.descanso = Math.floor(m.minuto) + ENCARGO.descanso;
  tratarBando(m, e.bando, trato);
  m.fama = Math.max(-100, m.fama + ENCARGO.famaFallo);
  cartel(m, dicho);
  apuntar(m, 'Quedaste mal con un encargo.');
}
export function soltar(m: Mundo): void {
  const e = m.bandos.encargo;
  if (e) fallado(m, e, 'Dejaste el encargo sin hacer. Alguien lo va a anotar.', ENCARGO.soltar);
}

export function entregar(m: Mundo, g: Forastero): boolean {
  const e = m.bandos.encargo;
  if (!e || !recibe(m, g) || !enFrente(m, g.quien)) { cartel(m, turna(m, g.quien, ['«¿A mí? No espero nada.»', '«Te equivocaste de puerta. Y no me lo muestres.»'])); return false; }
  if (e.clase === 'parte') { cumplido(m, e, turna(m, g.quien, ['«Llegó. No preguntes qué dice.»', '«Por fin. Ahora olvidate del camino que hiciste.»'])); return true; }
  let van = 0;
  if (e.clase === 'caballos') {
    for (const q of caballosParaEntregar(m).slice(0, e.cuanto - e.entregado)) { m.caballos.splice(m.caballos.indexOf(q), 1); van++; }
    if (!van) { cartel(m, 'Tienen que estar ahí, sin recado y sin carga.'); return false; }
  } else {
    van = juntar(m, e.clase === 'cueros' ? DE_CUERO : DE_BOCA, e.cuanto - e.entregado);
    if (!van) { cartel(m, e.clase === 'cueros' ? 'No tenés cueros encima.' : 'No tenés charque, galleta, pan ni queso.'); return false; }
  }
  e.entregado += van;
  if (e.entregado >= e.cuanto) cumplido(m, e, turna(m, g.quien, ['«Completo. Se agradece.»', '«Está todo. Conté dos veces, no es por vos.»']));
  else cartel(m, `Van ${e.entregado} de ${e.cuanto}. Falta el resto.`);
  return true;
}

/** Lo que le queda para comer en el rancho. */
export function racionesEn(m: Mundo, casa: Obra): number {
  return montonesDe(m, casa).reduce((s, q) => s + q.bolsa.reduce((t, b) => t + (DE_OLLA.includes(b.articulo) && !pasada(b, m.minuto) ? b.cantidad : 0), 0), 0);
}
function comer(m: Mundo, casa: Obra): boolean {
  const bolsas = [...montonesDe(m, casa).map((q) => q.bolsa), ...(dist(casa.pos, m.jugador.pos) < 200 ? [m.jugador.bolsa] : [])];
  for (const a of DE_OLLA) for (const bolsa of bolsas) {
    const i = bolsa.findIndex((b) => b.articulo === a && !pasada(b, m.minuto));
    if (i < 0) continue;
    if (!--bolsa[i]!.cantidad) bolsa.splice(i, 1);
    return true;
  }
  return false;
}
/** Una noche del que está escondido: come, y a veces llegan a preguntar. */
function noche(m: Mundo, e: Encargo): void {
  const casa = rancho(m);
  if (!casa) { fallado(m, e, 'Sin rancho no hay dónde esconderlo. El hombre se fue.'); return; }
  if (comer(m, casa)) e.hambre = 0;
  else if (++e.hambre >= ENCARGO.esconder.hambre) { fallado(m, e, 'Dos noches sin comer: tu escondido se fue a buscar algo, y no volvió.'); return; }
  else cartel(m, 'Tu escondido se acostó sin comer.');
  const local = mandaEn(casa.pos, m.minuto);
  // Donde mandan los suyos casi no hay quien pregunte.
  const chance = ENCARGO.esconder.hallan * (local === e.bando ? 0.25 : 1) * (m.buscado >= 25 ? 2 : 1) * cuidaTuGente(m);
  if (azar(m) >= chance) return;
  fallado(m, e, 'Llegó una partida al rancho y se lo llevaron. Ahora saben de vos.');
  m.buscado = Math.min(100, m.buscado + ENCARGO.esconder.buscado);
  if (dist(casa.pos, m.jugador.pos) < 400) prender(m, 'bando');
}

export function correrEncargo(m: Mundo, antes: number): void {
  let e = m.bandos.encargo;
  if (!e) return;
  if (e.clase === 'esconder') {
    const veces = (t: number): number => Math.floor((Math.max(t, e!.desde) - ENCARGO.esconder.hora) / MINUTOS_DIA);
    for (let n = veces(Math.min(m.minuto, e.plazo)) - veces(antes); n > 0 && m.bandos.encargo; n--) noche(m, e);
    e = m.bandos.encargo;
    if (e && m.minuto > e.plazo) cumplido(m, e, 'Vinieron a buscar a tu escondido. Se fue vivo, que es lo que valía.');
  } else if (m.minuto > e.plazo) fallado(m, e, 'Se venció el plazo del encargo. No va a caer bien.');
}
/** Llevás un parte encima: de qué bando. Para la partida o la guardia que revise. */
export const llevaParte = (m: Mundo): Encargo['bando'] | null => (m.bandos.encargo?.clase === 'parte' ? m.bandos.encargo.bando : null);

export function validarEncargo(d: unknown, m: Mundo): Encargo | null {
  const clase = uno(propio(d, 'clase'), [...CLASES_ENCARGO, ''] as const, '');
  const bando = uno(propio(d, 'bando'), [...BANDOS, ''] as const, '');
  const dador = propio(d, 'dador');
  const destino = propio(d, 'destino');
  const valido = (s: unknown): s is string => typeof s === 'string' && s.length <= 40 && !!lugarDe(s);
  const cuanto = entero(propio(d, 'cuanto'), 1, 10, 0);
  const plazo = num(propio(d, 'plazo'), 0, m.minuto + 40 * MINUTOS_DIA, -1);
  if (!clase || !bando || !vigente(bando, m.minuto) || !valido(dador) || !valido(destino) || !cuanto || plazo < 0) return null;
  return {
    clase, bando, dador, destino, cuanto, plazo, entregado: entero(propio(d, 'entregado'), 0, cuanto - 1, 0), desde: num(propio(d, 'desde'), 0, m.minuto, 0),
    paga: entero(propio(d, 'paga'), 0, 60, 0), hambre: entero(propio(d, 'hambre'), 0, ENCARGO.esconder.hambre - 1, 0),
  };
}
