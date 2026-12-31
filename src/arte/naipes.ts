/**
 * La baraja española del juego, dibujada por código: 40 naipes y el dorso, en grande (la mano propia)
 * y en chica (lo jugado en la mesa). Puro: se usa en Node y en el navegador.
 */
import { esComodin, numeroDe, paloDe, type Naipe, type Palo } from '../sim/naipes.ts';
import { Lienzo } from './lienzo.ts';
import { P, PELOS, PIELES } from './paleta.ts';

export type Talle = 'grande' | 'chica';
export const MEDIDAS: Record<Talle, { an: number; al: number }> = { grande: { an: 40, al: 60 }, chica: { an: 20, al: 30 } };

type Pt = [number, number];
type Colores = Record<string, number>;

const PIEL = PIELES[0]!;
const PELO = PELOS[1]!;

/** Los tres tonos de cada palo (C base, c sombra, E luz): pintan los símbolos y la ropa de sus figuras. */
const PALO_TONOS: Record<Palo, { C: number; c: number; E: number; T: number; t: number }> = {
  espada: { C: P.azul, c: P.marHondo, E: P.agua, T: P.flor, t: P.pajaSombra },
  basto: { C: P.hoja, c: P.hojaSombra, E: P.hojaLuz, T: P.flor, t: P.pajaSombra },
  oro: { C: P.paja, c: P.pajaSombra, E: P.flor, T: P.rojo, t: P.rojoSombra },
  copa: { C: P.rojo, c: P.rojoSombra, E: P.rojoLuz, T: P.flor, t: P.pajaSombra },
};

const COMUNES: Colores = {
  k: P.linea, W: P.hueso, w: P.calSombra, v: P.calHonda,
  Y: P.flor, y: P.paja, z: P.pajaSombra, f: P.fuegoBlanco,
  R: P.rojo, r: P.rojoSombra, q: P.rojoLuz,
  s: PIEL.base, d: PIEL.sombra, l: PIEL.luz, H: PELO.base, h: PELO.sombra, i: PELO.luz,
  M: P.madera, m: P.maderaSombra, n: P.maderaHonda, N: P.maderaLuz,
  g: P.piedra, G: P.piedraLuz, p: P.piedraSombra,
  A: P.agua, a: P.aguaLuz, B: P.azul, b: P.marHondo,
  V: P.hoja, u: P.hojaSombra, L: P.hojaLuz, o: P.hojaHonda, x: P.tierra, X: P.tierraSombra,
};

// ───────────────────────── Herramientas ─────────────────────────

/** Estampa un dibujo escrito fila por fila; el punto deja ver lo de abajo. */
function estampar(l: Lienzo, filas: readonly string[], x: number, y: number, col: Colores = COMUNES): void {
  filas.forEach((f, j) => {
    for (let i = 0; i < f.length; i++) {
      const k = f[i]!;
      if (k === '.') continue;
      const q = col[k];
      if (q === undefined) throw new Error(`Letra sin color: ${k}`);
      l.punto(x + i, y + j, q);
    }
  });
}
/** Lo simétrico se escribe por la mitad: la otra es el espejo, con los tonos de 'otro' para la luz. */
const espejar = (mitad: readonly string[], otro: Record<string, string> = {}): string[] =>
  mitad.map((f) => f + [...f].reverse().map((k) => otro[k] ?? k).join(''));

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
/** Una pieza aparte, contorneada y apoyada: queda una línea entre pieza y pieza. */
function parte(dest: Lienzo, fn: (t: Lienzo) => void, linea: number = P.linea): void {
  const t = new Lienzo(dest.an, dest.al);
  fn(t);
  dest.pegar(t.contorno(linea), 0, 0);
}

// ───────────────────────── Los cuatro palos ─────────────────────────

/** Espada derecha de 8 de ancho: hoja de acero azul, gavilanes dorados, puño colorado y pomo. */
function espada(l: Lienzo, x: number, y: number, al: number): void {
  const corta = al < 14;
  const hoja = al - (corta ? 5 : 6);
  estampar(l, ['...kk...', '..kaAk..'], x, y);
  for (let j = 2; j < hoja; j++) estampar(l, ['..kaBk..'], x, y + j);
  const puno = corta ? ['kkkk', 'kYYy', 'kkkk', '..kR', '...k'] : ['kkkk', 'kYYy', 'kkkk', '..kR', '..kY', '...k'];
  estampar(l, espejar(puno, { Y: 'y', y: 'z', R: 'r' }), x, y + hoja);
}

/** Basto: un garrote verde, ancho arriba y angosto en el puño, con las puntas cortadas y dos muñones de rama. */
function basto(l: Lienzo, x: number, y: number, al: number, an = 8): void {
  const cx = x + an / 2;
  const r = an / 2 - 1;
  parte(l, (t) => {
    pol(t, [[cx - r + 1, y + 1], [cx + r - 1, y + 1], [cx + r, y + 3], [cx + r, y + al * 0.34], [cx + 1, y + al * 0.66], [cx + 1, y + al - 3], [cx + 2, y + al - 1], [cx - 2, y + al - 1], [cx - 1, y + al - 3], [cx - 1, y + al * 0.66], [cx - r, y + al * 0.34], [cx - r, y + 3]], P.hoja);
    for (let j = y; j < y + al; j++) {
      const fila: number[] = [];
      for (let i = x; i < x + an; i++) if (t.leer(i, j)) fila.push(i);
      if (!fila.length) continue;
      t.punto(fila[0]!, j, P.hojaLuz);
      if (fila.length > 3) t.punto(fila[1]!, j, P.hojaLuz);
      t.punto(fila.at(-1)!, j, P.hojaSombra);
      if (fila.length > 4) t.punto(fila.at(-2)!, j, P.hojaSombra);
    }
    // Las puntas cortadas: madera clara a la vista
    t.rect(cx - r + 1, y + 1, 2 * r - 2, 1, P.pajaLuz);
    t.rect(cx - r + 1, y + 2, 2 * r - 2, 1, P.maderaLuz);
    t.rect(cx - 2, y + al - 2, 4, 1, P.maderaLuz);
  }, P.hojaHonda);
  // Muñones de rama que asoman a los costados
  const munon = (mx: number, my: number, lado: -1 | 1): void => {
    l.rect(mx, my - 1, 1, 1, P.hojaHonda);
    l.rect(mx, my, 1, 2, P.maderaLuz);
    l.rect(mx + lado, my, 1, 2, P.hojaHonda);
    l.rect(mx, my + 2, 1, 1, P.hojaHonda);
  };
  munon(cx + r, y + Math.round(al * 0.22), 1);
  munon(cx - 3, y + Math.round(al * 0.55), -1);
}

/** Moneda de oro de diámetro d: canto, gráfila y flor en el medio. */
function oro(l: Lienzo, x: number, y: number, d: number): void {
  l.elipse(x, y, d, d, P.maderaSombra);
  l.elipse(x + 1, y + 1, d - 2, d - 2, P.paja);
  l.elipse(x + 1, y + 1, d - 3, d - 3, P.flor);
  if (d >= 10) l.elipse(x + 3, y + 3, d - 6, d - 6, P.pajaSombra);
  const c = d / 2;
  if (d >= 10) {
    l.elipse(x + 4, y + 4, d - 8, d - 8, P.flor);
    l.rect(x + c - 1, y + c - 1, 2, 2, P.rojo);
  } else l.rect(x + c - 1, y + c - 1, 2, 2, P.pajaSombra);
  l.punto(x + 2, y + Math.floor(c) - 1, P.fuegoBlanco);
  l.punto(x + Math.floor(c) - 1, y + 2, P.fuegoBlanco);
  l.punto(x + 3, y + 2, P.fuegoBlanco);
  l.punto(x + 2, y + 3, P.fuegoBlanco);
}

/** Copa de 10 de ancho: boca dorada, cáliz colorado, nudo y pie. */
function copa(l: Lienzo, x: number, y: number, al: number): void {
  const cuerpo = al - 7;
  estampar(l, espejar(['kkkkk', 'kfYYy'], { f: 'y', Y: 'y', y: 'z' }), x, y);
  for (let j = 0; j < cuerpo; j++) {
    const k = j / Math.max(cuerpo - 1, 1);
    const fila = k < 0.45 ? 'kqRRR' : k < 0.75 ? '.kqRR' : '..kqR';
    estampar(l, espejar([fila], { q: 'r' }), x, y + 2 + j);
  }
  estampar(l, espejar(['...kk', '..kYY', '...kR', '..kqR', '.kYYy'], { Y: 'y', y: 'z', q: 'r' }), x, y + 2 + cuerpo);
}

/** Ancho del símbolo y cómo se dibuja, centrado en cx, cy. */
function simbolo(l: Lienzo, palo: Palo, cx: number, cy: number, al: number): void {
  if (palo === 'espada') espada(l, cx - 4, cy - (al >> 1), al);
  else if (palo === 'basto') basto(l, cx - 4, cy - (al >> 1), al);
  else if (palo === 'copa') copa(l, cx - 5, cy - (al >> 1), al);
  else oro(l, cx - (al >> 1), cy - (al >> 1), al);
}

// ───────────────────────── Del 2 al 7 ─────────────────────────

/** Dónde va cada símbolo en la carta grande: [centro x, centro y, alto]. */
function reparto(palo: Palo, n: number): [number, number, number][] {
  const largo = palo === 'espada' || palo === 'basto';
  const de = (al: number, ...p: Pt[]): [number, number, number][] => p.map(([x, y]) => [x, y, al]);
  if (largo) {
    switch (n) {
      case 2: return de(32, [13, 30], [27, 30]);
      case 3: return de(32, [10, 30], [20, 30], [30, 30]);
      case 4: return de(18, [13, 20], [27, 20], [13, 40], [27, 40]);
      case 5: return de(16, [12, 19], [28, 19], [20, 30], [12, 41], [28, 41]);
      case 6: return de(12, [13, 17], [27, 17], [13, 30], [27, 30], [13, 43], [27, 43]);
      default: return de(12, [12, 17], [28, 17], [20, 23], [12, 30], [28, 30], [12, 43], [28, 43]);
    }
  }
  const o = palo === 'oro';
  switch (n) {
    case 2: return de(o ? 16 : 17, [20, 20], [20, 40]);
    case 3: return o ? de(12, [13, 18], [20, 30], [27, 42]) : de(16, [20, 20], [13, 39], [27, 39]);
    case 4: return de(o ? 12 : 16, [13, 20], [27, 20], [13, 40], [27, 40]);
    case 5: return de(o ? 10 : 13, [12, 18], [28, 18], [20, 30], [12, 42], [28, 42]);
    case 6: return de(o ? 10 : 12, [13, 17], [27, 17], [13, 30], [27, 30], [13, 43], [27, 43]);
    default: return de(o ? 10 : 12, [11, 17], [29, 17], [20, 23], [11, 30], [29, 30], [11, 43], [29, 43]);
  }
}

// ───────────────────────── Los ases ─────────────────────────

/** Una hoja de laurel: dos tonos, en diagonal hacia 'lado'. */
function laurel(l: Lienzo, x: number, y: number, lado: -1 | 1): void {
  const filas = ['.kk..', 'kLLk.', 'kLVVk', '.kVuk', '..kk.'];
  estampar(l, lado < 0 ? filas : filas.map((f) => [...f].reverse().join('')), x, y);
}

function asEspada(l: Lienzo): void {
  // Dos ramas de laurel que abrazan la hoja
  for (const [x0, y0, x1, y1] of [[17, 44, 11, 39], [11, 39], [10, 33], [10, 27], [12, 22]].flatMap((p, i, a) => (i ? [[...(i === 1 ? [17, 44] : a[i - 1]!), ...p]] : [])) as number[][]) {
    l.linea(x0!, y0!, x1!, y1!, P.hojaSombra);
    l.linea(39 - x0!, y0!, 39 - x1!, y1!, P.hojaSombra);
  }
  for (const [x, y] of [[8, 37], [7, 32], [7, 27], [9, 22]] as Pt[]) {
    laurel(l, x, y, -1);
    laurel(l, 35 - x, y, 1);
  }
  parte(l, (t) => {
    // Hoja ancha de acero azul, con canal
    pol(t, [[20, 6], [23, 11], [23, 36], [17, 36], [17, 11]], P.agua);
    t.rect(17, 11, 2, 25, P.aguaLuz);
    t.rect(21, 11, 2, 25, P.azul);
    t.rect(19, 10, 1, 26, P.espuma);
    t.rect(20, 10, 1, 26, P.marHondo);
    t.rect(19, 7, 1, 3, P.aguaLuz);
  });
  // Guarda curva dorada, puño colorado y pomo
  parte(l, (t) => {
    pol(t, [[11, 35], [15, 37], [25, 37], [29, 35], [30, 39], [26, 40], [14, 40], [10, 39]], P.flor);
    t.rect(14, 39, 12, 1, P.pajaSombra);
    t.rect(11, 36, 2, 2, P.fuegoBlanco);
  });
  parte(l, (t) => {
    t.rect(18, 41, 4, 6, P.rojo);
    t.rect(18, 41, 1, 6, P.rojoLuz);
    t.rect(21, 41, 1, 6, P.rojoSombra);
    for (let y = 42; y < 47; y += 2) t.rect(18, y, 4, 1, P.rojoSombra);
  });
  parte(l, (t) => { t.elipse(17, 47, 6, 5, P.flor); t.rect(18, 48, 2, 1, P.fuegoBlanco); t.rect(19, 50, 3, 1, P.pajaSombra); });
  // La corona, ensartada en la punta
  parte(l, (t) => {
    pol(t, [[13, 13], [16, 17], [20, 13], [24, 17], [27, 13], [26, 21], [14, 21]], P.flor);
    t.rect(14, 19, 12, 2, P.paja);
    t.rect(14, 21, 12, 1, P.pajaSombra);
    t.rect(19, 19, 2, 2, P.rojo);
    t.punto(16, 19, P.azul);
    t.punto(23, 19, P.azul);
    t.punto(14, 15, P.fuegoBlanco);
  });
}

function asBasto(l: Lienzo): void {
  for (const [x, y, lado] of [[8, 16, -1], [8, 34, -1], [27, 25, 1], [26, 40, 1], [8, 25, -1]] as [number, number, -1 | 1][]) laurel(l, x, y, lado);
  // El garrote: grueso arriba, retorcido, con el puño al pie
  parte(l, (t) => {
    pol(t, [[17, 7], [23, 6], [27, 9], [28, 15], [26, 20], [27, 24], [24, 30], [23, 40], [24, 47], [22, 52], [17, 52], [16, 47], [17, 40], [15, 31], [13, 24], [14, 19], [12, 14], [13, 9]], P.hoja);
    for (let y = 0; y < t.al; y++) {
      const fila: number[] = [];
      for (let x = 0; x < t.an; x++) if (t.leer(x, y)) fila.push(x);
      fila.forEach((x, i) => {
        if (i < 2) t.punto(x, y, P.hojaLuz);
        else if (i >= fila.length - 3) t.punto(x, y, P.hojaSombra);
      });
    }
    t.linea(17, 17, 19, 28, P.hojaSombra);
    t.linea(19, 28, 19, 38, P.hojaSombra);
    t.linea(23, 12, 22, 22, P.hojaSombra);
    t.linea(16, 11, 16, 14, P.pastoLuz);
    t.linea(18, 30, 19, 34, P.pastoLuz);
  }, P.hojaHonda);
  const corte = (x: number, y: number, an: number): void =>
    parte(l, (t) => { t.elipse(x, y, an, an, P.maderaLuz); t.elipse(x + 1, y + 1, an - 2, an - 2, P.madera); t.punto(x + (an >> 1), y + (an >> 1), P.maderaHonda); }, P.hojaHonda);
  // Punta cortada arriba y dos ramas podadas, a distinta altura para que no parezcan ojos
  parte(l, (t) => { t.elipse(16, 5, 9, 5, P.maderaLuz); t.elipse(18, 6, 5, 3, P.madera); t.punto(20, 7, P.maderaHonda); }, P.hojaHonda);
  corte(10, 13, 5);
  corte(25, 27, 4);
  // Cinta colorada atada al puño, con moño y dos cabos
  parte(l, (t) => {
    pol(t, [[15, 43], [10, 41], [10, 47], [15, 45]], P.rojo);
    pol(t, [[24, 43], [29, 41], [29, 47], [24, 45]], P.rojoSombra);
    pol(t, [[18, 45], [15, 54], [17, 53], [18, 55], [20, 45]], P.rojo);
    pol(t, [[20, 45], [22, 55], [23, 53], [25, 54], [22, 45]], P.rojoSombra);
  });
  parte(l, (t) => { t.rect(16, 42, 7, 4, P.rojo); t.rect(16, 42, 7, 1, P.rojoLuz); t.rect(18, 43, 3, 3, P.rojoLuz); });
}

function asOro(l: Lienzo): void {
  for (const [x, y] of [[7, 37], [9, 41], [13, 43]] as Pt[]) {
    laurel(l, x, y, -1);
    laurel(l, 35 - x, y, 1);
  }
  parte(l, (t) => {
    t.elipse(6, 13, 28, 28, P.paja);
    t.elipse(6, 13, 27, 27, P.flor);
    t.elipse(9, 16, 22, 22, P.pajaSombra);
    t.elipse(10, 17, 20, 20, P.flor);
    // Rayos del sol
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      t.linea(Math.round(19.5 + Math.cos(a) * 5), Math.round(26.5 + Math.sin(a) * 5), Math.round(19.5 + Math.cos(a) * 9), Math.round(26.5 + Math.sin(a) * 9), i % 2 ? P.pajaSombra : P.fuego);
    }
    t.elipse(14, 21, 12, 12, P.maderaSombra);
    t.elipse(15, 22, 10, 10, P.fuegoLuz);
    // La cara del sol
    t.rect(17, 25, 2, 2, P.maderaHonda);
    t.rect(21, 25, 2, 2, P.maderaHonda);
    t.rect(18, 29, 4, 1, P.rojoSombra);
    t.punto(17, 28, P.rojoLuz);
    t.punto(22, 28, P.rojoLuz);
    for (const [x, y] of [[9, 22], [10, 20], [11, 18], [13, 16], [15, 15]] as Pt[]) t.rect(x, y, 2, 1, P.fuegoBlanco);
  }, P.maderaSombra);
}

function asCopa(l: Lienzo): void {
  // Tapa con pomo
  parte(l, (t) => {
    pol(t, [[11, 20], [14, 15], [18, 13], [22, 13], [26, 15], [29, 20]], P.flor);
    t.rect(11, 19, 18, 1, P.pajaSombra);
    t.linea(14, 16, 18, 14, P.fuegoBlanco);
    t.linea(20, 14, 20, 18, P.paja);
    t.linea(25, 16, 27, 19, P.pajaSombra);
  });
  parte(l, (t) => { t.rect(18, 11, 4, 3, P.paja); t.elipse(17, 7, 6, 6, P.rojo); t.rect(18, 8, 2, 2, P.rojoLuz); t.rect(19, 11, 3, 1, P.rojoSombra); });
  // Cáliz
  parte(l, (t) => {
    pol(t, [[9, 22], [31, 22], [30, 29], [26, 34], [22, 36], [18, 36], [14, 34], [10, 29]], P.rojo);
    for (let y = 22; y < 36; y++) {
      const fila: number[] = [];
      for (let x = 0; x < 40; x++) if (t.leer(x, y)) fila.push(x);
      fila.forEach((x, i) => {
        if (i < 3) t.punto(x, y, P.rojoLuz);
        else if (i >= fila.length - 4) t.punto(x, y, P.rojoSombra);
      });
    }
    t.rect(9, 22, 22, 3, P.flor);
    t.rect(9, 22, 8, 1, P.fuegoBlanco);
    t.rect(9, 24, 22, 1, P.pajaSombra);
    pol(t, [[20, 26], [23, 29], [20, 32], [17, 29]], P.flor);
    t.rect(19, 28, 2, 2, P.azul);
    t.rect(13, 27, 2, 2, P.flor);
    t.rect(25, 27, 2, 2, P.paja);
  });
  // Nudo y pie
  parte(l, (t) => { t.rect(18, 37, 4, 7, P.paja); t.rect(18, 37, 1, 7, P.flor); t.rect(21, 37, 1, 7, P.pajaSombra); });
  parte(l, (t) => { t.elipse(16, 38, 8, 5, P.flor); t.rect(18, 39, 2, 1, P.fuegoBlanco); t.rect(18, 41, 5, 1, P.pajaSombra); });
  parte(l, (t) => {
    pol(t, [[17, 44], [23, 44], [28, 48], [29, 51], [11, 51], [12, 48]], P.flor);
    t.rect(11, 49, 18, 1, P.paja);
    t.rect(11, 50, 18, 1, P.pajaSombra);
    t.linea(13, 47, 17, 45, P.fuegoBlanco);
  });
}

const ASES: Record<Palo, (l: Lienzo) => void> = { espada: asEspada, basto: asBasto, oro: asOro, copa: asCopa };

// ───────────────────────── Las figuras ─────────────────────────

/** Sota: un paje de pie, con montera, coleta, casaca, calzón, medias blancas y zapato de hebilla. */
const SOTA = [
  '...........',
  '.......kkkk',
  '.....kkCCCC',
  '....kECCCCC',
  '...kECCCCCC',
  '...kTTTTTTT',
  '...kHHHHHHH',
  '..kHiHsssss',
  '..kHHsskkss',
  '..kHHsswkss',
  '..kHhssssss',
  '..kHhdssssd',
  '...kk.dsssR',
  '......kdsss',
  '....kkkWWWW',
  '...kECCkWWW',
  '..kECCCCkwW',
  '..kECCCTkWw',
  '..kECCCCTkW',
  '..kECCcCkTk',
  '..kECCcCkWT',
  '..kECCcCkWW',
  '..kTTTTCkWT',
  '..kWWWkCkWW',
  '..kslskkyyy',
  '...kkkECkkk',
  '....kECCCCk',
  '....kECCCCk',
  '...kECCCckk',
  '...kkkkkkCC',
  '.....kCCCCk',
  '.....kCCCck',
  '.....kTTTk.',
  '.....kWWwk.',
  '.....kWWwk.',
  '......kWwk.',
  '.....kkWwk.',
  '....kmmYk..',
  '....kkkkk..',
];

/** Rey: corona, barba, manto con cuello de armiño y ropón hasta el suelo. */
const REY = [
  '......k...k',
  '.....kYk.kY',
  '.....kYYkYY',
  '.....kYYYYR',
  '.....kzyyzy',
  '....kGGGHHH',
  '...kGGsssss',
  '...kGgsskks',
  '...kGgsswks',
  '...kGgsssss',
  '...kGgsGGGd',
  '...kggGGGGR',
  '....kgGGGGG',
  '...kkkgGGGG',
  '..kWWWkgGGG',
  '.kWWkWWkggg',
  '.kWWWWWWkkk',
  'kECkWWkWWkY',
  'kECCkkWWWkY',
  'kECCCCkkkYy',
  'kECCkCCCkYR',
  'kECCkCCCkYy',
  'kECCkCCCkWW',
  'kECkCCCCkWk',
  'kWWkCCCCkWW',
  'kskkTTTTTTT',
  '.kkECCCCkYy',
  '.kECCCCCkYy',
  '.kECCcCCkYy',
  'kECCCcCCkYy',
  'kECCcCCCkYy',
  'kECCcCCCkYy',
  'kECCcCCCkYy',
  'kTTTTTTTTTT',
  'kWWkWWWkWWk',
  'kWwWWwWWwWW',
  'kkkkkkkkkkk',
];

const coloresPalo = (palo: Palo): Colores => ({ ...COMUNES, ...PALO_TONOS[palo] });

/** El brazo derecho levantado, con la mano donde agarra. */
function brazo(l: Lienzo, col: Colores, hombro: Pt, mano: Pt): void {
  parte(l, (t) => {
    const [hx, hy] = hombro;
    const [mx, my] = mano;
    const codo: Pt = [hx + 4, hy + 4];
    t.linea(hx, hy, codo[0], codo[1], col.C!, 3);
    t.linea(codo[0], codo[1], mx - 1, my + 3, col.C!, 3);
    t.linea(hx, hy + 1, codo[0], codo[1] + 1, col.c!, 3);
    t.rect(mx - 2, my + 2, 4, 2, P.hueso);
    t.rect(mx - 1, my, 3, 3, PIEL.base);
    t.punto(mx - 1, my, PIEL.luz);
  });
}

/** El palo que tiene la figura en la mano, arriba a la derecha. */
function enLaMano(l: Lienzo, palo: Palo, col: Colores, hombro: Pt): void {
  if (palo === 'espada') {
    brazo(l, col, hombro, [31, 26]);
    espada(l, 27, 5, 22);
    parte(l, (t) => t.rect(30, 26, 3, 2, PIEL.base));
  } else if (palo === 'basto') {
    basto(l, 26, 6, 28);
    brazo(l, col, hombro, [31, 25]);
    parte(l, (t) => { t.rect(29, 26, 4, 2, PIEL.base); t.rect(29, 26, 4, 1, PIEL.luz); });
  } else if (palo === 'oro') {
    brazo(l, col, hombro, [30, 21]);
    oro(l, 24, 9, 12);
  } else {
    brazo(l, col, hombro, [30, 21]);
    copa(l, 25, 7, 15);
  }
}

function sota(l: Lienzo, palo: Palo): void {
  const col = coloresPalo(palo);
  // Piso de tierra
  l.rect(6, 49, 19, 1, P.tierraSombra);
  estampar(l, espejar(SOTA, { E: 'c', W: 'w', T: 't', Y: 'y', i: 'h' }), 5, 11, col);
  // Pluma en la montera
  estampar(l, ['...kk.', '..kWWk', '.kWWwk', 'kWWwk.', '.kwk..', '..k...'], 18, 8, col);
  enLaMano(l, palo, col, [21, 27]);
}

function rey(l: Lienzo, palo: Palo): void {
  const col = coloresPalo(palo);
  l.rect(5, 49, 22, 1, P.tierraSombra);
  estampar(l, espejar(REY, { E: 'c', W: 'w', T: 't', Y: 'y', G: 'g' }), 5, 12, col);
  enLaMano(l, palo, col, [23, 29]);
}

/** Caballo: el jinete de tricornio y casaca sobre su animal de costado, con una mano levantada. */
function caballo(l: Lienzo, palo: Palo): void {
  const col = coloresPalo(palo);
  const tordillo = palo === 'oro' || palo === 'copa';
  const [pel, luz, som, crin] = tordillo ? [P.cal, P.hueso, P.calHonda, P.piedraSombra] : [P.madera, P.maderaLuz, P.maderaSombra, P.maderaHonda];
  l.rect(5, 49, 20, 1, P.tierraSombra);
  // Se arma dos filas más abajo de donde va: así los cascos no tocan el número de abajo.
  const t0 = new Lienzo(l.an, l.al);
  // Cola
  parte(t0, (t) => { pol(t, [[28, 34], [32, 34], [34, 38], [35, 44], [33, 49], [31, 46], [31, 40], [28, 37]], crin); t.linea(31, 36, 33, 41, som); });
  const pata = (pts: Pt[], color: number): void =>
    parte(t0, (t) => {
      for (let i = 1; i < pts.length; i++) t.linea(pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], color, 2);
      const [x, y] = pts.at(-1)!;
      t.rect(x - 1, y, 4, 2, P.linea);
    });
  // Patas de allá, en sombra
  pata([[15, 40], [15, 45], [15, 49]], som);
  pata([[24, 40], [22, 45], [23, 49]], som);
  // Cuerpo, cogote y cabeza
  parte(t0, (t) => {
    t.elipse(9, 31, 23, 13, pel);
    pol(t, [[11, 39], [9, 33], [8, 28], [6, 26], [10, 20], [14, 24], [18, 33]], pel);
    pol(t, [[10, 19], [7, 21], [4, 28], [4, 31], [7, 32], [10, 28], [13, 25]], pel);
    for (let y = 0; y < t.al; y++)
      for (let x = 0; x < t.an; x++) {
        if (!t.leer(x, y)) continue;
        if (y >= 41) t.punto(x, y, som);
        else if ((y <= 33 && x > 24) || (x + y < 33 && y > 20)) t.punto(x, y, luz);
      }
    t.linea(11, 31, 13, 37, som);
    // Hocico, quijada y ojo
    t.rect(4, 30, 3, 2, tordillo ? P.piedra : P.maderaHonda);
    t.punto(5, 29, P.linea);
    t.rect(8, 23, 2, 2, P.linea);
    t.punto(8, 23, P.hueso);
  });
  // Orejas y crin
  parte(t0, (t) => { pol(t, [[9, 20], [9, 15], [12, 19]], pel); t.punto(9, 17, luz); });
  parte(t0, (t) => pol(t, [[11, 19], [14, 20], [17, 25], [19, 31], [16, 31], [14, 26], [12, 22]], crin));
  // Patas de acá: una mano levantada
  pata([[12, 41], [7, 43], [8, 47]], pel);
  pata([[28, 40], [27, 45], [28, 49]], pel);
  // Mandil, cincha y rienda
  parte(t0, (t) => { pol(t, [[17, 30], [27, 30], [28, 36], [17, 36]], P.rojo); t.rect(17, 35, 11, 1, P.flor); t.rect(25, 31, 2, 4, P.rojoSombra); });
  t0.linea(21, 37, 21, 43, P.linea, 2);
  t0.linea(7, 29, 15, 28, P.linea);
  // El jinete: torso, pierna con bota
  parte(t0, (t) => {
    pol(t, [[18, 20], [25, 20], [27, 26], [28, 32], [21, 32], [18, 30], [16, 27], [17, 23]], col.C!);
    t.rect(18, 21, 2, 8, col.E!);
    pol(t, [[25, 22], [27, 26], [28, 32], [24, 32]], col.c!);
    t.rect(21, 21, 1, 9, col.T!);
    for (let y = 23; y < 29; y += 3) t.punto(20, y, P.hueso);
    t.rect(18, 29, 10, 2, P.linea);
    t.rect(20, 29, 2, 2, P.flor);
  });
  parte(t0, (t) => { t.linea(21, 32, 17, 34, col.c!, 3); t.linea(21, 31, 17, 33, col.C!, 3); });
  parte(t0, (t) => { pol(t, [[16, 33], [20, 33], [20, 42], [15, 42], [15, 40], [17, 40]], P.linea); t.rect(17, 34, 1, 6, P.piedraSombra); t.rect(16, 34, 4, 2, P.hueso); });
  // Brazo que lleva la rienda
  parte(t0, (t) => { t.linea(20, 23, 16, 27, col.E!, 3); t.rect(14, 26, 3, 3, PIEL.base); t.rect(16, 26, 2, 3, P.hueso); });
  // Cabeza con peluca y tricornio
  estampar(t0, [
    '..kkkkkk..',
    '.kGssssGk.',
    'kGskssksGk',
    'kGsssdsGGk',
    'kgksRRskgk',
    '.kkkddkkk.',
    '...kWWk...',
  ], 16, 14, col);
  estampar(t0, [
    '......kk......',
    '....kkmmkk....',
    '...kMMmmmmk...',
    'k.kMMmmmmmmk.k',
    'kYkmmYYYYmmkYk',
    'kmmYYkkkkYYmmk',
    '.kkk......kkk.',
  ], 14, 8, { ...col, M: P.maderaSombra, m: P.maderaHonda });
  parte(t0, (t) => { t.rect(24, 9, 2, 3, P.rojo); t.punto(24, 9, P.rojoLuz); });
  l.pegar(t0, 0, -2);
  // Lo que lleva en la mano va sin correr: si subiera, se metería en el marco.
  enLaMano(l, palo, col, [25, 21]);
}

// ───────────────────────── La carta ─────────────────────────

const CIFRAS: Record<string, string[]> = {
  '0': ['.####.', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'],
  '1': ['.##', '###', '.##', '.##', '.##', '.##', '.##'],
  '2': ['.###.', '##.##', '...##', '..##.', '.##..', '##...', '#####'],
  '3': ['####.', '...##', '...##', '.###.', '...##', '...##', '####.'],
  '4': ['...##', '..###', '.#.##', '#..##', '#####', '...##', '...##'],
  '5': ['#####', '##...', '####.', '...##', '...##', '##.##', '.###.'],
  '6': ['.###.', '##...', '##...', '####.', '##.##', '##.##', '.###.'],
  '7': ['#####', '...##', '...##', '..##.', '..##.', '.##..', '.##..'],
};
const anchoNumero = (n: number): number => [...String(n)].reduce((s, d) => s + CIFRAS[d]![0]!.length + 1, -1);
function numero(l: Lienzo, n: number, x: number, y: number): void {
  for (const d of String(n)) {
    estampar(l, CIFRAS[d]!, x, y, { '#': P.linea });
    x += CIFRAS[d]![0]!.length + 1;
  }
}

/** El cartón: crema, con canto oscuro, esquinas redondeadas y un filo de sombra abajo a la derecha. */
function carton(an: number, al: number): Lienzo {
  const l = new Lienzo(an, al);
  l.rect(1, 0, an - 2, al, P.linea);
  l.rect(0, 1, an, al - 2, P.linea);
  l.rect(1, 1, an - 2, al - 2, P.hueso);
  l.rect(2, al - 2, an - 3, 1, P.calSombra);
  l.rect(an - 2, 2, 1, al - 3, P.calSombra);
  for (const [x, y] of [[1, 1], [an - 2, 1], [1, al - 2], [an - 2, al - 2]] as Pt[]) l.punto(x, y, P.linea);
  return l;
}

/** Cortes de la pinta en la línea del marco: ninguno en oros, uno en copas, dos en espadas, tres en bastos. */
export const PINTAS: Record<Palo, number> = { oro: 0, copa: 1, espada: 2, basto: 3 };
const CORTES: number[][] = [[], [24], [20, 28], [18, 24, 30]];

/** Número, y marco con su pinta. Se arma la mitad de arriba a la izquierda y la otra es la misma girada. */
function marco(l: Lienzo, palo: Palo | null, n: number): void {
  const t = new Lienzo(l.an, l.al);
  const desde = palo ? anchoNumero(n) + 5 : 12;
  t.rect(desde, 3, 37 - desde, 1, P.tintaSuave);
  if (palo) for (const x of CORTES[PINTAS[palo]]!) t.rect(x, 3, 3, 1, P.hueso);
  t.rect(3, 12, 1, 45, P.tintaSuave);
  if (palo) numero(t, n, 3, 3);
  else estampar(t, ESTRELLA, 3, 3);
  for (let y = 0; y < t.al; y++)
    for (let x = 0; x < t.an; x++) {
      const q = t.leer(x, y);
      if (!q) continue;
      l.punto(x, y, q);
      l.punto(l.an - 1 - x, l.al - 1 - y, q);
    }
}

const ESTRELLA = ['...r...', '..rRr..', 'rrRqRrr', '.rRqRr.', '..rRr..', '.rRrRr.', '.rr.rr.'];
/** El bufón del comodín, por la mitad: del otro lado el gorro es azul. */
const OTRO_LADO = { R: 'B', r: 'b', q: 'A' };
/** La cara no cambia de color de un lado al otro. */
const DE_BUFON: Colores = { ...COMUNES, '1': P.rojoSombra, '2': P.rojoLuz };
const BUFON = [
  '...........kk', '..........kYf', '..........kyY', '...........kk', '...........kR', '..........kRq', '...kkk....kRR',
  '..kRRRkk..kRR', '.kRqqRRRkkRRR', '.kRqkkRRRRRRR', 'kRqk..krRRRRR', 'kRk....krrRRR', '.k.....krrrRR', 'kYk....kYYYYY',
  'kyk....kyzyzy', '.k.....kHslll', '.......kHslll', '.......kslkkl', '.......kslWkl', '.......kdslsl', '.......kd2sss',
  '........kdks1', '........kdd11', '.........kdss', '..........kkd', '......kkkkkdd', '....kkRRkWkkk', '...kRRRkWWWkW',
  '..kRRqkWWwkWW', '..kRqRRkWwkWw', '..kRRRRRkkRkk', '..krRRRRRRRRY', '..krrRRRRRRRR', '..kkkkkkkkkkk',
];
const BUFON_CHICO = [
  '......kk', '.....kYf', '......kk', '......kR', '.kkk..kR', 'kRRRkkRR', 'kRkRRRRR', 'kYkrRRRR', '.k.kYYYY', '...kslll', '...kslkl', '...kdsll', '....kds1', '.....kkk',
];
function comodin(talle: Talle): Lienzo {
  const { an, al } = MEDIDAS[talle];
  const l = carton(an, al);
  if (talle === 'grande') {
    marco(l, null, 0);
    estampar(l, espejar(BUFON, OTRO_LADO), 7, 13, DE_BUFON);
  } else {
    estampar(l, ESTRELLA, 2, 2);
    estampar(l, espejar(BUFON_CHICO, OTRO_LADO), 2, 11, DE_BUFON);
    l.rect(2, 27, 16, 1, P.tintaSuave);
  }
  return l;
}

function grande(palo: Palo, n: number): Lienzo {
  const l = carton(40, 60);
  marco(l, palo, n);
  if (n === 1) ASES[palo](l);
  else if (n === 10) sota(l, palo);
  else if (n === 11) caballo(l, palo);
  else if (n === 12) rey(l, palo);
  else for (const [cx, cy, al] of reparto(palo, n)) simbolo(l, palo, cx, cy, al);
  return l;
}

/** En la chica manda la lectura: el número bien grande, un solo símbolo y la pinta al pie. */
function chica(palo: Palo, n: number): Lienzo {
  const l = carton(20, 30);
  numero(l, n, 2, 2);
  if (palo === 'oro') oro(l, 3, 11, 14);
  else simbolo(l, palo, 10, 18, 16);
  l.rect(2, 27, 16, 1, P.tintaSuave);
  for (const x of [[], [9], [6, 12], [5, 9, 13]][PINTAS[palo]]!) l.rect(x, 27, 2, 1, P.hueso);
  return l;
}

export function dibujarNaipe(naipe: Naipe, talle: Talle): Lienzo {
  if (esComodin(naipe)) return comodin(talle);
  const palo = paloDe(naipe);
  const n = numeroDe(naipe);
  return talle === 'grande' ? grande(palo, n) : chica(palo, n);
}

/** Dorso: campo colorado con enrejado de oro y un rosetón. Se dibuja un cuarto y se espeja. */
export function dibujarDorso(talle: Talle): Lienzo {
  const { an, al } = MEDIDAS[talle];
  const l = carton(an, al);
  const [m, paso, r] = talle === 'grande' ? [3, 8, 9] : [2, 6, 5];
  const cuarto = new Lienzo(an / 2, al / 2);
  for (let y = m; y < al / 2; y++)
    for (let x = m; x < an / 2; x++) {
      const borde = x === m || y === m;
      const a = (x + y) % paso;
      const b = (((x - y) % paso) + paso) % paso;
      const dx = an / 2 - x - 0.5;
      const dy = al / 2 - y - 0.5;
      const d = Math.hypot(dx, dy);
      let q: number = borde ? P.pajaSombra : a === 0 || b === 0 ? P.paja : P.rojoSombra;
      if (!borde && (x === m + 1 || y === m + 1)) q = P.rojo;
      if (!borde && a === 0 && b === 0) q = P.flor;
      // Rosetón: aro, ocho pétalos y botón
      if (d < r) q = d > r - 1.2 ? P.flor : d > r - 2.4 ? P.rojo : Math.abs(dx - dy) < 1 || dx < 1 || dy < 1 ? P.flor : d < r * 0.3 ? P.fuegoBlanco : P.azul;
      cuarto.punto(x, y, q);
    }
  for (let y = m; y < al / 2; y++)
    for (let x = m; x < an / 2; x++) {
      const q = cuarto.leer(x, y);
      for (const [px, py] of [[x, y], [an - 1 - x, y], [x, al - 1 - y], [an - 1 - x, al - 1 - y]] as Pt[]) l.punto(px, py, q);
    }
  return l;
}

const COLUMNAS = 10;
/** Los 40, el dorso y los dos comodines. */
export const CASILLEROS = 43;
/** Dónde está cada naipe en la hoja: diez por fila; el dorso en el casillero 40 y los comodines detrás. */
export function cuadroNaipe(naipe: Naipe | 'dorso', talle: Talle): { x: number; y: number; al: number; an: number } {
  const i = naipe === 'dorso' ? 40 : naipe;
  const { an, al } = MEDIDAS[talle];
  return { x: (i % COLUMNAS) * an, y: Math.floor(i / COLUMNAS) * al, an, al };
}

export function hojaDeNaipes(talle: Talle): Lienzo {
  const { an, al } = MEDIDAS[talle];
  const l = new Lienzo(an * COLUMNAS, al * 5);
  for (let i = 0; i < CASILLEROS; i++) {
    const q = cuadroNaipe(i === 40 ? 'dorso' : i, talle);
    l.pegar(i === 40 ? dibujarDorso(talle) : dibujarNaipe(i, talle), q.x, q.y);
  }
  return l;
}
