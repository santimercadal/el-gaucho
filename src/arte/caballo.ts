/** El caballo criollo, dibujado por código como los personajes. Puro: sirve en Node y en el navegador. */
import { Lienzo, azar, c } from './lienzo.ts';
import { P, TELAS } from './paleta.ts';
import { VISTAS, type Vista } from './personaje.ts';

export const CABALLO_AN = 56;
export const CABALLO_AL = 48;
/** Fila del suelo, como PIES en los personajes: lo más bajo del dibujo quieto es la fila de arriba. */
export const APOYO = 46;
export type Montura = 'pelo' | 'recado' | 'cargado';
export type Marcha = 'quieto' | 'paso1' | 'paso2' | 'galope1' | 'galope2' | 'galope3' | 'pasta' | 'corcovo1' | 'corcovo2';
export const MARCHAS: Marcha[] = ['quieto', 'paso1', 'paso2', 'galope1', 'galope2', 'galope3', 'pasta', 'corcovo1', 'corcovo2'];

type Pt = [number, number];
/** Punto de una pata: borde izquierdo, fila y ancho. */
type Nudo = [number, number, number];

// ───────────────────────── Pelajes ─────────────────────────

type Tres = [base: number, sombra: number, luz: number];
type Pelaje = {
  pelo: Tres; crin: Tres;
  /** De la rodilla para abajo. */
  cana: Tres;
  /** Cabeza, si es de otro color que el cuerpo. */
  cara?: Tres;
  morro: number; vaso: number;
};
const tres = (b: number, s: number, l: number): Tres => [c(b), c(s), c(l)];
const NEGRO = tres(0x44363f, 0x352a35, 0x604e5a);
const BLANCO = tres(0xeee4cf, 0xc9b99f, 0xfaf4e4);
const VASO = P.maderaHonda;
const HOCICO = c(0x4a3038);

// En el orden de PELAJES de sim/tipos.ts.
const TONOS: Pelaje[] = [
  { pelo: tres(0x6a3c2a, 0x4c2b27, 0x8a5234), crin: NEGRO, cana: NEGRO, morro: HOCICO, vaso: VASO }, // zaino
  { pelo: tres(0xbc6530, 0x8f4428, 0xdc8a48), crin: tres(0xd08a44, 0xa25a32, 0xecae64), cana: tres(0xa4542c, 0x7c3a26, 0xbc6530), morro: c(0x7a4034), vaso: VASO }, // alazán
  { pelo: tres(0xdcb466, 0xb0884a, 0xf2d68c), crin: NEGRO, cana: NEGRO, morro: c(0x5c4438), vaso: VASO }, // bayo
  { pelo: tres(0xac8658, 0x84623f, 0xc6a574), crin: NEGRO, cana: NEGRO, morro: c(0x54403a), vaso: VASO }, // gateado
  { pelo: tres(0x8c817c, 0x6a6064, 0xaca298), crin: NEGRO, cana: NEGRO, morro: c(0x46404a), vaso: VASO }, // lobuno
  { pelo: tres(0xc3c2c8, 0x96949f, 0xe4e3e6), crin: tres(0xe6e2dc, 0xb6b2b6, 0xf8f4ec), cana: tres(0x8c8894, 0x6c6874, 0xaaa7b0), morro: c(0x6a5c64), vaso: c(0x57505a) }, // tordillo
  { pelo: tres(0x5d6478, 0x46495c, 0x838a9c), crin: NEGRO, cana: NEGRO, cara: tres(0x42404e, 0x35323f, 0x595766), morro: c(0x322a36), vaso: VASO }, // moro
  { pelo: tres(0xbf8a80, 0x9a6660, 0xddb6aa), crin: tres(0x8c4a38, 0x6a3430, 0xaa6448), cana: tres(0x8c4a38, 0x6a3430, 0xaa6448), cara: tres(0x94503c, 0x703832, 0xb0684a), morro: c(0x5a3236), vaso: VASO }, // rosillo
  { pelo: tres(0x93482e, 0x6c3228, 0xb46440), crin: tres(0x553430, 0x40272c, 0x74483a), cana: BLANCO, morro: P.rosado, vaso: c(0x8a7460) }, // overo
  { pelo: tres(0x453641, 0x352936, 0x635060), crin: NEGRO, cana: BLANCO, morro: HOCICO, vaso: c(0x8a7460) }, // tobiano
];
const ZAINO = 0, GATEADO = 3, TORDILLO = 5, MORO = 6, ROSILLO = 7, OVERO = 8, TOBIANO = 9;

// Colores de trabajo: cada pieza se dibuja con ellos y después se pinta según el pelaje.
const [B, S, L, KB, KS, KL, MORRO, VASOK, OJO, BRILLO, OREJA, NARIZ] = Array.from({ length: 12 }, (_, i) => c(i + 1)) as [number, number, number, number, number, number, number, number, number, number, number, number];
type Zona = 'cuerpo' | 'cuello' | 'cabeza' | 'pata' | 'cana' | 'crin' | 'cola';

// ───────────────────────── Herramientas ─────────────────────────

function pol(l: Lienzo, pts: Pt[], color: number): void {
  const ys = pts.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    const cy = y + 0.5;
    const cortes: number[] = [];
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length]!;
      if (a[1] <= cy !== b[1] <= cy) cortes.push(a[0] + ((cy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    });
    cortes.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cortes.length; i += 2)
      for (let x = Math.ceil(cortes[i]! - 0.5); x + 0.5 <= cortes[i + 1]!; x++) l.punto(x, y, color);
  }
}
const lleno = (l: Lienzo, x: number, y: number) => l.leer(x, y) >>> 24 === 255;
/** Luz arriba a la izquierda, sombra abajo a la derecha. */
function volumen(l: Lienzo, ancho = 2): void {
  const cambios: [number, number, number][] = [];
  for (let y = 0; y < l.al; y++)
    for (let x = 0; x < l.an; x++) {
      if (l.leer(x, y) !== B) continue;
      if (!lleno(l, x, y + ancho) || !lleno(l, x + ancho, y)) cambios.push([x, y, S]);
      else if (!lleno(l, x, y - ancho) || !lleno(l, x - ancho, y)) cambios.push([x, y, L]);
    }
  for (const [x, y, q] of cambios) l.punto(x, y, q);
}
function raya(l: Lienzo, pts: Pt[], color: number, soloSobre = true): void {
  pts.slice(1).forEach((b, i) => {
    const a = pts[i]!;
    const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1);
    for (let k = 0; k <= n; k++) {
      const x = Math.round(a[0] + ((b[0] - a[0]) * k) / n);
      const y = Math.round(a[1] + ((b[1] - a[1]) * k) / n);
      if (!soloSobre || lleno(l, x, y)) l.punto(x, y, color);
    }
  });
}
function sello(l: Lienzo, filas: string[], x: number, y: number, col: Record<string, number>, espejo = false): void {
  filas.forEach((f, j) => {
    for (let i = 0; i < f.length; i++) {
      const k = f[i]!;
      if (k === '.') continue;
      const color = col[k];
      if (color === undefined) throw new Error(`Letra sin color: ${k}`);
      l.punto(x + i, y + j, color);
      if (espejo) l.punto(CABALLO_AN - 1 - x - i, y + j, color);
    }
  });
}
const LETRAS: Record<string, number> = { B, S, L, K: KB, k: KS, J: KL, M: MORRO, E: OJO, W: BRILLO, i: OREJA, n: NARIZ };

// ───────────────────────── Marcas ─────────────────────────

/** Dónde cae cada mancha: centro y radios, en píxeles del cuerpo parado. */
type Mancha = [number, number, number, number];
const OVERAS: Record<Vista, Mancha[]> = {
  costado: [[21, 33, 6, 6], [27, 30, 3, 4], [40, 30, 4, 6], [13, 28, 3, 3], [41, 19, 2.5, 3]],
  frente: [[21, 31, 4, 5], [32, 36, 5, 3], [36, 27, 2, 3]],
  espalda: [[20, 31, 4, 5], [34, 34, 4, 4], [28, 37, 3, 2]],
};
const TOBIANAS: Record<Vista, Mancha[]> = {
  costado: [[18, 23, 6, 11], [15, 31, 5, 4], [36, 22, 4.5, 13], [41, 29, 4, 5]],
  frente: [[20, 26, 5, 7], [34, 33, 6, 6], [31, 23, 3, 4]],
  espalda: [[21, 27, 6, 6], [35, 33, 5, 7], [28, 16, 3, 5]],
};
const dentro = (ms: Mancha[], x: number, y: number): boolean =>
  ms.some(([cx, cy, rx, ry]) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 0.8 + azar(x >> 1, y >> 1, 11) * 0.45);

const de = (t: Tres, q: number): number => t[q === S || q === KS ? 1 : q === L || q === KL ? 2 : 0];

/** El color final de un píxel de trabajo. 'y' viene sin el balanceo de la marcha: las manchas no resbalan. */
function pintar(p: number, vista: Vista, zona: Zona, q: number, x: number, y: number): number {
  const t = TONOS[p]!;
  if (q === MORRO) return t.morro;
  if (q === NARIZ) return P.linea;
  if (q === OJO) return P.linea;
  if (q === BRILLO) return P.hueso;
  if (q === VASOK) return t.vaso;
  if (q === OREJA) return de(p === OVERO || p === TOBIANO ? BLANCO : t.cara ?? t.pelo, S);
  const esCrin = q === KB || q === KS || q === KL;
  if (zona === 'crin' || zona === 'cola' || esCrin) {
    // El tobiano tiene la cola de dos colores.
    if (p === TOBIANO && zona === 'cola' && y >= 33) return de(BLANCO, q);
    if (p === TOBIANO && zona === 'crin' && dentro(TOBIANAS[vista], x, y)) return de(BLANCO, q);
    return de(t.crin, q);
  }
  if (zona === 'cana') {
    if (p === GATEADO && y <= 39 && y % 2 === 0) return t.pelo[1]; // cebraduras
    return de(t.cana, q);
  }
  if (zona === 'pata' && p === GATEADO && y >= 34 && y % 2 === 1) return NEGRO[0];
  if (zona === 'cabeza') return de(t.cara ?? t.pelo, q);
  if (p === OVERO && dentro(OVERAS[vista], x, y)) return de(BLANCO, q);
  if (p === TOBIANO && dentro(TOBIANAS[vista], x, y)) return de(BLANCO, q);
  if (p === TORDILLO && q !== S) {
    // Rodado: ruedas claras sobre fondo más oscuro, en damero corrido.
    const fila = Math.floor(y / 4);
    const u = (x + (fila & 1) * 3) % 6;
    const v = y % 4;
    if ((v === 1 || v === 2) && (u === 2 || u === 3)) return t.pelo[2];
    if (((v === 0 || v === 3) && (u === 2 || u === 3)) || ((v === 1 || v === 2) && (u === 1 || u === 4))) return t.pelo[1];
  }
  // Pelos mezclados: trazos de dos píxeles, desparejos. Debajo de la panza el pelo es entero.
  if ((p === ROSILLO || p === MORO) && y < 33) {
    const n = azar((x + (y & 1)) >> 1, y, 5);
    if (n > 0.81) return p === MORO ? de(t.pelo, L) : q === S ? t.pelo[0] : BLANCO[1];
    if (n < 0.08) return p === MORO ? NEGRO[0] : t.cara![q === S ? 1 : 0];
  }
  return de(t.pelo, q);
}

// ───────────────────────── Cuadro en capas ─────────────────────────

type Curva = (x: number) => number;
class Cuadro {
  readonly todo = new Lienzo(CABALLO_AN, CABALLO_AL);
  readonly adelante = new Lienzo(CABALLO_AN, CABALLO_AL);
  readonly pelaje: number;
  readonly vista: Vista;
  readonly dy: Curva;
  constructor(pelaje: number, vista: Vista, dy: Curva) {
    this.pelaje = pelaje;
    this.vista = vista;
    this.dy = dy;
  }
  /** Una pieza con su contorno. 'delante': además va por encima del jinete (lo que diga el filtro). */
  pieza(zona: Zona, fn: (t: Lienzo) => void, delante?: boolean | ((x: number, y: number) => boolean)): void {
    const t = new Lienzo(CABALLO_AN, CABALLO_AL);
    fn(t);
    for (let y = 0; y < t.al; y++)
      for (let x = 0; x < t.an; x++) {
        const q = t.leer(x, y);
        if ((q & 0xffffff) > 0 && (q & 0xffffff) <= 12) t.punto(x, y, pintar(this.pelaje, this.vista, zona, q, x, y - this.dy(x)));
      }
    t.contorno(P.linea);
    this.todo.pegar(t, 0, 0);
    // Lo que va adelante tapa lo que esta pieza tape; lo demás que venga encima también lo tapa a él.
    for (let y = 0; y < t.al; y++)
      for (let x = 0; x < t.an; x++) {
        if (!t.leer(x, y)) continue;
        const va = typeof delante === 'function' ? delante(x, y) : delante;
        if (va || this.adelante.leer(x, y)) this.adelante.punto(x, y, t.leer(x, y));
      }
  }
}

/** Pata: tramos entre nudos, de arriba abajo; desde 'rodilla' es caña. El último nudo es el vaso. */
function pata(k: Cuadro, nudos: Nudo[], rodilla: number, lejos: boolean, vasoAn = 4): void {
  const tramo = (t: Lienzo, i: number) => {
    const a = nudos[i]!;
    const b = nudos[i + 1]!;
    const n = Math.max(Math.abs(b[1] - a[1]), Math.abs(b[0] - a[0]), 1);
    for (let j = 0; j <= n; j++) {
      const f = j / n;
      const x = Math.round(a[0] + (b[0] - a[0]) * f);
      const y = Math.round(a[1] + (b[1] - a[1]) * f);
      const w = Math.round(a[2] + (b[2] - a[2]) * f);
      t.rect(x, y, w, 1, lejos ? S : B);
      if (!lejos) { t.punto(x, y, L); if (w > 2) t.punto(x + w - 1, y, S); }
    }
  };
  const fin = nudos[nudos.length - 1]!;
  const vaso = (t: Lienzo) => {
    t.rect(fin[0] - 1, fin[1], vasoAn, 2, VASOK);
    t.rect(fin[0] - 1, fin[1], vasoAn - 1, 1, VASOK);
  };
  const alto = new Lienzo(CABALLO_AN, CABALLO_AL);
  for (let i = 0; i < rodilla; i++) tramo(alto, i);
  // Caña y muslo van en una sola silueta, pintados cada uno como lo suyo.
  k.pieza('pata', (t) => t.pegar(alto, 0, 0));
  const bajo = new Lienzo(CABALLO_AN, CABALLO_AL);
  for (let i = rodilla; i < nudos.length - 1; i++) tramo(bajo, i);
  vaso(bajo);
  k.pieza('cana', (t) => t.pegar(bajo, 0, 0));
  // Sin línea en la juntura.
  for (let x = 0; x < CABALLO_AN; x++) {
    const y = nudos[rodilla]![1];
    if (lleno(alto, x, y - 1) && lleno(bajo, x, y)) {
      const arriba = k.todo.leer(x, y - 2);
      if (k.todo.leer(x, y - 1) === P.linea && arriba !== P.linea) k.todo.punto(x, y - 1, arriba);
    }
  }
}

// ───────────────────────── De costado ─────────────────────────

/** Cabeza de perfil mirando a la derecha, con las orejas. Se apoya en la nuca: (3, 4) del dibujo. */
const CABEZA_C = [
  '...B..B.......',
  '...BL.BL......',
  '...BiBBiB.....',
  '..KKBKKBBB....',
  '.KKKBBKKBBB...',
  '.KKBBBBWEBBB..',
  '..KBBBBEEBBBB.',
  '..BBBBBBBBBBB.',
  '..SBBBBBSSBBBB',
  '...SBBBS..SBBB',
  '....SSS...MBMM',
  '..........MMnM',
  '...........MMM',
];
/** La cabeza gacha, casi a plomo: para pastar y para corcovear. */
const CABEZA_G = [
  '.B..B.....',
  '.BL.BL....',
  '.BiBBiB...',
  'KKBBKBBB..',
  'KKKBBBBBB.',
  '.KBBBWEBB.',
  '.BBBBEEBB.',
  '.BBBBBBBBB',
  '.SBBBBBBBB',
  '..SBBBBBBB',
  '...SSSBBBB',
  '......SBBB',
  '......MBMM',
  '......MMnM',
  '.......MM.',
];

type PoseC = {
  /** Balanceo del cuerpo atrás y adelante, y cuánto se arquea el lomo. */
  atras: number; adelante: number; arco?: number;
  cabeza: Pt; gacha?: boolean;
  /** Manos y patas: primero la de allá, después la de acá. */
  manos: [Nudo[], Nudo[]]; patas: [Nudo[], Nudo[]];
  cola: 'cae' | 'vuela' | 'alta';
};
// Parado. Las de allá, corridas un poco hacia adelante.
const MANO: Nudo[] = [[34, 29, 7], [36, 34, 4], [36, 37, 4], [37, 39, 2], [37, 42, 2], [37, 43, 3]];
const PATA: Nudo[] = [[10, 26, 8], [10, 33, 5], [9, 36, 4], [11, 39, 2], [11, 42, 2], [11, 43, 3]];
const mover = (ns: Nudo[], dx: number): Nudo[] => ns.map(([x, y, w]) => [x + dx, y, w]);

const POSES: Record<Marcha, PoseC> = {
  quieto: { atras: 0, adelante: 0, cabeza: [40, 8], manos: [mover(MANO, -5), MANO], patas: [mover(PATA, 6), PATA], cola: 'cae' },
  paso1: {
    atras: 0, adelante: 0, cabeza: [40, 9], cola: 'cae',
    manos: [[[30, 29, 5], [30, 34, 4], [29, 37, 3], [28, 39, 2], [27, 42, 2], [27, 43, 3]], [[35, 29, 7], [39, 34, 4], [41, 36, 4], [42, 38, 2], [42, 40, 2], [42, 41, 3]]],
    patas: [[[16, 28, 6], [18, 33, 4], [19, 35, 4], [20, 37, 2], [20, 40, 2], [21, 41, 3]], [[9, 26, 8], [8, 33, 5], [6, 36, 4], [7, 39, 2], [7, 42, 2], [7, 43, 3]]],
  },
  paso2: {
    atras: 0, adelante: 0, cabeza: [40, 8], cola: 'cae',
    manos: [[[31, 29, 5], [34, 34, 4], [36, 36, 3], [37, 38, 2], [37, 40, 2], [37, 41, 3]], [[34, 29, 7], [34, 34, 4], [33, 37, 4], [33, 39, 2], [32, 42, 2], [32, 43, 3]]],
    patas: [[[14, 28, 6], [13, 33, 4], [11, 35, 4], [13, 39, 2], [13, 42, 2], [13, 43, 3]], [[11, 26, 8], [13, 32, 5], [14, 35, 4], [17, 38, 2], [17, 40, 2], [17, 41, 3]]],
  },
  // Impulso: empuja con las patas y levanta las manos.
  galope1: {
    atras: 1, adelante: -3, cabeza: [40, 5], cola: 'vuela',
    manos: [[[32, 25, 5], [37, 30, 4], [42, 30, 3], [42, 33, 2], [40, 36, 2]], [[35, 24, 7], [42, 30, 4], [46, 31, 4], [46, 34, 2], [43, 37, 2], [43, 38, 3]]],
    patas: [[[14, 27, 7], [17, 33, 4], [15, 36, 4], [15, 39, 2], [17, 42, 2], [18, 43, 3]], [[9, 27, 8], [12, 33, 5], [9, 37, 4], [10, 39, 2], [12, 42, 2], [13, 43, 3]]],
  },
  // En el aire, estirado a todo lo largo.
  galope2: {
    atras: -1, adelante: 0, cabeza: [41, 11], cola: 'vuela',
    manos: [[[33, 28, 5], [39, 31, 4], [43, 33, 3], [46, 35, 2], [49, 36, 2], [49, 37, 3]], [[34, 29, 7], [39, 34, 4], [42, 37, 3], [45, 39, 2], [47, 41, 2], [48, 42, 3]]],
    patas: [[[12, 26, 6], [9, 31, 4], [6, 33, 3], [4, 36, 2], [3, 38, 2], [2, 39, 3]], [[10, 25, 8], [9, 31, 5], [8, 34, 4], [7, 37, 2], [6, 40, 2], [6, 41, 3]]],
  },
  // Recogido: las cuatro bajo la panza.
  galope3: {
    atras: -1, adelante: -2, arco: 1, cabeza: [40, 7], cola: 'vuela',
    manos: [[[33, 27, 5], [35, 32, 4], [36, 35, 3], [34, 36, 2], [31, 36, 2], [30, 36, 3]], [[34, 27, 7], [37, 33, 4], [38, 36, 4], [36, 38, 2], [33, 38, 2], [32, 39, 3]]],
    patas: [[[15, 27, 6], [20, 32, 4], [20, 34, 4], [23, 36, 2], [26, 38, 2], [27, 39, 3]], [[11, 26, 8], [16, 32, 5], [15, 35, 4], [18, 38, 2], [21, 40, 2], [22, 41, 3]]],
  },
  pasta: {
    atras: 0, adelante: 1, cabeza: [44, 29], gacha: true, cola: 'cae',
    manos: [[[31, 30, 5], [31, 34, 4], [31, 37, 3], [31, 39, 2], [31, 42, 2], [31, 43, 3]], [[34, 30, 7], [37, 34, 4], [37, 37, 4], [38, 39, 2], [38, 42, 2], [38, 43, 3]]],
    patas: [mover(PATA, 6), PATA],
  },
  // Corcovo: tira las patas para atrás, la cabeza entre las manos.
  corcovo1: {
    atras: -6, adelante: 3, arco: 3, cabeza: [42, 27], gacha: true, cola: 'alta',
    manos: [[[31, 31, 5], [31, 35, 4], [31, 37, 3], [31, 39, 2], [30, 42, 2], [30, 43, 3]], [[34, 31, 7], [36, 35, 4], [36, 37, 4], [36, 39, 2], [36, 42, 2], [36, 43, 3]]],
    patas: [[[12, 21, 6], [9, 27, 4], [7, 29, 3], [6, 31, 2], [5, 33, 2], [5, 34, 3]], [[10, 20, 8], [6, 25, 5], [4, 28, 4], [3, 27, 2], [2, 25, 2], [2, 24, 3]]],
  },
  // Corcovo: se para de manos.
  corcovo2: {
    atras: 2, adelante: -5, arco: 1, cabeza: [40, 2], cola: 'alta',
    manos: [[[32, 22, 5], [37, 26, 4], [41, 26, 3], [42, 29, 2], [40, 32, 2]], [[35, 22, 7], [41, 28, 4], [45, 28, 4], [46, 31, 2], [44, 35, 2], [44, 36, 3]]],
    patas: [[[15, 29, 7], [17, 34, 4], [14, 37, 4], [16, 40, 2], [17, 42, 2], [18, 43, 3]], [[10, 28, 8], [12, 34, 5], [8, 37, 4], [10, 40, 2], [11, 42, 2], [12, 43, 3]]],
  },
};

const curva = (atras: number, adelante: number, arco = 0): Curva => (x) => {
  const f = Math.max(0, Math.min(1, (x - 12) / 26));
  return Math.round(atras + (adelante - atras) * f - arco * Math.sin(Math.PI * f));
};

function costado(k: Cuadro, pose: PoseC, montura: Montura): void {
  const { dy } = k;
  const doblar = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x, y + dy(x)]);
  const [hx, hy] = pose.cabeza;

  pata(k, pose.manos[0], 3, true);
  pata(k, pose.patas[0], 3, true);

  // Cola tupida, hasta abajo del garrón
  const r = dy(9);
  const COLAS: Record<PoseC['cola'], Pt[]> = {
    cae: [[12, 21], [8, 22], [5, 25], [3, 30], [2, 37], [3, 41], [5, 39], [6, 42], [8, 38], [9, 33], [10, 28], [12, 25]],
    vuela: [[12, 21], [7, 19], [3, 20], [1, 24], [1, 36], [3, 31], [4, 35], [5, 29], [7, 32], [8, 26], [12, 26]],
    alta: [[12, 21], [9, 17], [5, 16], [2, 18], [1, 23], [2, 29], [4, 26], [5, 30], [6, 23], [8, 22], [11, 26]],
  };
  k.pieza('cola', (t) => {
    pol(t, COLAS[pose.cola].map(([x, y]) => [x, y + r]), KB);
    if (pose.cola === 'cae') {
      raya(t, [[8, 24 + r], [6, 28 + r], [5, 35 + r]], KL);
      raya(t, [[9, 27 + r], [7, 33 + r], [7, 38 + r]], KS);
    } else {
      raya(t, [[10, 22 + r], [6, 22 + r], [3, 26 + r]], KL);
      raya(t, [[9, 24 + r], [6, 25 + r], [4, 28 + r]], KS);
    }
  });

  // Cuerpo y cuello en una silueta; la cabeza, aparte.
  const gacha = !!pose.gacha;
  const nuca: Pt = [hx + 3, hy + (gacha ? 2 : 3)];
  const garganta: Pt = gacha ? [hx + 1, hy + 10] : [hx + 4, hy + 9];
  const medio = (a: Pt, b: Pt, dx: number, ddy: number): Pt => [(a[0] + b[0]) / 2 + dx, (a[1] + b[1]) / 2 + ddy];
  const cruz: Pt = [32, 23 + dy(32)];
  const pecho: Pt = [43, 29 + dy(42)];
  const cresta = medio(cruz, nuca, gacha ? 1 : -2, -2);
  const cuello: Pt[] = [cruz, cresta, nuca, [nuca[0] + 3, nuca[1] + 1], garganta, medio(garganta, pecho, gacha ? -1 : 0, gacha ? 1 : 0), pecho, [38, 32 + dy(38)]];
  const tronco: Pt[] = doblar([[9, 25], [10, 23], [13, 21], [17, 21], [21, 23], [25, 24], [29, 24], [33, 22], [37, 23], [41, 25], [43, 28], [42, 32], [39, 34], [34, 35], [28, 36], [22, 34], [17, 33], [12, 33], [9, 30]]);
  k.pieza('cuerpo', (t) => {
    pol(t, tronco, B);
    pol(t, cuello, B);
    volumen(t, 2);
    // Encuentro, paleta y anca
    raya(t, doblar([[35, 24], [37, 27], [36, 31], [34, 33]]), S);
    raya(t, doblar([[16, 24], [18, 27], [17, 30], [14, 32]]), S);
    raya(t, doblar([[11, 24], [14, 23]]), L);
    // La raya de mula del gateado
    if (k.pelaje === GATEADO)
      for (let x = 9; x <= 33; x++)
        for (let y = 0; y < CABALLO_AL; y++)
          if (t.leer(x, y)) { t.punto(x, y, KB); t.punto(x, y + 1, KB); break; }
  });

  // Las patas de acá nacen del cuerpo: se borra la línea que quedaría cruzando el anca y la paleta.
  const sinPatas = new Lienzo(CABALLO_AN, CABALLO_AL).pegar(k.todo, 0, 0);
  pata(k, pose.patas[1], 3, false);
  pata(k, pose.manos[1], 3, false);
  const pelo = (x: number, y: number) => lleno(sinPatas, x, y) && sinPatas.leer(x, y) !== P.linea;
  for (let x = 0; x < CABALLO_AN; x++)
    for (let y = 0; y < 33 + dy(x); y++)
      if (k.todo.leer(x, y) === P.linea && pelo(x, y) && pelo(x - 1, y) && pelo(x + 1, y) && pelo(x, y - 1) && pelo(x, y + 1)) k.todo.punto(x, y, sinPatas.leer(x, y));

  if (montura !== 'pelo') recadoCostado(k, montura, hx, hy, gacha);

  k.pieza('cabeza', (t) => {
    sello(t, gacha ? CABEZA_G : CABEZA_C, hx, hy, LETRAS);
    // Lucero en el tobiano, lista en el overo
    if (k.pelaje === TOBIANO) sello(t, ['WW', '.W'], hx + (gacha ? 3 : 7), hy + 4, { W: BRILLO });
    if (k.pelaje === OVERO)
      for (let i = 0; i < 7; i++) {
        const x = gacha ? hx + 7 + (i >> 1) : hx + 9 + i;
        const y = gacha ? hy + 4 + i + (i >> 2) : hy + 4 + i;
        for (const q of [x, x + 1]) if (lleno(t, q, y) && t.leer(q, y) !== MORRO) t.punto(q, y, BRILLO);
      }
  });
  // Crin tupida que cae del cogote, con mechones
  const enCrin = (f: number): Pt => {
    const [a, b] = f < 0.5 ? [nuca, cresta] : [cresta, cruz];
    const u = f < 0.5 ? f * 2 : f * 2 - 1;
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  };
  k.pieza('crin', (t) => {
    const arriba = [0, 0.25, 0.5, 0.75, 1].map((f): Pt => { const [x, y] = enCrin(f); return [x - (gacha ? -1 : 1), y - 1]; });
    const caida: Pt[] = ([[1, 2], [0.8, 5], [0.68, 2], [0.54, 5], [0.4, 2], [0.26, 4], [0.12, 2], [0, 3]] as Pt[]).map(([f, h]) => {
      const [x, y] = enCrin(f);
      return [x + (gacha ? -1 : 2), y + (gacha ? h - 1 : h)];
    });
    pol(t, [...arriba, ...caida], KB);
    raya(t, [0, 0.33, 0.66, 1].map((f): Pt => { const [x, y] = enCrin(f); return [Math.round(x), Math.round(y) + 1]; }), KL);
    raya(t, [0.15, 0.5, 0.85].map((f): Pt => { const [x, y] = enCrin(f); return [Math.round(x) + 1, Math.round(y) + 2]; }), KS);
  });
}

// ───────────────────────── Recado ─────────────────────────

const CUERO: Tres = [P.maderaSombra, P.maderaHonda, P.madera];
const tela = (i: number): Tres => [TELAS[i]!.base, TELAS[i]!.sombra, TELAS[i]!.luz];
const MANDIL = tela(1);
const MALETA: Tres = [P.paja, P.pajaSombra, P.pajaLuz];
const LANA: Tres = [P.cal, P.calSombra, P.hueso];

function paño(k: Cuadro, pts: Pt[], [base, sombra, luz]: Tres, extra?: (t: Lienzo) => void, delante?: boolean | ((x: number, y: number) => boolean)): void {
  k.pieza('cuerpo', (t) => {
    pol(t, pts, base);
    for (let y = 0; y < t.al; y++)
      for (let x = 0; x < t.an; x++) {
        if (t.leer(x, y) !== base) continue;
        if (!t.leer(x, y - 1)) t.punto(x, y, luz);
        else if (!t.leer(x, y + 1) || !t.leer(x + 1, y)) t.punto(x, y, sombra);
      }
    extra?.(t);
  }, delante);
}

function recadoCostado(k: Cuadro, montura: Montura, hx: number, hy: number, gacha: boolean): void {
  const { dy, todo } = k;
  const doblar = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x, y + dy(x)]);
  // Cincha
  paño(k, doblar([[29, 28], [32, 28], [33, 36], [30, 36]]), CUERO);
  // Carona de cuero y mandil tejido
  paño(k, doblar([[20, 22], [34, 21], [35, 31], [20, 31]]), CUERO);
  paño(k, doblar([[21, 21], [33, 20], [33, 29], [21, 29]]), MANDIL, (t) => {
    for (let x = 22; x < 33; x++) { const y = 27 + dy(x); if (lleno(t, x, y)) t.punto(x, y, x % 3 === 0 ? MANDIL[1] : P.hueso); }
  });
  // Cojinillo de cuero de oveja
  paño(k, doblar([[21, 22], [23, 20], [26, 21], [29, 20], [32, 21], [34, 22], [33, 25], [31, 24], [29, 26], [27, 24], [25, 26], [23, 24], [21, 25]]), LANA);
  // Sobrecincha
  for (let y = 25; y <= 31; y++) todo.punto(31, y + dy(31), P.maderaHonda);
  // Estribera y estribo
  const e = dy(27);
  todo.rect(29, 25 + e, 1, 5, P.maderaHonda);
  todo.rect(28, 30 + e, 3, 1, P.piedraLuz);
  todo.rect(27, 31 + e, 1, 2, P.piedra);
  todo.rect(31, 31 + e, 1, 2, P.piedraSombra);
  todo.rect(28, 32 + e, 3, 1, P.piedraLuz);

  if (montura === 'cargado') {
    paño(k, doblar([[11, 20], [13, 17], [19, 17], [21, 20], [20, 23], [12, 23]]), tela(3), (t) => {
      for (const x of [13, 18]) for (let y = 0; y < CABALLO_AL; y++) if (lleno(t, x, y)) t.punto(x, y, P.cal);
    });
    paño(k, doblar([[11, 24], [20, 23], [21, 31], [19, 33], [12, 33], [10, 30]]), MALETA, (t) => {
      raya(t, doblar([[12, 26], [19, 25]]), P.maderaSombra);
      for (const x of [13, 18]) raya(t, doblar([[x, 23], [x, 27]]), P.maderaHonda);
    });
  }
  // Cabezada y riendas hasta la mano del jinete
  const boca: Pt = gacha ? [hx + 7, hy + 12] : [hx + 11, hy + 10];
  const mano: Pt = [33, 21 + dy(28)];
  raya(todo, [boca, [(boca[0] + mano[0]) / 2, Math.min(CABALLO_AL - 4, Math.max(boca[1], mano[1]) + 3)].map(Math.round) as Pt, mano], P.maderaHonda, false);
}

// ───────────────────────── De frente y de espalda ─────────────────────────

/** Media cabeza de frente; se espeja. La columna de la derecha cae en el medio. */
const CABEZA_F = [
  '.B....',
  '.BL...',
  '.BiB.K',
  '.BiBKK',
  '..BBKK',
  '.BBBBK',
  'BBBBBK',
  'BWEBBL',
  '.EEBBL',
  '..BBBL',
  '..SBBL',
  '..SBBL',
  '..SBBL',
  '..SBBB',
  '..MMMM',
  '.MnMMM',
  '.MMMMM',
  '..MMMM',
];
/** La nuca vista de atrás, con las orejas. */
const NUCA = [
  '.B....',
  '.BL...',
  '.BiBBK',
  '..BBBK',
  '..BBBK',
  '...BBK',
];

/** Cuánto sube el cuerpo, cabeza, y alzada de la pata izquierda y derecha (manos y patas). */
type PoseF = { cuerpo: number; cabeza: number; manos: Pt; patas: Pt };
const FRENTES: Record<Marcha, PoseF> = {
  quieto: { cuerpo: 0, cabeza: 0, manos: [0, 0], patas: [0, 0] },
  paso1: { cuerpo: 0, cabeza: 1, manos: [3, 0], patas: [0, 2] },
  paso2: { cuerpo: 0, cabeza: 1, manos: [0, 3], patas: [2, 0] },
  galope1: { cuerpo: -2, cabeza: -2, manos: [6, 4], patas: [0, 0] },
  galope2: { cuerpo: 0, cabeza: 1, manos: [0, 3], patas: [4, 3] },
  galope3: { cuerpo: -3, cabeza: -2, manos: [5, 6], patas: [4, 5] },
  pasta: { cuerpo: 0, cabeza: 9, manos: [0, 0], patas: [0, 0] },
  corcovo1: { cuerpo: -2, cabeza: 7, manos: [0, 0], patas: [6, 6] },
  corcovo2: { cuerpo: -4, cabeza: -5, manos: [8, 9], patas: [0, 0] },
};

/** Una pata vista de frente o de atrás. 'x' es la columna izquierda de la caña. */
function pataF(k: Cuadro, x: number, piso: number, alza: number, arriba: number, lejos: boolean, haciaAfuera: number): void {
  const vaso = piso - alza;
  // Levantada se dobla: la rodilla sale un poco y el vaso queda corrido.
  const d = alza >= 3 && !lejos ? haciaAfuera : 0;
  const rodilla = Math.round((arriba + vaso) / 2) - (alza >= 5 ? 1 : 0);
  pata(k, [[haciaAfuera < 0 ? x - 1 : x, arriba, 4], [x + d, rodilla - 1, 4], [x + d, rodilla, 3], [x, vaso - 2, 3], [x, vaso, 3]], 2, lejos, 5);
}

function frente(k: Cuadro, pose: PoseF, montura: Montura): void {
  const { cuerpo: d } = pose;
  pataF(k, 19, 41, pose.patas[0], 29 + d, true, -1);
  pataF(k, 34, 41, pose.patas[1], 29 + d, true, 1);
  // Barril
  k.pieza('cuerpo', (t) => { t.elipse(18, 20 + d, 20, 15, B); volumen(t, 3); });
  if (montura !== 'pelo') {
    paño(k, [[19, 23 + d], [23, 20 + d], [33, 20 + d], [37, 23 + d], [39, 30 + d], [35, 31 + d], [28, 27 + d], [21, 31 + d], [17, 30 + d]], MANDIL, (t) => {
      raya(t, [[18, 29 + d], [22, 29 + d]], P.hueso);
      raya(t, [[33, 29 + d], [38, 29 + d]], P.hueso);
    });
    paño(k, [[20, 22 + d], [23, 19 + d], [33, 19 + d], [36, 22 + d], [34, 25 + d], [28, 22 + d], [22, 25 + d]], LANA);
    if (montura === 'cargado') {
      paño(k, [[14, 25 + d], [19, 24 + d], [20, 33 + d], [18, 35 + d], [14, 34 + d]], MALETA, (t) => raya(t, [[14, 27 + d], [20, 27 + d]], P.maderaSombra));
      paño(k, [[37, 24 + d], [42, 25 + d], [42, 34 + d], [38, 35 + d], [36, 33 + d]], MALETA, (t) => raya(t, [[36, 27 + d], [42, 27 + d]], P.maderaSombra));
    }
  }
  pataF(k, 22, 43, pose.manos[0], 33 + d, false, -1);
  pataF(k, 31, 43, pose.manos[1], 33 + d, false, 1);
  // Pecho
  k.pieza('cuerpo', (t) => {
    t.elipse(20, 25 + d, 16, 12, B);
    volumen(t, 2);
    raya(t, [[27, 32 + d], [27, 36 + d]], S);
    raya(t, [[28, 32 + d], [28, 36 + d]], S);
  });
  const h = 16 + d + pose.cabeza;
  // Cuello: de la cabeza al pecho
  k.pieza('cuello', (t) => {
    // En sombra, para que la cara se recorte.
    pol(t, [[25, h + 4], [31, h + 4], [34, Math.max(h + 9, 28 + d)], [34, 31 + d], [22, 31 + d], [22, Math.max(h + 9, 28 + d)]], S);
  }, true);
  // Crin que cae a un lado
  k.pieza('crin', (t) => {
    pol(t, [[26, h + 3], [23, h + 6], [21, h + 10], [20, h + 16], [22, h + 14], [23, h + 17], [25, h + 12], [26, h + 8]], KB);
    raya(t, [[23, h + 8], [22, h + 11], [21, h + 14]], KL);
  }, true);
  k.pieza('cabeza', (t) => {
    sello(t, CABEZA_F, 22, h, LETRAS, true);
    if (k.pelaje === OVERO) for (let y = h + 6; y <= h + 12; y++) t.rect(27, y, 2, 1, BRILLO);
    if (k.pelaje === TOBIANO) sello(t, ['WWWW', '.WW.'], 26, h + 6, { W: BRILLO });
  }, true);
  if (montura !== 'pelo') {
    // Frentera y bozal
    for (let x = 24; x <= 31; x++) for (const y of [h + 13]) if (lleno(k.todo, x, y)) { k.todo.punto(x, y, P.maderaHonda); k.adelante.punto(x, y, P.maderaHonda); }
  }
}

function espalda(k: Cuadro, pose: PoseF, montura: Montura): void {
  const { cuerpo: d } = pose;
  // Manos, del lado de allá
  pataF(k, 20, 41, pose.manos[0], 29 + d, true, -1);
  pataF(k, 33, 41, pose.manos[1], 29 + d, true, 1);
  // Cuello y nuca, más lejos; pastando quedan tapados
  const h = 11 + d + pose.cabeza;
  if (pose.cabeza < 6) {
    k.pieza('cuello', (t) => { pol(t, [[25, h + 3], [31, h + 3], [34, 25 + d], [22, 25 + d]], B); volumen(t, 2); });
    k.pieza('cabeza', (t) => sello(t, NUCA, 22, h, LETRAS, true));
    k.pieza('crin', (t) => {
      pol(t, [[27, h + 3], [29, h + 3], [30, h + 7], [31, h + 10], [29, h + 9], [30, h + 12], [27, h + 10], [26, h + 6]], KB);
      raya(t, [[28, h + 4], [28, h + 9]], KL);
    });
  }
  k.pieza('cuerpo', (t) => { t.elipse(19, 21 + d, 18, 13, B); volumen(t, 2); });
  if (montura !== 'pelo') {
    paño(k, [[20, 23 + d], [23, 20 + d], [33, 20 + d], [36, 23 + d], [39, 31 + d], [34, 31 + d], [33, 25 + d], [23, 25 + d], [22, 31 + d], [17, 31 + d]], MANDIL, (t) => {
      raya(t, [[17, 29 + d], [22, 29 + d]], P.hueso);
      raya(t, [[34, 29 + d], [39, 29 + d]], P.hueso);
    });
    paño(k, [[20, 23 + d], [23, 20 + d], [33, 20 + d], [36, 23 + d], [34, 26 + d], [22, 26 + d]], LANA);
  }
  pataF(k, 21, 43, pose.patas[0], 31 + d, false, -1);
  pataF(k, 32, 43, pose.patas[1], 31 + d, false, 1);
  // Grupa: los dos cuartos. Encima del jinete va solo el medio, para no comerle las piernas.
  k.pieza('cuerpo', (t) => {
    t.elipse(19, 23 + d, 10, 14, B);
    t.elipse(27, 23 + d, 10, 14, B);
    t.rect(23, 23 + d, 10, 11, B);
    volumen(t, 2);
    raya(t, [[27, 24 + d], [27, 35 + d]], S);
    if (k.pelaje === GATEADO) t.rect(27, 23 + d, 2, 8, KB);
  }, (x) => x >= 22 && x <= 33);
  // La cola del recado queda entre el jinete y la grupa.
  if (montura === 'recado')
    paño(k, [[22, 21 + d], [34, 21 + d], [36, 26 + d], [33, 25 + d], [31, 26 + d], [28, 25 + d], [25, 26 + d], [23, 25 + d], [20, 26 + d]], LANA, (t) => {
      for (let x = 21; x <= 35; x++) if (lleno(t, x, 23 + d)) t.punto(x, 23 + d, MANDIL[0]);
    }, true);
  if (montura === 'cargado') {
    paño(k, [[14, 25 + d], [20, 24 + d], [20, 33 + d], [18, 35 + d], [14, 34 + d]], MALETA, (t) => raya(t, [[14, 27 + d], [20, 27 + d]], P.maderaSombra));
    paño(k, [[36, 24 + d], [42, 25 + d], [42, 34 + d], [38, 35 + d], [36, 33 + d]], MALETA, (t) => raya(t, [[36, 27 + d], [42, 27 + d]], P.maderaSombra));
    paño(k, [[21, 22 + d], [23, 20 + d], [33, 20 + d], [35, 22 + d], [34, 25 + d], [22, 25 + d]], tela(3), (t) => {
      for (const x of [23, 32]) for (let y = 0; y < CABALLO_AL; y++) if (lleno(t, x, y)) t.punto(x, y, P.cal);
    }, true);
  }
  // Cola larga, por el medio
  const vuela = pose.patas[0] >= 4;
  k.pieza('cola', (t) => {
    pol(t, vuela
      ? [[27, 24 + d], [29, 24 + d], [30, 28 + d], [35, 36 + d], [32, 35 + d], [32, 38 + d], [29, 35 + d], [28, 38 + d], [25, 33 + d], [26, 27 + d]]
      : [[27, 24 + d], [29, 24 + d], [30, 28 + d], [32, 33 + d], [32, 38 + d], [30, 43 + d], [29, 40 + d], [28, 44 + d], [26, 41 + d], [25, 42 + d], [24, 36 + d], [26, 28 + d]], KB);
    raya(t, [[27, 27 + d], [26, 33 + d], [26, 39 + d]], KL);
    raya(t, [[29, 29 + d], [30, 34 + d], [30, 39 + d]], KS);
    raya(t, [[28, 33 + d], [28, 40 + d]], KS);
  }, true);
}

// ───────────────────────── Lo que se usa de afuera ─────────────────────────

const curvaDe = (vista: Vista, marcha: Marcha): Curva => {
  if (vista !== 'costado') return () => FRENTES[marcha].cuerpo;
  const p = POSES[marcha];
  return curva(p.atras, p.adelante, p.arco);
};

/** Dónde apoya el jinete (el MONTADO de su cuadro), en píxeles del cuadro del caballo y sin espejar. */
export const ASIENTO = Object.fromEntries(VISTAS.map((v) => [v, Object.fromEntries(MARCHAS.map((m) => [m, v === 'costado'
  ? { x: 27, y: 23 + curvaDe(v, m)(27) }
  : { x: 28, y: (v === 'frente' ? 18 : 20) + curvaDe(v, m)(28) }]))])) as Record<Vista, Record<Marcha, { x: number; y: number }>>;

function armar(pelaje: number, vista: Vista, marcha: Marcha, montura: Montura): Cuadro {
  const p = Number.isInteger(pelaje) && pelaje >= 0 && pelaje < TONOS.length ? pelaje : ZAINO;
  const k = new Cuadro(p, vista, curvaDe(vista, marcha));
  if (vista === 'costado') costado(k, POSES[marcha], montura);
  else (vista === 'frente' ? frente : espalda)(k, FRENTES[marcha], montura);
  return k;
}

export const dibujarCaballo = (pelaje: number, vista: Vista, marcha: Marcha, montura: Montura): Lienzo => armar(pelaje, vista, marcha, montura).todo;
/** Solo lo que tapa al jinete: la escena apila caballo, jinete y esto. De costado no hay nada. */
export const delante = (pelaje: number, vista: Vista, marcha: Marcha, montura: Montura): Lienzo => armar(pelaje, vista, marcha, montura).adelante;

export const CUADROS: { vista: Vista; marcha: Marcha }[] = VISTAS.flatMap((vista) => MARCHAS.map((marcha) => ({ vista, marcha })));
export const cuadroCaballo = (vista: Vista, marcha: Marcha): string => `${vista}-${marcha}`;
/** Cómo cortar las hojas: columnas = marchas, filas = vistas en el orden de VISTAS. */
export const medidasHoja = (): { columnas: number; filas: number; an: number; al: number } => ({ columnas: MARCHAS.length, filas: VISTAS.length, an: CABALLO_AN, al: CABALLO_AL });

function hoja(dibujo: typeof dibujarCaballo, pelaje: number, montura: Montura): Lienzo {
  const h = new Lienzo(CABALLO_AN * MARCHAS.length, CABALLO_AL * VISTAS.length);
  VISTAS.forEach((v, j) => MARCHAS.forEach((m, i) => h.pegar(dibujo(pelaje, v, m, montura), i * CABALLO_AN, j * CABALLO_AL)));
  return h;
}
export const hojaCaballo = (pelaje: number, montura: Montura): Lienzo => hoja(dibujarCaballo, pelaje, montura);
export const hojaDelante = (pelaje: number, montura: Montura): Lienzo => hoja(delante, pelaje, montura);
