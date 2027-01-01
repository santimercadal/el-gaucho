/**
 * Lo chico de la ciudad y del puerto, para arrimar a las paredes y a los puestos: macetas, toneles, cajones, sacos,
 * cestos, carteles, toldos y, del lado del agua, redes, cabos, boyas, maderas y anclas. Es adorno: no choca.
 */
import { P } from '../../../src/arte/paleta.ts';
import { Modelo, type Material } from '../../../src/arte/iso/solido.ts';
import { deTono, liso, madera } from '../../../src/arte/iso/telas.ts';
import { lenera, tinaja, tonel } from './campo.ts';
import type { Cuadro } from './fachada.ts';

const sacar = (hacer: (m: Modelo) => void): Cuadro => { const m = new Modelo(); hacer(m); return m.retrato({ corte: 0 }); };
const VERDE = liso(P.hojaHonda, P.hojaSombra, P.hoja, P.hojaLuz);
const BARRO = liso(P.tejaSombra, P.teja, P.teja, P.tejaLuz);
const ARPILLERA = liso(P.pajaHonda, P.pajaSombra, P.paja, P.pajaLuz);
const SOGA = liso(P.maderaSombra, P.pajaHonda, P.pajaSombra, P.paja);
const FIERRO = liso(P.linea, P.linea, P.lineaSuave, P.piedraSombra);

const maceta = (m: Modelo, x: number, y: number, r: number, flor: number): void => {
  m.tronco(BARRO, [x, y, 0], r * 0.7, r, r * 1.5, 10);
  m.tronco(BARRO, [x, y, r * 1.5], r * 1.15, r * 1.15, 1, 10);
  m.juntas(() => { for (const [dx, dz, t] of [[0, 2.6, 1], [-1.8, 1.6, 0.75], [1.8, 1.8, 0.75]] as const) m.elipsoide(VERDE, [x + dx, y, r * 1.5 + dz], [r * t, r * t, r * t]); });
  for (const [dx, dz] of [[-2, 2.8], [1.6, 3.6], [0.2, 1.6], [2.4, 1.4]] as const) m.elipsoide(liso(flor, flor), [x + dx, y + r * 0.9, r * 1.5 + dz], [1, 0.8, 1]);
};
const saco = (m: Modelo, x: number, y: number, z = 0): void => {
  m.juntas(() => { m.elipsoide(ARPILLERA, [x, y, z + 4.6], [4.8, 4.2, 5]); m.elipsoide(ARPILLERA, [x, y, z + 9], [2.4, 2.2, 2.2]); });
  m.tronco(SOGA, [x, y, z + 9.4], 2, 2, 0.8, 8);
  m.tronco(ARPILLERA, [x, y, z + 10], 1.4, 2.6, 2, 7);
};
const cajon = (m: Modelo, x: number, y: number, z: number, lado = 9): void => {
  const tabla: Material = { rampa: madera(0, 4).rampa, textura: ({ p, n }) => { const h = n[2] > 0.5 ? p[1] - y : p[2] - z; return h % 3 < 0.9 ? -2 : Math.abs((n[0] > 0.5 ? p[1] - y : p[0] - x) % lado) < 1.4 ? -1 : 0; } };
  m.caja(tabla, [x, y - lado, z], [x + lado, y, z + lado * 0.8]);
};
const cesto = (m: Modelo, x: number, y: number, fruta: number, luz: number): void => {
  const mimbre: Material = { rampa: SOGA.rampa, textura: ({ p }) => ((Math.floor(p[2] * 1.4) + Math.floor((p[0] + p[1]) / 2)) & 1 ? -1 : 0) };
  m.tronco(mimbre, [x, y, 0], 3.2, 4.4, 5, 11);
  m.juntas(() => { for (const [dx, dy, dz] of [[-2, 0, 0], [1.6, 1, 0], [0, -1.6, 0.4], [0.2, 0.6, 1.8]] as const) m.elipsoide(liso(fruta, fruta, luz, luz), [x + dx, y + dy, 5.4 + dz], [1.9, 1.9, 1.8]); });
};
const rollo = (m: Modelo, x: number, y: number, z: number, r: number): void => {
  for (let i = 0; i < 3; i++) for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2, b = ((k + 1) / 14) * Math.PI * 2, q = r - i * 0.5;
    m.hueso(SOGA, [x + Math.cos(a) * q, y + Math.sin(a) * q, z + 1 + i * 1.5], [x + Math.cos(b) * q, y + Math.sin(b) * q, z + 1 + i * 1.5], 1);
  }
};

export const AJUAR: readonly (readonly [string, () => Cuadro])[] = [
  ['maceta-0', () => sacar((m) => { maceta(m, -4, -3, 3.4, P.rojoLuz); maceta(m, 4, -3, 2.6, P.hueso); })],
  ['maceta-1', () => sacar((m) => { maceta(m, -3, -3, 2.6, P.flor); maceta(m, 4, -4, 3.6, P.florVioleta); })],
  ['toneles', () => sacar((m) => { tonel(m, -6, -6); tonel(m, 4, -5); tonel(m, -1, -6, 11); })],
  ['cajones', () => sacar((m) => { cajon(m, -11, -1, 0); cajon(m, -1, -2, 0); cajon(m, -6, -2, 7.4, 8); })],
  ['sacos', () => sacar((m) => { saco(m, -7, -5); saco(m, 2, -5); saco(m, -2, -1); })],
  ['cestos', () => sacar((m) => { cesto(m, -6, -4, P.fuego, P.fuegoLuz); cesto(m, 4, -3, P.hoja, P.hojaLuz); })],
  ['tinajas', () => sacar((m) => { tinaja(m, -4, -4); tinaja(m, 5, -6); })],
  ['lenia', () => sacar((m) => lenera(m, -6, -4))],
  // El cartel colgado de su fierro, a la altura de la cabeza de un jinete.
  ...([0, 1] as const).map((v) => [`cartel-${v}`, () => sacar((m) => {
    m.hueso(FIERRO, [0, 0, 36], [0, 11, 36], 0.8);
    m.hueso(FIERRO, [0, 0, 29], [0, 7, 36], 0.6);
    m.caja(madera(0, 2), [-0.8, 2, 23], [0.8, 11, 34]);
    const fondo = v ? P.azul : P.rojoSombra;
    m.caja(liso(fondo, fondo), [0.8, 3, 24], [1.4, 10, 33]);
    m.elipsoide(liso(P.flor, P.flor), [1.6, 6.5, 28.5], v ? [0.5, 2.6, 2.6] : [0.5, 1.4, 3.6]);
  })] as const),
  // El toldo de lona a rayas sobre una ventana o un mostrador.
  ...([0, 1] as const).map((v) => [`toldo-${v}`, () => sacar((m) => {
    const raya: Material = { rampa: deTono({ nombre: '', base: P.cal, sombra: P.calSombra, luz: P.hueso }).rampa, textura: ({ p }) => (Math.floor((p[0] + 40) / 5) & 1 ? (v ? P.aguaHonda : P.rojo) : 0) };
    m.convexo(raya, [{ n: [0, -1, 0], p: [0, 0, 0] }, { n: [0, 1, 0], p: [0, 11, 0] }, { n: [-1, 0, 0], p: [-16, 0, 0] }, { n: [1, 0, 0], p: [16, 0, 0] }, { n: [0, 6, 11], p: [0, 0, 40] }, { n: [0, -6, -11], p: [0, 0, 38] }], [0, 0, 0], { c: [0, 5, 37], r: 22 });
    for (let x = -14; x <= 12; x += 5) m.caja(liso(v ? P.aguaHonda : P.rojo, v ? P.agua : P.rojoLuz), [x, 10, 30], [x + 3, 11, 33]);
    for (const x of [-15.4, 15.4]) m.hueso(FIERRO, [x, 0, 30], [x, 10.5, 33], 0.6);
  })] as const),
  // La red tendida a secar, con sus corchos.
  ['red', () => sacar((m) => {
    for (const x of [-18, 18]) m.hueso(madera(2, 2), [x, -3, 0], [x, -3, 22], 1.2);
    m.hueso(SOGA, [-18, -3, 21], [18, -3, 21], 0.6);
    const malla: Material = { rampa: SOGA.rampa, hueco: ({ p }) => { const a = Math.floor(p[0] + p[2] + 200), b = Math.floor(p[0] - p[2] + 200); return a % 5 !== 0 && b % 5 !== 0; } };
    m.convexo(malla, [{ n: [0, -1, 0], p: [0, -3.4, 0] }, { n: [0, 1, 0], p: [0, -2.6, 0] }, { n: [-1, 0, 0], p: [-17, 0, 0] }, { n: [1, 0, 0], p: [17, 0, 0] }, { n: [0, 0, 1], p: [0, 0, 20.5] }, { n: [2, 0, -17], p: [0, 0, 4] }, { n: [-2, 0, -17], p: [0, 0, 4] }], [0, 0, 0], { c: [0, -3, 11], r: 22 });
    for (let x = -14; x <= 14; x += 7) m.elipsoide(liso(P.tierraSombra, P.tierra, P.tierraLuz), [x, -2.4, 6 + Math.abs(x) * 0.12], [1.5, 1.2, 1.5]);
  })],
  ['cabos', () => sacar((m) => { rollo(m, -6, -4, 0, 6); rollo(m, 6, -3, 0, 4.6); m.tronco(madera(2, 2), [12, -6, 0], 2, 1.7, 9, 8); })],
  ['boyas', () => sacar((m) => {
    for (const [x, y] of [[-6, -5], [3, -2]] as const) {
      // Rojas con la faja blanca, atadas con su cabo.
      m.elipsoide({ rampa: [P.rojoSombra, P.rojoSombra, P.rojo, P.rojoLuz], textura: ({ p }) => (p[2] > 2.6 && p[2] < 4.6 ? P.calSombra : 0) }, [x, y, 3.6], [3.4, 3.4, 3.8]);
      m.tronco(SOGA, [x, y, 7], 1, 1, 2, 7);
    }
    m.hueso(SOGA, [-6, -5, 8.6], [3, -2, 8.6], 0.5);
  })],
  ['maderas', () => sacar((m) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 3 - (j >> 1); i++) m.caja(madera(0, 2 + ((i + j) % 4)), [-16 + j * 2 + (i % 2), -12 + i * 4, j * 2.4], [14 - j + (i % 2) * 2, -9 + i * 4, j * 2.4 + 2]); })],
  ['ancla', () => sacar((m) => {
    m.hueso(FIERRO, [0, -2, 1], [0, -8, 16], 1.4);
    m.hueso(FIERRO, [-5, -7, 13], [5, -7, 13], 1);
    m.hueso(FIERRO, [0, -2, 1.4], [-8, -3, 3], 1.5, 1); m.hueso(FIERRO, [0, -2, 1.4], [8, -3, 3], 1.5, 1);
    m.hueso(FIERRO, [-8, -3, 3], [-9.5, -4, 7], 1.2, 0.5); m.hueso(FIERRO, [8, -3, 3], [9.5, -4, 7], 1.2, 0.5);
  })],
];
