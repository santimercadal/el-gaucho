/** Cuadros del atlas que no son objetos del mapa: animales caídos, ropa colgada, íconos y efectos. */
import { Lienzo, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { ARTICULOS, type Articulo } from '../../src/sim/tipos.ts';
import { CASAS_Y_OBRAS } from './casas.ts';
import { COSAS } from './cosas.ts';
import { DEL_PAIS } from './pais.ts';
import { ETAPA5, ITEMS5 } from './etapa5.ts';
import { ITEMS9 } from './etapa9.ts';
import { itemTenaza } from './etapa10-alambre.ts';
import { PELAJES, palo, parte, pol, tenir, volumen, type Pt } from './objetos.ts';

export type Extra = { nombre: string; dibujar: () => Lienzo };

function lienzo(an: number, al: number, fn: (l: Lienzo) => void): () => Lienzo {
  return () => {
    const l = new Lienzo(an, al);
    fn(l);
    return l;
  };
}

/** Dibujo chico escrito fila por fila, con su contorno. Los patrones dejan 1 px libre alrededor. */
function patron(filas: string[], col: Record<string, number>, linea: number | null = P.linea): () => Lienzo {
  return lienzo(filas[0]!.length, filas.length, (l) => {
    filas.forEach((f, y) => {
      for (let x = 0; x < f.length; x++) {
        const k = f[x]!;
        if (k === '.') continue;
        const q = col[k];
        if (q === undefined) throw new Error(`Letra sin color: ${k}`);
        l.punto(x, y, q);
      }
    });
    if (linea !== null) l.contorno(linea);
  });
}

// ───────────────────────── Yarará ─────────────────────────

/** Cuerpo grueso: discos a lo largo de un camino. Cada punto es [x, y, grosor]. */
function lomo(t: Lienzo, camino: [number, number, number][], color: number): void {
  for (let i = 1; i < camino.length; i++) {
    const [x0, y0, g0] = camino[i - 1]!;
    const [x1, y1, g1] = camino[i]!;
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= n; k++) {
      const g = Math.round(g0 + ((g1 - g0) * k) / n);
      t.elipse(Math.round(x0 + ((x1 - x0) * k) / n - g / 2), Math.round(y0 + ((y1 - y0) * k) / n - g / 2), g, g, color);
    }
  }
}
/** Manchas en trapecio: anchas en el costado y angostas en el lomo, cada una con su borde claro. */
function manchas(t: Lienzo, donde: Pt[]): void {
  for (const [x, y] of donde) {
    tenir(t, x, y - 1, P.maderaHonda);
    tenir(t, x + 1, y - 1, P.maderaHonda);
    for (let i = -1; i <= 2; i++) tenir(t, x + i, y, P.maderaHonda);
    tenir(t, x - 1, y - 1, P.tierraLuz);
    tenir(t, x + 2, y - 1, P.tierraLuz);
  }
}
/** Cabeza de lanza, bien más ancha que el cogote. (x, y) es la nuca; mira a la derecha. */
function cabeza(t: Lienzo, x: number, y: number, abierta: boolean): void {
  if (abierta) {
    pol(t, [[x, y - 2], [x + 3, y - 3], [x + 7, y - 3], [x + 3, y], [x, y]], P.tierraSombra);
    pol(t, [[x, y], [x + 3, y], [x + 6, y + 3], [x + 2, y + 3]], P.tierraSombra);
    t.punto(x + 3, y, P.rosado);
    t.punto(x + 3, y + 1, P.rosado);
    t.punto(x + 5, y - 2, P.hueso); // colmillo
  } else {
    pol(t, [[x, y - 1], [x + 2, y - 3], [x + 4, y - 2], [x + 7, y], [x + 7, y + 1], [x + 3, y + 2], [x, y + 1]], P.tierraSombra);
    t.rect(x + 2, y + 1, 4, 1, P.tierraLuz);
  }
  t.rect(x + 1, y - 1, 3, 1, P.maderaHonda); // la banda oscura detrás del ojo
  t.punto(x + 4, y - 1, P.fuegoLuz);
}
const lengua = (l: Lienzo, x: number, y: number): void => {
  l.punto(x, y, P.rojo);
  l.punto(x + 1, y - 1, P.rojo);
  l.punto(x + 1, y + 1, P.rojo);
};
/** Cada pieza con su línea, así se ven las vueltas. Contorno pardo, no negro: en el pasto hay que mirar. */
const pieza = (l: Lienzo, fn: (t: Lienzo) => void): void => parte(l, fn, P.maderaHonda);
function vibora(fn: (l: Lienzo) => void): () => Lienzo {
  return lienzo(28, 16, (l) => {
    l.sombra(3, 10, 22, 6);
    fn(l);
  });
}
/** Enroscada: la vuelta de afuera en el suelo y la de adentro encima. */
function rosca(l: Lienzo): void {
  pieza(l, (t) => {
    lomo(t, [[4, 9, 1], [5, 11, 2], [8, 13, 3], [13, 13, 4], [18, 12, 4], [20, 9, 4], [17, 7, 3], [12, 6, 3], [8, 7, 3], [7, 9, 3]], P.tierraSombra);
    manchas(t, [[10, 13], [15, 13], [19, 9], [11, 6]]);
  });
  pieza(l, (t) => {
    lomo(t, [[7, 9, 3], [10, 10, 4], [14, 10, 4]], P.tierraSombra);
    manchas(t, [[11, 10]]);
  });
}
/** Reptando: una ese que cambia de fase entre los dos cuadros. */
const andando = (fase: number) =>
  vibora((l) => {
    pieza(l, (t) => {
      const onda = (x: number) => Math.round(9.5 + Math.sin(x / 2.7 + fase) * 2.6);
      const c: [number, number, number][] = [];
      for (let x = 2; x <= 19; x++) c.push([x, onda(x), x < 4 ? 1 : x < 6 ? 2 : x < 8 ? 3 : 4]);
      c.push([21, 9, 3]);
      lomo(t, c, P.tierraSombra);
      for (const x of [6, 11, 16]) manchas(t, [[x, onda(x)]]);
      cabeza(t, 20, 9, false);
    });
  });

const VIBORAS: Extra[] = [
  {
    nombre: 'vibora-quieta',
    dibujar: vibora((l) => {
      rosca(l);
      pieza(l, (t) => { lomo(t, [[13, 10, 3], [15, 10, 3]], P.tierraSombra); cabeza(t, 15, 10, false); });
    }),
  },
  {
    nombre: 'vibora-alerta',
    dibujar: vibora((l) => {
      rosca(l);
      pieza(l, (t) => { lomo(t, [[13, 10, 3], [17, 9, 3], [16, 6, 3], [17, 4, 3]], P.tierraSombra); cabeza(t, 17, 4, false); });
      lengua(l, 25, 4);
    }),
  },
  {
    nombre: 'vibora-ataca',
    dibujar: vibora((l) => {
      pieza(l, (t) => {
        lomo(t, [[2, 9, 1], [3, 12, 2], [6, 13, 4], [10, 12, 4], [10, 9, 4], [13, 8, 4], [17, 9, 3], [20, 7, 3]], P.tierraSombra);
        manchas(t, [[6, 13], [10, 10], [15, 9]]);
        cabeza(t, 19, 7, true);
      });
    }),
  },
  {
    nombre: 'vibora-muerta',
    dibujar: vibora((l) => {
      pieza(l, (t) => {
        lomo(t, [[2, 9, 1], [4, 11, 2], [8, 13, 4], [13, 12, 4], [16, 10, 4], [19, 11, 3], [22, 12, 3]], P.tierraSombra);
        manchas(t, [[5, 11], [16, 10]]);
        // Panza arriba en el medio
        for (const [x, y] of [[8, 12], [9, 12], [10, 12], [11, 12], [12, 11], [19, 11], [20, 11]] as Pt[]) tenir(t, x, y, P.cal);
        pol(t, [[20, 12], [23, 10], [27, 12], [27, 13], [23, 15], [20, 13]], P.tierraSombra);
        t.rect(22, 13, 4, 1, P.tierraLuz);
        t.punto(23, 11, P.linea);
        t.punto(25, 11, P.linea);
        t.punto(24, 12, P.linea);
      });
    }),
  },
  { nombre: 'vibora-anda-1', dibujar: andando(0) },
  { nombre: 'vibora-anda-2', dibujar: andando(Math.PI) },
];

// ───────────────────────── Restos y vaca volteada ─────────────────────────

/** Hueso: trazo claro con la cara de abajo en sombra. */
function hueso(t: Lienzo, x0: number, y0: number, x1: number, y1: number, grosor = 2): void {
  t.linea(x0, y0 + 1, x1, y1 + 1, P.calSombra, grosor);
  t.linea(x0, y0, x1, y1, P.hueso, grosor);
}

export function osamenta(v: number, cuernos = true): () => Lienzo {
  return lienzo(40, 24, (l) => {
    l.sombra(2, 13, 36, 10);
    // Pasto pisado y manchado
    for (let i = 0; i < 40; i++) l.punto(5 + Math.floor(azar(i, 1, v) * 28), 17 + Math.floor(azar(i, 2, v) * 5), i % 3 ? P.tierraSombra : P.secoSombra);
    if (v === 0) {
      // Costillar en pie
      for (let i = 0; i < 4; i++)
        parte(l, (t) => {
          const x = 10 + i * 4;
          hueso(t, x + 2, 7 + (i === 3 ? 1 : 0), x, 10, 1);
          hueso(t, x, 10, x - 1, 15, 1);
          hueso(t, x - 1, 15, x + 1, 19 - (i & 1), 1);
        }, P.maderaHonda);
      parte(l, (t) => { hueso(t, 7, 9, 25, 7); for (let x = 9; x < 25; x += 3) t.punto(x, 6, P.hueso); }, P.maderaHonda);
      parte(l, (t) => { hueso(t, 8, 10, 4, 16); hueso(t, 4, 16, 8, 20, 1); }, P.maderaHonda);
      parte(l, (t) => { hueso(t, 23, 20, 29, 21); t.rect(22, 19, 2, 3, P.hueso); }, P.maderaHonda);
    } else {
      // Desparramada, con un resto de cuero
      parte(l, (t) => { pol(t, [[6, 14], [12, 10], [20, 12], [23, 17], [17, 20], [9, 19]], P.madera); volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 2); }, P.maderaHonda);
      for (const [a, b, c, d] of [[13, 9, 12, 14], [17, 8, 17, 15], [21, 9, 22, 14]] as number[][]) parte(l, (t) => hueso(t, a!, b!, c!, d!, 1), P.maderaHonda);
      parte(l, (t) => hueso(t, 9, 9, 25, 7), P.maderaHonda);
      parte(l, (t) => { hueso(t, 3, 17, 8, 21); t.rect(2, 16, 2, 3, P.hueso); }, P.maderaHonda);
      parte(l, (t) => hueso(t, 24, 20, 31, 18, 1), P.maderaHonda);
      parte(l, (t) => hueso(t, 3, 9, 7, 7, 1), P.maderaHonda);
    }
    // Calavera con los dos cuernos, como la vaca en pie
    parte(l, (t) => {
      const dy = v ? 2 : 0;
      if (cuernos) {
      t.linea(28, 8 + dy, 26, 6 + dy, P.calSombra, 2);
      t.linea(26, 5 + dy, 26, 3 + dy, P.calSombra);
      t.punto(27, 2 + dy, P.tierraSombra);
      t.linea(33, 8 + dy, 35, 6 + dy, P.hueso, 2);
      t.linea(36, 5 + dy, 36, 3 + dy, P.hueso);
      t.punto(35, 2 + dy, P.tierraSombra);
      }
      pol(t, [[27, 8 + dy], [35, 8 + dy], [35, 11 + dy], [33, 13 + dy], [33, 18 + dy], [30, 18 + dy], [29, 13 + dy], [27, 11 + dy]], P.hueso);
      t.rect(33, 12 + dy, 1, 6, P.calSombra);
      t.rect(28, 10 + dy, 2, 2, P.maderaHonda);
      t.rect(33, 10 + dy, 2, 2, P.maderaHonda);
      t.punto(30, 16 + dy, P.calHonda);
      t.punto(32, 16 + dy, P.calHonda);
      t.rect(31, 11 + dy, 1, 3, P.calSombra);
    }, P.maderaHonda);
  });
}

/**
 * La misma vaca, echada de costado: el lomo recto arriba, las cuatro patas estiradas hacia quien mira,
 * parejas, y la cabeza apoyada en el suelo con el ojo cerrado. Las de abajo van en sombra.
 */
export function caida(v: number, cuernos = true): () => Lienzo {
  return lienzo(40, 32, (l) => {
    l.sombra(1, 19, 38, 12);
    const pelo = PELAJES[v]!;
    const mancha = P.lineaSuave;
    const lejos = v === 0 ? P.calHonda : pelo.sombra;
    const clara = v === 0 ? P.hueso : pelo.base;
    // Patas tiesas y parejas, en diagonal hacia quien mira.
    const pataEchada = (cadera: Pt, vaso: Pt, color: number) =>
      parte(l, (t) => {
        t.linea(cadera[0], cadera[1], vaso[0], vaso[1], color, 3);
        t.rect(vaso[0] + 1, vaso[1] - 1, 3, 3, P.maderaHonda);
        t.punto(vaso[0] + 3, vaso[1] - 1, P.lineaSuave);
      });
    // Cola tendida en el suelo
    parte(l, (t) => { t.linea(5, 16, 3, 20, pelo.base, 2); t.linea(3, 20, 2, 24, pelo.sombra); t.rect(1, 25, 3, 4, v === 0 ? mancha : P.maderaHonda); });
    // Las patas de abajo, tendidas en el suelo: casi acostadas no sostienen nada
    pataEchada([10, 21], [20, 24], lejos);
    pataEchada([21, 21], [31, 24], lejos);
    // Cuerpo: el mismo lomo y el mismo ijar, acostados
    parte(l, (t) => {
      pol(t, [[4, 14], [7, 12], [26, 12], [30, 15], [30, 22], [26, 25], [19, 25], [14, 23], [10, 25], [6, 24], [4, 20]], pelo.base);
      volumen(t, pelo.base, pelo.luz, pelo.sombra, 2);
      if (v === 0)
        for (const [cx, cy, rx, ry] of [[8, 17, 4, 4], [20, 20, 5, 4], [26, 12, 3, 3]] as number[][])
          for (let y = cy! - ry!; y <= cy! + ry!; y++)
            for (let x = cx! - rx!; x <= cx! + rx!; x++) if (((x - cx!) / rx!) ** 2 + ((y - cy!) / ry!) ** 2 <= 0.85 + azar(x >> 1, y >> 1, 3) * 0.35) tenir(t, x, y, mancha);
      const c = v === 0 ? P.calHonda : pelo.sombra;
      t.linea(9, 15, 11, 17, c);
      for (const x of [16, 19, 22]) t.linea(x, 16, x - 1, 20, c);
    });
    parte(l, (t) => t.elipse(11, 21, 4, 3, P.rosado));
    // Las de arriba, tiesas y paralelas, delante de la panza
    pataEchada([6, 22], [15, 28], clara);
    pataEchada([18, 22], [27, 28], clara);
    // Cabeza en el suelo, con los dos cuernos
    parte(l, (t) => {
      if (cuernos) {
      t.linea(30, 17, 28, 15, P.calSombra, 2);
      t.linea(28, 14, 28, 11, P.calSombra);
      t.punto(29, 10, P.tierraSombra);
      t.linea(33, 17, 35, 15, P.hueso, 2);
      t.linea(36, 14, 37, 12, P.hueso);
      t.linea(37, 11, 36, 9, P.hueso);
      t.punto(36, 9, P.tierraSombra);
      }
      pol(t, [[25, 16], [31, 17], [35, 19], [37, 22], [39, 25], [39, 28], [33, 29], [30, 25], [26, 23]], pelo.base);
      volumen(t, pelo.base, pelo.luz, pelo.sombra, 1);
      if (v === 0) pol(t, [[25, 16], [31, 17], [33, 21], [30, 25], [26, 23]], mancha);
      else t.linea(34, 21, 36, 23, P.cal);
      pol(t, [[35, 25], [39, 25], [39, 28], [34, 29]], P.rosado);
      t.punto(37, 27, P.linea);
      t.rect(32, 22, 3, 1, P.linea); // ojo cerrado
    });
    parte(l, (t) => { pol(t, [[24, 17], [29, 18], [28, 20], [25, 20]], v === 0 ? mancha : pelo.base); t.rect(26, 18, 2, 1, P.rosado); });
  });
}

// ───────────────────────── Quien murió solo ─────────────────────────

const HUESO = { W: P.hueso, w: P.calSombra, o: P.maderaHonda };
/** Estampa filas sobre una pieza. */
function estampar(t: Lienzo, filas: string[], x: number, y: number, col: Record<string, number>): void {
  filas.forEach((f, j) => [...f].forEach((k, i) => { if (k !== '.') t.punto(x + i, y + j, col[k]!); }));
}

/**
 * A los dos años: los huesos quedan como quedó el cuerpo, con el mismo cuadro y apoyo que el acostado
 * (32×24, cabeza a la izquierda, lo más bajo en la fila 19).
 */
const restoEntero = lienzo(32, 24, (l) => {
  l.sombra(1, 14, 30, 8);
  const pieza = (fn: (t: Lienzo) => void) => parte(l, fn, P.maderaHonda);
  // Espinazo en el suelo y las costillas, abiertas hacia arriba
  pieza((t) => { t.rect(11, 18, 10, 1, P.calSombra); for (let x = 11; x < 21; x += 2) t.punto(x, 18, P.hueso); });
  for (const [x, alto] of [[12, 12], [15, 11], [18, 14]] as Pt[])
    pieza((t) => { t.linea(x, 17, x, alto + 1, P.hueso); t.punto(x + 1, alto, P.hueso); t.punto(x + 2, alto, P.calSombra); t.punto(x, 17, P.calSombra); });
  // Cadera
  pieza((t) => estampar(t, ['.WW', 'WWWW', 'WooW', '.wWw'], 20, 15, HUESO));
  // Muslo y canilla, estirados, y el pie que quedó de punta
  pieza((t) => { t.rect(23, 17, 3, 1, P.hueso); t.rect(25, 16, 1, 3, P.hueso); t.punto(23, 18, P.calSombra); });
  pieza((t) => { t.rect(26, 17, 3, 1, P.hueso); t.rect(26, 18, 3, 1, P.calSombra); });
  pieza((t) => estampar(t, ['W.', 'WW', 'Ww', 'ww'], 29, 15, HUESO));
  // La mano, caída al costado
  pieza((t) => estampar(t, ['W.W.W', '.www.'], 15, 17, HUESO));
  // Calavera de perfil, mirando al cielo: cuenca, hueco de la nariz y quijada con dientes
  pieza((t) => estampar(t, ['..WWWW...', '.WWWWWWW.', 'WWWWooWW.', 'WWWWooWWW', 'WWWWWWWo.', 'wWWWWwwWW', '.wWWw.oWo', '..ww..wWw'], 2, 11, HUESO));
  for (const x of [1, 10, 25]) { l.punto(x, 19, P.secoSombra); l.punto(x + 1, 18, P.seco); l.punto(x, 18, P.secoSombra); }
});

/** Jirones del poncho, para teñir: van encima de resto-0, mismo cuadro. */
const restoRopa = lienzo(32, 24, (l) => {
  const pieza = (dibujo: string[], x: number, y: number) => parte(l, (t) => estampar(t, dibujo, x, y, GRIS), P.grisSombra);
  // Sobre el pecho, hecho tiras: entre una y otra asoman las costillas
  pieza(['.LL......', 'LLGGG.LG.', 'LG..GGGG.', 'G....SGG.', 'S.....S..'], 12, 11);
  // Un jirón caído en el suelo, hasta la cadera
  pieza(['LGG.LG', '.SGGGS'], 16, 17);
});

/** A los cuatro años o más: huesos sueltos y el pasto creciendo entre medio. Sin cuernos: es una persona. */
const restoDesparramado = lienzo(32, 24, (l) => {
  l.sombra(3, 12, 26, 10);
  const pieza = (fn: (t: Lienzo) => void) => parte(l, fn, P.maderaHonda);
  const mata = (x: number, y: number) => {
    const hojas: [number, number, number][] = [[-2, -3, P.hojaSombra], [-1, -5, P.hoja], [0, -4, P.hojaSombra], [1, -6, P.hojaLuz], [2, -4, P.hoja], [3, -2, P.hojaSombra]];
    for (const [dx, dy, q] of hojas) l.linea(x + (dx > 0 ? 1 : 0), y, x + dx, y + dy, q);
    l.rect(x - 1, y, 4, 1, P.pastoHondo);
  };
  mata(14, 13);
  mata(27, 14);
  // Huesos largos, cada uno por su lado
  const largo = (x0: number, y0: number, x1: number, y1: number) =>
    pieza((t) => { t.linea(x0, y0, x1, y1, P.hueso); t.rect(x0 - 1, y0, 2, 2, P.hueso); t.rect(x1, y1, 2, 2, P.calSombra); });
  largo(15, 10, 21, 13);
  largo(20, 19, 27, 17);
  largo(3, 20, 9, 21);
  // Dos costillas y unas vértebras
  pieza((t) => estampar(t, ['.WWW.', 'W...w', 'w....'], 16, 15, HUESO));
  pieza((t) => estampar(t, ['WWW.', '...W', '...w'], 24, 9, HUESO));
  for (const [x, y] of [[13, 19], [16, 20], [29, 20]] as Pt[]) pieza((t) => t.rect(x, y, 2, 1, P.hueso));
  // Calavera de frente, medio hundida
  pieza((t) => estampar(t, ['.WWWW.', 'WWWWWw', 'WooWow', 'WooWow', '.WoWw.', '.wWwW.'], 5, 11, HUESO));
  mata(11, 18);
  mata(23, 21);
  mata(3, 16);
});

// ───────────────────────── Tumba y carneada ─────────────────────────

const cruz = lienzo(20, 28, (l) => {
  l.sombra(1, 20, 18, 7);
  parte(l, (t) => {
    t.elipse(2, 20, 16, 9, P.tierra);
    t.rect(1, 25, 18, 3, 0);
    t.rect(5, 21, 7, 1, P.tierraLuz);
    t.rect(4, 24, 12, 1, P.tierraSombra);
  });
  parte(l, (t) => { palo(t, 8, 2, 4, 21); t.rect(9, 9, 1, 4, P.maderaSombra); });
  parte(l, (t) => { t.rect(3, 7, 14, 3, P.madera); t.rect(3, 7, 14, 1, P.maderaLuz); t.rect(3, 9, 14, 1, P.maderaSombra); });
  // Atadura de tientos
  l.linea(8, 7, 11, 10, P.tierraLuz);
  l.linea(11, 7, 8, 10, P.tierraSombra);
  for (const [x, y] of [[3, 22], [13, 23]] as Pt[]) parte(l, (t) => { t.elipse(x, y, 5, 4, P.piedra); t.rect(x + 1, y, 3, 1, P.piedraLuz); });
});

const cueroTendido = lienzo(40, 32, (l) => {
  l.sombra(2, 10, 36, 20);
  const estacas: Pt[] = [[2, 6], [36, 5], [2, 26], [36, 26], [19, 3], [19, 28]];
  for (const [x, y] of estacas) l.linea(x + 1, y + 1, 20, 16, P.tierraHonda);
  // Del lado de la carne: rosado, con el pelo asomando en el borde
  parte(l, (t) => {
    pol(t, [[5, 8], [11, 10], [16, 9], [18, 5], [23, 5], [25, 9], [31, 10], [36, 7], [33, 13], [33, 20], [36, 27], [31, 24], [25, 24], [22, 28], [18, 28], [15, 24], [9, 24], [5, 27], [7, 20], [7, 13]], P.madera);
    volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 1);
    pol(t, [[9, 12], [16, 11], [19, 8], [22, 8], [25, 12], [31, 12], [30, 20], [30, 22], [24, 21], [20, 25], [16, 21], [10, 21], [10, 14]], P.rosado);
    for (const [x, y, n] of [[12, 14, 5], [22, 13, 6], [15, 18, 7], [24, 18, 4]] as number[][]) t.linea(x!, y!, x! + n!, y! + 1, P.cal);
    t.linea(20, 9, 20, 23, P.rojo);
    t.linea(11, 20, 15, 19, P.rojo);
    t.linea(25, 20, 29, 19, P.rojo);
  });
  for (const [x, y] of estacas) parte(l, (t) => palo(t, x, y, 2, 3));
});

const carneColgada = lienzo(40, 40, (l) => {
  l.sombra(2, 30, 36, 9);
  for (const x of [4, 33]) parte(l, (t) => { palo(t, x, 6, 3, 31); t.linea(x, 6, x - 2, 2, P.madera, 2); t.linea(x + 2, 6, x + 4, 2, P.maderaSombra, 2); });
  parte(l, (t) => { t.rect(2, 7, 36, 3, P.madera); t.rect(2, 7, 36, 1, P.maderaLuz); t.rect(2, 9, 36, 1, P.maderaSombra); });
  const presa = (pts: Pt[], vetas: [number, number, number, number][]) =>
    parte(l, (t) => {
      pol(t, pts, P.rojo);
      volumen(t, P.rojo, P.rosado, P.rojoSombra, 2);
      for (const [a, b, c, d] of vetas) t.linea(a, b, c, d, P.cal);
    });
  // Tira de asado, cuarto y paleta
  presa([[9, 10], [15, 10], [16, 25], [13, 28], [9, 26]], [[10, 14, 14, 15], [10, 18, 14, 19], [10, 22, 14, 23]]);
  presa([[18, 10], [23, 10], [27, 17], [26, 24], [22, 28], [18, 24], [17, 16]], [[20, 13, 23, 20], [23, 20, 22, 25]]);
  presa([[29, 10], [32, 10], [32, 20], [29, 22], [27, 18]], [[29, 13, 31, 17]]);
  parte(l, (t) => hueso(t, 22, 28, 22, 31));
  for (const x of [11, 19, 29]) l.rect(x, 6, 2, 5, P.tierraSombra);
});

// ───────────────────────── Ropa colgada, en grises para teñir ─────────────────────────

const GRIS = { G: P.gris, L: P.grisLuz, S: P.grisSombra };
const COLGADA: Record<string, string[]> = {
  sombrero: [
    '................', '................', '.......SS.......', '.......SS.......', '.....LLGGGG.....', '....LLGGGGGG....', '....LGGGGGGG....', '....LGGGGGGS....',
    '....SSSSSSSS....', '..LLGGGGGGGGGG..', '.LLGGGGGGGGGGGS.', '.GGGGGGGGGGGGSS.', '..SSSSSSSSSSSS..', '................', '................', '................',
    '................', '................', '................', '................',
  ],
  torso: [
    '................', '.......SS.......', '.....LLSSGG.....', '....LLGGGGGG....', '...LLGGGGGGSG...', '...LGGGSGGGSG...', '..LLGGSGGGGGSG..', '..LGGGSGGGSGSG..',
    '..LGGSGGGGSGSS..', '.LLGGSGGSGGSGSG.', '.LGGGSGGSGGGSSG.', '.SSSSSSSSSSSSSS.', '.LGGSGGGSGGSGSS.', '.GGGSGGGSGGSGSS.', '.GGSSGGSSGGSSSS.', '..S.S..S.S..S.S.',
    '..S.S..S.S..S.S.', '................', '................', '................',
  ],
  panuelo: [
    '................', '................', '.SSSSSSSSSSSSSS.', '.LLLGGGGGGGGGGS.', '..LLGGSGGSGGGS..', '..LGGGSGGSGGSS..', '...LGGSGGGGGS...', '...LGGGSGGGSS...',
    '....LGGSGGGS....', '....LGGGGGSS....', '.....LGGSGS.....', '......LGGS......', '......LGSS......', '.......GS.......', '................', '................',
    '................', '................', '................', '................',
  ],
  chiripa: [
    '................', '..SSSSSSSSSSSS..', '.LLLLGGGGGGGGGS.', '.LLGGGGGGGGGGSS.', '..LGGSGGGGSGGS..', '..LGGSGGGGSGGS..', '..LGGSGGGGSGGS..', '..LGSGGGGGGSGS..',
    '..LGSGGGSGGSGS..', '..LGSGGGSGGSGS..', '..LSSGGGSGGSSS..', '..LSGGGGSGGGSS..', '..LSGGGSSSGGSS..', '..LGGGGS.SGGGS..', '..LGGGS..SGGSS..', '..SSSSS..SSSSS..',
    '..S.S.S..S.S.S..', '................', '................', '................',
  ],
  botas: [
    '................', '.....SSSSSS.....', '.....S....S.....', '..LLGGS.LLGGS...', '..LGGGS.LGGGS...', '..SSSSS.SSSSS...', '..LGGGS.LGGGS...', '..LGGGS.LGGGS...',
    '..LGGGS.LGGGS...', '..LGGSS.LGGSS...', '..LGGS..LGGS....', '..LGGS..LGGS....', '..LGGS..LGGS....', '..LGGGS.LGGGS...', '..LGGGGSLGGGGS..', '..LGGGGSLGGGGS..',
    '...SSSS..SSSS...', '................', '................', '................',
  ],
};

// ───────────────────────── Bolsa: íconos de 16×16 ─────────────────────────

const COL = {
  W: P.hueso, w: P.calSombra, k: P.calHonda, M: P.madera, m: P.maderaSombra, n: P.maderaHonda, l: P.maderaLuz,
  P: P.piedraLuz, p: P.piedra, q: P.piedraSombra, J: P.paja, j: P.pajaSombra, K: P.pajaLuz, h: P.pajaHonda,
  R: P.rojo, r: P.rojoSombra, s: P.rosado, b: P.brasa, T: P.tierra, t: P.tierraSombra, U: P.tierraLuz, u: P.tierraHonda,
  G: P.hoja, g: P.hojaSombra, H: P.hojaLuz, Y: P.flor, V: P.florVioleta, A: P.agua, a: P.aguaHonda, C: P.aguaLuz, E: P.espuma,
  F: P.fuego, f: P.fuegoLuz, i: P.fuegoBlanco, O: P.linea,
};
const CARNE = [
  '................', '................', '.....XXXXXX.....', '...XXXxxxXXXX...', '..XXxZZXXXxXXX..', '..XxZZXXXXXXXX..', '.XXXXXXxZZXXXy..', '.XXXXxZZXXXXyy..',
  '.XXxZZXXXXXyyWW.', '.XXXXXXXXXyyWWW.', '..yXXXXXyyyWWw..', '..yyXXyyyy.ww...', '...yyyyy........', '................', '................', '................',
];
const CUERO = [
  '................', '..MM.......MM...', '..lMM.lMM.MMm...', '...llllMMMMMm...', '...llMMMMMMMm...', '..llMMMMMMMMMm..', '..lMMMMMMMMMMm..', '..lMMMMMMMMMMm..',
  '...lMMMMMMMMm...', '...lMMMMMMMMm...', '..lMMMMMMMMMMm..', '.lMMMMMMMMMMMMm.', '.lMMm.MMMm.mMMm.', '.MM....Mm....mm.', '.......m........', '................',
];
/** La marca de la estancia, quemada en el anca. */
function marcar(cuero: string[]): string[] {
  return cuero.map((f, y) => {
    const marca = ['.WWW.', 'W.W.W', '.WWW.', '..W..', '..WW.'][y - 5];
    return marca ? f.split('').map((k, x) => (marca[x - 6] === 'W' ? 'W' : k)).join('') : f;
  });
}
/** Estaqueado y seco: tieso, claro y con los agujeros de las estacas. */
const CUERO_SECO = [
  '................', '.TT.........TT..', '.TmT.TTT...TmT..', '..TUUUUUTTTTT...', '...UUUUTTTTTt...', '...UUTTTTTTTt...', '..UUTTTTTTTTTt..', '..UTTTTTTTTTtt..',
  '...UTTTTTTTTt...', '...UTTTTTTTTt...', '..UTTTTTTTTTTt..', '.UTTtttTtttTTtt.', '.TmT...tt...TmT.', '.tt..........tt.', '................', '................',
];
const ITEMS: Record<Articulo | 'carnePasada', () => Lienzo> = {
  ...ITEMS5, ...ITEMS9, tenaza: itemTenaza,
  // Cuchillo grande: hoja ancha, gavilán corto y cabo de plata.
  facon: patron([
    '................', '............WWP.', '...........WPPp.', '..........WPPpq.', '.........WPPpq..', '........WPPpq...', '.......WPPpq....', '......WPPpq.....',
    '.....WPPpq......', '...YYPPpq.......', '....YYpq........', '...MmYY.........', '..Mmm..Y........', '.PMm............', '.pP.............', '................',
  ], COL),
  // Trenzado de tiento en tres vueltas, con la argolla colgando.
  lazo: lienzo(16, 16, (l) => {
    for (const [x, y] of [[1, 1], [3, 3], [5, 4]] as Pt[])
      parte(l, (t) => {
        t.elipse(x, y, 10, 9, P.tierra);
        t.elipse(x + 2, y + 2, 6, 5, 0);
        t.rect(x + 2, y + 1, 4, 1, P.tierraLuz);
        t.rect(x + 2, y + 8, 6, 1, P.tierraSombra);
      });
    parte(l, (t) => { t.rect(12, 12, 3, 3, P.piedraLuz); t.punto(13, 13, 0); });
  }),
  // Cuerno vacuno con tapa y tiento para colgarlo.
  chifle: patron([
    '................', '.mm.............', '.mmt............', '..WWmtttt.......', '...WWW....tt....', '...WWWw.....t...', '...WWWWw.....t..', '....WWWWw....t..',
    '....wWWWWww..t..', '.....wWWWWWwwt..', '......wkWWWWWk..', '........kkwWmm..', '...........kmmM.', '.............mm.', '................', '................',
  ], COL),
  carneCruda: patron(CARNE, { X: P.rojo, x: P.rosado, y: P.rojoSombra, Z: P.hueso, W: P.hueso, w: P.calSombra }),
  carneAsada: patron(CARNE, { X: P.madera, x: P.maderaLuz, y: P.maderaHonda, Z: P.fuegoLuz, W: P.hueso, w: P.calSombra }),
  // Pasada: verdosa, apagada y con moscas.
  carnePasada: patron([
    '..O..........O..', '.POP........POP.', '.....XXXXXX.....', '...XXXxxxXXXX...', '..XXxZZXXXxXXX..', '..XxZZXXXXXXXX..', '.XXXXXXxZZXXXy..', '.XXXXxZZXXXXyy..',
    '.XXxZZXXXXXyyWW.', '.XXXXXXXXXyyWWW.', '..yXXXXXyyyWWw..', '..yyXXyyyy.ww...', '...yyyyy.....O..', '............POP.', '................', '................',
  ], { X: P.secoSombra, x: P.florVioleta, y: P.pastoHondo, Z: P.seco, W: P.cal, w: P.calHonda, O: P.linea, P: P.piedraLuz }, P.linea),
  galleta: patron([
    '................', '................', '.....KKKKKK.....', '...KKKJJJJJJJ...', '..KKJJJJJJJJJJ..', '..KJJhJJJJhJJj..', '.KKJJJJJJJJJJJj.', '.KJJJJJhJJJJJJj.',
    '.KJJJJJJJJJJJjj.', '.JJJhJJJJJhJJjj.', '..JJJJJJJJJJjj..', '..jJJJJJJJjjjj..', '...jjjjjjjjjj...', '.....jjjjjj.....', '................', '................',
  ], COL),
  cuero: patron(CUERO, COL),
  cueroMarcado: patron(marcar(CUERO), { ...COL, W: P.hueso }),
  yuyos: patron([
    '................', '...H....Y...H...', '..HG..YHY..HG...', '..GH...G..HGg...', '...GH..G..GG....', '.H..G..G.HG..H..', '.GH.gG.G.Gg.HG..', '..GG.GgGgG.GG...',
    '....GggGggGg....', '......gGgg......', '.....TUUUTt.....', '......gGg.......', '.....GgGgg......', '....Gg.g.gG.....', '....g..g..g.....', '................',
  ], COL),
  hacha: patron([
    '................', '................', '.........PP.....', '........PPPp....', '.......MPPPPp...', '......lMmPPPq...', '.....lMm.pPqq...', '....lMm...qq....',
    '...lMm..........', '..lMm...........', '.lMm............', '.lm.............', '.m..............', '................', '................', '................',
  ], COL),
  // Palo grueso, con un nudo.
  palo: patron([
    '................', '................', '...........llm..', '..........lMMTm.', '.........lMMmm..', '........lMMm....', '.......lMMm.....', '....mmlMMm......',
    '.....mMMm.......', '....lMMm........', '...lMMm.........', '..lMMm..........', '.TUMm...........', '.tTm............', '................', '................',
  ], COL),
  // Varas finas y largas, atadas.
  vara: patron([
    '................', '.............lm.', '..........l.lm..', '.........lmlm...', '........lmlm..l.', '.......lmlm..lm.', '......lmlm..lm..', '.....UUUm..lm...',
    '.....tUUUtlm....', '....lm.tlm......', '...lm..lm.......', '..lm..lm........', '.lm..lm.........', '....lm..........', '................', '................',
  ], COL),
  lena: patron([
    '................', '................', '......lllllll...', '.....UUMMMMMMm..', '.....UtUmmmmmm..', '.....tUUnnnnnn..', '..lllhhllll.....', '.UUMMjjMMMMm....',
    '.UtUmjjmmmmm....', '.tUUlhhlllllll..', '....UUMMMMMMMMm.', '....UtUmmmmmmmm.', '....tUUnnnnnnnn.', '................', '................', '................',
  ], COL),
  paja: patron([
    '................', '..K..K.K..K..K..', '...K.J.K.KJ.K...', '...JKJKJKJKJj...', '....JKJKJKJj....', '.....JKJKJj.....', '.....uUUUtu.....', '.....utttuu.....',
    '.....JKJKJj.....', '....JKJKJKJj....', '...JKJjKJjKJj...', '...JjKjJjKjJj...', '..Jj.Jj.Jj.Jj...', '................', '................', '................',
  ], COL),
  corteza: patron([
    '................', '................', '....mMMMm.......', '...mMllMMm......', '..mMlTTMMm......', '..mMTTmMm.mMm...', '..mMTm.mm.mllMm.', '..mMTm...mMTTMm.',
    '..mMTm...mMTmMm.', '..mMTTm..mMTm...', '...mMTTm.mMTm...', '....mMMm.mMTTm..', '.....mm...mMMm..', '................', '................', '................',
  ], COL),
  cueroSeco: patron(CUERO_SECO, COL),
  cueroSecoMarcado: patron(marcar(CUERO_SECO), { ...COL, W: P.maderaHonda }),
  // Suela doblada: gruesa, con el canto a la vista.
  suela: patron([
    '................', '................', '................', '...llllllllll...', '..llMMMMMMMMMl..', '..lMMMMMMMMMMm..', '..lMMTMMMMMTMm..', '..lMMMMMMMMMMm..',
    '..mUUUUUUUUUUm..', '..mtttttttttttm.', '...lMMMMMMMMMMm.', '...lMMMMMMMMMMm.', '...mUUUUUUUUUm..', '....mmmmmmmmm...', '................', '................',
  ], COL),
  sarmiento: patron([
    '................', '.....H..........', '....HG.....M....', '.....M....Mm....', '.....mM..Mm..H..', '..M...mM.Mm.HG..', '..mM...mMm.Mm...', '...mM..uUu.m....',
    '....mM.uUMm.....', '.....mMMm.mM....', '.....Mm.mM.mM...', '....Mm...mM.m...', '...Mm.....mM....', '..Mm.......m....', '................', '................',
  ], COL),
  damajuana: patron([
    '................', '.......ll.......', '.......Gg.......', '.......Gg.......', '......HGGg......', '....GHHGGGGg....', '...GHHGGGGGGg...', '...GHGGGGGGGg...',
    '...hhhhhhhhhh...', '...KJjJJjJJjj...', '...JjJJjJJjJj...', '...KJjJJjJJjh...', '....JjJJjJjh....', '.....hhhhhh.....', '................', '................',
  ], COL),
  // La montura criolla: cojinillo de oveja sobre los bastos, mandil colorado, cincha y estribo.
  recado: patron([
    '................', '................', '...ll...........', '..lMMm......ll..', '..lMMWWWWWWlMMm.', '..WWWWWwWWWWMMm.', '.WWwWWWWWWwWWWw.', '.wWWWwWWwWWWWww.',
    '.RRwwkRRwwkwwRr.', '.RRRRRtmRRRRRRr.', '..rrrrtmrrrrrr..', '..MMm.tm...MMm..', '......Pp........', '.....P..q.......', '.....PPPq.......', '................',
  ], COL),
  // Collar de oro con una piedra colorada.
  alhaja: patron([
    '................', '................', '....YY....YY....', '...Y..Y..Y..f...', '...f...YY...f...', '...Y........f...', '....f......f....', '.....Y....f.....',
    '......fYYf......', '......YRRf......', '.....YRsRRf.....', '......RRRr......', '.......Rr.......', '................', '................', '................',
  ], COL),
};

// ───────────────────────── Estado: íconos de 9×9, sobre fondo oscuro ─────────────────────────

const CHICOS: Record<string, () => Lienzo> = {
  comida: patron(['.........', '..lll....', '.llMMM...', '.lMMMM...', '.MMMMm...', '..Mmmm...', '.....WW..', '......WW.', '.........'], COL),
  agua: patron(['.........', '....C....', '...CCA...', '..CEAAA..', '..CEAAA..', '..CAAAA..', '..AAAAa..', '...Aaa...', '.........'], COL),
  sueno: patron(['.........', '...iii...', '..ii.....', '.iif.....', '.iif.....', '.iiff..f.', '..iffffi.', '...ffff..', '.........'], COL),
  calor: patron(['.........', '....F....', '...FF....', '...FFF.F.', '.F.FfFFF.', '.FFffiFF.', '.FFfiifF.', '..Ffiff..', '.........'], COL),
  salud: patron(['.........', '..RR.RR..', '.RsRRRRR.', '.RsRRRRr.', '.RRRRRrr.', '..RRRrr..', '...Rrr...', '....r....', '.........'], COL),
  veneno: patron(['.........', '..VVVVV..', '.VVVVVVV.', '.V..V..V.', '.V..V..V.', '.VVV.VVV.', '..VVVVV..', '..V.V.V..', '.........'], COL),
  sangrado: patron(['.........', '..R......', '.RR......', '.RsR..R..', '.RRR..R..', '..r..RsR.', '.....RRR.', '......r..', '.........'], COL),
  empacho: patron(['.........', '..HHHHH..', '.HHHHHHH.', '.HOHHHOH.', '.HHHHHHH.', '.HHOHOHH.', '.HOHOHOH.', '..HHHHH..', '.........'], COL),
  enfriado: patron(['.........', '.E..E..E.', '..E.E.E..', '...CCC...', '.EECECEE.', '...CCC...', '..E.E.E..', '.E..E..E.', '.........'], COL),
  borracho: patron(['.........', '..Y...Y..', '.........', '....gG...', '...VVVV..', '..VsVVVV.', '..VVVVVa.', '...aaaa..', '.........'], COL),
  bolsa: patron([
    '................', '......uuuu......', '.....u....u.....', '.....u....u.....', '....tTTTTTTt....', '...UTTTTTTTTt...', '..UUTTTTTTTTTt..', '..UttttttttttT..',
    '..UTTTTYYTTTTt..', '.UUTTTTYYTTTTTt.', '.UTTTTTTTTTTTTt.', '.UTTTTTTTTTTTtt.', '.TTTTTTTTTTTttt.', '..tTTTTTTTTttt..', '...tttttttttt...', '................',
  ], COL),
  // Mano abierta para agarrar.
  mano: patron([
    '................', '.......WW.......', '....WW.Ww.WW....', '....Ww.Ww.Ww....', '....Ww.Ww.Ww.WW.', '....Ww.Ww.Ww.Ww.', '....Ww.Ww.Ww.Ww.', '....WWWWWWWWWWw.',
    '.WW.WWWWWWWWWWw.', '.WWWWWWWWWWWWww.', '..wWWWWWWWWWWw..', '...wWWWWWWWWww..', '....wWWWWWWww...', '.....wWWWWWw....', '.....wwwwwww....', '................',
  ], COL),
  // Alguien en cuclillas, de costado.
  agachado: patron([
    '................', '................', '................', '.........WWW....', '........WWWWW...', '........WWWWW...', '.........WWw....', '......WWWWw.....',
    '.....WWWWWWWWW..', '....WWWWWw..ww..', '....WWWWw.......', '....WWWWWWWW....', '....wWWwwWWw....', '.....WWw.WWw....', '...wwWWw.WWWW...', '................',
  ], COL),
};

// ───────────────────────── Signos y efectos ─────────────────────────

const EFECTOS: Record<string, () => Lienzo> = {
  'signo-duda': patron(['...........', '...iiiii...', '..iiffffi..', '..ff...ff..', '.......ff..', '......ff...', '.....ff....', '....ff.....', '....ff.....', '...........', '....ff.....', '....ff.....', '...........'], COL),
  'signo-alerta': patron(['...........', '....sRR....', '...sRRRr...', '...sRRRr...', '...sRRRr...', '....RRr....', '....RRr....', '....RRr....', '...........', '....sR.....', '...sRRr....', '....Rr.....', '...........'].map((f, y) => (y > 8 ? '.' + f.slice(0, -1) : f)), COL),
  'signo-mira': patron(['.............', '......R......', '......R......', '...RRRRRRR...', '...R.....R...', '...R.....R...', '.RRR..R..RRR.', '...R.....R...', '...R.....R...', '...RRRRRRR...', '......R......', '......R......', '.............'], COL),
  'signo-nota': patron(['.........', '....ii...', '....iffi.', '....i..f.', '....i....', '..iii....', '.ifff....', '..ff.....', '.........'], COL),
  gota: patron(['...', '.E.', '.E.', '.C.', '.C.', '.A.', '.A.', '...'], COL, null),
  salpica: patron(['.........', '.E.....E.', '...E.E...', '.C.....C.', '..CCCCC..', '.........'], COL, null),
  humo: patron(['............', '.....PPP....', '....PPPPp...', '.PP.PPPpp...', '.PPPpPPp.PP.', '.PPppppPPPPp', '..ppPPPPppp.', '..PPPPPpppq.', '.PPPPppqpq..', '.pPppq..qq..', '..qqq.......', '............'].map((f) => f.slice(0, 11) + '.'), COL, P.piedraSombra),
  fogonazo: patron([
    '................', '.......f........', '..F....f...F....', '...f..ff..f.....', '....ffffffff....', '....ffiiiiff.f..', '..fffiiWWiiffff.', '.ffiiiWWWWiiiF..',
    '...ffiiWWiifff..', '....ffiiiifff...', '...fffffffff....', '..ff..ff...ff...', '..F...f.....F...', '......F.........', '................', '................',
  ], COL, P.brasa),
};

export const EXTRAS: Extra[] = [
  ...DEL_PAIS,
  ...ETAPA5,
  ...CASAS_Y_OBRAS,
  ...COSAS,
  ...VIBORAS,
  ...[0, 1].map((v) => ({ nombre: `osamenta-${v}`, dibujar: osamenta(v) })),
  ...[0, 1, 2].map((v) => ({ nombre: `vaca-caida-${v}`, dibujar: caida(v) })),
  { nombre: 'cruz', dibujar: cruz },
  { nombre: 'resto-0', dibujar: restoEntero },
  { nombre: 'resto-1', dibujar: restoDesparramado },
  { nombre: 'resto-ropa', dibujar: restoRopa },
  { nombre: 'carneada-0', dibujar: cueroTendido },
  { nombre: 'carneada-1', dibujar: carneColgada },
  ...Object.entries(COLGADA).map(([k, f]) => ({ nombre: `cuelga-${k}`, dibujar: patron(f, GRIS) })),
  ...[...ARTICULOS, 'carnePasada' as const].map((a) => ({ nombre: `item-${a}`, dibujar: ITEMS[a] })),
  ...Object.entries(CHICOS).map(([k, dibujar]) => ({ nombre: `icono-${k}`, dibujar })),
  ...Object.entries(EFECTOS).map(([nombre, dibujar]) => ({ nombre, dibujar })),
];
