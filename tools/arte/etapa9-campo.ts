/** Lo que flota sobre un campo de batalla: humo de pólvora, banderas y señas. */
import { Lienzo, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import type { Extra } from './extras.ts';
import { palo, parte, pol } from './objetos.ts';

function hoja(nombre: string, an: number, al: number, fn: (l: Lienzo) => void): Extra {
  return { nombre, dibujar: () => { const l = new Lienzo(an, al); fn(l); return l; } };
}
/** Repinta lo ya opaco según dónde cae. */
function sobre(t: Lienzo, fn: (x: number, y: number) => number | null): void {
  for (let y = 0; y < t.al; y++)
    for (let x = 0; x < t.an; x++) {
      if (t.leer(x, y) >>> 24 !== 255) continue;
      const q = fn(x, y);
      if (q !== null) t.punto(x, y, q);
    }
}

// ───────────────────────── Humo de pólvora ─────────────────────────

/** Cuatro momentos: el golpe apretado, el que se infla, el que se abre y los jirones. */
function humo(v: number): (l: Lienzo) => void {
  const bolas: [number, number, number][][] = [
    [[16, 20, 11], [12, 21, 8], [21, 21, 8]],
    [[16, 18, 14], [9, 20, 11], [23, 19, 11], [18, 13, 9]],
    [[14, 14, 13], [8, 18, 9], [24, 16, 11], [20, 9, 10], [27, 10, 6]],
    [[10, 12, 8], [22, 8, 9], [26, 18, 5], [6, 20, 4], [17, 15, 5]],
  ];
  return (l) => {
    const t = new Lienzo(l.an, l.al);
    for (const [x, y, r] of bolas[v]!) t.elipse(x - (r >> 1), y - (r >> 1), r, r, P.calSombra);
    for (const [x, y, r] of bolas[v]!) t.elipse(x - (r >> 1), y - (r >> 1), r - 3, r - 3, v === 3 ? P.calSombra : P.cal);
    if (v < 2) for (const [x, y, r] of bolas[v]!) t.elipse(x - (r >> 1) + 1, y - (r >> 1) + 1, r >> 1, r >> 1, P.hueso);
    // Se deshace: el último pierde puntos.
    if (v === 3) sobre(t, (x, y) => ((x + y) % 3 === 0 && azar(x >> 1, y >> 1, 77) < 0.7 ? 0 : null));
    if (v < 3) t.contorno(v === 2 ? P.piedraLuz : P.piedra);
    l.pegar(t, 0, 0);
  };
}

// ───────────────────────── Banderas ─────────────────────────

const PAÑO_AN = 19;
const PAÑO_AL = 14;
/** El color de cada punto del paño: u de la driza hacia afuera, v de arriba abajo. */
const BANDERAS: Record<string, (u: number, v: number) => number> = {
  // Tres franjas y la diagonal colorada de Artigas.
  artiguista: (u, v) => (Math.abs(v - u * 0.74) < 2.1 ? P.rojo : v < 5 || v > 8 ? P.azul : P.hueso),
  // La cruz de Borgoña, la del rey.
  realista: (u, v) => (Math.abs(v - u * 0.72) < 1.5 || Math.abs(13 - v - u * 0.72) < 1.5 ? P.rojo : P.hueso),
  porteno: (_u, v) => (v < 5 || v > 8 ? P.aguaLuz : P.hueso),
  // Blanca, con la esfera azul y el escudo.
  portugues: (u, v) => {
    const d = Math.hypot(u - 9, (v - 6.5) * 1.1);
    return d < 2.2 ? (Math.abs(u - 9) < 1.2 ? P.rojo : P.hueso) : d < 4.6 ? P.azul : d < 5.6 ? P.flor : P.hueso;
  },
  imperio: (u, v) => {
    const d = Math.abs(u - 9) / 8.5 + Math.abs(v - 6.5) / 6;
    return d > 1 ? P.hojaSombra : Math.hypot(u - 9, v - 6.5) < 2.6 ? P.azul : P.flor;
  },
  ingles: (u, v) => {
    const x = Math.abs(u - 9);
    const y = Math.abs(v - 6.5);
    if (x < 1.5 || y < 1.5) return P.rojo;
    if (x < 3 || y < 3) return P.hueso;
    const diag = Math.abs(y - x * 0.7);
    return diag < 0.8 ? P.rojo : diag < 2 ? P.hueso : P.azul;
  },
};
export const IDS_BANDERA = Object.keys(BANDERAS);

function bandera(de: string, paso: number): (l: Lienzo) => void {
  return (l) => {
    l.sombra(14, 47, 14, 5);
    parte(l, (t) => { palo(t, 20, 5, 2, 45); });
    parte(l, (t) => { pol(t, [[19, 5], [20, 2], [21, 1], [22, 2], [23, 5]], P.piedraLuz); t.rect(19, 5, 4, 2, P.flor); });
    parte(l, (t) => {
      for (let u = 0; u < PAÑO_AN; u++) {
        // La onda corre hacia afuera y crece lejos de la driza.
        const onda = Math.sin(u / 2.6 - (paso * Math.PI * 2) / 3);
        const sube = Math.round(onda * Math.min(1.7, u / 5));
        const pliegue = Math.cos(u / 2.6 - (paso * Math.PI * 2) / 3);
        for (let v = 0; v < PAÑO_AL; v++) {
          let q = BANDERAS[de]!(u, v);
          if (u > 2 && pliegue < -0.55) q = apagar(q);
          t.punto(22 + u, 8 + v + sube, q);
        }
      }
    });
  };
}
/** El mismo color, en el pliegue. */
function apagar(q: number): number {
  const SOMBRAS = new Map<number, number>([[P.rojo, P.rojoSombra], [P.hueso, P.calSombra], [P.azul, P.marHondo], [P.aguaLuz, P.agua], [P.flor, P.paja], [P.hojaSombra, P.hojaHonda]]);
  return SOMBRAS.get(q) ?? q;
}

// ───────────────────────── Lo que se ve arriba de la cabeza ─────────────────────────

function signo(filas: string[]): (l: Lienzo) => void {
  const col: Record<string, number> = { A: P.aguaLuz, a: P.agua, H: P.hueso, F: P.flor, f: P.paja, S: P.tierra, s: P.tierraSombra };
  return (l) => {
    filas.forEach((f, y) => [...f].forEach((k, x) => { if (k !== '.') l.punto(x, y, col[k]!); }));
    l.contorno(P.linea);
  };
}

const MOTIVOS = (prefijo: string, n: number, an: number, al: number, fn: (v: number) => (l: Lienzo) => void): Extra[] =>
  Array.from({ length: n }, (_, v) => hoja(`${prefijo}-${v}`, an, al, fn(v)));

export const CAMPO9: Extra[] = [
  ...MOTIVOS('humo', 4, 34, 28, humo),
  ...IDS_BANDERA.flatMap((de) => MOTIVOS(`bandera-${de}`, 3, 42, 52, (v) => bandera(de, v))),
  hoja('signo-pide', 11, 13, signo(['...........', '.....A.....', '.....A.....', '....AAA....', '....AAa....', '...AAAAa...', '..AHAAAAa..', '..AHAAAaa..', '..AAAAAaa..', '...AAAaa...', '....aaa....', '...........', '...........'])),
  hoja('signo-manda', 13, 13, signo(['.............', '......F......', '......F......', '.....FFf.....', '.FFFFFFFffff.', '..FFFFFFFff..', '...FFFFFff...', '....FFFff....', '...FFf.fff...', '...Ff...ff...', '..F.......f..', '.............', '.............'])),
  hoja('signo-rinde', 15, 14, signo(['...............', '.S.S.......s.s.', '.S.S.S...s.s.s.', '.SSSSS...sssss.', '.SSSSS...sssss.', 'SSSSSS...ssssss', '.SSSSS...sssss.', '..SSS.....sss..', '..HHH.....HHH..', '..HHH.....HHH..', '...............', '...............', '...............', '...............'])),
];
