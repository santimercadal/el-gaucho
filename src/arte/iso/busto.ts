/**
 * El busto de quien habla: el mismo Aspecto que camina por el campo, modelado en grande y de frente, con la cara
 * según el ánimo. Las medidas van en píxeles del dibujo: no se agranda nada. Puro.
 */
import { Lienzo, azar } from '../lienzo.ts';
import { P, PELOS, PIELES, TELAS, type Tono } from '../paleta.ts';
import type { Aspecto } from '../personaje.ts';
import { Modelo, matriz, type Material, type V3 } from './solido.ts';
import { deTono, liso } from './telas.ts';

export const BUSTO = { an: 64, al: 72 };
export const GESTOS = ['tranquilo', 'contento', 'enojado', 'apenado'] as const;
export type Gesto = (typeof GESTOS)[number];
export type Edad = 'grande' | 'mozo' | 'guri';

const tono = (l: readonly Tono[], i: number): Tono => l[i] ?? l[0]!;
const tela = (i: number): Material => { const q = tono(TELAS, i); return deTono(q, i === 6 ? P.linea : q.sombra); };
/** Un píxel de pantalla en unidades del modelo, mirándolo de frente y cabeceado 30°. */
const S = Math.SQRT1_2;

/** La cara de cada uno: lo que la hace distinta de otra con la misma ropa. */
export type Rasgos = { mujer: boolean; edad: Edad; mejilla: number; menton: number; ojos: number; nariz: number; viejo: boolean };
export function rasgosDe(a: Aspecto, edad: Edad = 'grande'): Rasgos {
  const s = a.piel * 7 + a.peinado * 13 + a.pelo * 29 + a.tela * 31 + a.chiripa * 37 + a.panuelo * 41 + a.colorSombrero * 43;
  const al = (k: number, n: number): number => Math.floor(azar(s, k, 1813) * n);
  const mujer = a.prenda === 3;
  return {
    mujer, edad, viejo: a.pelo === 4 && edad === 'grande',
    mejilla: (edad === 'guri' ? 14 : mujer || edad === 'mozo' ? 14 : 15) + al(1, 2),
    menton: (edad === 'guri' ? 7 : mujer ? 8 : 10) + al(2, 2),
    ojos: 4 + al(3, 2), nariz: al(4, 3),
  };
}
/** Dónde caen las facciones, en filas del dibujo. Los chicos tienen los ojos más abajo y el mentón más corto. */
const filas = (r: Rasgos): { ceja: number; ojo: number; nariz: number; boca: number } =>
  r.edad === 'guri' ? { ceja: 30, ojo: 34, nariz: 39, boca: 44 } : { ceja: 28, ojo: 32, nariz: 39, boca: 45 };

function armar(m: Modelo, a: Aspecto, r: Rasgos): void {
  const piel = deTono(tono(PIELES, a.piel), tono(PIELES, a.piel).sombra), pelo = deTono(tono(PELOS, a.pelo), a.pelo === 0 ? P.linea : tono(PELOS, a.pelo).sombra);
  // x: a lo ancho, desde el medio hacia la derecha de la pantalla. y: alto desde abajo. z: hacia quien mira.
  const p = (x: number, y: number, z = 0): V3 => [z * S, -x * S, y * S];
  const E = (mat: Material, x: number, y: number, z: number, rx: number, ry: number, rz: number): void => { m.elipsoide(mat, p(x, y, z), [rz * S, rx * S, ry * S], false); };
  const H = (mat: Material, de: V3, hasta: V3, ra: number, rb = ra): void => { m.hueso(mat, de, hasta, ra * S, rb * S); };
  const T = (mat: Material, y: number, z: number, r0: number, r1: number, alto: number, chato = 1): void => { m.tronco(mat, p(0, y, z), r0 * S, r1 * S, alto * S, 20, chato); };
  const guri = r.edad === 'guri';
  const cy = guri ? 35 : 37, rx = r.mejilla;

  // ---- Lo que cae por detrás de los hombros ----
  const largo = a.peinado === 1;
  if (largo) m.juntas(() => { E(pelo, 0, 38, -7, rx + 4, 17, 8); for (const s of [-1, 1]) H(pelo, p(s * (rx - 2), 40, -6), p(s * (rx + 2), 17, -5), 6, 4); });
  if (a.peinado === 3) E(pelo, 0, cy + 22, -9, 9, 8, 7);

  // ---- El pecho ----
  const ancho = r.mujer ? 24 : guri ? 20 : r.edad === 'mozo' ? 25 : 28;
  const pecho = a.prenda === 0 ? null : tela(a.tela);
  if (pecho) {
    m.juntas(() => { E(pecho, 0, -4, -2, ancho - 2, 22, 11); for (const s of [-1, 1]) E(pecho, s * (ancho - 8), 8, -3, 9, 9, 9); });
    if (a.prenda === 2) {
      // El chaleco va del color de la guarda, sobre la camisa: como en el cuerpo que camina.
      const chaleco = tela(a.guarda);
      for (const s of [-1, 1]) m.juntas(() => { E(chaleco, s * (ancho - 11), -2, 1, 10, 19, 10); H(chaleco, p(s * 11, 15, 6), p(s * 5, -2, 10), 3.5, 2.5); });
    }
    // El cuello de la camisa, o el escote.
    for (const s of [-1, 1]) H(pecho, p(s * 8, 20, 4), p(s * 2, 12, 10), 2.6, 1.4);
    if (r.mujer) H(liso(P.calHonda, P.calSombra, P.hueso, P.hueso), p(-7, 15, 8), p(7, 15, 8), 1.4);
  } else {
    // El poncho: una sola caída con la boca en el cuello y la guarda pareja.
    const guarda = tono(TELAS, a.guarda), q = tela(a.tela);
    const poncho: Material = { rampa: q.rampa, textura: ({ p: t }) => {
      const x = Math.floor(Math.abs(t[1]) / S), baja = Math.floor((16 - t[2] / S) + x * 0.42);
      const hay = a.diseno === 1 ? baja >= 7 && baja <= 10 : a.diseno === 2 ? (baja >= 5 && baja <= 6) || (baja >= 10 && baja <= 11)
        : a.diseno === 3 ? baja >= 6 && baja <= 12 && (baja === 6 || baja === 12 || (Math.floor((x + Math.abs(baja - 9)) / 3) & 1) === 0)
        : a.diseno === 4 ? (Math.floor(x / 3) & 1) === 1 : a.diseno === 5 ? baja >= 17 && baja <= 20 : false;
      return hay ? (t[1] > 6 * S ? guarda.luz : guarda.base) : 0;
    } };
    m.juntas(() => { m.tronco(poncho, p(0, -6, -3), 13 * S, 7 * S, 25 * S, 24, (ancho + 4) / 13); E(q, 0, 16, -2, 13, 6, 9); });
  }

  // ---- Cuello y pañuelo ----
  H(piel, p(0, 14, -1), p(0, 27, -1), r.mujer || guri ? 5.5 : 7.5);
  if (!r.mujer) m.juntas(() => {
    const q = tela(a.panuelo);
    E(q, 0, 18, 4, 11, 4, 7);
    E(q, 0, 15, 11, 3.5, 3, 3);
    for (const s of [-1, 1]) H(q, p(s * 1.5, 14, 11), p(s * 5, 6, 11), 2.4, 1);
  });
  else { const q = tela(a.panuelo); if (a.prenda === 3 && a.panuelo > 0) { for (const s of [-1, 1]) H(q, p(s * 11, 18, 2), p(s * 1.5, 8, 10), 3.4, 1.8); E(q, 0, 8, 10, 2.6, 2.6, 2.6); } }

  // ---- La cabeza ----
  m.juntas(() => {
    E(piel, 0, cy + 2, 0, rx, 17, 14);
    E(piel, 0, cy - 8, 2, r.menton + 2, 8, 11);
  });
  for (const s of [-1, 1]) E(piel, s * (rx + 0.5), cy, -2, 3, 4.5, 3);
  // La nariz: el caballete y la punta.
  m.juntas(() => {
    H(piel, p(0, cy + 2, 13), p(0, cy - 3, 14.5), 1.1, 1.8);
    E(piel, 0, cy - 3.5, 14.5, 2 + r.nariz * 0.5, 2, 2.4);
  });

  // ---- El pelo ----
  // El gorro de manga se calza hasta las cejas: arriba no asoma pelo.
  const gorro = a.sombrero === 3;
  m.juntas(() => {
    E(pelo, 0, gorro ? cy + 2 : cy + 9, -4, rx + (gorro ? 0.5 : 2), gorro ? 11 : 13, gorro ? 12 : 14);
    for (const s of [-1, 1]) E(pelo, s * (rx - 1.5), cy + 6, -2, 3.5, r.mujer || largo ? 10 : 6, 8);
    // El jopo o la raya: cada peinado se corta distinto sobre la frente.
    if (gorro) return;
    if (r.mujer) for (const s of [-1, 1]) H(pelo, p(s * 1.5, cy + 17, 10), p(s * (rx - 1), cy + 8, 8), 3.4, 2.6);
    else H(pelo, p(-rx + 5, cy + 15, 7), p(rx - 6, cy + 16, 8), 3.6, 2.6);
  });
  if (a.peinado === 2) {
    // La trenza cae por delante del hombro derecho de la pantalla.
    m.juntas(() => { for (let i = 0; i < 6; i++) E(pelo, rx - 1 + Math.min(i, 3) * 0.8 + (i % 2 ? 1 : -0.6), cy - 6 - i * 5.4, 7 + Math.min(i, 2), 4 - i * 0.28, 3.8, 3.6); });
    E(tela(a.panuelo === 0 ? 1 : a.panuelo), rx + 1.6, cy - 38, 10, 2.6, 2, 2.6);
  }

  // ---- La barba ----
  if (a.barba === 2 && !r.mujer && !guri) m.juntas(() => {
    E(pelo, 0, cy - 10, 5, r.menton + 3, 8, 11);
    for (const s of [-1, 1]) H(pelo, p(s * (rx - 1.5), cy + 1, 3), p(s * (r.menton - 1), cy - 8, 9), 2.4, 3.6);
  });

  sombrero(m, a, r, cy, rx, { p, E, H, T, pelo });
}

type Util = {
  p: (x: number, y: number, z?: number) => V3; pelo: Material;
  E: (mat: Material, x: number, y: number, z: number, rx: number, ry: number, rz: number) => void;
  H: (mat: Material, de: V3, hasta: V3, ra: number, rb?: number) => void;
  T: (mat: Material, y: number, z: number, r0: number, r1: number, alto: number, chato?: number) => void;
};
function sombrero(m: Modelo, a: Aspecto, r: Rasgos, cy: number, rx: number, { p, E, H, T }: Util): void {
  if (!a.sombrero) return;
  const som = tela(a.colorSombrero), pan = tela(a.panuelo), cinta = a.panuelo === a.colorSombrero ? liso(P.linea, P.linea, P.lineaSuave, P.lineaSuave) : pan;
  if (a.sombrero === 1) {
    // De ala ancha y copa baja, echado para atrás.
    E(som, 0, cy + 16, -1, rx + 11, 3, 17);
    m.juntas(() => { T(som, cy + 16, -3, rx - 1, rx - 4, 9); E(som, 0, cy + 25, -3, rx - 4, 4, rx - 4); });
    T(cinta, cy + 17, -3, rx - 0.4, rx - 1.6, 3.4);
  } else if (a.sombrero === 2) {
    T(pan, cy + 8.5, -2, rx + 1.4, rx + 0.6, 4.5);
    H(pan, p(rx, cy + 11, -3), p(rx + 7, cy - 1, -5), 1.8, 1.2);
  } else if (a.sombrero === 3) {
    m.juntas(() => {
      E(som, 0, cy + 17, -2, rx + 1, 10, 13);
      H(som, p(6, cy + 22, -3), p(rx + 7, cy + 14, -2), 7, 5);
      H(som, p(rx + 7, cy + 14, -2), p(rx + 7, cy, -1), 4.5, 2.4);
    });
    T(som, cy + 10, -1, rx + 1.2, rx + 0.6, 3.4);
  } else {
    m.juntas(() => {
      E(som, 0, cy + 13, -3, rx + 2.4, r.mujer ? 12 : 11, 15);
      if (r.mujer) for (const s of [-1, 1]) H(som, p(s * (rx + 1), cy + 11, -3), p(s * (rx + 2), cy - 2, -4), 4, 3);
    });
    E(som, rx + 2, cy + 7, 0, 3, 3, 3);
    H(som, p(rx + 3, cy + 5, 0), p(rx + 7, cy - 5, -1), 2.4, 0.9);
  }
}

/** Un punto espejado: dx cuenta desde el medio hacia afuera, s de qué lado. */
const par = (l: Lienzo, dx: number, y: number, color: number): void => { l.punto(l.an / 2 + dx, y, color); l.punto(l.an / 2 - 1 - dx, y, color); };

/** Ojos, cejas, boca: se pintan a mano, que a este tamaño un volumen no alcanza. Se escriben por la mitad y se espejan. */
function facciones(l: Lienzo, a: Aspecto, r: Rasgos, g: Gesto): void {
  const piel = tono(PIELES, a.piel), pelo = tono(PELOS, a.pelo), f = filas(r);
  const oscura = a.piel >= 3;
  const raya = P.linea, sombra = oscura ? P.linea : piel.sombra;
  const ceja = a.pelo === 4 ? pelo.sombra : a.pelo === 2 ? pelo.sombra : oscura ? P.linea : pelo.sombra;
  const x0 = r.ojos - 1, y = f.ojo;
  // ---- Ojos ----
  const blanco = P.hueso;
  const ojo = (filasOjo: readonly string[], dy: number): void => filasOjo.forEach((fila, j) => {
    [...fila].forEach((q, i) => { if (q !== '.') par(l, x0 + i, y + dy + j, q === 'o' ? raya : q === 'w' ? blanco : q === 'p' ? piel.sombra : q === 'l' ? piel.luz : sombra); });
  });
  if (g === 'contento') ojo(['.oooo.', 'o....o', '.ssss.'], 0);
  else if (g === 'enojado') ojo(['oooooo', 'wwooww', '.pppp.'], 0);
  else if (g === 'apenado') ojo(['..ooo.', '.owoo.', 'owooww', '.pppp.'], -1);
  else ojo(['.oooo.', 'wwoolw'.replace('l', 'w'), '.wooo.'.replace('ooo.', 'oow.'), '..pp..'], -1);
  // Las pestañas, en la esquina de afuera.
  if (r.mujer && g !== 'contento') { par(l, x0 + 6, y - (g === 'enojado' ? 1 : 2), raya); par(l, x0 + 5, y - (g === 'enojado' ? 0 : 1), raya); }
  // ---- Cejas: de adentro hacia afuera, cuánto sube o baja cada columna ----
  const forma: Record<Gesto, readonly number[]> = {
    tranquilo: [0, -1, -1, -1, -1, -1, 0],
    contento: [-1, -2, -3, -3, -3, -2, -1],
    enojado: [3, 2, 1, 0, -1, -1, -1],
    apenado: [-3, -3, -2, -1, 0, 1, 1],
  };
  forma[g].forEach((dy, i) => {
    const grueso = r.mujer || r.edad === 'guri' ? 1 : i === 6 ? 1 : 2;
    for (let j = 0; j < grueso; j++) par(l, x0 - 1 + i, f.ceja + dy + j, ceja);
  });
  // El ceño: una arruga a cada lado del medio.
  if (g === 'enojado') for (let i = -1; i < 2; i++) par(l, 1, f.ceja + i, sombra);
  // ---- Los años ----
  if (r.viejo) {
    for (let i = 0; i < 5; i++) par(l, x0 + i, y + 4, piel.sombra);
    par(l, x0 + 6, y + 1, piel.sombra); par(l, x0 + 7, y + 2, piel.sombra);
    for (let i = 3; i < 6; i++) par(l, i, f.boca - 6 + i, piel.sombra);
  }
  // Debajo de la nariz.
  par(l, 0, f.nariz + 2, sombra); par(l, 1, f.nariz + 2, sombra); par(l, 2, f.nariz + 1, sombra);
  // ---- Boca ----
  const labio = r.mujer ? (oscura ? P.rojoSombra : P.rojo) : raya;
  const bajo = r.mujer ? (oscura ? P.brasa : P.rosado) : oscura ? piel.luz : piel.sombra;
  const b = f.boca + (a.barba >= 1 && !r.mujer && r.edad !== 'guri' ? 1 : 0);
  const fila = (dy: number, de: number, hasta: number, color: number): void => { for (let i = de; i <= hasta; i++) par(l, i, b + dy, color); };
  if (a.barba === 2 && !r.mujer && r.edad !== 'guri') for (let dy = -1; dy <= 2; dy++) fila(dy, 0, dy === -1 || dy === 2 ? 3 : 5, piel.sombra);
  if (g === 'contento') {
    par(l, 6, b - 2, raya); fila(-1, 5, 5, raya); fila(-1, 0, 4, raya);
    fila(0, 0, 3, blanco); fila(0, 4, 4, raya);
    fila(1, 2, 3, raya); fila(1, 0, 1, P.rosado);
    fila(2, 0, 2, raya);
    // Los cachetes levantados.
    const cachete = oscura ? P.rojoSombra : P.rosado;
    for (let i = 0; i < 3; i++) par(l, x0 + 3 + i, y + 5, cachete);
  } else if (g === 'enojado') {
    fila(-1, 0, 4, raya); fila(0, 0, 3, blanco); fila(0, 4, 5, raya); fila(1, 0, 4, raya); par(l, 6, b + 1, raya); par(l, 6, b + 2, raya);
  } else if (g === 'apenado') {
    fila(0, 0, 2, labio); fila(1, 3, 3, labio); fila(2, 4, 4, labio); fila(2, 0, 2, bajo);
  } else {
    fila(0, 0, 3, labio); par(l, 4, b - 1, sombra); fila(1, 0, 2, bajo);
  }
  // ---- El bigote va arriba de la boca ----
  if (a.barba >= 1 && !r.mujer && r.edad !== 'guri') {
    const caida = g === 'contento' ? [0, 0, 0, 0, -1, -1, -2, -3] : g === 'apenado' || g === 'enojado' ? [0, 0, 0, 1, 2, 2, 3, 4] : [0, 0, 0, 0, 1, 1, 1, 2];
    const claro = a.pelo === 0 ? pelo.luz : pelo.base;
    caida.forEach((dy, i) => {
      par(l, i, b - 4 + dy, i > 5 ? pelo.sombra : claro);
      if (i < 6) par(l, i, b - 3 + dy, i === 0 ? raya : pelo.sombra);
      if (i > 0 && i < 4) par(l, i, b - 5 + dy, claro);
    });
  }
}

export function dibujarBusto(a: Aspecto, gesto: Gesto, edad: Edad = 'grande'): Lienzo {
  const m = new Modelo(), r = rasgosDe(a, edad);
  m.en([0, 0, 0], matriz(Math.PI / 4, Math.PI / 6), () => armar(m, a, r));
  const l = m.dibujar(BUSTO.an, BUSTO.al, BUSTO.an / 2, BUSTO.al, { sombra: false });
  facciones(l, a, r, gesto);
  return l;
}
