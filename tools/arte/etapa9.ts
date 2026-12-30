/** Las campañas: armas, uniformes de lejos, carpas, cañones, carretas y banderas. */
import { Lienzo } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import type { Articulo } from '../../src/sim/tipos.ts';
import type { Extra } from './extras.ts';

function hoja(nombre: string, an: number, al: number, fn: (l: Lienzo) => void): Extra {
  return { nombre, dibujar: () => { const l = new Lienzo(an, al); fn(l); return l; } };
}
const COL: Record<string, number> = { M: P.madera, m: P.maderaSombra, L: P.maderaLuz, W: P.piedraLuz, w: P.piedra, q: P.piedraSombra, T: P.tierraSombra, t: P.maderaHonda };
const patron = (filas: string[]) => (): Lienzo => {
  const l = new Lienzo(filas[0]!.length, filas.length);
  filas.forEach((f, y) => { for (let x = 0; x < f.length; x++) if (f[x] !== '.') l.punto(x, y, COL[f[x]!]!); });
  return l.contorno(P.linea);
};

export const ITEMS9: Record<Extract<Articulo, 'lanza' | 'boleadoras'>, () => Lienzo> = {
  // Media tijera de esquilar atada con tiento a una tacuara.
  lanza: patron([
    '................',
    '............WW..',
    '...........WWw..',
    '..........WWw...',
    '..........wwq...',
    '.........TT.....',
    '........LTt.....',
    '.......LMt......',
    '......LM........',
    '.....Lm.........',
    '....LM..........',
    '...LM...........',
    '..Lm............',
    '.LM.............',
    '.M..............',
    '................',
  ]),
  // Tres piedras retobadas en cuero, unidas por sus ramales.
  boleadoras: patron([
    '................',
    '..TTT......TTT..',
    '.TLTTt....TLTTt.',
    '.TTTTt....TTTTt.',
    '.TTTt......TTt..',
    '...tm.....mt....',
    '.....m...m......',
    '......m.m.......',
    '.......mm.......',
    '.......m........',
    '......m.........',
    '.....mTT........',
    '.....TLTTt......',
    '.....TTTTt......',
    '......TTt.......',
    '................',
  ]),
};
export const ETAPA9: Extra[] = [];
void hoja;
