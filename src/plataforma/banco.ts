/**
 * Todos los sonidos del juego, hechos con cuentas: osciladores, ruido filtrado y envolventes. No toca el navegador,
 * así que se prueba y se mide en Node. `sonido.ts` los pone en un AudioBuffer y los hace sonar.
 * Sumar un sonido es sumar un renglón a `SONIDOS`.
 */

export const FRECUENCIA = 24000;

type Fuente = 'seno' | 'sierra' | 'cuadrada' | 'blanco' | 'rosa' | 'marron';
type Filtro = readonly [tipo: 'bajos' | 'altos' | 'banda', hz: number, hasta?: number, q?: number];
type Extra = {
  /** Segundos que tarda en llegar a lleno. */
  a?: number;
  /** Se sostiene y cae al final, en vez de apagarse desde el golpe. */
  sos?: boolean;
  /** Vibrato: veces por segundo y cuánto del tono. */
  vib?: readonly [number, number];
  /** Temblor del volumen: veces por segundo y hondura de 0 a 1. */
  am?: readonly [number, number];
  f?: readonly Filtro[];
};
/** Una capa: de qué, por qué tonos pasa, cuándo empieza, cuánto dura y cuánto pesa. */
export type Capa = Extra & { de: Fuente; hz: readonly number[]; en: number; d: number; v: number };

const c = (de: Fuente, hz: number | readonly number[], en: number, d: number, v: number, x: Extra = {}): Capa =>
  ({ de, hz: typeof hz === 'number' ? [hz] : hz, en, d, v, ...x });
/** Ruido filtrado: el filtro es lo que le da el material. */
const r = (de: 'blanco' | 'rosa' | 'marron', f: Filtro, en: number, d: number, v: number, x: Extra = {}): Capa => c(de, 0, en, d, v, { ...x, f: [f, ...(x.f ?? [])] });
/** Muchos golpecitos sueltos en un rato: crujidos, monedas, brasas. El reparto es siempre el mismo. */
const granos = (n: number, en: number, largo: number, hz: number, d: number, v: number): Capa[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (Math.sin((i + 1) * 91.7) + 1) / 2, b = (Math.sin((i + 1) * 53.3) + 1) / 2;
    return r('blanco', ['banda', hz * (0.7 + a * 0.7), undefined, 3], en + (largo * (i + b)) / n, d, v * (0.4 + b * 0.6));
  });

/** Nivel al que se empareja cada grupo antes de aplicarle su volumen. */
export type Grupo = 'paso' | 'casco' | 'animal' | 'golpe' | 'arma' | 'cosa' | 'mesa' | 'menu' | 'aviso' | 'cielo';
export type Receta = { g: Grupo; /** Volumen en el juego. */ v: number; /** Quién se queda si no entran todos. */ p: 1 | 2 | 3; /** Milisegundos mínimos entre dos iguales. */ cada: number; /** Tomas distintas, para que no canse. */ tomas: number; capas: readonly Capa[] };
const s = (g: Grupo, v: number, p: Receta['p'], cada: number, capas: readonly Capa[], tomas = 1): Receta => ({ g, v, p, cada, tomas, capas });

const campana = (en: number): Capa[] => [[520, 1], [1040, 0.5], [1248, 0.35], [1560, 0.2], [2184, 0.1]].map(([hz, v]) => c('seno', hz!, en, 2.4 - hz! / 1500, v!, { a: 0.012 }));
const casco = (en: number, v: number): Capa[] => [c('seno', [140, 65], en, 0.09, v, { a: 0.002 }), r('marron', ['bajos', 900], en, 0.07, v * 0.7, { a: 0.002 }), r('blanco', ['banda', 1900, undefined, 1.4], en, 0.022, v * 0.45, { a: 0.001 }), r('rosa', ['banda', 500, undefined, 1], en, 0.05, v * 0.4, { a: 0.002 })];
const metal = (hz: number, en: number, d: number, v: number): Capa[] => [1, 1.48, 2.09, 2.9].map((k, i) => c('seno', hz * k, en, d / (1 + i * 0.35), v / (1 + i * 0.6), { a: 0.002 }));
const ladra = (en: number): Capa[] => [c('sierra', [420, 560, 300], en, 0.16, 1, { a: 0.012, f: [['banda', 850, 600, 1.6]] }), r('rosa', ['banda', 1300, 800, 1.5], en, 0.12, 0.5, { a: 0.01 })];
/** Tres sílabas sin palabras: lo que da la voz es el tono y por dónde pasa el aire. */
const murmullo = (hz: number, boca: number): Capa[] => [[0, 1, 0.075, 1], [0.085, 1.12, 0.06, 0.75], [0.16, 0.9, 0.11, 0.9]].flatMap(([en, k, d, v]) => [
  c('sierra', [hz * k!, hz * k! * 1.06, hz * k! * 0.94], en!, d!, v!, { a: 0.016, f: [['banda', boca * (2 - k!), boca * k!, 1.6], ['bajos', 2200]] }),
  c('seno', [hz * k!, hz * k! * 0.95], en!, d!, v! * 0.5, { a: 0.016 }),
]);

export const SONIDOS = {
  // ───── Pasos, según el suelo ─────
  pasoPasto: s('paso', 0.22, 1, 90, [r('rosa', ['banda', 2600, 1500, 0.8], 0, 0.11, 0.7, { a: 0.018 }), r('marron', ['bajos', 500], 0, 0.06, 0.3)], 3),
  pasoTierra: s('paso', 0.24, 1, 90, [r('marron', ['bajos', 620], 0, 0.09, 1), r('rosa', ['banda', 1200, 800, 1.2], 0.004, 0.06, 0.35)], 3),
  pasoPiedra: s('paso', 0.24, 1, 90, [r('blanco', ['banda', 1900, undefined, 2], 0, 0.035, 1.3, { a: 0.001 }), c('seno', [260, 170], 0, 0.045, 0.35), r('marron', ['bajos', 900], 0, 0.04, 0.35)], 3),
  pasoMadera: s('paso', 0.26, 1, 90, [c('seno', [180, 140], 0, 0.11, 1, { a: 0.002 }), c('seno', 410, 0, 0.06, 0.3), r('marron', ['bajos', 900], 0, 0.04, 0.5)], 3),
  pasoAgua: s('paso', 0.3, 1, 90, [r('blanco', ['banda', 900, 2600, 1.1], 0, 0.2, 0.7, { a: 0.025 }), c('seno', [420, 900], 0.04, 0.07, 0.25), c('seno', [600, 1300], 0.11, 0.05, 0.15)], 3),
  // ───── Caballo ─────
  casco: s('casco', 0.34, 2, 70, casco(0, 1), 3),
  galope: s('casco', 0.46, 2, 200, [...casco(0, 0.7), ...casco(0.075, 0.8), ...casco(0.15, 1)], 2),
  corcovo: s('casco', 0.5, 2, 250, [...casco(0, 1), r('rosa', ['banda', 700, 1500, 1], 0.08, 0.3, 0.6, { a: 0.05, am: [38, 0.7] })]),
  montar: s('cosa', 0.3, 2, 300, [r('rosa', ['banda', 900, 500, 2], 0, 0.22, 0.8, { a: 0.03, am: [45, 0.8] }), r('marron', ['bajos', 500], 0.16, 0.12, 1)]),
  // ───── Animales ─────
  relincho: s('animal', 0.5, 2, 900, [c('sierra', [780, 1350, 1150, 760, 430], 0, 1.1, 1, { a: 0.05, sos: true, vib: [11, 0.09], am: [11, 0.5], f: [['banda', 1500, 900, 1]] }), r('rosa', ['banda', 2000, 900, 1], 0, 0.9, 0.25, { a: 0.1, sos: true, am: [11, 0.6] })]),
  mugido: s('animal', 0.36, 1, 2500, [c('sierra', [105, 135, 128, 92], 0, 1.5, 1, { a: 0.22, sos: true, vib: [5, 0.015], f: [['banda', 320, 520, 1.4], ['bajos', 1300]] })], 2),
  oveja: s('animal', 0.3, 1, 2000, [c('sierra', [300, 340, 290], 0, 0.75, 1, { a: 0.05, sos: true, am: [17, 0.75], vib: [17, 0.03], f: [['banda', 950, 850, 1.6]] })], 2),
  ladrido: s('animal', 0.44, 2, 350, [...ladra(0), ...ladra(0.24)], 2),
  rana: s('animal', 0.14, 1, 250, [c('cuadrada', [430, 520], 0, 0.09, 0.8, { a: 0.012, am: [55, 0.9], f: [['banda', 1100, undefined, 2]] }), c('cuadrada', [450, 540], 0.16, 0.11, 1, { a: 0.012, am: [55, 0.9], f: [['banda', 1100, undefined, 2]] })], 3),
  trino: s('animal', 0.09, 1, 1500, [c('seno', [3100, 3800, 3400], 0, 0.1, 0.8, { a: 0.02, sos: true }), c('seno', [3600, 2900], 0.15, 0.08, 0.7, { a: 0.02 }), c('seno', [3000, 4100], 0.28, 0.14, 1, { a: 0.025, vib: [28, 0.03] })], 3),
  // ───── El cielo y el pueblo ─────
  trueno: s('cielo', 0.85, 3, 2000, [r('blanco', ['bajos', 1600, 250], 0, 0.6, 0.45, { a: 0.01 }), r('rosa', ['bajos', 600, 160], 0.1, 3.2, 0.4, { a: 0.2, sos: true, am: [2.3, 0.7] }), r('marron', ['bajos', 190, 70], 0.04, 3.8, 1, { a: 0.12, sos: true, am: [3.1, 0.7] }), r('marron', ['bajos', 130, 55], 0.9, 3, 0.8, { a: 0.5, am: [1.7, 0.6] })], 3),
  campana: s('cielo', 0.16, 1, 3000, [...campana(0), ...campana(1.5), ...campana(3)]),
  // ───── Trabajo y armas ─────
  hacha: s('golpe', 0.46, 2, 150, [c('seno', [210, 95], 0, 0.16, 1, { a: 0.001 }), r('blanco', ['banda', 1500, 600, 1.2], 0, 0.06, 0.7, { a: 0.001 }), ...granos(5, 0.03, 0.14, 2400, 0.02, 0.25)], 3),
  martillo: s('golpe', 0.34, 1, 200, [c('seno', [330, 250], 0, 0.07, 1, { a: 0.001 }), c('seno', 780, 0, 0.04, 0.3), r('blanco', ['banda', 2200, undefined, 2], 0, 0.02, 0.4, { a: 0.001 })], 3),
  pala: s('golpe', 0.34, 1, 250, [r('rosa', ['banda', 2200, 800, 1.2], 0, 0.22, 0.6, { a: 0.03 }), r('marron', ['bajos', 500], 0.04, 0.2, 1, { a: 0.02 }), ...granos(6, 0.18, 0.18, 1800, 0.025, 0.2)], 2),
  pico: s('golpe', 0.36, 1, 250, [...metal(1150, 0, 0.14, 0.8), r('marron', ['bajos', 900], 0, 0.08, 0.6, { a: 0.001 }), ...granos(4, 0.04, 0.1, 3200, 0.02, 0.3)], 2),
  siega: s('golpe', 0.26, 1, 200, [r('blanco', ['banda', 2000, 5200, 1], 0, 0.16, 0.8, { a: 0.07 }), ...granos(5, 0.08, 0.1, 3000, 0.02, 0.3)], 3),
  facon: s('golpe', 0.44, 3, 120, [...metal(1900, 0, 0.18, 0.7), r('blanco', ['altos', 2500], 0, 0.07, 0.6, { a: 0.012 }), r('marron', ['bajos', 700], 0.015, 0.1, 0.6, { a: 0.002 })], 3),
  trabuco: s('arma', 0.9, 3, 150, [r('blanco', ['bajos', 5000, 500], 0, 0.3, 0.8, { a: 0.001 }), r('marron', ['bajos', 400, 80], 0, 0.9, 1, { a: 0.002 }), c('seno', [120, 40], 0, 0.35, 0.9, { a: 0.002 })], 2),
  canon: s('arma', 1, 3, 200, [r('blanco', ['bajos', 1800, 200], 0, 0.45, 0.5, { a: 0.003 }), r('marron', ['bajos', 220, 50], 0, 2, 1, { a: 0.004 }), c('seno', [80, 30], 0, 0.8, 1, { a: 0.003 })]),
  arco: s('arma', 0.34, 2, 150, [c('sierra', [190, 175], 0, 0.2, 0.7, { a: 0.002, f: [['bajos', 1600, 300]] }), r('blanco', ['banda', 2600, 1200, 1.5], 0.02, 0.22, 0.4, { a: 0.02 })]),
  boleadoras: s('arma', 0.4, 2, 250, [r('rosa', ['banda', 500, 1100, 2.5], 0, 0.5, 0.8, { a: 0.2, sos: true, am: [9, 0.85] }), r('rosa', ['banda', 1100, 600, 2], 0.44, 0.22, 0.7, { a: 0.05 })]),
  revoleo: s('arma', 0.2, 1, 250, [r('rosa', ['banda', 450, 900, 2.5], 0, 0.3, 1, { a: 0.14 })], 2),
  lazo: s('arma', 0.36, 2, 200, [r('rosa', ['banda', 600, 1900, 2], 0, 0.34, 0.9, { a: 0.16 }), r('marron', ['bajos', 900], 0.34, 0.07, 0.25)]),
  rompe: s('golpe', 0.44, 2, 250, [r('blanco', ['banda', 1800, 700, 0.8], 0, 0.14, 0.8, { a: 0.001 }), ...granos(8, 0.04, 0.3, 2600, 0.03, 0.5)]),
  cruje: s('golpe', 0.55, 3, 500, [...granos(16, 0, 0.9, 900, 0.035, 0.9), c('sierra', [90, 130, 70], 0, 1, 0.35, { a: 0.2, sos: true, am: [23, 0.9], f: [['banda', 600, undefined, 3]] })]),
  arbol: s('golpe', 0.7, 3, 500, [...granos(12, 0, 0.35, 1400, 0.04, 0.5), r('marron', ['bajos', 260, 60], 0.28, 1.1, 1, { a: 0.01 }), c('seno', [90, 35], 0.28, 0.6, 0.8), r('rosa', ['banda', 2500, 900, 0.7], 0.3, 0.8, 0.3, { a: 0.05 })]),
  herida: s('aviso', 0.5, 3, 250, [c('seno', [150, 55], 0, 0.22, 1, { a: 0.003 }), r('marron', ['bajos', 600], 0, 0.14, 0.8), c('sierra', [180, 130], 0.04, 0.16, 0.2, { a: 0.03, f: [['bajos', 700]] })], 2),
  caida: s('aviso', 0.6, 3, 400, [r('marron', ['bajos', 500, 120], 0, 0.4, 1, { a: 0.003 }), c('seno', [110, 40], 0, 0.3, 0.9), ...granos(5, 0.12, 0.25, 900, 0.04, 0.3)]),
  // ───── Cosas de todos los días ─────
  chapuzon: s('cosa', 0.5, 2, 300, [r('blanco', ['bajos', 4000, 900], 0, 0.5, 0.9, { a: 0.012 }), c('seno', [260, 120], 0, 0.14, 0.5), c('seno', [500, 1100], 0.2, 0.08, 0.2), c('seno', [700, 1500], 0.34, 0.06, 0.15)]),
  tomar: s('cosa', 0.34, 2, 400, [0, 0.19, 0.38].flatMap((en) => [c('seno', [260, 620], en, 0.11, 1, { a: 0.02 }), r('rosa', ['banda', 800, 1500, 3], en, 0.1, 0.35, { a: 0.03 })])),
  mate: s('cosa', 0.3, 2, 500, [r('blanco', ['banda', 1300, 2000, 4], 0, 0.75, 0.8, { a: 0.12, sos: true, am: [27, 0.85] }), c('seno', [420, 560], 0, 0.75, 0.15, { a: 0.1, sos: true, am: [27, 0.9] })]),
  hervor: s('cosa', 0.24, 1, 600, [r('blanco', ['altos', 3000], 0, 0.9, 0.5, { a: 0.03, am: [31, 0.6] }), ...granos(10, 0.05, 0.7, 3500, 0.015, 0.5)]),
  comer: s('cosa', 0.3, 2, 400, [0, 0.22, 0.46].flatMap((en, i) => granos(4, en, 0.08, 1500 + i * 150, 0.03, 0.9))),
  puerta: s('cosa', 0.3, 2, 700, [c('sierra', [300, 420, 360], 0, 0.42, 2.4, { a: 0.1, sos: true, am: [37, 0.9], f: [['banda', 1100, 1500, 4]] }), r('marron', ['bajos', 600], 0.44, 0.14, 1, { a: 0.002 }), c('seno', [150, 90], 0.44, 0.1, 0.6)]),
  arcon: s('cosa', 0.32, 2, 400, [c('sierra', [180, 260], 0, 0.28, 1.6, { a: 0.08, am: [29, 0.9], f: [['banda', 800, undefined, 4]] }), c('seno', [140, 100], 0.28, 0.13, 1), r('marron', ['bajos', 700], 0.28, 0.08, 0.8), ...metal(1300, 0.02, 0.08, 0.12)]),
  bulto: s('cosa', 0.24, 1, 120, [r('rosa', ['banda', 1100, 700, 1.2], 0, 0.14, 0.8, { a: 0.03 }), r('marron', ['bajos', 400], 0.06, 0.09, 0.8)], 3),
  juntar: s('cosa', 0.2, 1, 150, [r('rosa', ['banda', 1800, 3000, 1.4], 0, 0.09, 0.8, { a: 0.02 }), c('seno', [500, 800], 0.02, 0.09, 0.4, { a: 0.01 })]),
  hecho: s('cosa', 0.3, 2, 300, [c('seno', [330, 250], 0, 0.08, 0.8), c('seno', [350, 270], 0.13, 0.08, 0.8), r('rosa', ['banda', 1600, 900, 1.2], 0.25, 0.18, 0.5, { a: 0.04 })]),
  cobrar: s('cosa', 0.28, 2, 250, [...metal(2300, 0, 0.22, 0.5), ...metal(2750, 0.07, 0.2, 0.5), ...metal(3100, 0.15, 0.28, 0.6)]),
  pagar: s('cosa', 0.26, 2, 250, [...metal(2000, 0, 0.14, 0.6), ...metal(1700, 0.09, 0.18, 0.5), r('marron', ['bajos', 700], 0.1, 0.06, 0.8)]),
  // ───── La mesa ─────
  repartir: s('mesa', 0.3, 2, 400, [0, 0.11, 0.22, 0.33, 0.44, 0.55].map((en) => r('blanco', ['banda', 3200, 1600, 1], en, 0.06, 0.8, { a: 0.014 }))),
  naipe: s('mesa', 0.3, 2, 90, [r('blanco', ['banda', 2800, 1400, 1], 0, 0.06, 0.7, { a: 0.012 }), r('marron', ['bajos', 900], 0.045, 0.05, 0.3, { a: 0.001 })], 3),
  taba: s('mesa', 0.36, 2, 400, [c('seno', [520, 400], 0, 0.06, 1, { a: 0.001 }), r('marron', ['bajos', 900], 0, 0.07, 0.8), c('seno', [600, 480], 0.15, 0.05, 0.6, { a: 0.001 }), c('seno', [480, 400], 0.25, 0.05, 0.4, { a: 0.001 })]),
  // ───── Las voces de la charla: de la más honda a la de gurí ─────
  vozHonda: s('cosa', 0.16, 2, 220, murmullo(92, 430), 3),
  vozHombre: s('cosa', 0.16, 2, 220, murmullo(122, 560), 3),
  vozMozo: s('cosa', 0.15, 2, 220, murmullo(158, 660), 3),
  vozMujer: s('cosa', 0.14, 2, 220, murmullo(214, 820), 3),
  vozGuri: s('cosa', 0.12, 2, 220, murmullo(310, 1150), 3),
  // ───── Menús y avisos ─────
  boton: s('menu', 0.24, 3, 40, [c('seno', [620, 470], 0, 0.06, 1, { a: 0.004 }), r('marron', ['bajos', 1200], 0, 0.03, 0.4)]),
  foco: s('menu', 0.1, 1, 40, [c('seno', [820, 760], 0, 0.035, 1, { a: 0.004 })]),
  muestra: s('menu', 0.4, 3, 60, [...metal(880, 0, 0.35, 0.6), r('marron', ['bajos', 800], 0, 0.06, 0.5)]),
  /** Dos notas que suben apenas: hay que mirar. */
  peligro: s('aviso', 0.34, 3, 1500, [c('seno', 392, 0, 0.17, 1, { a: 0.015 }), c('seno', 392 * 2, 0, 0.14, 0.2, { a: 0.015 }), c('seno', 466, 0.2, 0.26, 1, { a: 0.015 }), c('seno', 466 * 2, 0.2, 0.2, 0.2, { a: 0.015 })]),
  /** Con respeto: tres campanadas hondas y lentas, sin golpe. */
  muerte: s('aviso', 0.42, 3, 4000, [196, 165, 131].flatMap((hz, i) => [c('seno', hz, i * 0.85, 2, 1, { a: 0.07 }), c('seno', hz * 2.01, i * 0.85, 1.3, 0.22, { a: 0.07 })])),
} as const satisfies Record<string, Receta>;

export type Id = keyof typeof SONIDOS;

// ───────── La síntesis ─────────

function azarDe(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Filtro de dos polos (las fórmulas de siempre), con el corte que puede correrse. */
export function filtrar(x: Float32Array, [tipo, hz, hasta = hz, q = 0.707]: Filtro): void {
  let b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    if (i % 32 === 0) {
      const f = Math.min(FRECUENCIA * 0.45, Math.max(20, hz * (hasta / hz) ** (i / x.length)));
      const w = (2 * Math.PI * f) / FRECUENCIA, cos = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
      [b0, b1, b2] = tipo === 'bajos' ? [(1 - cos) / 2, 1 - cos, (1 - cos) / 2] : tipo === 'altos' ? [(1 + cos) / 2, -1 - cos, (1 + cos) / 2] : [al, 0, -al];
      b0 /= a0; b1 /= a0; b2 /= a0; a1 = (-2 * cos) / a0; a2 = (1 - al) / a0;
    }
    const e = x[i]!, y = b0 * e + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = e; y2 = y1; y1 = y; x[i] = y;
  }
}

/** Una capa sola, ya filtrada y con su envolvente. Termina siempre en cero. */
export function tocarCapa(k: Capa, azar: () => number): Float32Array {
  const n = Math.max(2, Math.round(k.d * FRECUENCIA)), x = new Float32Array(n);
  let fase = 0, cafe = 0, b0 = 0, b1 = 0, b2 = 0;
  const pasos = k.hz.length - 1;
  for (let i = 0; i < n; i++) {
    const t = i / FRECUENCIA;
    let v: number;
    if (k.de === 'blanco') v = azar() * 2 - 1;
    else if (k.de === 'marron') { /* Por debajo de 100 Hz no: un parlante chico no lo da y tapa lo demás. */ cafe = (cafe + (azar() * 2 - 1) * 0.08) * 0.97; v = cafe * 6; }
    else if (k.de === 'rosa') {
      const w = azar() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
      v = (b0 + b1 + b2 + w * 0.1848) / 4;
    } else {
      const p = pasos ? (i / n) * pasos : 0, j = Math.min(pasos - 1, Math.floor(p));
      let hz = pasos ? k.hz[j]! + (k.hz[j + 1]! - k.hz[j]!) * (p - j) : k.hz[0]!;
      if (k.vib) hz *= 1 + Math.sin(2 * Math.PI * k.vib[0] * t) * k.vib[1];
      fase = (fase + hz / FRECUENCIA) % 1;
      v = k.de === 'seno' ? Math.sin(2 * Math.PI * fase) : k.de === 'sierra' ? 2 * fase - 1 : fase < 0.5 ? 1 : -1;
    }
    x[i] = v;
  }
  for (const f of k.f ?? []) filtrar(x, f);
  const sube = Math.max(0.001, k.a ?? 0.004), cierra = Math.min(0.012, k.d / 4);
  for (let i = 0; i < n; i++) {
    const t = i / FRECUENCIA, queda = k.d - t;
    let e = t < sube ? t / sube : k.sos ? Math.min(1, queda / (k.d * 0.3)) : Math.exp((-5 * (t - sube)) / Math.max(0.001, k.d - sube));
    e *= Math.min(1, queda / cierra, (n - 1 - i) / (cierra * FRECUENCIA));
    if (k.am) e *= 1 - k.am[1] * (0.5 + 0.5 * Math.cos(2 * Math.PI * k.am[0] * t));
    x[i] = x[i]! * e * k.v;
  }
  return x;
}

/** El nivel de la parte más fuerte, en ventanas de 50 ms: así se compara un golpe corto con un mugido largo. */
export function nivel(x: Float32Array, ventana = 0.05): number {
  const n = Math.min(x.length, Math.round(ventana * FRECUENCIA)), paso = Math.max(1, n >> 2);
  let mejor = 0;
  for (let i = 0; i === 0 || i + n <= x.length; i += paso) {
    let e = 0;
    for (let j = i; j < i + n; j++) e += x[j]! * x[j]!;
    mejor = Math.max(mejor, Math.sqrt(e / n));
  }
  return mejor;
}

/** Saca la corriente continua y los retumbos que no se oyen. */
function centrar(x: Float32Array): void {
  filtrar(x, ['altos', 28]);
}
/** Lleva al nivel pedido, redondeando las puntas: ningún sonido solo pasa de 0,85. */
function emparejar(x: Float32Array, actual: number, pedido: number): void {
  const k = actual > 0 ? pedido / actual : 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i]! * k, a = Math.abs(v);
    x[i] = a <= 0.6 ? v : Math.sign(v) * (0.6 + 0.25 * Math.tanh((a - 0.6) / 0.25));
  }
}

export const NIVEL = 0.2;

/** El sonido entero, en mono. La toma cambia el ruido, no la forma. */
export function sintetizar(id: Id, toma = 0): Float32Array {
  const receta: Receta = SONIDOS[id];
  const azar = azarDe([...id].reduce((n, l) => n * 31 + l.charCodeAt(0), 7) + toma * 977);
  const largo = Math.max(...receta.capas.map((k) => k.en + k.d));
  const x = new Float32Array(Math.ceil(largo * FRECUENCIA) + 2);
  for (const k of receta.capas) {
    const y = tocarCapa(k, azar), en = Math.round(k.en * FRECUENCIA);
    for (let i = 0; i < y.length && en + i < x.length; i++) x[en + i] = x[en + i]! + y[i]!;
  }
  centrar(x);
  emparejar(x, nivel(x), NIVEL);
  // El filtro deja una colita: se cierra en cero para que no haga clic.
  const fin = Math.min(x.length, Math.round(0.006 * FRECUENCIA));
  for (let i = 0; i < fin; i++) x[x.length - 1 - i] = x[x.length - 1 - i]! * (i / fin);
  return x;
}

// ───────── Los ambientes, que dan vueltas sin costura ─────────

export type Ambiente = 'viento' | 'grillos' | 'chicharras' | 'arroyo' | 'olas' | 'lluviaPasto' | 'lluviaTecho' | 'murmullo' | 'fuego';

/** Suma una capa a la vuelta; lo que se pasa del final entra por el principio, y así no se nota dónde empieza. */
function enRueda(x: Float32Array, k: Capa, azar: () => number): void {
  const y = tocarCapa(k, azar), en = Math.round(k.en * FRECUENCIA);
  for (let i = 0; i < y.length; i++) x[(en + i) % x.length] = x[(en + i) % x.length]! + y[i]!;
}
/** Ruido parejo de fondo: el final se funde con el principio. */
function fondo(x: Float32Array, de: 'blanco' | 'rosa' | 'marron', filtros: readonly Filtro[], v: number, azar: () => number): void {
  const n = x.length, cruce = Math.round(0.6 * FRECUENCIA), warm = 2400;
  const y = tocarCapa({ de, hz: [0], en: 0, d: (n + cruce + warm) / FRECUENCIA, v: 1, sos: true, a: 0.001 }, azar).slice(0, n + cruce + warm);
  for (const f of filtros) filtrar(y, f);
  for (let i = 0; i < n; i++) {
    let s = y[warm + i]!;
    if (i < cruce) { const t = i / cruce; s = s * Math.sqrt(t) + y[warm + n + i]! * Math.sqrt(1 - t); }
    x[i] = x[i]! + s * v;
  }
}

type Armado = { largo: number; /** Nivel medio al que queda. */ nivel: number; arma(x: Float32Array, azar: () => number, largo: number): void };
const entre = (azar: () => number, a: number, b: number): number => a + azar() * (b - a);
const muchas = (x: Float32Array, n: number, azar: () => number, de: (en: number) => Capa): void => {
  for (let i = 0; i < n; i++) enRueda(x, de(((i + azar()) * x.length) / n / FRECUENCIA), azar);
};

export const AMBIENTES: Record<Ambiente, Armado> = {
  // El filtro que lo abre y lo cierra con las ráfagas va en vivo.
  viento: { largo: 7, nivel: 0.16, arma: (x, az) => { fondo(x, 'rosa', [['bajos', 2500]], 1, az); fondo(x, 'marron', [['bajos', 500]], 0.6, az); } },
  // Tres grillos, cada uno a su ritmo: tres o cuatro pulsos cortos cerca de los 4 a 5 kHz.
  grillos: {
    largo: 6, nivel: 0.07,
    arma: (x, az, largo) => {
      for (const [hz, cada, v, pulsos] of [[4300, 0.6, 1, 4], [4750, 0.75, 0.6, 3], [4050, 0.5, 0.35, 3]] as const) {
        const veces = Math.round(largo / cada);
        for (let i = 0; i < veces; i++) for (let p = 0; p < pulsos; p++) enRueda(x, c('seno', hz * entre(az, 0.995, 1.005), (i * largo) / veces + p * 0.03 + cada * v * 0.37, 0.022, v, { a: 0.007, sos: true }), az);
      }
    },
  },
  chicharras: {
    largo: 8, nivel: 0.07,
    arma: (x, az) => {
      for (const [hz, golpe, v] of [[5600, 190, 1], [6400, 230, 0.6]] as const) for (let i = 0; i < 3; i++)
        enRueda(x, r('blanco', ['banda', hz, hz * 0.94, 7], (i * 8) / 3 + v, 3.2, v, { a: 1, sos: true, am: [golpe, 0.9] }), az);
    },
  },
  // Agua que corre: un murmullo y muchas burbujas que suben de tono.
  arroyo: {
    largo: 6, nivel: 0.1,
    arma: (x, az) => {
      fondo(x, 'rosa', [['banda', 700, undefined, 0.6]], 0.5, az);
      muchas(x, 150, az, (en) => { const hz = entre(az, 320, 1500); return c('seno', [hz, hz * entre(az, 1.3, 2)], en, entre(az, 0.03, 0.09), entre(az, 0.03, 0.2), { a: 0.008 }); });
    },
  },
  // Dos olas por vuelta: suben, revientan y se van chupando.
  olas: {
    largo: 11, nivel: 0.1,
    arma: (x, az) => {
      fondo(x, 'marron', [['bajos', 300]], 0.18, az);
      for (const [en, v] of [[0, 1], [5.6, 0.75]] as const) {
        enRueda(x, r('rosa', ['bajos', 350, 2200], en, 2.4, v * 0.8, { a: 2, sos: false }), az);
        enRueda(x, r('blanco', ['bajos', 3500, 500], en + 2, 3.8, v * 0.5, { a: 0.25 }), az);
        enRueda(x, r('marron', ['bajos', 260], en + 1.2, 3, v, { a: 0.9 }), az);
      }
    },
  },
  // Sobre el pasto: un siseo parejo y blando, con gotas sueltas.
  lluviaPasto: {
    largo: 5, nivel: 0.11,
    arma: (x, az) => {
      fondo(x, 'rosa', [['altos', 600], ['bajos', 7000]], 1, az);
      muchas(x, 260, az, (en) => r('blanco', ['banda', entre(az, 2000, 6000), undefined, 2], en, entre(az, 0.008, 0.025), entre(az, 0.1, 0.6), { a: 0.001 }));
    },
  },
  // Adentro: la lluvia llega apagada, el techo tamborilea y el alero gotea.
  lluviaTecho: {
    largo: 5, nivel: 0.1,
    arma: (x, az) => {
      fondo(x, 'rosa', [['bajos', 900]], 0.35, az);
      muchas(x, 220, az, (en) => r('marron', ['bajos', entre(az, 500, 1400)], en, entre(az, 0.015, 0.045), entre(az, 0.2, 1), { a: 0.001 }));
      muchas(x, 9, az, (en) => { const hz = entre(az, 500, 950); return c('seno', [hz, hz * 1.7], en, 0.07, 0.35, { a: 0.003 }); });
    },
  },
  // Gente a lo lejos: sílabas sueltas sin palabras, cada una con su boca.
  murmullo: {
    largo: 8, nivel: 0.07,
    arma: (x, az) => {
      fondo(x, 'rosa', [['banda', 500, undefined, 0.7]], 0.16, az);
      muchas(x, 190, az, (en) => {
        const voz = entre(az, 100, 240), boca = entre(az, 350, 1100);
        return c('sierra', [voz, voz * entre(az, 0.85, 1.15)], en, entre(az, 0.09, 0.24), entre(az, 0.1, 0.5), { a: 0.04, f: [['banda', boca, boca * entre(az, 0.7, 1.4), 2.5], ['bajos', 1800]] });
      });
    },
  },
  fuego: {
    largo: 5, nivel: 0.09,
    arma: (x, az) => {
      fondo(x, 'marron', [['bajos', 450]], 0.1, az);
      muchas(x, 70, az, (en) => r('blanco', ['banda', entre(az, 900, 4500), undefined, 1.5], en, entre(az, 0.003, 0.02), az() ** 3 * 1.6 + 0.08, { a: 0.0005 }));
    },
  },
};

export function sintetizarAmbiente(id: Ambiente): Float32Array {
  const a = AMBIENTES[id];
  const x = new Float32Array(Math.round(a.largo * FRECUENCIA));
  a.arma(x, azarDe([...id].reduce((n, l) => n * 31 + l.charCodeAt(0), 11)), a.largo);
  // Sin corriente continua: se pasa dos veces la vuelta por el filtro y queda la segunda.
  const doble = new Float32Array(x.length * 2);
  doble.set(x); doble.set(x, x.length);
  centrar(doble);
  x.set(doble.subarray(x.length));
  let e = 0;
  for (const v of x) e += v * v;
  emparejar(x, Math.sqrt(e / x.length), a.nivel);
  return x;
}
