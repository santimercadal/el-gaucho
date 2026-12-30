/** El puerto: cueros, fardos y cajones, los barcos fondeados y los botes. */
import { Lienzo, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { palo, parte, pol, tenir, volumen, type Pt } from './objetos.ts';
import { sobre } from './pais.ts';

/** Pila de cueros doblados, cada uno de su pelaje. 'pie' es donde apoya. */
export function pila(t: Lienzo, x: number, pie: number, an: number, cuantos: number, semilla: number): void {
  const pelos = [[P.madera, P.maderaLuz, P.maderaSombra], [P.tierraSombra, P.tierra, P.tierraHonda], [P.maderaLuz, P.tierra, P.madera], [P.maderaSombra, P.madera, P.maderaHonda]];
  for (let i = 0; i < cuantos; i++) {
    const [b, luz, s] = pelos[Math.floor(azar(i, semilla, 311) * 4)]!;
    const corre = Math.floor(azar(i, semilla, 312) * 3) - 1;
    const y = pie - (i + 1) * 4;
    t.rect(x + corre, y, an - (i % 2), 4, b!);
    t.rect(x + corre, y, an - (i % 2), 1, luz!);
    t.rect(x + corre, y + 3, an - (i % 2), 1, P.linea);
    t.rect(x + corre + an - 4, y + 1, 3, 2, s!);
    if (azar(i, semilla, 313) < 0.6) t.rect(x + corre + 3 + Math.floor(azar(i, semilla, 314) * (an - 10)), y + 1, 4, 2, i % 2 ? P.cal : s!);
  }
}

/** Cuero estirado, secándose. */
export function cuero(l: Lienzo, x: number, y: number, an: number, al: number): void {
  parte(l, (t) => {
    pol(t, [[x, y], [x + 4, y + 2], [x + an - 4, y + 2], [x + an, y], [x + an - 2, y + 7], [x + an - 2, y + al - 7], [x + an, y + al], [x + an - 4, y + al - 2], [x + 4, y + al - 2], [x, y + al], [x + 2, y + al - 7], [x + 2, y + 7]], P.tierraSombra);
    volumen(t, P.tierraSombra, P.tierra, P.tierraHonda, 2);
    t.elipse(x + 4, y + 5, 5, 8, P.maderaSombra);
    t.elipse(x + 5, y + al - 10, 4, 5, P.cal);
  });
}

/** Fardo de cueros atado con tientos, visto de frente y un poco de arriba. */
export function fardo(l: Lienzo, x: number, y: number, an: number, al: number, semilla: number): void {
  parte(l, (t) => {
    pol(t, [[x + 2, y], [x + an - 2, y], [x + an, y + 3], [x + an, y + al - 1], [x + an - 1, y + al], [x + 1, y + al], [x, y + al - 1], [x, y + 3]], P.madera);
    sobre(t, (i, j) => {
      let q: number = j < y + 4 ? P.maderaLuz : (j - y) % 3 === 0 ? P.maderaSombra : P.madera;
      if (i >= x + an - 4) q = j < y + 4 ? P.madera : P.maderaSombra;
      if (azar(i >> 2, j >> 1, semilla) < 0.12) q = j < y + 4 ? P.tierra : P.tierraSombra;
      t.punto(i, j, q);
    });
    for (const i of [x + 4, x + an - 7]) {
      for (let j = y; j < y + al; j++) { tenir(t, i, j, j < y + 4 ? P.pajaLuz : P.paja); tenir(t, i + 1, j, P.pajaHonda); }
      tenir(t, i - 1, y + (al >> 1) + 1, P.pajaLuz);
    }
  });
}
function cajon(l: Lienzo, x: number, y: number, an: number, al: number): void {
  parte(l, (t) => {
    t.rect(x, y, an, al, P.maderaLuz);
    t.rect(x, y, an, 3, P.tierraLuz);
    t.rect(x, y + 3, an, 1, P.maderaSombra);
    t.rect(x + 2, y + 5, an - 4, al - 7, P.madera);
    t.linea(x + 2, y + al - 3, x + an - 3, y + 5, P.maderaLuz, 2);
    t.rect(x + an - 2, y + 4, 2, al - 4, P.maderaSombra);
    for (const [i, j] of [[x + 1, y + 4], [x + an - 2, y + 4], [x + 1, y + al - 2], [x + an - 2, y + al - 2]] as Pt[]) t.punto(i, j, P.linea);
  });
}

export function fardos(l: Lienzo, v: number): void {
  l.sombra(1, 22, 38, 9);
  if (v) {
    cajon(l, 20, 14, 16, 15);
    cajon(l, 23, 4, 12, 10);
    fardo(l, 3, 19, 19, 11, 21);
    fardo(l, 4, 9, 17, 10, 22);
  } else {
    fardo(l, 3, 17, 20, 13, 23);
    fardo(l, 22, 19, 15, 11, 24);
    fardo(l, 9, 6, 20, 11, 25);
  }
}

/** La línea de agua: espuma que lame el casco y el reflejo cortado. */
function espuma(l: Lienzo, x0: number, x1: number, y: number): void {
  for (let x = x0; x < x1; x++) {
    const n = azar(x >> 1, y, 321);
    l.punto(x, y, n < 0.55 ? P.espuma : P.aguaLuz);
    if (n < 0.25) l.punto(x, y - 1, P.espuma);
    if (azar(x >> 2, y, 322) < 0.6) l.punto(x, y + 1, P.aguaLuz);
    if (x > x0 + 5 && x < x1 - 5 && azar(x >> 3, y, 323) < 0.45) l.punto(x, y + 3, P.aguaHonda);
  }
}

/** Palo con su cofa; las vergas llevan la vela aferrada, porque está fondeado. */
function arbol(l: Lienzo, x: number, arriba: number, pie: number, vergas: [number, number][]): void {
  parte(l, (t) => { palo(t, x - 1, arriba + 16, 3, pie - arriba - 16); t.rect(x, arriba, 1, 18, P.maderaSombra); });
  for (const [y, medio] of vergas) {
    parte(l, (t) => { t.rect(x - medio, y, medio * 2 + 1, 2, P.madera); t.rect(x - medio, y, medio * 2 + 1, 1, P.maderaLuz); });
    parte(l, (t) => {
      for (let i = -medio + 3; i <= medio - 3; i++) {
        const k = Math.abs(i) % 7;
        const al = k === 0 ? 3 : k === 3 || k === 4 ? 6 : 5;
        t.rect(x + i, y + 2, 1, al, i > 3 ? P.calSombra : P.cal);
        t.punto(x + i, y + 2, P.hueso);
        t.punto(x + i, y + 1 + al, P.calHonda);
        if (k === 0) t.rect(x + i, y + 1, 1, al + 1, P.maderaSombra);
      }
    });
  }
  parte(l, (t) => t.rect(x - 5, vergas[0]![0] - 6, 11, 2, P.maderaSombra));
}

/** Jarcia: cabos finos, por detrás de todo lo que ya esté dibujado. */
function cabos(l: Lienzo, lineas: [number, number, number, number][]): void {
  const t = new Lienzo(l.an, l.al);
  for (const [a, b, c, d] of lineas) t.linea(a, b, c, d, P.lineaSuave);
  for (let i = 0; i < l.px.length; i++) if (!l.px[i]) l.px[i] = t.px[i]!;
}

/** Casco de madera: borda clara, cinta pintada, tracas y la obra viva que se hunde. */
function casco(t: Lienzo, pts: Pt[], cinta: number, franja: number, agua: number): void {
  pol(t, pts, P.madera);
  sobre(t, (x, y) => {
    let q: number = y % 4 === 0 ? P.maderaSombra : P.madera;
    if (y >= cinta && y < cinta + 7) q = y === cinta ? P.pajaLuz : y === cinta + 6 ? P.pajaHonda : franja;
    else if (y >= agua - 6) q = y % 3 === 0 ? P.linea : P.maderaHonda;
    else if (y >= cinta + 7) q = y % 4 === 0 ? P.maderaHonda : P.maderaSombra;
    if (x < 40 && q === P.madera) q = P.maderaLuz;
    if (y < agua - 6 && azar(x >> 3, y >> 2, 324) < 0.08 && q === P.maderaSombra) q = P.maderaHonda;
    t.punto(x, y, q);
  });
}

/** v0: fragata mercante de tres palos. v1: sumaca, con la mayor cangreja y un trinquete de cruz. */
export function barco(l: Lienzo, v: number): void {
  if (v === 0) {
    arbol(l, 44, 14, 108, [[40, 20], [64, 26], [88, 27]]);
    arbol(l, 82, 2, 108, [[28, 23], [54, 30], [82, 33]]);
    arbol(l, 117, 12, 108, [[40, 18], [64, 24], [88, 25]]);
    // Bauprés
    parte(l, (t) => t.linea(134, 104, 156, 86, P.madera, 2));
    cabos(l, [[82, 3, 44, 40], [82, 3, 117, 40], [44, 15, 14, 92], [117, 13, 155, 87], [82, 20, 150, 92], [44, 30, 26, 106], [44, 30, 60, 108], [82, 18, 64, 108], [82, 18, 100, 108], [117, 28, 101, 108], [117, 28, 135, 106]]);
    // Toldilla de popa
    parte(l, (t) => {
      casco(t, [[10, 90], [40, 92], [40, 116], [13, 116]], 200, P.paja, 200);
      for (const x of [15, 23, 31]) { t.rect(x, 97, 5, 7, P.linea); t.rect(x + 1, 98, 3, 5, P.aguaLuz); t.rect(x + 2, 98, 1, 5, P.maderaHonda); }
      t.rect(10, 90, 30, 2, P.pajaLuz);
    });
    parte(l, (t) => {
      casco(t, [[11, 106], [40, 108], [118, 108], [128, 103], [147, 101], [140, 122], [130, 137], [26, 137], [16, 126]], 112, P.hueso, 137);
      // Troneras pintadas en la cinta
      for (let x = 30; x < 128; x += 12) { t.rect(x, 113, 4, 4, P.linea); t.punto(x + 1, 114, P.maderaSombra); }
      t.rect(11, 106, 30, 2, P.maderaLuz);
      t.rect(40, 108, 80, 2, P.tierraLuz);
      t.linea(128, 103, 146, 101, P.tierraLuz);
    });
    // Cabullería de la borda, el ancla y la bandera de popa
    for (let x = 46; x < 118; x += 7) parte(l, (t) => t.rect(x, 105, 2, 3, P.maderaLuz));
    parte(l, (t) => { t.rect(134, 112, 2, 12, P.piedraSombra); t.rect(130, 122, 10, 2, P.piedraSombra); t.rect(132, 114, 6, 2, P.piedra); });
    l.linea(137, 104, 135, 112, P.linea);
    parte(l, (t) => palo(t, 9, 70, 2, 22));
    parte(l, (t) => { pol(t, [[11, 70], [19, 72], [27, 70], [27, 81], [19, 83], [11, 81]], P.hueso); t.rect(11, 75, 16, 3, P.rojo); });
    espuma(l, 22, 134, 137);
    return;
  }
  arbol(l, 108, 24, 112, [[50, 19], [74, 25]]);
  parte(l, (t) => palo(t, 60, 30, 3, 82));
  parte(l, (t) => t.linea(134, 108, 156, 94, P.madera, 2));
  // La cangreja a medio arriar, con su pico y su botavara
  parte(l, (t) => {
    pol(t, [[59, 44], [30, 34], [15, 96], [59, 94]], P.cal);
    sobre(t, (x, y) => {
      const k = (x + Math.floor(y / 7)) % 11;
      t.punto(x, y, k === 0 ? P.calHonda : k < 3 ? P.calSombra : k > 8 ? P.hueso : P.cal);
      if (y > 84 && y % 4 === 0) t.punto(x, y, P.calHonda);
    });
  });
  parte(l, (t) => { t.linea(61, 45, 28, 33, P.madera, 2); t.linea(61, 95, 10, 98, P.madera, 2); });
  cabos(l, [[61, 30, 29, 34], [61, 30, 108, 50], [108, 25, 61, 40], [108, 25, 155, 95], [108, 40, 146, 100], [61, 30, 12, 97], [108, 44, 92, 112], [108, 44, 124, 112]]);
  parte(l, (t) => {
    casco(t, [[14, 110], [30, 113], [118, 113], [148, 106], [138, 124], [128, 137], [32, 137], [20, 126]], 117, P.azul, 137);
    t.rect(30, 113, 88, 2, P.tierraLuz);
    t.linea(118, 113, 147, 106, P.tierraLuz);
    t.linea(14, 110, 30, 113, P.tierraLuz);
  });
  // Carga en cubierta
  fardo(l, 68, 103, 15, 10, 26);
  cajon(l, 84, 104, 10, 9);
  parte(l, (t) => palo(t, 14, 92, 2, 20));
  parte(l, (t) => { pol(t, [[16, 92], [22, 94], [28, 92], [28, 101], [22, 103], [16, 101]], P.rojo); t.rect(16, 96, 12, 3, P.flor); });
  espuma(l, 28, 132, 137);
}

export function bote(l: Lienzo, v: number): void {
  // Remo del lado de allá
  parte(l, (t) => { t.linea(14, 12, 6, 4, P.madera); pol(t, [[3, 2], [7, 2], [9, 6], [6, 7]], P.maderaLuz); });
  parte(l, (t) => {
    pol(t, [[3, 11], [12, 9], [34, 9], [45, 7], [41, 17], [34, 23], [12, 23], [6, 18]], P.madera);
    sobre(t, (x, y) => {
      let q: number = y % 4 === 1 ? P.maderaSombra : P.madera;
      if (y >= 18) q = y === 18 ? P.maderaHonda : P.maderaSombra;
      if (y >= 14 && y < 17) q = v ? (y === 14 ? P.rojoLuz : P.rojo) : y === 14 ? P.hueso : P.calSombra;
      t.punto(x, y, q);
    });
    // El interior con sus bancadas
    pol(t, [[7, 11], [13, 10], [34, 10], [41, 9], [37, 14], [11, 14]], P.maderaHonda);
    for (const x of [16, 28]) { t.rect(x, 10, 4, 4, P.maderaLuz); t.rect(x, 13, 4, 1, P.madera); }
    t.linea(4, 10, 12, 8, P.tierraLuz);
    t.rect(12, 8, 23, 1, P.tierraLuz);
  });
  if (v) { fardo(l, 20, 4, 11, 8, 27); }
  parte(l, (t) => { t.linea(26, 11, 38, 21, P.maderaLuz); pol(t, [[36, 19], [40, 20], [44, 24], [40, 25]], P.tierra); });
  espuma(l, 7, 42, 24);
}
