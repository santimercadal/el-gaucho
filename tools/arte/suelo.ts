/** El suelo, píxel por píxel en coordenadas del mundo: los trozos vecinos calzan sin costura. */
import { Lienzo, azar, ruido } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { CASAS, OBJETOS, PASO, RADIO_PASO, espesura, orillaAgua, orillaCamino } from '../../src/sim/mapa.ts';

const M = 8; // margen para mirar vecinos
const enPaso = (x: number, y: number): boolean => Math.hypot(x - PASO.x, (y - PASO.y) * 1.3) < RADIO_PASO;
/** Borde irregular del vado, para que no sea una elipse de compás. */
const hondoEnPaso = (x: number, y: number): number => Math.hypot(x - PASO.x, (y - PASO.y) * 1.3) + (ruido(x, y, 9, 61) - 0.5) * 9;

/** Ruido de manchas con las coordenadas torcidas: bordes orgánicos, sin lados rectos. */
const mancha = (x: number, y: number, escala: number, semilla: number): number =>
  ruido(x + (ruido(x, y, 17, semilla + 100) - 0.5) * 22, y + (ruido(x, y, 17, semilla + 101) - 0.5) * 22, escala, semilla) * 0.8 + ruido(x, y, 19, semilla + 1) * 0.2;
const esSeco = (x: number, y: number): boolean => mancha(x, y, 120, 13) > 0.69;
const esClaro = (x: number, y: number): boolean => mancha(x, y, 56, 11) > 0.69;
const esOscuro = (x: number, y: number): boolean => mancha(x, y, 72, 15) < 0.25;

/** Cuánto monte hay, con el borde deshilachado: de ahí para arriba el piso se oscurece. */
const bajoMonte = (x: number, y: number): number => espesura(x, y) + (ruido(x, y, 13, 71) - 0.5) * 0.22 + (azar(x >> 1, y >> 1, 72) - 0.5) * 0.06;

/** Las hileras de la viña y dónde hay tierra pisada: delante de cada casa. */
const HILERAS = [...new Set(OBJETOS.filter((o) => o.tipo === 'parra').map((o) => o.y))].map((y) => {
  const xs = OBJETOS.filter((o) => o.tipo === 'parra' && o.y === y).map((o) => o.x);
  return { y, x0: Math.min(...xs) - 26, x1: Math.max(...xs) + 26 };
});
const labrado = (x: number, y: number): number => {
  for (const h of HILERAS) {
    const corre = Math.floor(ruido(x, y, 8, 73) * 5) - 2;
    const d = y - h.y + corre;
    if (x < h.x0 + corre * 3 || x > h.x1 + corre * 3 || d < -9 || d > 7) continue;
    // Tierra carpida: terrones sueltos y un surco cortado al pie de las cepas
    const n = azar(x >> 1, y, 82);
    if ((d < -6 || d > 4) && n < 0.4) return 0;
    if (d >= -2 && d <= 0 && n < 0.7) return P.tierraHonda;
    return n < 0.22 ? P.tierraHonda : n > 0.88 ? P.tierraLuz : n > 0.6 ? P.tierra : P.tierraSombra;
  }
  return 0;
};
const pisado = (x: number, y: number): boolean =>
  CASAS.some((c) => Math.hypot((x - c.x) / 52, (y - c.y - 10) / 22) + (ruido(x, y, 11, 74) - 0.5) * 0.7 < 1);

/** Piso del monte: hoja caída, palitos y manchas de sombra. */
function pisoDeMonte(x: number, y: number, cuanto: number): number {
  const sombra = mancha(x, y, 34, 75);
  let q: number = cuanto > 0.3 ? (sombra < 0.42 ? P.hojaHonda : P.pastoHondo) : sombra < 0.45 ? P.pastoHondo : P.pastoSombra;
  // Hojas: rombitos de 2 o 3 px en una grilla corrida
  const cx = Math.floor((x + Math.floor(y / 4) * 3) / 5);
  const cy = Math.floor(y / 4);
  if (azar(cx, cy, 76) < 0.2 + cuanto * 0.35) {
    const dx = x + Math.floor(y / 4) * 3 - cx * 5 - 1;
    const dy = y - cy * 4 - 1;
    const hoja = [P.secoSombra, P.tierraSombra, P.hojaSombra, P.tierraHonda, P.maderaSombra, P.hojaSombra][Math.floor(azar(cx, cy, 77) * 6)]!;
    if ((dy === 0 && dx >= 0 && dx <= 2) || (dy === 1 && dx >= 1 && dx <= (azar(cx, cy, 78) < 0.5 ? 3 : 2))) q = hoja;
  }
  if (azar(x, y, 79) < 0.008) q = P.seco;
  return q;
}

// Matitas de 3 a 5 px: 'o' sombra, 'l' luz.
const MATITAS = [
  ['l...l', 'o.l.o', '.ooo.'],
  ['..l..', 'l.o.l', 'o.o.o'],
  ['l..', 'o.l', '.o.'],
  ['.l.l.', '.o.o.'],
];

export function dibujarSuelo(x0: number, y0: number, an: number, al: number): Lienzo {
  const l = new Lienzo(an, al);
  const w = an + M * 2;
  const agua = new Float32Array(w * (al + M * 2));
  for (let j = 0; j < al + M * 2; j++) for (let i = 0; i < w; i++) agua[j * w + i] = orillaAgua(x0 + i - M, y0 + j - M);
  /** Distancia a la orilla, en coordenadas del mundo (dentro del trozo y su margen). */
  const A = (x: number, y: number): number => agua[(y - y0 + M) * w + (x - x0 + M)]!;
  const pasto = new Uint8Array(an * al); // 1 = pasto verde, 2 = seco

  for (let y = y0; y < y0 + al; y++)
    for (let x = x0; x < x0 + an; x++) {
      const da = A(x, y);
      let q: number;
      if (da < 0) q = colorAgua(x, y, da, A);
      else {
        const dc = orillaCamino(x, y);
        if (dc < 0) {
          // Camino: borde oscuro, dos huellas de carreta y lomo al medio.
          const eje = dc + 11;
          q = P.tierra;
          if (ruido(x, y, 30, 21) > 0.66) q = P.tierraLuz;
          if (dc > -2) q = P.tierraSombra;
          else if (eje > 4 && eje < 6.6) q = ruido(x, y, 9, 22) > 0.25 ? P.tierraSombra : P.tierra;
          else if (eje >= 6.6 && eje < 7.8) q = P.tierraLuz;
          else if (eje < 1.8 && ruido(x, y, 17, 23) > 0.62) q = azar(x >> 1, y, 24) < 0.5 ? P.seco : q;
          const g = azar(x >> 1, y >> 1, 25);
          if (dc < -2 && g < 0.008) q = y & 1 ? P.tierraSombra : P.tierraLuz;
        } else {
          const seco = esSeco(x, y);
          if (seco) {
            q = P.seco;
            if (esClaro(x, y)) q = P.secoLuz;
          } else {
            q = P.pasto;
            if (esClaro(x, y)) q = P.pastoLuz;
            else if (esOscuro(x, y)) q = P.pastoSombra;
          }
          pasto[(y - y0) * an + (x - x0)] = seco ? 2 : 1;
          const monte = bajoMonte(x, y);
          const surco = labrado(x, y);
          if (surco || pisado(x, y) || monte > 0.1) {
            q = surco || (monte > 0.1 ? pisoDeMonte(x, y, monte) : azar(x >> 1, y, 80) < 0.03 ? P.tierraSombra : ruido(x, y, 14, 81) > 0.6 ? P.tierraLuz : P.tierra);
            pasto[(y - y0) * an + (x - x0)] = 0;
          }
          if (dc < 1.6) q = monte > 0.1 ? P.pastoHondo : seco ? P.secoSombra : P.pastoSombra;
          // Ribera: barro y pasto hondo junto al agua.
          if (da < 5) {
            q = da < 2.2 ? P.tierraSombra : P.pastoHondo;
            if (dc < 3 || enPaso(x, y)) q = da < 2.2 ? P.tierraSombra : P.tierra;
            pasto[(y - y0) * an + (x - x0)] = 0;
          }
        }
      }
      l.punto(x - x0, y - y0, q);
    }

  const sobre = (x: number, y: number): number => (x < x0 || y < y0 || x >= x0 + an || y >= y0 + al ? 0 : pasto[(y - y0) * an + (x - x0)]!);
  const libreDeBorde = (x: number, y: number): boolean => orillaAgua(x, y) > 8 && orillaCamino(x, y) > 5;

  // Matitas, una como mucho por celda: quedan con aire entre ellas.
  const C = 17;
  for (let cy = Math.floor((y0 - C) / C); cy * C < y0 + al; cy++)
    for (let cx = Math.floor((x0 - C) / C); cx * C < x0 + an; cx++) {
      const x = cx * C + Math.floor(azar(cx, cy, 31) * (C - 5));
      const y = cy * C + Math.floor(azar(cx, cy, 32) * (C - 3));
      const tupido = ruido(x, y, 90, 34);
      if (azar(cx, cy, 33) > 0.12 + tupido * 0.55 || !libreDeBorde(x + 2, y + 1)) continue;
      const forma = MATITAS[Math.floor(azar(cx, cy, 35) * MATITAS.length)]!;
      const seco = esSeco(x + 2, y + 1);
      const oscuro = !seco && esOscuro(x + 2, y + 1);
      const sombra = seco ? P.secoSombra : oscuro ? P.pastoHondo : P.pastoSombra;
      const luz = seco ? P.secoLuz : oscuro ? P.pasto : esClaro(x + 2, y + 1) ? P.pasto : P.pastoLuz;
      forma.forEach((f, j) => {
        for (let i = 0; i < f.length; i++) if (f[i] !== '.' && sobre(x + i, y + j)) l.punto(x + i - x0, y + j - y0, f[i] === 'l' ? luz : sombra);
      });
    }

  // Flores en grupitos, solo donde el ruido dice que hay manchón.
  const F = 11;
  for (let cy = Math.floor((y0 - F) / F); cy * F < y0 + al; cy++)
    for (let cx = Math.floor((x0 - F) / F); cx * F < x0 + an; cx++) {
      const x = cx * F + Math.floor(azar(cx, cy, 41) * (F - 3));
      const y = cy * F + Math.floor(azar(cx, cy, 42) * (F - 3));
      const manchon = ruido(x, y, 70, 43) > 0.7;
      if (azar(cx, cy, 44) > (manchon ? 0.4 : 0.008) || !libreDeBorde(x, y) || esSeco(x, y)) continue;
      const color = [P.flor, P.hueso, P.florVioleta][Math.floor(ruido(x, y, 160, 45) * 2.999)]!;
      const poner = (i: number, j: number, q: number) => { if (sobre(x + i, y + j)) l.punto(x + i - x0, y + j - y0, q); };
      poner(1, 0, color); poner(0, 1, color); poner(2, 1, color); poner(1, 2, color);
      poner(1, 1, color === P.flor ? P.fuego : P.flor);
      poner(1, 3, P.pastoHondo); poner(2, 3, P.pastoHondo);
    }

  piedrasDelPaso(l, x0, y0);
  return l;
}

function colorAgua(x: number, y: number, da: number, A: (x: number, y: number) => number): number {
  // Barranca: hay tierra a pocos píxeles hacia arriba.
  let k = 1;
  while (k <= M - 1 && A(x, y - k) < 0) k++;
  const vado = enPaso(x, y) || hondoEnPaso(x, y) < RADIO_PASO;
  if (vado) {
    const hondo = hondoEnPaso(x, y);
    if (k <= 1) return P.tierra;
    if (hondo > RADIO_PASO - 4) return P.aguaLuz;
    // Fondo de arena que se trasluce y ondas cortas: agua playa.
    const onda = Math.floor((y + Math.floor(ruido(x, y, 11, 62) * 3)) / 4);
    const trazo = (y + Math.floor(ruido(x, y, 11, 62) * 3)) % 4 === 0 && azar(Math.floor((x + onda * 5) / 7), onda, 63) < 0.45;
    if (trazo) return P.espuma;
    const arena = ruido(x, y, 8, 64);
    return arena > 0.74 ? P.tierraLuz : arena > 0.66 ? P.tierra : P.aguaLuz;
  }
  if (k <= 2) return P.tierra;
  if (k <= 4) return (x + Math.floor(azar(x >> 2, 0, 51) * 3)) % 5 === 0 ? P.maderaHonda : P.tierraHonda;
  if (k === 5) return P.maderaHonda;
  if (k <= 7) return P.aguaHonda;
  // Orillas de los costados y de abajo
  if (da > -1.3) return P.espuma;
  const izquierda = A(x - 4, y) >= 0;
  if (izquierda) return P.aguaHonda;
  if (da > -4) return P.aguaLuz;
  // Reflejos: rayas horizontales cortas
  const fila = Math.floor(y / 6);
  const celda = Math.floor((x + fila * 11) / 19);
  const largo = 4 + Math.floor(azar(celda, fila, 52) * 8);
  const desde = Math.floor(azar(celda, fila, 53) * (19 - largo));
  const dentro = (((x + fila * 11) % 19) + 19) % 19;
  if (y - fila * 6 === 2 && dentro >= desde && dentro < desde + largo && azar(celda, fila, 54) < 0.55) return azar(celda, fila, 55) < 0.25 ? P.espuma : P.aguaLuz;
  return da < -13 + (ruido(x, y, 16, 56) - 0.5) * 6 ? P.aguaHonda : P.agua;
}

/** Piedras de cruce, en dos hileras alternadas siguiendo el camino. */
function piedrasDelPaso(l: Lienzo, x0: number, y0: number): void {
  const piedras: [number, number, number, number][] = [
    [-27, 1, 9, 6], [-17, -5, 10, 7], [-9, 4, 11, 7], [2, -4, 11, 8], [11, 4, 10, 7], [20, -3, 9, 6], [-20, 11, 6, 4], [8, -14, 6, 4], [27, 5, 7, 5], [-4, 15, 5, 4],
  ];
  for (const [dx, dy, a, h] of piedras) {
    const x = PASO.x + dx - (a >> 1);
    const y = PASO.y + dy - (h >> 1);
    if (orillaAgua(PASO.x + dx, PASO.y + dy) >= -2) continue;
    const t = new Lienzo(a + 4, h + 6);
    t.elipse(2, 2, a, h, P.piedra);
    t.elipse(3, 2, a - 3, h - 3, P.piedraLuz);
    for (let i = 0; i < t.an; i++) for (let j = 2 + h - 2; j < 2 + h; j++) if (t.leer(i, j) === P.piedra) t.punto(i, j, P.piedraSombra);
    t.contorno(P.lineaSuave);
    // Estela: sombra en el agua debajo y espuma a los lados.
    for (let i = 3; i < a + 1; i++) t.punto(i, h + 3, P.aguaHonda);
    for (const [i, j] of [[0, h], [1, h + 2], [2, h + 3], [a + 2, h + 2], [a + 3, h], [a + 1, h + 3]] as [number, number][]) t.punto(i, j, P.espuma);
    l.pegar(t, x - 2 - x0, y - 2 - y0);
  }
}
