import { ruido } from '../arte/lienzo.ts';
/** Definición única del pago: la usan el generador del suelo, los choques y la escena. */
export const MUNDO_AN = 2048;
export const MUNDO_AL = 1536;
export const TROZO = 512;
export type Punto = { x: number; y: number };

export const ARROYO: Punto[] = [
  { x: 1010, y: -40 }, { x: 985, y: 120 }, { x: 900, y: 250 }, { x: 880, y: 400 }, { x: 800, y: 520 }, { x: 790, y: 660 }, { x: 700, y: 800 }, { x: 680, y: 1000 }, { x: 740, y: 1130 }, { x: 735, y: 1290 }, { x: 800, y: 1420 }, { x: 790, y: 1580 },
];
export const CAMINOS: Punto[][] = [
  [{ x: -40, y: 700 }, { x: 180, y: 690 }, { x: 400, y: 640 }, { x: 600, y: 600 }, { x: 792, y: 590 }, { x: 980, y: 560 }, { x: 1180, y: 450 }, { x: 1300, y: 420 }, { x: 1480, y: 470 }, { x: 1640, y: 640 }, { x: 1714, y: 770 }, { x: 1716, y: 872 }, { x: 1800, y: 894 }],
  [{ x: 400, y: 640 }, { x: 380, y: 480 }, { x: 300, y: 330 }],
  [{ x: 180, y: 690 }, { x: 290, y: 860 }, { x: 300, y: 1060 }, { x: 424, y: 1150 }, { x: 430, y: 1240 }, { x: 346, y: 1276 }],
];
export const PASO: Punto = { x: 792, y: 590 };
export const RADIO_PASO = 34;

export function distancia(linea: Punto[], x: number, y: number): number {
  let mejor = Infinity;
  for (let i = 1; i < linea.length; i++) {
    const a = linea[i - 1]!;
    const b = linea[i]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
    mejor = Math.min(mejor, Math.hypot(x - a.x - dx * t, y - a.y - dy * t));
  }
  return mejor;
}
/** Negativo adentro del agua, positivo en tierra. */
export const orillaAgua = (x: number, y: number): number =>
  distancia(ARROYO, x + (ruido(x, y, 40, 7) - 0.5) * 26, y + (ruido(x, y, 40, 8) - 0.5) * 26) - 20;
/** Negativo adentro del camino. */
export const orillaCamino = (x: number, y: number): number =>
  Math.min(...CAMINOS.map((l) => distancia(l, x + (ruido(x, y, 28, 3) - 0.5) * 14, y + (ruido(x, y, 28, 4) - 0.5) * 14))) - 11;

export type Terreno = 'pasto' | 'camino' | 'agua' | 'paso';
export function terreno(x: number, y: number): Terreno {
  if (orillaAgua(x, y) < 0) return Math.hypot(x - PASO.x, (y - PASO.y) * 1.3) < RADIO_PASO ? 'paso' : 'agua';
  return orillaCamino(x, y) < 0 ? 'camino' : 'pasto';
}

/**
 * Objetos. (x, y) es el punto de apoyo en el suelo: centro abajo del dibujo.
 * base = medio ancho y alto del rectángulo que frena, medido desde el apoyo hacia arriba.
 */
export const TIPOS = {
  pulperia: { an: 128, al: 96, base: [58, 30] },
  rancho: { an: 96, al: 80, base: [42, 26] },
  ombu: { an: 96, al: 96, base: [13, 9] },
  tala: { an: 48, al: 56, base: [5, 5] },
  espinillo: { an: 40, al: 40, base: [4, 4] },
  mata: { an: 24, al: 20, base: null },
  pajonal: { an: 24, al: 28, base: null },
  piedra: { an: 24, al: 18, base: [9, 7] },
  fogon: { an: 24, al: 28, base: [8, 6] },
  palenque: { an: 48, al: 28, base: [22, 4] },
  carreta: { an: 80, al: 56, base: [34, 14] },
  corral: { an: 16, al: 28, base: [8, 6] },
  pozo: { an: 32, al: 44, base: [12, 10] },
  estaqueado: { an: 40, al: 32, base: null },
  barril: { an: 16, al: 22, base: [6, 6] },
  vaca: { an: 40, al: 32, base: [12, 6] },
  caballo: { an: 48, al: 44, base: [14, 6] },
  sauce: { an: 56, al: 64, base: [6, 5] },
  coronilla: { an: 48, al: 52, base: [6, 5] },
  parra: { an: 40, al: 32, base: [17, 4] },
  lagar: { an: 48, al: 36, base: [21, 14] },
} as const;
export type Tipo = keyof typeof TIPOS;
export type Objeto = { tipo: Tipo; x: number; y: number; variante: number; espejo: boolean };

/** Rectángulo que frena, medido desde el punto de apoyo. */
export type Caja = { x0: number; x1: number; y0: number; y1: number };
/**
 * Casa a la que se entra: 112 de frente y 62 de fondo, con la puerta de 20 al medio del frente.
 * El piso libre va de -50 a 50 y de -50 a -6. La x del apoyo cae siempre en 8 + 16n, así el camino pasa por la puerta.
 */
export const PAREDES: readonly Caja[] = [
  { x0: -56, x1: -10, y0: -6, y1: 0 }, { x0: 10, x1: 56, y0: -6, y1: 0 },
  { x0: -56, x1: -50, y0: -62, y1: 0 }, { x0: 50, x1: 56, y0: -62, y1: 0 }, { x0: -56, x1: 56, y0: -62, y1: -50 },
];
export const adentroDe = (casa: Punto, p: Punto): boolean => Math.abs(p.x - casa.x) < 50 && p.y > casa.y - 50 && p.y < casa.y - 2;
/** Casas de otros, con el arcón adentro. */
export const CASAS = [
  { id: 'chacra', x: 344, y: 1240, arcon: { x: 308, y: 1204 } },
  { id: 'puesto', x: 1800, y: 860, arcon: { x: 1836, y: 824 } },
] as const;
export type IdCasa = (typeof CASAS)[number]['id'];

const o = (tipo: Tipo, x: number, y: number, variante = 0, espejo = false): Objeto => ({ tipo, x, y, variante, espejo });
const fijos: Objeto[] = [
  o('pulperia', 470, 590), o('palenque', 560, 606), o('caballo', 552, 624, 1), o('barril', 398, 598), o('barril', 384, 602), o('carreta', 330, 600), o('ombu', 230, 610), o('pozo', 370, 545),
  o('fogon', 300, 300), o('rancho', 200, 280), o('estaqueado', 130, 310), o('tala', 390, 270),
  o('rancho', 1330, 380, 1), o('ombu', 1450, 360), o('pozo', 1250, 350), o('estaqueado', 1250, 300), o('palenque', 1400, 410), o('caballo', 1408, 428, 0, true),
  // La chacra: viña en tres hileras, lagar, pozo y fogón.
  ...[1290, 1336, 1382].flatMap((y) => [470, 512, 554, 596].map((x, i) => o('parra', x, y, i % 2))),
  o('lagar', 410, 1330), o('barril', 450, 1336), o('pozo', 250, 1290), o('fogon', 290, 1310), o('carreta', 200, 1230, 0, true),
  // El puesto del este.
  o('pozo', 1672, 872), o('fogon', 1870, 910), o('estaqueado', 1900, 850), o('palenque', 1740, 920), o('ombu', 1950, 800),
];

/** Las vacas son entidades: acá solo nacen. Las del este son de la estancia; las del oeste, cimarronas. */
export const VACAS_INICIALES = [
  { x: 1080, y: 640, variante: 0, espejo: false, conDueno: true },
  { x: 1140, y: 690, variante: 1, espejo: true, conDueno: true },
  { x: 1040, y: 720, variante: 2, espejo: false, conDueno: true },
  { x: 640, y: 700, variante: 1, espejo: false, conDueno: false },
  { x: 560, y: 740, variante: 0, espejo: true, conDueno: false },
  { x: 1000, y: 1010, variante: 2, espejo: true, conDueno: false },
  { x: 1620, y: 1180, variante: 1, espejo: false, conDueno: false },
  { x: 1700, y: 1230, variante: 0, espejo: true, conDueno: false },
] as const;
/** Puesto de la carneada: un claro al sudoeste. Se trabaja parado acá. */
export const CARNEADA: Punto = { x: 180, y: 860 };
/** Dónde está cada vecino. */
export const PUESTOS = {
  curandera: { x: 232, y: 296 },
  pulpero: { x: 470, y: 598 },
  paisano: { x: 420, y: 624 },
  carneador: { x: 134, y: 862 },
  carneadora: { x: 228, y: 858 },
  puestero: { x: 1822, y: 882 },
  chacarera: { x: 372, y: 1262 },
  chacarero: { x: 448, y: 1356 },
} as const;
/** Rondas de los dos peones: estancia, corral y ganado. */
export const RONDAS: readonly (readonly Punto[])[] = [
  [{ x: 1330, y: 410 }, { x: 1180, y: 300 }, { x: 1180, y: 450 }, { x: 1100, y: 600 }, { x: 1200, y: 480 }],
  [{ x: 1100, y: 670 }, { x: 990, y: 710 }, { x: 1080, y: 770 }, { x: 1200, y: 690 }, { x: 1300, y: 460 }],
];
/** Claros: lo que se siembra no los tapa. */
const claros: { x: number; y: number; an: number; al: number }[] = [
  ...VACAS_INICIALES.map((v) => ({ x: v.x, y: v.y, an: 40, al: 32 })),
  { x: CARNEADA.x, y: CARNEADA.y, an: 120, al: 40 },
  ...CASAS.map((c) => ({ x: c.x, y: c.y + 40, an: 150, al: 130 })),
  { x: 500, y: 1420, an: 260, al: 170 },
  { x: 262, y: 1350, an: 130, al: 110 },
];
// Corral de palo a pique (no había alambre): rectángulo con la tranquera abierta al sur.
for (let x = 1100; x <= 1260; x += 16) { fijos.push(o('corral', x, 180, Math.floor(x / 16) % 2)); if (x < 1164 || x > 1196) fijos.push(o('corral', x, 276, Math.floor(x / 16) % 2)); }
for (let y = 196; y < 276; y += 16) fijos.push(o('corral', 1100, y, 2), o('corral', 1260, y, 2)); // variante 2: el lado visto de punta

function sembrar(): Objeto[] {
  const r: Objeto[] = [];
  // Azar propio con semilla: el monte nace siempre en el mismo lugar.
  let s = 20261797;
  const al = (): number => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const ocupado = [...fijos.map((f) => ({ x: f.x, y: f.y, an: TIPOS[f.tipo].an, al: TIPOS[f.tipo].al })), ...claros];
  const cerca = (x: number, y: number, d: number): boolean => ocupado.some((f) => Math.abs(f.x - x) < d + f.an / 2 && f.y - y < d + f.al && y - f.y < d);
  for (let i = 0; i < 6200; i++) {
    const x = Math.round(12 + al() * (MUNDO_AN - 24));
    const y = Math.round(24 + al() * (MUNDO_AL - 28));
    const [suerte, v, esp] = [al(), Math.floor(al() * 2), al() < 0.5];
    const agua = orillaAgua(x, y);
    const camino = orillaCamino(x, y);
    // El paso queda despejado: se tiene que ver de lejos por dónde se cruza.
    const paso = Math.abs(x - PASO.x) < 85 && y > PASO.y - 45 && y < PASO.y + 95;
    if (agua < 8 || camino < 14 || paso || cerca(x, y, 14)) continue;
    const borde = Math.min(x, y, MUNDO_AN - x, MUNDO_AL - y);
    const monte = (agua < 70 ? 0.75 : 0) + (borde < 50 ? 0.8 : 0) + (ruido(x, y, 190, 21) > 0.66 ? 0.6 : 0);
    const cerrado = espesura(x, y);
    let tipo: Tipo | null = null;
    if (cerrado > 0.08 && suerte < 0.92) tipo = suerte < 0.42 ? 'coronilla' : suerte < 0.72 ? 'tala' : suerte < 0.84 ? 'espinillo' : 'mata';
    else if (agua < 46 && suerte < 0.4) tipo = 'sauce';
    else if (suerte < monte * 0.6) tipo = suerte * 7 % 1 < 0.6 ? 'tala' : 'espinillo';
    else if (suerte < monte * 0.6 + 0.05) tipo = 'mata';
    else if (ruido(x, y, 120, 33) > 0.68 && suerte < 0.75) tipo = 'pajonal';
    else if (suerte > 0.985) tipo = 'piedra';
    if (!tipo) continue;
    const aire = tipo === 'sauce' ? 32 : tipo === 'tala' || tipo === 'coronilla' ? 26 : tipo === 'espinillo' ? 22 : 13;
    if (r.some((q) => Math.abs(q.x - x) < aire && Math.abs(q.y - y) < aire * 0.7)) continue;
    r.push(o(tipo, x, y, v, esp));
  }
  return r;
}
/** Monte cerrado al sur del pago: cuánto hay de monte ahí, de 0 (afuera) a 1 (corazón). */
export const espesura = (x: number, y: number): number =>
  Math.max(0, 1 - Math.hypot((x - 1190) / 340, (y - 1290) / 190) + (ruido(x, y, 60, 44) - 0.5) * 0.35);

export const OBJETOS: Objeto[] = [...fijos, ...sembrar()].sort((a, b) => a.y - b.y);
export const INICIO: Punto = { x: 330, y: 330 };

const CELDA = 64;
const rejilla = new Map<number, Objeto[]>();
for (const q of OBJETOS) {
  const b = TIPOS[q.tipo].base;
  if (!b) continue;
  for (let cx = Math.floor((q.x - b[0]) / CELDA); cx <= Math.floor((q.x + b[0]) / CELDA); cx++)
    for (let cy = Math.floor((q.y - b[1]) / CELDA); cy <= Math.floor(q.y / CELDA); cy++) {
      const k = cy * 1000 + cx;
      (rejilla.get(k) ?? rejilla.set(k, []).get(k)!).push(q);
    }
}
const CAJAS_CASAS: Caja[] = CASAS.flatMap((c) => [...PAREDES.map((p) => ({ x0: c.x + p.x0, x1: c.x + p.x1, y0: c.y + p.y0, y1: c.y + p.y1 })),
  { x0: c.arcon.x - 9, x1: c.arcon.x + 9, y0: c.arcon.y - 6, y1: c.arcon.y }]);
/** El rectángulo de los pies (10×5) contra una caja. */
export const pisaCaja = (c: Caja, x: number, y: number): boolean => x + 5 > c.x0 && x - 5 < c.x1 && y > c.y0 && y - 5 < c.y1;

const orilla = new Map<number, boolean>();
/** Criba por zona, calculada la primera vez: libre se llama miles de veces por cuadro. */
function juntoAlArroyo(x: number, y: number): boolean {
  const cx = Math.floor(x / CELDA);
  const cy = Math.floor(y / CELDA);
  const k = cy * 1000 + cx;
  let cerca = orilla.get(k);
  // 46: media diagonal de la zona, redondeada para arriba.
  if (cerca === undefined) orilla.set(k, (cerca = distancia(ARROYO, (cx + 0.5) * CELDA, (cy + 0.5) * CELDA) < 48 + 46));
  return cerca;
}

/** ¿Se puede pisar? Prueba el rectángulo de los pies. sinObjeto: los que ya no están (árboles talados). */
export function libre(x: number, y: number, sinObjeto?: ReadonlySet<Objeto>): boolean {
  if (x < 8 || y < 28 || x > MUNDO_AN - 8 || y > MUNDO_AL - 4) return false;
  // El ruido corre la orilla menos de 19 px: lejos del eje del arroyo no hace falta calcularla.
  if (juntoAlArroyo(x, y) && distancia(ARROYO, x, y) < 48) for (const dx of [-5, 5]) for (const dy of [-5, 0]) if (terreno(x + dx, y + dy) === 'agua') return false;
  for (let cx = Math.floor((x - 5) / CELDA); cx <= Math.floor((x + 5) / CELDA); cx++)
    for (let cy = Math.floor((y - 5) / CELDA); cy <= Math.floor(y / CELDA); cy++)
      for (const q of rejilla.get(cy * 1000 + cx) ?? []) {
        if (sinObjeto?.has(q)) continue;
        const b = TIPOS[q.tipo].base!;
        if (x + 5 > q.x - b[0] && x - 5 < q.x + b[0] && y > q.y - b[1] && y - 5 < q.y) return false;
      }
  for (const c of CAJAS_CASAS) if (pisaCaja(c, x, y)) return false;
  return true;
}
