/** Todos los objetos del mundo, dibujados por código con el mismo trazo que los personajes. */
import { alambre, alambreObra, alambreV, portera, porteraV } from './etapa10-alambre.ts';
import { mesita } from './etapa6.ts';
import { Lienzo, SOMBRA, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { TIPOS, type Tipo } from '../../src/sim/mapa.ts';
import { guaco, marcela } from './etapa5.ts';
import * as CIUDAD from './ciudad.ts';
import { azotea, capilla, cardo, ceibo, garita, horno, iglesia, junco, muralla, palmera, porton, roca as afloramiento, toldo } from './pais.ts';

export type Pt = [number, number];

/** Polígono relleno (se prueba el centro de cada píxel). */
export function pol(l: Lienzo, pts: Pt[], color: number): void {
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
/** Cambia color solo sobre píxeles ya opacos (para manchas y detalles que no salen de la silueta). */
export function tenir(l: Lienzo, x: number, y: number, color: number): void {
  if (l.leer(x, y) >>> 24 === 255) l.punto(x, y, color);
}
/** Luz arriba a la izquierda, sombra abajo a la derecha, sobre los píxeles del color base. */
export function volumen(l: Lienzo, base: number, luz: number, sombra: number, ancho = 2): void {
  const lleno = (x: number, y: number) => l.leer(x, y) >>> 24 === 255;
  const cambios: [number, number, number][] = [];
  for (let y = 0; y < l.al; y++)
    for (let x = 0; x < l.an; x++) {
      if (l.leer(x, y) !== base) continue;
      if (!lleno(x, y + ancho) || !lleno(x + ancho, y)) cambios.push([x, y, sombra]);
      else if (!lleno(x, y - ancho) || !lleno(x - ancho, y)) cambios.push([x, y, luz]);
    }
  for (const [x, y, q] of cambios) l.punto(x, y, q);
}
/** Dibuja una pieza aparte, la contornea y la apoya: así queda una línea entre piezas. */
export function parte(dest: Lienzo, fn: (t: Lienzo) => void, linea: number = P.linea): void {
  const t = new Lienzo(dest.an, dest.al);
  fn(t);
  dest.pegar(t.contorno(linea), 0, 0);
}

/** Poste vertical de madera de 'an' píxeles de ancho (sin contorno). */
export function palo(l: Lienzo, x: number, y: number, an: number, al: number): void {
  l.rect(x, y, an, al, P.madera);
  l.rect(x, y, 1, al, P.maderaLuz);
  if (an > 2) l.rect(x + an - 1, y, 1, al, P.maderaSombra);
  l.rect(x, y, an, 1, P.maderaLuz);
}

// ───────────────────────── Techos de paja ─────────────────────────

/**
 * Techo a cuatro aguas: cumbrera de cx1 a cx2 en 'arriba', alero de x1 a x2 en 'abajo'.
 * La paja va en capas con flecos; el faldón derecho en sombra y el izquierdo con luz.
 */
function techo(l: Lienzo, x1: number, x2: number, cx1: number, cx2: number, arriba: number, abajo: number, semilla: number): void {
  parte(l, (t) => {
    pol(t, [[cx1, arriba], [cx2, arriba], [x2, abajo - 2], [x2, abajo], [x1, abajo], [x1, abajo - 2]], P.paja);
    const alto = abajo - arriba;
    const capa = Math.floor((alto - 4) / 3);
    for (let y = arriba; y < abajo; y++)
      for (let x = x1; x < x2; x++) {
        if (t.leer(x, y) !== P.paja) continue;
        const f = (y - arriba) / alto;
        const izq = x < cx1 - (cx1 - x1) * f + 1;
        const der = x >= cx2 + (x2 - cx2) * f - 1;
        const base = der ? P.pajaSombra : izq ? P.pajaLuz : P.paja;
        const claro = der ? P.paja : P.pajaLuz;
        const oscuro = der ? P.pajaHonda : P.pajaSombra;
        // Fleco irregular: cada mechón de 3 px baja 0, 1 o 2 píxeles.
        const mechon = Math.floor((x + semilla) / 3);
        const yy = y - arriba - 5 - Math.floor(azar(mechon, 0, semilla) * 2.4);
        const k = ((yy % capa) + capa) % capa;
        let q = base;
        if (yy >= 0 && k === 0) q = oscuro;
        else if (yy >= 0 && k === 1) q = oscuro;
        else if (k === capa - 1) q = claro;
        else if (k < capa - 1 && (x + semilla) % 3 === 0 && azar(mechon, Math.floor(yy / capa), semilla + 5) < 0.4 && k > 2 && k < capa - 3) q = oscuro;
        if (y >= abajo - 2) q = P.pajaHonda;
        t.punto(x, y, q);
      }
    // Limatesas
    t.linea(cx1, arriba + 3, x1 + 2, abajo - 4, P.pajaSombra);
    t.linea(cx2 - 1, arriba + 3, x2 - 3, abajo - 4, P.pajaHonda);
  });
  // Cumbrera atada
  parte(l, (t) => {
    t.rect(cx1 - 1, arriba - 1, cx2 - cx1 + 2, 5, P.pajaSombra);
    t.rect(cx1 - 1, arriba - 1, cx2 - cx1 + 2, 2, P.paja);
    for (let x = cx1 + 2; x < cx2 - 2; x += 7) {
      t.rect(x, arriba - 1, 2, 5, P.maderaSombra);
      t.punto(x, arriba - 1, P.madera);
    }
  });
}

function puerta(l: Lienzo, x: number, y: number, an: number, al: number): void {
  l.rect(x - 2, y - 2, an + 4, al + 2, P.linea);
  l.rect(x - 1, y - 1, an + 2, al + 1, P.maderaLuz);
  l.rect(x, y, an, al, P.madera);
  for (let i = 3; i < an; i += 4) l.rect(x + i, y, 1, al, P.maderaSombra);
  l.rect(x, y, an, 3, P.maderaHonda); // sombra del alero sobre el vano
  l.rect(x, y + al - 6, an, 1, P.maderaSombra);
  l.rect(x + an - 3, y + Math.floor(al / 2), 2, 2, P.linea);
  l.rect(x - 2, y + al - 2, an + 4, 2, P.tierraHonda); // el zócalo sigue en el umbral
}
function ventana(l: Lienzo, x: number, y: number, an: number, al: number): void {
  l.rect(x - 2, y - 2, an + 4, al + 4, P.linea);
  l.rect(x - 1, y - 1, an + 2, al + 2, P.maderaLuz);
  l.rect(x, y, an, al, P.maderaHonda);
  for (let i = 2; i < an; i += 4) l.rect(x + i, y, 1, al, P.piedra);
  l.rect(x, y + Math.floor(al / 2), an, 1, P.piedraSombra);
  l.rect(x - 2, y + al + 2, an + 4, 2, P.maderaSombra);
  l.rect(x - 2, y + al + 1, an + 4, 1, P.maderaLuz);
}

// ───────────────────────── Construcciones ─────────────────────────

function pulperia(l: Lienzo, v: number): void {
  l.sombra(2, 82, 124, 14);
  // Paredes encaladas
  parte(l, (t) => {
    t.rect(8, 48, 112, 46, P.cal);
    t.rect(8, 48, 112, 8, P.calHonda); // sombra del alero
    t.rect(8, 56, 112, 2, P.calSombra);
    t.rect(112, 58, 8, 36, P.calSombra);
    t.rect(8, 58, 2, 30, P.hueso);
    t.rect(8, 88, 112, 6, P.tierraSombra); // zócalo
    t.rect(8, 88, 112, 1, P.tierra);
    t.rect(8, 92, 112, 2, P.tierraHonda);
    // Revoque saltado
    for (const [x, y] of [[13, 80], [46, 66], [108, 76]] as Pt[]) {
      t.rect(x, y, 5, 2, P.calSombra);
      t.rect(x + 1, y + 2, 3, 1, P.calSombra);
      t.rect(x + 1, y, 3, 1, P.tierra);
    }
  });
  puerta(l, 30, 64, 16, 30);
  ventana(l, 14, 66, 8, 10);
  techo(l, 3, 125, 24, 104, 14, 55, 3 + v);
  // Mostrador enrejado bajo la enramada
  l.rect(66, 63, 40, 21, P.linea);
  l.rect(67, 64, 38, 19, P.maderaHonda);
  // Estantes con botellas y porrones
  for (let i = 0; i < 7; i++) {
    const q = [P.hojaSombra, P.rojoSombra, P.calSombra, P.azul, P.paja, P.hojaSombra, P.tierra][(i + v * 3) % 7]!;
    l.rect(70 + i * 5, 66, 1, 2, q);
    l.rect(69 + i * 5, 68, 3, 4, q);
  }
  l.rect(67, 72, 38, 1, P.madera);
  for (let x = 71; x < 105; x += 6) l.rect(x, 64, 1, 19, P.piedra);
  l.rect(67, 75, 38, 1, P.piedraSombra);
  l.rect(64, 83, 44, 1, P.linea);
  l.rect(64, 84, 44, 2, P.maderaLuz);
  l.rect(64, 86, 44, 2, P.maderaSombra);
  // Enramada: horcones y techo de ramas, más bajo y adelante
  for (const x of [58, 116]) parte(l, (t) => { palo(t, x, 62, 4, 32); t.rect(x - 1, 62, 6, 2, P.madera); });
  parte(l, (t) => {
    pol(t, [[57, 48], [121, 48], [126, 60], [52, 60]], P.hoja);
    for (let y = 48; y < 60; y++)
      for (let x = 50; x < 126; x++) {
        if (t.leer(x, y) !== P.hoja) continue;
        const n = azar(Math.floor((x + (y >> 1) * 2) / 4), y >> 2, 9 + v);
        const q = n < 0.3 ? P.seco : n < 0.55 ? P.secoSombra : n < 0.85 ? P.pajaSombra : P.paja;
        t.punto(x, y, (y & 3) === 3 ? P.pajaHonda : q);
      }
    for (let x = 53; x < 125; x += 1) if (azar(x >> 1, 1, 4) < 0.5) t.punto(x, 60, P.pajaHonda);
    t.rect(52, 59, 74, 1, P.maderaSombra);
  });
  // Banderola: señal de que hay caña y yerba
  parte(l, (t) => {
    palo(t, 13, 4, 2, 36);
  });
  // Paño liso, sin franjas: colorado o blanco.
  parte(l, (t) => {
    pol(t, [[15, 3], [24, 3], [30, 5], [30, 13], [23, 12], [15, 13]], v ? P.hueso : P.rojo);
    pol(t, [[15, 11], [23, 10], [30, 11], [30, 13], [23, 12], [15, 13]], v ? P.calSombra : P.rojoSombra);
  });
}

function rancho(l: Lienzo, v: number): void {
  l.sombra(2, 67, 92, 13);
  parte(l, (t) => {
    t.rect(10, 40, 76, 38, P.tierra);
    t.rect(10, 40, 76, 8, P.tierraHonda);
    t.rect(10, 48, 76, 2, P.tierraSombra);
    // Adobes trabados
    for (let y = 55; y < 76; y += 6) {
      t.rect(10, y, 76, 1, P.tierraSombra);
      for (let x = 14 + ((y / 6) & 1) * 6; x < 86; x += 12) t.rect(x, y - 5, 1, 5, P.tierraSombra);
    }
    for (const [x, y] of v ? ([[17, 50], [68, 68], [30, 68]] as Pt[]) : ([[72, 50], [16, 68], [62, 56]] as Pt[])) t.rect(x, y, 9, 4, P.tierraLuz);
    t.rect(79, 50, 7, 28, P.tierraSombra);
    t.rect(10, 74, 76, 4, P.tierraSombra);
    t.rect(10, 76, 76, 2, P.tierraHonda);
  });
  // Horcones de las esquinas
  for (const x of [9, 83]) parte(l, (t) => palo(t, x, 46, 4, 32));
  const px = v ? 52 : 28;
  puerta(l, px, 53, 16, 25);
  if (v) {
    // Cuero colgado como cortina
    pol(l, [[53, 56], [63, 56], [61, 70], [62, 77], [57, 74], [53, 77]], P.maderaLuz);
    l.rect(56, 60, 3, 8, P.tierra);
    l.rect(53, 56, 11, 1, P.maderaHonda);
  }
  ventana(l, v ? 22 : 62, 57, 11, 9);
  techo(l, 3, 93, 24, 72, 8, 47, 11 + v * 7);
}

// ───────────────────────── Árboles y plantas ─────────────────────────

/** Mata de hojas redonda: sombra abajo, cuerpo y brillo arriba a la izquierda, con borde de hojitas. */
export function copa(l: Lienzo, cx: number, cy: number, rx: number, ry: number, semilla: number, hueco = false): void {
  const dentro = (x: number, y: number, ox: number, oy: number, ex: number, ey: number, rizo: number): boolean => {
    const dx = (x + 0.5 - ox) / ex;
    const dy = (y + 0.5 - oy) / ey;
    const a = Math.atan2(dy, dx);
    const r = 1 + Math.abs(Math.sin(a * 5 + semilla)) * rizo - rizo * 0.6;
    return dx * dx + dy * dy <= r * r;
  };
  for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++)
    for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
      if (!dentro(x, y, cx, cy, rx, ry, 0.14)) continue;
      let q: number = P.hojaHonda;
      if (dentro(x, y, cx - 1, cy - 1.5, rx - 1, ry - 1.5, 0.12)) q = P.hojaSombra;
      if (dentro(x, y, cx - rx * 0.14, cy - ry * 0.2, rx * 0.76, ry * 0.68, 0.22)) q = P.hoja;
      if (dentro(x, y, cx - rx * 0.3, cy - ry * 0.44, rx * 0.42, ry * 0.32, 0.3)) q = P.hojaLuz;
      if (hueco && q === P.hojaHonda && azar(x >> 1, y >> 1, semilla) < 0.3) continue;
      l.punto(x, y, q);
    }
  // Hojitas sueltas en racimos de 2-3 px
  const n = Math.round((rx * ry) / 11);
  for (let i = 0; i < n; i++) {
    const x = Math.round(cx + (azar(i, 1, semilla) - 0.5) * rx * 1.4);
    const y = Math.round(cy + (azar(i, 2, semilla) - 0.5) * ry * 1.4);
    const q = l.leer(x, y);
    const nueva = q === P.hojaSombra ? P.hoja : q === P.hoja ? (i & 1 ? P.hojaLuz : P.hojaSombra) : q === P.hojaLuz ? P.hoja : q;
    l.punto(x, y, nueva);
    l.punto(x + 1, y, nueva);
    l.punto(x + 1, y - 1, nueva);
  }
}

function ombu(l: Lienzo, v: number): void {
  l.sombra(9, 80, 78, 15);
  // Tronco grueso y raíces
  parte(l, (t) => {
    pol(t, [[37, 46], [59, 46], [60, 70], [63, 80], [69, 85], [78, 89], [78, 92], [67, 92], [59, 89], [55, 94], [48, 90], [42, 94], [36, 89], [26, 93], [17, 92], [18, 89], [28, 85], [33, 79], [36, 68]], P.madera);
    volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 4);
    const surco = (pts: Pt[]) => pts.slice(1).forEach((p, i) => t.linea(pts[i]![0], pts[i]![1], p[0], p[1], P.maderaSombra));
    surco([[43, 60], [42, 76], [36, 87], [28, 90]]);
    surco([[52, 62], [54, 77], [60, 86], [70, 90]]);
    surco([[48, 70], [47, 84], [48, 89]]);
    t.linea(39, 68, 37, 80, P.maderaLuz);
    t.linea(46, 66, 45, 78, P.maderaLuz);
    // Nudo
    t.elipse(48 + v * 3, 70 - v * 4, 5, 7, P.maderaHonda);
    t.rect(37, 56, 22, 8, P.maderaHonda);
  });
  // Copa ancha
  const g: [number, number, number, number][] = v
    ? [[48, 23, 26, 19], [24, 34, 19, 17], [72, 33, 20, 17], [32, 20, 17, 15], [64, 19, 18, 15], [34, 48, 19, 14], [66, 47, 19, 14], [49, 40, 23, 17]]
    : [[47, 21, 25, 17], [26, 30, 20, 17], [69, 29, 21, 18], [23, 45, 18, 14], [72, 44, 19, 15], [38, 36, 20, 16], [60, 40, 21, 17], [46, 50, 18, 13]];
  parte(l, (t) => g.forEach(([x, y, rx, ry], i) => copa(t, x, y, rx, ry, i * 7 + v * 31 + 1)), P.hojaHonda);
}

function tala(l: Lienzo, v: number): void {
  l.sombra(6, 46, 36, 10);
  parte(l, (t) => {
    pol(t, v ? [[21, 28], [25, 28], [27, 40], [26, 48], [30, 53], [24, 52], [22, 54], [20, 51], [16, 53], [21, 47], [22, 39]] : [[23, 28], [27, 28], [25, 39], [27, 48], [31, 53], [25, 52], [23, 54], [21, 51], [17, 53], [21, 47], [20, 39]], P.madera);
    volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 2);
    t.linea(23, 38, v ? 14 : 32, 27, P.maderaSombra, 2);
    t.linea(24, 34, v ? 32 : 15, 25, P.madera, 2);
    t.rect(21, 30, 6, 3, P.maderaHonda);
  });
  const g: [number, number, number, number][] = v
    ? [[26, 12, 12, 9], [14, 20, 11, 9], [35, 21, 10, 9], [24, 26, 13, 10], [34, 31, 9, 7]]
    : [[21, 12, 12, 9], [33, 17, 12, 10], [13, 24, 10, 9], [26, 26, 13, 10], [14, 32, 9, 6]];
  parte(l, (t) => g.forEach(([x, y, rx, ry], i) => copa(t, x, y, rx, ry, i * 5 + v * 17 + 40)), P.hojaHonda);
}

function espinillo(l: Lienzo, v: number): void {
  l.sombra(5, 31, 30, 9);
  parte(l, (t) => {
    t.linea(19, 36, 17, 29, P.madera, 3);
    t.linea(17, 29, 11, 20, P.madera, 2);
    t.linea(19, 30, 27, 19, P.madera, 2);
    t.linea(18, 26, 20, 17, P.maderaSombra, 2);
    t.rect(17, 36, 7, 2, P.madera);
    t.rect(21, 34, 1, 3, P.maderaSombra);
  });
  // Copa aparasolada y rala
  const g: [number, number, number, number][] = v
    ? [[21, 11, 12, 8], [11, 17, 8, 6], [29, 17, 9, 7], [20, 19, 9, 6]]
    : [[18, 11, 11, 8], [29, 14, 9, 7], [10, 18, 8, 6], [23, 19, 10, 6]];
  parte(l, (t) => {
    g.forEach(([x, y, rx, ry], i) => copa(t, x, y, rx, ry, i * 3 + v * 11 + 80, true));
    // Flores amarillas del espinillo
    for (let i = 0; i < (v ? 10 : 24); i++) {
      const x = 4 + Math.floor(azar(i, 3, 90 + v) * 32);
      const y = 4 + Math.floor(azar(i, 4, 90 + v) * 20);
      tenir(t, x, y, P.flor);
      tenir(t, x + 1, y, P.pajaLuz);
    }
  }, P.hojaHonda);
}

/** Una brizna curva que se afina hacia la punta. */
export function brizna(l: Lienzo, x0: number, y0: number, x1: number, y1: number, color: number, punta: number, ancho = 2): void {
  const mx = x0 + (x1 - x0) * 0.25;
  const my = y1 + (y0 - y1) * 0.3;
  for (let k = 0; k <= 24; k++) {
    const t = k / 24;
    const x = Math.round((1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1);
    const y = Math.round((1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1);
    l.punto(x, y, t > 0.72 ? punta : color);
    if (ancho > 1 && t < 0.55) l.punto(x + 1, y, color);
  }
}

function mata(l: Lienzo, v: number): void {
  l.sombra(3, 13, 18, 6);
  if (v === 0) {
    // Matorral redondo
    parte(l, (t) => {
      copa(t, 8, 12, 6, 6, 5);
      copa(t, 16, 12, 6, 6, 9);
      copa(t, 12, 9, 7, 7, 14);
    }, P.hojaHonda);
    return;
  }
  parte(l, (t) => {
    for (const [x, y] of [[3, 8], [20, 7], [7, 3], [16, 3], [12, 2]] as Pt[]) brizna(t, 11, 17, x, y, P.hojaSombra, P.hoja);
    for (const [x, y] of [[4, 12], [19, 12], [8, 7], [15, 6], [11, 5]] as Pt[]) brizna(t, 11, 17, x, y, P.hoja, P.hojaLuz);
    for (const [x, y] of [[4, 15], [20, 15], [7, 14], [17, 14], [12, 13]] as Pt[]) brizna(t, 11, 18, x, y, P.hojaSombra, P.hoja);
  }, P.hojaHonda);
}

function pajonal(l: Lienzo, v: number): void {
  l.sombra(2, 21, 20, 7);
  const capa = (puntas: Pt[], color: number, punta: number, base: number) =>
    parte(l, (t) => {
      for (const [x, y] of puntas) brizna(t, base + (x - base) * 0.45, 25, x, y, color, punta);
    }, P.pajaHonda);
  if (v === 0) {
    capa([[2, 13], [5, 6], [9, 9], [12, 2], [15, 8], [18, 4], [21, 12]], P.pajaSombra, P.paja, 11);
    capa([[3, 17], [7, 9], [11, 11], [14, 6], [17, 11], [20, 9], [21, 19]], P.paja, P.pajaLuz, 11);
    capa([[2, 21], [6, 14], [9, 17], [12, 11], [15, 16], [18, 13], [21, 22]], P.seco, P.secoLuz, 11);
  } else {
    capa([[2, 15], [4, 7], [10, 5], [14, 9], [18, 6], [21, 14]], P.secoSombra, P.seco, 11);
    capa([[3, 19], [8, 9], [12, 8], [16, 10], [20, 17]], P.seco, P.secoLuz, 11);
    // Penachos de cortadera, finos y plumosos
    for (const [x, y] of [[8, 2], [17, 3], [4, 7]] as Pt[])
      parte(l, (t) => { t.rect(x, y + 1, 2, 5, P.cal); t.punto(x, y, P.hueso); t.punto(x - 1, y + 3, P.calSombra); t.punto(x + 2, y + 2, P.hueso); t.rect(x + 1, y + 4, 1, 4, P.calSombra); }, P.pajaSombra);
    capa([[2, 21], [6, 15], [10, 13], [14, 12], [17, 16], [21, 21]], P.paja, P.pajaLuz, 11);
  }
}

function roca(l: Lienzo, pts: Pt[], cara: Pt[]): void {
  parte(l, (t) => {
    pol(t, pts, P.piedra);
    volumen(t, P.piedra, P.piedraLuz, P.piedraSombra, 2);
    pol(t, cara, P.piedraLuz);
  });
}
function piedra(l: Lienzo, v: number): void {
  l.sombra(1, 10, 22, 8);
  if (v === 0) {
    roca(l, [[3, 12], [5, 6], [10, 3], [16, 4], [20, 9], [21, 14], [17, 16], [6, 16]], [[6, 7], [10, 4], [14, 5], [11, 8], [7, 9]]);
    l.linea(14, 6, 15, 12, P.piedraSombra);
  } else {
    roca(l, [[9, 10], [12, 5], [18, 4], [21, 9], [21, 14], [11, 15]], [[13, 6], [17, 5], [18, 8], [14, 9]]);
    roca(l, [[3, 13], [6, 9], [11, 9], [14, 13], [13, 16], [5, 16]], [[6, 10], [10, 10], [9, 12], [6, 12]]);
  }
}

// ───────────────────────── Cosas del campo ─────────────────────────

export const guijarro = (l: Lienzo, x: number, y: number): void =>
  parte(l, (t) => { t.elipse(x, y, 6, 4, P.piedra); t.rect(x + 1, y, 3, 1, P.piedraLuz); t.rect(x + 2, y + 3, 3, 1, P.piedraSombra); });

function fogon(l: Lienzo, v: number): void {
  l.sombra(1, 17, 22, 11);
  l.elipse(4, 17, 16, 9, P.maderaHonda);
  for (const [x, y] of [[4, 16], [9, 15], [14, 16], [2, 19], [16, 19]] as Pt[]) guijarro(l, x, y);
  parte(l, (t) => { t.linea(5, 23, 16, 19, P.madera, 3); t.linea(5, 19, 16, 23, P.maderaSombra, 3); });
  parte(l, (t) => {
    // Tres cuadros del mismo fuego: cambian las lenguas, no la leña.
    const [llama, medio] = ([
      [[[6, 21], [5, 15], [7, 11], [9, 14], [10, 7], [13, 3], [13, 9], [15, 12], [17, 9], [19, 16], [17, 21], [12, 23]], [[8, 21], [8, 15], [10, 17], [12, 9], [14, 15], [16, 14], [16, 20], [12, 22]]],
      [[[6, 21], [4, 14], [8, 16], [8, 9], [10, 4], [12, 10], [15, 6], [15, 12], [19, 12], [18, 17], [17, 21], [12, 23]], [[8, 21], [7, 16], [10, 18], [10, 11], [13, 15], [15, 11], [16, 20], [12, 22]]],
      [[[6, 21], [5, 16], [6, 9], [8, 13], [11, 11], [11, 5], [14, 9], [16, 4], [16, 11], [19, 15], [17, 21], [12, 23]], [[8, 21], [7, 14], [10, 16], [12, 12], [14, 14], [16, 12], [16, 20], [12, 22]]],
    ] as [Pt[], Pt[]][])[v]!;
    pol(t, llama, P.fuego);
    pol(t, medio, P.fuegoLuz);
    t.elipse(v === 1 ? 9 : v === 2 ? 11 : 10, 16, 5, 6, P.fuegoBlanco);
    t.rect(7, 21, 10, 1, P.brasa);
  }, P.brasa);
  // Chispas
  const [c1, c2] = ([[[7, 6], [16, 4]], [[17, 4], [6, 8]], [[8, 3], [19, 8]]] as [Pt, Pt][])[v]!;
  l.punto(c1[0], c1[1], P.fuegoLuz);
  l.punto(c2[0], c2[1], P.fuego);
  for (const [x, y] of [[5, 22], [13, 22], [10, 23]] as Pt[]) guijarro(l, x, y);
}

function palenque(l: Lienzo, v: number): void {
  l.sombra(1, 20, 46, 8);
  for (const x of [5, 39]) parte(l, (t) => { palo(t, x, 7, 4, 19); t.rect(x + 1, 5, 2, 2, P.maderaLuz); });
  parte(l, (t) => {
    const y = 10 + v;
    t.rect(2, y, 44, 4, P.madera);
    t.rect(2, y, 44, 1, P.maderaLuz);
    t.rect(2, y + 3, 44, 1, P.maderaSombra);
    for (let x = 12; x < 36; x += 9) t.rect(x + v * 2, y + 1 + (x & 1), 4, 1, P.maderaSombra);
  });
  // Ataduras de tiento
  for (const x of [5, 39]) { l.rect(x, 10 + v, 4, 4, P.tierraSombra); l.linea(x, 10 + v, x + 3, 13 + v, P.tierraHonda); }
  if (v === 1) { l.linea(27, 15, 28, 21, P.tierraHonda); l.linea(28, 21, 26, 24, P.tierraHonda); }
}

/** Rueda grande de carreta: llanta, rayos y maza. */
function rueda(l: Lienzo, cx: number, cy: number, r: number): void {
  parte(l, (t) => {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const d = Math.hypot(x, y);
        const a = Math.atan2(y, x);
        const luz = x + y < -r * 0.3;
        const sombra = x + y > r * 0.3;
        let q = 0;
        if (d <= r + 0.3 && d > r - 2) q = sombra ? P.maderaHonda : P.maderaSombra;
        else if (d <= r - 2 && d > r - 4.5) q = luz ? P.maderaLuz : sombra ? P.maderaSombra : P.madera;
        else if (d <= 4.5) q = d <= 2 ? P.piedraSombra : luz ? P.maderaLuz : P.madera;
        else if (d <= r - 4.5 && Math.abs(Math.sin(a * 4)) * d < 1.7) q = luz || (!sombra && x < 0) ? P.maderaLuz : P.madera;
        if (q) t.punto(cx + x, cy + y, q);
      }
    t.punto(cx - 1, cy - 1, P.piedraLuz);
  });
}

function carreta(l: Lienzo, v: number): void {
  l.sombra(2, 42, 72, 13);
  // Rueda del otro lado, apenas visible
  parte(l, (t) => { t.elipse(34, 30, 22, 23, P.maderaHonda); t.elipse(38, 34, 14, 15, P.maderaSombra); });
  // Pértigo y yugo
  parte(l, (t) => { pol(t, [[50, 37], [74, 45], [74, 48], [50, 41]], P.madera); volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 1); });
  parte(l, (t) => { palo(t, 72, 40, 4, 12); t.rect(71, 40, 6, 3, P.maderaLuz); });
  // Toldo abovedado de cuero (v0) o de quincha (v1)
  const [base, luz, sombra, honda] = v === 0 ? [P.cal, P.hueso, P.calSombra, P.calHonda] : [P.paja, P.pajaLuz, P.pajaSombra, P.pajaHonda];
  parte(l, (t) => {
    pol(t, [[5, 32], [5, 17], [8, 9], [14, 4], [22, 2], [46, 2], [54, 4], [59, 10], [61, 18], [61, 32]], base);
    t.rect(8, 6, 50, 3, luz);
    for (let y = 2; y < 32; y++)
      for (let x = 2; x < 64; x++) {
        if (t.leer(x, y) === 0) continue;
        if (y >= 24) t.punto(x, y, sombra);
        if (v === 1 && (y % 6 === 5 || (y % 6 === 4 && (x >> 1) % 2 === 0))) t.punto(x, y, y >= 24 ? honda : sombra);
      }
    for (const x of [18, 33, 48]) {
      for (let y = 2; y < 32; y++) { tenir(t, x, y, y >= 24 ? honda : sombra); tenir(t, x + 1, y, y >= 24 ? sombra : luz); }
    }
    // Boca trasera oscura
    pol(t, [[52, 31], [52, 16], [55, 11], [59, 17], [59, 31]], P.maderaHonda);
    t.rect(5, 29, 47, 1, honda);
  });
  // Caja de la carreta
  parte(l, (t) => {
    t.rect(3, 32, 60, 9, P.madera);
    t.rect(3, 32, 60, 2, P.maderaLuz);
    t.rect(3, 38, 60, 3, P.maderaSombra);
    for (let x = 10; x < 62; x += 10) t.rect(x, 34, 1, 7, P.maderaSombra);
  });
  for (const x of [4, 60]) parte(l, (t) => palo(t, x, 26, 2, 15));
  rueda(l, 27, 36, 17);
}

/** El mismo cerco visto de punta: una fila angosta de postes, uno detrás de otro. Se repite cada 16 px hacia abajo. */
function corralDeCostado(l: Lienzo): void {
  l.rect(12, 10, 3, 16, SOMBRA); // justo 16 filas: al apilar no se oscurece dos veces
  l.rect(4, 6, 1, 20, P.linea);
  l.rect(11, 6, 1, 20, P.linea);
  l.rect(5, 6, 1, 20, P.maderaLuz);
  l.rect(6, 6, 3, 20, P.madera);
  l.rect(9, 6, 2, 20, P.maderaSombra);
  l.rect(5, 26, 6, 1, P.linea);
  // Dos postes por tramo: punta clara y el fuste que se pierde detrás del siguiente.
  for (const [y, x] of [[7, 4], [15, 5]] as Pt[]) {
    l.rect(x + 1, y - 2, 5, 1, P.maderaSombra);
    l.punto(x, y - 1, P.linea);
    l.punto(x + 6, y - 1, P.linea);
    l.rect(x, y, 1, 3, P.linea);
    l.rect(x + 6, y, 1, 3, P.linea);
    l.rect(x + 1, y - 1, 5, 1, P.tierraLuz);
    l.rect(x + 1, y, 5, 2, P.maderaLuz);
    l.rect(x + 4, y + 1, 2, 1, P.madera);
    l.rect(x + 1, y + 2, 5, 1, P.maderaSombra);
  }
  // El poste de más abajo se repite arriba del cuadro siguiente sin cortar el fuste.
  l.rect(6, 19, 1, 4, P.maderaSombra);
  l.rect(8, 11, 1, 3, P.maderaSombra);
}

function corral(l: Lienzo, v: number): void {
  if (v === 2) return corralDeCostado(l);
  l.sombra(-2, 21, 20, 7);
  // Cuatro palos de 4 px: línea, luz, base, sombra. Se repiten cada 16 sin dejar huecos.
  const altos = v === 0 ? [4, 6, 3, 5] : [5, 3, 6, 4];
  altos.forEach((y, i) => {
    const x = i * 4;
    l.rect(x, y, 1, 26 - y, P.linea);
    l.rect(x + 1, y - 1, 3, 1, P.linea);
    l.rect(x + 1, y, 1, 26 - y, P.maderaLuz);
    l.rect(x + 2, y, 1, 26 - y, P.madera);
    l.rect(x + 3, y, 1, 26 - y, P.maderaSombra);
    l.rect(x + 1, y, 3, 3, P.maderaLuz);
    l.rect(x + 1, y, 2, 1, P.tierraLuz);
    l.rect(x + 1, y + 3, 3, 1, P.maderaSombra);
    l.rect(x + 2, y + 7 + ((i * 5 + v) % 7), 1, 4, P.maderaSombra);
    l.rect(x + 1, 26, 3, 1, P.linea);
  });
  // Ligadura de tientos: baja, así en los costados la tapa el tramo de adelante y se ven las puntas.
  l.rect(0, 18, 16, 1, P.linea);
  l.rect(0, 19, 16, 2, P.tierraSombra);
  l.rect(0, 21, 16, 1, P.linea);
  for (let x = 1; x < 16; x += 4) { l.rect(x, 19, 2, 1, P.tierra); l.rect(x + 2, 19, 1, 2, P.tierraHonda); }
}

function pozo(l: Lienzo, v: number): void {
  l.sombra(1, 32, 30, 11);
  // Brocal
  const [base, luz, sombra] = v === 0 ? [P.piedra, P.piedraLuz, P.piedraSombra] : [P.tierra, P.tierraLuz, P.tierraSombra];
  for (const x of [4, 25]) parte(l, (t) => palo(t, x, 6, 3, 26));
  parte(l, (t) => {
    t.elipse(4, 33, 24, 9, base);
    t.rect(4, 28, 24, 10, base);
    t.elipse(4, 24, 24, 9, base);
    for (let y = 28; y < 42; y++)
      for (let x = 4; x < 28; x++) {
        if (t.leer(x, y) !== base) continue;
        if (x < 9) t.punto(x, y, luz);
        if (x > 21 || y % 5 === 2 || (x + (Math.floor((y - 3) / 5) & 1) * 4) % 8 === 0) t.punto(x, y, sombra);
      }
    t.elipse(4, 24, 24, 9, luz);
    t.elipse(7, 26, 18, 5, P.linea);
    t.elipse(8, 28, 16, 3, P.aguaHonda);
  });
  // Travesaño, roldana, soga y balde
  parte(l, (t) => { t.rect(2, 5, 28, 3, P.madera); t.rect(2, 5, 28, 1, P.maderaLuz); t.rect(2, 7, 28, 1, P.maderaSombra); });
  l.linea(16, 14, 16, 22, P.pajaSombra);
  l.linea(19, 13, 24, 26, P.pajaSombra);
  parte(l, (t) => { t.rect(15, 8, 2, 2, P.piedraSombra); t.elipse(12, 9, 8, 8, P.maderaLuz); t.elipse(14, 11, 4, 4, P.maderaSombra); t.rect(15, 12, 2, 2, P.piedraLuz); });
  parte(l, (t) => { pol(t, [[12, 20], [21, 20], [19, 27], [14, 27]], P.madera); t.rect(12, 20, 9, 1, P.maderaLuz); t.rect(13, 23, 7, 1, P.piedraSombra); t.rect(18, 21, 2, 6, P.maderaSombra); });
}

function estaqueado(l: Lienzo, v: number): void {
  l.sombra(2, 8, 36, 22);
  const estacas: Pt[] = [[3, 5], [36, 4], [2, 26], [36, 27], [19, 2], [20, 28]];
  const cuero: Pt[] = [[6, 8], [10, 9], [15, 8], [18, 4], [22, 4], [25, 8], [30, 9], [34, 6], [35, 9], [32, 13], [33, 19], [35, 25], [33, 27], [28, 23], [23, 24], [21, 28], [18, 28], [16, 24], [10, 23], [6, 27], [4, 25], [8, 19], [7, 13], [4, 9]];
  for (const [x, y] of estacas) l.linea(x + 1, y + 1, 20, 16, P.tierraHonda);
  parte(l, (t) => {
    const [base, borde, centro] = v === 0 ? [P.madera, P.maderaSombra, P.maderaLuz] : [P.cal, P.calHonda, P.hueso];
    pol(t, cuero, base);
    volumen(t, base, centro, borde, 2);
    if (v === 0) {
      t.elipse(12, 11, 15, 10, P.maderaLuz);
      t.elipse(14, 13, 10, 6, P.tierra);
      t.linea(20, 8, 20, 24, P.madera);
    } else {
      for (const [x, y, a, h] of [[9, 9, 9, 8], [22, 14, 10, 9], [13, 19, 6, 4]] as number[][])
        for (let j = 0; j < h!; j++) for (let i = 0; i < a!; i++) if (((i + 0.5) / a! - 0.5) ** 2 + ((j + 0.5) / h! - 0.5) ** 2 < 0.25) tenir(t, x! + i, y! + j, j > h! * 0.6 ? P.maderaSombra : P.madera);
    }
  });
  for (const [x, y] of estacas) parte(l, (t) => { palo(t, x, y, 2, 3); });
}

function barril(l: Lienzo, v: number): void {
  l.sombra(1, 15, 14, 7);
  parte(l, (t) => {
    pol(t, [[4, 4], [12, 4], [14, 8], [14, 15], [12, 20], [4, 20], [2, 15], [2, 8]], P.madera);
    t.rect(3, 5, 2, 15, P.maderaLuz);
    t.rect(11, 4, 3, 16, P.maderaSombra);
    for (const x of [6, 10]) t.rect(x, 4, 1, 16, P.maderaSombra);
    for (let x = 0; x < 16; x++) for (let y = 0; y < 22; y++) if (t.leer(x, y) === 0) continue;
    for (const y of [7, 16]) for (let x = 2; x < 14; x++) { tenir(t, x, y, x < 6 ? P.piedraLuz : x > 10 ? P.piedraSombra : P.piedra); tenir(t, x, y + 1, P.maderaHonda); }
    t.elipse(3, 2, 10, 5, v ? P.piedraSombra : P.maderaLuz);
    t.elipse(5, 3, 6, 3, v ? P.aguaHonda : P.madera);
  });
}

// ───────────────────────── Animales ─────────────────────────

type Pelaje = { base: number; luz: number; sombra: number };
/** Una pata con rodilla: puntos de arriba a abajo, ancho y vaso oscuro. */
function pata(l: Lienzo, pts: Pt[], an: number, pelo: Pelaje, caña: number, vaso: number, lejos: boolean): void {
  parte(l, (t) => {
    pts.slice(1).forEach((p, i) => {
      const a = pts[i]!;
      const ultimo = i === pts.length - 2;
      const w = i === 0 ? an + 1 : an;
      t.linea(a[0], a[1], p[0], p[1], ultimo ? caña : lejos ? pelo.sombra : pelo.base, w);
    });
    const f = pts[pts.length - 1]!;
    t.rect(f[0], f[1], an + 1, 2, vaso);
    if (!lejos) for (let y = 0; y < f[1] - 1; y++) for (let x = 0; x < t.an; x++) if (t.leer(x, y) === pelo.base && t.leer(x - 1, y) === 0) t.punto(x, y, pelo.luz);
  });
}

/** Pata flaca de vaca: muslo, rodilla y pezuña. 'x' es donde pisa. */
function pataVaca(l: Lienzo, cadera: number, rodilla: number, x: number, y: number, pelo: number, canilla: number): void {
  parte(l, (t) => {
    t.linea(cadera, 17, rodilla, 23, pelo, 2);
    t.linea(rodilla, 23, x, y - 1, canilla, 2);
    t.rect(x, y, 3, 2, P.maderaHonda);
    t.punto(x, y, P.lineaSuave);
  });
}

/** Los tres colores de la vaca: overa, colorada y bayo. */
export const PELAJES: Pelaje[] = [
  { base: P.hueso, luz: P.hueso, sombra: P.calSombra },
  { base: P.madera, luz: P.maderaLuz, sombra: P.maderaSombra },
  { base: P.paja, luz: P.pajaLuz, sombra: P.pajaSombra },
];

/** paso: 0 quieta, 1 y 2 los dos cuadros de caminata (solo se mueven las patas y la cola). */
export function vaca(l: Lienzo, v: number, paso = 0, cuernos = true): void {
  l.sombra(3, 26, 32, 6);
  const pelo = PELAJES[v % 3]!;
  const mancha = P.lineaSuave;
  const lejos = v === 0 ? P.calHonda : pelo.sombra;
  const clara = v === 0 ? P.hueso : pelo.base;
  // Andar cruzado: la mano de acá va con la pata de allá.
  const d = paso === 1 ? 2 : paso === 2 ? -2 : 0;
  const alza = (adelanta: boolean) => (adelanta ? 27 : 28);
  pataVaca(l, 11, 11 + d / 2, 11 + d, alza(d > 0), lejos, lejos);
  pataVaca(l, 25, 25 - d / 2, 25 - d, alza(d < 0), lejos, lejos);
  // Cola con borla
  const c = paso === 0 ? 0 : 1;
  parte(l, (t) => { t.linea(5, 11, 3, 14, pelo.base, 2); t.linea(3, 14, 3 - c, 21, pelo.sombra); t.rect(2 - c, 21, 2, 4, v === 0 ? mancha : P.maderaHonda); });
  // Ubre chica
  parte(l, (t) => { t.elipse(10, 18, 4, 3, P.rosado); });
  // Cuerpo flaco: lomo derecho, sin joroba, e ijar recogido
  parte(l, (t) => {
    pol(t, [[4, 12], [6, 10], [26, 10], [30, 13], [29, 17], [26, 20], [21, 20], [16, 19], [12, 17], [9, 19], [6, 19], [4, 16]], pelo.base);
    volumen(t, pelo.base, pelo.luz, pelo.sombra, 2);
    if (v === 0) {
      for (const [cx, cy, rx, ry] of [[7, 14, 4, 4], [20, 16, 5, 4], [25, 10, 3, 3]] as number[][])
        for (let y = cy! - ry!; y <= cy! + ry!; y++)
          for (let x = cx! - rx!; x <= cx! + rx!; x++) if (((x - cx!) / rx!) ** 2 + ((y - cy!) / ry!) ** 2 <= 0.85 + azar(x >> 1, y >> 1, 3) * 0.35) tenir(t, x, y, mancha);
    }
    // Huesos: hueco del ijar y costillas
    const hueso = v === 0 ? P.calHonda : pelo.sombra;
    t.linea(9, 13, 11, 15, hueso);
    for (const x of [16, 19, 22]) t.linea(x, 14, x - 1, 17, hueso);
  });
  pataVaca(l, 7, 5 - d / 2, 6 - d, alza(d < 0), clara, clara);
  pataVaca(l, 22, 22 + d / 2, 21 + d, alza(d > 0), clara, clara);
  // Cabeza y cuernos en la misma pieza: los cuernos salen del testuz, sin línea en el medio
  parte(l, (t) => {
    // Cuerno de atrás, el de adelante
    if (cuernos) {
    t.linea(31, 11, 29, 9, P.calSombra, 2);
    t.linea(29, 8, 29, 5, P.calSombra);
    t.punto(30, 4, P.tierraSombra);
    t.linea(33, 10, 35, 9, P.hueso, 2);
    t.linea(36, 8, 37, 6, P.hueso);
    t.linea(37, 5, 36, 3, P.hueso);
    t.punto(36, 3, P.tierraSombra);
    } else t.elipse(30, 9, 5, 4, pelo.base); // mocha: queda el copete del testuz
    const cara: Pt[] = [[25, 12], [30, 11], [35, 11], [36, 14], [38, 18], [38, 21], [34, 22], [32, 19], [30, 17], [27, 18]];
    pol(t, cara, pelo.base);
    volumen(t, pelo.base, pelo.luz, pelo.sombra, 1);
    if (v === 0) pol(t, [[25, 12], [30, 11], [32, 11], [33, 15], [30, 17], [27, 18]], mancha);
    else t.linea(35, 13, 36, 16, P.cal);
    pol(t, [[34, 18], [38, 18], [38, 21], [34, 22]], P.rosado);
    t.punto(36, 19, P.linea);
  });
  l.rect(32, 13, 2, 2, P.linea);
  l.punto(32, 13, P.hueso);
  parte(l, (t) => { pol(t, [[25, 11], [30, 12], [30, 14], [27, 14]], v === 0 ? mancha : pelo.base); t.rect(27, 12, 2, 1, P.rosado); });
}

function caballo(l: Lienzo, v: number): void {
  l.sombra(3, 36, 40, 8);
  const pelo: Pelaje = { base: P.madera, luz: P.maderaLuz, sombra: P.maderaSombra };
  const crin = P.lineaSuave;
  const caña = v === 0 ? crin : P.hueso;
  pata(l, [[14, 27], [15, 33], [14, 40]], 2, pelo, v ? P.calSombra : P.linea, P.linea, true);
  pata(l, [[29, 27], [30, 33], [31, 40]], 2, pelo, v ? P.calSombra : P.linea, P.linea, true);
  // Cola
  parte(l, (t) => {
    pol(t, [[10, 19], [6, 21], [3, 27], [2, 35], [4, 38], [6, 35], [8, 29], [11, 24]], crin);
    t.linea(6, 24, 4, 33, P.linea);
    t.linea(8, 22, 5, 26, v ? P.calSombra : P.maderaSombra);
    if (v) pol(t, [[2, 32], [7, 32], [6, 35], [4, 38], [2, 35]], P.hueso);
  });
  // Cuerpo, cogote
  parte(l, (t) => {
    pol(t, [[8, 22], [10, 19], [14, 18], [20, 20], [27, 19], [30, 16], [34, 10], [37, 7], [41, 9], [39, 15], [37, 21], [36, 27], [32, 30], [27, 29], [19, 30], [14, 31], [10, 28], [8, 25]], pelo.base);
    volumen(t, pelo.base, pelo.luz, pelo.sombra, 3);
    t.linea(11, 27, 14, 24, pelo.sombra);
    t.linea(31, 26, 33, 21, pelo.sombra);
    if (v === 1) {
      const blanco = (pts: Pt[]) => {
        const m = new Lienzo(t.an, t.al);
        pol(m, pts, 1);
        for (let y = 0; y < t.al; y++)
          for (let x = 0; x < t.an; x++) {
            const q = t.leer(x, y);
            if (m.leer(x, y) && q) t.punto(x, y, q === pelo.sombra ? P.calSombra : P.hueso);
          }
      };
      blanco([[9, 17], [16, 17], [15, 23], [17, 26], [13, 28], [8, 23]]);
      blanco([[30, 16], [35, 9], [37, 12], [36, 19], [39, 23], [35, 31], [30, 31], [32, 24], [29, 21]]);
    }
  });
  pata(l, [[10, 26], [8, 32], [10, 36], [10, 40]], 2, pelo, caña, P.linea, false);
  pata(l, [[33, 26], [34, 33], [34, 40]], 2, pelo, caña, P.linea, false);
  // Cabeza
  parte(l, (t) => {
    pol(t, [[36, 7], [40, 6], [43, 9], [46, 15], [46, 18], [43, 20], [41, 17], [40, 14], [37, 13]], pelo.base);
    volumen(t, pelo.base, pelo.luz, pelo.sombra, 2);
    if (v === 1) { t.linea(41, 8, 44, 14, P.hueso, 2); }
    pol(t, [[42, 16], [46, 15], [46, 18], [43, 20]], v ? P.rosado : P.maderaHonda);
    t.punto(44, 17, P.linea);
  });
  l.rect(40, 10, 2, 2, P.linea);
  l.punto(40, 10, P.hueso);
  // Orejas, crin y tupé
  parte(l, (t) => { pol(t, [[36, 8], [36, 3], [39, 7]], pelo.base); t.punto(37, 6, pelo.sombra); });
  parte(l, (t) => {
    pol(t, [[36, 6], [33, 8], [30, 12], [27, 19], [30, 19], [30, 17], [31, 18], [32, 14], [33, 15], [34, 11], [38, 7]], crin);
    t.linea(34, 9, 30, 15, v ? P.calSombra : P.maderaSombra);
    pol(t, [[37, 6], [41, 7], [40, 9], [39, 8]], crin);
  });
  // Recado: carona de cuero, mandil tejido, cojinillo y cincha
  const tela = v === 0 ? P.rojo : P.azul;
  const telaS = v === 0 ? P.rojoSombra : P.lineaSuave;
  parte(l, (t) => {
    pol(t, [[16, 18], [27, 18], [28, 27], [15, 27]], tela);
    t.rect(16, 18, 2, 8, telaS);
    t.rect(15, 24, 14, 1, P.hueso);
    t.rect(15, 26, 14, 1, telaS);
    t.rect(19, 27, 2, 4, P.tierraHonda);
  });
  parte(l, (t) => {
    pol(t, [[16, 19], [18, 16], [26, 16], [28, 19], [27, 22], [17, 22]], P.cal);
    volumen(t, P.cal, P.hueso, P.calSombra, 2);
    for (let x = 17; x < 28; x += 2) { tenir(t, x, 22, P.calHonda); tenir(t, x + 1, 19, P.calSombra); }
  });
  // Riendas y estribo
  l.linea(43, 19, 39, 23, P.maderaHonda);
  l.linea(39, 23, 28, 18, P.maderaHonda);
  l.linea(23, 22, 23, 30, P.maderaHonda);
  parte(l, (t) => { t.rect(22, 30, 3, 2, P.piedraLuz); });
}

// ───────────────────────── Árboles y plantas de la etapa 3 ─────────────────────────

/** Ramas colgantes del sauce: tiras finas desde la copa, con huecos entre una y otra. */
export function lluvia(l: Lienzo, x0: number, x1: number, desde: (x: number) => number, hasta: (x: number) => number, semilla: number): void {
  for (let x = x0; x <= x1; x++) {
    const tira = Math.floor((x + semilla) / 3);
    const col = (x + semilla) % 3;
    if (col === 2 && azar(tira, 3, semilla) < 0.75) continue;
    const fin = hasta(x) - Math.floor(azar(x, 1, semilla) * 6) - (col === 0 ? 0 : 2);
    const luz = x < (x0 + x1) / 2;
    const corre = Math.floor(azar(tira, 2, semilla) * 5);
    for (let y = desde(x); y <= fin; y++) {
      // Hojas largas en escalera: cada tres filas una clara y debajo su sombra
      const k = (y + corre + col * 2) % 5;
      let q: number = k < 2 ? (luz ? P.hojaLuz : P.hoja) : k < 4 ? (luz ? P.hoja : P.hojaSombra) : P.hojaSombra;
      if (col === 1 && k > 2) q = P.hojaSombra;
      if (y === fin) q = luz ? P.hoja : P.hojaSombra;
      l.punto(x + (k === 0 && col === 0 && y < fin - 2 ? -1 : 0), y, q);
    }
  }
}

/** Un mechón colgante: tiras de 1 a 3 px de largo desparejo, que se abren un poco hacia la punta. */
function mechon(l: Lienzo, x: number, y: number, tiras: [number, number, number][], tono: 0 | 1 | 2): void {
  const [clara, base, sombra] = ([[P.hoja, P.hojaSombra, P.hojaHonda], [P.hojaLuz, P.hoja, P.hojaSombra], [P.hojaLuz, P.hojaLuz, P.hoja]] as const)[tono];
  parte(l, (t) => {
    // La raíz redondeada, que une las tiras con la copa
    const ancho = tiras.reduce((s, [dx, an]) => Math.max(s, dx + an), 0);
    t.elipse(x, y - 2, ancho, 6, base);
    t.elipse(x, y - 2, ancho - 2, 3, clara);
    tiras.forEach(([dx, an, largo], i) => {
      for (let j = 0; j < largo; j++) {
        const corre = j > largo * 0.6 && i === 0 ? -1 : j > largo * 0.6 && i === tiras.length - 1 ? 1 : 0;
        const w = j > largo - 4 ? 1 : an;
        for (let k = 0; k < w; k++) {
          const hoja = (j + i * 3 + k * 2) % 6;
          t.punto(x + dx + k + corre, y + j, k === w - 1 && w > 1 ? (hoja < 2 ? base : sombra) : hoja < 2 ? clara : hoja < 5 ? base : sombra);
        }
      }
    });
  }, P.hojaHonda);
}

function sauce(l: Lienzo, v: number): void {
  l.sombra(6, 53, 44, 11);
  parte(l, (t) => {
    pol(t, v ? [[25, 24], [31, 24], [33, 38], [31, 50], [33, 58], [37, 62], [29, 60], [26, 63], [23, 59], [19, 61], [25, 54], [27, 40]] : [[25, 28], [30, 28], [31, 44], [31, 57], [36, 61], [30, 60], [27, 63], [25, 59], [19, 62], [24, 55], [27, 42]], P.tierraSombra);
    volumen(t, P.tierraSombra, P.tierra, P.tierraHonda, 2);
    t.linea(28, 36, 27, 56, P.tierraHonda);
    t.linea(27, 38, 16, 22, P.tierraSombra, 2);
    t.linea(29, 36, 42, v ? 16 : 24, P.tierraHonda, 2);
  });
  // La primera variante es redonda y pareja; la segunda, ladeada, con la copa en dos pisos
  const g: [number, number, number, number][] = v
    ? [[36, 12, 14, 9], [46, 19, 8, 7], [18, 18, 13, 8], [9, 27, 7, 6], [30, 20, 13, 8]]
    : [[28, 12, 15, 10], [14, 19, 11, 9], [43, 19, 10, 9], [28, 20, 16, 9]];
  // Atrás, lo oscuro: la sombra que se ve entre mechón y mechón
  if (v) {
    mechon(l, 6, 29, [[0, 2, 13], [3, 2, 18], [7, 1, 10]], 0);
    mechon(l, 17, 22, [[0, 2, 15], [3, 1, 11], [6, 2, 13]], 0);
    mechon(l, 33, 21, [[0, 2, 22], [4, 1, 15], [7, 3, 19]], 0);
  } else {
    mechon(l, 9, 22, [[0, 2, 19], [3, 3, 25], [8, 1, 15]], 0);
    mechon(l, 19, 23, [[0, 2, 12], [4, 2, 17]], 0);
    mechon(l, 34, 23, [[0, 2, 18], [4, 3, 13], [9, 2, 22]], 0);
  }
  parte(l, (t) => g.forEach(([x, y, rx, ry], i) => copa(t, x, y, rx, ry, i * 9 + v * 13 + 7)), P.hojaHonda);
  // Adelante, los mechones: dos o tres claros y el resto medios
  if (v) {
    mechon(l, 3, 28, [[0, 1, 15], [2, 3, 24], [6, 1, 19]], 1);
    mechon(l, 12, 22, [[0, 2, 17], [3, 3, 29], [7, 1, 21]], 2);
    mechon(l, 34, 15, [[0, 1, 16], [2, 3, 23], [6, 2, 18]], 1);
    mechon(l, 43, 18, [[0, 2, 30], [3, 3, 37], [7, 1, 26]], 2);
    mechon(l, 49, 24, [[0, 1, 18], [2, 2, 12]], 1);
  } else {
    mechon(l, 3, 21, [[0, 1, 17], [2, 3, 26], [6, 2, 22]], 1);
    mechon(l, 12, 19, [[0, 2, 24], [3, 3, 31], [7, 1, 18]], 2);
    mechon(l, 37, 17, [[0, 2, 20], [3, 3, 33], [7, 1, 24]], 2);
    mechon(l, 45, 21, [[0, 2, 19], [3, 2, 27], [6, 1, 14]], 1);
    mechon(l, 25, 19, [[0, 1, 9], [2, 2, 14], [6, 1, 7]], 1);
  }
}

function coronilla(l: Lienzo, v: number): void {
  l.sombra(5, 41, 38, 11);
  parte(l, (t) => {
    pol(t, [[20, 30], [27, 30], [25, 38], [28, 46], [33, 50], [27, 49], [24, 51], [22, 48], [16, 50], [20, 45], [19, 38]], P.maderaSombra);
    volumen(t, P.maderaSombra, P.madera, P.maderaHonda, 2);
    t.linea(20, 40, v ? 12 : 14, 28, P.maderaSombra, 3);
    t.linea(25, 38, v ? 33 : 35, 27, P.maderaHonda, 2);
  });
  // Copa apretada y oscura, de hoja chica
  const g: [number, number, number, number][] = v
    ? [[25, 13, 14, 11], [13, 22, 11, 10], [35, 23, 11, 10], [23, 26, 15, 10]]
    : [[22, 14, 15, 12], [34, 19, 11, 10], [12, 25, 10, 9], [27, 27, 15, 9]];
  parte(l, (t) => {
    g.forEach(([x, y, rx, ry], i) => copa(t, x, y, rx, ry, i * 11 + v * 5 + 120));
    const baja = new Map<number, number>([[P.hojaLuz, P.hoja], [P.hoja, P.hojaSombra], [P.hojaSombra, P.hojaHonda]]);
    for (let i = 0; i < t.px.length; i++) t.px[i] = baja.get(t.px[i]!) ?? t.px[i]!;
    // Brillo de la hoja dura, arriba a la izquierda, y los frutitos
    for (let i = 0; i < 70; i++) {
      const x = 5 + Math.floor(azar(i, 5, 130 + v) * 34);
      const y = 4 + Math.floor(azar(i, 6, 130 + v) * 24);
      if (x + y < 48 && t.leer(x, y) === P.hojaSombra) { t.punto(x, y, P.hojaLuz); tenir(t, x + 1, y, P.hoja); }
    }
    for (let i = 0; i < (v ? 22 : 8); i++) tenir(t, 6 + Math.floor(azar(i, 7, 140 + v) * 34), 10 + Math.floor(azar(i, 8, 140 + v) * 24), i % 3 ? P.brasa : P.fuego);
  }, P.linea);
}

/** Racimo que cuelga: tres filas de uvas que se angostan. */
function racimo(l: Lienzo, x: number, y: number): void {
  parte(l, (t) => {
    t.rect(x, y, 5, 2, P.florVioleta);
    t.rect(x, y + 2, 4, 2, P.florVioleta);
    t.rect(x + 1, y + 4, 2, 2, P.florVioleta);
    for (const [i, j] of [[1, 0], [0, 2], [3, 0], [2, 3]] as Pt[]) t.punto(x + i, y + j, P.rosado);
    for (const [i, j] of [[4, 1], [3, 3], [2, 5], [1, 2], [2, 1]] as Pt[]) tenir(t, x + i, y + j, P.azul);
  });
}

/** Un tramo de viña: dos palos, tientos tendidos y la cepa trepada. Las variantes 2 y 3 son la 0 y la 1 sin uva. */
function parra(l: Lienzo, variante: number): void {
  const v = variante % 2;
  l.sombra(2, 25, 36, 7);
  for (const x of [3, 34]) parte(l, (t) => palo(t, x, 7, 3, 23));
  for (const y of [11, 19]) { l.rect(6, y, 28, 1, P.tierraHonda); l.rect(6, y + 1, 28, 1, P.tierraSombra); }
  for (const x of v ? [11, 27] : [13, 26])
    parte(l, (t) => {
      t.linea(x, 29, x - 1, 24, P.maderaSombra, 3);
      t.linea(x - 1, 24, x + 1, 19, P.madera, 2);
      t.linea(x + 1, 19, x, 13, P.maderaSombra, 2);
      t.linea(x, 16, x - 5, 12, P.maderaSombra);
      t.linea(x + 1, 15, x + 7, 11, P.maderaSombra);
    });
  const g: [number, number, number, number][] = v
    ? [[8, 11, 6, 5], [17, 9, 7, 5], [28, 12, 7, 5], [33, 15, 4, 4], [20, 15, 5, 4]]
    : [[7, 13, 5, 5], [14, 9, 7, 5], [24, 11, 7, 5], [31, 10, 6, 5], [19, 16, 5, 4]];
  parte(l, (t) => g.forEach(([x, y, rx, ry], i) => copa(t, x, y, rx, ry, i * 4 + v * 19 + 160)), P.hojaHonda);
  if (variante < 2) for (const [x, y] of v ? ([[5, 16], [19, 19], [29, 17]] as Pt[]) : ([[8, 18], [23, 16]] as Pt[])) racimo(l, x, y);
}

/** Lagar de cuero: un cuero colgado de cuatro horquetas, con la uva adentro y la canilla al frente. */
function lagar(l: Lienzo): void {
  l.sombra(1, 24, 46, 11);
  for (const x of [9, 36]) parte(l, (t) => { palo(t, x, 5, 3, 20); t.linea(x, 5, x - 2, 2, P.madera, 2); t.linea(x + 1, 5, x + 3, 2, P.maderaSombra, 2); });
  parte(l, (t) => {
    pol(t, [[4, 14], [8, 10], [40, 10], [44, 14], [41, 23], [35, 28], [24, 29], [13, 28], [7, 23]], P.madera);
    volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 3);
    t.elipse(4, 7, 40, 12, P.maderaLuz);
    t.elipse(7, 9, 34, 9, P.maderaHonda);
    t.elipse(9, 11, 30, 7, P.rojoSombra);
    for (let i = 0; i < 46; i++) {
      const x = 10 + Math.floor(azar(i, 1, 171) * 27);
      const y = 11 + Math.floor(azar(i, 2, 171) * 5);
      if (t.leer(x, y) !== P.rojoSombra) continue;
      t.rect(x, y, 2, 1, P.florVioleta);
      if (i % 4 === 0) t.punto(x, y, P.rosado);
    }
    // Arrugas del cuero y el borde cosido
    for (const x of [12, 24, 35]) t.linea(x, 19, x + (x < 24 ? 1 : -1), 26, P.maderaSombra);
    for (let x = 8; x < 42; x += 4) tenir(t, x, 17 + (x > 14 && x < 34 ? 2 : x > 9 && x < 39 ? 1 : -1), P.tierraLuz);
  });
  for (const x of [4, 41]) parte(l, (t) => { palo(t, x, 11, 3, 23); t.rect(x - 1, 11, 5, 2, P.maderaLuz); });
  for (const x of [4, 41]) l.rect(x, 15, 3, 2, P.tierraLuz);
  // Canilla y el chorrito a la batea
  parte(l, (t) => { t.rect(22, 25, 4, 3, P.maderaSombra); t.rect(22, 25, 4, 1, P.maderaLuz); });
  l.rect(23, 29, 1, 3, P.florVioleta);
  parte(l, (t) => { pol(t, [[17, 30], [31, 30], [29, 34], [19, 34]], P.madera); t.rect(17, 30, 14, 1, P.maderaLuz); t.rect(19, 31, 10, 1, P.rojoSombra); });
}

const DIBUJOS: Record<Tipo, (l: Lienzo, variante: number, paso?: number) => void> = {
  pulperia, rancho, ombu, tala, espinillo, mata, pajonal, piedra, fogon, palenque, carreta, corral, pozo, estaqueado, barril, vaca, caballo, sauce, coronilla, parra, lagar,
  ceibo, palmera, roca: afloramiento, junco, cardo, capilla, iglesia, azotea, toldo, horno, muralla, porton, garita,
  marcela, guaco, mesita,
  ...CIUDAD,
  alambre, alambreV, portera, porteraV, alambreObra,
};
/** Cuántas variantes tiene cada tipo. */
export const VARIANTES = (tipo: Tipo): number => (tipo === 'lagar' || tipo === 'mesita' || tipo === 'muro' || tipo === 'fuerte' || tipo === 'comedias' || tipo === 'portera' || tipo === 'porteraV' ? 1 : tipo === 'casona' || tipo === 'alambreV' || tipo === 'alambreObra' ? 4 : tipo === 'cabildo' || tipo === 'tendal' ? 3 : tipo === 'mastil' ? 7 : tipo === 'parra' ? 4 : tipo === 'vaca' || tipo === 'alambre' || tipo === 'corral' || tipo === 'fogon' ? 3 : 2);

/** paso: cuadro de caminata (1 o 2), solo para la vaca. */
export function dibujarObjeto(tipo: Tipo, variante: number, paso: 0 | 1 | 2 = 0): Lienzo {
  const l = new Lienzo(TIPOS[tipo].an, TIPOS[tipo].al);
  DIBUJOS[tipo](l, Math.floor(variante) % VARIANTES(tipo), paso);
  return l;
}
