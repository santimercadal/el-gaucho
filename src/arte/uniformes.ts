/** La ropa de tropa de línea: casaca, correaje, pantalón y gorro. Gastada y despareja, como en la época. */
import { Lienzo, azar } from './lienzo.ts';
import { P, TELAS, type Tono } from './paleta.ts';
import type { Vista } from './personaje.ts';
import type { Uniforme } from '../sim/tipos-campana.ts';

type Gorro = 'bicornio' | 'morrion' | 'barretina' | 'galera' | 'manga';
export type RopaUniforme = {
  casaca: Tono;
  /** Cuello y puños. */ vueltas: number;
  correaje: number;
  /** Dos bandoleras cruzadas o una sola. */ cruzado: boolean;
  pantalon: Tono;
  /** De la rodilla al tobillo. */ polaina: number;
  calzado: number | null;
  chiripa: boolean;
  gorro: Gorro;
  pluma: number; banda: number; chapa: number | null;
  /** El pecho de otro color. */ peto?: number;
};

const tono = (base: number, sombra: number, luz: number): Tono => ({ nombre: '', base, sombra, luz });
const BLANCA = tono(P.cal, P.calSombra, P.hueso);

const AZUL = TELAS[3]!;
const VERDE = TELAS[4]!;
const PARDA = TELAS[5]!;
const NEGRA = TELAS[6]!;
const GRIS = tono(P.piedraSombra, P.lineaSuave, P.piedra);

export const ROPA_UNIFORME: Record<Uniforme, RopaUniforme> = {
  realista: { casaca: BLANCA, vueltas: P.rojo, correaje: P.calHonda, cruzado: true, pantalon: BLANCA, polaina: NEGRA.base, calzado: NEGRA.sombra, chiripa: false, gorro: 'bicornio', pluma: P.rojo, banda: NEGRA.base, chapa: null },
  ingles: { casaca: tono(P.rojo, P.rojoSombra, P.rojoLuz), vueltas: P.azul, correaje: P.hueso, cruzado: true, pantalon: tono(P.piedra, P.piedraSombra, P.piedraLuz), polaina: P.piedraSombra, calzado: NEGRA.sombra, chiripa: false, gorro: 'morrion', pluma: P.hueso, banda: NEGRA.luz, chapa: P.flor },
  porteno: { casaca: AZUL, vueltas: P.rojo, correaje: P.hueso, cruzado: true, pantalon: BLANCA, polaina: P.calSombra, calzado: NEGRA.sombra, chiripa: false, gorro: 'morrion', pluma: P.aguaLuz, banda: P.aguaLuz, chapa: null },
  libertos: { casaca: GRIS, vueltas: P.rojo, correaje: P.tierraLuz, cruzado: false, pantalon: tono(P.calSombra, P.calHonda, P.cal), polaina: P.calSombra, calzado: null, chiripa: false, gorro: 'manga', pluma: P.rojo, banda: P.rojo, chapa: null },
  blandengue: { casaca: AZUL, vueltas: P.rojo, correaje: P.tierraLuz, cruzado: false, pantalon: PARDA, polaina: P.hueso, calzado: P.tierraSombra, chiripa: true, gorro: 'galera', pluma: P.rojo, banda: P.rojo, chapa: null, peto: P.rojo },
  portugues: { casaca: PARDA, vueltas: P.flor, correaje: NEGRA.base, cruzado: true, pantalon: tono(P.azul, AZUL.sombra, AZUL.luz), polaina: NEGRA.base, calzado: NEGRA.sombra, chiripa: false, gorro: 'barretina', pluma: P.hojaSombra, banda: P.flor, chapa: P.piedraLuz },
  imperio: { casaca: VERDE, vueltas: P.flor, correaje: P.hueso, cruzado: true, pantalon: BLANCA, polaina: P.calSombra, calzado: NEGRA.sombra, chiripa: false, gorro: 'morrion', pluma: P.flor, banda: P.flor, chapa: null },
};

/** Cuánto le falta a cada uno: sale de cómo es, así la misma persona se ve siempre igual. */
export const desgaste = (semilla: number, k: number): number => azar(semilla, k, 1807);

// ───────────────────────── Gorros ─────────────────────────
// Frente y espalda se escriben por la mitad y se espejan. K: fieltro, J: su luz, M: banda, F: chapa, P: pluma.

type Patron = { y: number; f: string[] };
const GORROS: Record<Exclude<Gorro, 'manga'>, Record<Vista, Patron>> = {
  bicornio: {
    frente: { y: 0, f: ['......OO', '....OOJK', '...OJJKK', '..OJKKKP', 'OOJKKKKK', 'OKKOOOOO', '.OO.....'] },
    espalda: { y: 0, f: ['......OO', '....OOJK', '...OJJKK', '..OJKKKK', 'OOJKKKKK', 'OKKOOOOO', '.OO.....'] },
    costado: { y: 0, f: ['......OOOO......', '....OOJJKKOO....', '...OJJKKKKKKO...', '..OJKKKKPPKKKO..', '..OKKKKKPMKKKO..', '.OKKKKKKKKKKKKO.', '..OOOOOOOOOOOO..'] },
  },
  morrion: {
    frente: { y: -1, f: ['......OP', '...OOOPP', '...OJKKK', '...OJKKK', '...OKKKF', '...OKKFF', '...OMMMM', '...OOOOO'] },
    espalda: { y: -1, f: ['......OP', '...OOOPP', '...OJKKK', '...OJKKK', '...OKKKK', '...OKKKK', '...OMMMM', '...OOOOO'] },
    costado: { y: -1, f: ['........OPPO....', '....OOOOOPPO....', '....OJJKKKKO....', '....OJKKKKKO....', '....OKKKKKFO....', '....OKKKKFFO....', '....OMMMMMMOO...', '.....OOOOOOKKO..'] },
  },
  barretina: {
    frente: { y: -1, f: ['......OF', '.....OFF', '..OOOFFF', '..OJKFFF', '...OKKFF', '...OKKKF', '...OMMMM', '...OOOOO'] },
    espalda: { y: -1, f: ['......OO', '.....OKK', '..OOOKKK', '..OJKKKK', '...OKKKK', '...OKKKK', '...OMMMM', '...OOOOO'] },
    costado: { y: -1, f: ['.....OPPO.......', '.....OPPOOOOO...', '....OOPJKKKFFO..', '....OJJKKKKFFO..', '....OKKKKKKFO...', '....OKKKKKKFO...', '....OMMMMMMOO...', '.....OOOOOOKKO..'] },
  },
  galera: {
    frente: { y: 0, f: ['....OOOO', '...OJJKK', '...OJKKK', '...OKKKK', '...OMMMM', '.OOKKKKK', 'OJJKKKKK', '.OOOOOOO'] },
    espalda: { y: 0, f: ['....OOOO', '...OJJKK', '...OJKKK', '...OKKKK', '...OMMMM', '.OOKKKKK', 'OJJKKKKK', '.OOOOOOO'] },
    costado: { y: 0, f: ['.....OOOOOO.....', '....OJJKKKKO....', '....OJKKKKKO....', '....OKKKKKKO....', '....OMMMMMMO....', '.OOOKKKKKKKKOOO.', 'OJJKKKKKKKKKKKKO', '.OOOOOOOOOOOOOO.'] },
  },
};

/** El gorro del uniforme, sobre la cabeza. arriba: fila 0 de la figura; dx: cuánto se inclina. */
export function ponerGorro(l: Lienzo, u: RopaUniforme, vista: Vista, arriba: number, dx: number, agua: (q: number) => number): void {
  if (u.gorro === 'manga') return; // ese es el gorro de manga de siempre
  const { y, f } = GORROS[u.gorro][vista];
  // A caballo y al paso no hay lugar arriba: el gorro alto baja una fila.
  const alto = Math.max(1, arriba + y);
  const col: Record<string, number> = { O: P.linea, K: agua(NEGRA.base), J: agua(NEGRA.luz), M: agua(u.banda), F: u.chapa ?? agua(NEGRA.base), P: agua(u.pluma) };
  f.forEach((fila, j) => {
    for (let i = 0; i < fila.length; i++) {
      const k = fila[i]!;
      if (k === '.') continue;
      l.punto(4 + i + dx, alto + j, col[k]!);
      if (vista !== 'costado') l.punto(19 - i + dx, alto + j, col[k]!);
    }
  });
  // La pluma de la galera va de un solo lado.
  if (u.gorro === 'galera') {
    const x = vista === 'frente' ? 7 : vista === 'espalda' ? 15 : 8 + dx;
    l.rect(x - 1, arriba, 4, 5, 0);
    l.rect(x - 1, arriba, 4, 5, P.linea);
    l.rect(x, arriba, 2, 4, agua(u.pluma));
    l.punto(x, arriba, agua(P.rojoLuz));
  }
}

// ───────────────────────── Correaje y remiendos ─────────────────────────

/**
 * Lo que va sobre la casaca: solo pinta donde hay casaca, así vale parado, agachado y montado.
 * desde: fila del cuello. tela: los tres tonos ya mojados.
 */
export function ponerCorreaje(l: Lienzo, u: RopaUniforme, vista: Vista, desde: number, tela: Tono, piel: number, semilla: number, agua: (q: number) => number): void {
  const casaca = new Set([tela.base, tela.sombra, tela.luz]);
  const pintar = (x: number, y: number, q: number): void => { if (casaca.has(l.leer(x, y))) l.punto(x, y, q); };
  const hasta = desde + 8;
  const correa = agua(u.correaje);
  // El pecho de otro color de los blandengues.
  if (u.peto !== undefined && vista === 'frente') for (let y = desde + 1; y < desde + 6; y++) for (let x = 10; x < 14; x++) pintar(x, y, agua(u.peto));
  const banda = (x0: number, paso: number): void => {
    for (let i = 0; i < 7; i++) pintar(x0 + paso * i, desde + 1 + i, correa);
  };
  if (vista === 'costado') {
    banda(9, 1);
    // La cartuchera, atrás en la cintura.
    for (let y = desde + 5; y < desde + 8; y++) for (let x = 7; x < 10; x++) pintar(x, y, P.linea);
  } else {
    banda(8, 1);
    // A más de uno le falta la segunda correa.
    if (u.cruzado && desgaste(semilla, 1) > 0.18) banda(15, -1);
    if (vista === 'espalda') for (let y = desde + 5; y < desde + 8; y++) for (let x = 13; x < 17; x++) pintar(x, y, y === desde + 5 ? NEGRA.luz : P.linea);
    else if (u.chapa !== null) pintar(12, desde + 4, u.chapa);
  }
  // Puños: la casaca que toca la mano.
  for (let y = desde + 3; y < hasta + 2; y++)
    for (let x = 0; x < l.an; x++)
      if (l.leer(x, y + 1) === piel || l.leer(x, y + 2) === piel && l.leer(x, y + 1) === P.linea) pintar(x, y, agua(u.vueltas));
  // Remiendo de otro paño.
  if (desgaste(semilla, 2) < 0.55) {
    const x = desgaste(semilla, 3) < 0.5 ? 7 : 14;
    const y = desde + 3 + Math.floor(desgaste(semilla, 4) * 3);
    const q = agua(u.casaca === PARDA ? P.tierraSombra : P.madera);
    pintar(x, y, q);
    pintar(x + 1, y, q);
    pintar(x + 1, y + 1, q);
  }
}
