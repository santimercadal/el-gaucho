/** Dibujos de la etapa 5: artículos, yuyos, animales y puestos de las faenas, íconos de los males. */
import { Lienzo, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import type { Articulo } from '../../src/sim/tipos.ts';
import type { Extra } from './extras.ts';
import { brizna, palo, parte, pol, tenir, volumen, type Pt } from './objetos.ts';

function hoja(nombre: string, an: number, al: number, fn: (l: Lienzo) => void): Extra {
  return { nombre, dibujar: () => { const l = new Lienzo(an, al); fn(l); return l; } };
}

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

// ───────────────────────── Víbora de coral ─────────────────────────

/** Anillos: rojo largo y tríada de negro, blanco, negro. */
const ANILLOS = [P.rojo, P.rojo, P.rojo, P.rojo, P.linea, P.hueso, P.hueso, P.linea];

/** Cuerpo fino a lo largo de un camino, de la cola a la nuca. */
function anillada(t: Lienzo, camino: Pt[]): void {
  let n = 0;
  for (let i = 1; i < camino.length; i++) {
    const [x0, y0] = camino[i - 1]!;
    const [x1, y1] = camino[i]!;
    const largo = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = i === 1 ? 0 : 1; k <= largo; k++, n++) {
      const x = Math.round(x0 + ((x1 - x0) * k) / largo);
      const y = Math.round(y0 + ((y1 - y0) * k) / largo);
      // La punta de la cola, de un píxel; el resto, de dos.
      if (n < 2) t.punto(x, y, ANILLOS[n % ANILLOS.length]!);
      else t.rect(x, y, 2, 2, ANILLOS[n % ANILLOS.length]!);
    }
  }
}
/** Cabeza chica y roma, apenas más que el cogote. (x, y) es la nuca. */
function cabecita(t: Lienzo, x: number, y: number, abierta = false): void {
  t.rect(x, y, 4, 2, P.linea);
  t.punto(x + 1, y, P.hueso);
  t.punto(x + 2, y, P.linea);
  if (abierta) {
    t.rect(x + 1, y + 2, 3, 1, P.rosado);
    t.rect(x + 1, y + 3, 3, 1, P.linea);
  }
}
const pieza = (l: Lienzo, fn: (t: Lienzo) => void): void => parte(l, fn, P.maderaHonda);
function coral(nombre: string, fn: (l: Lienzo) => void): Extra {
  return hoja(`coral-${nombre}`, 28, 16, (l) => { l.sombra(5, 11, 18, 4); fn(l); });
}
/** Vuelta floja: un círculo achatado y la punta hacia adelante. */
function rosquilla(l: Lienzo): void {
  pieza(l, (t) => anillada(t, [[3, 7], [4, 10], [7, 12], [15, 12], [19, 10], [19, 8], [16, 5], [11, 5], [8, 7], [8, 8], [10, 9], [13, 9]]));
}
/** Reptando: una ese angosta que cambia de fase. */
const andando = (fase: number) => (l: Lienzo): void =>
  pieza(l, (t) => {
    const c: Pt[] = [];
    for (let x = 3; x <= 20; x++) c.push([x, Math.round(9 + Math.sin(x / 2.4 + fase) * 2)]);
    c.push([21, 9]);
    anillada(t, c);
    cabecita(t, 22, 9);
  });

const CORALES: Extra[] = [
  coral('quieta', (l) => { rosquilla(l); pieza(l, (t) => cabecita(t, 15, 9)); }),
  coral('alerta', (l) => {
    rosquilla(l);
    pieza(l, (t) => { anillada(t, [[13, 9], [16, 9], [18, 7], [17, 5], [18, 4]]); cabecita(t, 19, 4); });
    l.punto(23, 5, P.rojo);
    l.punto(24, 4, P.rojo);
  }),
  coral('ataca', (l) => pieza(l, (t) => { anillada(t, [[2, 10], [5, 12], [8, 12], [11, 10], [13, 8], [16, 8], [18, 9], [21, 7]]); cabecita(t, 22, 6, true); })),
  coral('muerta', (l) => {
    pieza(l, (t) => anillada(t, [[3, 8], [5, 10], [8, 11], [11, 10], [14, 10], [16, 12], [19, 12], [21, 11]]));
    // Panza arriba, la cabeza dada vuelta
    pieza(l, (t) => { t.rect(22, 10, 4, 2, P.linea); t.rect(22, 12, 4, 1, P.calSombra); t.punto(23, 12, P.linea); });
  }),
  coral('anda-1', andando(0)),
  coral('anda-2', andando(Math.PI)),
];

// ───────────────────────── Ternero ─────────────────────────

/** Pata de dos tramos; (x, y) es donde pisa la pezuña. */
function pataTernero(l: Lienzo, cadera: number, rodilla: number, x: number, y: number, color: number, canilla: number): void {
  parte(l, (t) => {
    t.linea(cadera, 13, rodilla, 17, color, 2);
    t.linea(rodilla, 17, x, y - 1, canilla, 2);
    t.rect(x, y, 3, 2, P.maderaHonda);
  });
}
/** Cabeza del ternero: frente blanca, hocico rosado, oreja caída y dos botones de guampa. */
function caraTernero(l: Lienzo, x: number, y: number, abierto: boolean): void {
  parte(l, (t) => {
    pol(t, [[x, y + 1], [x + 3, y], [x + 7, y], [x + 8, y + 3], [x + 10, y + 6], [x + 10, y + 8], [x + 6, y + 9], [x + 4, y + 7], [x + 1, y + 6]], P.madera);
    volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 1);
    pol(t, [[x + 5, y], [x + 7, y], [x + 8, y + 3], [x + 9, y + 6], [x + 7, y + 6], [x + 6, y + 3]], P.hueso);
    pol(t, [[x + 6, y + 6], [x + 10, y + 6], [x + 10, y + 8], [x + 6, y + 9]], P.rosado);
    t.punto(x + 8, y + 7, P.linea);
    t.punto(x + 4, y - 1, P.hueso);
    t.punto(x + 7, y - 1, P.calSombra);
  });
  if (abierto) { l.rect(x + 4, y + 3, 2, 2, P.linea); l.punto(x + 4, y + 3, P.hueso); }
  else l.rect(x + 3, y + 3, 3, 1, P.linea);
  // Oreja grande, hacia atrás
  parte(l, (t) => { pol(t, [[x - 2, y], [x + 2, y + 1], [x + 3, y + 3], [x, y + 3]], P.madera); t.rect(x, y + 1, 2, 1, P.rosado); });
}

function ternero(l: Lienzo, paso: number): void {
  l.sombra(3, 18, 24, 6);
  const d = paso === 1 ? 2 : paso === 2 ? -2 : 0;
  const alza = (sube: boolean) => (sube ? 19 : 20);
  pataTernero(l, 9, 9 + d / 2, 9 + d, alza(d > 0), P.maderaSombra, P.maderaSombra);
  pataTernero(l, 18, 18 - d / 2, 18 - d, alza(d < 0), P.maderaSombra, P.maderaSombra);
  parte(l, (t) => { t.linea(5, 10, 3, 12, P.madera, 2); t.linea(3, 12, 3 - (paso ? 1 : 0), 15, P.maderaSombra); t.rect(2 - (paso ? 1 : 0), 15, 2, 3, P.maderaHonda); });
  parte(l, (t) => {
    pol(t, [[5, 10], [7, 9], [18, 9], [22, 11], [21, 14], [18, 16], [13, 15], [9, 16], [6, 15], [5, 13]], P.madera);
    volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 2);
    // Panza clara
    for (let x = 10; x < 18; x++) tenir(t, x, 14, P.calSombra);
  });
  pataTernero(l, 7, 5 - d / 2, 6 - d, alza(d < 0), P.madera, P.hueso);
  pataTernero(l, 17, 17 + d / 2, 16 + d, alza(d > 0), P.madera, P.hueso);
  // Cogote corto, sin línea contra la paleta
  parte(l, (t) => { pol(t, [[17, 10], [21, 6], [24, 9], [22, 14], [20, 13]], P.madera); volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 1); });
  caraTernero(l, 19, 4, true);
}

/** Una pata tendida: de la panza hasta la manea, con la canilla clara y la pezuña en la punta. */
function tendida(l: Lienzo, desde: Pt, hasta: Pt, color: number, canilla: number): void {
  parte(l, (t) => {
    const [mx, my] = [Math.round((desde[0] + hasta[0]) / 2), Math.round((desde[1] + hasta[1]) / 2)];
    t.linea(desde[0], desde[1], mx, my, color, 2);
    t.linea(mx, my, hasta[0], hasta[1], canilla, 2);
    t.rect(hasta[0], hasta[1], 2, 2, P.maderaHonda);
  }, P.linea);
}

/** Dos vueltas de tiento claro alrededor de las patas juntas, y el cabo en el pasto. */
function manea(l: Lienzo, x: number, y: number): void {
  for (const dx of [0, 3])
    parte(l, (t) => { t.rect(x + dx, y, 2, 4, P.tierraLuz); t.punto(x + dx + 1, y + 3, P.tierraSombra); }, P.maderaHonda);
}

/**
 * Echado de costado, como vaca-caida pero en chico y con su propio trazo: el lomo bajo y derecho,
 * la cabeza apoyada a la misma altura y las cuatro patas juntas abajo, maneadas.
 */
function terneroAtado(l: Lienzo): void {
  l.sombra(1, 12, 30, 11);
  parte(l, (t) => { t.linea(4, 10, 2, 13, P.madera, 2); t.linea(2, 13, 2, 16, P.maderaSombra); t.rect(1, 16, 3, 3, P.maderaHonda); });
  // El cuerpo tumbado
  parte(l, (t) => {
    pol(t, [[4, 10], [7, 8], [21, 8], [24, 10], [24, 14], [21, 16], [8, 16], [4, 14]], P.madera);
    volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 2);
    for (const x of [13, 16, 19]) t.linea(x, 10, x - 1, 12, P.maderaSombra);
    for (let x = 7; x < 21; x++) tenir(t, x, 14, P.calSombra);
  });
  // Las cuatro, hacia adelante y abajo, a juntarse bajo la panza; las de allá, en sombra
  tendida(l, [9, 14], [11, 20], P.maderaSombra, P.maderaSombra);
  tendida(l, [21, 14], [20, 20], P.maderaSombra, P.maderaSombra);
  tendida(l, [6, 13], [15, 20], P.maderaLuz, P.hueso);
  tendida(l, [21, 13], [17, 20], P.maderaLuz, P.hueso);
  manea(l, 14, 16);
  l.linea(13, 18, 9, 19, P.tierra);
  // La cabeza, con el hocico en el pasto
  parte(l, (t) => {
    pol(t, [[22, 11], [26, 12], [29, 14], [31, 17], [31, 21], [26, 21], [23, 18]], P.madera);
    volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 1);
    pol(t, [[25, 12], [27, 13], [30, 17], [28, 18], [26, 15]], P.hueso);
    pol(t, [[28, 18], [31, 18], [31, 21], [27, 21]], P.rosado);
    t.punto(29, 19, P.linea);
  });
  l.rect(24, 15, 2, 2, P.linea);
  l.punto(24, 15, P.hueso);
  // Oreja caída y los botones de las guampas
  parte(l, (t) => { pol(t, [[19, 11], [23, 12], [23, 14], [20, 14]], P.madera); t.rect(21, 12, 2, 1, P.rosado); });
  parte(l, (t) => { t.rect(24, 10, 1, 2, P.hueso); t.rect(27, 11, 1, 2, P.calSombra); }, P.maderaHonda);
}

// ───────────────────────── Oveja criolla ─────────────────────────

/** Pata fina y larga, oscura: rasgo de la criolla. */
function pataOveja(l: Lienzo, cadera: number, x: number, y: number, color: number): void {
  parte(l, (t) => {
    t.linea(cadera, 13, x, y, color);
    t.rect(x, y, 2, 1, P.maderaHonda);
  }, P.maderaHonda);
}
/** Cara parda, oreja al costado y guampa enroscada. */
function caraOveja(l: Lienzo, x: number, y: number): void {
  parte(l, (t) => {
    pol(t, [[x, y + 1], [x + 2, y], [x + 4, y], [x + 7, y + 4], [x + 7, y + 6], [x + 5, y + 7], [x + 2, y + 5], [x, y + 4]], P.maderaSombra);
    volumen(t, P.maderaSombra, P.madera, P.maderaHonda, 1);
    t.punto(x + 6, y + 5, P.rosado);
  }, P.linea);
  l.punto(x + 4, y + 2, P.hueso);
  l.punto(x + 4, y + 3, P.linea);
  parte(l, (t) => { pol(t, [[x - 2, y + 3], [x + 1, y + 2], [x + 2, y + 4], [x - 1, y + 5]], P.madera); }, P.maderaHonda);
  parte(l, (t) => {
    t.rect(x, y, 3, 1, P.hueso);
    t.rect(x - 1, y + 1, 1, 2, P.calSombra);
    t.punto(x, y + 2, P.calHonda);
    t.punto(x + 2, y + 1, P.calSombra);
  }, P.maderaHonda);
}
/** Copetes de lana: círculos que hacen el borde ondulado. */
function copos(t: Lienzo, donde: [number, number, number][], color: number): void {
  for (const [x, y, d] of donde) t.elipse(x, y, d, d, color);
}

function oveja(l: Lienzo, paso: number, pelada: boolean): void {
  l.sombra(3, 17, 19, 5);
  const d = paso === 1 ? 2 : paso === 2 ? -2 : 0;
  const alza = (sube: boolean) => (sube ? 18 : 19);
  pataOveja(l, 8, 8 + d, alza(d > 0), P.maderaHonda);
  pataOveja(l, 15, 15 - d, alza(d < 0), P.maderaHonda);
  // Cola corta
  parte(l, (t) => t.rect(pelada ? 4 : 3, 9, 2, 4, pelada ? P.calSombra : P.cal), P.maderaHonda);
  parte(l, (t) => {
    if (pelada) {
      // Sin lana queda flaca: lomo marcado, panza recogida y las pasadas de la tijera.
      pol(t, [[5, 9], [8, 8], [16, 8], [19, 10], [18, 13], [15, 15], [11, 14], [7, 14], [5, 12]], P.cal);
      volumen(t, P.cal, P.hueso, P.calSombra, 2);
      for (const x of [8, 11, 14]) t.linea(x, 9, x - 1, 13, P.calSombra);
      t.rect(9, 13, 6, 1, P.rosado);
    } else {
      pol(t, [[5, 9], [8, 7], [16, 7], [19, 10], [19, 13], [16, 15], [8, 15], [5, 13]], P.cal);
      copos(t, [[4, 8, 5], [7, 6, 5], [11, 6, 5], [15, 7, 5], [16, 10, 5], [4, 11, 4], [8, 12, 4], [12, 12, 5]], P.cal);
      volumen(t, P.cal, P.hueso, P.calSombra, 2);
      // Lana rala, en mechones que cuelgan
      for (const [x, y] of [[8, 9], [12, 8], [15, 11], [10, 12], [6, 12], [13, 13]] as Pt[]) { tenir(t, x, y, P.calSombra); tenir(t, x + 1, y + 1, P.calSombra); tenir(t, x, y - 1, P.hueso); }
      for (const x of [7, 11, 14]) t.punto(x, 16, P.calSombra);
    }
  }, P.maderaHonda);
  pataOveja(l, 6, 6 - d, alza(d < 0), P.maderaSombra);
  pataOveja(l, 16, 16 + d, alza(d > 0), P.maderaSombra);
  // Cogote y cabeza
  parte(l, (t) => { pol(t, [[15, 9], [18, 5], [21, 7], [19, 12], [17, 12]], pelada ? P.calSombra : P.cal); }, P.maderaHonda);
  caraOveja(l, 18, 3);
}

/** Echada de costado, la cara oscura apoyada a un lado y las patas juntas abajo, maneadas. */
function ovejaManeada(l: Lienzo): void {
  l.sombra(1, 11, 26, 10);
  parte(l, (t) => t.rect(2, 8, 3, 3, P.cal), P.maderaHonda);
  parte(l, (t) => {
    pol(t, [[5, 7], [8, 5], [17, 5], [20, 8], [20, 11], [17, 13], [8, 13], [5, 11]], P.cal);
    copos(t, [[3, 5, 5], [6, 4, 5], [10, 4, 5], [14, 4, 5], [16, 6, 5], [3, 8, 5], [6, 9, 5], [10, 9, 5], [14, 9, 5]], P.cal);
    volumen(t, P.cal, P.hueso, P.calSombra, 2);
    for (const [x, y] of [[7, 7], [11, 6], [15, 8], [9, 10]] as Pt[]) { tenir(t, x, y, P.calSombra); tenir(t, x + 1, y + 1, P.calSombra); }
  }, P.maderaHonda);
  const [alla, aca] = [P.maderaHonda, P.maderaSombra];
  tendida(l, [7, 12], [8, 19], alla, alla);
  tendida(l, [18, 12], [17, 19], alla, alla);
  tendida(l, [4, 11], [12, 19], aca, aca);
  tendida(l, [19, 11], [14, 19], aca, aca);
  manea(l, 11, 15);
  l.linea(10, 17, 7, 18, P.tierra);
  // La cabeza oscura, tendida de perfil
  parte(l, (t) => {
    pol(t, [[19, 11], [23, 11], [25, 13], [27, 16], [27, 19], [23, 19], [19, 16]], P.maderaSombra);
    volumen(t, P.maderaSombra, P.madera, P.maderaHonda, 1);
    t.rect(25, 17, 2, 1, P.rosado);
  }, P.linea);
  l.rect(22, 14, 2, 1, P.hueso);
  l.punto(23, 14, P.linea);
  parte(l, (t) => pol(t, [[16, 12], [20, 12], [21, 14], [17, 15]], P.madera), P.linea);
  parte(l, (t) => { t.rect(19, 9, 3, 1, P.hueso); t.rect(18, 10, 1, 2, P.calSombra); t.punto(21, 10, P.calSombra); }, P.maderaHonda);
}

// ───────────────────────── El trigo ─────────────────────────

/** Punto que da la vuelta en la baldosa: lo que sale por un borde entra por el otro. */
const vuelta = (l: Lienzo, x: number, y: number, color: number): void => l.punto(((x % l.an) + l.an) % l.an, ((y % l.al) + l.al) % l.al, color);

/**
 * Trigo en pie: cañas derechas y, por encima de la baldosa, las espigas.
 * Las 16 filas de abajo tapan el suelo; las 10 de arriba se recortan contra la hilera de atrás.
 */
function trigo(l: Lienzo): void {
  for (let x = 0; x < 16; x++) {
    // Una caña cada 4 columnas: luz, cuerpo, sombra y hueco. El pie termina desparejo.
    const pie = 21 + Math.floor(azar(x, 1, 511) * 4);
    for (let y = 10; y < 26; y++) l.punto(x, y, y > pie || x % 4 === 3 ? P.pajaHonda : x % 4 === 0 && y < pie - 3 ? P.paja : P.pajaSombra);
  }
  /** Una espiga de 2 de ancho con su barba y la caña debajo. */
  const espiga = (x: number, y: number, luz: number, medio: number): void => {
    vueltaX(l, x + 1, y - 1, medio);
    for (let i = 0; i < 5; i++) {
      vueltaX(l, x, y + i, i % 2 ? medio : luz);
      vueltaX(l, x + 1, y + i, i % 2 ? luz : medio);
      vueltaX(l, x + 2, y + i, P.pajaHonda);
    }
    for (let i = 5; i < 9; i++) vueltaX(l, x + 1, y + i, medio);
  };
  for (let i = 0; i < 4; i++) espiga(i * 4 + 2, 2 + Math.floor(azar(i, 2, 512) * 3), P.paja, P.pajaSombra);
  for (let i = 0; i < 4; i++) espiga(i * 4, 6 + Math.floor(azar(i, 3, 513) * 4), P.pajaLuz, P.paja);
}
/** Da la vuelta solo de costado: arriba y abajo no se repite. */
const vueltaX = (l: Lienzo, x: number, y: number, color: number): void => l.punto(((x % 16) + 16) % 16, y, color);

/** Segado: la tierra a la vista y los cañitos cortados en surcos. */
function rastrojo(l: Lienzo): void {
  l.rect(0, 0, 16, 16, P.tierra);
  for (let i = 0; i < 30; i++) vuelta(l, Math.floor(azar(i, 1, 521) * 16), Math.floor(azar(i, 2, 521) * 16), i % 3 ? P.tierraSombra : P.tierraLuz);
  for (let f = 0; f < 3; f++)
    for (let c = 0; c < 4; c++) {
      const x = c * 4 + (f % 2) * 2 + Math.floor(azar(c, f, 522) * 2);
      const y = Math.round((f * 16) / 3) + Math.floor(azar(c, f, 523) * 2) + 1;
      vuelta(l, x, y, P.pajaLuz);
      vuelta(l, x, y + 1, P.paja);
      vuelta(l, x + 1, y + 1, P.pajaLuz);
      vuelta(l, x, y + 2, P.pajaSombra);
      vuelta(l, x + 1, y + 2, P.paja);
      vuelta(l, x + 2, y + 2, P.tierraHonda);
      vuelta(l, x + 1, y + 3, P.tierraSombra);
    }
}

/** La era: redondel de tierra pisoteada, huellas en redondo y paja suelta. Va en el piso, sin contorno. */
function era(l: Lienzo): void {
  const cx = 48;
  const cy = 32;
  const radio = (x: number, y: number): number => Math.hypot((x + 0.5 - cx) / 46, (y + 0.5 - cy) / 30);
  for (let y = 1; y < 63; y++)
    for (let x = 1; x < 95; x++) {
      const r = radio(x, y) + (azar(x >> 2, y >> 1, 531) - 0.5) * 0.05;
      if (r > 1) continue;
      let q: number = r > 0.93 ? P.tierraSombra : P.tierra;
      if (r < 0.9) {
        const n = azar(x >> 1, y, 532);
        if (n < 0.06) q = P.tierraSombra;
        else if (n > 0.94) q = P.tierraLuz;
      }
      l.punto(x, y, q);
    }
  // Las huellas de las yeguas, en dos vueltas
  for (const [k, semilla] of [[0.78, 533], [0.55, 534]] as [number, number][])
    for (let i = 0; i < 46 * k; i++) {
      const a = (i / (46 * k)) * Math.PI * 2;
      const x = Math.round(cx + Math.cos(a) * 46 * k + (azar(i, 1, semilla) - 0.5) * 4);
      const y = Math.round(cy + Math.sin(a) * 30 * k + (azar(i, 2, semilla) - 0.5) * 3);
      l.rect(x - 1, y, 3, 1, P.tierraSombra);
      l.punto(x - 1, y - 1, P.tierraSombra);
      l.punto(x + 1, y - 1, P.tierraSombra);
      l.rect(x, y + 1, 2, 1, P.tierraLuz);
    }
  // La paja que se va trillando, más junta hacia el medio
  for (let i = 0; i < 210; i++) {
    const a = azar(i, 1, 535) * Math.PI * 2;
    const r = Math.sqrt(azar(i, 2, 535)) * (i % 3 ? 0.86 : 0.5);
    const x = Math.round(cx + Math.cos(a) * 44 * r);
    const y = Math.round(cy + Math.sin(a) * 28 * r);
    const sube = Math.floor(azar(i, 3, 535) * 3) - 1;
    const q = i % 5 === 0 ? P.pajaLuz : i % 5 < 3 ? P.paja : P.pajaSombra;
    l.linea(x, y, x + 2 + (i % 3), y + sube, q);
  }
}

/** Parva: la paja amontonada en cúpula, en capas, con el horcón asomando. */
function parva(l: Lienzo): void {
  l.sombra(1, 28, 46, 11);
  parte(l, (t) => palo(t, 23, 2, 3, 10));
  parte(l, (t) => {
    pol(t, [[22, 7], [27, 7], [33, 11], [38, 18], [42, 27], [45, 34], [40, 36], [31, 37], [17, 37], [8, 36], [3, 34], [6, 27], [10, 18], [15, 11]], P.paja);
    for (let y = 0; y < 40; y++)
      for (let x = 0; x < 48; x++) {
        if (t.leer(x, y) !== P.paja) continue;
        const lado = x - 24 + (y - 22) * 0.35;
        const [base, claro, oscuro] = lado < -7 ? [P.pajaLuz, P.pajaLuz, P.paja] : lado > 9 ? [P.pajaSombra, P.paja, P.pajaHonda] : [P.paja, P.pajaLuz, P.pajaSombra];
        // Mechones que caen hacia afuera
        const corre = Math.round(((x - 24) * (y - 6)) / 46);
        const tira = x - corre;
        const k = (y + Math.floor(azar(tira >> 1, 0, 541) * 7)) % 8;
        t.punto(x, y, k === 0 && tira % 2 === 0 ? oscuro : k === 1 ? oscuro : k === 3 && tira % 3 === 0 ? claro : y > 34 ? oscuro : base);
      }
  }, P.pajaHonda);
  // Pajas sueltas que se escapan
  for (const [x0, y0, x1, y1] of [[11, 17, 6, 19], [37, 17, 42, 18], [7, 29, 2, 31], [41, 28, 45, 30], [14, 36, 9, 38], [33, 36, 38, 38]] as [number, number, number, number][])
    l.linea(x0, y0, x1, y1, P.pajaSombra);
}

/** Gavilla: el manojo atado por el medio, las espigas abiertas arriba y las cañas abajo. */
function gavilla(l: Lienzo): void {
  const filas = [
    '................',
    '.......K........',
    '...K..KJK..K....',
    '..KJK.KJj.KJK...',
    '..KJj.KJj.KJj...',
    '.KKJJ.KJj..JJKK.',
    '.KJJjKKJjKKJjJj.',
    '..JjJKJJjJJjJj..',
    '...JJKJJjJJjj...',
    '....JJJJJJjj....',
    '.....uTTTTu.....',
    '.....uttttu.....',
    '.....JJjJjj.....',
    '....KJjJJjJj....',
    '...KJJjKJjJjj...',
    '...KJj.KJj.Jj...',
    '..KJj..KJ..Jjj..',
    '..Jj...Jj...Jj..',
    '................',
    '................',
  ];
  l.sombra(1, 15, 14, 5);
  l.pegar(patron(filas, COL, P.pajaHonda)(), 0, 0);
}

// ───────────────────────── La yerra ─────────────────────────

/** Fogón con los hierros de marcar metidos en las brasas y los mangos hacia afuera. */
function brasero(l: Lienzo): void {
  l.sombra(2, 18, 28, 9);
  l.elipse(7, 17, 18, 9, P.maderaHonda);
  const piedras = (donde: Pt[]) => {
    for (const [x, y] of donde) parte(l, (t) => { t.elipse(x, y, 6, 4, P.piedra); t.rect(x + 1, y, 3, 1, P.piedraLuz); t.rect(x + 2, y + 3, 3, 1, P.piedraSombra); });
  };
  piedras([[6, 17], [11, 15], [17, 15], [21, 17]]);
  parte(l, (t) => {
    pol(t, [[9, 22], [9, 18], [11, 19], [13, 11], [15, 16], [17, 8], [19, 15], [21, 13], [23, 18], [22, 22], [16, 24]], P.fuego);
    pol(t, [[11, 22], [12, 18], [14, 20], [16, 14], [18, 19], [20, 17], [21, 22], [16, 23]], P.fuegoLuz);
    t.elipse(13, 18, 6, 5, P.fuegoBlanco);
  }, P.brasa);
  // Los hierros: varilla oscura, al rojo donde toca el fuego, y la argolla para agarrarlos
  const hierro = (x0: number, y0: number, x1: number, y1: number) => {
    parte(l, (t) => {
      t.linea(x0, y0, x1, y1, P.piedraSombra, 2);
      t.linea(x0, y0, x1, y1, P.piedra);
      const [mx, my] = [Math.round(x1 + (x0 - x1) * 0.28), Math.round(y1 + (y0 - y1) * 0.28)];
      t.linea(mx, my, x1, y1, P.fuego, 2);
      t.punto(x1, y1, P.fuegoLuz);
    });
    parte(l, (t) => { t.rect(x0 - 1, y0 - 1, 4, 4, P.madera); t.rect(x0 - 1, y0 - 1, 4, 1, P.maderaLuz); t.rect(x0, y0, 2, 2, P.maderaHonda); });
  };
  hierro(3, 8, 13, 20);
  hierro(27, 7, 19, 20);
  hierro(27, 17, 17, 21);
  piedras([[7, 21], [13, 22], [19, 21]]);
}

// ───────────────────────── Cerco, vellón, balde y cuna ─────────────────────────

/** Ramas entretejidas en un horcón. Se repite cada 16 px: cada rama entra a la misma altura que sale. */
function cerco(l: Lienzo): void {
  l.sombra(-2, 17, 20, 5);
  const rama = (y: number, semilla: number, clara: boolean) => {
    for (let x = 0; x < 16; x++) {
      const yy = y + Math.round(Math.sin((x / 16) * Math.PI * 2 + semilla) * 1.2);
      vuelta(l, x, yy - 1, P.linea);
      vuelta(l, x, yy, clara ? P.maderaLuz : P.madera);
      vuelta(l, x, yy + 1, clara ? P.madera : P.maderaSombra);
      vuelta(l, x, yy + 2, P.linea);
    }
  };
  rama(15, 2, false);
  rama(11, 4.4, true);
  // Ramitas secas que quedaron sin podar
  for (const [x, y, dx, dy] of [[9, 10, 3, -4], [12, 14, -2, 4], [3, 14, 2, 3], [13, 9, 2, -3]] as [number, number, number, number][]) {
    for (let k = 1; k <= Math.abs(dy); k++) vuelta(l, x + Math.round((dx * k) / Math.abs(dy)), y + Math.sign(dy) * k, P.maderaSombra);
  }
  parte(l, (t) => { palo(t, 5, 4, 4, 15); t.rect(6, 6, 1, 4, P.maderaSombra); });
  rama(8, 0.6, true);
  // La atadura en el horcón
  l.rect(5, 7, 4, 3, P.tierraSombra);
  l.linea(5, 7, 8, 9, P.tierra);
}

/** El vellón recién sacado, amontonado: mechas de rulos una encima de otra, cada una con su sombra curva. */
function vellon(l: Lienzo): void {
  l.sombra(0, 7, 22, 7);
  const t = new Lienzo(l.an, l.al);
  // De atrás para adelante, sin orden parejo: un montón flojo, con dos lomos.
  const mechas: [number, number, number][] = [[9, 2, 5], [5, 4, 5], [12, 4, 5], [2, 7, 5], [15, 7, 5], [7, 5, 7], [11, 7, 6], [3, 9, 4], [16, 9, 3], [8, 8, 5], [13, 9, 4]];
  for (const [x, y, d] of mechas)
    parte(t, (m) => {
      m.elipse(x, y, d, d, P.cal);
      volumen(m, P.cal, P.hueso, P.calSombra, 1);
      // El rulo: una curva que se enrosca adentro de la mecha
      for (const [dx, dy] of [[1, 2], [2, 1], [3, 2], [3, 3], [2, 3]] as Pt[]) if (dx < d - 1 && dy < d - 1) tenir(m, x + dx, y + dy, dy > 2 ? P.calHonda : P.calSombra);
    }, P.calSombra);
  l.pegar(t.contorno(P.maderaHonda), 0, 0);
  // Hilachas que se escaparon del montón
  for (const [x, y] of [[2, 5], [15, 3], [19, 6]] as Pt[]) { l.punto(x, y, P.cal); l.punto(x + 1, y, P.cal); l.punto(x + 1, y - 1, P.calHonda); }
}

/** Balde de duelas con aros de hierro, asa de tiento y la leche adentro. */
function balde(l: Lienzo): void {
  l.sombra(0, 11, 14, 5);
  // El asa, parada detrás
  for (const [x0, y0, x1, y1] of [[2, 6, 4, 2], [4, 2, 9, 2], [9, 2, 11, 6]] as [number, number, number, number][]) l.linea(x0, y0, x1, y1, P.maderaHonda);
  parte(l, (t) => {
    pol(t, [[2, 6], [12, 6], [11, 14], [3, 14]], P.madera);
    t.rect(3, 6, 2, 8, P.maderaLuz);
    t.rect(9, 6, 3, 8, P.maderaSombra);
    for (const x of [6, 9]) t.rect(x, 7, 1, 7, P.maderaSombra);
    for (const y of [9, 12]) for (let x = 2; x < 12; x++) tenir(t, x, y, x < 5 ? P.piedraLuz : x > 8 ? P.piedraSombra : P.piedra);
  });
  parte(l, (t) => {
    t.elipse(2, 4, 10, 5, P.maderaLuz);
    t.elipse(3, 5, 8, 3, P.hueso);
    t.rect(8, 6, 2, 1, P.calSombra);
  });
}

/** Cuna de horquetas: cuero crudo tensado entre dos travesaños, sobre patines curvos. */
function cuna(l: Lienzo): void {
  l.sombra(1, 15, 28, 6);
  // Los dos patines
  for (const x of [5, 22]) parte(l, (t) => { t.linea(x - 3, 17, x, 19, P.maderaSombra, 3); t.linea(x, 19, x + 2, 19, P.madera, 2); t.linea(x + 2, 19, x + 4, 17, P.maderaSombra, 2); });
  // Cabecera y pie
  parte(l, (t) => { palo(t, 3, 4, 3, 15); t.rect(3, 2, 3, 2, P.maderaLuz); });
  parte(l, (t) => { palo(t, 24, 7, 3, 12); t.rect(24, 5, 3, 2, P.maderaLuz); });
  // La manta por dentro y la almohada
  parte(l, (t) => { pol(t, [[5, 8], [24, 9], [23, 12], [6, 12]], P.cal); volumen(t, P.cal, P.hueso, P.calSombra, 1); t.elipse(6, 6, 7, 5, P.hueso); t.rect(6, 9, 7, 1, P.calSombra); });
  // El cuero que hace de caja
  parte(l, (t) => {
    pol(t, [[5, 10], [10, 11], [16, 12], [25, 10], [23, 15], [19, 16], [10, 16], [6, 14]], P.madera);
    volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 2);
    for (let x = 8; x < 23; x += 3) tenir(t, x, 14, P.tierraLuz);
  });
  parte(l, (t) => { t.linea(5, 9, 10, 10, P.maderaLuz); t.linea(10, 10, 17, 11, P.maderaLuz); t.linea(17, 11, 25, 9, P.maderaLuz); });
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

export const ETAPA5: Extra[] = [
  ...CORALES,
  ...[0, 1, 2].flatMap((p) => [
    hoja(`ternero-${p}`, 32, 24, (l) => ternero(l, p)),
    hoja(`oveja-${p}`, 28, 22, (l) => oveja(l, p, false)),
    hoja(`oveja-esquilada-${p}`, 28, 22, (l) => oveja(l, p, true)),
  ]),
  hoja('ternero-atado', 32, 24, terneroAtado),
  hoja('oveja-maneada', 28, 22, ovejaManeada),
  hoja('trigal-0', 16, 26, trigo),
  hoja('trigal-1', 16, 16, rastrojo),
  hoja('era', 96, 64, era),
  hoja('parva', 48, 40, parva),
  hoja('gavilla', 16, 20, gavilla),
  hoja('brasero-yerra', 32, 28, brasero),
  hoja('cerco', 16, 22, cerco),
  hoja('vellon', 22, 15, vellon),
  hoja('balde', 14, 16, balde),
  hoja('cuna', 30, 22, cuna),
  ...Object.entries(ICONOS).map(([k, filas]): Extra => ({ nombre: `icono-${k}`, dibujar: patron(filas) })),
];
