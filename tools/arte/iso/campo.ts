/**
 * El campo en isométrico: ranchos, árboles, corrales, carretas y todo lo que se apoya en el pasto. El origen de cada
 * modelo es donde la cosa toca el suelo en el juego: el medio del borde sur de su base (sim/cosas.ts).
 */
import { azar, Lienzo, SOMBRA } from '../../../src/arte/lienzo.ts';
import { P, TELAS } from '../../../src/arte/paleta.ts';
import { Modelo, matriz, type Material, type V3 } from '../../../src/arte/iso/solido.ts';
import { armarAnimal } from '../../../src/arte/iso/animales.ts';
import { PIEDRA, adobe, deTono, follaje, liso, madera, pirca, quincha, terron } from '../../../src/arte/iso/telas.ts';
import { dibujarObjeto } from '../objetos.ts';
import { CAL, bloque, bolaDe, entre, muro, type Cuadro, type Frente } from './fachada.ts';

const sacar = (hacer: (m: Modelo) => void, o: Parameters<Modelo['retrato']>[0] = {}): Cuadro => { const m = new Modelo(); hacer(m); return m.retrato({ corte: 0, ...o }); };
const PALO = (s = 2): Material => madera(2, s), TABLA = (s = 3): Material => madera(0, s);
const NEGRO = liso(P.linea, P.linea), FIERRO = liso(P.linea, P.linea, P.lineaSuave, P.piedraSombra), SOGA = liso(P.pajaHonda, P.pajaSombra, P.paja, P.paja);
const CUERO: Material = { rampa: [P.maderaHonda, P.maderaSombra, P.madera, P.maderaLuz], textura: ({ p }) => (azar(Math.floor(p[0] / 9), Math.floor(p[1] / 9), 3) < 0.3 ? P.calSombra : azar(Math.floor(p[0] / 7), Math.floor((p[1] + p[2]) / 6), 5) < 0.25 ? -1 : 0) };
const BARRO: Material = { rampa: [P.tierraHonda, P.tierraSombra, P.tierra, P.tierraLuz], textura: ({ p }) => (azar(Math.floor(p[0]), Math.floor(p[1]), 9) < 0.08 ? -1 : 0) };

/** Un techo de paja a cuatro aguas, con su cumbrera atada. */
function pajizo(m: Modelo, x0: number, x1: number, y0: number, y1: number, z0: number, zc: number, cum: number, s: number, mat: Material = quincha(zc, s)): void {
  const z1 = z0 + 3.4, my = (y0 + y1) / 2, fy = (y1 - y0) / 2, h = zc - z1;
  m.convexo(mat, [
    { n: [0, 0, -1], p: [0, 0, z0] }, { n: [1, 0, 0], p: [x1, 0, z1] }, { n: [-1, 0, 0], p: [x0, 0, z1] }, { n: [0, 1, 0], p: [0, y1, z1] }, { n: [0, -1, 0], p: [0, y0, z1] },
    { n: [0, h, fy], p: [0, y1, z1] }, { n: [0, -h, fy], p: [0, y0, z1] }, { n: [h, 0, cum], p: [x1, 0, z1] }, { n: [-h, 0, cum], p: [x0, 0, z1] },
  ], [0, 0, 0], bolaDe([x0, y0, z0], [x1, y1, zc]));
  m.juntas(() => m.hueso({ rampa: [P.pajaHonda, P.pajaSombra, P.pajaLuz, P.pajaLuz], textura: ({ p }) => (Math.floor(p[0] + 60) % 6 === 0 ? -1 : 0) }, [x0 + cum - 1, my, zc - 0.6], [x1 - cum + 1, my, zc - 0.6], 2));
}
/** Un túnel a lo largo de x: toldos y toldas de carreta. */
function tunel(m: Modelo, mat: Material, x0: number, x1: number, cy: number, w: number, z0: number, h: number, vuelca = 0): void {
  const caras: { n: V3; p: V3 }[] = [{ n: [0, 0, -1], p: [0, cy, z0] }, { n: [1, 0, vuelca], p: [x1, cy, z0] }, { n: [-1, 0, vuelca], p: [x0, cy, z0] }];
  for (let i = 0; i <= 10; i++) { const a = (i * Math.PI) / 10; caras.push({ n: [0, Math.cos(a) / w, Math.sin(a) / h], p: [0, cy + Math.cos(a) * w, z0 + Math.sin(a) * h] }); }
  m.convexo(mat, caras, [0, 0, 0], bolaDe([x0, cy - w, z0], [x1, cy + w, z0 + h]));
}

// ───────── Casas del campo ─────────

/** La humedad que sube del suelo: manchones más oscuros al pie de la pared. */
const humedo = (base: Material, semilla: number): Material => ({ ...base, textura: (t) => {
  const a = Math.abs(t.n[1]) > Math.abs(t.n[0]) ? t.p[0] : t.p[1], q = azar(Math.floor((a + 90) / 9), 1, semilla), sube = q < 0.5 ? 2 + q * 14 + azar(Math.floor(a + 90), 2, semilla) * 2 : 0;
  return t.p[2] < sube ? -1 : base.textura!(t);
} });
/** Paja vieja en un faldón (o remiendo nuevo): un manchón de bordes deshilachados. */
const gastada = (base: Material, x: number, z: number, paso: number): Material => ({ ...base, textura: (t) => {
  const d = Math.hypot((t.p[0] - x) / 13, (t.p[2] - z) / 7) + (azar(Math.floor(t.p[0]), 5, 77) - 0.5) * 0.55;
  return base.textura!(t) + (d < 1 ? paso : 0);
} });
const TINAJA: Material = { rampa: [P.tierraHonda, P.tejaSombra, P.teja, P.tejaLuz], textura: ({ p }) => (Math.abs(p[2] - 8) < 0.6 ? -1 : 0) };
/** Una tinaja de barro con su tapa de tabla. */
export function tinaja(m: Modelo, x: number, y: number): void {
  m.juntas(() => { m.elipsoide(TINAJA, [x, y, 5.4], [4.6, 4.6, 5.6]); m.tronco(TINAJA, [x, y, 9.6], 2.6, 3, 2.4, 10); });
  m.tronco(TABLA(3), [x, y, 12], 3.4, 3.4, 1, 10);
}
/** Leña cortada, apilada con las puntas para el que mira. */
export function lenera(m: Modelo, x: number, y: number): void {
  const punta: Material = { rampa: [P.maderaSombra, P.madera, P.maderaLuz, P.tierraLuz] };
  for (const [i, j] of [[0, 0], [1, 0], [2, 0], [3, 0], [0.5, 1], [1.5, 1], [2.5, 1], [1.5, 2]] as const) {
    const cx = x + i * 4, z = 1.9 + j * 3.1;
    m.hueso(PALO(i * 3 + j), [cx, y - 5, z], [cx, y + 3, z], 1.9);
    m.elipsoide(punta, [cx, y + 3.6, z], [1.5, 1.2, 1.5]);
  }
}
/** Ropa tendida entre dos horcones, a lo largo de y. */
export function ropa(m: Modelo, x: number, y0: number, y1: number, semilla: number): void {
  for (const y of [y0, y1]) m.hueso(PALO(3), [x, y, 0], [x, y, 19], 1.1);
  m.hueso(SOGA, [x, y0, 18], [x, y1, 17], 0.45);
  const telas = [TELAS[0]!, TELAS[1]!, TELAS[3]!, TELAS[5]!, TELAS[2]!];
  let y = y0 + 2;
  for (let i = 0; y < y1 - 5; i++) {
    const an = 5 + Math.floor(azar(i, semilla, 3) * 4), q = telas[Math.floor(azar(i, semilla, 4) * telas.length)]!, largo = 7 + Math.floor(azar(i, semilla, 5) * 6);
    m.caja(deTono(q), [x - 0.5, y, 17.4 - largo], [x + 0.9, Math.min(y1 - 2, y + an), 17.4]);
    y += an + 2;
  }
}
/** v: par la puerta a un lado, impar al otro; cada dos, otro desgaste y otras cosas a la vista. */
export function rancho(v: number): Cuadro {
  const lado = v % 2, uso = Math.floor(v / 2);
  return sacar((m) => {
    const W = 39, D = 50, H = 23, viga = PALO(7), pared = humedo(adobe(4 + v), 20 + v);
    m.juntas(() => m.caja(pared, [-W, -D, 0], [W, 0, H]));
    for (const [x, y] of [[-W, 0], [W, 0], [W, -D]] as const) m.tronco(viga, [x, y, 0], 1.8, 1.6, H, 8);
    const px = lado ? 14 : -16;
    m.caja(PALO(3), [px - 8, -1, 0], [px + 8, 1.1, 20]);
    if (lado) { m.caja(NEGRO, [px - 6, 0, 0], [px + 6, 1.6, 18.4]); m.caja(CUERO, [px - 6, 1, 3], [px + 1, 2.3, 18.4]); }
    else m.caja({ rampa: [P.maderaHonda, P.maderaHonda, P.maderaSombra, P.madera], textura: ({ p }) => (Math.floor(p[0]) % 3 === 0 ? -1 : p[2] > 13 && p[2] < 14.4 ? 1 : 0) }, [px - 6, 0, 0], [px + 6, 1.7, 18.4]);
    m.caja(PIEDRA, [px - 8, 0, 0], [px + 8, 4.5, 1.2]);
    const ventana = (sur: boolean, a: number): void => {
      const c = (mat: Material, d: number, f: number, z0: number, z1: number, s = 0): void => { m.caja(mat, sur ? [a - f + s, -1, z0] : [W - 1, a - f + s, z0], sur ? [a + f + s, d, z1] : [W + d, a + f + s, z1]); };
      c(TABLA(5), 1.1, 6, 9, 18.5); c(NEGRO, 1.5, 4.6, 10.4, 17); for (const s of [-2.6, 0, 2.6]) c(PALO(6), 2, 0.55, 10.2, 17.2, s);
    };
    ventana(true, lado ? -18 : 18); ventana(false, uso === 2 ? -14 : -27);
    // El techo, con la paja vieja o remendada donde le tocó.
    const z1 = H + 25, mat = uso === 0 ? quincha(z1, 11 + v) : gastada(quincha(z1, 11 + v), uso === 1 ? 16 : -20, uso === 1 ? 33 : 28, uso === 1 ? -1 : 1);
    pajizo(m, -W - 6, W + 6, -D - 6, 6, H - 2, z1, 26, 11 + v, mat);
    if (uso === 0) {
      // Un banco contra la pared, o la leña arrimada.
      if (lado) { lenera(m, -34, 7); } else { m.caja(TABLA(8), [6, 7, 5], [28, 11, 6.6]); for (const x of [8, 26]) for (const y of [8, 10]) m.hueso(PALO(8), [x, y, 0.5], [x, y, 5], 0.8); }
    } else if (uso === 1) {
      tinaja(m, lado ? -2 : 4, 7); tinaja(m, lado ? 31 : -34, 6);
      if (lado) lenera(m, -34, 8); else lenera(m, 20, 8);
    } else {
      ropa(m, W + 9, -48, -22, v);
      // Ajos colgados bajo el alero y un balde olvidado.
      for (let i = 0; i < 5; i++) m.elipsoide(CAL, [(lado ? -34 : 32) + (i % 2) * 1.6, 1.6, 19 - i * 2.4], [1.7, 1.5, 1.6]);
      m.tronco(DUELA, [lado ? -6 : 6, 8, 0], 3.2, 4, 6, 10);
    }
  });
}
export function pulperia(v: number): Cuadro {
  const f: Frente = { l: dibujarObjeto('pulperia', v), x: 62, y: 94 };
  return sacar((m) => {
    m.juntas(() => bloque(m, muro(f, { limpia: 26, copias: [{ de: [11, 63, 24, 80], a: 14 }, { de: [11, 63, 24, 80], a: 36 }] }), [-53, -56, 0], [53, 0, 29]));
    for (const x of [-53, 53]) m.tronco(PALO(4), [x, 0, 0], 1.8, 1.6, 28, 8);
    pajizo(m, -60, 60, -63, 7, 26, 56, 33, 5 + v);
    // La ramada sobre la reja, con sus horcones.
    for (const x of [0, 50]) m.hueso(PALO(3), [x, 14, 0], [x, 14, 24], 1.5);
    m.hueso(TABLA(2), [-3, 14, 24.4], [54, 14, 24.4], 1.3);
    m.convexo(quincha(28, 21), [{ n: [0, 3, 14], p: [0, 3, 28.6] }, { n: [0, -3, -14], p: [0, 3, 26.6] }, { n: [1, 0, 0], p: [56, 0, 0] }, { n: [-1, 0, 0], p: [-5, 0, 0] }, { n: [0, 1, 0], p: [0, 16, 0] }, { n: [0, -1, 0], p: [0, 2, 0] }], [0, 0, 0], bolaDe([-5, 2, 17], [56, 22, 28]));
    // La bandera que avisa que hay despacho: colorada si hay caña, blanca si no.
    m.hueso(PALO(5), [-58, 4, 0], [-58, 4, 66], 1.3, 0.9);
    bloque(m, { rampa: v ? [P.calSombra, P.cal, P.hueso] : [P.rojoSombra, P.rojo, P.rojoLuz], textura: ({ p }) => (Math.floor(p[0] + 60) % 7 < 2 ? -1 : 0) }, [-57, 3.4, 54], [-40, 4.6, 65]);
    m.tronco(PALO(6), [47, 22, 0], 4.4, 4, 8.6, 10);
  });
}
/** El rancho de los sueltos, de lata y de lo que haya. */
export const ranchoLata = (v: number): Cuadro => sacar((m) => {
  const W = 23, D = 32, H = 17, chapa: Material = { rampa: [P.lineaSuave, P.piedraSombra, P.piedra, P.piedraLuz], textura: ({ p, n }) => { const a = Math.abs(n[1]) > 0.7 || n[2] > 0.7 ? p[0] : p[1]; const o = azar(Math.floor(p[0] / 9), Math.floor(p[1] / 9 + p[2] / 9), 6); return o < 0.35 ? (Math.floor(a) % 2 ? P.teja : P.tejaSombra) : Math.floor(a) % 3 === 0 ? -1 : 0; } };
  m.caja(v ? CUERO : adobe(9), [-W, -D, 0], [W, 0, H]);
  m.caja(chapa, [W - 0.5, -D, 0], [W + 1, -14, H]); m.caja(chapa, [8, -0.5, 0], [W, 1, H - 3]);
  for (const [x, y] of [[-W, 0], [W, 0], [W, -D]] as const) m.hueso(PALO(2), [x, y, 0], [x, y, H + 1], 1.5);
  m.caja(NEGRO, [-12, -1, 0], [1, 0.8, 15]); m.caja(CUERO, [-12, 0.4, 2], [-5, 1.7, 15]);
  if (v) { pajizo(m, -W - 5, W + 5, -D - 5, 5, H - 1, H + 16, 17, 4); m.caja(CUERO, [4, -3, H + 3], [16, 3.6, H + 6]); }
  else {
    m.convexo(chapa, [{ n: [0, 5, 40], p: [0, 4, H] }, { n: [0, -5, -40], p: [0, 4, H - 1.6] }, { n: [1, 0, 0], p: [W + 4, 0, 0] }, { n: [-1, 0, 0], p: [-W - 4, 0, 0] }, { n: [0, 1, 0], p: [0, 4, 0] }, { n: [0, -1, 0], p: [0, -D - 3, 0] }], [0, 0, 0], bolaDe([-W - 4, -D - 3, H - 2], [W + 4, 4, H + 5]));
    for (const [x, y] of [[-14, -8], [12, -20], [6, -5]] as const) m.elipsoide(PIEDRA, [x, y, H + 3.4 - y * 0.125], [2.8, 2.6, 2]);
  }
  m.tronco(liso(P.aguaHonda, P.agua, P.aguaLuz), [18, 7, 0], 3.6, 3.6, 8, 10);
});

/** La casa que se levanta: paredes −56..56 × −62..0 y piso libre adentro. */
const CASA = { W: 56, D: 62, G: 6, H: 26 };
/** De qué son las paredes: barro sobre palos, panes de tierra o piedra encimada. */
export type Pared = 'quincha' | 'terron' | 'piedra';
const TELA: Record<Pared, Material> = { quincha: adobe(12), terron: terron(12), piedra: pirca(12) };
function paredes(m: Modelo, cuales: 'fondo' | 'frente', q: number, de: Pared): void {
  const { W, D, G } = CASA, tela = TELA[de], pared: Material = { ...tela, textura: (t) => (t.n[2] > 0.8 ? 1 : tela.textura!(t)) }, alto = q;
  m.juntas(() => {
    if (cuales === 'fondo') { m.caja(pared, [-W, -D, 0], [W, -D + G, q]); m.caja(pared, [-W, -D, 0], [-W + G, 0, q]); }
    else { m.caja(pared, [-W, -G, 0], [-10, 0, q]); m.caja(pared, [10, -G, 0], [W, 0, q]); m.caja(pared, [W - G, -D, 0], [W, 0, q]); if (alto > 20) m.caja(pared, [-10, -G, 21], [10, 0, q]); }
  });
}
const horcon = (m: Modelo, x: number, y: number, alto: number): void => { m.tronco(PALO(5), [x, y, 0], 2.2, 2, alto, 8); };
export const casaFondo = (de: Pared = 'quincha'): Cuadro => sacar((m) => {
  const { W, D, G, H } = CASA;
  bloque(m, BARRO, [-W, -D, -1], [W, 0, 0.3]);
  paredes(m, 'fondo', H, de);
  // La de piedra se tiene sola: sin horcones en las esquinas.
  if (de !== 'piedra') for (const [x, y] of [[-W, -D], [W, -D], [-W, 0]] as const) horcon(m, x, y, H + 1);
  // Lo que cuelga de la pared: ventanita, ajos y un manojo de yuyos.
  m.caja(TABLA(4), [-8, -D + G - 1, 10], [8, -D + G + 1, 21]); m.caja(liso(P.aguaLuz, P.espuma), [-6, -D + G, 11.6], [6, -D + G + 1.4, 19.4]); m.caja(PALO(4), [-0.7, -D + G, 11], [0.7, -D + G + 1.9, 20]);
  for (let i = 0; i < 4; i++) m.elipsoide(CAL, [28 + (i % 2) * 2, -D + G + 1.4, 20 - i * 2.4], [1.6, 1.4, 1.5]);
  m.tronco(liso(P.hojaHonda, P.hojaSombra, P.hoja), [38, -D + G + 1.6, 11], 3, 0.8, 9, 7);
  m.caja(TABLA(2), [-W + G - 1, -44, 15], [-W + G + 4, -24, 16.4]); for (const y of [-40, -34, -28]) m.tronco(liso(P.tierraHonda, P.teja, P.tejaLuz), [-W + G + 1.6, y, 16.4], 1.7, 1.4, 3.6, 8);
});
export const casaFrente = (de: Pared = 'quincha'): Cuadro => sacar((m) => {
  const { W, D, H } = CASA;
  paredes(m, 'frente', H, de); if (de !== 'piedra') horcon(m, W, 0, H + 1);
  m.caja(PALO(3), [-12, -7, 0], [-9.6, 1.2, 22]); m.caja(PALO(4), [9.6, -7, 0], [12, 1.2, 22]); m.caja(TABLA(5), [-12, -7, 21], [12, 1.2, 23]);
  m.caja(CUERO, [-9.6, -1, 3], [-2, 0.4, 21]);
  for (const x of [-34, 33]) { m.caja(TABLA(6), [x - 7, -1, 9], [x + 7, 1.2, 19]); m.caja(NEGRO, [x - 5.4, 0, 10.6], [x + 5.4, 1.6, 17.4]); for (const s of [-3, 0, 3]) m.caja(PALO(2), [x + s - 0.6, 0, 10.4], [x + s + 0.6, 2.1, 17.6]); }
  m.caja(TABLA(7), [W - 1, -38, 9], [W + 1.2, -24, 19]); m.caja(NEGRO, [W, -36.4, 10.6], [W + 1.6, -25.6, 17.4]); for (const s of [-34, -31, -28]) m.caja(PALO(2), [W, s - 0.6, 10.4], [W + 2.1, s + 0.6, 17.6]);
  void D;
});
export const casaBaja = (de: Pared = 'quincha'): Cuadro => sacar((m) => { paredes(m, 'frente', 6, de); m.caja(PALO(3), [-12, -7, 0], [-9.6, 1.2, 8]); m.caja(PALO(4), [9.6, -7, 0], [12, 1.2, 8]); if (de !== 'piedra') horcon(m, CASA.W, 0, 8); });
export const casaTecho = (): Cuadro => sacar((m) => { const { W, D, H } = CASA; pajizo(m, -W - 7, W + 7, -D - 7, 7, H - 2, H + 31, 36, 17); }, { sombra: false });
/** El rancho subiendo: 1 horcones, 2 tirantes, 3 la quincha de las paredes. */
export const ranchoObra = (n: number, de: Pared = 'quincha'): Cuadro => sacar((m) => {
  const { W, D, H } = CASA;
  bloque(m, BARRO, [-W, -D, -1], [W, 0, 0.3]);
  if (n === 3) { const q: Material = { ...TELA[de], hueco: ({ p, n: c }) => p[2] > 15 + azar(Math.floor((Math.abs(c[1]) > 0.7 ? p[0] : p[1]) / 5), 2, 5) * 6 }; m.juntas(() => { m.caja(q, [-W, -D, 0], [W, -D + 5, 22]); m.caja(q, [-W, -D, 0], [-W + 5, 0, 22]); }); m.juntas(() => { m.caja(TELA[de], [-W, -5, 0], [-10, 0, 8]); m.caja(TELA[de], [14, -5, 0], [W, 0, 11]); m.caja(TELA[de], [W - 5, -D, 0], [W, 0, 12]); }); }
  for (const x of [-W, W]) for (const y of [-D, 0]) horcon(m, x, y, H);
  for (const y of [-D, 0]) horcon(m, 0, y - (y ? 0 : 0), y ? H + 14 : n > 1 ? H : 14);
  if (n === 1) { for (let i = 0; i < 5; i++) m.hueso(TABLA(i), [-40, 8 + i * 3 - (i > 2 ? 8 : 0), 1.6 + (i > 2 ? 2.8 : 0)], [2, 8 + i * 3 - (i > 2 ? 8 : 0), 1.6 + (i > 2 ? 2.8 : 0)], 1.6); m.elipsoide(BARRO, [28, -22, 0], [14, 11, 8]); m.hueso(PALO(3), [28, -20, 6], [38, -14, 22], 0.9); m.caja(FIERRO, [24, -24, 3], [30, -19, 6]); }
  else {
    const h = H + 1;
    for (const y of [-D, 0]) m.hueso(TABLA(4), [-W - 3, y, h], [W + 3, y, h], 1.7);
    for (const x of [-W, W]) m.hueso(madera(1, 4), [x, -D - 3, h], [x, 3, h], 1.7);
    m.hueso(TABLA(6), [-W + 18, -D / 2, H + 24], [W - 18, -D / 2, H + 24], 1.6);
    for (let i = 0; i < 6; i++) { const x = -W + 4 + i * 20.8, c = Math.max(-W + 18, Math.min(W - 18, x)); for (const y of [-D - 3, 3]) m.hueso(PALO(i), [x, y, h], [c, -D / 2, H + 24], 1.1); }
  }
});
export const enramada = (abierta: boolean): Cuadro => sacar((m) => {
  const w = 35, d = 34, h = 24;
  for (const x of [-w, w]) for (const y of [-d, 0]) { m.tronco(PALO(4), [x, y, 0], 2, 1.7, h, 8); m.hueso(PALO(4), [x, y, h - 1], [x - 1.6, y, h + 2.6], 1.2); m.hueso(PALO(4), [x, y, h - 1], [x + 1.6, y, h + 2.6], 1.2); }
  for (const y of [-d, 0]) m.hueso(TABLA(5), [-w - 4, y, h + 1.6], [w + 4, y, h + 1.6], 1.5);
  if (abierta) { for (const x of [-24, 0, 24]) m.hueso(madera(1, 3), [x, -d - 3, h + 3], [x, 3, h + 3], 1); return; }
  m.convexo(quincha(h + 12, 31), [{ n: [0, 0, -1], p: [0, 0, h + 2] }, { n: [0, 4, 21], p: [0, 6, h + 5] }, { n: [0, -4, 21], p: [0, -d - 6, h + 5] }, { n: [1, 0, 0], p: [w + 6, 0, 0] }, { n: [-1, 0, 0], p: [-w - 6, 0, 0] }, { n: [0, 1, 0], p: [0, 6, 0] }, { n: [0, -1, 0], p: [0, -d - 6, 0] }], [0, 0, 0], bolaDe([-w - 6, -d - 6, h + 2], [w + 6, 6, h + 10]));
});

// ───────── Corrales y alambre ─────────

const pique = (m: Modelo, x: number, y: number, s: number, alto = entre(s, 5, 13, 17)): void => { m.tronco(PALO(s), [x, y, 0], 2.1, 1.9, alto, 7); m.tronco(madera(2, s, [P.maderaSombra, P.madera, P.maderaLuz, P.tierraLuz]), [x, y, alto], 1.9, 0.9, 1.6, 7); };
/** Palo a pique de a hacia b. */
function palizada(m: Modelo, x0: number, y0: number, x1: number, y1: number, s: number): void {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 4)), dx = (x1 - x0) / n, dy = (y1 - y0) / n;
  for (let i = 0; i < n; i++) pique(m, x0 + (i + 0.5) * dx, y0 + (i + 0.5) * dy, s + i * 3);
  const e = dy ? [2, 0] : [0, 2]; m.hueso(SOGA, [x0 + e[0]!, y0 + e[1]!, 9], [x1 + e[0]!, y1 + e[1]!, 9], 0.8);
}
export const corral = (v: number): Cuadro => sacar((m) => { if (v === 2) palizada(m, 0, -16, 0, 0, 4); else palizada(m, -8, -2, 8, -2, 7 + v * 5); });
/** El cerco de las faenas: tres varas y su poste. */
export const cerco = (parado: boolean): Cuadro => sacar((m) => {
  if (parado) { pique(m, 0, -8, 3, 14); for (const z of [5, 10]) m.hueso(madera(1, 4), [0, -16, z], [0, 0, z], 1.2); }
  else { pique(m, 0, -1, 3, 14); for (const z of [5, 10]) m.hueso(TABLA(4), [-8, -1, z], [8, -1, z], 1.2); }
});
export const corralObraFondo = (): Cuadro => sacar((m) => { palizada(m, -56, -70, 56, -70, 2); palizada(m, -56, -70, -56, 0, 5); });
export const corralObraFrente = (): Cuadro => sacar((m) => { palizada(m, 56, -70, 56, 0, 8); palizada(m, -56, 0, -22, 0, 3); palizada(m, 22, 0, 56, 0, 9); for (const x of [-22, 22]) { m.tronco(PALO(6), [x, 0, 0], 2.8, 2.6, 21, 8); } for (const z of [5, 10, 15]) m.hueso(madera(1, z), [20, 3, z], [20, 40, z], 1.1); m.hueso(PALO(2), [20, 40, 0], [20, 40, 17], 1.3); });

const HILOS = [4, 7.4, 10.8, 14.2, 17.6], ALAMBRE = liso(P.piedraSombra, P.piedraSombra, P.piedra, P.piedraLuz);
const poste = (m: Modelo, x: number, y: number, grueso = false): void => { m.tronco(PALO(3), [x, y, 0], grueso ? 2.8 : 1.9, grueso ? 2.6 : 1.7, grueso ? 24 : 20, 8); };
/** Un tramo de alambrado de 32. eje: por dónde corre. v: 0 poste, 1 varillas, 2 y 3 la punta con su puntal. */
export const alambre = (eje: 'x' | 'y', v: number, espejo = false): Cuadro => sacar((m) => {
  const en = (d: number): readonly [number, number] => (eje === 'x' ? [d - 16, 0] : [0, d - 32]);
  const punta = v >= 2, fin = eje === 'x' ? espejo : v === 3, a = punta && !fin ? 2 : 0, b = punta && fin ? 30 : 32;
  for (const z of HILOS) { const [x0, y0] = en(a), [x1, y1] = en(b); m.hueso(ALAMBRE, [x0, y0, z], [x1, y1, z], 0.42); }
  const vara = (d: number): void => { const [x, y] = en(d); m.hueso(PALO(7), [x, y, 2], [x, y, 19], 0.7); };
  if (punta) { const p = fin ? 29 : 3, q = fin ? 15 : 17; poste(m, ...en(p), true); m.hueso(PALO(5), [...en(p), 17], [...en(q), 1], 1.4); vara(fin ? 6 : 26); }
  else if (v === 0) { poste(m, ...en(16)); vara(5); vara(27); } else for (const d of [5, 16, 27]) vara(d);
});
export const alambreCortado = (eje: 'x' | 'y'): Cuadro => sacar((m) => {
  const en = (d: number): readonly [number, number] => (eje === 'x' ? [d - 16, 0] : [0, d - 32]);
  for (const [i, z] of HILOS.entries()) { m.hueso(ALAMBRE, [...en(0), z], [...en(4 + i), z - 2], 0.42); m.hueso(ALAMBRE, [...en(4 + i), z - 2], [en(7 + i)[0] + 1, en(7 + i)[1] + 1, Math.max(0.5, z - 8)], 0.42); m.hueso(ALAMBRE, [...en(32), z], [...en(27 - i), z - 3], 0.42); m.hueso(ALAMBRE, [...en(27 - i), z - 3], [en(24)[0] - 1, en(24)[1] + 1, Math.max(0.5, z - 9)], 0.42); }
  const [x, y] = en(16); m.hueso(PALO(3), [x - 5, y + 3, 1.2], [x + 6, y + 1, 1.2], 1.2);
});
export const alambreObra = (v: number): Cuadro => sacar((m) => {
  if (v === 0) { for (let i = 0; i < 3; i++) m.hueso(TABLA(i), [-13, i * 4 - 6, 1.8], [10, i * 4 - 7, 1.8], 1.8); m.hueso(TABLA(8), [-12, -4, 4.8], [11, -3, 4.8], 1.8); m.elipsoide(BARRO, [11, 4, 0], [6, 5, 4]); return; }
  poste(m, v === 2 ? 5 : 0, -2);
  if (v === 2) rollo(m, -6, 2); if (v === 3) { m.hueso(PALO(2), [6, 1, 2], [3, -1, 15], 0.9); m.tronco(FIERRO, [6.6, 1.4, 0], 2, 2.4, 4, 6, 0.5); m.elipsoide(BARRO, [-6, 2, 0], [4, 3.4, 2.4]); }
});
function rollo(m: Modelo, x: number, y: number): void { m.juntas(() => { for (const z of [1, 2.6, 4.2]) for (let i = 0; i < 14; i++) { const a = (i * Math.PI) / 7, b = a + Math.PI / 7; m.hueso(ALAMBRE, [x + Math.cos(a) * 5.4, y + Math.sin(a) * 5.4, z], [x + Math.cos(b) * 5.4, y + Math.sin(b) * 5.4, z], 0.85); } }); }
export const rolloAlambre = (): Cuadro => sacar((m) => rollo(m, 0, -4));
/** La portera: 64 de punta a punta. Abierta, la tranquera queda a lo largo del campo. */
export const portera = (eje: 'x' | 'y', abierta: boolean): Cuadro => sacar((m) => {
  const [a, b]: [V3, V3] = eje === 'x' ? [[-30, 0, 0], [30, 0, 0]] : [[0, -62, 0], [0, -2, 0]];
  for (const p of [a, b]) m.tronco(PALO(4), p, 2.8, 2.6, 24, 8);
  const u: V3 = (eje === 'x') !== abierta ? [1, 0, 0] : [0, eje === 'x' ? 1 : 1, 0], mat = (eje === 'x') !== abierta ? TABLA(5) : madera(1, 5), L = abierta ? 54 : 56;
  const en = (d: number, z: number): V3 => [a[0] + u[0] * d, a[1] + u[1] * d, z];
  m.juntas(() => { for (const z of [4, 8, 12, 16]) m.hueso(mat, en(3, z), en(L, z), 1); for (const d of [4, L - 1]) m.hueso(PALO(6), en(d, 2.5), en(d, 18), 1.3); m.hueso(mat, en(5, 4), en(L - 2, 16), 0.9); });
});

// ───────── Árboles y yuyos ─────────

const CORTEZA = (s: number): Material => madera(2, s, [P.linea, P.maderaHonda, P.maderaSombra, P.madera]);
export function ombu(v: number): Cuadro {
  const s = 3 + v * 4;
  return sacar((m) => m.en([0, -5, 0], matriz(0), () => {
    const tronco: Material = { rampa: [P.lineaSuave, P.maderaSombra, P.tierraSombra, P.tierra], textura: ({ p }) => (azar(Math.floor(p[0] * 0.9 - p[1] * 0.9), Math.floor(p[2] / 6), 5) < 0.28 ? -1 : 0) };
    m.juntas(() => {
      for (let i = 0; i < 9; i++) { const a = (i * 2 * Math.PI) / 9 + entre(i, s, -0.2, 0.2), r = entre(i, s + 1, 13, 19); m.hueso(tronco, [Math.cos(a) * 5, Math.sin(a) * 5, 4], [Math.cos(a) * r, Math.sin(a) * r * 0.8, 0], 4.2, 1.2); }
      m.hueso(tronco, [0, 0, 2], [0, 0, 22], 9, 6.5);
      for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5 + 0.5; m.hueso(tronco, [Math.cos(a) * 3, Math.sin(a) * 3, 17], [Math.cos(a) * 20, Math.sin(a) * 20, 40], 5, 2.4); }
    });
    const hojas = follaje(s);
    m.juntas(() => {
      m.elipsoide(hojas, [0, 0, 54], [26, 26, 15]);
      for (const [n, radio, z, t] of [[13, 27, 45, 10], [10, 21, 58, 10], [6, 11, 67, 9]] as const)
        for (let i = 0; i < n; i++) { const a = ((i + (n % 3) * 0.3) * 2 * Math.PI) / n, r = radio + entre(i, s + n, -3, 3), g = t + entre(i, s + n + 1, -1.5, 2); m.elipsoide(hojas, [Math.cos(a) * r, Math.sin(a) * r, z + entre(i, s + n + 2, -3, 3)], [g, g, g * 0.72]); }
    });
  }));
}
type Monte = 'tala' | 'coronilla' | 'espinillo' | 'ceibo' | 'sauce';
/** Cómo es cada árbol: lo que usan el que está parado, el volteado y el tocón. */
const ARBOL: Record<Monte, { alto: number; hojas: (s: number) => Material; corteza: (s: number) => Material; gordo: number }> = {
  // El tala: copa rala y despeinada, hoja chica, tronco gris.
  tala: { alto: 14, gordo: 2.8, corteza: (s) => madera(2, s, [P.lineaSuave, P.maderaSombra, P.calHonda, P.calSombra]), hojas: (s) => follaje(s, 4, [P.hojaHonda, P.hojaSombra, P.olivo, P.olivoLuz]) },
  // La coronilla: baja, cerrada y muy oscura.
  coronilla: { alto: 9, gordo: 3.6, corteza: CORTEZA, hojas: (s) => follaje(s, 4.6, [P.hojaHonda, P.hojaHonda, P.hojaSombra, P.hoja]) },
  // El espinillo: varios troncos finos y la copa aparasolada, con pompones amarillos.
  espinillo: { alto: 17, gordo: 2.1, corteza: CORTEZA, hojas: (s) => conFlor(follaje(s, 3.6, [P.olivoSombra, P.olivoSombra, P.olivo, P.olivoLuz]), P.flor, P.paja, s, 0.11) },
  // El ceibo: tronco grueso y torcido, y las flores coloradas.
  ceibo: { alto: 15, gordo: 4, corteza: (s) => madera(2, s, [P.maderaHonda, P.maderaSombra, P.calHonda, P.calHonda]), hojas: (s) => conFlor(follaje(s, 5), P.rojoLuz, P.rojo, s, 0.3) },
  sauce: { alto: 22, gordo: 3.4, corteza: CORTEZA, hojas: (s) => follaje(s, 4.4, [P.hojaSombra, P.hoja, P.hojaLuz, P.pastoLuz]) },
};
/** Flores en racimos de dos o tres píxeles. */
const conFlor = (hoja: Material, flor: number, honda: number, s: number, cuanta: number): Material => ({ rampa: hoja.rampa, textura: (t) => {
  // Cada racimo, corrido adentro de su casilla: si no, se ve la cuadrícula.
  const i = Math.floor(t.u / 5), j = Math.floor(t.v / 4);
  if (azar(i, j, s + 61) < cuanta * 1.7) { const a = t.u - i * 5 - Math.floor(azar(i, j, s + 62) * 3), b = t.v - j * 4 - Math.floor(azar(i, j, s + 63) * 2); if (a >= 0 && b >= 0 && a < 3 && b < 3 && a + b < 4) return b === 2 || a === 2 ? honda : flor; }
  return hoja.textura!(t);
} });
/** Las ramas del sauce: hilos que cuelgan, cada columna con su tono. */
const LLORON = (s: number): Material => ({ rampa: [P.hojaSombra, P.hoja, P.hojaLuz, P.pastoLuz], textura: ({ u, v }) => (azar(u, Math.floor((v + azar(u, 3, s) * 7) / 5), s) < 0.28 ? -1 : u % 2 ? 0 : 0.6) });

/** Un mechón de copa: el bollo y dos más chicos que le rompen el borde. */
function mechon(m: Modelo, hojas: Material, x: number, y: number, z: number, g: number, chato: number, s: number, puntas = 2): void {
  m.elipsoide(hojas, [x, y, z], [g, g, g * chato]);
  const chica = puntas > 2 ? 0.36 : 0.52;
  for (let i = 0; i < puntas; i++) { const a = entre(s + i, 5, 0, 1.2) + (i * 6.28) / puntas, d = puntas > 2 ? 0.95 : 0.8; m.elipsoide(hojas, [x + Math.cos(a) * g * d, y + Math.sin(a) * g * d, z + entre(s + i, 6, -1.5, 2.5)], [g * chica, g * chica, g * chica * chato]); }
}
/** Cada especie con su porte. t: el tamaño de ese ejemplar. */
const PORTE: Record<Monte, (m: Modelo, s: number, t: number) => void> = {
  tala: (m, s, t) => {
    const q = ARBOL.tala, palo = q.corteza(s), hojas = q.hojas(s + 40);
    const codo: V3 = [entre(1, s, -4, 4), entre(2, s, -4, 4), q.alto * t];
    const puntas: V3[] = Array.from({ length: 6 }, (_, i) => { const a = i * 1.9 + s, r = (i ? entre(i, s, 9, 17) : 2) * t; return [codo[0] + Math.cos(a) * r, codo[1] + Math.sin(a) * r, (q.alto + (i ? entre(i, s + 4, 9, 20) : 25)) * t]; });
    m.juntas(() => {
      m.hueso(palo, [0, 0, 0], codo, q.gordo, q.gordo * 0.75);
      for (let i = 0; i < 3; i++) { const a = i * 2.1 + s; m.hueso(palo, [0, 0, 1.5], [Math.cos(a) * 5, Math.sin(a) * 5, 0], q.gordo * 0.6, 0.6); }
      for (const p of puntas) m.hueso(palo, codo, p, q.gordo * 0.5, 0.7);
    });
    // Cada rama lleva su propio penacho: entre uno y otro se ve el cielo.
    puntas.forEach((p, i) => m.juntas(() => mechon(m, hojas, p[0], p[1], p[2] + 1, (i ? entre(i, s + 7, 5, 6.4) : 7) * t, 0.62, s + i * 3, 6)));
  },
  coronilla: (m, s, t) => {
    const q = ARBOL.coronilla, palo = q.corteza(s), hojas = q.hojas(s + 40);
    m.juntas(() => { m.hueso(palo, [0, 0, 0], [entre(1, s, -2, 2), entre(2, s, -2, 2), q.alto * t], q.gordo, q.gordo * 0.8); for (let i = 0; i < 3; i++) { const a = i * 2.1 + s; m.hueso(palo, [0, 0, 1.5], [Math.cos(a) * 6, Math.sin(a) * 6, 0], q.gordo * 0.6, 0.8); } });
    m.juntas(() => {
      m.elipsoide(hojas, [0, 0, 20 * t], [13 * t, 13 * t, 10 * t]);
      for (const [n, radio, z, g] of [[9, 12, 15, 6.4], [7, 9, 23, 6.6], [3, 4, 29, 6]] as const)
        for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n + s + n, r = (radio + entre(i, s + n, -2, 2)) * t; mechon(m, hojas, Math.cos(a) * r, Math.sin(a) * r, (z + entre(i, s + n + 1, -2, 2)) * t, g * t, 0.82, s + i + n); }
    });
  },
  espinillo: (m, s, t) => {
    const q = ARBOL.espinillo, palo = q.corteza(s), hojas = q.hojas(s + 40);
    const ramas: V3[] = Array.from({ length: 3 }, (_, i) => { const a = i * 2.2 + s, r = entre(i, s, 7, 13) * t; return [Math.cos(a) * r, Math.sin(a) * r, (q.alto + entre(i, s + 3, 0, 7)) * t]; });
    m.juntas(() => { for (const p of ramas) { const medio: V3 = [p[0] * 0.25 + entre(3, s, -2, 2), p[1] * 0.25, p[2] * 0.55]; m.hueso(palo, [0, 0, 0], medio, q.gordo, q.gordo * 0.75); m.hueso(palo, medio, p, q.gordo * 0.75, 0.8); m.hueso(palo, medio, [p[0] * 1.5, p[1] * 0.4, p[2] * 0.85], 0.9, 0.6); } });
    m.juntas(() => {
      for (const [i, p] of ramas.entries()) mechon(m, hojas, p[0], p[1], p[2] + 3, 9.4 * t, 0.46, s + i * 5);
      for (let i = 0; i < 7; i++) { const a = i * 2.4 + s, r = Math.sqrt((i + 0.5) / 7) * 19 * t; mechon(m, hojas, Math.cos(a) * r, Math.sin(a) * r, (q.alto + 9 - r * 0.25 + entre(i, s + 8, -1, 2)) * t, entre(i, s + 9, 5, 6.6) * t, 0.5, s + i * 7); }
    });
  },
  ceibo: (m, s, t) => {
    const q = ARBOL.ceibo, palo = q.corteza(s), hojas = q.hojas(s + 40);
    const lado = azar(s, 1, 5) < 0.5 ? -1 : 1, rodilla: V3 = [4.5 * lado, -2 * lado, 8 * t], codo: V3 = [-1.5 * lado, 1 * lado, q.alto * t];
    const puntas: V3[] = Array.from({ length: 5 }, (_, i) => { const a = i * 2.4 + s, r = entre(i, s, 7, 16) * t; return [Math.cos(a) * r, Math.sin(a) * r, (q.alto + entre(i, s + 4, 7, 17)) * t]; });
    m.juntas(() => {
      m.hueso(palo, [0, 0, 0], rodilla, q.gordo, q.gordo * 0.85); m.hueso(palo, rodilla, codo, q.gordo * 0.85, q.gordo * 0.6);
      for (let i = 0; i < 4; i++) { const a = i * 1.6 + s; m.hueso(palo, [0, 0, 2], [Math.cos(a) * 7, Math.sin(a) * 7, 0], q.gordo * 0.55, 0.8); }
      for (const p of puntas) m.hueso(palo, codo, p, q.gordo * 0.45, 0.8);
    });
    m.juntas(() => { for (const [i, p] of puntas.entries()) mechon(m, hojas, p[0], p[1], p[2] + 2, entre(i, s + 2, 7, 9) * t, 0.7, s + i * 3); mechon(m, hojas, 0, 0, (q.alto + 19) * t, 9 * t, 0.72, s); });
    // Los racimos que asoman por fuera de la copa.
    const flor = liso(P.rojoSombra, P.rojo, P.rojoLuz, P.rojoLuz);
    for (const [i, p] of puntas.entries()) { const a = entre(i, s + 11, -0.4, 2.2); m.hueso(flor, [p[0] + Math.cos(a) * 7 * t, p[1] + Math.sin(a) * 7 * t, p[2] + 4], [p[0] + Math.cos(a) * 10.5 * t, p[1] + Math.sin(a) * 10.5 * t, p[2] + entre(i, s + 12, 1, 8)], 1.5, 0.7); }
  },
  sauce: (m, s, t) => {
    const q = ARBOL.sauce, palo = q.corteza(s), hojas = q.hojas(s + 40), hilo = LLORON(s), alto = q.alto * t;
    m.juntas(() => {
      m.hueso(palo, [0, 0, 0], [entre(1, s, -3, 3), entre(2, s, -3, 3), alto], q.gordo, q.gordo * 0.7);
      for (let i = 0; i < 3; i++) { const a = i * 2.1 + s; m.hueso(palo, [0, 0, 2], [Math.cos(a) * 6, Math.sin(a) * 6, 0], q.gordo * 0.6, 0.7); }
      for (let i = 0; i < 4; i++) { const a = i * 1.6 + s; m.hueso(palo, [0, 0, alto * 0.75], [Math.cos(a) * 11 * t, Math.sin(a) * 11 * t, alto + 12 * t], 1.8, 0.8); }
    });
    m.juntas(() => { mechon(m, hojas, 0, 0, alto + 17 * t, 10 * t, 0.75, s); for (let i = 0; i < 7; i++) { const a = i * 0.9 + s, r = entre(i, s, 7, 11) * t; mechon(m, hojas, Math.cos(a) * r, Math.sin(a) * r, alto + entre(i, s + 1, 9, 15) * t, 6.4 * t, 0.75, s + i); } });
    // La cortina: ramas finas que bajan en arco, cada una de su largo. Sin grupo: la raya las separa.
    for (let i = 0; i < 30; i++) {
      const a = i * 2.4 + s, r = entre(i, s + 5, 9, 18) * t, z = alto + entre(i, s + 6, 7, 16) * t, abajo = Math.max(3, entre(i, s + 7, -2, 20) * t);
      const c: V3 = [Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8, z], d: V3 = [Math.cos(a) * r, Math.sin(a) * r, z - 5], f: V3 = [Math.cos(a) * (r + 0.5), Math.sin(a) * (r + 0.5), abajo];
      m.juntas(() => { m.hueso(hilo, c, d, 1.5, 1.4); m.hueso(hilo, d, f, 1.4, 0.5); });
    }
  },
};
const TALLES = [1, 0.86, 1.1, 0.94] as const;
export function arbol(t: Monte, v: number): Cuadro {
  const s = v * 7 + t.length;
  return asentar(sacar((m) => m.en([0, -2, 0], matriz(0), () => PORTE[t](m, s, TALLES[v % 4]!))), s);
}
/** La sombra de un árbol: un pie oscuro pegado al tronco, unida a la de la copa y con el sol colándose entre las hojas. */
function asentar({ l, ox, oy }: Cuadro, s: number, pie = 9): Cuadro {
  let n = 0, su = 0, sv = 0;
  for (let y = 0; y < l.al; y++) for (let x = 0; x < l.an; x++) if (l.leer(x, y) === SOMBRA) { n++; su += x; sv += y; }
  const r = new Lienzo(l.an + 4, l.al + 6);
  r.pegar(l, 2, 0);
  ox += 2;
  // Una sombra entera, sin hebras sueltas: primero se tapan los agujeros y después se abren unos claros redondos.
  for (let paso = 0; paso < 2; paso++) {
    const llenar: number[] = [];
    for (let y = 1; y < r.al - 1; y++) for (let x = 1; x < r.an - 1; x++) {
      if (r.leer(x, y)) continue;
      let c = 0;
      for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) if (r.leer(x + i, y + j) === SOMBRA) c++;
      if (c >= 7) llenar.push(y * r.an + x);
    }
    for (const i of llenar) r.px[i] = SOMBRA;
  }
  const hondo = (x: number, y: number): boolean => [r.leer(x - 4, y), r.leer(x + 4, y), r.leer(x, y - 3), r.leer(x, y + 3)].every((q) => q === SOMBRA);
  const claros: [number, number][] = [];
  for (let y = 3; y < r.al - 3; y += 5) for (let x = 4; x < r.an - 4; x += 7) {
    const cx = x + Math.floor(azar(x, y, s + 90) * 4), cy = y + Math.floor(azar(x, y, s + 91) * 2);
    if (azar(x, y, s + 92) < 0.3 && hondo(cx, cy)) claros.push([cx, cy]);
  }
  for (const [x, y] of claros) for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [1, 1], [0, -1]] as const) r.px[(y + j) * r.an + x + i] = 0;
  const poner = (x: number, y: number): void => { if (x >= 0 && y >= 0 && x < r.an && y < r.al && !r.px[y * r.an + x]) r.px[y * r.an + x] = SOMBRA; };
  const mancha = (cx: number, cy: number, an: number, al: number): void => { for (let y = -al; y <= al; y++) for (let x = -an; x <= an; x++) if ((x * x) / (an * an) + (y * y) / (al * al) <= 1) poner(Math.round(cx + x), Math.round(cy + y)); };
  mancha(ox + 2, oy, pie, Math.round(pie / 2.4));
  if (n) {
    const u = su / n + 2, v = sv / n;
    for (let k = 1; k < 4; k++) mancha(ox + ((u - ox) * k) / 4, oy + ((v - oy) * k) / 4, pie - 2, 3);
  }
  return { l: r, ox, oy };
}
export const caido = (t: Monte, espejo: boolean): Cuadro => sacar((m) => {
  const q = ARBOL[t], k = espejo ? -1 : 1, palo: Material = madera(0, 4, q.corteza(1).rampa);
  m.hueso(palo, [k * 5, -2, 3], [k * (q.alto + 12), -2, 4.5], q.gordo, q.gordo * 0.8);
  m.caja(liso(P.maderaSombra, P.maderaLuz, P.tierraLuz), k > 0 ? [4, -2 - q.gordo * 0.8, 3 - q.gordo * 0.7] : [-5.6, -2 - q.gordo * 0.8, 3 - q.gordo * 0.7], k > 0 ? [5.6, -2 + q.gordo * 0.8, 3 + q.gordo * 0.7] : [-4, -2 + q.gordo * 0.8, 3 + q.gordo * 0.7]);
  const c = q.hojas(9); m.juntas(() => { for (let i = 0; i < 13; i++) { const a = i * 2.4, r = Math.sqrt(i / 13) * 12; m.elipsoide(c, [k * (q.alto + 17 + Math.cos(a) * r), -2 + Math.sin(a) * r, 5 + (13 - r) * 0.5], [6.4, 6.4, 5]); } });
  tocon(m, t);
});
function tocon(m: Modelo, t: Monte): void { const g = ARBOL[t].gordo + 0.8; m.tronco(ARBOL[t].corteza(2), [0, -2, 0], g + 1, g, 4.6, 9); m.tronco({ rampa: [P.madera, P.maderaLuz, P.tierraLuz], textura: ({ p }) => (Math.floor(Math.hypot(p[0], p[1])) % 2 ? -1 : 0) }, [0, -2, 4.6], g - 0.4, g - 0.4, 0.3, 9); }
export const toconDe = (t: Monte): Cuadro => sacar((m) => tocon(m, t));
/** El butiá: tronco corto con las marcas de las hojas viejas, y hojas verde azuladas que se arquean hasta abajo. */
export const palmera = (v: number): Cuadro => asentar(sacar((m) => m.en([0, -2, 0], matriz(v * 0.7), () => {
  const alto = [34, 44, 27, 39][v % 4]!, tronco: Material = { rampa: [P.lineaSuave, P.maderaSombra, P.calHonda, P.calSombra], textura: ({ p }) => { const a = Math.atan2(p[1], p[0]) * 3 + Math.floor(p[2] / 3) * 0.9; return p[2] % 3 < 0.9 || ((a % 1.6) + 1.6) % 1.6 < 0.35 ? -1 : 0; } };
  m.tronco(tronco, [0, 0, 0], 5, 4, alto, 10);
  m.elipsoide({ rampa: [P.pajaHonda, P.maderaSombra, P.pajaSombra, P.paja], textura: ({ u, v: fila }) => ((u + fila * 2) % 4 === 0 ? -1 : 0) }, [0, 0, alto + 1], [5.6, 5.6, 5]);
  const hojas: [number, number, number][] = Array.from({ length: 15 }, (_, i) => [(i * Math.PI * 2) / 15 + (i % 2) * 0.15, 20 + (i % 3) * 3, i % 3 === 0 ? 5 : i % 3 === 1 ? 11 : 16]);
  for (const [i, [a, largo, sube]] of hojas.entries()) {
    const hoja = liso(P.hojaHonda, P.glaucoSombra, i % 2 ? P.glauco : P.glaucoSombra, i % 2 ? P.glaucoLuz : P.glauco);
    const en = (t: number): V3 => [Math.cos(a) * largo * t, Math.sin(a) * largo * t, alto + 3 + sube * 3.2 * t * (1 - t) - 14 * t * t * t];
    m.juntas(() => { for (let k = 0; k < 7; k++) { const p = en(k / 7), q = en((k + 1) / 7); m.hueso(hoja, p, q, 1.2 - k * 0.1, 1.1 - k * 0.1); if (k) for (const lado of [-1, 1]) m.hueso(hoja, p, [p[0] - Math.sin(a) * 3.2 * lado + Math.cos(a) * 2.6, p[1] + Math.cos(a) * 3.2 * lado + Math.sin(a) * 2.6, p[2] - 2.6], 0.9, 0.3); } });
  }
  // El racimo de butiás.
  const fruta = liso(P.tejaSombra, P.fuego, P.fuegoLuz, P.fuegoLuz);
  for (let i = 0; i < 9; i++) m.elipsoide(fruta, [3.6 + (i % 3) * 1.5, 4.6 - (i % 2) * 1.4, alto - 2 - Math.floor(i / 3) * 2.2], [1.5, 1.5, 1.5]);
})), 40 + v, 7);

/** Yuyos: hebra por hebra, a mano alzada. Un volumen de un píxel queda duro. */
function hebras(an: number, hondo: number, n: number, alto: [number, number], colores: readonly [number, number, number, number], s: number, punta?: (l: Lienzo, x: number, y: number, i: number) => void, cae = 9): Cuadro {
  const AL = Math.ceil(alto[1]) + 12, l = new Lienzo(an * 2 + 34, AL + hondo * 2), ox = an + 12, oy = AL + hondo;
  const h = Array.from({ length: n }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + 0.5) / n); return { x: Math.cos(a) * r * an * 0.62 + entre(i, s, -1, 1), y: Math.sin(a) * r * hondo * 0.62, cae: entre(i, s + 2, -cae, cae), alto: entre(i, s + 3, ...alto), i }; }).sort((a, b) => a.y - b.y);
  for (const { x, y, cae: c, alto: q, i } of h) {
    let ux = 0, uy = 0;
    for (let k = 0; k <= q; k++) { const t = k / q; ux = ox + x + (c + x * 0.5) * t * t; uy = oy + y - q * (t - 0.22 * t * t); l.punto(ux, uy, t < 0.25 ? colores[0] : t > 0.8 ? colores[3] : i % 3 ? colores[2] : colores[1]); }
    punta?.(l, Math.round(ux), Math.round(uy), i);
  }
  l.sombra(ox - an * 0.7, oy - hondo * 0.6, an * 2, hondo * 1.6);
  return { l, ox, oy };
}
const SECO = [P.pastoHondo, P.secoSombra, P.seco, P.secoLuz] as const;
export const pajonal = (v: number): Cuadro => hebras(17, 9, 74, [15, 29], SECO, 3 + v * 9, (l, x, y, i) => { if (i % 6 === v) for (let k = 0; k < 5; k++) l.punto(x + (k >> 2), y - 2 + k, k < 3 ? P.hueso : P.calSombra); });
export const pajonalCortado = (): Cuadro => hebras(15, 8, 60, [2, 5], SECO, 5, undefined, 2);
export const junco = (v: number): Cuadro => hebras(11, 7, 26, [18, 32], [P.hojaHonda, P.hojaSombra, P.hoja, P.hojaLuz], 8 + v * 5, (l, x, y, i) => { if (i % 4 === 0) l.rect(x, y - 3, 2, 6, P.maderaSombra); }, 4);
export const trigal = (segado: boolean): Cuadro => {
  const l = new Lienzo(56, 56), ox = 20, oy = 44;
  for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) {
    const x = -8 + i * 2.6 + entre(i, j, -0.8, 0.8), y = -16 + j * 2.6 + entre(j, i, -0.8, 0.8), u = Math.round(ox + x - y), v = Math.round(oy + (x + y) / 2), q = segado ? 2 : 13 + Math.floor(entre(i * 7 + j, 4, 0, 5));
    if (u < 0 || u > 54) continue;
    for (let k = 0; k <= q; k++) l.punto(u + (k > q * 0.7 && (i + j) % 3 === 0 ? 1 : 0), v - k, k < q * 0.35 ? P.pajaSombra : (i + j) % 2 ? P.paja : P.pajaLuz);
    if (!segado) { l.rect(u, v - q - 3, 2, 4, (i * 3 + j) % 4 ? P.pajaLuz : P.flor); l.punto(u, v - q - 4, P.paja); }
  }
  return { l, ox, oy };
};
/** El arbusto del campo: varas que salen del pie y penachos chicos, con huecos; uno con florcitas blancas. */
export const mata = (v: number): Cuadro => asentar(sacar((m) => {
  const verde = follaje(12 + v, 3.4, v ? [P.hojaHonda, P.hojaSombra, P.olivo, P.olivoLuz] : [P.hojaHonda, P.hojaSombra, P.hoja, P.hojaLuz]);
  const h = verde;
  const puntas = Array.from({ length: 10 }, (_, i): V3 => { const a = i * 2.4 + v, r = Math.sqrt((i + 0.4) / 10) * 9.5; return [Math.cos(a) * r, -4 + Math.sin(a) * r, 4 + (10 - r) * 0.85 + entre(i, v + 4, -2, 2.5)]; });
  m.juntas(() => { for (const p of puntas) m.hueso(PALO(2), [0, -4, 0], p, 0.9, 0.5); });
  puntas.forEach((p, i) => m.juntas(() => mechon(m, h, p[0], p[1], p[2], entre(i, v + 6, 2.8, 3.8), 0.75, v * 13 + i, 4)));
}), 20 + v, 6);
/** Los yuyos de una sola vara ya estaban dibujados como se ven: van parados, con su sombra al costado. */
export function parado(l0: Lienzo): Cuadro {
  const l = new Lienzo(l0.an + 12, l0.al + 4), oy = l0.al - 2; l.pegar(l0, 2, 0); return { l, ox: 2 + Math.floor(l0.an / 2), oy };
}
export const parra = (v: number): Cuadro => sacar((m) => {
  for (const x of [-15, 15]) m.tronco(PALO(3), [x, -2, 0], 1.6, 1.4, 21, 7);
  for (const z of [12, 20]) m.hueso(ALAMBRE, [-17, -2, z], [17, -2, z], 0.42);
  for (const x of [-8, 7]) m.juntas(() => { m.hueso(CORTEZA(2), [x, -2, 0], [x + 2, -2, 8], 1.7, 1.4); m.hueso(CORTEZA(2), [x + 2, -2, 8], [x - 1, -2, 15], 1.4, 1); });
  const h = follaje(20 + v, 5); m.juntas(() => { for (let i = 0; i < 15; i++) m.elipsoide(h, [-15 + (i % 8) * 4.3, -2 + entre(i, v + 3, -2, 2), 15 + (i > 7 ? 5 : 0) + entre(i, v, -1, 1)], [4.2, 3.8, 3.6]); });
  if (v < 2) for (let i = 0; i < 5; i++) racimo(m, -13 + i * 6.4, 2.2, 12.5 + ((i + v) % 2) * 3);
});
const UVA = liso(P.azul, P.florVioleta, P.rosado);
function racimo(m: Modelo, x: number, y: number, z: number): void { m.juntas(() => { for (const [a, b, r] of [[-1, 0, 1.4], [1, 0, 1.4], [0, -1.8, 1.4], [0, -3.4, 1]] as const) m.elipsoide(UVA, [x + a, y, z + b], [r, r, r]); }); }
export const parral = (v: number): Cuadro => sacar((m) => {
  for (const x of [-28, 28]) for (const y of [-24, 0]) m.tronco(PALO(3), [x, y, 0], 1.9, 1.7, 25, 7);
  for (const y of [-24, 0]) m.hueso(TABLA(3), [-31, y, 25], [31, y, 25], 1.3); for (const x of [-28, -9, 9, 28]) m.hueso(madera(1, 3), [x, -27, 26], [x, 3, 26], 1);
  if (v === 0) { for (const x of [-20, 0, 20]) { m.elipsoide(BARRO, [x, -4, 0], [5, 4, 2]); m.hueso(CORTEZA(1), [x, -4, 0], [x, -4, 8], 0.8); for (const s of [-1, 1]) m.elipsoide(liso(P.hojaSombra, P.hoja, P.hojaLuz), [x + s * 2, -4, 7 + s], [2.2, 1.4, 1.4]); } return; }
  for (const x of [-26, 26]) m.juntas(() => { m.hueso(CORTEZA(2), [x, -2, 0], [x * 0.9, -4, 12], 2.2, 1.8); m.hueso(CORTEZA(2), [x * 0.9, -4, 12], [x, -6, 26], 1.8, 1.3); });
  const h = follaje(31, 6); m.juntas(() => { for (let i = 0; i < 28; i++) m.elipsoide(h, [-30 + (i % 7) * 10 + entre(i, 3, -2, 2), -26 + Math.floor(i / 7) * 9.2, 28 + entre(i, 4, -1, 1)], [7, 6.4, 3.8]); });
  if (v === 2) for (let i = 0; i < 7; i++) racimo(m, -26 + i * 8.6, 4, 23 - (i % 2) * 2);
});

// ───────── Fuego, agua y trabajo ─────────

export function llamas(m: Modelo, z = 3, t = 1): void {
  const una = (rampa: number[], x: number, y: number, z0: number, r: number, h: number): void => { m.hueso({ rampa, brilla: true, blando: true }, [x, y, z0], [x * 0.8, y * 0.8, z0 + h], r, 0.5); };
  for (const [x, y, h] of [[-2.4, 1.6, 6], [2.2, -1.8, 7], [1.6, 2.2, 5]] as const) una([P.fuego], x * t, y * t, z, 1.9 * t, h * t);
  una([P.fuego], 0, 0, z + 1, 3.2 * t, 11 * t); una([P.fuegoLuz], 1.4 * t, 1.4 * t, z + 1, 2.3 * t, 7 * t); una([P.fuegoBlanco], 2.6 * t, 2.6 * t, z + 0.6, 1.3 * t, 3.6 * t);
}
/** La caldera, clara de un lado para que se lea en el rescoldo. */
export function caldera(m: Modelo, p: V3, t = 1): void {
  const f = liso(P.lineaSuave, P.piedraSombra, P.piedra, P.piedraLuz);
  m.en(p, matriz(-0.5), () => {
    m.juntas(() => { m.tronco(f, [0, 0, 0.4], 3.4 * t, 3.9 * t, 2.6 * t, 12); m.elipsoide(f, [0, 0, 3 * t], [3.9 * t, 3.9 * t, 2.2 * t]); });
    m.hueso(f, [3 * t, 0, 2.8 * t], [6.2 * t, 0, 5.8 * t], 1 * t, 0.7); m.elipsoide(FIERRO, [0, 0, 5.4 * t], [0.9, 0.9, 0.9]);
    const asa = liso(P.linea, P.lineaSuave); m.hueso(asa, [0, -3.4 * t, 4 * t], [0, -2 * t, 8.4 * t], 0.5); m.hueso(asa, [0, -2 * t, 8.4 * t], [0, 2 * t, 8.4 * t], 0.5); m.hueso(asa, [0, 2 * t, 8.4 * t], [0, 3.4 * t, 4 * t], 0.5);
  });
}
/** Puesta al fuego. vapor: 0 nada, 1 un hilo cuando canta, 2 a borbotones cuando hierve. */
export function calderaAlFuego(vapor: 0 | 1 | 2, v = 0): Cuadro {
  // De cobre: contra las piedras del fogón, una de hierro no se ve.
  const f = liso(P.maderaHonda, P.tejaSombra, P.teja, P.tejaLuz), asa = liso(P.linea, P.lineaSuave, P.maderaSombra);
  const q = sacar((m) => m.en([0, 0, 0.6], matriz(-Math.PI / 4), () => {
    m.juntas(() => { m.tronco(f, [0, 0, 0], 4.2, 4.8, 2.4, 14); m.elipsoide(f, [0, 0, 3], [4.8, 4.8, 3.2]); });
    m.hueso(f, [3.8, 0, 3], [7.4, 0, 6.6], 1.2, 0.8); m.elipsoide(FIERRO, [0, 0, 6.4], [1, 1, 0.8]);
    // El asa cruza de lado a lado, en arco.
    const arco = [[-4, 4.6], [-3.6, 9], [0, 10.8], [3.6, 9], [4, 4.6]] as const;
    m.juntas(() => { for (let i = 0; i < 4; i++) m.hueso(asa, [arco[i]![0], 0, arco[i]![1]], [arco[i + 1]![0], 0, arco[i + 1]![1]], 0.45); });
  }));
  if (!vapor) return q;
  // El vapor va suelto y sin contorno, desde el pico: sube, se ondea y se corta.
  const sube = 13, l = new Lienzo(q.l.an + 4, q.l.al + sube);
  for (let y = 0; y < q.l.al; y++) for (let x = 0; x < q.l.an; x++) l.punto(x, y + sube, q.l.leer(x, y));
  const x0 = q.l.an - 6, y0 = sube + 6;
  for (let h = 0; h < y0; h++) {
    if ((h + v * 3) % 9 > (vapor === 2 ? 6 : 4)) continue;
    const x = x0 + Math.round(Math.sin((h + v * 3) * 0.55) * (0.6 + h * 0.06)), color = h > y0 * 0.6 ? P.calSombra : P.hueso;
    l.punto(x, y0 - h, color);
    if (vapor === 2) { l.punto(x - 1, y0 - h, P.calSombra); if (h > 4) l.punto(x + 1, y0 - h, P.hueso); }
  }
  // Hirviendo, el agua salta de la tapa.
  if (vapor === 2) { const c = Math.round(q.ox); for (const [dx, dy] of [[-3, 5], [2, 4], [-1, 7]] as const) l.punto(c + dx + (v % 2), sube + dy - v % 3, P.espuma); }
  return { l, ox: q.ox, oy: q.oy + sube };
}
const ronda = (m: Modelo, cy = 0, r = 8.6): void => { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; m.elipsoide(PIEDRA, [Math.cos(a) * r, cy + Math.sin(a) * r, 1], [2.5, 2.4, entre(i, 3, 1.6, 2.4)]); } };
export const fogon = (v: number, prendido = true): Cuadro => sacar((m) => m.en([0, -3, 0], matriz(v * 0.6), () => {
  const quemado = liso(P.linea, P.linea, P.lineaSuave, prendido ? P.brasa : P.lineaSuave);
  m.elipsoide(liso(P.linea, P.lineaSuave, prendido ? P.brasa : P.piedraSombra), [0, 0, 0], [7, 7, 0.8], false); ronda(m);
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; m.hueso(i % 2 && prendido ? TABLA(4) : quemado, [Math.cos(a) * 6.5, Math.sin(a) * 6.5, 1], [Math.cos(a) * 0.6, Math.sin(a) * 0.6, prendido ? 5 : 1.6], 1.2); }
  if (prendido) llamas(m, 3, 1 + (v % 3) * 0.08);
}));
export const fogata = (v: number): Cuadro => sacar((m) => m.en([0, -4, 0], matriz(0), () => {
  ronda(m, 0, 7.6); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; m.hueso(TABLA(4), [Math.cos(a) * 6, Math.sin(a) * 6, 1], [0, 0, 4], 1.1); }
  llamas(m, 3, [0.9, 1.06, 0.82][v]!);
  for (const s of [-1, 1]) m.hueso(PALO(3), [s * 11, 0, 0], [s * 11, 0, 23], 1.1); m.hueso(TABLA(2), [-13, 0, 23], [13, 0, 23], 1);
  m.hueso(FIERRO, [0, 0, 23], [0, 0, 17], 0.45); m.juntas(() => { m.elipsoide(liso(P.linea, P.lineaSuave, P.piedraSombra), [0, 0, 14.6], [4.4, 4.4, 3.4]); m.tronco(liso(P.linea, P.lineaSuave, P.piedra), [0, 0, 16.4], 4.2, 4.6, 1.4, 12); });
}));
export const braseroYerra = (): Cuadro => sacar((m) => m.en([0, -3, 0], matriz(0), () => { ronda(m); m.elipsoide(liso(P.brasa, P.brasa, P.fuego), [0, 0, 0.6], [7, 7, 1.6], false); llamas(m, 2, 0.8); for (const [x, y] of [[13, 3], [11, 8], [-12, 6]] as const) { m.hueso(FIERRO, [x, y, 4], [0, 0, 2.4], 0.7); m.elipsoide(PALO(2), [x, y, 4], [1.6, 1.6, 1.6]); } }));
export const pozo = (v: number): Cuadro => sacar((m) => m.en([0, -9, 0], matriz(0), () => {
  const base = v ? { rampa: [P.tierraHonda, P.tierraSombra, P.tierra, P.tierraLuz] } : PIEDRA;
  const brocal: Material = { ...base, textura: ({ p, n }) => { if (n[2] > 0.8) return 0; const f = Math.floor(p[2] / 3), a = Math.atan2(p[1], p[0]) * 4 + (f & 1) * 0.9, k = Math.floor(a / 1.8); return p[2] - f * 3 < 0.8 || a - k * 1.8 < 0.22 ? -1 : azar(k, f, 8) < 0.3 ? 1 : 0; } };
  m.juntas(() => m.tronco(brocal, [0, 0, 0], 11, 10.4, 9, 16)); m.tronco(liso(P.aguaHonda, P.aguaHonda, P.agua, P.agua), [0, 0, 9], 7.4, 7.4, 0.15, 16);
  for (const s of [-1, 1]) m.hueso(PALO(2), [s * 9.4, 0, 6], [s * 9.4, 0, 27], 1.4, 1.2);
  m.hueso(TABLA(2), [-12, 0, 27.4], [12, 0, 27.4], 1.3); m.tronco(PALO(5), [0, -1.2, 23.6], 2.6, 2.6, 2.4, 9); m.hueso(SOGA, [0, 0, 24], [0, 0, 17], 0.45); m.tronco(PALO(5), [0, 0, 12], 2.4, 3, 4.6, 10);
}));
export const palenque = (v: number): Cuadro => sacar((m) => { for (const s of [-1, 1]) m.hueso(PALO(3), [s * 18, -1, 0], [s * 18, -1, 15.6], 1.9, 1.6); m.hueso(TABLA(6), [-22, -1, 12.6], [22, -1, 12.6], 1.5); if (v) { m.hueso(SOGA, [3, 0.8, 12.4], [4, 1.4, 4], 0.5); m.hueso(SOGA, [4, 1.4, 4], [7, 2, 1], 0.5); } });
const cueroEstirado = (que: number): Material => { const [a, b, c] = [[P.rosado, P.tejaLuz, P.hueso], [P.tierra, P.tierraSombra, P.tierraLuz], [P.maderaLuz, P.madera, P.tierra], [P.hueso, P.calSombra, P.madera]][que]!; return { rampa: [b!, a!, a!], textura: ({ p }) => (que === 3 ? (azar(Math.floor(p[0] / 7), Math.floor(p[1] / 7), 4) < 0.35 ? c! : 0) : Math.abs(p[1]) < 0.8 ? c! : azar(Math.floor(p[0] / 4), Math.floor(p[1] / 4), 6) < 0.15 ? c! : 0) }; };
/** El cuero estirado con estacas, a un palmo del suelo. que: 0 fresco, 1 seco, 2 curtido, 3 con su pelo; null: solo las estacas. */
function estirado(m: Modelo, que: number | null, w: number, d: number, cy: number): void {
  const pts: [number, number][] = [[-1, -0.8], [0, -1], [1, -0.8], [1, 0.8], [0, 1], [-1, 0.8]];
  for (const [x, y] of pts) { m.hueso(PALO(3), [x * w * 1.12, cy + y * d * 1.12, 0], [x * w * 1.18, cy + y * d * 1.18, 5], 0.9); if (que !== null) m.hueso(SOGA, [x * w * 0.86, cy + y * d * 0.86, 2.6], [x * w * 1.12, cy + y * d * 1.12, 3], 0.4); }
  if (que === null) { m.elipsoide({ rampa: [P.pastoSombra, P.seco, P.seco], textura: ({ p }) => (azar(Math.floor(p[0]), Math.floor(p[1]), 8) < 0.3 ? P.pasto : 0) }, [0, cy, 0], [w * 0.8, d * 0.8, 0.4], false); return; }
  m.juntas(() => { m.elipsoide(cueroEstirado(que), [0, cy, 2.4], [w * 0.8, d * 0.78, 0.8]); for (const [x, y] of pts) m.hueso(cueroEstirado(que), [x * w * 0.35, cy + y * d * 0.3, 2.4], [x * w * 0.9, cy + y * d * 0.9, 2.6], 2.8, 1.6); });
}
export const estaqueadero = (v: number): Cuadro => sacar((m) => estirado(m, v ? v - 1 : null, 17, 11, -13));
export const estaqueado = (v: number): Cuadro => sacar((m) => estirado(m, v ? 3 : 2, 15, 10, -11));
export const carneada = (v: number): Cuadro => sacar((m) => {
  if (!v) { estirado(m, 0, 15, 10, -10); return; }
  for (const x of [-16, 16]) for (const s of [-1, 1]) m.hueso(PALO(3), [x, -4 + s * 5, 0], [x, -4 - s, 27], 1.3, 1.1);
  m.hueso(TABLA(3), [-19, -4, 25], [19, -4, 25], 1.4);
  const carne: Material = { rampa: [P.rojoSombra, P.rojo, P.rojoLuz], textura: ({ p }) => (Math.floor(p[2] + p[0]) % 5 === 0 ? P.calSombra : 0) };
  for (const [x, l] of [[-10, 11], [-1, 14], [8, 10]] as const) { m.hueso(SOGA, [x, -4, 25], [x, -4, 21], 0.4); m.elipsoide(carne, [x, -4, 20 - l / 2], [3.4, 2, l / 2]); m.hueso(CAL, [x, -4, 20 - l], [x, -4, 17 - l], 0.7); }
});
export const lagar = (): Cuadro => sacar((m) => m.en([0, -8, 0], matriz(0), () => {
  const duela: Material = { rampa: [P.maderaHonda, P.maderaSombra, P.madera, P.maderaLuz], textura: ({ p, n }) => (n[2] > 0.8 ? 0 : p[2] % 9 > 7 ? P.lineaSuave : Math.floor((Math.atan2(p[1], p[0]) + 4) * 7) % 4 === 0 ? -1 : 0) };
  m.tronco(duela, [0, 0, 3], 16, 17.4, 12, 16); m.tronco({ rampa: [P.rojoSombra, P.florVioleta, P.florVioleta], textura: ({ p }) => (azar(Math.floor(p[0] / 2), Math.floor(p[1] / 2), 4) < 0.3 ? P.rojoSombra : azar(Math.floor(p[0] / 2), Math.floor(p[1] / 2), 5) < 0.2 ? P.rosado : 0) }, [0, 0, 15], 15, 15, 0.3, 16);
  for (const a of [0.6, 2.2, 3.8, 5.4]) m.hueso(PALO(2), [Math.cos(a) * 16, Math.sin(a) * 16, 0], [Math.cos(a) * 18, Math.sin(a) * 18, 22], 1.5);
  m.caja(TABLA(3), [-3, 15, 6], [3, 24, 7.4]); m.tronco(PALO(4), [0, 25, 0], 3.6, 4.2, 5, 9); m.elipsoide(UVA, [0, 25, 5], [3.4, 3.4, 0.7]);
}));
const DUELA: Material = { rampa: [P.maderaHonda, P.maderaSombra, P.madera, P.maderaLuz], textura: ({ p, n }) => (n[2] > 0.8 ? 0 : (p[2] > 2 && p[2] < 3.4) || (p[2] > 8 && p[2] < 9.4) ? P.lineaSuave : Math.floor((Math.atan2(p[1], p[0]) + 4) * 4) % 3 === 0 ? -1 : 0) };
export const tonel = (m: Modelo, x: number, y: number, z = 0): void => { m.juntas(() => { m.tronco(DUELA, [x, y, z], 4.4, 5.2, 5.6, 12); m.tronco({ ...DUELA, textura: (t) => DUELA.textura!({ ...t, p: [t.p[0], t.p[1], t.p[2] + 5.6] }) }, [x, y, z + 5.6], 5.2, 4.4, 5.6, 12); }); };
export const barril = (v: number): Cuadro => sacar((m) => { tonel(m, 0, -3); if (v) m.tronco(liso(P.aguaHonda, P.agua, P.aguaLuz), [0, -3, 11.2], 3.5, 3.5, 0.2, 12); });
export const barrilVasos = (): Cuadro => sacar((m) => { tonel(m, 0, -3); m.juntas(() => { m.tronco(liso(P.tierraHonda, P.teja, P.tierra, P.tierraLuz), [-1, -4, 11.2], 2, 2.8, 4, 9); m.tronco(liso(P.tierraHonda, P.teja, P.tierra), [-1, -4, 15.2], 2.6, 1.2, 3, 9); }); for (const [x, y] of [[2.4, -1], [2.6, -4.4]] as const) m.tronco(liso(P.calSombra, P.hueso), [x, y, 11.2], 0.9, 1.1, 2.4, 7); });
export const noque = (v: number): Cuadro => sacar((m) => m.en([0, -7, 0], matriz(0), () => {
  const w = 14, d = 9, tabla = madera(0, 4);
  m.juntas(() => { m.caja(tabla, [-w, -d, 0], [w, -d + 2, 10]); m.caja(tabla, [-w, d - 2, 0], [w, d, 10]); m.caja(madera(1, 4), [-w, -d, 0], [-w + 2, d, 10]); m.caja(madera(1, 4), [w - 2, -d, 0], [w, d, 10]); });
  bloque(m, { rampa: [P.maderaSombra, P.tierraSombra, P.tierraSombra], textura: ({ p }) => (azar(Math.floor(p[0] / 3), Math.floor(p[1] / 2), 3) < 0.2 ? P.tierra : 0) }, [-w + 2, -d + 2, 6], [w - 2, d - 2, 7.6]);
  for (const x of [-w, w]) for (const y of [-d, d]) m.tronco(PALO(3), [x, y, 0], 1.6, 1.5, 12, 7);
  if (v) { m.elipsoide(CUERO, [-2, 0, 7.8], [8, 4.6, 1.6]); m.caja(CUERO, [3, d - 2.4, 3], [10, d + 0.8, 10.6]); }
}));

// ───────── Carretas ─────────

/** Rueda parada, con el eje de norte a sur. */
export function rueda(m: Modelo, x: number, y: number, r: number, gordo = 1.5, eje = r): void {
  const q = PALO(2), n = 16;
  m.juntas(() => { for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n, b = a + (2 * Math.PI) / n; m.hueso(q, [x + Math.cos(a) * (r - gordo), y, eje + Math.sin(a) * (r - gordo)], [x + Math.cos(b) * (r - gordo), y, eje + Math.sin(b) * (r - gordo)], gordo); } });
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + 0.2; m.hueso(TABLA(i), [x, y, eje], [x + Math.cos(a) * (r - gordo * 1.4), y, eje + Math.sin(a) * (r - gordo * 1.4)], 0.8); }
  m.elipsoide(liso(P.maderaHonda, P.madera, P.maderaLuz), [x, y, eje], [2.6, 2.8, 2.6]);
}
const LONA: Material = { rampa: [P.calHonda, P.calSombra, P.cal, P.hueso], textura: ({ p }) => (Math.floor(p[0] + 90) % 9 === 0 ? -1 : 0) };
/** Mira a +x. que: la tolda, o la carga a la vista. */
function carro(m: Modelo, que: 'lona' | 'paja' | 'carga', rota = false): void {
  const z = 14;
  rueda(m, -5, -11.5, 13); if (!rota) rueda(m, -5, 11.5, 13);
  m.hueso(madera(1, 2), [-5, -11, 13], [-5, 11, 13], 1.4);
  m.caja(TABLA(3), [-26, -9, z], [16, 9, z + 2.4]);
  for (const y of [-9, 7.6]) m.caja(TABLA(5), [-26, y, z + 2.4], [16, y + 1.4, z + 7]);
  m.hueso(TABLA(4), [14, 0, z + 0.6], [39, 0, 9], 1.8, 1.4); m.hueso(madera(1, 4), [38, -8, 9.6], [38, 8, 9.6], 1.4);
  m.hueso(PALO(2), [30, 0, 10], [30, 0, 0], 1);
  if (que === 'carga') {
    m.tronco(DUELA, [9, 2, z + 2.4], 5, 5, 11, 12); m.elipsoide(CUERO, [-7, 0, z + 7], [9, 7.6, 7]); m.elipsoide(CAL, [-20, 0, z + 6], [6, 7, 6.6]); m.elipsoide(CAL, [-15, 4, z + 11], [5, 4.4, 4.4]); m.hueso(SOGA, [-14, 8, z + 8], [1, 7.6, z + 9], 0.5);
  } else {
    const q: Material = que === 'lona' ? LONA : { ...quincha(z + 26, 7), textura: ({ p, n }) => (n[0] > 0.9 ? P.linea : Math.floor(p[2] * 0.9) % 5 === 0 ? -1 : azar(Math.floor(p[0]), Math.floor(p[2] / 5), 6) < 0.25 ? -1 : 0) };
    tunel(m, q, -28, 17, 0, 11, z + 5, 21); m.elipsoide(NEGRO, [17.2, 0, z + 11], [0.7, 7.4, 11]);
  }
}
export const carreta = (que: 'lona' | 'paja' | 'carga', espejo: boolean): Cuadro => sacar((m) => m.en([espejo ? 5 : -5, -8, 0], matriz(espejo ? Math.PI : 0), () => carro(m, que)));
export const carretaRota = (espejo: boolean): Cuadro => sacar((m) => m.en([0, -8, 0], matriz(espejo ? Math.PI : 0), () => {
  m.en([0, 0, -3], matriz(0, 0, -0.34), () => carro(m, 'carga', true));
  m.en([8, 19, 1.6], matriz(0.3, 0, Math.PI / 2), () => rueda(m, 0, 0, 12, 1.4, 0)); m.elipsoide(CAL, [-22, 16, 3], [5, 4.4, 4]);
}));
/** La carreta de los cruces, con su yunta, para los ocho rumbos. */
export const cruceCarreta = (rumbo: number): Cuadro => sacar((m) => m.en([0, 0, 0], matriz((rumbo * Math.PI) / 4), () => { m.en([-34, 0, 0], matriz(0), () => carro(m, 'lona')); for (const y of [-7.5, 7.5]) m.en([17, y, 0], matriz(0), () => armarAnimal(m, 'buey-1')); }));
export const canon = (fuego: boolean, espejo: boolean): Cuadro => sacar((m) => m.en([0, -6, 0], matriz(espejo ? Math.PI : 0), () => {
  const bronce = liso(P.pajaHonda, P.pajaSombra, P.paja, P.pajaLuz);
  m.hueso(TABLA(3), [4, 0, 9], [-22, 0, 1.4], 2.2, 1.8);
  m.juntas(() => { m.hueso(bronce, [-7, 0, 10.6], [18, 0, 13.6], 3.2, 2.4); m.elipsoide(bronce, [-10.4, 0, 10.2], [1.6, 1.6, 1.6]); m.hueso(bronce, [17, 0, 13.5], [19, 0, 13.7], 3); }); m.elipsoide(NEGRO, [21.4, 0, 14], [0.8, 1.7, 1.7]);
  rueda(m, 2, -7, 8.6, 1.3); rueda(m, 2, 7, 8.6, 1.3);
  if (fuego) { m.hueso({ rampa: [P.fuego], brilla: true, blando: true }, [23, 0, 14], [36, 0, 16], 3.4, 1); m.hueso({ rampa: [P.fuegoBlanco], brilla: true, blando: true }, [23, 1.4, 14.4], [31, 1.4, 16], 2, 0.6); for (const [x, y, z, r] of [[34, 2, 22, 5], [40, -2, 25, 6], [29, 0, 25, 4]] as const) m.elipsoide({ rampa: [P.calHonda, P.calSombra, P.cal, P.hueso], blando: true }, [x, y, z], [r, r, r * 0.9], false); }
}));

// ───────── Toldos, carpas y campamento ─────────

export const toldo = (v: number): Cuadro => sacar((m) => {
  const q: Material = v ? { ...quincha(24, 6), textura: ({ p }) => (Math.floor(p[2]) % 6 === 0 ? -1 : azar(Math.floor(p[0]), Math.floor(p[2] / 6), 5) < 0.25 ? -1 : 0) } : CUERO;
  for (const x of [-22, -7, 8, 22]) { m.hueso(PALO(3), [x, -14, 18], [x, -10, 26], 0.9); m.hueso(PALO(4), [x, -18, 18], [x, -21, 25], 0.9); }
  tunel(m, q, -25, 25, -16, 17, 0, 23, 0.16);
  // La boca, al sur, con el cuero levantado sobre dos varas.
  m.caja(NEGRO, [-9, -4, 0], [13, 0.6, 11]); m.elipsoide(CAL, [6, 2, 1.4], [5, 2.6, 1.4]);
  for (const x of [-11, 15]) m.hueso(PALO(5), [x, 10, 0], [x, 10, 14], 1);
  m.convexo(v ? q : CUERO, [{ n: [0, 4, 14], p: [0, -3, 18] }, { n: [0, -4, -14], p: [0, -3, 16.4] }, { n: [1, 0, 0], p: [17, 0, 0] }, { n: [-1, 0, 0], p: [-13, 0, 0] }, { n: [0, 1, 0], p: [0, 12, 0] }, { n: [0, -1, 0], p: [0, -6, 0] }], [0, 0, 0], bolaDe([-13, -6, 12], [17, 12, 19]));
});
/** Carpa a dos aguas, con la boca al sur. */
export const carpa = (v: number): Cuadro => sacar((m) => {
  const w = 12, h = 20, q = v ? LONA : CUERO, corte: Material = { ...q, textura: (t) => (t.n[1] > 0.9 ? (Math.abs(t.p[0]) < (h - t.p[2]) * 0.42 - 0.6 ? P.linea : 0) : q.textura!(t)) };
  m.convexo(corte, [{ n: [0, 0, -1], p: [0, 0, 0] }, { n: [h, 0, w], p: [w, 0, 0] }, { n: [-h, 0, w], p: [-w, 0, 0] }, { n: [0, 1, 0], p: [0, 0, 0] }, { n: [0, -1, 0], p: [0, -28, 0] }], [0, 0, 0], bolaDe([-w, -28, 0], [w, 0, h]));
  for (const y of [0.6, -28.6]) for (const s of [-1, 1]) m.hueso(PALO(3), [s * 7, y, 7], [-s * 1.8, y, 23], 0.9);
  for (const s of [-1, 1]) for (const y of [-4, -24]) { m.hueso(SOGA, [s * 9, y, 5], [s * 17, y, 0.6], 0.4); m.hueso(PALO(1), [s * 17, y, 0], [s * 17.6, y, 2.6], 0.8); }
  if (!v) m.caja(CAL, [w * 0.3, -18, 9], [w * 0.62, -11, 14]);
});
export const carpaJefe = (): Cuadro => sacar((m) => {
  const raya: Material = { rampa: [P.calHonda, P.calSombra, P.cal, P.hueso], textura: ({ p, n }) => (n[2] < 0.2 && p[2] > 10.4 ? P.rojo : Math.floor(((Math.atan2(p[1], p[0]) + 4) * 8) / Math.PI) % 2 ? -1 : 0) };
  m.en([0, -20, 0], matriz(0), () => { m.tronco(raya, [0, 0, 0], 21, 21, 14, 14); m.tronco({ rampa: raya.rampa, textura: ({ p }) => (Math.floor(((Math.atan2(p[1], p[0]) + 4) * 7) / Math.PI) % 2 ? -1 : 0) }, [0, 0, 14], 23.4, 1.4, 17, 14); m.elipsoide(liso(P.pajaSombra, P.flor), [0, 0, 32], [1.8, 1.8, 2]); });
  m.convexo(NEGRO, [{ n: [0, 0, -1], p: [0, 0, 0] }, { n: [13, 0, 5], p: [5.4, 0, 0] }, { n: [-13, 0, 5], p: [-5.4, 0, 0] }, { n: [0, 1, 0], p: [0, 1.4, 0] }, { n: [0, -1, 0], p: [0, -4, 0] }], [0, 0, 0], bolaDe([-6, -4, 0], [6, 2, 13]));
  for (const [x, y] of [[-25, 2], [25, 2], [28, -34]] as const) { m.hueso(SOGA, [x * 0.8, y - 5, 13], [x, y, 0.6], 0.4); m.hueso(PALO(2), [x, y, 0], [x, y, 3], 0.9); }
});
export const toldito = (): Cuadro => sacar((m) => {
  for (const x of [-12, 12]) for (const y of [-16, 0]) m.hueso(PALO(3), [x, y, 0], [x, y, y ? 16 : 12], 0.9);
  m.convexo({ rampa: [P.rojoSombra, P.rojo, P.rojo, P.rojoLuz], textura: ({ p }) => (Math.floor((p[0] + 60) / 4) % 3 === 0 ? P.cal : 0) }, [{ n: [0, 4, 16], p: [0, 1, 12.4] }, { n: [0, -4, -16], p: [0, 1, 11.2] }, { n: [1, 0, 0], p: [14, 0, 0] }, { n: [-1, 0, 0], p: [-14, 0, 0] }, { n: [0, 1, 0], p: [0, 2, 0] }, { n: [0, -1, 0], p: [0, -18, 0] }], [0, 0, 0], bolaDe([-14, -18, 11], [14, 2, 18]));
  m.elipsoide(CAL, [4, -5, 2.6], [4, 3.4, 3.2]); m.caja(TABLA(4), [-9, -9, 0], [-2, -3, 5]);
});
export const pabellon = (): Cuadro => sacar((m) => { for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5; m.hueso(PALO(i), [Math.cos(a) * 7, -4 + Math.sin(a) * 7, 0], [-Math.cos(a) * 1.4, -4 - Math.sin(a) * 1.4, 21], 0.9); m.hueso(liso(P.piedraSombra, P.piedra, P.piedraLuz), [-Math.cos(a) * 1.4, -4 - Math.sin(a) * 1.4, 21], [-Math.cos(a) * 3.4, -4 - Math.sin(a) * 3.4, 28], 0.5); } });
export const mesaCampana = (): Cuadro => sacar((m) => {
  for (const s of [-1, 1]) for (const y of [-9, 0]) m.hueso(PALO(3), [s * 13, y, 0], [-s * 9, y, 11], 1);
  m.caja(TABLA(4), [-15, -11, 11], [15, 1, 12.6]); bloque(m, { rampa: [P.papelSombra, P.papel, P.papelLuz], textura: ({ p }) => (Math.abs(p[0] - p[1] * 1.4 - 8) < 0.8 ? P.tintaAzul : azar(Math.floor(p[0] / 2), Math.floor(p[1] / 2), 5) < 0.12 ? P.tintaSuave : 0) }, [-10, -8.6, 12.6], [7, -0.8, 13.1]);
  m.tronco(CAL, [-12, -8, 12.6], 1.3, 1.2, 4, 8); m.hueso({ rampa: [P.fuegoLuz], brilla: true }, [-12, -8, 17], [-12, -8, 19], 0.7); m.tronco(FIERRO, [11, -7, 12.6], 1.6, 1.2, 2.6, 8); m.hueso(CAL, [11, -7, 15], [13, -9, 20], 0.5);
});
/** Donde se cuelga el estandarte: la lanza clavada. */
export const posteLanza = (): Cuadro => sacar((m) => { m.hueso(PALO(3), [0, -1, 0], [0, -1, 27], 1.7, 1.5); m.hueso(TABLA(3), [0, -1, 25], [13, -1, 25], 1.1); m.hueso(PALO(3), [0, -1, 18], [7, -1, 25], 0.8); m.hueso(SOGA, [11, -1, 25], [11, -1, 20], 0.4); m.tronco(liso(P.pajaSombra, P.flor, P.flor), [11, -1, 16], 2.6, 2.6, 3.4, 8); m.caja(PALO(2), [-3, -4, 0], [3, 2, 1.8]); });
export const caballada = (): Cuadro => sacar((m) => {
  for (const x of [-26, 0, 26]) m.hueso(PALO(3), [x, -2, 0], [x, -2, 17], 1.5, 1.3);
  for (const x of [-26, 0]) for (const z of [8, 14]) for (let i = 0; i < 6; i++) { const f = (t: number): number => z - 9 * t * (1 - t); m.hueso(SOGA, [x + i * 4.33, -2, f(i / 6)], [x + (i + 1) * 4.33, -2, f((i + 1) / 6)], 0.6); }
  for (const x of [-16, 8, 14]) m.elipsoide(liso(P.pajaHonda, P.pajaSombra, P.paja, P.pajaLuz), [x, 2, 0], [5, 3.6, 2.6]);
});

// ───────── Lo chico ─────────

const sobre = (hacer: (m: Modelo) => void) => (): Cuadro => sacar(hacer);
export const horno = (v: number): Cuadro => sacar((m) => m.en([0, -8, 0], matriz(0), () => {
  const base: Material = v ? TABLA(4) : { rampa: [P.tejaSombra, P.tejaSombra, P.teja, P.tejaLuz], textura: ({ p, n }) => { const a = Math.abs(n[1]) > 0.7 ? p[0] : p[1], f = Math.floor(p[2] / 3); return p[2] - f * 3 < 0.8 || (a + (f & 1) * 3 + 60) % 6 < 0.9 ? -1 : 0; } };
  m.caja(base, [-13, -9, v ? 6 : 0], [13, 9, 9]); if (v) for (const x of [-11, 11]) for (const y of [-7, 7]) m.tronco(PALO(3), [x, y, 0], 1.6, 1.6, 6, 7);
  m.elipsoide({ ...BARRO, hueco: ({ p }) => p[2] < 0 }, [0, 0, 9], [12, 9, 13]); m.elipsoide(NEGRO, [0, 7.4, 11.4], [4.6, 2.4, 5]); m.elipsoide({ rampa: [P.brasa, P.fuego], brilla: true, blando: true }, [0, 9, 10.4], [2.4, 1.4, 1.4]); m.tronco(BARRO, [3, -3, 20], 1.8, 1.6, 4, 7);
}));
export const mesita = (): Cuadro => sacar((m) => {
  for (const y of [-14, 4]) { m.caja(TABLA(5), [-22, y - 2, 5], [22, y + 2, 6.6]); for (const x of [-18, 18]) m.caja(PALO(3), [x - 1, y - 1.4, 0], [x + 1, y + 1.4, 5]); }
  for (const x of [-15, 15]) m.caja(PALO(2), [x - 1.4, -8, 0], [x + 1.4, -2, 11]); m.caja(TABLA(4), [-20, -11, 11], [20, 1, 13]);
  for (const [x, y, c] of [[-6, -6, P.rojo], [0, -5, P.hueso], [6, -6, P.azul]] as const) m.caja({ rampa: [P.cal, P.hueso], textura: ({ p }) => (p[0] > 1 && p[0] < 3 && p[1] > 1.4 && p[1] < 3.6 ? c : 0) }, [x, y, 13], [x + 4, y + 5, 13.3]);
  m.tronco(liso(P.calSombra, P.hueso), [-14, -4, 13], 1, 1.3, 3, 8); m.tronco(liso(P.hojaHonda, P.hojaSombra, P.hoja), [14, -7, 13], 1.8, 1.5, 4, 8); m.tronco(liso(P.hojaHonda, P.hojaSombra, P.hoja), [14, -7, 17], 0.9, 0.7, 2.6, 7);
});
export const roca = (v: number): Cuadro => sacar((m) => { m.en([0, -9, 0], matriz(v * 1.1), () => { for (const [x, y, rx, ry, rz, a] of [[-2, -2, 13, 10, 21, 0.3], [12, 3, 9, 7, 12, 1], [-14, 4, 8, 7, 11, 2]] as const) peña(m, x, y, rx, ry, rz, a, v); }); });
/** Un cascote de caras planas. */
function peña(m: Modelo, x: number, y: number, rx: number, ry: number, rz: number, a: number, v: number): void {
  const caras: { n: V3; p: V3 }[] = [{ n: [0, 0, -1], p: [x, y, 0] }];
  for (let i = 0; i < 7; i++) { const t = a + (i * 2 * Math.PI) / 7, n: V3 = [Math.cos(t) / rx, Math.sin(t) / ry, entre(i, v + 3, 0.1, 0.55) / rz]; caras.push({ n, p: [x + Math.cos(t) * rx * 0.86, y + Math.sin(t) * ry * 0.86, rz * 0.3] }); }
  for (let i = 0; i < 4; i++) { const t = a + 0.5 + i * 1.57; caras.push({ n: [Math.cos(t) * 0.5, Math.sin(t) * 0.5, 0.9], p: [x + Math.cos(t) * rx * 0.3, y + Math.sin(t) * ry * 0.3, rz * 0.92] }); }
  m.convexo({ ...PIEDRA, textura: ({ p, n }) => (n[2] > 0.5 && azar(Math.floor(p[0] / 3), Math.floor(p[1] / 3), 7) < 0.12 ? P.secoSombra : azar(Math.floor(p[0]), Math.floor(p[2]), 4) < 0.08 ? -1 : 0) }, caras, [0, 0, 0], { c: [x, y, rz / 2], r: Math.hypot(Math.max(rx, ry) * 1.3, rz * 0.7) });
}
export const piedra = (v: number): Cuadro => sacar((m) => m.en([0, -3, 0], matriz(v), () => { peña(m, 0, 0, 7.4, 6, 8, 0.4, v); peña(m, v ? -7 : 7, 2, 4, 3.4, 4, 1.4, v); }));
const HAZ: Material = { rampa: [P.pajaHonda, P.pajaSombra, P.paja, P.pajaLuz], textura: ({ p }) => (azar(Math.floor((p[0] - p[1]) * 0.9), Math.floor(p[2] / 5), 6) < 0.3 ? -1 : 0) };
export const parva = sobre((m) => { m.en([0, -11, 0], matriz(0), () => { m.elipsoide({ ...HAZ, textura: ({ p }) => (azar(Math.floor(Math.atan2(p[1], p[0]) * 9), Math.floor(p[2] / 5), 6) < 0.3 ? -1 : 0) }, [0, 0, 0], [17, 17, 24]); m.hueso(PALO(3), [0, 0, 22], [0, 0, 29], 1); }); });
export const gavilla = sobre((m) => { m.tronco(HAZ, [0, -2, 0], 4.6, 2, 7, 9); m.tronco(HAZ, [0, -2, 7], 2, 5.4, 8, 9); m.tronco(liso(P.pajaHonda, P.pajaHonda), [0, -2, 6.2], 2.6, 2.6, 1.6, 9); });
export const era = (): Cuadro => sacar((m) => m.elipsoide({ rampa: [P.pajaSombra, P.paja, P.pajaLuz], textura: ({ p }) => (azar(Math.floor(p[0] / 3), Math.floor(p[1]), 5) < 0.3 ? -1 : azar(Math.floor(p[0]), Math.floor(p[1] / 3), 8) < 0.12 ? P.tierraSombra : 0) }, [0, -32, 0], [44, 44, 0.8], false), { sombra: false, contorno: false });
export const cruz = sobre((m) => { const q = PALO(4); m.juntas(() => { m.caja(q, [-1.4, -2.4, 0], [1.4, 0, 20]); m.caja(q, [-6, -2.4, 12], [6, 0, 14.8]); }); for (let i = 0; i < 6; i++) m.elipsoide(PIEDRA, [Math.cos(i) * 5, -1 + Math.sin(i) * 3.6, 0.6], [2.4, 2.2, 1.6]); });
const HUESO = liso(P.calHonda, P.calSombra, P.cal, P.hueso);
/** Los huesos de una vaca, echada de costado. */
export const osamenta = (v: number, mocha: boolean): Cuadro => sacar((m) => m.en([0, -3, 0], matriz(0), () => {
  m.juntas(() => { m.hueso(HUESO, [-17, 0, 3], [9, 0, 4], 1.3); for (let i = 0; i < 6; i++) { const x = -11 + i * 3.6; m.hueso(HUESO, [x, 0, 4], [x + 0.6, 5.6, 6.4], 0.8); m.hueso(HUESO, [x + 0.6, 5.6, 6.4], [x + 1, 9.4, 2], 0.7); } });
  m.hueso(HUESO, [-15, 1, 2], [-22, 8, 1], 1, 0.7); m.hueso(HUESO, [7, 2, 2], [10, 11, 1], 1, 0.7);
  if (v) m.elipsoide(CUERO, [-7, 3, 3.6], [8, 5, 2.4]);
  m.en([14, 1, 3], matriz(0.5), () => { m.juntas(() => { m.elipsoide(HUESO, [1, 0, 1.6], [3.6, 3, 2.8]); m.hueso(HUESO, [2, 0, 1.2], [8, 0, 0.2], 2.2, 1.4); }); m.elipsoide(NEGRO, [3, 2, 2.4], [1.1, 1, 1]); if (!mocha) for (const s of [-1, 1]) { m.hueso(HUESO, [0, s * 2.4, 3], [-1, s * 7, 5], 1, 0.8); m.hueso(HUESO, [-1, s * 7, 5], [1.4, s * 8.6, 9], 0.8, 0.4); } });
}));
/** Lo que queda de una persona. v: 1 desparramado. */
export const resto = (v: number): Cuadro => sacar((m) => m.en([0, -2, 0], matriz(0), () => {
  const h = (a: V3, b: V3): void => { m.hueso(HUESO, a, b, 0.8, 0.7); };
  m.juntas(() => { m.elipsoide(HUESO, [-13, 0, 2.4], [2.8, 2.6, 2.6]); }); m.elipsoide(NEGRO, [-12.4, 2.2, 2.6], [0.8, 0.7, 0.8]);
  if (v) { h([-6, 4, 0.8], [0, 6, 0.8]); h([3, -4, 0.8], [8, -2, 0.8]); h([7, 5, 0.8], [13, 3, 0.8]); for (const x of [-4, -1, 2]) h([x, -2, 0.8], [x + 1, 2, 1.8]); for (const [x, y] of [[-8, -5], [10, 0], [1, 8]] as const) m.elipsoide(liso(P.pastoHondo, P.pastoSombra, P.pasto), [x, y, 0], [3, 2.4, 2.4]); return; }
  h([-10, 0, 1.4], [3, 0, 1.4]); for (const x of [-8, -6, -4, -2]) { h([x, 0, 1.6], [x, 3.4, 2.4]); h([x, 0, 1.6], [x, -3.4, 2.4]); } h([-9, 3, 1], [-3, 7, 0.8]); h([-9, -3, 1], [-2, -6, 0.8]); for (const s of [-1, 1]) { h([3, s, 1.2], [9, s * 3, 1.2]); h([9, s * 3, 1.2], [15, s * 2.6, 0.8]); }
}));
export const restoRopa = sobre((m) => { m.elipsoide({ rampa: [P.calSombra, P.gris, P.grisLuz], textura: ({ p }) => (azar(Math.floor(p[0] / 3), Math.floor(p[1] / 2), 5) < 0.3 ? -1 : 0) }, [0, -2, 0.8], [8, 4.4, 1.6]); });
export const tapado = sobre((m) => {
  const manta = { ...deTono(TELAS[3]!), textura: ({ p }: { p: V3 }) => (Math.abs(p[0] + 6) < 1 || Math.abs(p[0] - 5) < 1 ? P.cal : 0) } as Material;
  m.juntas(() => { m.elipsoide(manta, [0, -3, 0.6], [14, 5.4, 5]); m.elipsoide(manta, [-12, -3, 0.6], [4.6, 4.4, 4.6]); m.elipsoide(manta, [13, -3, 0.6], [4, 5, 4]); }); m.elipsoide(liso(P.maderaHonda, P.maderaSombra, P.madera), [-1, -3, 6], [6.4, 5.4, 1]); m.elipsoide(liso(P.maderaHonda, P.madera, P.maderaLuz), [-1, -3, 6.6], [3, 2.8, 2.6]);
});
export const pila = (n: number): Cuadro => sacar((m) => { for (let i = 0; i < [2, 4, 6, 9][n - 1]!; i++) { const c = i % 3 === 1 ? CUERO : i % 3 ? liso(P.maderaHonda, P.madera, P.maderaLuz, P.tierraLuz) : liso(P.maderaHonda, P.maderaSombra, P.tierraSombra, P.tierra), x = entre(i, 3, -1.4, 1.4); m.caja(c, [-14 + x, -11 + entre(i, 4, -1, 1), i * 2.1], [14 + x, -1 + entre(i, 5, -1, 1), i * 2.1 + 2]); } });
export const lenos = sobre((m) => { for (const [x, z] of [[0, 2.6], [5.4, 2.6], [10.8, 2.6], [2.7, 7], [8.1, 7], [5.4, 11.4]] as const) { m.hueso(madera(1, Math.floor(x + z), CORTEZA(1).rampa), [x - 5.4, -14, z], [x - 5.4, 0, z], 2.6); m.elipsoide(liso(P.maderaLuz, P.tierraLuz, P.tierraLuz), [x - 5.4, 2.4, z], [1.9, 0.5, 1.9]); } });
const bolsa = (m: Modelo, x: number, y: number, r: number): void => { m.juntas(() => { m.elipsoide(liso(P.pajaHonda, P.tierraSombra, P.tierra, P.tierraLuz), [x, y, r * 0.7], [r, r * 0.9, r * 0.85]); m.tronco(liso(P.pajaHonda, P.tierra, P.tierraLuz), [x, y, r * 1.35], r * 0.34, r * 0.5, r * 0.5, 7); }); m.tronco(liso(P.maderaHonda, P.maderaHonda), [x, y, r * 1.3], r * 0.4, r * 0.4, 0.8, 7); };
export const monton = (v: number): Cuadro => sacar((m) => { bolsa(m, 0, -3, 4.6); if (v) { bolsa(m, 8, -2, 4); bolsa(m, -7, -1, 3.8); } if (v > 1) { bolsa(m, 2, 5, 5); m.tronco(liso(P.lineaSuave, P.piedraSombra, P.piedra), [11, 5, 0], 3, 2.6, 4, 9); m.hueso(PALO(2), [-10, 4, 1], [-4, -6, 12], 0.9); } });
export const balas = sobre((m) => { for (const [x, y, z] of [[-5, -5, 2.4], [0, -5, 2.4], [5, -5, 2.4], [-2.5, -0.6, 2.4], [2.5, -0.6, 2.4], [0, 3.6, 2.4], [-2.5, -3.6, 6], [2.5, -3.6, 6], [0, 0.6, 6], [0, -2, 9.6]] as const) m.elipsoide(FIERRO, [x, y, z], [2.6, 2.6, 2.6]); });
export const balde = sobre((m) => { m.tronco(PALO(4), [0, -2, 0], 2.6, 3.4, 5.6, 10); m.tronco(liso(P.calSombra, P.hueso, P.hueso), [0, -2, 5.6], 2.6, 2.6, 0.2, 10); m.hueso(FIERRO, [-3, -2, 5.6], [0, -2, 9], 0.4); m.hueso(FIERRO, [0, -2, 9], [3, -2, 5.6], 0.4); });
export const vellon = sobre((m) => { m.juntas(() => { for (let i = 0; i < 8; i++) { const a = i * 2.4, r = Math.sqrt(i / 8) * 5; m.elipsoide({ rampa: [P.calHonda, P.calSombra, P.cal, P.hueso] }, [Math.cos(a) * r, -3 + Math.sin(a) * r, 2.4 + (5 - r) * 0.3], [3.2, 3, 2.6]); } }); });
export const canastoLleno = sobre((m) => { m.tronco({ rampa: [P.pajaHonda, P.pajaSombra, P.paja, P.pajaLuz], textura: ({ p }) => ((Math.floor(p[2]) + Math.floor((Math.atan2(p[1], p[0]) + 4) * 4)) % 2 ? -1 : 0) }, [0, -3, 0], 4.4, 6, 6, 12); m.juntas(() => { for (let i = 0; i < 12; i++) { const a = i * 2.4, r = Math.sqrt(i / 12) * 4.6; m.elipsoide(UVA, [Math.cos(a) * r, -3 + Math.sin(a) * r, 6.6 + (5 - r) * 0.4], [1.6, 1.6, 1.6]); } }); });
export const damajuana = sobre((m) => { m.juntas(() => { m.elipsoide({ rampa: [P.pajaHonda, P.pajaSombra, P.paja, P.pajaLuz], textura: ({ p }) => (Math.floor(p[2] + 20) % 2 ? -1 : 0) }, [0, -2, 4], [4.2, 4.2, 4.4]); }); m.tronco(liso(P.hojaHonda, P.hojaSombra, P.hoja), [0, -2, 7], 2.6, 1, 4, 9); m.tronco(liso(P.maderaSombra, P.tierraLuz), [0, -2, 11], 1, 1, 1.4, 7); });
export const tierraRemovida = sobre((m) => { for (let i = 0; i < 11; i++) m.elipsoide(liso(P.tierraHonda, P.tierraHonda, P.tierraSombra, P.tierra), [Math.cos(i * 2.4) * Math.sqrt(i) * 3.2, -4 + Math.sin(i * 2.4) * Math.sqrt(i) * 2.4, 0], [3, 2.6, 1.8]); });
/** La boca de una cueva recién hecha, con la tierra tirada para atrás. */
export const cueva = sobre((m) => {
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 3 + Math.sqrt(i) * 1.5; m.elipsoide(liso(P.tierraHonda, P.tierraHonda, P.tierraSombra, P.tierra), [Math.cos(a) * r - 2, Math.sin(a) * r * 0.8 - 5, 0], [2.2, 2, 0.8 + (i % 3) * 0.5]); }
  m.elipsoide(liso(P.linea, P.linea, P.linea), [1, -3, 1.2], [4.8, 4.2, 0.9]);
});
export const plantaObra = sobre((m) => { m.hueso(PALO(2), [0, -1, 0], [0, -1, 11], 1.3); m.hueso(liso(P.rojoSombra, P.rojo), [0, -1, 9], [4, 0, 7.6], 0.8, 0.5); });
export const matePuerta = sobre((m) => { m.tronco(CORTEZA(3), [0, -3, 0], 4.6, 4.2, 6, 10); m.tronco(liso(P.madera, P.maderaLuz, P.tierraLuz), [0, -3, 6], 3.8, 3.8, 0.3, 10); caldera(m, [-0.6, -3.6, 6.2], 0.8); m.juntas(() => { m.elipsoide(liso(P.maderaHonda, P.maderaSombra, P.madera), [6, 2, 2.2], [2, 2, 2.2]); }); m.hueso(liso(P.piedra, P.piedraLuz), [6, 2, 4], [7.6, 1, 7], 0.5); });
const caso = (m: Modelo, x: number, y: number, w: number, d: number, z: number): void => { for (const a of [x - w, x + w]) for (const b of [y - d, y + d]) m.caja(PALO(2), [a - 1, b - 1, 0], [a + 1, b + 1, z]); };
export const cuna = sobre((m) => { for (const x of [-9, 9]) { m.caja(PALO(2), [x - 1, -9, 2], [x + 1, 1, 13]); m.hueso(madera(1, 2), [x, -11, 2.4], [x, 3, 2.4], 1.3); } m.caja(TABLA(2), [-9, -8, 4], [9, 0, 5.4]); for (const y of [-8, -0.6]) m.caja(TABLA(4), [-9, y, 5], [9, y + 1.2, 10]); m.elipsoide(CAL, [0, -4, 7], [8, 3.4, 2.6]); m.elipsoide(deTono(TELAS[3]!), [3, -4, 7.6], [5.4, 3.6, 2.4]); });
export const catre = sobre((m) => { caso(m, 0, -7, 15, 5.4, 6); m.caja(CUERO, [-16, -13, 6], [16, -1, 7.4]); m.caja({ ...deTono(TELAS[3]!), textura: ({ p }) => (Math.floor(p[0]) % 8 === 0 ? P.cal : 0) }, [-8, -13.4, 7.4], [15, -0.6, 9.4]); m.elipsoide(CAL, [-12, -7, 9], [3, 4.6, 1.8]); });
export const mesa = sobre((m) => { caso(m, 0, -6, 11, 4, 11); m.caja(TABLA(4), [-13, -12, 11], [13, 0, 12.8]); m.tronco(liso(P.tierraHonda, P.teja, P.tejaLuz), [-6, -6, 12.8], 2.4, 3.4, 2, 10); m.elipsoide(liso(P.pajaHonda, P.tierraSombra, P.tierraLuz), [3, -5, 13.4], [3.4, 2.4, 2]); m.hueso(liso(P.piedra, P.piedraLuz), [6, -8, 13.2], [10, -5, 13.2], 0.6); });
export const estante = sobre((m) => { for (const x of [-11, 11]) for (const y of [-7, -1]) m.caja(PALO(3), [x - 1, y - 1, 0], [x + 1, y + 1, 26]); for (const z of [2, 10, 18]) m.caja(TABLA(z), [-12, -8, z], [12, 0, z + 1.6]); const cacho: Material[] = [liso(P.tierraHonda, P.teja, P.tejaLuz), liso(P.hojaHonda, P.hojaSombra, P.hoja), CAL, liso(P.pajaHonda, P.paja, P.pajaLuz), FIERRO]; for (let i = 0; i < 9; i++) m.tronco(cacho[i % 5]!, [-7 + (i % 3) * 7, -3, 3.6 + Math.floor(i / 3) * 8], 2.4, 1.8, 4 + (i % 2), 8); });
export const percha = sobre((m) => { m.hueso(PALO(3), [0, -2, 0], [0, -2, 25], 1.4, 1.1); for (const [x, y, z] of [[6, 0, 24], [-6, -1, 22], [2, 5, 20], [-2, -6, 25]] as const) m.hueso(PALO(4), [0, -2, z - 5], [x, y - 1, z], 0.9, 0.7); for (const a of [0, 2.1, 4.2]) m.hueso(PALO(2), [0, -2, 2], [Math.cos(a) * 6, -2 + Math.sin(a) * 6, 0], 1); });
export const arcon = (abierto: boolean): Cuadro => sacar((m) => {
  const q: Material = { ...TABLA(4), textura: ({ p, n }) => (n[2] < 0.8 && (Math.abs(p[0] - 4) < 1 || Math.abs(p[0] - 18) < 1) && Math.abs(n[1]) > 0.7 ? P.lineaSuave : p[2] < 1 ? -1 : 0) };
  m.caja(q, [-11, -10, 0], [11, 0, 8]);
  if (abierto) { m.caja(NEGRO, [-10, -9, 8], [10, -1, 8.2]); for (const [x, c] of [[-6, P.rojo], [0, P.cal], [6, P.azul]] as const) m.elipsoide(liso(P.lineaSuave, c, c), [x, -5, 8], [3.4, 3, 1.6]); m.caja(q, [-11, -12.6, 8], [11, -10, 17]); }
  else { m.convexo(q, [{ n: [0, 0, -1], p: [0, 0, 8] }, { n: [0, 0, 1], p: [0, 0, 11.6] }, { n: [0, 1, 1], p: [0, 0, 9.6] }, { n: [0, -1, 1], p: [0, -10, 9.6] }, { n: [0, 1, 0], p: [0, 0.4, 0] }, { n: [0, -1, 0], p: [0, -10.4, 0] }, { n: [1, 0, 0], p: [11.4, 0, 0] }, { n: [-1, 0, 0], p: [-11.4, 0, 0] }], [-11, -10, 0], bolaDe([-11.4, -10.4, 8], [11.4, 0.4, 12])); m.caja(liso(P.pajaSombra, P.flor), [-1.4, 0, 6.4], [1.4, 1.2, 9.4]); }
});
export const trastos = sobre((m) => { tonel(m, -8, -4); m.caja(TABLA(4), [0, -9, 0], [12, 0, 8]); m.juntas(() => { m.tronco(FIERRO, [6, -4, 8], 3, 3.6, 4, 10); m.elipsoide(FIERRO, [6, -4, 12], [3.4, 3.4, 1.4]); }); bolsa(m, 3, 5, 3.6); });
export const tendalPobre = sobre((m) => { for (const x of [-20, 20]) m.hueso(PALO(3), [x, -2, 0], [x, -2, 21], 1.4, 1.1); m.hueso(SOGA, [-20, -2, 19.6], [20, -2, 19.6], 0.5); for (const [x, w, h, t] of [[-15, 8, 11, 0], [-5, 9, 13, 1], [6, 6, 10, 5], [14, 5, 12, 3]] as const) m.caja({ ...deTono(TELAS[t]!), textura: ({ p }) => (Math.floor(p[0]) % 4 === 0 ? -1 : 0) }, [x, -2.6, 19.4 - h], [x + w - 1, -1.4, 19.6]); });
/** Un asta alta; la bandera, según de quién es la plaza. */
export const mastil = (paño: (x: number, fila: number) => number): Cuadro => sacar((m) => { m.tronco(PIEDRA, [0, -1, 0], 4, 3.6, 3, 8); m.tronco(PALO(2), [0, -1, 3], 1.4, 0.9, 66, 8); m.elipsoide(liso(P.pajaSombra, P.flor), [0, -1, 70], [1.6, 1.6, 1.6]); m.hueso(SOGA, [1.6, 0, 6], [1.6, 0, 62], 0.35);
  // El paño, en tiras: cada una un poco corrida, para que ondee.
  m.juntas(() => { for (let i = 0; i < 31; i++) { const y = -1 + Math.sin(i / 4.2) * 2.4 * Math.min(1, i / 8), z = 66 - Math.sin(i / 5) * 0.8 - i * 0.06, sombra = Math.cos(i / 4.2) > 0.3; bloque(m, { rampa: [P.cal], textura: ({ p }) => paño(i + (sombra ? 100 : 0), Math.max(0, Math.min(19, Math.floor((z - p[2]) * 1.2247)))) }, [1 + i, y - 1, z - 16.4], [2.01 + i, y + 1, z]); } });
});

/** Lo que queda arrimado a las casas. */
export const detalleTinaja = (): Cuadro => sacar((m) => { tinaja(m, -4, -4); tinaja(m, 5, -6); });
export const detalleLenia = (): Cuadro => sacar((m) => lenera(m, -6, -4));
export const detalleRopa = (v: number): Cuadro => sacar((m) => m.en([0, -2, 0], matriz(Math.PI / 2), () => ropa(m, 0, -17, 17, 9 + v)));
