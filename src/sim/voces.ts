/**
 * La voz de la deuda: hasta dónde se sabe que no pagaste, y quién te lo dice al pasar. Ver docs/etapa-6.md.
 * Nada de esto se guarda: sale de la fecha de la deuda, así que al pagar se apaga sola. No gasta azar de la partida.
 */
import { azar as deCelda } from '../arte/lienzo.ts';
import { avisar, reales } from './avisos.ts';
import { enBatalla } from './guerra-estado.ts';
import { dist } from './lugares.ts';
import { MESA_PAGO, type Punto } from './mapa.ts';
import { RENOMBRE, TRATO } from './numeros.ts';
import { FIADO, VOZ } from './numeros-pulperia.ts';
import { MESAS, conocido, elParroquiano, mesaCerca, nombreCon, presentes } from './parroquia.ts';
import { elSitio } from './sitios.ts';
import { MINUTOS_DIA } from './tiempo.ts';
import type { Cruce, Deuda, Forastero, Mundo, QuienVecino } from './tipos.ts';

// ---------- Hasta dónde se sabe ----------
/** El minuto en que una deuda pasa a estar atrasada. */
export const vence = (d: Deuda): number => (d.plazo > d.desde ? d.plazo : d.desde + FIADO.atrasa - (d.clase === 'juego' ? FIADO.juego : 0));
/** Desde dónde corre: de lo del pulpero, o de la mesa. Los que andan de pueblo en pueblo la llevan a la mesa más cercana. */
function deDonde(d: Deuda, donde: Punto): Punto {
  const p = elParroquiano(d.con);
  if (d.con === 'pulpero' || p?.delPago) return MESA_PAGO;
  if (p) return MESAS.reduce((a, b) => (dist(b.pos, donde) < dist(a.pos, donde) ? b : a)).pos;
  return elSitio(d.con.split(':')[0]!)?.pos ?? MESA_PAGO;
}
/** Hasta dónde llegó, en píxeles; 0 si todavía no hay nada que contar. Cuanto más se debe, más lejos llega. */
export function alcance(m: Mundo, d: Deuda): number {
  const desde = d.niega ? Math.min(d.desde, m.minuto) : vence(d);
  if (m.minuto < desde) return 0;
  return Math.min(VOZ.pago + d.cuanto * VOZ.porReal, VOZ.pago + ((m.minuto - desde) / MINUTOS_DIA) * VOZ.anda * (d.niega ? VOZ.niega : 1));
}
export const seSabe = (m: Mundo, d: Deuda, donde: Punto = m.jugador.pos): boolean => {
  const r = alcance(m, d);
  return r > 0 && dist(deDonde(d, donde), donde) <= r;
};
/** De lo que se sabe ahí, lo que más da que hablar: primero lo que dijiste que no pagabas, después lo más grande. */
export const deudaSabida = (m: Mundo, donde: Punto): Deuda | undefined => m.deudas.filter((d) => seSabe(m, d, donde))
  .sort((a, b) => Number(!!b.niega) - Number(!!a.niega) || b.cuanto - a.cuanto)[0];

// ---------- Lo que dicen ----------
type Quien = { id: string; pos: Punto; amigo: boolean; /** Ya te conocen de vista. */ vecino: boolean; ciudad: boolean };
const GRITOS = {
  siempre: ['¡Pagá la deuda, amarrete!', '¡Lindo poncho! ¿También lo debés?', '¡Miren quién anda sin pagar!', '¡Para pedir, al galope! ¡Para pagar, al paso!', '¡Escondan la libreta, que ahí viene!', '¡Pagale {a}, che!', '¡Se te cayó algo! ¡Ah, no, era la vergüenza!'],
  juego: ['¡El que pierde, paga!', '¡Para jugar te sobraban ganas! ¡Para pagar te faltan!', '¡Con plata ajena no se juega!', '¡Ahí va uno que canta flor y no paga!'],
  niega: ['¡Ahí va quien dijo que no paga!', '¡Escondan la bolsa, que pasa el que no debe nada!', '¡Hay que tener cara! ¡Pagale {a}!', '¡Ni vergüenza te queda!'],
  ciudad: ['¡Pague lo que debe!', '¡Esa deuda ya tiene canas!', '¡Acá adentro también se sabe lo que debe!', '¡Mucho paseo y poca paga!', '¡Cruce, cruce, que de esa vereda le cobran!'],
  amigo: ['¡{n}! Andan diciendo que debés. Arreglalo.', '{n}, pagale {a}, que ya hablan hasta los perros.', '¡{n}! Arreglá lo de la deuda, que ya me cansé de defenderte.'],
  acreedor: ['¡Acá estoy, eh! ¡Cuando quieras pagar!', '¡Mirá que sé contar hasta {r}!', '¡{r}! ¡No me olvido!'],
} as const;
const DICHOS = {
  siempre: ['¿Así que le debés {r} {a}? Conmigo, al contado.', 'Hablábamos de vos. Bueno, de los {r} que le debés {a}.', 'Me contaron que debés {r}. El que me lo contó debe más, pero de eso no habló.', 'Cada vez que te nombran sube la deuda. Hoy debés {r}, dicen. ¿Es eso o falta?'],
  camino: ['Vos sos {n}, ¿no? Llegó antes el cuento de tu deuda que vos.', 'Por acá no te conocemos, {n}. A tu deuda sí: durmió en la posta.'],
  niega: ['Dicen que {a} le dijiste que no pagabas, y en la cara. Eso corre más que un parejero.', '¿Es cierto que {a} le dijiste que no en la cara? Deber debe cualquiera. Eso no.'],
  ciudad: ['Me dicen que debe {r}. Acá las paredes oyen, y después conversan.', 'Lo de su deuda se comentó a la salida de misa. Antes que el sermón.', 'Debe {r}, ¿verdad? No se sonroje, que en esta cuadra debemos todos. Menos, eso sí.'],
  amigo: ['Andan diciendo que le debés {r} {a}. Yo digo que vas a pagar. No me hagas quedar mal.', '{n}, lo de tu deuda ya me lo contaron tres. A los tres les dije que se metieran en lo suyo.'],
  acreedor: ['Son {r}. Lo digo por si se te pasó.', 'Te vi venir y pensé: ahí vienen mis {r}. ¿Vienen?', 'Buenas. Traés lo mío, me imagino. O una buena historia.', 'No te voy a hablar de la deuda. Te miro, nomás.'],
  cura: ['«Perdónanos nuestras deudas» es del Padrenuestro, no de la pulpería. Son {r}. Andá y pagá.', 'Recé por su deuda de {r}. El cielo me contestó que pague usted.', 'Le debe {r} {a}, me dicen. De penitencia, páguele. Y dos avemarías, por la cara.'],
} as const;
/** «a Mosquera», «al Zurdo Funes». */
export const aQuien = (con: string): string => { const n = nombreCon(con); return n.startsWith('El ') ? `al ${n.slice(3)}` : `a ${n}`; };
const poner = (m: Mundo, d: Deuda, frase: string): string => frase.replace('{n}', () => m.nombre).replace('{a}', () => aQuien(d.con)).replace('{r}', () => reales(d.cuanto));
const cuenta = (s: string): number => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 99991, 7);
const hoy = (m: Mundo): number => Math.floor(m.minuto / MINUTOS_DIA);
/** Cada cual, cada día, tiene una de tres: te lo grita, te lo dice si le hablás, o se lo calla. */
const boca = (m: Mundo, id: string): number => deCelda(hoy(m), cuenta(id), 831);
/** Cada día la que sigue: la misma persona no repite la de ayer. */
const elegir = (m: Mundo, id: string, l: readonly string[]): string => l[(hoy(m) + cuenta(id)) % l.length]!;
const grito = (m: Mundo, q: Quien, d: Deuda): string =>
  poner(m, d, elegir(m, q.id, d.con === q.id ? GRITOS.acreedor : q.amigo ? GRITOS.amigo : q.ciudad ? GRITOS.ciudad : d.niega ? GRITOS.niega : d.clase === 'juego' ? GRITOS.juego : GRITOS.siempre));

/** La gente de los pueblos y las estancias. En los toldos las cuentas de la pulpería no le importan a nadie. */
const delSitio = (m: Mundo, g: Forastero): Quien | null => {
  const s = elSitio(g.sitio);
  return !s || s.clase === 'toldos' || g.oficio === 'soldado' || g.oficio === 'oficial' ? null
    : { id: g.quien, pos: g.pos, amigo: (m.renombre[g.sitio] ?? 0) >= RENOMBRE.amigo, vecino: false, ciudad: s.clase === 'ciudad' };
};
const delPago = (m: Mundo, quien: QuienVecino, pos: Punto): Quien => ({ id: quien, pos, amigo: m.trato[quien] >= TRATO.amigo, vecino: true, ciudad: false });
function dicho(m: Mundo, q: Quien | null, cura = false): string | null {
  const d = q && deudaSabida(m, q.pos);
  if (!d) return null;
  // Al que le debés no se le pasa nunca.
  if (d.con !== q.id && (boca(m, q.id) < VOZ.grita || boca(m, q.id) >= VOZ.dice)) return null;
  return poner(m, d, elegir(m, q.id, d.con === q.id ? DICHOS.acreedor : cura ? DICHOS.cura : q.amigo ? DICHOS.amigo : q.ciudad ? DICHOS.ciudad
    : d.niega ? DICHOS.niega : q.vecino ? DICHOS.siempre : [...DICHOS.siempre, ...DICHOS.camino]));
}
/** Lo que dice de tu deuda al saludar, o null si hoy no la nombra. */
export const dichoSitio = (m: Mundo, g: Forastero): string | null => dicho(m, delSitio(m, g), g.oficio === 'cura');
export const dichoVecino = (m: Mundo, quien: QuienVecino): string | null => dicho(m, delPago(m, quien, MESA_PAGO));
/** Al preguntar qué se cuenta, sale siempre. */
export function cuentoDeuda(m: Mundo, donde: Punto): string | null {
  const d = deudaSabida(m, donde);
  return d ? poner(m, d, d.niega ? 'Y de vos, que {a} le debés {r} y le dijiste que no pagabas.' : 'Y de vos, que le debés {r} {a} y mirás para otro lado.') : null;
}
/** Lo que te grita quien viene por el camino, o null. */
export function gritoCruce(m: Mundo, c: Cruce): string | null {
  if (c.clase !== 'tropero' && c.clase !== 'chasque' && c.clase !== 'mercachifle') return null;
  const d = deudaSabida(m, c.pos);
  return d && boca(m, c.nombre) < VOZ.camino ? grito(m, { id: c.nombre, pos: c.pos, amigo: false, vecino: false, ciudad: false }, d) : null;
}

// ---------- Al pasar ----------
type Memoria = { dia: number; ya: Set<string>; mira: number; calla: number };
const memorias = new WeakMap<Mundo, Memoria>();
/** Cada tanto, alguien te lo grita al pasar. Cada persona, una vez por día. */
export function moverVoces(m: Mundo): void {
  if (!m.deudas.length) return;
  let v = memorias.get(m);
  if (!v) memorias.set(m, (v = { dia: -1, ya: new Set(), mira: 0, calla: 0 }));
  if (m.minuto < v.mira) return;
  v.mira = m.minuto + VOZ.mira;
  if (m.minuto < v.calla || m.jugador.durmiendo || m.muerte || m.pinas || m.cobrador || (m.mesa && !m.mesa.fin) || m.cabildo.preso || m.guerra.preso || enBatalla(m)) return;
  const { pos } = m.jugador;
  if (!deudaSabida(m, pos)) return;
  if (v.dia !== hoy(m)) { v.dia = hoy(m); v.ya.clear(); }
  const mesa = mesaCerca(m, VOZ.oye + 60);
  const cerca: (Quien | null)[] = [
    ...m.vecinos.filter((q) => q.presente).map((q) => delPago(m, q.quien, q.pos)),
    // El cura no grita: lo dice bajito, que es peor.
    ...m.gente.filter((g) => g.oficio !== 'cura').map((g) => delSitio(m, g)),
    ...(mesa ? presentes(m, mesa.id).filter((q) => !m.companeros.some((c) => c.id === q.quien.id))
      .map((q): Quien => ({ id: q.quien.id, pos: q.pos, amigo: conocido(m, q.quien.id).aprecio >= TRATO.amigo, vecino: true, ciudad: false })) : []),
  ];
  for (const q of cerca) {
    if (!q || v.ya.has(q.id) || dist(q.pos, pos) > VOZ.oye) continue;
    const d = deudaSabida(m, q.pos);
    if (!d || boca(m, q.id) >= VOZ.grita) continue;
    v.ya.add(q.id);
    v.calla = m.minuto + VOZ.calla;
    avisar(m, { tipo: 'grito', donde: { ...q.pos }, texto: grito(m, q, d) });
    return;
  }
}
