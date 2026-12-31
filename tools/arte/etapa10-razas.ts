/**
 * Dibujos de la pieza «razas» del epílogo: durham, hereford, angus, sus cruzas, las mochas y las terneras.
 * Mismo cuadro (40×32), apoyo y luz que la criolla de objetos.ts, pero de tronco hondo y patas cortas.
 */
import { Lienzo, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { PELOS_DE, RAZAS, SIN_CUERNOS, type Clave } from '../../src/sim/tipos-razas.ts';
import { caida, osamenta, type Extra } from './extras.ts';
import { PELAJES, parte, pol, vaca, volumen, type Pt } from './objetos.ts';

type Pelo = { base: number; luz: number; sombra: number };
const ROJO: Pelo = { base: P.tejaSombra, luz: P.teja, sombra: P.maderaSombra };
const BLANCO: Pelo = { base: P.cal, luz: P.hueso, sombra: P.calSombra };
const NEGRO: Pelo = { base: P.lineaSuave, luz: P.piedraSombra, sombra: P.maderaHonda };
const RETINTO: Pelo = { base: P.maderaHonda, luz: P.maderaSombra, sombra: P.linea };

/** Dónde va una mancha. */
type Zona = (x: number, y: number) => boolean;
const ovalo = (cx: number, cy: number, rx: number, ry: number): Zona => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 0.85 + azar(x >> 1, y >> 1, 3) * 0.35;
const juntas = (...z: Zona[]): Zona => (x, y) => z.some((f) => f(x, y));
/** Cambia de pelo una zona respetando la luz y la sombra que ya tenía. */
function repintar(t: Lienzo, de: Pelo, a: Pelo, donde: Zona): void {
  for (let y = 0; y < t.al; y++)
    for (let x = 0; x < t.an; x++) {
      const q = t.leer(x, y);
      if ((q !== de.base && q !== de.luz && q !== de.sombra) || !donde(x, y)) continue;
      t.punto(x, y, q === de.base ? a.base : q === de.sombra ? a.sombra : a.luz);
    }
}

/** Cómo se pinta cada una: el fondo, lo que va encima en el cuerpo, la cabeza y las patas. */
type Capa = {
  fondo: Pelo; manchas?: [Pelo, Zona][];
  /** Cara blanca (la careta del hereford), pecho, cruz y panza. */ careta?: boolean;
  cabeza?: Pelo; calzado?: boolean; hocico: number;
};
/** Rosillo: pelos de dos colores entreverados. */
const entreverado: Zona = (x, y) => azar(x, y, 41) < 0.42;

function capa(clave: Clave, v: number): Capa {
  if (clave === 'durham') {
    if (v === 0) return { fondo: ROJO, manchas: [[BLANCO, ovalo(19, 23, 6, 3)]], hocico: P.rosado };
    if (v === 1) return { fondo: BLANCO, manchas: [[ROJO, (x, y) => x >= 24 && y <= 15 && entreverado(x, y) && entreverado(y, x)]], hocico: P.rosado };
    return { fondo: BLANCO, manchas: [[ROJO, entreverado]], cabeza: ROJO, hocico: P.rosado };
  }
  if (clave === 'hereford') return { fondo: ROJO, careta: true, calzado: true, hocico: P.rosado };
  if (clave === 'angus') return { fondo: NEGRO, hocico: P.piedraSombra };
  if (clave === 'mestiza-durham') {
    if (v === 0) return { fondo: BLANCO, manchas: [[ROJO, juntas(ovalo(8, 14, 5, 5), ovalo(21, 18, 6, 4), ovalo(26, 10, 4, 3))]], cabeza: ROJO, hocico: P.rosado };
    if (v === 1) return { fondo: ROJO, manchas: [[BLANCO, (x, y) => ovalo(17, 17, 8, 6)(x, y) && entreverado(x, y)]], hocico: P.rosado };
    return { fondo: PELAJES[2]!, manchas: [[ROJO, (x, y) => x + (y >> 1) > 30]], cabeza: ROJO, hocico: P.rosado };
  }
  if (clave === 'mestiza-hereford') return { fondo: v === 0 ? NEGRO : PELAJES[v]!, careta: true, calzado: v === 0, hocico: P.rosado };
  if (v === 0) return { fondo: NEGRO, manchas: [[BLANCO, juntas(ovalo(18, 22, 6, 4), ovalo(5, 12, 2, 3))]], hocico: P.piedraLuz };
  if (v === 1) return { fondo: RETINTO, hocico: P.tierraSombra };
  return { fondo: NEGRO, manchas: [[PELAJES[1]!, ovalo(17, 10, 11, 3)]], hocico: P.paja };
}

/** La pata corta y gorda de la sangre nueva, o la mediana de la cruza. */
function pata(l: Lienzo, cadera: number, x: number, arriba: number, y: number, pelo: number, caña: number, an: number): void {
  parte(l, (t) => {
    t.linea(cadera, arriba, x, y - 3, pelo, an + 1);
    t.linea(x, y - 3, x, y - 1, caña, an);
    t.rect(x, y, an + 1, 2, P.maderaHonda);
    t.punto(x, y, P.lineaSuave);
  });
}

/** El tronco de la fina es un cajón; el de la cruza queda a medio camino del de la criolla. */
const TRONCO: Record<'fina' | 'mestiza', Pt[]> = {
  fina: [[3, 12], [5, 10], [9, 9], [23, 9], [28, 11], [31, 15], [31, 19], [28, 23], [23, 24], [17, 24], [11, 23], [6, 23], [3, 19]],
  mestiza: [[4, 12], [6, 10], [10, 10], [25, 9], [29, 12], [30, 18], [27, 21], [22, 22], [16, 21], [11, 20], [7, 21], [4, 17]],
};

function cuernosDe(t: Lienzo, clave: Clave, pelo: Pelo): void {
  if (SIN_CUERNOS.includes(clave)) { t.elipse(29, 8, 5, 4, pelo.base); return; }
  if (clave === 'durham') {
    // Cortos y hacia adelante.
    t.linea(30, 9, 29, 8, P.calSombra, 2);
    t.punto(29, 7, P.tierraSombra);
    t.linea(34, 9, 36, 8, P.hueso, 2);
    t.punto(37, 7, P.tierraSombra);
  } else if (clave === 'hereford') {
    // Salen para los costados y caen.
    t.linea(30, 9, 27, 7, P.calSombra, 2);
    t.linea(26, 8, 26, 9, P.calSombra);
    t.punto(26, 10, P.tierraSombra);
    t.linea(34, 8, 37, 7, P.hueso, 2);
    t.linea(38, 8, 38, 10, P.hueso);
    t.punto(38, 11, P.tierraSombra);
  } else {
    // La cruza: los de la madre, más cortos.
    t.linea(31, 11, 29, 9, P.calSombra, 2);
    t.linea(29, 8, 29, 7, P.calSombra);
    t.punto(29, 6, P.tierraSombra);
    t.linea(33, 10, 35, 9, P.hueso, 2);
    t.linea(36, 8, 37, 7, P.hueso);
    t.punto(37, 6, P.tierraSombra);
  }
}

/** La de pie, adulta. paso: 0 quieta, 1 y 2 los de andar. */
function adulta(clave: Clave, v: number, paso: number, mocha: boolean): () => Lienzo {
  return () => {
    const l = new Lienzo(40, 32);
    if (clave === 'criolla') { vaca(l, v, paso, !mocha); return l; }
    const fina = !clave.startsWith('mestiza');
    const c = capa(clave, v);
    const pelo = c.fondo;
    const an = fina ? 3 : 2;
    const arriba = fina ? 21 : 19;
    const d = paso === 1 ? 1 : paso === 2 ? -1 : 0;
    const alza = (adelanta: boolean) => (adelanta ? 27 : 28);
    const cañaDe = (color: number) => (c.calzado ? P.calSombra : color);
    l.sombra(3, 26, 33, 6);
    pata(l, 11, 11 + d, arriba, alza(d > 0), pelo.sombra, cañaDe(pelo.sombra), an - 1);
    pata(l, 25, 25 - d, arriba, alza(d < 0), pelo.sombra, cañaDe(pelo.sombra), an - 1);
    // Cola
    parte(l, (t) => {
      t.linea(4, 12, 2, 15, pelo.base, 2);
      t.linea(2, 15, 2 - (paso ? 1 : 0), 22, pelo.sombra);
      t.rect(1 - (paso ? 1 : 0), 22, 2, 4, c.careta ? P.hueso : P.maderaHonda);
    });
    if (!fina) parte(l, (t) => t.elipse(9, 19, 4, 3, P.rosado));
    parte(l, (t) => {
      pol(t, TRONCO[fina ? 'fina' : 'mestiza'], pelo.base);
      volumen(t, pelo.base, pelo.luz, pelo.sombra, pelo === NEGRO || pelo === RETINTO ? 1 : fina ? 3 : 2);
      for (const [a, donde] of c.manchas ?? []) repintar(t, pelo, a, donde);
      // Lomo blanco en la cruz, pecho y panza, como los hereford.
      if (c.careta) repintar(t, pelo, BLANCO, juntas((x, y) => x >= 21 && y <= 10, (x, y) => x >= 28 && y >= 17, (x, y) => y >= (fina ? 23 : 21) && x >= 9 && x <= 24));
      // La paleta y el anca: la de raza es maciza; la cruza todavía marca alguna costilla.
      t.linea(8, 13, 9, 19, pelo.sombra === P.linea ? P.lineaSuave : pelo.sombra);
      if (!fina) for (const x of [17, 20]) t.linea(x, 14, x - 1, 17, pelo.sombra);
    });
    if (fina) parte(l, (t) => t.elipse(10, 22, 4, 3, P.rosado));
    pata(l, 7, 6 - d, arriba, alza(d < 0), pelo.base, c.careta ? P.hueso : pelo.base, an - (fina ? 1 : 0));
    pata(l, 23, 22 + d, arriba, alza(d > 0), pelo.base, c.careta ? P.hueso : pelo.base, an - (fina ? 1 : 0));
    const testa = c.careta ? BLANCO : (c.cabeza ?? pelo);
    parte(l, (t) => {
      if (!mocha) cuernosDe(t, clave, testa);
      else t.elipse(29, 8, 6, 4, testa.base);
      const cara: Pt[] = fina ? [[26, 11], [30, 9], [35, 10], [37, 14], [38, 18], [38, 22], [34, 23], [31, 21], [28, 22], [26, 19]]
        : [[25, 12], [30, 10], [35, 11], [36, 14], [38, 18], [38, 21], [34, 22], [32, 19], [29, 19], [26, 18]];
      pol(t, cara, testa.base);
      volumen(t, testa.base, testa.luz, testa.sombra, 1);
      // La careta deja el cogote del color del cuerpo.
      if (c.careta) repintar(t, BLANCO, pelo, (x, y) => x < 30 && y > 11);
      pol(t, [[34, 18], [38, 18], [38, fina ? 22 : 21], [34, fina ? 23 : 22]], c.hocico);
      t.punto(36, 19, P.linea);
    });
    l.rect(32, 13, 2, 2, P.linea);
    l.punto(32, 13, P.hueso);
    // Oreja
    parte(l, (t) => { pol(t, [[25, 11], [30, 12], [30, 14], [27, 14]], (c.careta ? pelo : testa).base); t.rect(27, 12, 2, 1, P.rosado); });
    return l;
  };
}

/** La cría: patas largas, poco cuerpo, cabeza grande y sin cuernos todavía. */
function ternera(clave: Clave, v: number, paso: number): () => Lienzo {
  return () => {
    const l = new Lienzo(40, 32);
    const c: Capa = clave === 'criolla' ? { fondo: PELAJES[v]!, ...(v === 0 ? { manchas: [[NEGRO, juntas(ovalo(8, 14, 4, 4), ovalo(20, 17, 5, 4))]] as [Pelo, Zona][] } : {}), hocico: P.rosado } : capa(clave, v);
    const pelo = c.fondo;
    // Las manchas van a la escala del cuerpo chico.
    const chica = (z: Zona): Zona => (x, y) => z(Math.round((x - 9) * 1.6 + 3), Math.round((y - 15) * 1.6 + 10));
    const d = paso === 1 ? 1 : paso === 2 ? -1 : 0;
    const alza = (adelanta: boolean) => (adelanta ? 27 : 28);
    l.sombra(8, 27, 22, 5);
    pata(l, 14, 14 + d, 21, alza(d > 0), pelo.sombra, pelo.sombra, 1);
    pata(l, 23, 23 - d, 21, alza(d < 0), pelo.sombra, pelo.sombra, 1);
    parte(l, (t) => { t.linea(10, 17, 8, 19, pelo.base); t.linea(8, 19, 8 - (paso ? 1 : 0), 23, pelo.sombra); });
    parte(l, (t) => {
      pol(t, [[10, 17], [12, 15], [23, 15], [26, 17], [26, 21], [23, 23], [13, 22], [10, 20]], pelo.base);
      volumen(t, pelo.base, pelo.luz, pelo.sombra, 2);
      for (const [a, donde] of c.manchas ?? []) repintar(t, pelo, a, donde === entreverado ? donde : chica(donde));
      if (c.careta) repintar(t, pelo, BLANCO, (_x, y) => y >= 22);
    });
    pata(l, 12, 11 - d, 20, alza(d < 0), pelo.base, c.careta ? P.hueso : pelo.base, 1);
    pata(l, 21, 21 + d, 20, alza(d > 0), pelo.base, c.careta ? P.hueso : pelo.base, 1);
    const testa = c.careta ? BLANCO : (c.cabeza ?? pelo);
    parte(l, (t) => {
      pol(t, [[22, 14], [25, 11], [29, 11], [31, 14], [33, 17], [33, 19], [30, 20], [27, 18], [23, 18]], testa.base);
      volumen(t, testa.base, testa.luz, testa.sombra, 1);
      if (c.careta) repintar(t, BLANCO, pelo, (x, y) => x < 25 && y > 13);
      pol(t, [[30, 17], [33, 17], [33, 19], [30, 20]], c.hocico);
      t.punto(32, 18, P.linea);
    });
    l.rect(28, 14, 2, 2, P.linea);
    l.punto(28, 14, P.hueso);
    parte(l, (t) => { pol(t, [[19, 11], [25, 12], [25, 14], [21, 14]], (c.careta ? pelo : testa).base); t.rect(22, 12, 2, 1, P.rosado); });
    return l;
  };
}

/** Echada de costado, como la criolla caída: más honda y con las patas más cortas. */
function echada(clave: Clave, v: number, mocha: boolean): () => Lienzo {
  if (clave === 'criolla') return caida(v, !mocha);
  return () => {
    const l = new Lienzo(40, 32);
    const fina = !clave.startsWith('mestiza');
    const c = capa(clave, v);
    const pelo = c.fondo;
    l.sombra(1, 19, 38, 12);
    const estirada = (desde: Pt, hasta: Pt, color: number) =>
      parte(l, (t) => {
        t.linea(desde[0], desde[1], hasta[0], hasta[1], color, fina ? 4 : 3);
        t.rect(hasta[0] + 1, hasta[1] - 1, 3, 3, P.maderaHonda);
        t.punto(hasta[0] + 3, hasta[1] - 1, P.lineaSuave);
      });
    parte(l, (t) => { t.linea(5, 16, 3, 20, pelo.base, 2); t.linea(3, 20, 2, 24, pelo.sombra); t.rect(1, 25, 3, 4, c.careta ? P.hueso : P.maderaHonda); });
    estirada([11, 22], [18, 25], pelo.sombra);
    estirada([22, 22], [29, 25], pelo.sombra);
    // El tronco de pie, corrido hacia abajo hasta apoyarse.
    parte(l, (t) => {
      pol(t, TRONCO[fina ? 'fina' : 'mestiza'].map(([x, y]): Pt => [x, y + 2]), pelo.base);
      volumen(t, pelo.base, pelo.luz, pelo.sombra, pelo === NEGRO || pelo === RETINTO ? 1 : 3);
      for (const [a, donde] of c.manchas ?? []) repintar(t, pelo, a, donde === entreverado ? donde : (x, y) => donde(x, y - 2));
      if (c.careta) repintar(t, pelo, BLANCO, (x, y) => (x >= 21 && y <= 12) || (x >= 28 && y >= 19));
    });
    parte(l, (t) => t.elipse(11, 22, 4, 3, P.rosado));
    estirada([7, 23], [13, 28], c.careta ? P.hueso : pelo.base);
    estirada([19, 23], [25, 28], c.careta ? P.hueso : pelo.base);
    const testa = c.careta ? BLANCO : (c.cabeza ?? pelo);
    parte(l, (t) => {
      if (!mocha && !SIN_CUERNOS.includes(clave)) {
        t.linea(30, 17, 28, 15, P.calSombra, 2);
        t.punto(28, 14, P.tierraSombra);
        t.linea(33, 17, 35, 15, P.hueso, 2);
        t.punto(36, 14, P.tierraSombra);
      }
      pol(t, [[25, 16], [31, 16], [36, 19], [39, 24], [39, 28], [33, 29], [29, 25], [26, 23]], testa.base);
      volumen(t, testa.base, testa.luz, testa.sombra, 1);
      pol(t, [[35, 25], [39, 25], [39, 28], [34, 29]], c.hocico);
      t.punto(37, 27, P.linea);
      t.rect(32, 22, 3, 1, P.linea); // ojo cerrado
    });
    parte(l, (t) => { pol(t, [[24, 17], [29, 18], [28, 20], [25, 20]], (c.careta ? pelo : testa).base); t.rect(26, 18, 2, 1, P.rosado); });
    return l;
  };
}

const CLAVES: readonly Clave[] = ['criolla', ...RAZAS];
const PASOS = [0, 1, 2] as const;

function deClave(clave: Clave): Extra[] {
  const pelos = Array.from({ length: PELOS_DE[clave] }, (_, v) => v);
  // La criolla con cuernos ya está en el atlas; las mochas de nacimiento no necesitan versión descornada.
  const mochas = SIN_CUERNOS.includes(clave) ? [false] : clave === 'criolla' ? [true] : [false, true];
  return pelos.flatMap((v) => [
    ...mochas.flatMap((mocha) => {
      const m = mocha ? 'm' : '';
      return [
        ...PASOS.map((p) => ({ nombre: `vaca-${clave}-${v}${m}${p ? `-${p}` : ''}`, dibujar: adulta(clave, v, p, mocha) })),
        { nombre: `vaca-caida-${clave}-${v}${m}`, dibujar: echada(clave, v, mocha) },
      ];
    }),
    ...PASOS.map((p) => ({ nombre: `ternera-${clave}-${v}${p ? `-${p}` : ''}`, dibujar: ternera(clave, v, p) })),
  ]);
}

export const RAZAS10: Extra[] = [
  ...CLAVES.flatMap(deClave),
  ...[0, 1].map((v) => ({ nombre: `osamenta-mocha-${v}`, dibujar: osamenta(v, false) })),
];
