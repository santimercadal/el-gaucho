/** Los dibujos del tiempo: gotas, salpicaduras, charcos, luces, nubes y neblina. Puro: solo Lienzo y paleta. */
import { Lienzo, azar, ruido } from '../arte/lienzo.ts';
import { P } from '../arte/paleta.ts';

const conAlfa = (color: number, alfa: number): number => (((Math.round(alfa * 255) << 24) | (color & 0xffffff)) >>> 0);

// ───────── La hoja de la lluvia ─────────

/** Inclinaciones: cuántos octavos de píxel corre de costado por cada píxel que baja. */
export const INCLINA = 5;
export const LARGO_GOTA = 12;
export const LARGO_FINA = 6;
export const anchoGota = (k: number, largo: number): number => Math.round((Math.abs(k) * (largo - 1)) / 8) + 1;

/** Un trazo que cae: con k positivo la cabeza (abajo) queda a la derecha. */
function gota(k: number, largo: number, tonos: readonly number[]): Lienzo {
  const an = anchoGota(k, largo), l = new Lienzo(an, largo);
  for (let y = 0; y < largo; y++) {
    const x = Math.round((Math.abs(k) * y) / 8);
    l.punto(k >= 0 ? x : an - 1 - x, y, tonos[Math.min(tonos.length - 1, Math.floor((y * tonos.length) / largo))]!);
  }
  return l;
}

/** Un aro en el agua: la elipse achatada de la vista, abierta. */
function aro(an: number, al: number, color: number, cortado: boolean): Lienzo {
  const l = new Lienzo(15, 9);
  const cx = 7, cy = 4, rx = an / 2, ry = al / 2;
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    if (cortado && (i % 16) < 6) continue;
    l.punto(cx + Math.round(Math.cos(a) * rx), cy + Math.round(Math.sin(a) * ry), color);
  }
  return l;
}

const filas = (dib: readonly string[], col: Record<string, number>): Lienzo => {
  const l = new Lienzo(dib[0]!.length, dib.length);
  dib.forEach((f, y) => { for (let x = 0; x < f.length; x++) if (f[x] !== '.') l.punto(x, y, col[f[x]!]!); });
  return l;
};

/** Salpicaduras: tres momentos cada una, apoyadas en el renglón de abajo. */
const PIEDRA = [
  ['.........', '.........', '.........', '...eEe...', '....e....'],
  ['.........', '..E...E..', '.........', '.e.cec.e.', '..ccccc..'],
  ['.E.....E.', '.........', 'c.......c', '.........', '..c.c.c..'],
];
const BARRO = [
  ['.........', '.........', '....l....', '...lTl...', '...ttt...'],
  ['.........', '....E....', '..l...l..', '.........', '..tTtTt..'],
  ['.........', '.........', '.l.....l.', '.........', '..t...t..'],
];
const TECHO = [
  ['.......', '.......', '...E...', '..ccc..'],
  ['.......', '.E...E.', '.......', '.c...c.'],
];
const PASTO = [['.e.', 'c.c'], ['c.c', '...']];

export type Cuadro = { nombre: string; lienzo: Lienzo };

export function cuadrosDeLluvia(): Cuadro[] {
  const r: Cuadro[] = [];
  const pon = (nombre: string, lienzo: Lienzo): void => { r.push({ nombre, lienzo }); };
  const col = { E: P.espuma, e: conAlfa(P.espuma, 0.8), c: conAlfa(P.aguaLuz, 0.75), T: P.tierraLuz, l: conAlfa(P.tierraLuz, 0.9), t: conAlfa(P.tierraHonda, 0.7) };
  for (let k = -INCLINA; k <= INCLINA; k++) {
    pon(`gota${k}`, gota(k, LARGO_GOTA, [conAlfa(P.aguaLuz, 0.45), conAlfa(P.aguaLuz, 0.8), P.espuma, P.hueso]));
    pon(`fina${k}`, gota(k, LARGO_FINA, [conAlfa(P.aguaLuz, 0.55), conAlfa(P.espuma, 0.85)]));
  }
  pon('aro0', aro(3, 2, P.hueso, false));
  pon('aro1', aro(8, 4, P.espuma, false));
  pon('aro2', aro(13, 7, conAlfa(P.espuma, 0.75), true));
  PIEDRA.forEach((f, i) => pon(`piedra${i}`, filas(f, col)));
  BARRO.forEach((f, i) => pon(`barro${i}`, filas(f, col)));
  TECHO.forEach((f, i) => pon(`techo${i}`, filas(f, col)));
  PASTO.forEach((f, i) => pon(`pasto${i}`, filas(f, col)));
  pon('goteo', filas(['c', 'e', 'E'], col));
  pon('paja0', filas(['...J', 'jJ..'], { J: P.pajaLuz, j: P.pajaSombra }));
  pon('paja1', filas(['Jj..', '..jJ'], { J: P.pajaLuz, j: P.pajaSombra }));
  pon('paja2', filas(['hH', '.g'], { H: P.hojaLuz, h: P.hoja, g: P.hojaSombra }));
  return r;
}

// ───────── Charcos ─────────

export const CHARCOS = 5;
export const TAMANOS_CHARCO = 3;
export const AN_CHARCO = [18, 30, 44] as const;
export const AL_CHARCO = [9, 13, 19] as const;

/** En grises: la escena lo tiñe con el color del cielo. El borde es barro mojado y el de arriba, la sombra de la orilla. */
export function charco(v: number, t: number): Lienzo {
  const an = AN_CHARCO[t]!, al = AL_CHARCO[t]!, l = new Lienzo(an, al);
  const dentro = (x: number, y: number): number => {
    const dx = (x + 0.5 - an / 2) / (an / 2), dy = (y + 0.5 - al / 2) / (al / 2);
    // El borde se mete y sale: ningún charco es una elipse.
    return Math.hypot(dx, dy) + (ruido(x, y * 2, 7, 60 + v) - 0.5) * 0.9 + (ruido(x, y * 2, 3, 70 + v) - 0.5) * 0.3;
  };
  const agua = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < an && y < al && dentro(x, y) < 0.86;
  for (let y = 0; y < al; y++) for (let x = 0; x < an; x++) {
    if (!agua(x, y)) {
      if (agua(x - 1, y) || agua(x + 1, y) || agua(x, y - 1) || agua(x, y + 1)) l.punto(x, y, conAlfa(0x8a7f78, 0.5));
      continue;
    }
    let q = 0xd8d8d8;
    if (!agua(x, y - 1) || !agua(x, y - 2)) q = 0x8c8c98;
    else if (!agua(x, y + 1)) q = 0xf8f8f8;
    else if (dentro(x, y) > 0.62) q = 0xbcbcc4;
    l.punto(x, y, conAlfa(q, 0.8));
  }
  // Dos rayas de cielo.
  for (const [fx, fy, n] of [[0.3, 0.45, 0.24], [0.52, 0.65, 0.16]] as const) {
    for (let i = 0; i < Math.round(an * n); i++) { const x = Math.round(an * fx) + i, y = Math.round(al * fy) + (v % 2); if (agua(x, y) && agua(x, y + 1)) l.punto(x, y, 0xffffffff); }
  }
  return l;
}

// ───────── Luces ─────────

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]] as const;
export const tramado = (x: number, y: number): number => (BAYER[y & 3]![x & 3]! + 0.5) / 16;

/** Cuantos escalones: cada anillo es parejo y solo el borde va tramado. */
export function escalon(v: number, pasos: number, x: number, y: number): number {
  const n = v * pasos, base = Math.floor(n), resto = Math.max(0, Math.min(1, (n - base - 0.5) * 2.2 + 0.5));
  return Math.min(pasos, base + (resto > tramado(x, y) ? 1 : 0)) / pasos;
}

/**
 * Lo que una llama le suma a la noche, como un charco de luz en el suelo (la vista lo achata).
 * semilla: el borde tiembla un poco distinto en cada cuadro de la llama.
 */
export function luz(rx: number, ry: number, tono: number, semilla: number, lleno = 0.3): Lienzo {
  const an = rx * 2, al = ry * 2, l = new Lienzo(an, al);
  const r = (tono >> 16) & 255, g = (tono >> 8) & 255, b = tono & 255;
  for (let y = 0; y < al; y++) for (let x = 0; x < an; x++) {
    const d = Math.hypot((x + 0.5 - rx) / rx, (y + 0.5 - ry) / ry) + (ruido(x, y, 11, semilla) - 0.5) * 0.12;
    const cae = Math.max(0, Math.min(1, (1 - d) / (1 - lleno)));
    const v = escalon(cae * cae * (3 - 2 * cae), 6, x, y);
    // Lejos del fuego la luz queda más roja.
    if (v > 0) l.punto(x, y, (0xff000000 | (Math.round(r * v) << 16) | (Math.round(g * v * (0.7 + 0.3 * v)) << 8) | Math.round(b * v * v)) >>> 0);
  }
  return l;
}

// ───────── Nubes y neblina ─────────

/** Una mancha blanda hecha de escalones de alfa, con los bordes tramados. Sirve de sombra de nube y de banco de neblina. */
export function mancha(an: number, al: number, semilla: number, color: number, fuerte: number): Lienzo {
  const l = new Lienzo(an, al);
  for (let y = 0; y < al; y++) for (let x = 0; x < an; x++) {
    const dx = (x + 0.5 - an / 2) / (an / 2), dy = (y + 0.5 - al / 2) / (al / 2);
    const d = 1 - Math.hypot(dx, dy) + (ruido(x, y * 2, 48, semilla) - 0.5) * 1.1 + (ruido(x, y * 2, 18, semilla + 1) - 0.5) * 0.45;
    const borde = Math.max(0, 1 - Math.max(Math.abs(dx), Math.abs(dy))) * 6;
    const v = escalon(Math.max(0, Math.min(1, d * 1.7)) * Math.min(1, borde), 4, x, y);
    if (v > 0) l.punto(x, y, conAlfa(color, v * fuerte));
  }
  return l;
}

// ───────── Helada ─────────

/** Clases de suelo, las que distingue Mojado. */
export const PASTO_S = 0, TIERRA_S = 1, PIEDRA_S = 2, AGUA_S = 3;

/** La escarcha sobre un trozo de suelo: tupida en el pasto, apenas en la tierra. x0, y0: dónde cae el trozo. */
export function escarcha(clases: Uint8Array, lado: number, x0: number, y0: number): Lienzo {
  const l = new Lienzo(lado, lado);
  const claro = conAlfa(P.hueso, 0.62), medio = conAlfa(P.espuma, 0.42), velo = conAlfa(P.espuma, 0.26);
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    const c = clases[y * lado + x]!;
    if (c === AGUA_S) continue;
    const X = x + x0, Y = y + y0, h = azar(X, Y, 51), m = ruido(X, Y * 2, 34, 52);
    if (c === PASTO_S) {
      if (h < 0.018 + Math.max(0, m - 0.5) * 0.3) { l.punto(x, y, claro); l.punto(x, y - 1, medio); }
      else if (m > 0.5 && ((x + y) & 1) === 0) l.punto(x, y, velo);
      else if (h > 0.95) l.punto(x, y, velo);
    } else if (h < 0.025) l.punto(x, y, medio);
  }
  return l;
}
