/** Lo que se conoce del país: por dónde se anduvo, lo que contaron y los sitios con nombre. */
import { avisar, cartel } from './avisos.ts';
import { puede } from './destrezas.ts';
import { rastros } from './fauna.ts';
import { cerrado } from './rios.ts';
import { DESTREZA } from './numeros-gente.ts';
import { entero, lista, propio } from './guardado.ts';
import type { Punto } from './mapa.ts';
import { CARTA, TOPES } from './numeros.ts';
import { PAIS, PASOS_RIO } from './pais.ts';
import { SITIOS, abierto, elSitio, nombreSitio, sitioEn, sitiosCerca } from './sitios.ts';
import { aguaAhi, tierraAhi } from './terreno.ts';
import { fechaDe } from './tiempo.ts';
import type { Mundo } from './tipos.ts';
import { elHogar, ranchosDe } from './vivo.ts';

const X0 = Math.floor(PAIS.x0 / CARTA.cuadro);
const Y0 = Math.floor(PAIS.y0 / CARTA.cuadro);
export const CARTA_AN = Math.ceil(PAIS.x1 / CARTA.cuadro) - X0;
export const CARTA_AL = Math.ceil(PAIS.y1 / CARTA.cuadro) - Y0;
const PALABRAS = Math.ceil((CARTA_AN * CARTA_AL) / 32);
export const cartaVacia = (): number[] => new Array<number>(PALABRAS).fill(0);

const indice = (x: number, y: number): number => {
  const cx = Math.floor(x / CARTA.cuadro) - X0;
  const cy = Math.floor(y / CARTA.cuadro) - Y0;
  return cx < 0 || cy < 0 || cx >= CARTA_AN || cy >= CARTA_AL ? -1 : cy * CARTA_AN + cx;
};
/** ¿Se conoce ese punto del mundo? */
export function conocido(m: Mundo, x: number, y: number): boolean {
  const i = indice(x, y);
  return i >= 0 && ((m.visto[i >> 5]! >>> (i & 31)) & 1) === 1;
}
/** Descubre lo que hay alrededor de un punto. */
export function descubrir(m: Mundo, p: Punto, radio: number = CARTA.ve): void {
  const c = CARTA.cuadro;
  for (let y = Math.floor((p.y - radio) / c); y <= Math.floor((p.y + radio) / c); y++)
    for (let x = Math.floor((p.x - radio) / c); x <= Math.floor((p.x + radio) / c); x++) {
      const i = indice(x * c, y * c);
      // El cuadrado entra si lo toca el redondel.
      const cerca = Math.hypot(Math.max(x * c - p.x, 0, p.x - (x + 1) * c), Math.max(y * c - p.y, 0, p.y - (y + 1) * c));
      if (i >= 0 && cerca <= radio) m.visto[i >> 5] = (m.visto[i >> 5]! | (1 << (i & 31))) >>> 0;
    }
}
export function aprender(m: Mundo, sitio: string): boolean {
  if (m.sabe.includes(sitio) || !elSitio(sitio)) return false;
  if (m.sabe.length < TOPES.sitios) m.sabe.push(sitio);
  return true;
}
/** Alguien cuenta lo que hay por ahí: se ve en la carta con los sitios que ya existen. Devuelve sus nombres. */
export function contar(m: Mundo, p: Punto, radio: number = CARTA.cuenta): string[] {
  descubrir(m, p, radio);
  const { anio } = fechaDe(m.minuto);
  return SITIOS.filter((s) => abierto(s, anio) && Math.hypot(s.pos.x - p.x, s.pos.y - p.y) < radio && aprender(m, s.id)).map((s) => nombreSitio(s, anio));
}

export type Marca = { pos: Punto; signo: 'tropa' | 'baguales' | 'paso' | 'cerrado' | 'rancho' | 'hogar' };
/** Lo que quien sabe anota en la carta: tus ranchos, los rastros de alrededor y los pasos antes de llegar. */
export function anotaciones(m: Mundo): Marca[] {
  const vive = elHogar(m);
  const lista: Marca[] = ranchosDe(m).map((o) => ({ pos: o.pos, signo: o === vive ? 'hogar' : 'rancho' }));
  if (puede(m, 'leerRastros')) for (const r of rastros(m, DESTREZA.rastros)) lista.push({ pos: r.pos, signo: r.que });
  if (puede(m, 'baqueano'))
    for (const p of PASOS_RIO) if (Math.hypot(p.pos.x - m.jugador.pos.x, p.pos.y - m.jugador.pos.y) <= DESTREZA.vados) lista.push({ pos: p.pos, signo: cerrado(m, p) ? 'cerrado' : 'paso' });
  return lista;
}

const ultimos = new WeakMap<Mundo, { p: Punto; sitio: string | null }>();
/** Cada cuadro: va marcando la carta y avisa al llegar a un sitio. */
export function moverCarta(m: Mundo): void {
  const { pos } = m.jugador;
  let u = ultimos.get(m);
  if (u && Math.hypot(u.p.x - pos.x, u.p.y - pos.y) < 40) return;
  if (!u) ultimos.set(m, (u = { p: { ...pos }, sitio: null }));
  u.p = { ...pos };
  const ojo = puede(m, 'baqueano') ? DESTREZA.baqueano : 1;
  descubrir(m, pos, CARTA.ve * ojo);
  const { anio } = fechaDe(m.minuto);
  // De lejos ya se ven las casas o el humo.
  for (const s of sitiosCerca(pos.x, pos.y)) if (abierto(s, anio) && Math.hypot(s.pos.x - pos.x, s.pos.y - pos.y) < 700 * ojo) aprender(m, s.id);
  const s = sitioEn(pos, anio);
  if (s && s.id !== u.sitio) { avisar(m, { tipo: 'llegada', sitio: s.id }); cartel(m, `${nombreSitio(s, anio)}.`); }
  u.sitio = s?.id ?? null;
}

/** Cómo se llama donde se está, para la carta: el sitio, el agua cercana o el tipo de campo. */
export function dondeEstoy(m: Mundo, p: Punto = m.jugador.pos): string {
  const { anio } = fechaDe(m.minuto);
  const s = sitioEn(p, anio);
  if (s) return nombreSitio(s, anio);
  if (p.x > 0 && p.y > 0 && p.x < 2048 && p.y < 1536) return 'Tu pago';
  const agua = aguaAhi(p.x, p.y, 110);
  if (agua) return agua;
  const t = tierraAhi(p.x, p.y);
  return t.sierra > 0.4 ? 'En la sierra' : t.banado > 0.4 ? 'En los bañados' : t.palmar > 0.4 ? 'En el palmar' : 'Campo abierto';
}

export function validarCarta(dato: unknown, m: Mundo): void {
  const v = propio(dato, 'visto');
  m.visto = cartaVacia();
  if (Array.isArray(v) && v.length === PALABRAS) m.visto = v.map((q) => entero(q, 0, 0xffffffff, 0));
  m.sabe = [];
  for (const s of lista(propio(dato, 'sabe'), TOPES.sitios)) if (typeof s === 'string' && s.length < 40) aprender(m, s);
}
