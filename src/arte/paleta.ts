import { c } from './lienzo.ts';
/** Paleta única del juego. Todo dibujo sale de acá. */
export const P = {
  linea: c(0x2b2130), lineaSuave: c(0x4a3a3c),
  pasto: c(0x86a04f), pastoLuz: c(0x9bb35b), pastoSombra: c(0x6d8a47), pastoHondo: c(0x4c6b3c),
  seco: c(0xb0aa5e), secoLuz: c(0xcbbf74), secoSombra: c(0x8d8647),
  tierra: c(0xc79f69), tierraLuz: c(0xd9b780), tierraSombra: c(0xa37c4e), tierraHonda: c(0x755638),
  agua: c(0x4d8ea6), aguaLuz: c(0x7db9c2), aguaHonda: c(0x3a718f), espuma: c(0xc4e0d8),
  hojaLuz: c(0x8fae4e), hoja: c(0x5f8a43), hojaSombra: c(0x3f6a3b), hojaHonda: c(0x2b4a35),
  madera: c(0x8c6240), maderaLuz: c(0xb0835a), maderaSombra: c(0x644430), maderaHonda: c(0x432e28),
  paja: c(0xc9a559), pajaLuz: c(0xe2c677), pajaSombra: c(0xa07f44), pajaHonda: c(0x735a37),
  cal: c(0xece0c8), calSombra: c(0xcbb99c), calHonda: c(0xa08c76),
  hueso: c(0xf4ecd8), piedra: c(0x9a9490), piedraLuz: c(0xbdb7ad), piedraSombra: c(0x6e6a70),
  fuego: c(0xe8682c), fuegoLuz: c(0xf9b43c), fuegoBlanco: c(0xfdeb9c), brasa: c(0xa8322a),
  rojo: c(0xb03a35), rojoSombra: c(0x7e2934), azul: c(0x3f5c8c), rosado: c(0xd99a8c), flor: c(0xf1d14e), florVioleta: c(0x9a6fb0),
  // El país: arena de la costa, mar abierto y la flor del ceibo.
  arena: c(0xe0cb94), arenaLuz: c(0xeeddab), arenaSombra: c(0xc4a975), marHondo: c(0x32617f), rojoLuz: c(0xd4533f),
  // Tejas de las capillas e iglesias.
  teja: c(0xb4603f), tejaLuz: c(0xd28358), tejaSombra: c(0x87432f),
  // El mapa de papel: papel viejo, tinta sepia y la azul de los ríos.
  papel: c(0xe3d2a8), papelLuz: c(0xecdfbb), papelSombra: c(0xcfb888), papelHondo: c(0xab925f),
  papelMar: c(0xd3d0ad),
  tinta: c(0x4b3424), tintaSuave: c(0x84663f), tintaAzul: c(0x4a6b7a), tintaAzulSuave: c(0x8fa49c),
  // El monte: verde azulado del butiá y verde oliva del espinillo y el tala.
  glauco: c(0x7f9c80), glaucoLuz: c(0xa3b99a), glaucoSombra: c(0x587560),
  olivo: c(0x808c40), olivoLuz: c(0xa3a94e), olivoSombra: c(0x5d6c37),
  // Grises neutros: la ropa colgada se dibuja así y la escena la tiñe.
  gris: c(0xd6d6d6), grisLuz: c(0xf2f2f2), grisSombra: c(0xaaaaaa),
} as const;

/**
 * El campo según la estación (0 verano, 1 otoño, 2 invierno, 3 primavera): solo cambian los verdes y los secos del suelo.
 * Primavera y comienzo del otoño, verdes y luminosos; el verano tira a pajizo; el invierno, más frío. En todas, la mancha
 * al sol y la de sombra se separan bien: si no, el campo se ve de un solo tono.
 */
const DE_ESTACION: readonly (readonly [number, number, number, number, number, number, number])[] = [
  // pasto, pastoLuz, pastoSombra, pastoHondo, seco, secoLuz, secoSombra
  [0x93a847, 0xc0bc5c, 0x668b40, 0x47683a, 0xcbb45a, 0xe6ce78, 0xa38c44],
  [0x80a944, 0xa6c650, 0x56883f, 0x376437, 0xb6b253, 0xd8ca6e, 0x918a41],
  [0x6f9263, 0x8fac72, 0x4f7458, 0x345346, 0x9fa276, 0xbdbd8e, 0x7b7f5e],
  [0x74b043, 0x9fd04f, 0x4a8c3e, 0x2f6536, 0xa9b854, 0xcfd66e, 0x83923f],
];
export const CAMPO_DE: readonly ReadonlyMap<number, number>[] = DE_ESTACION.map((fila) => {
  const base = [P.pasto, P.pastoLuz, P.pastoSombra, P.pastoHondo, P.seco, P.secoLuz, P.secoSombra];
  return new Map<number, number>(base.map((q, i) => [q, c(fila[i]!)]));
});

export type Tono = { nombre: string; base: number; sombra: number; luz: number };
const t = (nombre: string, base: number, sombra: number, luz: number): Tono => ({ nombre, base: c(base), sombra: c(sombra), luz: c(luz) });

export const PIELES: Tono[] = [
  t('Clara', 0xedbf98, 0xc98f6e, 0xf8d6b4), t('Trigueña', 0xd9a072, 0xb1764f, 0xe8b88c),
  t('Tostada', 0xb97c50, 0x8f5a3b, 0xcf9466), t('Cobriza', 0x9c5f41, 0x744332, 0xb47654), t('Oscura', 0x6f4534, 0x4f2f2a, 0x875844),
];
export const PELOS: Tono[] = [
  t('Negro', 0x3a2f3a, 0x2b2130, 0x54465a), t('Castaño', 0x6b4630, 0x4b3029, 0x8a6040),
  t('Rubio', 0xc2934c, 0x936a39, 0xdeb468), t('Colorado', 0xa3522f, 0x743629, 0xc26f42), t('Canoso', 0xaaa4a2, 0x7b757c, 0xcbc5bd),
];
export const TELAS: Tono[] = [
  t('Blanco', 0xe9dfc9, 0xbfae98, 0xfaf4e4), t('Rojo', 0xb03a35, 0x7e2934, 0xcf5a48), t('Amarillo', 0xdda83c, 0xab7832, 0xf0c863),
  t('Azul', 0x3f5c8c, 0x2d3f68, 0x5c7eac), t('Verde', 0x55794a, 0x3a563f, 0x74985c), t('Pardo', 0x8c6240, 0x644430, 0xb0835a), t('Negro', 0x4a4250, 0x332b3a, 0x655c6c),
];

/** Lo que puede tener puesto alguien: solo esto se oscurece al mojarse. */
const ROPA = [...TELAS.flatMap((q) => [q.base, q.sombra, q.luz]), P.hueso, P.calSombra, P.madera, P.maderaSombra, P.flor];
/** La tela mojada se apaga, y un poco menos en el azul. */
const mojar = (q: number, f: number): number =>
  c((Math.round(((q >>> 16) & 255) * f) << 16) | (Math.round(((q >>> 8) & 255) * (f + 0.02)) << 8) | Math.round((q & 255) * (f + 0.07)));
/** MOJADO[0]: húmedo. MOJADO[1]: empapado. Cada uno lleva el color seco al mojado. */
export const MOJADO: ReadonlyMap<number, number>[] = [0.82, 0.66].map((f) => new Map(ROPA.map((q) => [q, mojar(q, f)])));
