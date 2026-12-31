/**
 * El país por zonas de 512 px: qué hay parado en cada una. Se arma al acercarse, siempre igual, y se puede tirar cuando sobra.
 * El pago del principio entrega sus objetos ya hechos; el resto se siembra por celdas de 32×16, una cosa como mucho en cada una.
 */
import { PRIMER_ID_ALAMBRE, alambreDeZona, sobreLinea } from './alambre-traza.ts';
import { CLAROS } from './campanas.ts';
import { azar, ruido } from '../arte/lienzo.ts';
import { TIPOS, type Objeto, type Tipo } from './cosas.ts';
import { PAIS, type Punto } from './pais.ts';
import { abierto, objetoDeSitio, sitiosCerca } from './sitios.ts';
import { enRancherio } from './sueltos-lugares.ts';
import { enCiudad, enCiudadela } from './traza.ts';
import { mes } from './tiempo.ts';
import { RADIO_PASO, hondoEnPaso, orillaAgua, orillaCamino, orillaCosta, pasoEn, tierraAhi } from './terreno.ts';

export const TROZO = 512;
export const PAGO_AN = 2048;
export const PAGO_AL = 1536;
const CX = 32;
const CY = 16;
const POR_ZONA = (TROZO / CX) * (TROZO / CY);
const ZX0 = Math.floor(PAIS.x0 / TROZO) - 2;
const ZY0 = Math.floor(PAIS.y0 / TROZO) - 2;
const ZAN = Math.ceil(PAIS.x1 / TROZO) + 2 - ZX0;
const ZAL = Math.ceil(PAIS.y1 / TROZO) + 2 - ZY0;
/** Los ids de afuera del pago empiezan acá; los de los lugares, en 90 millones. */
const PRIMER_ID = 100_000;
export const ULTIMO_ID = PRIMER_ID + ZAN * ZAL * POR_ZONA - 1;
const deZona = (zx: number, zy: number): number => (zy - ZY0) * ZAN + zx - ZX0;

let pago: readonly Objeto[] = [];
export function registrarPago(l: readonly Objeto[]): void { pago = l; limpiarZonas(); }
/** Años en que se funda o se deja algún lugar, se tiran las murallas o avanza el alambre. */
const CAMBIOS = [1801, 1804, 1805, 1809, 1812, 1817, 1821, 1829, 1830, 1832, 1871, 1872, 1873, 1874, 1875, 1876, 1877, 1878, 1879, 1880, 1881];
/** El último año en que cambió el mapa: con el mismo, el suelo es el mismo. */
export const epocaDe = (a: number): number => CAMBIOS.reduce((u, q) => (q <= a ? q : u), 1797);
let anio = 1797;
let mesHoy = 0;
let fundados = 1797;
/** Avisa el año en que se está, y el mes para lo que cambió a mitad de año. Devuelve true si cambió algo del mapa. */
export function anioDelMapa(a: number, k: number = mes(a, 1)): boolean {
  mesHoy = k;
  if (a === anio) return false;
  anio = a;
  const ahora = epocaDe(a);
  if (ahora === fundados) return false;
  fundados = ahora;
  limpiarZonas();
  return true;
}
export const anioActual = (): number => anio;
/** El mes de juego en que se está, como lo cuenta tiempo.ts. */
export const mesActual = (): number => mesHoy;

const enPago = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < PAGO_AN && y < PAGO_AL;
const AIRE: Partial<Record<Tipo, number>> = { sauce: 32, tala: 26, coronilla: 26, ceibo: 32, palmera: 26, espinillo: 22, roca: 40, ombu: 64, piedra: 18 };

/** Lo que se limpia del pago para clavar el alambre. */
const MONTE: readonly Tipo[] = ['tala', 'espinillo', 'sauce', 'coronilla', 'mata', 'pajonal', 'piedra'];

type Brote = { x: number; y: number; tipo: Tipo; fuerza: number };
/** Lo que quiere nacer en esa celda, sin mirar a las vecinas. */
function brote(cx: number, cy: number): Brote | null {
  const x = cx * CX + 3 + Math.floor(azar(cx, cy, 801) * (CX - 6));
  const y = cy * CY + 2 + Math.floor(azar(cx, cy, 802) * (CY - 4));
  if (enPago(x, y) || enCiudad(x, y) || enCiudadela(x, y)) return null;
  const agua = orillaAgua(x, y);
  if (agua < 8 || orillaCamino(x, y) < 14 || sobreLinea(x, y, anio) || enRancherio(x, y, anio)) return null;
  const vado = pasoEn(x, y);
  // El paso queda despejado: se tiene que ver de lejos por dónde se cruza.
  if (vado && hondoEnPaso(vado, x, y) < RADIO_PASO) return null;
  if (agua < 90) for (const dy of [-60, -30, 30, 60]) { const p = pasoEn(x, y + dy); if (p?.camino) return null; }
  for (const s of sitiosCerca(x, y)) if (abierto(s, anio) && Math.hypot((x - s.pos.x) / s.radio, (y - s.pos.y) / (s.radio * 0.85)) < 1 + (ruido(x, y, 60, 803) - 0.5) * 0.3) return null;
  for (const c of CLAROS) if (Math.abs(x - c.pos.x) < c.rx && Math.hypot((x - c.pos.x) / c.rx, (y - c.pos.y) / c.ry) < 1 + (ruido(x, y, 60, 803) - 0.5) * 0.3) return azar(cx, cy, 804) < 0.03 ? { x, y, tipo: azar(cx, cy, 805) < 0.6 ? 'mata' : 'cardo', fuerza: azar(cx, cy, 806) } : null;
  const suerte = azar(cx, cy, 804);
  const cual = azar(cx, cy, 805);
  const t = tierraAhi(x, y);
  const da = (tipo: Tipo): Brote => ({ x, y, tipo, fuerza: azar(cx, cy, 806) });
  const costa = orillaCosta(x, y);
  // Playa: arena y poco más.
  if (costa < 90) return suerte < 0.02 ? da('mata') : suerte < 0.05 + (costa > 60 ? 0.1 : 0) ? da('pajonal') : null;
  // Monte de ribera, más ancho y cerrado donde el río es tranquilo.
  const cerrado = ruido(x, y, 420, 807);
  if (agua < 40 + cerrado * 130 && ruido(x, y, 260, 808) > 0.28) {
    if (suerte > 0.62 - (agua < 40 ? 0 : 0.1)) return null;
    return da(agua < 46 && cual < 0.45 ? 'sauce' : cual < 0.55 + t.banado * 0.2 ? (t.banado > 0.3 || cual < 0.1 ? 'ceibo' : 'coronilla') : cual < 0.8 ? 'tala' : cual < 0.92 ? 'espinillo' : 'mata');
  }
  if (t.banado > 0.15 && ruido(x, y, 150, 809) < 0.35 + t.banado * 0.4) return suerte < 0.55 ? da(cual < 0.65 ? 'junco' : 'pajonal') : null;
  if (t.sierra > 0.12) {
    // Piedra en las crestas y monte en las quebradas.
    const quebrada = ruido(x, y, 230, 810);
    if (quebrada > 0.66 && suerte < 0.5 * t.sierra) return da(cual < 0.45 ? 'coronilla' : cual < 0.8 ? 'tala' : 'espinillo');
    if (quebrada < 0.42 && suerte < 0.26 * t.sierra) return da(cual < 0.45 ? 'roca' : 'piedra');
    if (suerte < 0.02 * t.sierra) return da('roca');
  }
  if (t.palmar > 0.1 && suerte < 0.075 * t.palmar) return da('palmera');
  if (ruido(x, y, 260, 811) > 0.79 && suerte < 0.32) return da(cual < 0.55 ? 'tala' : cual < 0.9 ? 'espinillo' : 'mata');
  if (ruido(x, y, 120, 33) > 0.7 && suerte < 0.55) return da('pajonal');
  if (ruido(x, y, 170, 812) > 0.76 && suerte < 0.4) return da('cardo');
  return suerte > 0.9992 ? da('ombu') : suerte > 0.994 ? da('piedra') : suerte > 0.988 ? da('espinillo') : suerte > 0.972 ? da('mata') : null;
}

const tapa = (a: Punto, b: Punto): boolean => Math.abs(a.x - b.x) < 24 && Math.abs(a.y - b.y) < 14;
/** Marcela en las cuchillas y campos altos; guaco en el monte, cerca de los arroyos. */
function yuyo(cx: number, cy: number): { tipo: 'marcela' | 'guaco'; x: number; y: number } | null {
  const suerte = azar(cx, cy, 820);
  if (suerte > 0.09) return null;
  const x = cx * CX + 3 + Math.floor(azar(cx, cy, 821) * (CX - 6));
  const y = cy * CY + 2 + Math.floor(azar(cx, cy, 822) * (CY - 4));
  const agua = orillaAgua(x, y);
  if (agua < 10 || orillaCamino(x, y) < 14 || orillaCosta(x, y) < 90 || pasoEn(x, y) || enRancherio(x, y, anio)) return null;
  for (const s of sitiosCerca(x, y)) if (abierto(s, anio) && Math.hypot(s.pos.x - x, s.pos.y - y) < s.radio * 1.2) return null;
  if (agua < 160 && ruido(x, y, 260, 808) > 0.28) return suerte < 0.06 ? { tipo: 'guaco', x, y } : null;
  const t = tierraAhi(x, y);
  if (t.banado > 0.15 || agua < 120) return null;
  return t.sierra > 0.12 || ruido(x, y, 300, 823) > 0.7 ? { tipo: 'marcela', x, y } : null;
}

function sembrar(zx: number, zy: number): Objeto[] {
  const x0 = (zx * TROZO) / CX;
  const y0 = (zy * TROZO) / CY;
  const [nx, ny] = [TROZO / CX, TROZO / CY];
  // Con margen: cada brote le deja lugar al más fuerte que tenga cerca, aunque sea de la zona vecina.
  const [mx, my] = [2, 3];
  const w = nx + mx * 2;
  const l: (Brote | null)[] = [];
  for (let j = -my; j < ny + my; j++) for (let i = -mx; i < nx + mx; i++) l.push(brote(x0 + i, y0 + j));
  const r: Objeto[] = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const b = l[(j + my) * w + i + mx];
    if (!b) continue;
    const aire = AIRE[b.tipo] ?? 13;
    let entra = true;
    for (let v = -my; v <= my && entra; v++) for (let u = -mx; u <= mx; u++) {
      const q = l[(j + my + v) * w + i + mx + u];
      if (!q || q === b || q.fuerza <= b.fuerza) continue;
      const d = Math.max(aire, AIRE[q.tipo] ?? 13);
      if (Math.abs(q.x - b.x) < d && Math.abs(q.y - b.y) < d * 0.7) { entra = false; break; }
    }
    if (entra) r.push({ id: PRIMER_ID + deZona(zx, zy) * POR_ZONA + j * nx + i, tipo: b.tipo, x: b.x, y: b.y, variante: Math.floor(azar(x0 + i, y0 + j, 813) * 2), espejo: azar(x0 + i, y0 + j, 814) < 0.5 });
  }
  // Los yuyos van después y solo en celdas vacías, lejos de lo demás: no mueven nada de lo ya sembrado.
  const usadas = new Set(r.map((o) => o.id));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const id = PRIMER_ID + deZona(zx, zy) * POR_ZONA + j * nx + i;
    const q = usadas.has(id) ? null : yuyo(x0 + i, y0 + j);
    if (!q || l.some((o) => o && tapa(o, q)) || pago.some((o) => !o.fuera && tapa(o, q))) continue;
    r.push({ id, ...q, variante: Math.floor(azar(x0 + i, y0 + j, 813) * 2), espejo: azar(x0 + i, y0 + j, 814) < 0.5 });
  }
  return r;
}

const zonas = new Map<number, Objeto[]>();
const CELDA = 64;
/** Por celda: todo lo que se apoya ahí, y lo que frena ahí. */
const apoyos = new Map<number, Objeto[]>();
const frenos = new Map<number, readonly Objeto[]>();
let version = 0;
/** Cambia cuando se tira lo armado: quien guarde algo calculado con las zonas lo tiene que rehacer. */
export const versionZonas = (): number => version;
export function limpiarZonas(): void { zonas.clear(); apoyos.clear(); frenos.clear(); version++; }
const claveCelda = (cx: number, cy: number): number => (cy + 4096) * 16384 + cx + 8192;

/** Lo que hay parado en una zona. */
export function objetosDeZona(zx: number, zy: number): readonly Objeto[] {
  const k = (zy + 1024) * 4096 + zx + 2048;
  let l = zonas.get(k);
  if (l) return l;
  l = sembrar(zx, zy);
  const adentro = (o: Objeto): boolean => Math.floor(o.x / TROZO) === zx && Math.floor(o.y / TROZO) === zy;
  if (zx >= 0 && zy >= 0 && zx < PAGO_AN / TROZO && zy < PAGO_AL / TROZO) for (const o of pago) if (!o.fuera && adentro(o) && !(MONTE.includes(o.tipo) && sobreLinea(o.x, o.y, anio))) l.push(o);
  for (const s of sitiosCerca((zx + 0.5) * TROZO, (zy + 0.5) * TROZO)) if (abierto(s, anio)) for (const o of s.objetos) if (adentro(o) && anio >= (o.desde ?? 0) && anio < (o.hasta ?? 9999)) l.push(o);
  l.push(...alambreDeZona(zx, zy, anio, deZona(zx, zy)));
  zonas.set(k, l);
  for (const o of l) {
    const c = claveCelda(Math.floor(o.x / CELDA), Math.floor(o.y / CELDA));
    (apoyos.get(c) ?? apoyos.set(c, []).get(c)!).push(o);
  }
  return l;
}
/** Un viaje largo junta muchas: pasado el tope se tira todo y se rehace lo de alrededor. Se llama entre cuadros. */
export function aliviarZonas(tope = 900): boolean {
  if (zonas.size <= tope) return false;
  limpiarZonas();
  return true;
}

function asegurar(x0: number, y0: number, x1: number, y1: number): void {
  for (let zy = Math.floor(y0 / TROZO); zy <= Math.floor(y1 / TROZO); zy++) for (let zx = Math.floor(x0 / TROZO); zx <= Math.floor(x1 / TROZO); zx++) objetosDeZona(zx, zy);
}
/** Lo que está apoyado a menos de radio (en cuadrado) de p, de esos tipos. */
export function cercanos(p: Punto, radio: number, tipos: readonly Tipo[]): Objeto[] {
  asegurar(p.x - radio, p.y - radio, p.x + radio, p.y + radio);
  const r: Objeto[] = [];
  for (let cy = Math.floor((p.y - radio) / CELDA); cy <= Math.floor((p.y + radio) / CELDA); cy++)
    for (let cx = Math.floor((p.x - radio) / CELDA); cx <= Math.floor((p.x + radio) / CELDA); cx++)
      for (const o of apoyos.get(claveCelda(cx, cy)) ?? []) if (tipos.includes(o.tipo) && Math.abs(o.x - p.x) <= radio && Math.abs(o.y - p.y) <= radio) r.push(o);
  return r;
}
/** Lo que frena dentro de una celda de 64. La base más ancha, la del Cabildo, mide 98 de medio ancho; la más honda, la de la portera de costado, 64. */
export function frenosEn(cx: number, cy: number): readonly Objeto[] {
  const k = claveCelda(cx, cy);
  let l = frenos.get(k);
  if (l) return l;
  const x0 = cx * CELDA;
  const y0 = cy * CELDA;
  asegurar(x0 - 104, y0 - 10, x0 + CELDA + 104, y0 + CELDA + 72);
  const r: Objeto[] = [];
  for (let j = cy; j <= cy + 2; j++) for (let i = cx - 2; i <= cx + 2; i++) for (const o of apoyos.get(claveCelda(i, j)) ?? []) {
    const b = TIPOS[o.tipo].base;
    if (b && o.x + b[0] > x0 - 6 && o.x - b[0] < x0 + CELDA + 6 && o.y > y0 - 6 && o.y - b[1] < y0 + CELDA + 6) r.push(o);
  }
  frenos.set(k, (l = r));
  return l;
}

/** El objeto de ese id, o undefined si ahí no hay nada. */
export function objeto(id: number): Objeto | undefined {
  if (!Number.isInteger(id) || id < 0) return undefined;
  if (id < PRIMER_ID) return pago[id]?.fuera ? undefined : pago[id];
  if (id > ULTIMO_ID && id < PRIMER_ID_ALAMBRE) return objetoDeSitio(id);
  const z = id >= PRIMER_ID_ALAMBRE ? Math.floor((id - PRIMER_ID_ALAMBRE) / 64) : Math.floor((id - PRIMER_ID) / POR_ZONA);
  if (z >= ZAN * ZAL) return undefined;
  return objetosDeZona((z % ZAN) + ZX0, Math.floor(z / ZAN) + ZY0).find((o) => o.id === id);
}
