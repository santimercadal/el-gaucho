/** Los frentes de capilla, iglesia, azotea y portón, los yuyos altos y los íconos del caballo. */
import { Lienzo, SOMBRA, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { parte, pol, tenir, type Pt } from './objetos.ts';
import type { Extra } from './extras.ts';

/** Recorre lo ya pintado de una pieza. */
export function sobre(t: Lienzo, fn: (x: number, y: number, q: number) => void): void {
  for (let y = 0; y < t.al; y++)
    for (let x = 0; x < t.an; x++) {
      const q = t.leer(x, y);
      if (q) fn(x, y, q);
    }
}

// ───────────────────────── Monte, sierra y bañado ─────────────────────────

export function cardo(l: Lienzo, v: number): void {
  l.sombra(1, 16, 14, 5);
  const [hoja, luz, nervio] = v ? [P.secoSombra, P.seco, P.pajaLuz] : [P.pastoSombra, P.pasto, P.calSombra];
  // Hojas dentadas en roseta
  parte(l, (t) => {
    for (const [x, y] of [[1, 14], [2, 10], [14, 13], [13, 9], [5, 8], [11, 7], [3, 18], [13, 18]] as Pt[]) {
      t.linea(8, 18, x, y, hoja, 2);
      t.linea(8, 17, x, y, x < 8 ? luz : hoja);
      const mx = (8 + x) >> 1;
      const my = (18 + y) >> 1;
      t.punto(mx + (x < 8 ? -1 : 1), my - 1, luz);
      t.punto(x, y, nervio);
    }
    t.linea(8, 19, 8, 13, nervio);
  }, P.hojaHonda);
  // Varas con sus cabezuelas
  for (const [x, y] of (v ? [[8, 3], [4, 7]] : [[8, 2], [3, 6], [12, 5]]) as Pt[])
    parte(l, (t) => {
      t.linea(8, 16, x, y + 3, v ? P.pajaSombra : P.pastoSombra);
      t.rect(x - 1, y + 2, 3, 2, v ? P.pajaSombra : P.pasto);
      t.rect(x - 1, y, 3, 2, v ? P.paja : P.florVioleta);
      t.punto(x, y - 1, v ? P.pajaLuz : P.rosado);
      t.punto(x - 1, y, v ? P.pajaLuz : P.rosado);
    }, P.hojaHonda);
}

// ───────────────────────── Capilla, iglesia y azotea ─────────────────────────

/** Pared encalada de frente, con sombra al costado derecho, zócalo y revoque saltado. */
export function encalado(t: Lienzo, x0: number, y0: number, x1: number, y1: number, saltado: Pt[] = [], base: number = P.cal): void {
  const [luz, sombra] = base === P.cal ? [P.hueso, P.calSombra] : [P.tierraLuz, P.tierraSombra];
  t.rect(x0, y0, x1 - x0, y1 - y0, base);
  t.rect(x0, y0, 2, y1 - y0, luz);
  t.rect(x1 - 5, y0, 5, y1 - y0, sombra);
  t.rect(x0, y1 - 6, x1 - x0, 6, P.tierraSombra);
  t.rect(x0, y1 - 6, x1 - x0, 1, P.tierra);
  t.rect(x0, y1 - 2, x1 - x0, 2, P.tierraHonda);
  for (const [x, y] of saltado) {
    t.rect(x, y, 5, 2, sombra);
    t.rect(x + 1, y + 2, 3, 1, sombra);
    t.rect(x + 1, y, 3, 1, P.tierra);
  }
  // Manchas de humedad al pie
  for (let x = x0 + 2; x < x1 - 6; x += 3) if (azar(x, y1, 231) < 0.45) t.rect(x, y1 - 7 - (azar(x, y1, 232) < 0.3 ? 1 : 0), 2, 1, sombra);
}
/** Faldón de tejas: canales verticales y hiladas. */
export function tejas(t: Lienzo, pts: Pt[], sombra: boolean): void {
  const m = new Lienzo(t.an, t.al);
  pol(m, pts, 1);
  sobre(m, (x, y) => {
    const fila = (y + ((x >> 2) & 1) * 2) % 6;
    const canal = x % 4;
    let q: number = canal === 0 ? P.tejaLuz : canal === 3 ? P.tejaSombra : P.teja;
    if (sombra) q = canal === 3 ? P.maderaHonda : canal === 0 ? P.teja : P.tejaSombra;
    if (fila === 0) q = sombra ? P.maderaHonda : P.tejaSombra;
    else if (fila === 1 && canal < 2 && !sombra) q = P.tejaLuz;
    t.punto(x, y, q);
  });
}
/** Vano de medio punto. */
export function arco(t: Lienzo, x: number, y: number, an: number, al: number, color: number): void {
  t.elipse(x, y, an, an, color);
  t.rect(x, y + (an >> 1), an, al - (an >> 1), color);
}
export function portada(l: Lienzo, x: number, y: number, an: number, al: number): void {
  parte(l, (t) => { arco(t, x - 3, y - 3, an + 6, al + 3, P.piedraLuz); t.rect(x + an + 1, y + (an >> 1), 2, al - (an >> 1), P.piedra); });
  parte(l, (t) => {
    arco(t, x, y, an, al, P.madera);
    sobre(t, (i, j) => {
      if ((i - x) % 4 === 3) t.punto(i, j, P.maderaSombra);
      if (j < y + 4) t.punto(i, j, P.maderaHonda);
    });
    t.rect(x + (an >> 1) - 1, y + 1, 2, al - 1, P.maderaHonda);
    for (const j of [y + (an >> 1), y + al - 8]) for (let i = x + 2; i < x + an - 1; i += 4) t.punto(i, j, P.piedraLuz);
    for (const i of [x + (an >> 1) - 4, x + (an >> 1) + 2]) t.rect(i, y + al - 14, 2, 2, P.linea);
  });
  parte(l, (t) => { t.rect(x - 4, y + al, an + 8, 3, P.piedra); t.rect(x - 4, y + al, an + 8, 1, P.piedraLuz); });
}
export function campana(t: Lienzo, x: number, y: number): void {
  t.rect(x + 2, y, 2, 2, P.maderaSombra);
  pol(t, [[x + 1, y + 2], [x + 5, y + 2], [x + 6, y + 8], [x + 7, y + 10], [x - 1, y + 10], [x, y + 8]], P.paja);
  t.rect(x + 1, y + 3, 2, 5, P.pajaLuz);
  t.rect(x + 4, y + 3, 1, 6, P.pajaSombra);
  t.rect(x - 1, y + 9, 8, 1, P.pajaSombra);
  t.rect(x + 2, y + 10, 2, 2, P.pajaHonda);
}
export function cruz(l: Lienzo, x: number, y: number, al: number): void {
  parte(l, (t) => {
    t.rect(x - 1, y, 2, al, P.madera);
    t.rect(x - 4, y + 3, 8, 2, P.madera);
    t.rect(x - 4, y + 3, 4, 1, P.maderaLuz);
    t.rect(x - 1, y, 1, al, P.maderaLuz);
  });
}
/** Ventana con reja de hierro, poyo y dintel. */
export function reja(l: Lienzo, x: number, y: number, an: number, al: number): void {
  parte(l, (t) => { t.rect(x - 2, y - 2, an + 4, al + 4, P.maderaLuz); t.rect(x, y, an, al, P.maderaHonda); });
  parte(l, (t) => {
    for (let i = x + 1; i < x + an; i += 3) { t.rect(i, y - 2, 1, al + 4, P.piedraSombra); t.punto(i, y - 2, P.piedraLuz); }
    t.rect(x - 2, y + 2, an + 4, 1, P.piedraSombra);
    t.rect(x - 2, y + al - 3, an + 4, 1, P.piedraSombra);
  }, P.linea);
  parte(l, (t) => { t.rect(x - 3, y + al + 2, an + 6, 3, P.piedraLuz); t.rect(x - 3, y + al + 4, an + 6, 1, P.piedra); });
}
/** Cornisa: listel saliente con su sombra abajo. */
export function cornisa(l: Lienzo, x0: number, x1: number, y: number): void {
  parte(l, (t) => { t.rect(x0, y, x1 - x0, 4, P.cal); t.rect(x0, y, x1 - x0, 1, P.hueso); t.rect(x0, y + 3, x1 - x0, 1, P.calHonda); });
  for (let x = x0 + 1; x < x1 - 1; x++) tenir(l, x, y + 5, P.calHonda);
}

export function capilla(l: Lienzo, v: number): void {
  l.sombra(3, 96, 90, 15);
  // La nave vista de frente: el techo a dos aguas corre hacia atrás.
  parte(l, (t) => tejas(t, [[4, 66], [28, 38], [48, 36], [48, 66]], false));
  parte(l, (t) => tejas(t, [[48, 36], [68, 38], [92, 66], [48, 66]], true));
  parte(l, (t) => {
    pol(t, [[14, 62], [48, 34], [82, 62]], P.cal);
    encalado(t, 14, 62, 82, 109, v ? [[20, 90], [68, 72]] : [[19, 72], [66, 92], [24, 96]]);
    pol(t, [[48, 34], [82, 62], [77, 62], [48, 39]], P.calSombra);
  });
  // Alero de tejas que remata el hastial
  for (const lado of [0, 1]) parte(l, (t) => tejas(t, lado ? [[48, 31], [93, 67], [88, 69], [48, 37]] : [[48, 31], [3, 67], [8, 69], [48, 37]], lado === 1));
  // Contrafuertes
  if (v) for (const x of [11, 79]) parte(l, (t) => { pol(t, [[x + 1, 74], [x + 5, 74], [x + 7, 108], [x - 1, 108]], x < 40 ? P.cal : P.calSombra); t.rect(x, 73, 7, 2, P.teja); t.rect(x - 1, 106, 9, 2, P.tierraSombra); });
  // Espadaña: el muro de la campana sobre la puerta
  parte(l, (t) => {
    encalado(t, 35, 14, 61, 45);
    t.rect(35, 38, 26, 7, P.cal);
    t.rect(56, 38, 5, 7, P.calSombra);
    arco(t, 41, 19, 14, 20, P.maderaHonda);
  });
  parte(l, (t) => campana(t, 45, 22));
  cornisa(l, 32, 64, 39);
  parte(l, (t) => { pol(t, v ? [[33, 16], [37, 9], [59, 9], [63, 16]] : [[33, 16], [48, 6], [63, 16]], P.cal); t.rect(33, 14, 30, 2, P.calSombra); });
  parte(l, (t) => tejas(t, v ? [[31, 12], [35, 7], [61, 7], [65, 12]] : [[32, 15], [48, 4], [64, 15], [60, 16], [48, 8], [36, 16]], false));
  cruz(l, 48, 1, 8);
  // Óculo y puerta
  parte(l, (t) => { t.elipse(41, 50, 14, 12, P.piedraLuz); });
  parte(l, (t) => { t.elipse(44, 52, 8, 8, P.aguaHonda); t.rect(47, 52, 2, 8, P.piedra); t.rect(44, 55, 8, 2, P.piedra); t.punto(45, 54, P.aguaLuz); });
  portada(l, 39, 78, 18, 28);
  reja(l, 22, 82, 7, 9);
  reja(l, 67, 82, 7, 9);
  if (v) cruz(l, 90, 95, 14);
}

export function iglesia(l: Lienzo, v: number): void {
  l.sombra(4, 119, 136, 17);
  // La torre va a un costado: a la derecha en la primera, a la izquierda en la segunda.
  const tx = v ? 6 : 100;
  const nx = v ? 40 : 6;
  // Techo de la nave, detrás de la fachada
  parte(l, (t) => tejas(t, [[nx + 2, 70], [nx + 18, 42], [nx + 48, 40], [nx + 48, 70]], false));
  parte(l, (t) => tejas(t, [[nx + 48, 40], [nx + 80, 42], [nx + 96, 70], [nx + 48, 70]], true));
  // Fachada con su frontón
  parte(l, (t) => {
    encalado(t, nx + 6, 66, nx + 92, 133, [[nx + 14, 118], [nx + 74, 90], [nx + 66, 120]]);
    pol(t, [[nx + 10, 66], [nx + 16, 58], [nx + 32, 55], [nx + 38, 44], [nx + 49, 39], [nx + 60, 44], [nx + 66, 55], [nx + 82, 58], [nx + 88, 66]], P.cal);
    pol(t, [[nx + 60, 44], [nx + 66, 55], [nx + 82, 58], [nx + 88, 66], [nx + 82, 66], [nx + 62, 56]], P.calSombra);
    t.linea(nx + 16, 58, nx + 32, 55, P.hueso);
    t.linea(nx + 38, 44, nx + 49, 39, P.hueso);
  });
  // Pilastras
  for (const x of [nx + 8, nx + 26, nx + 68, nx + 86])
    parte(l, (t) => { t.rect(x, 68, 5, 62, P.cal); t.rect(x, 68, 1, 62, P.hueso); t.rect(x + 3, 68, 2, 62, P.calSombra); t.rect(x - 1, 68, 7, 3, P.piedraLuz); t.rect(x - 1, 126, 7, 5, P.piedra); });
  cornisa(l, nx + 4, nx + 94, 64);
  for (const x of [nx + 9, nx + 87]) parte(l, (t) => { t.rect(x, 55, 3, 5, P.piedraLuz); t.elipse(x - 1, 51, 5, 5, P.piedraLuz); t.punto(x + 2, 54, P.piedra); });
  cruz(l, nx + 49, 27, 13);
  parte(l, (t) => { t.elipse(nx + 41, 48, 16, 14, P.piedraLuz); });
  parte(l, (t) => { t.elipse(nx + 44, 50, 10, 10, P.aguaHonda); t.rect(nx + 48, 50, 2, 10, P.piedra); t.rect(nx + 44, 54, 10, 2, P.piedra); t.punto(nx + 46, 52, P.aguaLuz); t.punto(nx + 45, 53, P.aguaLuz); });
  portada(l, nx + 37, 92, 24, 38);
  reja(l, nx + 16, 98, 7, 12);
  reja(l, nx + 75, 98, 7, 12);
  // La torre: fuste, campanario con arco, media naranja y cruz
  parte(l, (t) => encalado(t, tx + 3, 56, tx + 35, 133, [[tx + 8, 108], [tx + 20, 76]]));
  cornisa(l, tx, tx + 38, 56);
  parte(l, (t) => { encalado(t, tx + 6, 30, tx + 32, 58); t.rect(tx + 6, 52, 21, 6, P.cal); t.rect(tx + 27, 52, 5, 6, P.calSombra); arco(t, tx + 11, 33, 16, 22, P.maderaHonda); });
  parte(l, (t) => campana(t, tx + 16, 37));
  cornisa(l, tx + 3, tx + 35, 28);
  parte(l, (t) => {
    t.elipse(tx + 7, 14, 24, 26, P.cal);
    t.rect(tx, 28, 38, 14, 0);
    // Azulejos en la media naranja
    sobre(t, (x, y) => {
      const u = x - tx - 19;
      let q: number = v ? (u < -6 ? P.tejaLuz : u > 4 ? P.tejaSombra : P.teja) : u < -6 ? P.aguaLuz : u > 4 ? P.azul : P.agua;
      if (Math.abs(u) === 4 || Math.abs(u) === 10 || u === 0) q = v ? P.tejaSombra : P.hueso;
      if (y === 27) q = P.calSombra;
      t.punto(x, y, q);
    });
  });
  parte(l, (t) => { t.rect(tx + 16, 9, 6, 6, P.cal); t.rect(tx + 20, 9, 2, 6, P.calSombra); t.rect(tx + 15, 8, 8, 2, P.piedraLuz); });
  cruz(l, tx + 19, 1, 8);
  reja(l, tx + 15, 68, 8, 11);
  reja(l, tx + 15, 100, 8, 11);
}

export function azotea(l: Lienzo, v: number): void {
  const base = v ? P.tierraLuz : P.cal;
  const oscura = v ? P.tierraSombra : P.calSombra;
  l.sombra(1, 66, 110, 14);
  // La azotea de baldosa, vista apenas desde arriba
  parte(l, (t) => {
    t.rect(7, 10, 98, 22, P.tierra);
    for (let y = 10; y < 32; y += 6) {
      t.rect(7, y, 98, 1, P.tierraSombra);
      for (let x = 11 + (y % 12); x < 104; x += 12) t.rect(x, y + 1, 1, 5, P.tierraSombra);
    }
    for (let x = 14; x < 100; x += 23) t.rect(x, 17 + (x % 3) * 4, 9, 2, P.tierraLuz);
    t.rect(7, 10, 98, 5, P.tierraSombra);
  });
  // Pretil del fondo y de los costados
  parte(l, (t) => { t.rect(5, 5, 102, 7, base); t.rect(5, 5, 102, 2, P.hueso); t.rect(5, 11, 102, 1, P.calHonda); });
  for (const x of [5, 101]) parte(l, (t) => { t.rect(x, 7, 6, 26, base); t.rect(x + 4, 9, 2, 24, oscura); t.rect(x, 7, 2, 26, P.hueso); });
  // Una chimenea
  const hx = v ? 20 : 82;
  parte(l, (t) => { t.rect(hx, 2, 10, 16, base); t.rect(hx + 7, 4, 3, 14, P.calHonda); t.rect(hx - 1, 2, 12, 3, P.teja); t.rect(hx + 2, 7, 4, 3, P.maderaHonda); });
  // Frente
  parte(l, (t) => encalado(t, 5, 34, 107, 78, v ? [[12, 66], [90, 44], [70, 68]] : [[40, 40], [96, 62], [11, 68]], base));
  // Pretil del frente, con pilarcitos
  parte(l, (t) => { t.rect(5, 26, 102, 8, base); t.rect(5, 26, 102, 2, P.hueso); });
  for (const x of v ? [5, 55, 99] : [5, 36, 68, 99]) parte(l, (t) => { t.rect(x, 22, 8, 12, base); t.rect(x + 5, 24, 3, 10, oscura); t.rect(x - 1, 21, 10, 3, P.teja); t.rect(x - 1, 21, 10, 1, P.tejaLuz); });
  cornisa(l, 3, 109, 33);
  // Caños de desagüe
  for (const x of v ? [44, 76] : [24, 86]) parte(l, (t) => { t.rect(x, 35, 3, 4, P.teja); t.rect(x, 39, 3, 1, P.maderaHonda); });
  // Puerta con su marco y dos ventanas enrejadas
  const px = v ? 24 : 48;
  parte(l, (t) => { t.rect(px - 3, 47, 22, 29, P.piedraLuz); t.rect(px + 17, 47, 2, 29, P.piedra); });
  parte(l, (t) => {
    t.rect(px, 50, 16, 26, P.madera);
    for (let x = px + 3; x < px + 16; x += 4) t.rect(x, 50, 1, 26, P.maderaSombra);
    t.rect(px, 50, 16, 3, P.maderaHonda);
    t.rect(px + 8, 50, 1, 26, P.maderaHonda);
    t.rect(px + 5, 63, 2, 2, P.linea);
    t.rect(px + 10, 63, 2, 2, P.linea);
  });
  parte(l, (t) => { t.rect(px - 4, 76, 24, 3, P.piedra); t.rect(px - 4, 76, 24, 1, P.piedraLuz); });
  for (const x of v ? [58, 84] : [18, 82]) reja(l, x, 50, 12, 15);
}

// ───────────────────────── La muralla de Montevideo ─────────────────────────

/**
 * Un tramo de cortina: parapeto con almenas, adarve, cordón y el paramento de sillares. 'arriba' es la fila de las
 * almenas y el pie queda 48 filas más abajo. Se repite cada 16 px: empalma consigo misma y con el portón.
 */
function cortina(l: Lienzo, x0: number, x1: number, arriba: number, variante: number): void {
  for (let x = x0; x < x1; x++) {
    const u = x % 16;
    const col = (j: number, q: number): void => l.punto(x, arriba + j, q);
    // Almenas: macizo de 10 y cañonera de 6
    if (u < 10) {
      col(1, P.linea);
      for (let j = 2; j < 9; j++) col(j, u === 9 ? P.linea : u === 0 ? P.piedraLuz : u >= 7 ? P.piedraSombra : j < 4 ? P.piedraLuz : P.piedra);
    } else {
      col(6, P.linea);
      col(7, P.piedraSombra);
      col(8, P.piedraSombra);
      if (u === 15) for (let j = 2; j < 7; j++) col(j, P.linea);
    }
    col(9, P.linea);
    // Adarve, visto desde arriba
    for (let j = 10; j < 15; j++) col(j, j === 10 ? P.calHonda : (x + j * 5) % 13 === 0 ? P.piedra : P.piedraLuz);
    // Cordón: la moldura redonda
    col(15, P.linea); col(16, P.hueso); col(17, P.piedraLuz); col(18, P.piedraSombra); col(19, P.linea);
    // Sillares en hiladas trabadas
    for (let j = 20; j < 48; j++) {
      const fila = Math.floor((j - 20) / 7);
      const k = (j - 20) % 7;
      const s = (x + (fila & 1) * 8) % 16;
      const sillar = Math.floor(((x % 64) + (fila & 1) * 8) / 16) % 4;
      let q: number = azar(sillar, fila, 261 + variante) < 0.3 ? P.calHonda : P.piedra;
      if (k === 1 || s === 1) q = P.piedraLuz;
      if (k === 6 || s === 15) q = P.piedraSombra;
      if (k === 0 || s === 0) q = P.lineaSuave;
      if (k > 1 && k < 6 && s > 1 && s < 15 && azar(x % 64, j, 262 + variante) < 0.04) q = P.piedraSombra;
      // Verdín al pie
      if (j > 40 && azar((x % 64) >> 1, j >> 1, 263 + variante) < (j - 40) * 0.05) q = P.pastoHondo;
      col(j, q);
    }
    col(48, P.linea);
    l.punto(x, arriba + 49, SOMBRA);
  }
}

export function porton(l: Lienzo, v: number): void {
  cortina(l, 0, 96, 33, 0);
  // La portada: cuerpo más alto y saliente, con frontón
  parte(l, (t) => {
    t.rect(14, 20, 68, 62, P.piedraLuz);
    t.rect(77, 20, 5, 62, P.piedra);
    for (let y = 26; y < 82; y += 8) {
      t.rect(14, y, 68, 1, P.piedraSombra);
      for (let x = 20 + ((y >> 3) & 1) * 7; x < 80; x += 14) t.rect(x, y + 1, 1, Math.min(7, 81 - y), P.piedraSombra);
    }
    t.rect(14, 76, 68, 6, P.piedra);
    t.rect(14, 76, 68, 1, P.piedraLuz);
  });
  parte(l, (t) => { pol(t, [[16, 18], [34, 8], [48, 2], [62, 8], [80, 18]], P.piedraLuz); pol(t, [[48, 2], [62, 8], [80, 18], [70, 18], [48, 7]], P.piedra); });
  // Escudo en el frontón
  parte(l, (t) => { pol(t, [[43, 8], [53, 8], [52, 14], [48, 17], [44, 14]], P.cal); t.rect(44, 9, 4, 3, P.rojo); t.rect(48, 12, 4, 2, P.azul); t.rect(45, 6, 6, 2, P.paja); });
  cornisa(l, 11, 85, 18);
  for (const x of [13, 78]) parte(l, (t) => { t.rect(x, 12, 5, 6, P.piedra); t.elipse(x - 1, 7, 7, 6, P.piedraLuz); });
  // El arco de dovelas y las dos hojas de madera, cerradas
  parte(l, (t) => {
    arco(t, 23, 26, 50, 56, P.cal);
    sobre(t, (x, y) => {
      const hilada = y < 51 ? Math.floor((Math.atan2(51 - y, x - 47.5) / Math.PI) * 9) : Math.floor((y - 51) / 8);
      if (hilada % 2) t.punto(x, y, P.calHonda);
    });
    pol(t, [[45, 24], [51, 24], [50, 33], [46, 33]], P.piedraLuz);
  });
  parte(l, (t) => {
    arco(t, 29, 32, 38, 50, P.madera);
    sobre(t, (x, y) => {
      let q: number = (x - 29) % 5 === 4 ? P.maderaSombra : (x - 29) % 5 === 0 ? P.maderaLuz : P.madera;
      if (x > 47) q = q === P.maderaLuz ? P.madera : q === P.madera ? P.maderaSombra : P.maderaHonda;
      if (y < 39) q = P.maderaHonda;
      t.punto(x, y, q);
    });
    t.rect(47, 33, 2, 49, P.linea);
    // Herrajes: fajas de hierro con sus clavos
    for (const y of [46, 60, 74]) {
      for (let x = 30; x < 66; x++) { tenir(t, x, y, P.piedraSombra); tenir(t, x, y + 1, P.linea); }
      for (let x = 32; x < 66; x += 5) tenir(t, x, y, P.piedraLuz);
    }
    for (const x of [43, 51]) { t.rect(x, 63, 2, 4, P.piedra); t.rect(x, 63, 2, 1, P.piedraLuz); }
  });
  // La segunda tiene el postigo abierto en una hoja.
  if (v) parte(l, (t) => { arco(t, 51, 58, 12, 24, P.maderaHonda); t.rect(51, 62, 2, 20, P.maderaSombra); });
  parte(l, (t) => { t.rect(25, 80, 46, 2, P.piedra); t.rect(25, 80, 46, 1, P.piedraLuz); });
}

// ───────────────────────── Íconos de la pantalla ─────────────────────────

function icono(filas: string[], col: Record<string, number>, lado: number): () => Lienzo {
  return () => {
    const l = new Lienzo(lado, lado);
    filas.forEach((f, y) => { for (let x = 0; x < f.length; x++) if (f[x] !== '.') l.punto(x, y, col[f[x]!]!); });
    return l.contorno(P.linea);
  };
}

const ICONOS: Extra[] = [
  // Los dos de las barras del caballo van del tamaño de los demás de esa columna.
  { nombre: 'icono-aire', dibujar: icono([
    '.........',
    '....aa...',
    '......a..',
    '.aaaaaa..',
    '.........',
    '.llllll..',
    '......l..',
    '....ll...',
    '.........',
  ], { a: P.aguaLuz, l: P.espuma }, 9) },
  // Una pierna de bota a la carrera.
  { nombre: 'icono-aguante', dibujar: icono([
    '.........',
    '..mmm....',
    '..mMm....',
    '.e.mMm...',
    '...mMm...',
    'ee.mMMm..',
    '...mMMMm.',
    '.e.tttttt',
    '.........',
  ], { m: P.maderaLuz, M: P.madera, t: P.maderaHonda, e: P.espuma }, 9) },
  // Los tres que se suman a los botones del teléfono.
  { nombre: 'icono-correr', dibujar: icono([
    '................',
    '.........WWW....',
    '........WWWWw...',
    '........WWWWw...',
    '.........Www....',
    '.....WWWWWw.....',
    '...WWWWWWWw.WW..',
    '..WWw.WWWwWWWw..',
    '..Ww.WWWWw.ww...',
    '.....WWWWw......',
    '....WWWWWWw.....',
    '....WWw.WWWw....',
    '.WWWWw...WWw....',
    '.WWWw....WWw....',
    '.........WWWw...',
    '................',
  ], { W: P.hueso, w: P.calSombra }, 16) },
  { nombre: 'icono-herradura', dibujar: icono([
    '................',
    '.....PPPPPP.....',
    '...PPPPPPPPPp...',
    '..PPqPpppPqppp..',
    '..PPPp....pppp..',
    '.PPpp......pppp.',
    '.Pqpp......ppqp.',
    '.PPpp......pppp.',
    '.PPpp......pppp.',
    '.Pqpp......ppqp.',
    '..PPpp....pppp..',
    '..PPpp....pppp..',
    '..Pqpp....ppqp..',
    '.PPPpp....ppppp.',
    '.PPPp......pppp.',
    '................',
  ], { P: P.piedraLuz, p: P.piedra, q: P.linea }, 16) },
  { nombre: 'icono-mapa', dibujar: icono([
    '................',
    '................',
    '.WWW..wwww..WWW.',
    '.WWWWWwwwwWWWWW.',
    '.WWWWWwwwwWWrWr.',
    '.WWaWWwwwwWWWrW.',
    '.WWaaWwwwwWWrWr.',
    '.WWWaawwwwrWWWW.',
    '.WWWWaawwrWWWWW.',
    '.WWWWWawrwWWWWW.',
    '.WrrWWaawwWWWWW.',
    '.WWWrrwawwWWWWW.',
    '.WWWWWwaawWWWWW.',
    '.WWW..wwww..WWW.',
    '................',
    '................',
  ], { W: P.papelLuz, w: P.papelSombra, a: P.agua, r: P.rojo }, 16) },
  { nombre: 'icono-fondo', dibujar: icono([
    '.........',
    '....l....',
    '.l..p..l.',
    '.pl.p.lp.',
    '..p.p.p..',
    '..pppppp.',
    '...ppp...',
    '...sss...',
    '.........',
  ], { l: P.pastoLuz, p: P.pasto, s: P.pastoSombra }, 9) },
];

export const DEL_PAIS: Extra[] = ICONOS;
