/** Lo que puede haber parado en el mapa: tipos, medidas y cajas que frenan. */
import type { Punto } from './pais.ts';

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
  // Afuera de la pulpería: la mesa con sus bancos.
  mesita: { an: 56, al: 40, base: [26, 16] },
  // El país: monte, sierra, bañado y palmar.
  ceibo: { an: 56, al: 60, base: [6, 5] },
  palmera: { an: 56, al: 96, base: [5, 5] },
  roca: { an: 56, al: 40, base: [24, 14] },
  junco: { an: 24, al: 32, base: null },
  cardo: { an: 16, al: 22, base: null },
  // Pueblos y tolderías.
  capilla: { an: 96, al: 112, base: [40, 30] },
  iglesia: { an: 144, al: 136, base: [64, 40] },
  azotea: { an: 112, al: 80, base: [52, 30] },
  toldo: { an: 64, al: 44, base: [26, 16] },
  horno: { an: 32, al: 32, base: [13, 10] },
  muralla: { an: 64, al: 52, base: [32, 14] },
  porton: { an: 96, al: 84, base: [48, 16] },
  garita: { an: 32, al: 60, base: [13, 12] },
  // Montevideo adentro de los muros. muro: un tramo de norte a sur, se repite cada 32. puerta: las hojas del portón (la que frena la pone ciudad.ts).
  muro: { an: 32, al: 68, base: [12, 32] },
  puerta: { an: 32, al: 112, base: null },
  casona: { an: 112, al: 80, base: [52, 30] },
  alto: { an: 112, al: 116, base: [52, 30] },
  matriz: { an: 176, al: 176, base: [80, 44] },
  cabildo: { an: 208, al: 128, base: [98, 40] },
  fuerte: { an: 176, al: 112, base: [82, 40] },
  comedias: { an: 128, al: 104, base: [60, 36] },
  barraca: { an: 144, al: 88, base: [68, 34] },
  farol: { an: 16, al: 48, base: [2, 2] },
  tendal: { an: 48, al: 44, base: [20, 10] },
  fardos: { an: 40, al: 32, base: [17, 10] },
  mastil: { an: 40, al: 96, base: [3, 3] },
  barco: { an: 160, al: 144, base: null },
  bote: { an: 48, al: 28, base: null },
  // El alambrado: tramo de este a oeste, tramo de norte a sur, sus porteras y la obra a medio hacer.
  alambre: { an: 32, al: 32, base: [16, 8] },
  alambreV: { an: 16, al: 56, base: [3, 32] },
  portera: { an: 64, al: 36, base: [32, 8] },
  porteraV: { an: 16, al: 88, base: [3, 64] },
  alambreObra: { an: 32, al: 32, base: null },
  // Yuyos: se juntan y no frenan.
  marcela: { an: 16, al: 16, base: null },
  guaco: { an: 24, al: 24, base: null },
} as const;
export type Tipo = keyof typeof TIPOS;
/** id: el del pago es su índice en OBJETOS; el de afuera lo da su zona. fuera: ya no está, pero su índice se respeta. */
export type Objeto = { id: number; tipo: Tipo; x: number; y: number; variante: number; espejo: boolean; fuera?: true };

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
/** El rectángulo de los pies (10×5) contra una caja. */
export const pisaCaja = (c: Caja, x: number, y: number): boolean => x + 5 > c.x0 && x - 5 < c.x1 && y > c.y0 && y - 5 < c.y1;
