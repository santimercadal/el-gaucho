/** El alambrado: tramos, porteras, la obra y la tenaza. Los tramos se repiten cada 32 y empalman en los bordes. */
import { Lienzo, SOMBRA } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import type { Extra } from './extras.ts';
import { palo, parte, pol, tenir, type Pt } from './objetos.ts';

const hoja = (nombre: string, an: number, al: number, fn: (l: Lienzo) => void): Extra =>
  ({ nombre, dibujar: () => { const l = new Lienzo(an, al); fn(l); return l; } });

/** Alturas de los cinco hilos sobre el suelo. */
const HILOS = [17, 14, 11, 8, 4] as const;
/** Hilo tirante: gris oscuro, con el brillo corriendo de a trechos. */
function hilo(l: Lienzo, x0: number, x1: number, y: number, corre: number): void {
  for (let x = x0; x <= x1; x++) l.punto(x, y, (x + corre) % 16 < 5 ? P.piedraLuz : P.piedraSombra);
}
const hilos = (l: Lienzo, x0: number, x1: number, suelo: number): void => HILOS.forEach((h, i) => hilo(l, x0, x1, suelo - h, i * 5));

/** Poste de coronilla: torcido lo justo, con la punta cortada a hacha. */
function poste(l: Lienzo, x: number, suelo: number, an = 4, al = 21): void {
  l.sombra(x + 1, suelo - 2, an + 5, 4);
  parte(l, (t) => {
    palo(t, x, suelo - al, an, al);
    t.rect(x, suelo - al, an, 1, P.tierraLuz);
    t.punto(x + 1, suelo - al + 6, P.maderaSombra);
    t.punto(x + 1, suelo - al + 7, P.maderaSombra);
    t.punto(x + 2, suelo - al + 13, P.maderaSombra);
    t.rect(x, suelo - 2, an, 2, P.maderaSombra);
  });
}
/** Pique: el listón flaco que solo separa los hilos y no toca el suelo. */
function pique(l: Lienzo, x: number, suelo: number): void {
  l.rect(x, suelo - 19, 1, 17, P.maderaLuz);
  l.rect(x + 1, suelo - 19, 1, 17, P.maderaHonda);
}
const S = 30;
/** 0: con poste. 1: solo piques. 2: punta, con poste grueso y puntal (el alambre sale para la derecha). */
export function alambre(l: Lienzo, v: number): void {
  if (v === 2) {
    l.sombra(3, S - 2, 20, 4);
    // El puntal va para el lado del que tiran los hilos.
    parte(l, (t) => { for (let i = 0; i < 14; i++) { const y = S - 14 + i; t.rect(8 + i, y, 3, 1, P.madera); t.punto(8 + i, y, P.maderaLuz); t.punto(10 + i, y, P.maderaSombra); } });
    hilos(l, 7, 31, S);
    poste(l, 2, S, 6, 24);
    for (const h of HILOS) l.rect(1, S - h, 8, 1, P.piedraSombra);
    pique(l, 28, S);
    return;
  }
  l.rect(0, S - 1, 32, 1, SOMBRA);
  if (v === 0) {
    poste(l, 14, S);
    hilos(l, 0, 31, S);
    // El hilo pasa por adentro del poste: se lo ve entrar y salir.
    for (const h of HILOS) { l.punto(14, S - h, P.maderaHonda); l.rect(15, S - h, 2, 1, P.madera); l.punto(17, S - h, P.maderaHonda); }
    pique(l, 4, S);
    pique(l, 26, S);
  } else {
    hilos(l, 0, 31, S);
    for (const x of [4, 15, 26]) pique(l, x, S);
  }
}

const SV = 54;
/** El mismo alambre visto de punta: los cinco hilos caen en la misma columna. 2 y 3: puntas de arriba y de abajo. */
export function alambreV(l: Lienzo, v: number): void {
  const x = 7;
  const desde = v === 2 ? SV - 26 : SV - 31;
  l.rect(x + 3, desde, 1, SV - desde + 1, SOMBRA);
  for (let y = desde - 17; y <= SV - 5; y++) if (y >= SV - 48 || v !== 2) { l.punto(x, y, (y & 15) < 5 ? P.piedraLuz : P.piedraSombra); if (y > SV - 40) l.punto(x + 1, y, (y & 15) < 5 ? P.piedraSombra : P.lineaSuave); }
  if (v === 2) { poste(l, x - 2, SV - 24, 5, 22); l.rect(x, SV - 24, 1, 20, P.piedraSombra); }
  l.rect(x, SV - 32, 2, 13, P.maderaLuz);
  l.rect(x + 1, SV - 32, 1, 13, P.maderaHonda);
  if (v === 0) poste(l, x - 1, SV);
  else if (v === 3) poste(l, x - 2, SV, 5, 24);
  else { l.rect(x, SV - 17, 2, 14, P.maderaLuz); l.rect(x + 1, SV - 17, 1, 14, P.maderaHonda); }
}

/** Cuatro tablas, dos cantos y la cruz. */
function hojaDePortera(t: Lienzo, x0: number, x1: number, suelo: number): void {
  for (const h of [19, 15, 11, 7]) { t.rect(x0, suelo - h, x1 - x0, 2, P.madera); t.rect(x0, suelo - h, x1 - x0, 1, P.maderaLuz); }
  t.linea(x0 + 2, suelo - 6, x1 - 4, suelo - 18, P.maderaSombra, 2);
  for (const x of [x0, x1 - 3]) palo(t, x, suelo - 20, 3, 17);
}
const SP = 34;
export function portera(l: Lienzo): void {
  l.sombra(2, SP - 2, 60, 4);
  parte(l, (t) => hojaDePortera(t, 7, 57, SP));
  poste(l, 1, SP, 6, 27);
  poste(l, 57, SP, 6, 27);
  // El lazo de alambre que la tiene cerrada.
  l.rect(53, SP - 20, 6, 1, P.piedraLuz);
  l.rect(53, SP - 18, 6, 1, P.piedraSombra);
}
/** Abierta hacia el fondo: la hoja se ve de canto. */
function porteraAbierta(l: Lienzo): void {
  const s = 84;
  l.rect(10, s - 46, 4, 46, SOMBRA);
  parte(l, (t) => {
    t.rect(6, s - 64, 4, 58, P.madera);
    t.rect(6, s - 64, 1, 58, P.maderaLuz);
    t.rect(9, s - 64, 1, 58, P.maderaSombra);
    t.rect(6, s - 64, 4, 2, P.maderaLuz);
  });
  parte(l, (t) => { palo(t, 6, s - 66, 4, 18); t.rect(6, s - 66, 4, 1, P.tierraLuz); });
  poste(l, 1, s, 6, 27);
  poste(l, 57, s, 6, 27);
}
const SPV = 86;
export function porteraV(l: Lienzo): void {
  l.rect(10, SPV - 60, 3, 58, SOMBRA);
  poste(l, 4, SPV - 62, 6, 23);
  parte(l, (t) => {
    t.rect(6, SPV - 78, 3, 72, P.madera);
    t.rect(6, SPV - 78, 1, 72, P.maderaLuz);
    t.rect(8, SPV - 78, 1, 72, P.maderaSombra);
  });
  for (const y of [62, 44, 26]) l.rect(6, SPV - y, 3, 1, P.maderaHonda);
  poste(l, 4, SPV, 6, 27);
}
/** Abierta hacia la derecha: la hoja de frente, colgada del poste de arriba. */
function porteraVAbierta(l: Lienzo): void {
  const x = 56;
  l.sombra(x + 8, SPV - 64, 50, 4);
  parte(l, (t) => hojaDePortera(t, x + 9, x + 59, SPV - 62));
  poste(l, x + 4, SPV - 62, 6, 23);
  poste(l, x + 4, SPV, 6, 27);
}

/** Los hilos cortados se enroscan solos: quedan los rulos a los dos lados. */
function cortado(l: Lienzo): void {
  const rulo = (x: number, y: number, d: number): void => { for (const [i, j] of [[0, 0], [1, 0], [2, 1], [2, 2], [1, 3], [0, 3], [-1, 2]] as Pt[]) l.punto(x + i * d, y + j, i === 2 ? P.piedraLuz : P.piedraSombra); };
  for (const [h, a] of [[17, 4], [14, 6], [11, 3], [8, 5], [4, 4]] as Pt[]) {
    hilo(l, 0, a, S - h, h);
    rulo(a + 1, S - h, 1);
    hilo(l, 31 - a, 31, S - h, h);
    rulo(30 - a, S - h, -1);
  }
  pique(l, 1, S);
  parte(l, (t) => { t.rect(11, S - 2, 11, 2, P.madera); t.rect(11, S - 2, 11, 1, P.maderaLuz); });
}
function cortadoV(l: Lienzo): void {
  const x = 7;
  l.rect(x, SV - 48, 1, 7, P.piedraSombra);
  for (const [i, j] of [[1, -42], [2, -41], [3, -40], [3, -39], [2, -38], [-1, -42], [-2, -41], [-3, -40], [-2, -39]] as Pt[]) l.punto(x + i, SV + j, i > 2 ? P.piedraLuz : P.piedraSombra);
  for (const [i, j] of [[1, -13], [2, -14], [3, -13], [3, -12], [-1, -12], [-2, -13], [-3, -12], [0, -11], [0, -10]] as Pt[]) l.punto(x + i, SV + j, i < -2 ? P.piedraLuz : P.piedraSombra);
  l.rect(x, SV - 10, 1, 9, P.piedraSombra);
}

/** Rollo de alambre acostado. */
function rollo(l: Lienzo, x: number, suelo: number): void {
  l.sombra(x, suelo - 4, 16, 6);
  parte(l, (t) => {
    t.elipse(x, suelo - 9, 14, 9, P.piedra);
    t.elipse(x, suelo - 11, 14, 9, P.piedraLuz);
    t.elipse(x + 1, suelo - 10, 12, 7, P.piedra);
    t.elipse(x + 3, suelo - 9, 8, 5, P.piedraSombra);
    t.elipse(x + 5, suelo - 8, 4, 3, P.pastoHondo);
    for (let i = 0; i < 14; i += 3) tenir(t, x + i, suelo - 3, P.piedraSombra);
  });
}
/** 0: el pozo abierto y el poste esperando. 1: poste plantado. 2: plantado, con el rollo al pie. 3: plantado, con la pala. */
export function alambreObra(l: Lienzo, v: number): void {
  if (v === 0) {
    l.sombra(1, S - 4, 30, 6);
    parte(l, (t) => { pol(t, [[17, S - 4], [21, S - 9], [26, S - 9], [30, S - 4], [27, S], [19, S]], P.tierra); t.rect(21, S - 8, 5, 2, P.tierraLuz); t.rect(20, S - 2, 8, 2, P.tierraSombra); });
    parte(l, (t) => { t.elipse(8, S - 5, 9, 5, P.tierraHonda); t.elipse(9, S - 4, 7, 3, P.linea); });
    parte(l, (t) => { t.rect(1, S - 12, 22, 4, P.madera); t.rect(1, S - 12, 22, 1, P.maderaLuz); t.rect(1, S - 9, 22, 1, P.maderaSombra); t.rect(1, S - 12, 2, 4, P.tierraLuz); });
    return;
  }
  poste(l, 14, S);
  for (const [x, y] of [[11, S - 1], [20, S], [22, S - 2], [9, S]] as Pt[]) l.rect(x, y, 2, 1, P.tierraSombra);
  if (v === 2) rollo(l, 1, S);
  if (v === 3) {
    parte(l, (t) => { t.linea(25, S - 21, 22, S - 7, P.maderaLuz, 2); t.rect(23, S - 23, 5, 2, P.madera); });
    parte(l, (t) => { pol(t, [[19, S - 8], [25, S - 7], [23, S - 1], [20, S - 1]], P.piedra); t.rect(19, S - 8, 2, 5, P.piedraLuz); });
  }
}

/** Tenaza de alambrador: mandíbula de pico y los dos brazos largos. */
export function itemTenaza(): Lienzo {
  const l = new Lienzo(16, 16);
  parte(l, (t) => { t.linea(6, 7, 2, 13, P.piedraSombra, 2); t.linea(8, 7, 11, 13, P.piedra, 2); });
  parte(l, (t) => {
    pol(t, [[5, 7], [4, 4], [6, 1], [8, 2], [7, 5], [9, 6], [8, 8]], P.piedra);
    pol(t, [[10, 7], [12, 4], [10, 1], [9, 2], [10, 4], [8, 6]], P.piedraSombra);
    t.rect(5, 3, 1, 3, P.piedraLuz);
  });
  l.punto(8, 7, P.hueso);
  return l;
}

export const ALAMBRE10: Extra[] = [
  hoja('portera-abierta', 64, 86, porteraAbierta), hoja('porteraV-abierta', 128, 88, porteraVAbierta),
  hoja('alambre-cortado', 32, 32, cortado), hoja('alambreV-cortado', 16, 56, cortadoV),
  // La obra de cerca, para la cuadrilla: el pozo solo y el poste que se está plantando.
  hoja('rollo-alambre', 18, 16, (l) => rollo(l, 1, 14)),
];
