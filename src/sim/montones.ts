/** Las cosas en el mundo: lo tirado, las pilas, arcones, estantes y lo enterrado. */
import { avisar, cartel } from './avisos.ts';
import { esCarne, lugaresBolsa, tieneCuchillo, traspasar } from './bolsa.ts';
import { bolsa as leerBolsa, coordenada, entero, lista, num, propio, uno } from './guardado.ts';
import { dist, techoPropio } from './lugares.ts';
import { CASAS, type Punto } from './mapa.ts';
import { CARNE, MONTON, TOPES } from './numeros.ts';
import type { Articulo, Bulto, Monton, Mundo, Obra } from './tipos.ts';
import { choque, hecha, lugarLibre } from './vivo.ts';

export const CUEROS_SECOS: readonly Articulo[] = ['cueroSeco', 'cueroSecoMarcado'];
export const CUEROS_FRESCOS: readonly Articulo[] = ['cuero', 'cueroMarcado'];
export const esCuero = (a: Articulo): boolean => CUEROS_SECOS.includes(a) || CUEROS_FRESCOS.includes(a);
const esComida = (a: Articulo): boolean => esCarne(a) || a === 'galleta';
/** Lo que sigue estando dos años después en un arcón o tirado. */
export const aguanta = (a: Articulo): boolean => !esCuero(a) && !esComida(a);

export const TOPE_KILOS: Record<Monton['clase'], number> = { suelo: Infinity, escondite: Infinity, pila: MONTON.pila, arcon: MONTON.arcon, estante: MONTON.estante };
const vacio = (q: Monton): boolean => !q.bolsa.length && !q.plata;
const esFijo = (q: Monton): boolean => q.obra !== null || q.casa !== null;
/** Un montón sin nada desaparece; el arcón y el estante no. */
export function limpiar(m: Mundo, q: Monton): void {
  if (vacio(q) && !esFijo(q)) m.montones.splice(m.montones.indexOf(q), 1);
}

export const montonDe = (m: Mundo, o: Obra): Monton | undefined => m.montones.find((q) => q.obra === o.id);
/** Lo que hay a la vista en el rancho y alrededor: lo que puede llevarse un ladrón. */
export const montonesDe = (m: Mundo, rancho: Obra): Monton[] =>
  m.montones.filter((q) => q.clase !== 'escondite' && q.casa === null && Math.hypot(q.pos.x - rancho.pos.x, q.pos.y - (rancho.pos.y - 28)) <= 130);

/** Deja lugar para un montón más: si no hay, se pierde lo tirado más viejo. false: no hay de dónde. */
export function hacerLugar(m: Mundo, salvo?: Monton): boolean {
  if (m.montones.length < TOPES.montones) return true;
  let viejo: Monton | undefined;
  for (const q of m.montones) if (q.clase === 'suelo' && !esFijo(q) && q !== salvo && (!viejo || q.desde < viejo.desde)) viejo = q;
  if (!viejo) return false;
  m.montones.splice(m.montones.indexOf(viejo), 1);
  return true;
}

/**
 * Deja cosas en un lugar, juntándolas con lo que haya a menos de MONTON.suelo px. Los cueros que quedan bajo un techo
 * tuyo forman pila. Devuelve el montón donde quedaron, o null si no hubo lugar. No toca las listas que recibe.
 */
export function dejarEn(m: Mundo, pos: Punto, bultos: readonly Bulto[], plata: number, clase: 'suelo' | 'pila' | 'escondite' = 'suelo'): Monton | null {
  if (clase === 'suelo' && bultos.some((b) => esCuero(b.articulo)) && techoPropio(m, pos)) {
    const resto = bultos.filter((b) => !esCuero(b.articulo));
    const pila = dejarEn(m, pos, bultos.filter((b) => esCuero(b.articulo)), 0, 'pila');
    return resto.length || plata ? dejarEn(m, pos, resto, plata) : pila;
  }
  // Lo que queda a la vista tiene que quedar donde se llega.
  if (clase !== 'escondite') pos = lugarLibre(pos, choque(m));
  const cerca = m.montones.filter((q) => q.clase === clase && !esFijo(q) && dist(q.pos, pos) <= MONTON.suelo);
  let donde: Monton | null = null;
  const nuevo = (): Monton | null => {
    if (!hacerLugar(m, donde ?? undefined)) return null;
    const q: Monton = { id: m.serie++, clase, pos: { x: pos.x, y: pos.y }, bolsa: [], plata: 0, obra: null, casa: null, desde: m.minuto };
    m.montones.push(q);
    cerca.push(q);
    return q;
  };
  for (const b of bultos) {
    const falta = [{ ...b }];
    const suyo = falta[0]!;
    for (const q of cerca) {
      if (!suyo.cantidad) break;
      if (traspasar(falta, suyo, q.bolsa, TOPE_KILOS[clase])) donde = q;
    }
    while (suyo.cantidad) {
      const q = nuevo();
      if (!q || !traspasar(falta, suyo, q.bolsa, TOPE_KILOS[clase])) return null;
      donde = q;
    }
  }
  if (plata) {
    const q = donde ?? cerca[0] ?? nuevo();
    if (!q) return null;
    q.plata = Math.min(TOPES.plata, q.plata + plata);
    donde = q;
  }
  return donde;
}

/** Un montón al que se llega con la mano. */
export function aMano(m: Mundo, id: number): Monton | undefined {
  const q = m.montones.find((c) => c.id === id);
  return q && q.clase !== 'escondite' && dist(q.pos, m.jugador.pos) <= MONTON.radio ? q : undefined;
}

export function meter(m: Mundo, id: number, que: number | 'plata'): boolean {
  const q = aMano(m, id);
  if (!q || q.casa !== null) return false;
  const j = m.jugador;
  if (que === 'plata') {
    const van = Math.min(j.plata, TOPES.plata - q.plata);
    j.plata -= van;
    q.plata += van;
    return van > 0;
  }
  const b = Number.isInteger(que) ? j.bolsa[que] : undefined;
  if (!b) return false;
  if (q.clase === 'pila' && !esCuero(b.articulo)) { cartel(m, 'En la pila van cueros.'); return false; }
  const van = traspasar(j.bolsa, b, q.bolsa, TOPE_KILOS[q.clase]);
  if (!van) cartel(m, 'No entra más.');
  return van > 0;
}

function tomar(m: Mundo, q: Monton, b: Bulto): number {
  const van = traspasar(q.bolsa, b, m.jugador.bolsa, TOPES.peso, lugaresBolsa(m));
  if (van) avisar(m, { tipo: 'consiguio', articulo: b.articulo, cantidad: van });
  return van;
}
function tomarPlata(m: Mundo, q: Monton): number {
  const van = Math.max(0, Math.min(q.plata, TOPES.plata - m.jugador.plata));
  m.jugador.plata += van;
  q.plata -= van;
  return van;
}

export function sacar(m: Mundo, id: number, que: number | 'plata' | 'todo'): boolean {
  const q = aMano(m, id);
  if (!q) return false;
  let sacado = 0;
  if (que === 'todo') {
    sacado = tomarPlata(m, q);
    for (const b of [...q.bolsa]) sacado += tomar(m, q, b);
  } else if (que === 'plata') sacado = tomarPlata(m, q);
  else {
    const b = Number.isInteger(que) ? q.bolsa[que] : undefined;
    if (!b) return false;
    sacado = tomar(m, q, b);
  }
  if (!sacado) {
    if (!vacio(q)) cartel(m, 'No podés cargar más.');
    return false;
  }
  limpiar(m, q);
  return true;
}

export function esconder(m: Mundo, que: number | 'plata'): boolean {
  const j = m.jugador;
  if (!tieneCuchillo(m)) { cartel(m, 'Para cavar hace falta el facón.'); return false; }
  if (que === 'plata') {
    if (!j.plata || !dejarEn(m, j.pos, [], j.plata, 'escondite')) return false;
    j.plata = 0;
  } else {
    const b = Number.isInteger(que) ? j.bolsa[que] : undefined;
    if (!b) return false;
    // El facón con el que se cava no se puede enterrar si es el único.
    if (b.articulo === 'facon' && b.cantidad === 1 && j.bolsa.filter((c) => c.articulo === 'facon').length === 1) { cartel(m, '¿Y con qué lo vas a sacar?'); return false; }
    if (!dejarEn(m, j.pos, [b], 0, 'escondite')) return false;
    j.bolsa.splice(j.bolsa.indexOf(b), 1);
  }
  cartel(m, 'Lo enterraste. Acordate dónde.');
  return true;
}

/** Siempre lleva su rato, se encuentre algo o no. */
export function cavar(m: Mundo): boolean {
  const hallado = m.montones.filter((q) => q.clase === 'escondite' && dist(q.pos, m.jugador.pos) <= MONTON.cavar);
  for (const q of hallado) { q.clase = 'suelo'; q.desde = m.minuto; q.pos = lugarLibre(q.pos, choque(m)); }
  cartel(m, hallado.length ? '¡Ahí estaba!' : 'Cavaste y no había nada.');
  return true;
}

/** Al desarmar: lo que guardaba queda tirado, y las pilas que se quedan sin techo dejan de serlo. */
export function soltarContenido(m: Mundo, o: Obra): void {
  for (const q of [...m.montones]) {
    if (q.obra === o.id) {
      q.obra = null;
      q.clase = 'suelo';
      q.pos = lugarLibre(q.pos, choque(m));
      q.desde = m.minuto;
      limpiar(m, q);
    } else if (q.clase === 'pila' && !techoPropio(m, q.pos)) q.clase = 'suelo';
  }
}

/** La carne que queda al aire se echa a perder. */
export function correrMontones(m: Mundo): void {
  const pasada = (b: Bulto): boolean => esCarne(b.articulo) && m.minuto - b.nacio >= CARNE.asada;
  for (let i = m.montones.length - 1; i >= 0; i--) {
    const q = m.montones[i]!;
    if (q.clase === 'suelo' && q.bolsa.some(pasada)) q.bolsa = q.bolsa.filter((b) => !pasada(b));
    // También los que vaciaron otros: un ladrón, el perro.
    limpiar(m, q);
  }
}

/** En dos años se pudrieron los cueros sin curtir y la comida; lo demás sigue donde quedó. */
export function heredarMontones(m: Mundo): void {
  for (const q of [...m.montones]) {
    if (q.casa !== null) continue;
    q.bolsa = q.bolsa.filter((b) => aguanta(b.articulo));
    limpiar(m, q);
  }
}

export function validarMontones(dato: unknown, m: Mundo): void {
  m.montones = [];
  const esLibre = choque(m);
  for (const d of lista(propio(dato, 'montones'), TOPES.montones)) {
    const id = entero(propio(d, 'id'), 1, 1e9, 0);
    if (!id || m.montones.some((q) => q.id === id)) continue;
    let clase = uno(propio(d, 'clase'), ['suelo', 'pila', 'escondite', 'arcon', 'estante'] as const, 'suelo');
    const casa = CASAS.find((c) => c.id === propio(d, 'casa'))?.id ?? null;
    const obra = m.obras.find((o) => o.id === propio(d, 'obra') && hecha(o) && (o.clase === 'arcon' || o.clase === 'estante'));
    let pos = coordenada(propio(d, 'pos'));
    if (casa) {
      if (m.montones.some((q) => q.casa === casa)) continue;
      clase = 'arcon';
    } else if (obra && (clase === 'arcon' || clase === 'estante')) {
      if (m.montones.some((q) => q.obra === obra.id)) continue;
      clase = obra.clase as 'arcon' | 'estante';
      pos = { ...obra.pos };
    } else if (clase === 'arcon' || clase === 'estante') clase = 'suelo';
    if (!pos) continue;
    const q: Monton = {
      id, clase, pos, bolsa: leerBolsa(propio(d, 'bolsa'), m.minuto), plata: entero(propio(d, 'plata'), 0, TOPES.plata, 0),
      obra: !casa && obra && (clase === 'arcon' || clase === 'estante') ? obra.id : null, casa, desde: num(propio(d, 'desde'), 0, m.minuto, 0),
    };
    if (clase === 'pila') q.bolsa = q.bolsa.filter((b) => esCuero(b.articulo));
    // Lo que está a la vista tiene que quedar donde se llega.
    if (!esFijo(q) && clase !== 'escondite') q.pos = lugarLibre(q.pos, esLibre);
    if (!vacio(q) || esFijo(q)) m.montones.push(q);
  }
  // Un arcón o estante terminado siempre tiene dónde guardar.
  for (const o of m.obras) {
    if ((o.clase !== 'arcon' && o.clase !== 'estante') || !hecha(o) || montonDe(m, o) || m.montones.length >= TOPES.montones) continue;
    m.montones.push({ id: Math.max(0, ...m.montones.map((q) => q.id)) + 1, clase: o.clase, pos: { ...o.pos }, bolsa: [], plata: 0, obra: o.id, casa: null, desde: m.minuto });
  }
}
