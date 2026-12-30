/**
 * El país: la Banda Oriental a escala, 240 píxeles por kilómetro. Todo sale de estas listas y de una semilla fija.
 * El pago del principio ocupa de (0, 0) a (2048, 1536) y el resto del mapa crece alrededor, así que hay coordenadas negativas.
 * Las posiciones son aproximadas (unos 5 km); el dibujo fino de costas, ríos y caminos es inventado.
 */
import { azar } from '../arte/lienzo.ts';

export type Punto = { x: number; y: number };
export const POR_KM = 240;
const LON = -56.55;
const LAT = -33.55;
/** De longitud y latitud a píxeles del mundo. */
export const enMapa = (lon: number, lat: number): Punto => ({ x: Math.round(1024 + (lon - LON) * 22458), y: Math.round(768 + (LAT - lat) * 26640) });
type Geo = readonly (readonly [number, number])[];
const linea = (g: Geo): Punto[] => g.map(([a, b]) => enMapa(a, b));

/**
 * El borde del mundo, siempre agua: Río Uruguay, de la Plata, océano, Laguna Merín, y al norte los ríos que
 * España reclamaba como límite (Ibicuy y Santa María). El tramo del nordeste es licencia: ahí la línea era discutida.
 */
const CONTORNO: Geo = [
  [-57.63, -30.19], [-57.60, -30.32], [-57.88, -30.55], [-57.78, -30.79], [-57.83, -30.95], [-57.91, -31.20], [-57.98, -31.39], [-57.98, -31.62], [-58.08, -31.85], [-58.16, -32.10], [-58.08, -32.32], [-58.20, -32.45], [-58.12, -32.67], [-58.17, -32.88],
  [-58.08, -33.00], [-58.31, -33.11], [-58.38, -33.25], [-58.42, -33.40], [-58.40, -33.50], [-58.50, -33.68], [-58.42, -33.90], [-58.28, -34.01], [-58.18, -34.16], [-58.02, -34.26], [-57.90, -34.38], [-57.86, -34.47], [-57.72, -34.46], [-57.46, -34.45],
  [-57.35, -34.43], [-57.13, -34.46], [-56.92, -34.55], [-56.75, -34.66], [-56.50, -34.74], [-56.37, -34.77], [-56.42, -34.84], [-56.32, -34.90], [-56.25, -34.905], [-56.235, -34.865], [-56.205, -34.862], [-56.186, -34.880], [-56.1885, -34.8975], [-56.210, -34.8985], [-56.233, -34.8995], [-56.240, -34.918], [-56.231, -34.938], [-56.208, -34.9395], [-56.184, -34.9385], [-56.16, -34.952], [-56.07, -34.90], [-55.88, -34.81],
  [-55.76, -34.78], [-55.47, -34.79], [-55.29, -34.87], [-55.04, -34.92], [-54.95, -34.97], [-54.88, -34.92], [-54.63, -34.85], [-54.28, -34.69], [-54.14, -34.66], [-53.98, -34.52], [-53.77, -34.40], [-53.70, -34.23], [-53.54, -34.05], [-53.50, -33.88],
  [-53.38, -33.74], [-53.48, -33.67], [-53.56, -33.50], [-53.52, -33.30], [-53.62, -33.14], [-53.50, -32.95], [-53.30, -32.78], [-53.17, -32.63], [-53.05, -32.45], [-53.04, -32.20], [-53.35, -31.90], [-53.75, -31.58], [-54.10, -31.34], [-54.45, -31.08],
  [-54.68, -30.94], [-54.80, -30.62], [-54.92, -30.25], [-55.06, -29.98], [-55.45, -29.80], [-55.95, -29.62], [-56.35, -29.52], [-56.76, -29.42], [-56.95, -29.62], [-57.09, -29.80], [-57.33, -30.00],
];

/** Límite de hoy por el norte y el este, de oeste a este. Solo para el mapa: en 1797 no estaba en el suelo. */
export const LIMITE_ACTUAL: Punto[] = linea([
  [-57.63, -30.19], [-57.30, -30.27], [-57.05, -30.10], [-56.78, -30.10], [-56.47, -30.40], [-56.18, -30.62], [-55.98, -30.86], [-55.99, -31.08], [-55.54, -30.88], [-55.23, -31.25], [-54.88, -31.42], [-54.58, -31.46], [-54.15, -31.87], [-53.85, -32.05], [-53.55, -32.35], [-53.37, -32.56], [-53.17, -32.63],
]);

/** ancho: del medio a la orilla, en píxeles. Terminan donde desembocan: el final se pega solo al agua más cercana. */
const RIOS: { nombre: string; ancho: number; geo: Geo }[] = [
  { nombre: 'Río Negro', ancho: 66, geo: [[-54.18, -31.52], [-54.60, -31.90], [-55.00, -32.15], [-55.45, -32.55], [-55.75, -32.75], [-56.20, -32.78], [-56.52, -32.81], [-56.90, -32.95], [-57.13, -33.02], [-57.47, -33.07], [-57.80, -33.18], [-58.03, -33.24], [-58.25, -33.33], [-58.42, -33.40]] },
  { nombre: 'Río Yí', ancho: 40, geo: [[-55.13, -33.12], [-55.40, -33.28], [-55.63, -33.34], [-56.10, -33.40], [-56.52, -33.36], [-56.95, -33.25], [-57.13, -33.02]] },
  { nombre: 'Río Santa Lucía', ancho: 42, geo: [[-55.22, -34.24], [-55.50, -34.12], [-55.73, -34.19], [-55.96, -34.30], [-56.20, -34.36], [-56.39, -34.46], [-56.42, -34.62], [-56.37, -34.77]] },
  { nombre: 'Santa Lucía Chico', ancho: 26, geo: [[-56.08, -33.72], [-56.18, -33.92], [-56.22, -34.09], [-56.28, -34.24], [-56.32, -34.42]] },
  { nombre: 'Río San José', ancho: 28, geo: [[-56.86, -33.86], [-56.80, -34.12], [-56.72, -34.35], [-56.55, -34.52], [-56.42, -34.60]] },
  { nombre: 'Río Rosario', ancho: 24, geo: [[-57.28, -33.92], [-57.34, -34.18], [-57.36, -34.31], [-57.35, -34.43]] },
  { nombre: 'Río San Juan', ancho: 24, geo: [[-57.66, -33.98], [-57.85, -34.12], [-57.98, -34.28]] },
  { nombre: 'Río San Salvador', ancho: 26, geo: [[-57.68, -33.66], [-57.98, -33.60], [-58.22, -33.53], [-58.40, -33.49]] },
  { nombre: 'Arroyo Grande', ancho: 26, geo: [[-57.10, -33.75], [-57.22, -33.45], [-57.15, -33.20], [-57.30, -33.05]] },
  { nombre: 'Río Queguay', ancho: 32, geo: [[-56.72, -31.76], [-57.05, -31.95], [-57.40, -32.08], [-57.95, -32.14], [-58.16, -32.13]] },
  { nombre: 'Río Daymán', ancho: 28, geo: [[-56.88, -31.56], [-57.35, -31.50], [-57.70, -31.52], [-57.98, -31.47]] },
  { nombre: 'Río Arapey', ancho: 32, geo: [[-56.24, -31.12], [-56.62, -31.06], [-57.00, -31.02], [-57.38, -30.96], [-57.83, -30.95]] },
  { nombre: 'Río Cuareim', ancho: 34, geo: [[-55.98, -30.86], [-56.18, -30.62], [-56.47, -30.40], [-56.78, -30.10], [-57.05, -30.10], [-57.30, -30.27], [-57.61, -30.21]] },
  { nombre: 'Río Tacuarembó', ancho: 38, geo: [[-55.40, -31.02], [-55.52, -31.40], [-55.58, -31.85], [-55.66, -32.20], [-55.72, -32.50], [-55.75, -32.75]] },
  { nombre: 'Tacuarembó Chico', ancho: 24, geo: [[-56.12, -31.60], [-55.94, -31.74], [-55.58, -31.92]] },
  { nombre: 'Arroyo Salsipuedes', ancho: 24, geo: [[-56.52, -31.98], [-56.62, -32.30], [-56.60, -32.60], [-56.64, -32.84]] },
  { nombre: 'Río Cebollatí', ancho: 40, geo: [[-55.02, -33.98], [-54.68, -33.72], [-54.32, -33.48], [-54.00, -33.32], [-53.62, -33.15]] },
  { nombre: 'Río Olimar', ancho: 30, geo: [[-54.98, -33.08], [-54.66, -33.14], [-54.38, -33.23], [-54.02, -33.33]] },
  { nombre: 'Río Tacuarí', ancho: 28, geo: [[-54.42, -32.42], [-54.10, -32.52], [-53.75, -32.64], [-53.31, -32.77]] },
  { nombre: 'Río Yaguarón', ancho: 34, geo: [[-54.15, -31.87], [-53.85, -32.05], [-53.55, -32.35], [-53.37, -32.56], [-53.17, -32.63]] },
  { nombre: 'Río Ibirapuitá', ancho: 30, geo: [[-55.58, -30.82], [-55.70, -30.40], [-55.79, -29.95], [-55.95, -29.62]] },
];

/** Desde qué año está cada pueblo. talle: 1 capilla y ranchos, 2 villa, 3 plaza amurallada (la posición es la de afuera del portón). */
export type Pueblo = { id: string; nombre: string; desde: number; hasta?: number; talle: 1 | 2 | 3; pos: Punto };
const pueblo = (id: string, nombre: string, desde: number, talle: 1 | 2 | 3, lon: number, lat: number, hasta?: number): Pueblo =>
  ({ id, nombre, desde, talle, pos: enMapa(lon, lat), ...(hasta ? { hasta } : {}) });
export const PUEBLOS: readonly Pueblo[] = [
  pueblo('montevideo', 'Montevideo', 1726, 3, -56.178, -34.896), pueblo('soriano', 'Santo Domingo Soriano', 1624, 2, -58.335, -33.425), pueblo('colonia', 'Colonia del Sacramento', 1680, 2, -57.820, -34.445),
  pueblo('maldonado', 'Maldonado', 1755, 2, -54.950, -34.900), pueblo('sancarlos', 'San Carlos', 1763, 1, -54.920, -34.790), pueblo('paysandu', 'Paysandú', 1772, 1, -58.040, -32.320), pueblo('canelones', 'Guadalupe', 1782, 1, -56.280, -34.520),
  pueblo('piedras', 'Las Piedras', 1780, 1, -56.225, -34.730), pueblo('santalucia', 'San Juan Bautista', 1782, 1, -56.360, -34.450), pueblo('sanjose', 'San José', 1783, 1, -56.690, -34.340), pueblo('minas', 'Minas', 1783, 1, -55.235, -34.375),
  pueblo('pando', 'Pando', 1787, 1, -55.960, -34.715), pueblo('mercedes', 'Capilla Nueva de Mercedes', 1788, 2, -58.030, -33.260), pueblo('pintado', 'Villa del Pintado', 1779, 1, -56.300, -33.960, 1809), pueblo('rocha', 'Rocha', 1793, 1, -54.340, -34.480), pueblo('melo', 'Melo', 1795, 1, -54.180, -32.370),
  pueblo('viboras', 'Las Víboras', 1758, 1, -58.250, -33.950), pueblo('teresa', 'Fuerte de Santa Teresa', 1762, 1, -53.585, -33.965), pueblo('belen', 'Belén', 1801, 1, -57.740, -30.790), pueblo('dolores', 'San Salvador', 1801, 1, -58.215, -33.545),
  pueblo('florida', 'Florida', 1809, 1, -56.195, -34.100), pueblo('trinidad', 'Trinidad', 1805, 1, -56.900, -33.520), pueblo('salto', 'Salto', 1817, 1, -57.930, -31.390), pueblo('durazno', 'San Pedro del Durazno', 1821, 1, -56.520, -33.385), pueblo('tacuarembo', 'Tacuarembó', 1832, 1, -55.980, -31.710),
];
export const elPueblo = (id: string): Pueblo => PUEBLOS.find((p) => p.id === id)!;
export const existe = (p: Pueblo, anio: number): boolean => anio >= p.desde && (p.hasta === undefined || anio < p.hasta);

/** Los caminos reales: de pueblo a pueblo, con algún punto en el medio. 'pago' es la salida al oeste del pago del principio. */
const HUELLAS: { ruta: (string | readonly [number, number])[] }[] = [
  { ruta: ['montevideo', 'piedras', 'canelones', 'santalucia', [-56.30, -34.22], 'florida', 'pintado', [-56.60, -33.72], [-56.645, -33.548], [-56.60, -33.44], 'durazno', [-56.42, -33.05], [-56.50, -32.76], [-56.32, -32.20], 'tacuarembo', [-55.70, -31.20], [-55.56, -30.94], [-55.62, -30.30]] },
  { ruta: [[-56.645, -33.548], 'pago'] },
  { ruta: ['canelones', [-56.48, -34.44], 'sanjose', [-56.98, -34.32], [-57.36, -34.26], [-57.62, -34.36], 'colonia'] },
  { ruta: ['colonia', [-57.94, -34.20], 'viboras', [-58.30, -33.72], 'dolores', [-58.12, -33.40], 'mercedes'] },
  { ruta: ['dolores', 'soriano'] },
  { ruta: ['sanjose', [-56.90, -33.88], 'trinidad', [-57.30, -33.42], [-57.70, -33.30], 'mercedes', [-57.98, -33.10], [-57.95, -32.75], 'paysandu', [-57.95, -31.95], 'salto', [-57.80, -31.10], 'belen', [-57.55, -30.45], [-57.40, -30.22], [-57.22, -30.02]] },
  { ruta: ['trinidad', [-56.75, -33.52], [-56.645, -33.548]] },
  { ruta: ['montevideo', 'pando', [-55.60, -34.60], 'minas', [-55.05, -34.10], [-54.80, -33.68], [-54.45, -33.28], [-54.40, -32.85], 'melo', [-54.12, -32.00], [-54.20, -31.55]] },
  { ruta: ['pando', [-55.55, -34.72], [-55.22, -34.80], 'sancarlos', 'rocha', [-53.95, -34.25], 'teresa', [-53.52, -33.76]] },
  { ruta: ['sancarlos', 'maldonado'] },
  { ruta: ['durazno', [-56.05, -33.36], [-55.62, -33.28], [-55.18, -33.05], [-54.72, -32.60], 'melo'] },
];

/** Alturas: sierras de piedra. Cada una, la línea de la cuchilla y a cuántos píxeles alcanza. */
const SIERRAS: { l: Punto[]; ancho: number }[] = [
  { l: linea([[-55.28, -34.86], [-55.22, -34.55], [-55.12, -34.30], [-55.00, -34.05], [-54.90, -33.75], [-54.80, -33.30], [-54.62, -32.85], [-54.40, -32.55], [-54.25, -32.10]]), ancho: 7200 },
  { l: linea([[-54.62, -34.62], [-54.45, -34.30], [-54.20, -34.10]]), ancho: 4200 },
  { l: linea([[-56.05, -31.95], [-56.00, -31.55], [-55.95, -31.20], [-55.70, -30.95], [-55.35, -30.95]]), ancho: 5600 },
];
const PALMARES: { c: Punto; radio: number }[] = [{ c: enMapa(-53.88, -34.20), radio: 7200 }, { c: enMapa(-57.20, -32.42), radio: 5200 }];
const BANADOS: Punto[] = linea([[-53.70, -34.05], [-53.72, -33.75], [-53.85, -33.40], [-53.72, -33.05], [-53.50, -32.75]]);

// ---------- Trazado fino ----------

/** Un tramo de agua o de camino. ancho: del medio al borde. de: índice en NOMBRES_AGUA, o -1. */
export type Tramo = { ax: number; ay: number; bx: number; by: number; ancho: number; de: number };

/** Parte los tramos largos y los tuerce, siempre igual. Los puntos de la lista quedan donde están. */
function quebrar(l: readonly Punto[], semilla: number, torcido: number, corto = 340): Punto[] {
  const r: Punto[] = [l[0]!];
  const seguir = (a: Punto, b: Punto): void => {
    const largo = Math.hypot(b.x - a.x, b.y - a.y);
    if (largo <= corto) { r.push(b); return; }
    const t = 0.42 + azar(a.x + b.x, a.y + b.y, semilla) * 0.16;
    const corre = (azar(a.x - b.x, a.y - b.y, semilla + 1) - 0.5) * torcido;
    const m = { x: Math.round(a.x + (b.x - a.x) * t - (b.y - a.y) * corre), y: Math.round(a.y + (b.y - a.y) * t + (b.x - a.x) * corre) };
    seguir(a, m);
    seguir(m, b);
  };
  for (let i = 1; i < l.length; i++) seguir(l[i - 1]!, l[i]!);
  return r;
}

export function aTramo(t: Pick<Tramo, 'ax' | 'ay' | 'bx' | 'by'>, x: number, y: number): number {
  const dx = t.bx - t.ax;
  const dy = t.by - t.ay;
  const s = Math.max(0, Math.min(1, ((x - t.ax) * dx + (y - t.ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - t.ax - dx * s, y - t.ay - dy * s);
}
function masCerca(l: readonly Punto[], p: Punto): { p: Punto; d: number } {
  let mejor = { p: l[0]!, d: Infinity };
  for (let i = 1; i < l.length; i++) {
    const a = l[i - 1]!;
    const b = l[i]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const s = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    const q = { x: Math.round(a.x + dx * s), y: Math.round(a.y + dy * s) };
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < mejor.d) mejor = { p: q, d };
  }
  return mejor;
}

const cerrado = (l: Punto[]): Punto[] => [...l, l[0]!];
/** La costa del mundo, ya torcida y cerrada. */
export const COSTA: readonly Punto[] = quebrar(cerrado(linea(CONTORNO)), 501, 0.3);
export const PAIS = {
  x0: Math.min(...COSTA.map((p) => p.x)) - 700, y0: Math.min(...COSTA.map((p) => p.y)) - 700,
  x1: Math.max(...COSTA.map((p) => p.x)) + 700, y1: Math.max(...COSTA.map((p) => p.y)) + 700,
};
/** ¿Está del lado de tierra? Sin contar ríos. */
export function enTierra(x: number, y: number): boolean {
  let si = false;
  for (let i = 1; i < COSTA.length; i++) {
    const a = COSTA[i - 1]!;
    const b = COSTA[i]!;
    if (a.y > y !== b.y > y && x < a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y)) si = !si;
  }
  return si;
}

export type Agua = { nombre: string; ancho: number; l: Punto[]; /** Cañada: se cruza por cualquier lado, mojándose. */ baja: boolean };
/** El arroyo del pago, tal cual, y su camino hasta el Santa Lucía Chico. */
export const ARROYO: Punto[] = [
  { x: 1010, y: -40 }, { x: 985, y: 120 }, { x: 900, y: 250 }, { x: 880, y: 400 }, { x: 800, y: 520 }, { x: 790, y: 660 }, { x: 700, y: 800 }, { x: 680, y: 1000 }, { x: 740, y: 1130 }, { x: 735, y: 1290 }, { x: 800, y: 1420 }, { x: 790, y: 1580 },
];
const enPago = (p: Punto, margen: number): boolean => p.x > -margen && p.y > -margen && p.x < 2048 + margen && p.y < 1536 + margen;

function trazarAguas(): Agua[] {
  const r: Agua[] = [];
  RIOS.forEach((q, i) => {
    const l = linea(q.geo);
    const boca = l[l.length - 1]!;
    // Desemboca en el río ya trazado o en la costa, lo que tenga más cerca.
    let fin = masCerca(COSTA, boca);
    for (const otro of r) { const c = masCerca(otro.l, boca); if (c.d < fin.d) fin = c; }
    l[l.length - 1] = fin.p;
    r.push({ nombre: q.nombre, ancho: q.ancho, l: quebrar(l, 520 + i, 0.42), baja: false });
  });
  const grandes = [COSTA, ...r.map((q) => q.l)];
  const alRio = (p: Punto): { p: Punto; d: number } => grandes.reduce((m, l) => { const c = masCerca(l, p); return c.d < m.d ? c : m; }, { p, d: Infinity });
  // El del pago nace al norte y baja al Santa Lucía Chico.
  const chico = r.find((q) => q.nombre === 'Santa Lucía Chico')!;
  r.push({ nombre: 'Arroyo del Pago', ancho: 20, baja: false, l: [
    ...quebrar([{ x: 1290, y: -3000 }, { x: 1180, y: -1500 }, ARROYO[0]!], 560, 0.4), ...ARROYO.slice(1),
    ...quebrar([ARROYO[ARROYO.length - 1]!, { x: 1500, y: 3300 }, { x: 4200, y: 4700 }, masCerca(chico.l, { x: 9600, y: 7000 }).p], 561, 0.4).slice(1),
  ] });

  // Arroyos: una red que baja hacia el agua grande. Cada nodo desagua en el vecino que está más cerca de un río.
  const G = 4400;
  type Nodo = { p: Punto; d: number; boca: Punto; hacia: Nodo | null; caudal: number };
  const nodos = new Map<string, Nodo>();
  for (let j = Math.floor(PAIS.y0 / G); j * G < PAIS.y1; j++)
    for (let i = Math.floor(PAIS.x0 / G); i * G < PAIS.x1; i++) {
      const p = { x: Math.round((i + 0.18 + azar(i, j, 570) * 0.64) * G), y: Math.round((j + 0.18 + azar(i, j, 571) * 0.64) * G) };
      if (!enTierra(p.x, p.y) || enPago(p, 2600)) continue;
      const c = alRio(p);
      if (c.d > 900) nodos.set(`${i},${j}`, { p, d: c.d, boca: c.p, hacia: null, caudal: 1 });
    }
  for (const [k, n] of nodos) {
    const [i, j] = k.split(',').map(Number);
    let mejor: Nodo | null = null;
    for (let y = j! - 1; y <= j! + 1; y++) for (let x = i! - 1; x <= i! + 1; x++) {
      const v = nodos.get(`${x},${y}`);
      if (v && v !== n && v.d < n.d * 0.92 && (!mejor || v.d < mejor.d)) mejor = v;
    }
    if (mejor && n.d > Math.hypot(mejor.p.x - n.p.x, mejor.p.y - n.p.y) * 0.8) n.hacia = mejor;
  }
  const altos = [...nodos.values()].sort((a, b) => b.d - a.d);
  for (const n of altos) if (n.hacia) n.hacia.caudal += n.caudal;
  altos.forEach((n, i) => {
    const solo = n.caudal === 1;
    if (solo && azar(n.p.x, n.p.y, 572) < 0.35) return;
    const l = quebrar([n.p, n.hacia?.p ?? n.boca], 580 + (i % 40), 0.5);
    if (l.some((p) => enPago(p, 500))) return;
    r.push({ nombre: nombreArroyo(n.p, solo), ancho: solo ? 11 : Math.min(24, Math.round(12 + Math.sqrt(n.caudal) * 3)), l, baja: solo });
  });
  return r;
}
const DE = ['del Sauce', 'de los Talas', 'del Tigre', 'Malo', 'de las Piedras', 'del Medio', 'de la Virgen', 'Sarandí', 'del Cordobés', 'Molles', 'del Pescado', 'de las Cañas', 'Los Ceibos', 'del Cuervo', 'Avestruz', 'del Potrero', 'Tala', 'de los Perros', 'Las Conchas', 'del Gato', 'Blanquillo', 'de la Cruz', 'Coronilla', 'Espinillo'];
const nombreArroyo = (p: Punto, cañada: boolean): string => `${cañada ? 'Cañada' : 'Arroyo'} ${DE[Math.floor(azar(p.x, p.y, 590) * DE.length)]!}`;
export const AGUAS: readonly Agua[] = trazarAguas();

export const CAMINOS_PAGO: Punto[][] = [
  [{ x: -40, y: 700 }, { x: 180, y: 690 }, { x: 400, y: 640 }, { x: 600, y: 600 }, { x: 792, y: 590 }, { x: 980, y: 560 }, { x: 1180, y: 450 }, { x: 1300, y: 420 }, { x: 1480, y: 470 }, { x: 1640, y: 640 }, { x: 1714, y: 770 }, { x: 1716, y: 872 }, { x: 1800, y: 894 }],
  [{ x: 400, y: 640 }, { x: 380, y: 480 }, { x: 300, y: 330 }],
  [{ x: 180, y: 690 }, { x: 290, y: 860 }, { x: 300, y: 1060 }, { x: 424, y: 1150 }, { x: 430, y: 1240 }, { x: 346, y: 1276 }],
];
/** El camino que va pegado a la costa se corre tierra adentro. */
function porTierra(l: Punto[]): Punto[] {
  const LEJOS = 110;
  const r: Punto[] = [l[0]!];
  for (let i = 1; i < l.length; i++) {
    const a = l[i - 1]!;
    const b = l[i]!;
    const n = masCerca(COSTA, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }).d < 700 ? Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 70) : 1;
    for (let k = 1; k <= n; k++) r.push(k === n ? b : { x: Math.round(a.x + ((b.x - a.x) * k) / n), y: Math.round(a.y + ((b.y - a.y) * k) / n) });
  }
  return r.map((p, i) => {
    if (!i || i === r.length - 1 || PUEBLOS.some((q) => Math.hypot(q.pos.x - p.x, q.pos.y - p.y) < 500)) return p;
    let q = p;
    for (let vez = 0; vez < 4; vez++) {
      const c = masCerca(COSTA, q);
      const seco = enTierra(q.x, q.y);
      if (seco && c.d >= LEJOS - 1) break;
      const lado = seco ? 1 : -1;
      const largo = c.d || 1;
      q = { x: Math.round(c.p.x + ((q.x - c.p.x) / largo) * lado * (LEJOS + vez * 30)), y: Math.round(c.p.y + ((q.y - c.p.y) / largo) * lado * (LEJOS + vez * 30)) };
    }
    return q;
  });
}
/** Los caminos reales, ya torcidos. Pasan por la plaza de cada pueblo. */
export const CAMINOS_REALES: readonly Punto[][] = HUELLAS.map((h, i) =>
  porTierra(quebrar(h.ruta.map((q) => (q === 'pago' ? { x: -40, y: 700 } : typeof q === 'string' ? elPueblo(q).pos : enMapa(q[0], q[1]))), 610 + i, 0.16, 420)));

// ---------- Pasos ----------

/** Donde se cruza. (ux, uy): para dónde se cruza. largo: del medio a cada punta. ancho: medio ancho del vado. */
export type Paso = { pos: Punto; ux: number; uy: number; largo: number; ancho: number; nombre: string; /** Ancho del agua: decide cuánto tarda en bajar una creciente. */ rio: number; camino: boolean };
const PASOS_DE = ['del Rey', 'de la Arena', 'Hondo', 'de las Carretas', 'del Cerro', 'de la Laguna', 'de los Novillos', 'del Sauce', 'de la Balsa', 'del Francés', 'de las Toscas', 'de Quinteros', 'del Baqueano', 'de la Tranquera', 'de los Toros', 'de la Viuda', 'del Puerto', 'Real', 'de Ramírez', 'de Polanco'];
export const PASO: Punto = { x: 792, y: 590 };

function trazarPasos(): Paso[] {
  const r: Paso[] = [{ pos: PASO, ux: 1, uy: 0, largo: 34, ancho: 26, nombre: 'Paso del Pago', rio: 20, camino: true }];
  const poner = (pos: Punto, ux: number, uy: number, a: Agua, camino: boolean, cerca: number): void => {
    if (r.some((q) => Math.hypot(q.pos.x - pos.x, q.pos.y - pos.y) < cerca)) return;
    const nombre = `Paso ${PASOS_DE[Math.floor(azar(pos.x, pos.y, 640) * PASOS_DE.length)]!}`;
    r.push({ pos, ux, uy, largo: a.ancho + 34, ancho: 34, nombre, rio: a.ancho, camino });
  };
  // Donde un camino corta el agua.
  const celdas = new Map<string, { a: Punto; b: Punto; de: Agua }[]>();
  const C = 1024;
  for (const de of AGUAS) for (let i = 1; i < de.l.length; i++) {
    const a = de.l[i - 1]!;
    const b = de.l[i]!;
    for (let cx = Math.floor(Math.min(a.x, b.x) / C); cx <= Math.floor(Math.max(a.x, b.x) / C); cx++)
      for (let cy = Math.floor(Math.min(a.y, b.y) / C); cy <= Math.floor(Math.max(a.y, b.y) / C); cy++) {
        const k = `${cx},${cy}`;
        (celdas.get(k) ?? celdas.set(k, []).get(k)!).push({ a, b, de });
      }
  }
  for (const camino of CAMINOS_REALES) for (let i = 1; i < camino.length; i++) {
    const a = camino[i - 1]!;
    const b = camino[i]!;
    const vistos = new Set<{ a: Punto; b: Punto; de: Agua }>();
    for (let cx = Math.floor(Math.min(a.x, b.x) / C); cx <= Math.floor(Math.max(a.x, b.x) / C); cx++)
      for (let cy = Math.floor(Math.min(a.y, b.y) / C); cy <= Math.floor(Math.max(a.y, b.y) / C); cy++) for (const q of celdas.get(`${cx},${cy}`) ?? []) vistos.add(q);
    const largo = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    for (const q of vistos) {
      const d = (b.x - a.x) * (q.b.y - q.a.y) - (b.y - a.y) * (q.b.x - q.a.x);
      if (!d) continue;
      const s = ((q.a.x - a.x) * (q.b.y - q.a.y) - (q.a.y - a.y) * (q.b.x - q.a.x)) / d;
      const t = ((q.a.x - a.x) * (b.y - a.y) - (q.a.y - a.y) * (b.x - a.x)) / d;
      if (s < 0 || s > 1 || t < 0 || t > 1) continue;
      const pos = { x: Math.round(a.x + (b.x - a.x) * s), y: Math.round(a.y + (b.y - a.y) * s) };
      // Cruzando muy de costado, el vado tiene que ser más largo.
      const sesgo = Math.max(0.35, Math.abs(d) / (largo * (Math.hypot(q.b.x - q.a.x, q.b.y - q.a.y) || 1)));
      poner(pos, (b.x - a.x) / largo, (b.y - a.y) / largo, { ...q.de, ancho: q.de.ancho / sesgo }, true, 60);
      // Manda el ancho del río, no el largo del vado.
      const ultimo = r[r.length - 1]!;
      if (ultimo.pos === pos) ultimo.rio = q.de.ancho;
    }
  }
  // Donde un camino va un trecho metido en el río sin cortarlo, el vado lo acompaña.
  const adentro = (x: number, y: number): Agua | null => {
    let de: Agua | null = null;
    // 14: lo que el ruido corre la orilla.
    for (const q of celdas.get(`${Math.floor(x / C)},${Math.floor(y / C)}`) ?? []) if (!q.de.baja && q.de.ancho > (de?.ancho ?? 0) && masCerca([q.a, q.b], { x, y }).d < q.de.ancho + 14) de = q.de;
    return de;
  };
  const vadeado = (x: number, y: number): boolean => r.some((q) => { const dx = x - q.pos.x; const dy = y - q.pos.y; return Math.abs(dx * q.ux + dy * q.uy) < q.largo - 16 && Math.abs(dy * q.ux - dx * q.uy) < q.ancho * 0.6; });
  for (const camino of CAMINOS_REALES) for (let i = 1; i < camino.length; i++) {
    const a = camino[i - 1]!;
    const b = camino[i]!;
    const largo = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const ux = (b.x - a.x) / largo;
    const uy = (b.y - a.y) / largo;
    let desde = -1;
    let de: Agua | null = null;
    for (let d = 0; d <= largo + 8; d += 8) {
      const x = a.x + ux * Math.min(d, largo);
      const y = a.y + uy * Math.min(d, largo);
      const agua = d <= largo ? adentro(x, y) : null;
      if (agua && !vadeado(x, y)) { if (desde < 0) { desde = d; de = agua; } continue; }
      if (desde < 0) continue;
      const medio = (desde + d) / 2;
      poner({ x: Math.round(a.x + ux * medio), y: Math.round(a.y + uy * medio) }, ux, uy, { ...de!, ancho: (d - desde) / 2 + 12 }, true, 0);
      r[r.length - 1]!.rio = de!.ancho;
      desde = -1;
    }
  }
  // Y los que conoce la gente del lugar, cada tanto, atravesados al río.
  for (const a of AGUAS) {
    if (a.baja) continue;
    let falta = 2600;
    for (let i = 1; i < a.l.length - 1; i++) {
      const p = a.l[i]!;
      const q = a.l[i - 1]!;
      falta -= Math.hypot(p.x - q.x, p.y - q.y);
      if (falta > 0 || enPago(p, 300)) continue;
      const s = a.l[i + 1]!;
      const largo = Math.hypot(s.x - q.x, s.y - q.y) || 1;
      poner(p, -(s.y - q.y) / largo, (s.x - q.x) / largo, a, false, 1500);
      falta = 3600 + azar(p.x, p.y, 641) * 2600;
    }
  }
  return r;
}
export const PASOS_RIO: readonly Paso[] = trazarPasos();

// ---------- Cómo es el campo ----------

export type Tierra = { sierra: number; banado: number; palmar: number };
const suave = (v: number): number => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
const aLinea = (l: readonly Punto[], x: number, y: number): number => {
  let d = Infinity;
  for (let i = 1; i < l.length; i++) d = Math.min(d, aTramo({ ax: l[i - 1]!.x, ay: l[i - 1]!.y, bx: l[i]!.x, by: l[i]!.y }, x, y));
  return d;
};
/** Cuánto tiene de sierra, de bañado y de palmar, de 0 a 1. Cambia de a kilómetros: conviene muestrearlo ralo. */
export function tierraEn(x: number, y: number): Tierra {
  if (enPago({ x, y }, 1200)) return { sierra: 0, banado: 0, palmar: 0 };
  return {
    sierra: Math.max(...SIERRAS.map((s) => suave(1.25 - aLinea(s.l, x, y) / s.ancho))),
    banado: suave(1.2 - aLinea(BANADOS, x, y) / 5200),
    palmar: Math.max(...PALMARES.map((p) => suave(1.3 - Math.hypot(x - p.c.x, y - p.c.y) / p.radio))),
  };
}
