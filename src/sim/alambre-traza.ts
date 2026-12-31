/**
 * Por dónde va el alambre: líneas de este a oeste y tramos de norte a sur entre ellas, siempre los mismos.
 * Cada campo se cierra en su año, y el año antes se lo ve en obra. Donde hay camino real, agua o un lugar poblado, el alambre se corta.
 */
import { azar, ruido } from '../arte/lienzo.ts';
import type { Objeto, Tipo } from './cosas.ts';
import { PAIS, type Punto } from './pais.ts';
import { abierto, sitiosCerca } from './sitios.ts';
import { enRancherio } from './sueltos-lugares.ts';
import { orillaAgua, orillaCamino, orillaCosta } from './terreno.ts';
import type { Articulo } from './tipos.ts';
import { enCiudad, enCiudadela } from './traza.ts';

/** Un tramo: de poste a poste. */
export const TRAMO = 32;
const FILA = 1152;
const COLUMNA = 1408;
const POR_SECCION = COLUMNA / TRAMO;
const ZONA = 512;
/** El año en que empieza la obra en el campo más adelantado. Antes no hay nada que calcular. */
export const PRIMER_ALAMBRE = 1871;
export const TIPOS_ALAMBRE = ['alambre', 'alambreV', 'portera', 'porteraV'] as const satisfies readonly Tipo[];
export const esPortera = (o: Pick<Objeto, 'tipo'>): boolean => o.tipo === 'portera' || o.tipo === 'porteraV';
export const esAlambre = (o: Pick<Objeto, 'tipo'>): boolean => o.tipo === 'alambre' || o.tipo === 'alambreV';

/** Antes del alambre no hay tenaza que vender. */
export const seVende = (articulo: Articulo, anio: number): boolean => articulo !== 'tenaza' || anio >= PRIMER_ALAMBRE;

const a32 = (n: number): number => Math.round(n / TRAMO) * TRAMO;
const enPago = (x: number, y: number): boolean => x > -TRAMO && y > -TRAMO && x < 2048 + TRAMO && y < 1536 + TRAMO;

/** Año en que ese campo queda cerrado. Primero el litoral y el sur; al final, el norte y la frontera. */
export function anioAlambre(x: number, y: number): number {
  if (x > -1400 && y > -1400 && x < 3400 && y < 2900) return 1874;
  const oeste = (x - PAIS.x0) / (PAIS.x1 - PAIS.x0) / 0.55;
  const sur = (PAIS.y1 - y) / (PAIS.y1 - PAIS.y0) / 0.6;
  return 1872 + Math.max(0, Math.min(9, Math.round(Math.min(oeste, sur) * 9 + (ruido(x, y, 5200, 901) - 0.5) * 3)));
}

// ---------- Las líneas ----------
/** Altura de la línea j, de este a oeste. */
const filaY = (j: number): number => a32(j * FILA + (azar(j, 7, 902) - 0.5) * 320);
/** Lugar del tramo k de norte a sur, entre la línea j y la que sigue. */
const columnaX = (k: number, j: number): number => a32(k * COLUMNA + (azar(k, j, 903) - 0.5) * 640);

/** El potrero de la estancia del pago, puesto a mano: adentro quedan el casco, el corral y las rondas de los peones. */
const PAGO = { x0: 960, x1: 1536, y0: 128, y1: 864, porteras: { norte: 1376, sur: 1184, oeste: 416, este: 640 } } as const;

let anio = 0;
const crudos = new Map<string, boolean>();
const porteras = new Map<string, number | null>();
/** Los lugares poblados cambian con el año. */
function delAnio(a: number): void {
  if (a === anio) return;
  anio = a;
  crudos.clear();
  porteras.clear();
}

/** ¿Hay dónde clavar? Lejos del camino, del agua y de la gente. */
function firme(x: number, y: number): boolean {
  if (enCiudad(x, y) || enCiudadela(x, y) || orillaCosta(x, y) < 70) return false;
  if (orillaAgua(x, y) < 8 || orillaCamino(x, y) < 24) return false;
  // Se arriman a la orilla que el alambre dejó, no al revés: ahí no hubo nunca.
  if (enRancherio(x, y, 9999)) return false;
  return sitiosCerca(x, y).every((s) => !abierto(s, anio) || Math.hypot((x - s.pos.x) / s.radio, (y - s.pos.y) / (s.radio * 0.9)) > 1.08);
}
type Sentido = 'h' | 'v';
/** Tramo n de una línea: en 'h', de x = 32n a 32n + 32; en 'v', de y = 32n − 32 a 32n. fijo: la altura o el lugar de la línea. */
function crudo(s: Sentido, fijo: number, n: number): boolean {
  const k = `${s}${fijo},${n}`;
  let r = crudos.get(k);
  if (r === undefined) crudos.set(k, (r = s === 'h' ? [0, 16, 32].every((d) => firme(n * TRAMO + d, fijo - 2)) : [0, -16, -32].every((d) => firme(fijo, n * TRAMO + d))));
  return r;
}
/** Menos de tres tramos seguidos no cierran nada: no se hacen. */
const hay = (s: Sentido, fijo: number, n: number): boolean => {
  if (!crudo(s, fijo, n)) return false;
  const [a, b] = [crudo(s, fijo, n - 1), crudo(s, fijo, n + 1)];
  return (a && b) || (a && crudo(s, fijo, n - 2)) || (b && crudo(s, fijo, n + 2));
};

/** Los tramos que van de una punta a la otra de ese pedazo de línea. */
type Pedazo = { s: Sentido; fijo: number; desde: number; hasta: number; /** Lugar elegido para la portera, si está puesta a mano. */ mano?: number };
const pagoH = (y: number, x: number): Pedazo => ({ s: 'h', fijo: y, desde: PAGO.x0 / TRAMO, hasta: PAGO.x1 / TRAMO - 1, mano: x / TRAMO });
const pagoV = (x: number, y: number): Pedazo => ({ s: 'v', fijo: x, desde: PAGO.y0 / TRAMO + 1, hasta: PAGO.y1 / TRAMO, mano: y / TRAMO });
const DEL_PAGO: readonly Pedazo[] = [pagoH(PAGO.y0, PAGO.porteras.norte), pagoH(PAGO.y1, PAGO.porteras.sur), pagoV(PAGO.x0, PAGO.porteras.oeste), pagoV(PAGO.x1, PAGO.porteras.este)];

const centro = (q: Pedazo): Punto => (q.s === 'h' ? { x: ((q.desde + q.hasta + 1) / 2) * TRAMO, y: q.fijo } : { x: q.fijo, y: ((q.desde + q.hasta) / 2) * TRAMO });
const fuera = (q: Pedazo, n: number): boolean => (q.mano === undefined && (q.s === 'h' ? enPago(n * TRAMO + 16, q.fijo) : enPago(q.fijo, n * TRAMO - 16)));

/**
 * El primer tramo de los dos que ocupa la portera, o null. Hay una por pedazo, salvo donde ya pasa el camino.
 * En 'h' los dos quedan en la misma zona del mapa; en 'v' manda el de abajo.
 */
function porteraDe(q: Pedazo): number | null {
  const k = `${q.s}${q.fijo},${q.desde}`;
  const ya = porteras.get(k);
  if (ya !== undefined) return ya;
  let r: number | null = null;
  const largo = q.hasta - q.desde + 1;
  const quiere = q.mano ?? q.desde + Math.floor(largo * (0.35 + azar(q.fijo, q.desde, 904) * 0.3));
  let camino = false;
  if (q.mano === undefined) for (let n = q.desde; n <= q.hasta && !camino; n++) camino = q.s === 'h' ? orillaCamino(n * TRAMO + 16, q.fijo) < 24 : orillaCamino(q.fijo, n * TRAMO - 16) < 24;
  if (!camino) for (let d = 0; d < largo && r === null; d++) for (const n of d ? [quiere + d, quiere - d] : [quiere]) {
    if (n < q.desde + 2 || n + 1 > q.hasta - 2 || fuera(q, n) || fuera(q, n + 1)) continue;
    if (q.s === 'h' && ((n + 1) * TRAMO) % ZONA === 0) continue;
    if (![-1, 0, 1, 2].every((i) => hay(q.s, q.fijo, n + i))) continue;
    if (q.s === 'h' && llegaColumna(q, n)) continue;
    r = n;
    break;
  }
  porteras.set(k, r);
  return r;
}
/** ¿Un tramo de norte a sur termina justo ahí? */
function llegaColumna(q: Pedazo, n: number): boolean {
  if (q.mano !== undefined) return false;
  const j = Math.round(q.fijo / FILA);
  const x = (n + 1) * TRAMO;
  for (const fila of [j - 1, j]) for (let k = Math.floor(x / COLUMNA) - 1; k <= Math.floor(x / COLUMNA) + 2; k++) if (Math.abs(columnaX(k, fila) - x) < 80) return true;
  return false;
}

/** Los pedazos que tocan esa zona. */
function pedazosDe(zx: number, zy: number): Pedazo[] {
  const x0 = zx * ZONA;
  const y0 = zy * ZONA;
  const r: Pedazo[] = [];
  for (let j = Math.floor((y0 - 200) / FILA); j <= Math.ceil((y0 + ZONA + 200) / FILA); j++) {
    const y = filaY(j);
    if (y >= y0 && y < y0 + ZONA) for (let k = Math.floor(x0 / COLUMNA); k <= Math.floor((x0 + ZONA - 1) / COLUMNA); k++) r.push({ s: 'h', fijo: y, desde: k * POR_SECCION, hasta: (k + 1) * POR_SECCION - 1 });
  }
  for (let j = Math.floor((y0 - 200) / FILA) - 1; j <= Math.ceil((y0 + ZONA + 200) / FILA); j++) {
    const [arriba, abajo] = [filaY(j), filaY(j + 1)];
    if (abajo < y0 || arriba >= y0 + ZONA) continue;
    for (let k = Math.floor((x0 - 320) / COLUMNA); k <= Math.ceil((x0 + ZONA + 320) / COLUMNA); k++) {
      const x = columnaX(k, j);
      if (x >= x0 && x < x0 + ZONA) r.push({ s: 'v', fijo: x, desde: arriba / TRAMO + 1, hasta: abajo / TRAMO });
    }
  }
  if (zx >= 0 && zy >= 0 && zx < 4 && zy < 3) r.push(...DEL_PAGO);
  return r;
}

/** De acá para arriba, los ids del alambre: zona × 64 + lugar en la zona. */
export const PRIMER_ID_ALAMBRE = 200_000_000;
const TROZOS = ZONA / TRAMO;

/** Todo el alambre de una zona, en ese año. numero: el de la zona, para los ids. */
export function alambreDeZona(zx: number, zy: number, a: number, numero: number): Objeto[] {
  if (a < PRIMER_ALAMBRE) return [];
  delAnio(a);
  const r: Objeto[] = [];
  const base = PRIMER_ID_ALAMBRE + numero * 64;
  for (const q of pedazosDe(zx, zy)) {
    const c = centro(q);
    const cierra = anioAlambre(c.x, c.y);
    if (a < cierra - 1) continue;
    const obra = a < cierra;
    const puerta = porteraDe(q);
    for (let n = q.desde; n <= q.hasta; n++) {
      const x = q.s === 'h' ? n * TRAMO + 16 : q.fijo;
      const y = q.s === 'h' ? q.fijo : n * TRAMO;
      if (Math.floor(x / ZONA) !== zx || Math.floor(y / ZONA) !== zy || fuera(q, n) || !hay(q.s, q.fijo, n)) continue;
      const id = base + (q.s === 'h' ? n - zx * TROZOS : TROZOS + n - zy * TROZOS);
      if (obra) { r.push({ id, tipo: 'alambreObra', x, y, variante: Math.floor(azar(n, q.fijo, 905) * 4), espejo: azar(n, q.fijo, 906) < 0.5 }); continue; }
      if (puerta !== null && (n === puerta || n === puerta + 1)) {
        if (q.s === 'h' && n === puerta) r.push({ id, tipo: 'portera', x: x + 16, y, variante: 0, espejo: false });
        if (q.s === 'v' && n === puerta + 1) r.push({ id, tipo: 'porteraV', x, y, variante: 0, espejo: false });
        continue;
      }
      // En las puntas, poste grueso con su puntal: es el que aguanta el tirón.
      const antes = n > q.desde - 1 && !hay(q.s, q.fijo, n - 1);
      const despues = !hay(q.s, q.fijo, n + 1);
      r.push(q.s === 'h' ? { id, tipo: 'alambre', x, y, variante: antes || despues ? 2 : n & 1, espejo: despues } : { id, tipo: 'alambreV', x, y, variante: antes ? 2 : despues ? 3 : n & 1, espejo: false });
    }
  }
  return r;
}

/** ¿Pasa la línea por ahí? Lo que quiera crecer en ese lugar se limpió para clavar. */
export function sobreLinea(x: number, y: number, a: number): boolean {
  if (a < PRIMER_ALAMBRE) return false;
  delAnio(a);
  const cerca = (q: Pedazo): boolean => {
    const c = centro(q);
    if (a < anioAlambre(c.x, c.y) - 1) return false;
    const n = q.s === 'h' ? Math.floor(x / TRAMO) : Math.ceil(y / TRAMO);
    return n >= q.desde && n <= q.hasta && Math.abs((q.s === 'h' ? y - 4 : x) - q.fijo) < 15 && !fuera(q, n) && hay(q.s, q.fijo, n);
  };
  // Primero la cuenta barata: casi todo cae lejos de cualquier línea.
  if (enPago(x, y)) return DEL_PAGO.some(cerca);
  const j = Math.round((y - 4) / FILA);
  for (const fila of [j - 1, j, j + 1]) if (Math.abs(filaY(fila) - y + 4) < 15) { const k = Math.floor(x / COLUMNA); if (cerca({ s: 'h', fijo: filaY(fila), desde: k * POR_SECCION, hasta: (k + 1) * POR_SECCION - 1 })) return true; }
  for (const fila of [j - 1, j]) {
    const [arriba, abajo] = [filaY(fila), filaY(fila + 1)];
    if (y <= arriba || y > abajo) continue;
    const k = Math.round(x / COLUMNA);
    for (const kk of [k - 1, k, k + 1]) { const fijo = columnaX(kk, fila); if (Math.abs(fijo - x) < 15 && cerca({ s: 'v', fijo, desde: arriba / TRAMO + 1, hasta: abajo / TRAMO })) return true; }
  }
  return false;
}

/** Donde trabaja una cuadrilla: el medio de un pedazo en obra. n: su primer tramo. */
export type Cuadrilla = { id: string; s: Sentido; fijo: number; n: number; pos: Punto };
/** Tramos que hace una cuadrilla en el año, a la vista. */
export const FRENTE = 12;
/** Las que hay cerca de p en ese año. */
export function cuadrillasCerca(p: Punto, radio: number, a: number): Cuadrilla[] {
  if (a < PRIMER_ALAMBRE) return [];
  delAnio(a);
  const r = new Map<string, Cuadrilla>();
  for (let zy = Math.floor((p.y - radio) / ZONA); zy <= Math.floor((p.y + radio) / ZONA); zy++) for (let zx = Math.floor((p.x - radio) / ZONA); zx <= Math.floor((p.x + radio) / ZONA); zx++)
    for (const q of pedazosDe(zx, zy)) {
      const c = centro(q);
      const id = `${q.s}${q.fijo},${q.desde}`;
      if (r.has(id) || anioAlambre(c.x, c.y) !== a + 1) continue;
      const medio = Math.floor((q.desde + q.hasta) / 2);
      for (let d = 0; d < 14; d++) {
        const n = medio + (d & 1 ? -(d + 1) / 2 : d / 2);
        if (!Array.from({ length: FRENTE }, (_, i) => n + i).every((i) => i <= q.hasta && !fuera(q, i) && hay(q.s, q.fijo, i))) continue;
        const pos = q.s === 'h' ? { x: n * TRAMO + 16, y: q.fijo } : { x: q.fijo, y: n * TRAMO };
        if (Math.hypot(pos.x - p.x, pos.y - p.y) <= radio) r.set(id, { id, s: q.s, fijo: q.fijo, n, pos });
        break;
      }
    }
  return [...r.values()];
}
/** El lugar del tramo i de esa cuadrilla. */
export const tramoDe = (c: Cuadrilla, i: number): Punto => (c.s === 'h' ? { x: c.pos.x + i * TRAMO, y: c.pos.y } : { x: c.pos.x, y: c.pos.y + i * TRAMO });
