/** La bolsa: bultos, peso y carne que se pasa. */
import { CARNE, MALETA, PESO, TOPES } from './numeros.ts';
import { fechaDe } from './tiempo.ts';
import { ARTICULOS, type Articulo, type Bulto, type Mundo } from './tipos.ts';

export const esCarne = (a: Articulo): boolean => a === 'carneCruda' || a === 'carneAsada';
/** Lo que se echa a perder, además de la carne. */
const vence = (a: Articulo): boolean => esCarne(a) || a === 'leche';

/** La carne pasada se ve en la bolsa: la escena pregunta acá. */
export function pasada(b: Bulto, minuto: number): boolean {
  if (b.articulo === 'leche') return minuto - b.nacio >= CARNE.leche;
  if (!esCarne(b.articulo)) return false;
  const limite = b.articulo === 'carneAsada' ? CARNE.asada : fechaDe(b.nacio).estacion === 'verano' ? CARNE.crudaVerano : CARNE.cruda;
  return minuto - b.nacio >= limite;
}

export const tiene = (m: Mundo, articulo: Articulo): boolean => m.jugador.bolsa.some((b) => b.articulo === articulo);
/** Un cuchillo de verdad: para carnear, cavar y matar víboras. */
export const tieneCuchillo = (m: Mundo): boolean => tiene(m, 'facon') || tiene(m, 'caronero');
/** Algo con qué cortar: un cuchillo o, a falta de él, una piedra. */
export const tieneFilo = (m: Mundo): boolean => tieneCuchillo(m) || tiene(m, 'piedra') || tiene(m, 'hachaPiedra');
export const pesoDe = (bolsa: Bulto[]): number => bolsa.reduce((s, b) => s + PESO[b.articulo] * b.cantidad, 0);
export const peso = (m: Mundo): number => pesoDe(m.jugador.bolsa);

// ---------- Los casilleros ----------
export const lugaresBolsa = (m: Mundo): number => TOPES.bultos + (m.jugador.maleta ? MALETA.lugares : 0);

/** El casillero de cada bulto: el suyo si vale y nadie lo tiene; si no, el primero libre. No toca nada. */
function asignar(lista: readonly Bulto[], lugares: number): number[] {
  const tomados = new Set<number>();
  const suyos = lista.map(({ lugar }) => {
    if (lugar === undefined || !Number.isInteger(lugar) || lugar < 0 || lugar >= lugares || tomados.has(lugar)) return -1;
    tomados.add(lugar);
    return lugar;
  });
  let libre = 0;
  return suyos.map((l) => {
    if (l >= 0) return l;
    while (tomados.has(libre)) libre++;
    tomados.add(libre);
    return libre;
  });
}
/** Anota en cada bulto su casillero. */
export function acomodar(lista: Bulto[], lugares: number): void {
  asignar(lista, lugares).forEach((l, i) => { lista[i]!.lugar = l; });
}
/** Para dibujar: un elemento por casillero, con su bulto o nada. */
export function enLugares(lista: readonly Bulto[], lugares: number): (Bulto | null)[] {
  const r: (Bulto | null)[] = Array.from({ length: lugares }, () => null);
  asignar(lista, lugares).forEach((l, i) => { if (l < lugares) r[l] = lista[i]!; });
  return r;
}

/** Dos bultos que pueden ser una sola pila. */
const iguales = (a: Bulto, b: Bulto): boolean => a.articulo === b.articulo && a.calidad === b.calidad && (!vence(a.articulo) || a.nacio === b.nacio);

/** Junta con un bulto igual o abre otro, en su casillero si está libre y si no en el primero. false si no entra. */
export function agregar(bolsa: Bulto[], nuevo: Bulto, lugares: number = TOPES.bultos): boolean {
  const igual = bolsa.find((b) => iguales(b, nuevo) && b.cantidad + nuevo.cantidad <= TOPES.cantidad);
  if (igual) igual.cantidad += nuevo.cantidad;
  else if (bolsa.length < lugares) {
    bolsa.push({ ...nuevo });
    bolsa[bolsa.length - 1]!.lugar = asignar(bolsa, lugares)[bolsa.length - 1]!;
  } else return false;
  return true;
}

export function dar(m: Mundo, articulo: Articulo, cantidad: number, calidad = 1): boolean {
  return agregar(m.jugador.bolsa, { articulo, cantidad, nacio: Math.floor(m.minuto), calidad }, lugaresBolsa(m));
}

/** Un lugar donde se guardan cosas: la lista, sus casilleros, los kilos que aguanta y qué recibe. */
export type Lado = { lista: Bulto[]; lugares: number; kilos: number; admite: (b: Bulto) => boolean };

const cabenPorPeso = (l: Lado, a: Articulo): number => Math.max(0, Math.floor((l.kilos - pesoDe(l.lista)) / PESO[a] + 1e-9));

/**
 * Mueve del casillero desde de un lado al casillero hasta del otro, que puede ser el mismo lado.
 * En vacío, pone; sobre lo igual, junta; sobre otra cosa, se cambian de lugar (solo la pila entera).
 * Con cantidad menor que la pila, la parte. Sin hasta: junto a lo igual y al primer casillero libre.
 * Devuelve cuántas unidades se movieron; 0 si no se puede, y entonces no cambia nada.
 */
export function mover(de: Lado, desde: number, a: Lado, hasta?: number, cantidad?: number): number {
  acomodar(de.lista, de.lugares);
  if (a.lista !== de.lista) acomodar(a.lista, a.lugares);
  const b = de.lista.find((q) => q.lugar === desde);
  if (!b) return 0;
  const pide = cantidad ?? b.cantidad;
  if (!Number.isInteger(pide) || pide < 1 || pide > b.cantidad) return 0;
  const afuera = a.lista !== de.lista;
  if (afuera && !a.admite(b)) return 0;
  const sacar = (n: number): number => {
    b.cantidad -= n;
    if (!b.cantidad) de.lista.splice(de.lista.indexOf(b), 1);
    return n;
  };
  const libre = (): number => enLugares(a.lista, a.lugares).indexOf(null);

  if (hasta === undefined) {
    if (!afuera) {
      // Partir al primer casillero libre.
      const l = libre();
      if (pide === b.cantidad || l < 0) return 0;
      a.lista.push({ ...b, cantidad: pide, lugar: l });
      return sacar(pide);
    }
    let faltan = Math.min(pide, cabenPorPeso(a, b.articulo));
    const van = faltan;
    for (const q of a.lista) {
      if (!faltan) break;
      const n = iguales(q, b) ? Math.min(faltan, TOPES.cantidad - q.cantidad) : 0;
      q.cantidad += n;
      faltan -= n;
    }
    const l = faltan ? libre() : -1;
    if (l >= 0) { a.lista.push({ ...b, cantidad: faltan, lugar: l }); faltan = 0; }
    return sacar(van - faltan);
  }

  if (!Number.isInteger(hasta) || hasta < 0 || hasta >= a.lugares) return 0;
  const q = a.lista.find((k) => k.lugar === hasta);
  if (q === b) return 0;
  if (!q || iguales(q, b)) {
    const n = Math.min(pide, afuera ? cabenPorPeso(a, b.articulo) : pide, q ? TOPES.cantidad - q.cantidad : pide);
    if (n <= 0) return 0;
    if (q) q.cantidad += n;
    else if (n < b.cantidad) a.lista.push({ ...b, cantidad: n, lugar: hasta });
    else {
      // La pila entera: se muda el mismo bulto.
      de.lista.splice(de.lista.indexOf(b), 1);
      a.lista.push(b);
      b.lugar = hasta;
      return n;
    }
    return sacar(n);
  }
  // Otra cosa en el destino: se cambian. De a media pila no hay dónde poner la otra.
  if (pide !== b.cantidad) return 0;
  if (afuera) {
    const pesa = (x: Bulto): number => PESO[x.articulo] * x.cantidad;
    const aguanta = (l: Lado, sale: Bulto, entra: Bulto): boolean => pesa(entra) <= pesa(sale) || pesoDe(l.lista) - pesa(sale) + pesa(entra) <= l.kilos + 1e-9;
    if (!de.admite(q) || !aguanta(a, q, b) || !aguanta(de, b, q)) return 0;
    de.lista[de.lista.indexOf(b)] = q;
    a.lista[a.lista.indexOf(q)] = b;
  }
  q.lugar = desde;
  b.lugar = hasta;
  return pide;
}

/** Junta las pilas iguales y deja todo seguido, por clase de cosa. */
export function ordenar(lista: Bulto[]): void {
  const orden = (b: Bulto): number => ARTICULOS.indexOf(b.articulo);
  const todo = [...lista].sort((a, b) => orden(a) - orden(b) || b.calidad - a.calidad || a.nacio - b.nacio || b.cantidad - a.cantidad);
  const queda: Bulto[] = [];
  for (const b of todo) {
    for (const q of queda) {
      const n = iguales(q, b) ? Math.min(b.cantidad, TOPES.cantidad - q.cantidad) : 0;
      q.cantidad += n;
      b.cantidad -= n;
    }
    if (b.cantidad > 0) queda.push(b);
  }
  queda.forEach((b, i) => { b.lugar = i; });
  lista.splice(0, lista.length, ...queda);
}

/** Saca una unidad del bulto. */
export function gastar(m: Mundo, indice: number): void {
  const b = m.jugador.bolsa[indice]!;
  if (--b.cantidad <= 0) m.jugador.bolsa.splice(indice, 1);
}

/** Gasta el uso de una herramienta, de a partes de 1. Devuelve true si se rompió una. */
export function desgastar(m: Mundo, indice: number, cuanto: number): boolean {
  const b = m.jugador.bolsa[indice]!;
  const queda = b.calidad * b.cantidad - cuanto;
  const enteras = Math.ceil(queda - 1e-6);
  if (enteras <= 0) { m.jugador.bolsa.splice(indice, 1); return true; }
  const rota = enteras < b.cantidad;
  b.cantidad = enteras;
  b.calidad = Math.min(1, queda / enteras);
  return rota;
}

/**
 * Pasa de un bulto de origen a destino lo que dé el peso (kilos: el máximo del destino) y el lugar.
 * Devuelve cuántas unidades pasaron; el resto queda donde estaba.
 */
export function traspasar(origen: Bulto[], b: Bulto, destino: Bulto[], kilos: number, lugares: number = TOPES.bultos): number {
  const porPeso = Math.floor((kilos - pesoDe(destino)) / PESO[b.articulo] + 1e-9);
  let van = Math.max(0, Math.min(b.cantidad, porPeso));
  if (!van) return 0;
  const { lugar: _, ...suyo } = b;
  if (!agregar(destino, { ...suyo, cantidad: van }, lugares)) {
    // Sin lugar para otro bulto: se completa uno igual, si lo hay.
    const igual = destino.find((q) => q.articulo === b.articulo && q.calidad === b.calidad && q.nacio === b.nacio && q.cantidad < TOPES.cantidad);
    if (!igual) return 0;
    van = Math.min(van, TOPES.cantidad - igual.cantidad);
    igual.cantidad += van;
  }
  b.cantidad -= van;
  if (!b.cantidad) origen.splice(origen.indexOf(b), 1);
  return van;
}
