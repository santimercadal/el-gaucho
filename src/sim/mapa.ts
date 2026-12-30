import { ruido } from '../arte/lienzo.ts';
import { PAREDES, TIPOS, pisaCaja, type Caja, type Objeto, type Tipo } from './cosas.ts';
import { PASO, type Punto } from './pais.ts';
import { aguaCerca, aguaCruda, orillaAgua, orillaCamino, terreno } from './terreno.ts';
import { PAGO_AL, PAGO_AN, frenosEn, registrarPago } from './zonas.ts';

export { PAREDES, TIPOS, adentroDe, pisaCaja, type Caja, type Objeto, type Tipo } from './cosas.ts';
export { ARROYO, CAMINOS_PAGO as CAMINOS, PASO, type Punto } from './pais.ts';
export { RADIO_PASO, orillaAgua, orillaCamino, terreno, type Terreno } from './terreno.ts';
export { TROZO, objeto } from './zonas.ts';

/** El pago del principio: la esquina del país de donde sale todo. El resto del mapa está en pais.ts, sitios.ts y zonas.ts. */
export const MUNDO_AN = PAGO_AN;
export const MUNDO_AL = PAGO_AL;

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
/** Casas de otros, con el arcón adentro. */
export const CASAS = [
  { id: 'chacra', x: 344, y: 1240, arcon: { x: 308, y: 1204 } },
  { id: 'puesto', x: 1800, y: 860, arcon: { x: 1836, y: 824 } },
] as const;
export type IdCasa = (typeof CASAS)[number]['id'];

/** La mesa de juego, afuera de lo de Mosquera. */
export const MESA_PAGO: Punto = { x: 376, y: 672 };

type Suelto = Omit<Objeto, 'id'>;
const o = (tipo: Tipo, x: number, y: number, variante = 0, espejo = false): Suelto => ({ tipo, x, y, variante, espejo });
const fijos: Suelto[] = [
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

function sembrar(): Suelto[] {
  const r: Suelto[] = [];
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
    // El cerco de monte del borde ya no está, pero se sigue sembrando: así ningún índice guardado cambia de árbol.
    const borde = Math.min(x, y, MUNDO_AN - x, MUNDO_AL - y) < 50;
    const natural = (agua < 70 ? 0.75 : 0) + (ruido(x, y, 190, 21) > 0.66 ? 0.6 : 0);
    const monte = natural + (borde ? 0.8 : 0);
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
    const sobra = borde && cerrado <= 0.08 && suerte >= natural * 0.6 && (tipo === 'tala' || tipo === 'espinillo' || tipo === 'mata');
    r.push({ ...o(tipo, x, y, v, esp), ...(sobra ? { fuera: true as const } : {}) });
  }
  return r;
}
/** Monte cerrado al sur del pago: cuánto hay de monte ahí, de 0 (afuera) a 1 (corazón). */
export const espesura = (x: number, y: number): number =>
  Math.max(0, 1 - Math.hypot((x - 1190) / 340, (y - 1290) / 190) + (ruido(x, y, 60, 44) - 0.5) * 0.35);

/** Los del pago. El id de cada uno es su índice. Los que dicen fuera no están más. */
export const OBJETOS: readonly Objeto[] = [...fijos, ...sembrar()].sort((a, b) => a.y - b.y)
  // Los caballos del palenque ahora son de verdad (fauna.ts): el dibujo queda solo por su índice.
  // Lo que se suma después va al final: los índices guardados no cambian.
  .concat(o('mesita', MESA_PAGO.x, MESA_PAGO.y))
  .map((q, id) => ({ ...q, id, ...(q.tipo === 'caballo' ? { fuera: true as const } : {}) }));
/** Dónde están atados los caballos ajenos del pago. */
export const PALENQUES: readonly Punto[] = OBJETOS.filter((q) => q.tipo === 'caballo').map((q) => ({ x: q.x, y: q.y }));
registrarPago(OBJETOS);
export const INICIO: Punto = { x: 330, y: 330 };

const CELDA = 64;
const CAJAS_CASAS: Caja[] = CASAS.flatMap((c) => [...PAREDES.map((p) => ({ x0: c.x + p.x0, x1: c.x + p.x1, y0: c.y + p.y0, y1: c.y + p.y1 })),
  { x0: c.arcon.x - 9, x1: c.arcon.x + 9, y0: c.arcon.y - 6, y1: c.arcon.y }]);

const cribas = new Map<number, boolean>();
/** Criba por celda, calculada la primera vez: libre se llama miles de veces por cuadro. */
function juntoAlAgua(cx: number, cy: number): boolean {
  const k = (cy + 4096) * 16384 + cx + 8192;
  let cerca = cribas.get(k);
  if (cerca === undefined) {
    if (cribas.size > 60_000) cribas.clear();
    cribas.set(k, (cerca = aguaCerca((cx + 0.5) * CELDA, (cy + 0.5) * CELDA)));
  }
  return cerca;
}

/** ¿Se puede pisar? Prueba el rectángulo de los pies. sin: ids de los que ya no están (árboles talados). El agua honda no se pisa. */
export function libre(x: number, y: number, sin?: ReadonlySet<number>): boolean {
  return seco(x, y) && despejado(x, y, sin);
}
/** Ni agua honda ni mar. */
export function seco(x: number, y: number): boolean {
  // El ruido corre la orilla menos de 19 px: más lejos del agua no hace falta calcularla.
  if (juntoAlAgua(Math.floor(x / CELDA), Math.floor(y / CELDA)) && aguaCruda(x, y) < 28) for (const dx of [-5, 5]) for (const dy of [-5, 0]) if (terreno(x + dx, y + dy) === 'agua') return false;
  return true;
}
/** Ningún objeto ni casa en los pies. */
export function despejado(x: number, y: number, sin?: ReadonlySet<number>): boolean {
  for (const q of frenosEn(Math.floor(x / CELDA), Math.floor(y / CELDA))) {
    const b = TIPOS[q.tipo].base!;
    if (x + 5 > q.x - b[0] && x - 5 < q.x + b[0] && y > q.y - b[1] && y - 5 < q.y && !sin?.has(q.id)) return false;
  }
  if (x > 200 && x < MUNDO_AN && y > 700 && y < MUNDO_AL) for (const c of CAJAS_CASAS) if (pisaCaja(c, x, y)) return false;
  return true;
}
