/**
 * Lo que sumó el país: monte, sierra y bañado, las construcciones de pueblos y tolderías, la muralla,
 * los animales silvestres, los íconos del caballo y la carreta del tropero. Mismo trazo que objetos.ts.
 */
import { Lienzo, SOMBRA, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { brizna, copa, dibujarObjeto, palo, parte, pol, tenir, volumen, type Pt } from './objetos.ts';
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

/** Racimo de flor de ceibo: gajos colorados que cuelgan, como crestas. */
function flores(t: Lienzo, x: number, y: number, v: number): void {
  const gajo = (dx: number, dy: number): void => {
    t.rect(x + dx, y + dy, 3, 1, P.rojoLuz);
    t.rect(x + dx, y + dy + 1, 3, 1, P.rojo);
    t.punto(x + dx, y + dy + 1, P.rojoLuz);
    t.rect(x + dx + 1, y + dy + 2, 2, 1, P.rojoSombra);
  };
  gajo(0, 0);
  gajo(v & 1 ? -2 : 2, 2);
  gajo(v & 2 ? 1 : -1, 4);
  t.punto(x + 1, y, P.fuego);
}

export function ceibo(l: Lienzo, v: number): void {
  l.sombra(6, 49, 44, 11);
  // Tronco retorcido y arrugado
  parte(l, (t) => {
    pol(t, v ? [[22, 30], [29, 32], [28, 40], [33, 47], [31, 53], [37, 58], [29, 56], [26, 58], [22, 55], [17, 58], [21, 51], [24, 45], [20, 38]]
      : [[24, 29], [32, 30], [34, 39], [30, 46], [31, 53], [36, 58], [28, 56], [25, 58], [21, 55], [16, 58], [21, 50], [20, 42], [25, 36]], P.tierraSombra);
    volumen(t, P.tierraSombra, P.tierra, P.tierraHonda, 2);
    t.linea(27, 33, 24, 44, P.tierraHonda);
    t.linea(24, 44, 27, 54, P.tierraHonda);
    t.linea(30, 40, 28, 50, P.tierra);
    t.linea(26, 34, 13, 25, P.tierraSombra, 3);
    t.linea(28, 33, 42, 22, P.tierraHonda, 3);
    t.linea(27, 32, v ? 22 : 33, 18, P.tierraSombra, 2);
    t.elipse(v ? 24 : 26, 44, 4, 5, P.tierraHonda);
  });
  const g: [number, number, number, number][] = v
    ? [[24, 12, 13, 9], [39, 18, 12, 9], [12, 22, 10, 9], [28, 24, 14, 9], [44, 29, 8, 7]]
    : [[30, 12, 14, 9], [16, 18, 12, 10], [42, 22, 11, 9], [26, 25, 15, 9], [10, 29, 8, 7]];
  parte(l, (t) => {
    g.forEach(([x, y, rx, ry], i) => copa(t, x, y, rx, ry, i * 7 + v * 23 + 200, true));
    // Flores: racimos repartidos en grilla corrida, para que ninguno quede amontonado.
    let n = 0;
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 7; i++) {
        const x = 3 + i * 8 + (j & 1) * 4 + Math.floor(azar(i, j, 210 + v) * 3);
        const y = 4 + j * 6 + Math.floor(azar(i, j, 211 + v) * 3);
        if (azar(i, j, 212 + v) < (v ? 0.75 : 0.6) && t.leer(x, y + 1) && t.leer(x, y + 5)) flores(t, x, y, n++);
      }
  }, P.hojaHonda);
  // Un par de flores caídas
  for (const [x, y] of [[12, 55], [42, 53], [38, 57]] as Pt[]) { l.rect(x, y, 2, 1, P.rojoLuz); l.punto(x + 1, y + 1, P.rojoSombra); }
}

/** Una hoja de butiá: el nervio en arco y los folíolos que caen a los lados. */
function penca(l: Lienzo, x0: number, y0: number, mx: number, my: number, x1: number, y1: number, tono: 0 | 1 | 2): void {
  const [clara, base, sombra] = ([[P.pastoSombra, P.pastoHondo, P.hojaHonda], [P.pasto, P.pastoSombra, P.pastoHondo], [P.pastoLuz, P.pasto, P.pastoSombra]] as const)[tono];
  parte(l, (t) => {
    const en = (k: number): Pt => [Math.round((1 - k) * (1 - k) * x0 + 2 * (1 - k) * k * mx + k * k * x1), Math.round((1 - k) * (1 - k) * y0 + 2 * (1 - k) * k * my + k * k * y1)];
    const dir = x1 >= x0 ? 1 : -1;
    for (let i = 2; i <= 17; i += 1) {
      const k = i / 18;
      const [x, y] = en(k);
      const largo = Math.round(3 + Math.sin(k * 2.7) * 7);
      // Folíolos de abajo, largos y colgantes; los de arriba, cortos y parados.
      if (i % 2 === 0) {
        t.linea(x, y, x + dir * Math.round(largo * 0.35), y + largo, sombra);
        t.linea(x, y - 1, x + dir * Math.round(largo * 0.55), y - Math.round(largo * 0.25), base);
      } else t.linea(x, y, x + dir * Math.round(largo * 0.25), y + largo - 2, base);
    }
    let [px, py] = en(0);
    for (let i = 1; i <= 20; i++) {
      const [x, y] = en(i / 20);
      t.linea(px, py, x, y, clara);
      if (i < 12) t.linea(px, py + 1, x, y + 1, base);
      [px, py] = [x, y];
    }
  }, P.hojaHonda);
}

export function palmera(l: Lienzo, v: number): void {
  // cy: de dónde salen las hojas. La segunda es más baja y gorda.
  const cy = v ? 42 : 24;
  const g = v ? 11 : 9;
  l.sombra(13, 87, 30, 9);
  parte(l, (t) => {
    const x = 28 - (g >> 1);
    pol(t, [[x, cy + 2], [x + g, cy + 2], [x + g, 86], [x + g + 3, 93], [x + g - 2, 92], [28, 94], [x + 2, 92], [x - 3, 93], [x, 86]], P.madera);
    sobre(t, (i, j) => {
      const u = i - x;
      // Cilindro y los anillos de las hojas que se fueron cayendo, quebrados.
      let q: number = u < 2 ? P.maderaLuz : u >= g - 3 ? P.maderaSombra : P.madera;
      const anillo = (j + ((u >> 1) & 1) * 2) % 5;
      if (anillo === 0) q = u >= g - 3 ? P.maderaHonda : P.maderaSombra;
      else if (anillo === 1) q = u >= g - 3 ? P.madera : u < 4 ? P.tierra : P.maderaLuz;
      // Arriba quedan los cabos secos de las pencas viejas.
      if (j < cy + 13) q = (i + j * 2) % 6 < 2 ? P.pajaHonda : (i - j * 2 + 999) % 6 < 2 ? P.pajaSombra : P.maderaSombra;
      t.punto(i, j, q);
    });
  });
  // Cabos cortados que asoman del capitel
  for (const [x, y] of [[28 - (g >> 1) - 2, cy + 8], [28 + (g >> 1), cy + 5], [28 - (g >> 1) - 1, cy + 3]] as Pt[]) parte(l, (t) => t.rect(x, y, 3, 2, P.pajaSombra));
  const c = 28;
  // Las de atrás, oscuras
  penca(l, c, cy, c - 8, cy - 22, c - 20, cy - 8, 0);
  penca(l, c, cy, c + 10, cy - 22, c + 21, cy - 6, 0);
  penca(l, c, cy, c - 16, cy - 6, c - 23, cy + 14, 0);
  penca(l, c, cy, c + 16, cy - 5, c + 23, cy + 15, 0);
  // Los cachos de butiá, colgando: frutos redondos de a racimo
  for (const [x, y] of (v ? [[18, cy + 3], [35, cy + 2]] : [[33, cy + 3]]) as Pt[]) {
    l.linea(x + 2, y - 3, x + 2, y + 2, P.pajaSombra);
    parte(l, (t) => {
      for (const [i, j] of [[0, 0], [3, 0], [1, 2], [-1, 3], [3, 3], [1, 5], [2, 7]] as Pt[]) {
        t.rect(x + i, y + j, 2, 2, P.fuegoLuz);
        t.punto(x + i, y + j, P.pajaLuz);
        t.punto(x + i + 1, y + j + 1, P.fuego);
      }
    }, P.pajaHonda);
  }
  penca(l, c, cy, c - 6, cy - 26 + v * 2, c - 11 - v * 3, cy - 17, 1);
  penca(l, c, cy, c + 7, cy - 26 + v * 2, c + 14 + v * 3, cy - 15, 1);
  penca(l, c, cy - 1, c - 17, cy - 17, c - 24, cy + 3, 2);
  penca(l, c, cy - 1, c + 18, cy - 16, c + 23, cy + 4, 1);
  penca(l, c, cy, c - 3, cy - 30 + v * 3, c + (v ? -13 : 10), cy - 21 + v * 2, 2);
  parte(l, (t) => { t.elipse(c - 4, cy - 3, 8, 7, P.pastoSombra); t.rect(c - 2, cy - 2, 3, 2, P.pasto); }, P.hojaHonda);
}

/** Bloque de granito: la silueta, las caras que miran arriba y las grietas. */
function bloque(l: Lienzo, pts: Pt[], cara: Pt[], grietas: Pt[][]): void {
  parte(l, (t) => {
    pol(t, pts, P.piedra);
    volumen(t, P.piedra, P.piedraLuz, P.piedraSombra, 3);
    pol(t, cara, P.piedraLuz);
    for (const g of grietas) g.slice(1).forEach((p, i) => { t.linea(g[i]![0], g[i]![1], p[0], p[1], P.piedraSombra); tenir(t, p[0] + 1, p[1], P.piedraLuz); });
    // Grano y líquenes
    sobre(t, (x, y, q) => {
      const n = azar(x >> 1, y >> 1, 221);
      if (q === P.piedra && n < 0.07) t.punto(x, y, P.piedraSombra);
      else if (q === P.piedraLuz && n < 0.05) t.punto(x, y, P.hueso);
      else if (n > 0.965) t.punto(x, y, n > 0.985 ? P.seco : P.pastoSombra);
    });
  });
}
function mechonDePasto(l: Lienzo, x: number, y: number, seco: boolean): void {
  parte(l, (t) => {
    const [a, b] = seco ? [P.secoSombra, P.secoLuz] : [P.pastoSombra, P.pastoLuz];
    for (const [dx, dy] of [[-4, -4], [-1, -7], [2, -5], [5, -3]] as Pt[]) brizna(t, x, y, x + dx, y + dy, a, b, 1);
    t.rect(x - 2, y, 5, 1, a);
  }, P.pastoHondo);
}

export function roca(l: Lienzo, v: number): void {
  l.sombra(1, 27, 54, 13);
  if (v === 0) {
    bloque(l, [[10, 30], [12, 14], [19, 5], [30, 3], [37, 9], [39, 24], [36, 33], [14, 34]], [[15, 12], [20, 7], [29, 5], [34, 10], [25, 14]], [[[30, 12], [27, 22], [29, 31]], [[18, 18], [20, 26]]]);
    bloque(l, [[33, 34], [35, 20], [41, 16], [49, 19], [53, 28], [52, 35], [44, 37]], [[37, 21], [42, 18], [48, 20], [45, 24], [38, 25]], [[[45, 25], [44, 33]]]);
    bloque(l, [[3, 35], [5, 25], [11, 21], [19, 24], [21, 33], [17, 37], [7, 37]], [[7, 26], [11, 23], [17, 25], [13, 29], [8, 30]], [[[14, 30], [15, 35]]]);
  } else {
    // Lajas paradas, como las de las cuchillas
    bloque(l, [[14, 34], [20, 12], [27, 4], [31, 7], [30, 33]], [[21, 13], [26, 6], [28, 8], [23, 20]], [[[26, 12], [23, 30]]]);
    bloque(l, [[27, 35], [32, 14], [39, 9], [43, 13], [44, 34]], [[33, 15], [38, 11], [41, 14], [34, 21]], [[[37, 17], [36, 32]]]);
    bloque(l, [[41, 36], [43, 23], [49, 20], [53, 26], [52, 36]], [[44, 24], [49, 22], [51, 26], [45, 28]], []);
    bloque(l, [[3, 36], [7, 27], [16, 24], [24, 30], [26, 37], [8, 38]], [[8, 28], [15, 26], [21, 30], [11, 31]], [[[17, 31], [19, 36]]]);
  }
  mechonDePasto(l, 9, 37, v === 1);
  mechonDePasto(l, 34, 37, true);
  mechonDePasto(l, 48, 37, false);
}

export function junco(l: Lienzo, v: number): void {
  l.sombra(2, 25, 20, 7);
  // Varas finas y derechas, en abanico apretado: cada punta.
  const varas: Pt[] = v ? [[4, 9], [7, 3], [10, 8], [13, 2], [16, 7], [19, 4], [21, 12]] : [[3, 12], [6, 6], [9, 2], [12, 7], [15, 4], [18, 9], [20, 15], [11, 13]];
  parte(l, (t) => {
    varas.forEach(([x, y], i) => {
      const pie = 9 + (i % 4) * 2;
      t.linea(pie, 29, x, y, i % 3 === 0 ? P.pastoHondo : i % 3 === 1 ? P.hojaSombra : P.hoja);
      t.punto(x, y, P.hojaLuz);
    });
    for (const x of [4, 8, 14, 18]) brizna(t, 12, 29, x, 19 + (x % 5), P.hojaSombra, P.hojaLuz, 1);
    for (const [x, y] of [[6, 26], [9, 24], [15, 25], [18, 27], [12, 26]] as Pt[]) brizna(t, 12, 30, x, y, P.pastoHondo, P.pastoSombra);
  }, P.hojaHonda);
  // Las espigas: los plumerillos pardos del junco, o las mazorcas de la totora.
  for (const [x, y] of (v ? [[7, 6], [13, 5], [19, 7]] : [[9, 4], [15, 7]]) as Pt[])
    parte(l, (t) => {
      if (v) { t.rect(x - 1, y, 2, 6, P.madera); t.rect(x - 1, y, 1, 6, P.maderaLuz); }
      else { t.rect(x, y, 2, 2, P.tierraSombra); t.punto(x + 2, y + 1, P.tierra); t.punto(x - 1, y + 2, P.tierraSombra); }
    }, P.maderaHonda);
}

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

// ───────────────────────── Toldo y horno ─────────────────────────

/**
 * Toldo charrúa: bajo y ancho, unas varas clavadas y encima cueros cosidos (o esteras de junco), abierto
 * por un lado. No es un cono ni una carpa. [a verificar: la forma exacta]
 */
export function toldo(l: Lienzo, v: number): void {
  l.sombra(1, 30, 62, 13);
  const silueta: Pt[] = [[3, 39], [4, 22], [8, 12], [16, 8], [32, 6], [50, 8], [57, 12], [60, 22], [61, 39]];
  parte(l, (t) => {
    pol(t, silueta, v ? P.paja : P.madera);
    sobre(t, (x, y) => {
      let q: number;
      if (v) {
        // Esteras: juncos atados en hiladas, con sus ataduras.
        const fila = y % 5;
        q = fila === 0 ? P.pajaHonda : fila === 1 ? P.pajaLuz : (x + Math.floor(y / 5) * 3) % 3 === 0 ? P.pajaSombra : P.paja;
        if ((x + 4) % 13 === 0) q = P.maderaSombra;
        if (x > 48) q = q === P.paja ? P.pajaSombra : q === P.pajaLuz ? P.paja : q;
      } else {
        // Cueros de distinto pelaje, cosidos con tientos.
        const pano = Math.floor((x + (y > 19 ? 9 : 0) + Math.sin(y / 3) * 2) / 17);
        const n = (pano * 2 + (y > 19 ? 1 : 0)) % 4;
        const [b, luz, s] = [[P.madera, P.maderaLuz, P.maderaSombra], [P.tierraSombra, P.tierra, P.tierraHonda], [P.maderaSombra, P.madera, P.maderaHonda], [P.maderaLuz, P.tierra, P.madera]][n]!;
        q = y < 13 ? luz! : x > 49 ? s! : b!;
        if (azar(x >> 1, y >> 1, 241) < 0.06) q = s!;
      }
      t.punto(x, y, q);
    });
    if (!v) {
      // Costuras
      for (let x = 6; x < 60; x++) if (x % 3) tenir(t, x, 19 + Math.round(Math.sin(x / 7)), P.maderaHonda);
      for (const x0 of [15, 32, 48]) for (let y = 8; y < 38; y += 3) { tenir(t, x0 + Math.round(Math.sin(y / 4)), y, P.tierraLuz); tenir(t, x0 + Math.round(Math.sin(y / 4)), y + 1, P.maderaHonda); }
    }
  });
  // La boca: el cuero del frente levantado sobre dos varas, y adentro oscuro
  const bx = v ? 7 : 19;
  parte(l, (t) => {
    pol(t, [[bx, 39], [bx + 3, 27], [bx + 11, 22], [bx + 21, 23], [bx + 30, 20], [bx + 35, 28], [bx + 36, 39]], P.maderaHonda);
    pol(t, [[bx + 5, 39], [bx + 8, 34], [bx + 20, 33], [bx + 30, 35], [bx + 31, 39]], P.tierraSombra);
    t.linea(bx + 10, 35, bx + 20, 35, P.tierra, 2);
    t.elipse(bx + 23, 34, 8, 4, P.cal);
    t.punto(bx + 25, 35, P.calSombra);
  });
  parte(l, (t) => {
    const [base, luz, sombra] = v ? [P.paja, P.pajaLuz, P.pajaSombra] : [P.tierraSombra, P.tierra, P.tierraHonda];
    pol(t, [[bx - 2, 26], [bx + 9, 17], [bx + 21, 19], [bx + 33, 15], [bx + 37, 23], [bx + 32, 22], [bx + 29, 26], [bx + 22, 23], [bx + 12, 24], [bx + 8, 23], [bx + 1, 29]], base);
    volumen(t, base, luz, sombra, 2);
    for (let x = bx + 3; x < bx + 34; x += 5) tenir(t, x, 21, sombra);
  });
  for (const [x, y] of [[bx + 1, 27], [bx + 32, 22]] as Pt[]) parte(l, (t) => t.linea(x, y, x, 40, P.maderaLuz, 2), P.maderaHonda);
  // Puntas de las varas que asoman arriba
  for (const [x, y, dx] of [[9, 9, -2], [22, 3, -1], [42, 3, 1], [55, 9, 2]] as [number, number, number][]) parte(l, (t) => t.linea(x - dx, y + 4, x + dx, y, P.maderaLuz, 2), P.maderaHonda);
  // Estacas al costado y una lanza apoyada
  for (const [x, y] of [[2, 38], [59, 38]] as Pt[]) parte(l, (t) => palo(t, x, y, 2, 4));
  if (v) {
    parte(l, (t) => t.linea(46, 40, 52, 4, P.maderaLuz), P.maderaHonda);
    parte(l, (t) => { pol(t, [[51, 5], [53, 1], [55, 5], [53, 7]], P.piedraLuz); t.rect(51, 7, 2, 4, P.hueso); t.rect(50, 8, 1, 3, P.rojo); }, P.maderaHonda);
  }
}

export function horno(l: Lienzo, v: number): void {
  l.sombra(0, 23, 32, 9);
  // Base de ladrillo, o una mesada de palos
  if (v) {
    for (const x of [5, 23]) parte(l, (t) => palo(t, x, 21, 4, 9));
    parte(l, (t) => { t.rect(2, 20, 28, 4, P.madera); t.rect(2, 20, 28, 1, P.maderaLuz); t.rect(2, 23, 28, 1, P.maderaSombra); });
  } else
    parte(l, (t) => {
      t.rect(3, 21, 26, 9, P.teja);
      t.rect(3, 21, 26, 1, P.tejaLuz);
      t.rect(3, 25, 26, 1, P.tierraHonda);
      for (let x = 8; x < 28; x += 7) { t.rect(x, 22, 1, 3, P.tierraHonda); t.rect(x - 3, 26, 1, 4, P.tierraHonda); }
      t.rect(24, 22, 5, 8, P.tejaSombra);
    });
  // Media naranja de barro
  parte(l, (t) => {
    t.elipse(3, 4, 26, 32, P.tierra);
    t.rect(0, v ? 20 : 21, 32, 20, 0);
    volumen(t, P.tierra, P.tierraLuz, P.tierraSombra, 4);
    sobre(t, (x, y, q) => { if (q === P.tierra && azar(x >> 1, y, 251) < 0.06) t.punto(x, y, P.tierraSombra); });
    t.linea(20, 7, 22, 11, P.tierraHonda);
    t.linea(22, 11, 21, 14, P.tierraHonda);
  });
  // La boca tiznada
  parte(l, (t) => {
    arco(t, 9, 11, 10, v ? 9 : 10, P.maderaHonda);
    t.rect(11, v ? 17 : 18, 6, 2, P.brasa);
    t.rect(12, v ? 16 : 17, 3, 1, P.fuego);
  }, P.tierraHonda);
  l.rect(11, 9, 6, 1, P.maderaSombra);
  l.rect(13, 8, 3, 1, P.tierraHonda);
  // Respiradero
  parte(l, (t) => t.rect(22, 7, 3, 3, P.maderaHonda), P.tierraHonda);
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

export function muralla(l: Lienzo, v: number): void {
  cortina(l, 0, 64, 1, v);
  // La segunda: un desagüe y una mata que creció en las juntas.
  if (v === 0) return;
  parte(l, (t) => { t.rect(30, 29, 4, 4, P.maderaHonda); t.rect(29, 33, 6, 2, P.piedraLuz); });
  for (let y = 36; y < 47; y++) { l.punto(31, y, y < 41 ? P.lineaSuave : P.pastoHondo); if (y % 3) l.punto(32, y, P.piedraSombra); }
  // Yuyos que cuelgan de una junta
  for (const [x, y, largo] of [[46, 27, 6], [48, 26, 10], [50, 27, 8], [52, 27, 4], [44, 28, 3]] as [number, number, number][]) {
    l.linea(x, y, x + (x < 48 ? -1 : 1), y + largo, P.hojaSombra);
    l.punto(x + (x < 48 ? -1 : 1), y + largo, P.hoja);
    l.punto(x, y + 2, P.hojaLuz);
  }
  l.rect(45, 26, 8, 2, P.hoja);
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

export function garita(l: Lienzo, v: number): void {
  l.sombra(1, 49, 30, 11);
  // Ménsula
  parte(l, (t) => { pol(t, [[5, 46], [27, 46], [23, 57], [9, 57]], P.piedra); t.rect(20, 47, 3, 9, P.piedraSombra); t.rect(8, 51, 16, 1, P.piedraSombra); });
  // Cuerpo
  parte(l, (t) => {
    t.rect(6, 20, 20, 27, P.piedraLuz);
    t.rect(6, 20, 3, 27, P.cal);
    t.rect(20, 20, 6, 27, P.piedra);
    for (let y = 26; y < 47; y += 7) { t.rect(6, y, 20, 1, P.piedraSombra); t.rect(10 + (y % 2) * 6, y + 1, 1, 6, P.piedraSombra); }
  });
  parte(l, (t) => { t.rect(3, 44, 26, 4, P.piedraLuz); t.rect(3, 44, 26, 1, P.hueso); t.rect(3, 47, 26, 1, P.piedraSombra); });
  parte(l, (t) => { t.rect(12, 28, 4, 10, P.maderaHonda); t.rect(11, 38, 6, 2, P.cal); });
  parte(l, (t) => t.rect(22, 29, 2, 7, P.maderaHonda));
  // Cupulín
  const [base, luz, sombra] = v ? [P.teja, P.tejaLuz, P.tejaSombra] : [P.piedraLuz, P.hueso, P.piedra];
  parte(l, (t) => {
    t.elipse(5, 7, 22, 24, base);
    t.rect(0, 20, 32, 20, 0);
    volumen(t, base, luz, sombra, 3);
    for (const x of [11, 16, 21]) for (let y = 8; y < 20; y++) tenir(t, x, y, sombra);
  });
  parte(l, (t) => { t.rect(3, 19, 26, 4, P.piedraLuz); t.rect(3, 19, 26, 1, P.hueso); t.rect(3, 22, 26, 1, P.piedraSombra); });
  parte(l, (t) => { t.rect(14, 5, 4, 3, P.piedra); t.elipse(13, 1, 6, 5, P.piedraLuz); });
}

// ───────────────────────── Ñandú y venado de campo ─────────────────────────

/** Una pata de dos tramos con su pie; 'pie' es donde pisa. */
function pata(l: Lienzo, cadera: Pt, rodilla: Pt, pie: Pt, color: number, vaso: number): void {
  parte(l, (t) => {
    t.linea(cadera[0], cadera[1], rodilla[0], rodilla[1], color, 2);
    t.linea(rodilla[0], rodilla[1], pie[0], pie[1], color);
    t.rect(pie[0], pie[1], 3, 1, vaso);
  }, P.maderaHonda);
}

/** paso 0 quieto, 1 y 2 caminando. */
function nandu(l: Lienzo, paso: number): void {
  l.sombra(5, 30, 20, 5);
  const d = paso === 1 ? 3 : paso === 2 ? -3 : 0;
  const c = paso === 0 ? 0 : 1;
  // Patas largas, con la rodilla para atrás
  pata(l, [15, 21], [13 - (d >> 1), 26], [14 - d, d < 0 ? 32 : 33], P.tierraSombra, P.tierraHonda);
  pata(l, [13, 21], [11 + (d >> 1), 26], [12 + d, d > 0 ? 32 : 33], P.tierra, P.tierraHonda);
  // Cuerpo: un plumero gris pardo sin cola
  parte(l, (t) => {
    pol(t, [[3, 19], [4, 14], [8, 11], [15, 10], [20, 12], [22, 16], [20, 21], [15, 23], [9, 22], [5, 24], [6, 21]], P.piedra);
    volumen(t, P.piedra, P.piedraLuz, P.piedraSombra, 3);
    // Las plumas del ala, que caen
    for (const [x, y] of [[8, 14], [12, 13], [16, 14], [6, 18], [10, 18], [14, 18]] as Pt[]) { t.linea(x, y, x - 2, y + 3, P.piedraSombra); tenir(t, x + 1, y, P.piedraLuz); }
  });
  // Cuello y cabeza
  parte(l, (t) => {
    pol(t, [[17, 14], [20, 10], [22 + c, 6], [23 + c, 4], [26 + c, 4], [25 + c, 8], [23, 12], [22, 17]], P.piedraLuz);
    t.linea(18, 15, 23 + c, 6, P.piedra);
    t.elipse(22 + c, 2, 6, 5, P.piedraLuz);
    t.rect(23 + c, 2, 3, 1, P.lineaSuave);
  });
  parte(l, (t) => t.rect(27 + c, 4, 3, 2, P.tierraSombra), P.maderaHonda);
  l.punto(25 + c, 4, P.linea);
}

function venado(l: Lienzo, paso: number): void {
  l.sombra(3, 30, 25, 5);
  const d = paso === 1 ? 2 : paso === 2 ? -2 : 0;
  // Las patas de allá
  pata(l, [10, 23], [8 - d / 2, 28], [9 - d, d < 0 ? 32 : 33], P.tierraSombra, P.linea);
  pata(l, [20, 23], [20 + d / 2, 28], [20 + d, d > 0 ? 32 : 33], P.tierraSombra, P.linea);
  // Cuerpo, con las ancas blancas
  parte(l, (t) => {
    pol(t, [[5, 18], [8, 16], [13, 17], [18, 16], [22, 14], [25, 18], [23, 23], [19, 25], [13, 24], [8, 25], [5, 22]], P.tierra);
    volumen(t, P.tierra, P.tierraLuz, P.tierraSombra, 2);
    t.rect(10, 23, 9, 1, P.cal);
    pol(t, [[5, 18], [7, 17], [8, 22], [6, 23]], P.hueso);
  });
  parte(l, (t) => { pol(t, [[3, 16], [6, 17], [6, 20], [3, 20]], P.tierraSombra); t.rect(3, 19, 2, 2, P.hueso); }, P.maderaHonda);
  pata(l, [8, 22], [6 + d / 2, 28], [7 + d, d > 0 ? 32 : 33], P.tierra, P.linea);
  pata(l, [21, 22], [22 - d / 2, 28], [21 - d, d < 0 ? 32 : 33], P.tierra, P.linea);
  // Cogote y cabeza
  parte(l, (t) => {
    pol(t, [[19, 18], [21, 11], [23, 8], [26, 8], [30, 12], [30, 14], [27, 14], [25, 13], [25, 20], [22, 22]], P.tierra);
    volumen(t, P.tierra, P.tierraLuz, P.tierraSombra, 1);
    t.rect(28, 12, 2, 2, P.cal);
    t.linea(24, 14, 23, 19, P.cal);
  });
  l.punto(30, 12, P.linea);
  l.punto(26, 10, P.linea);
  l.punto(26, 9, P.hueso);
  // Orejas y la cornamenta de tres puntas
  parte(l, (t) => { pol(t, [[22, 9], [19, 6], [20, 5], [24, 8]], P.tierra); t.punto(21, 7, P.rosado); }, P.maderaHonda);
  parte(l, (t) => {
    t.linea(24, 7, 23, 2, P.cal);
    t.punto(22, 1, P.cal);
    t.linea(23, 4, 21, 2, P.calSombra);
    t.linea(25, 7, 27, 3, P.calSombra);
    t.punto(29, 2, P.calSombra);
    t.punto(27, 2, P.calSombra);
  }, P.maderaHonda);
}

// ───────────────────────── La carreta del tropero ─────────────────────────

/** Un buey de costado, mirando a la derecha. */
function buey(l: Lienzo, x: number, y: number, v: 0 | 1): void {
  const [base, luz, sombra] = v ? [P.maderaSombra, P.madera, P.maderaHonda] : [P.madera, P.maderaLuz, P.maderaSombra];
  const paso = (px: number, color: number): void => parte(l, (t) => { t.linea(x + px, y + 18, x + px, y + 27, color, 3); t.rect(x + px, y + 27, 4, 2, P.linea); });
  paso(8, sombra);
  paso(27, sombra);
  parte(l, (t) => { t.linea(x + 3, y + 7, x + 1, y + 15, base, 2); t.rect(x, y + 15, 3, 6, P.maderaHonda); });
  parte(l, (t) => {
    // Lomo con el morrillo adelante y la panza honda
    pol(t, [[x + 3, y + 7], [x + 8, y + 5], [x + 21, y + 6], [x + 27, y + 2], [x + 34, y + 5], [x + 35, y + 16], [x + 30, y + 21], [x + 20, y + 23], [x + 9, y + 21], [x + 3, y + 16]], base);
    volumen(t, base, luz, sombra, 3);
    t.linea(x + 9, y + 9, x + 12, y + 14, sombra);
    t.linea(x + 26, y + 8, x + 28, y + 18, sombra);
  });
  paso(4, base);
  paso(23, base);
  parte(l, (t) => {
    pol(t, [[x + 31, y + 5], [x + 38, y + 6], [x + 43, y + 12], [x + 43, y + 17], [x + 39, y + 18], [x + 35, y + 13], [x + 31, y + 13]], base);
    volumen(t, base, luz, sombra, 2);
    pol(t, [[x + 40, y + 13], [x + 43, y + 13], [x + 43, y + 17], [x + 40, y + 18]], P.rosado);
    t.punto(x + 41, y + 15, P.linea);
  });
  l.rect(x + 36, y + 9, 2, 2, P.linea);
  parte(l, (t) => { t.linea(x + 34, y + 6, x + 36, y + 2, P.hueso, 2); t.linea(x + 36, y + 2, x + 39, y, P.hueso); t.punto(x + 40, y, P.tierraSombra); }, P.maderaHonda);
}

function carretaDeViaje(l: Lienzo): void {
  l.sombra(64, 45, 54, 10);
  // La yunta: el buey de allá, más arriba y adelante, para que se vean las dos cabezas.
  buey(l, 75, 15, 1);
  const carro = dibujarObjeto('carreta', 0);
  // Sin el puntal ni el yugo de cuando está parada: acá el pértigo va a los bueyes.
  for (let y = 30; y < carro.al; y++) for (let x = 66; x < carro.an; x++) carro.px[y * carro.an + x] = 0;
  l.pegar(carro, 0, 0);
  parte(l, (t) => { t.linea(61, 39, 92, 36, P.madera, 3); t.linea(61, 41, 92, 38, P.maderaSombra, 3); });
  buey(l, 66, 25, 0);
  // Yugo atado detrás de las guampas, de una cabeza a la otra
  parte(l, (t) => { t.linea(96, 34, 105, 23, P.maderaLuz, 3); t.linea(98, 35, 107, 24, P.maderaSombra); });
  for (const [x, y] of [[97, 32], [104, 23]] as Pt[]) parte(l, (t) => t.rect(x, y, 3, 3, P.tierraSombra), P.maderaHonda);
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

function hoja(nombre: string, an: number, al: number, fn: (l: Lienzo) => void): Extra {
  return { nombre, dibujar: () => { const l = new Lienzo(an, al); fn(l); return l; } };
}
export const DEL_PAIS: Extra[] = [
  ...[0, 1, 2].flatMap((p) => [hoja(`nandu-${p}`, 32, 36, (l) => nandu(l, p)), hoja(`venado-${p}`, 32, 36, (l) => venado(l, p))]),
  ...ICONOS,
  hoja('cruce-carreta', 120, 56, carretaDeViaje),
];
