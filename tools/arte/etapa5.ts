/** Dibujos de la etapa 5: artículos, yuyos e íconos de los males. */
import { Lienzo } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import type { Articulo } from '../../src/sim/tipos.ts';
import type { Extra } from './extras.ts';
import { brizna, parte, tenir, volumen, type Pt } from './objetos.ts';

const COL: Record<string, number> = {
  W: P.hueso, w: P.calSombra, k: P.calHonda, c: P.cal, M: P.madera, m: P.maderaSombra, n: P.maderaHonda, l: P.maderaLuz,
  P: P.piedraLuz, p: P.piedra, q: P.piedraSombra, J: P.paja, j: P.pajaSombra, K: P.pajaLuz, h: P.pajaHonda,
  R: P.rojo, r: P.rojoSombra, s: P.rosado, T: P.tierra, t: P.tierraSombra, U: P.tierraLuz, u: P.tierraHonda,
  G: P.hoja, g: P.hojaSombra, H: P.hojaLuz, B: P.hojaHonda, Y: P.flor, y: P.fuegoBlanco, A: P.pastoLuz, a: P.pasto, O: P.linea,
};
/** Dibujo chico escrito fila por fila, con su contorno. Los patrones dejan 1 px libre alrededor. */
function patron(filas: string[], col: Record<string, number> = COL, linea: number = P.linea): () => Lienzo {
  return () => {
    const l = new Lienzo(filas[0]!.length, filas.length);
    filas.forEach((f, y) => {
      for (let x = 0; x < f.length; x++) if (f[x] !== '.') l.punto(x, y, col[f[x]!]!);
    });
    return l.contorno(linea);
  };
}

// ───────────────────────── Artículos ─────────────────────────

export const ITEMS5: Record<Extract<Articulo, 'charque' | 'pan' | 'leche' | 'queso' | 'lana' | 'marcela' | 'guaco'>, () => Lienzo> = {
  // Tres lonjas secas, retorcidas, colgadas de un tiento.
  charque: patron([
    '................',
    '.U............U.',
    '.TUUUUUUUUUUUUT.',
    '..rM..rM...rM...',
    '..rMr.rMM..rMm..',
    '.rMsr.rsM..rsm..',
    '.rMMr.rMMr.rMm..',
    '.rsMr..rMr.rMsm.',
    '..rMr..rsr..rMm.',
    '..rMsr.rMr..rsm.',
    '..rrMr.rMr.rMmm.',
    '...rMr.rsM.rMm..',
    '...rr..rMr.rm...',
    '.......rr.......',
    '................',
    '................',
  ]),
  // Hogaza de horno: bien abombada, con los tajos abiertos.
  pan: patron([
    '................',
    '................',
    '................',
    '.....UUUUTT.....',
    '...UUUUTTUTTT...',
    '..UUUTTUUtTUTt..',
    '..UTTUUtTTUUtt..',
    '.UTTUUtTTUUtTTt.',
    '.UTTTtTTUUtTTtt.',
    '.TTTTTTTTtTTttt.',
    '.MTTTTTTTTTtttm.',
    '.mMMMMMMMMMMMmm.',
    '..mmmmmmmmmmmm..',
    '................',
    '................',
    '................',
  ]),
  // Jarro de lata con asa, la leche a la vista.
  leche: patron([
    '................',
    '................',
    '................',
    '...PPPPPPPP.....',
    '..PWWWWWWWcp....',
    '..PcWWWWWccpqq..',
    '..qPPPPPPPpqP.q.',
    '..PPpppppppq..q.',
    '..PPpppppppq..q.',
    '..PPpppppppq.pq.',
    '..qqqqqqqqqqpq..',
    '..PPpppppppq....',
    '..PPpppppppq....',
    '...qqqqqqqq.....',
    '................',
    '................',
  ]),
  // Horma a la que le falta una cuña, y la cuña adelante.
  queso: patron([
    '................',
    '................',
    '....KKKKKK......',
    '..KKKKKKKKKK....',
    '.KKKKKKKKKKKK...',
    '.KKKKKKKjyyyy...',
    '.jKKKKKKjyyjy...',
    '.JjjjjjJjyyy....',
    '.JJJJJJJjyy.....',
    '.JJJJJJJjj......',
    '.jJJJJJj...KK...',
    '..jjjjj..KKyyK..',
    '.......KKyyjyy..',
    '.......jyjyyyy..',
    '.......jjjjjjj..',
    '................',
  ]),
  // Vellón atado: dos bultos de rulos, ceñidos al medio con un tiento.
  lana: () => {
    const l = new Lienzo(16, 16);
    parte(l, (t) => {
      copos(t, [[1, 4, 5], [3, 3, 5], [1, 8, 5], [3, 9, 4], [3, 6, 5], [10, 4, 5], [8, 3, 5], [10, 8, 5], [9, 9, 4], [8, 6, 5]], P.cal);
      t.rect(6, 6, 4, 4, P.cal);
      volumen(t, P.cal, P.hueso, P.calSombra, 2);
      for (const [x, y] of [[3, 6], [4, 10], [11, 6], [11, 10]] as Pt[]) { tenir(t, x, y, P.calHonda); tenir(t, x + 1, y, P.calHonda); tenir(t, x, y + 1, P.calSombra); tenir(t, x + 1, y - 1, P.hueso); }
    }, P.maderaHonda);
    parte(l, (t) => { t.rect(7, 5, 2, 7, P.tierra); t.rect(7, 5, 1, 6, P.tierraLuz); t.punto(8, 11, P.tierraSombra); }, P.maderaHonda);
    l.punto(9, 3, P.tierraSombra);
    l.punto(8, 4, P.tierra);
    l.punto(6, 3, P.tierra);
    l.punto(7, 4, P.tierraSombra);
    return l;
  },
  // Ramito de cabezuelas amarillo pálido, hojas cenicientas, atado.
  marcela: patron([
    '................',
    '......yy........',
    '..yy.yKKJ..yy...',
    '.yKKJ.JJ..yKKJ..',
    '.KKJj.yy.yyJJ...',
    '..Jjyy.yKKJjyy..',
    '...yKKJ.JJjyKKJ.',
    '....JJa.a.a.JJ..',
    '.....aAaAaAa....',
    '......aAaAa.....',
    '.......TTt......',
    '......aaAa......',
    '.....a.a.Aa.....',
    '....a..a..a.....',
    '................',
    '................',
  ]),
  // Dos hojas grandes acorazonadas en su rama.
  guaco: patron([
    '................',
    '........gg.gg...',
    '.......gHHgHGg..',
    '.......gHGmGGg..',
    '.......gGGmGGg..',
    '..gg.gg.gGmGg...',
    '.gHHgHGg.gmg....',
    '.gHGmGGg..m.....',
    '.gGGmGGg.m......',
    '..gGmGg.m.......',
    '...gmg.m........',
    '....g.mm........',
    '.....mm.........',
    '....mm..........',
    '................',
    '................',
  ]),
};

// ───────────────────────── Yuyos del campo ─────────────────────────

// Son tipos del mapa (se juntan): los dibuja objetos.ts, con las medidas de TIPOS.

/** Marcela, 16×16: mata baja y cenicienta con ramilletes apretados, amarillo pálido, en la punta. */
export function marcela(l: Lienzo, v: number): void {
  l.sombra(2, 11, 12, 4);
  const tallos: Pt[] = v ? [[4, 5], [9, 2], [12, 6]] : [[3, 4], [8, 2], [12, 3], [8, 7]];
  parte(l, (t) => {
    for (const [x, y] of tallos) t.linea(8, 13, x, y + 2, P.pasto);
    for (const [x, y] of [[2, 10], [13, 10], [4, 8], [12, 8]] as Pt[]) brizna(t, 8, 13, x, y, P.pasto, P.pastoLuz, 1);
    t.rect(6, 11, 4, 2, P.pasto);
    for (const [x, y] of [[6, 10], [9, 11]] as Pt[]) t.rect(x, y, 2, 1, P.pastoLuz);
  }, P.hojaHonda);
  // Cada ramillete son varios botoncitos, no una bola
  for (const [x, y] of tallos)
    parte(l, (t) => {
      for (const [dx, dy] of [[0, -1], [-1, 0]] as Pt[]) t.punto(x + dx, y + dy, P.fuegoBlanco);
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 1]] as Pt[]) t.punto(x + dx, y + dy, P.pajaLuz);
      t.punto(x, y, P.pajaLuz);
      t.punto(x + 1, y + 1, P.paja);
    }, P.pajaHonda);
}

/** Una hoja de corazón, con el escote arriba y la punta que se va para el lado de afuera. */
function corazon(l: Lienzo, x: number, y: number, lado: -1 | 1, clara: boolean): void {
  parte(l, (t) => {
    const filas = ['.XXX.XXX.', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'];
    filas.forEach((f, j) => {
      for (let i = 0; i < 9; i++)
        if (f[i] === 'X') t.punto(x + i + (j > 5 ? lado : 0), y + j, i < 4 && j < 4 ? (clara ? P.hojaLuz : P.hoja) : i > 5 || j > 4 ? (clara ? P.hoja : P.hojaSombra) : clara ? P.hojaLuz : P.hoja);
    });
    const nervio = clara ? P.pastoLuz : P.hojaLuz;
    t.linea(x + 4, y + 1, x + 4, y + 5, nervio);
    t.linea(x + 4, y + 4, x + 2, y + 2, nervio);
    t.linea(x + 4, y + 4, x + 6, y + 2, nervio);
  }, P.hojaHonda);
}

/** Guaco, 24×24: enredadera de tallo pardo con pocas hojas grandes. */
export function guaco(l: Lienzo, v: number): void {
  l.sombra(3, 17, 18, 6);
  parte(l, (t) => {
    t.linea(12, 21, v ? 11 : 13, 13, P.madera, 2);
    t.linea(v ? 11 : 13, 13, v ? 16 : 7, 7, P.madera);
    t.linea(12, 18, v ? 6 : 18, 15, P.madera);
  }, P.maderaHonda);
  if (v) {
    corazon(l, 12, 2, 1, true);
    corazon(l, 3, 4, -1, false);
    corazon(l, 2, 12, -1, true);
    corazon(l, 12, 12, 1, false);
  } else {
    corazon(l, 3, 2, -1, true);
    corazon(l, 12, 5, 1, false);
    corazon(l, 2, 11, -1, false);
    corazon(l, 11, 13, 1, true);
  }
}

// ───────────────────────── Lana ─────────────────────────

/** Copetes de lana: círculos que hacen el borde ondulado. */
function copos(t: Lienzo, donde: [number, number, number][], color: number): void {
  for (const [x, y, d] of donde) t.elipse(x, y, d, d, color);
}

// ───────────────────────── Íconos ─────────────────────────

const ICONOS: Record<string, string[]> = {
  // Tajo hinchado y colorado, con el borde que late.
  infeccion: ['.........', '...sss...', '..ssRRs..', '.ssRRys..', '.sRRyRs..', '.sRyRRs..', '..RRss...', '...ss....', '.........'],
  // Retortijón: un remolino verdoso en la panza.
  descompostura: ['.........', '..AAAAA..', '.A.....A.', '.A.AAA.A.', '.A.A.a.A.', '.A.A...a.', '.a.aaaaa.', '..a......', '.........'],
  // Los dos pulmones y la tráquea.
  pulmonia: ['.........', '....W....', '....W....', '..sWWWs..', '.ssR.Rss.', '.sRR.RRs.', '.sRR.RRR.', '.RR...RR.', '.........'],
  // La cara llena de granos.
  viruela: ['.........', '..UUUUU..', '.UURUUUU.', '.UOUURORU', '.URUUUUU.', '.UUUROURU', '.URUUURU.', '..UUUUU..', '.........'].map((f) => f.slice(0, 8) + '.'),
  // La coral, en ese, con sus anillos.
  coral: ['.........', '..RRWRRs.', '.RR......', '.WW......', '..RRWR...', '.....WW..', '......RR.', '.RRWRRR..', '.........'],
  almanaque: [
    '................', '....PP....PP....', '..RRPPRRRRPPRR..', '..RRRRRRRRRRRr..', '..rrrrrrrrrrrr..', '..WWWWWWWWWWWw..', '..WmmWmmWmmWWw..', '..WmmWmmWmmWWw..',
    '..WWWWWWWWWWWw..', '..WmmWRRWmmWWw..', '..WmmWRRWmmWWw..', '..WWWWWWWWWWWw..', '..WmmWmmWWWkkw..', '..wwwwwwwwwwww..', '................', '................',
  ],
  // Dos grandes y un gurí, juntos.
  familia: [
    '................', '...mm...........', '..mmmm....nnn...', '..mssm...nnnnn..', '..ssss...nsssn..', '...ss.....sss...', '..RRRR...GGGGG..', '.RRRRRRmGGGGGGG.',
    '.RRRRRmmmGGGGGG.', '.sRRRRsssGGGGGs.', '..RRRRsssGgGGg..', '..rrrrYYYggggg..', '..rrrr.YY.gg.g..', '..ss.s.ss.ss.s..', '................', '................',
  ],
};

// ───────────────────────── Lo que se suma al atlas ─────────────────────────

export const ETAPA5: Extra[] = Object.entries(ICONOS).map(([k, filas]): Extra => ({ nombre: `icono-${k}`, dibujar: patron(filas) }));
