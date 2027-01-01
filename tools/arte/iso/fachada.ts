/**
 * Los edificios: la fachada se dibuja de frente, con todo su detalle, y acá se proyecta sobre el volumen. Un píxel de
 * fachada es un píxel de pantalla, corrido medio píxel por columna: por eso queda nítida.
 */
import { azar, ruido, type Lienzo } from '../../../src/arte/lienzo.ts';
import { P } from '../../../src/arte/paleta.ts';
import { ALZA, type Cuadro, type Material, type Modelo, type V3 } from '../../../src/arte/iso/solido.ts';
import { liso } from '../../../src/arte/iso/telas.ts';

export type { Cuadro };
export const entre = (k: number, s: number, a: number, b: number): number => a + azar(k, s, 977) * (b - a);
export const cuadro = (hacer: (m: Modelo) => void, m: Modelo): Cuadro => { hacer(m); return m.retrato(); };

export const CAL = liso(P.calHonda, P.calSombra, P.cal, P.hueso);
export const PIEDRA_CLARA = liso(P.piedraSombra, P.piedra, P.piedraLuz, P.piedraLuz);
export const OCRE = liso(P.tierraSombra, P.tierra, P.tierraLuz, P.tierraLuz);
export const FIERRO = liso(P.linea, P.linea, P.lineaSuave, P.piedraSombra);

/** Lo que mira al este queda a contraluz: cada color, uno más abajo. */
const OSCURO = new Map<number, number>([
  [P.hueso, P.calSombra], [P.cal, P.calSombra], [P.calSombra, P.calHonda], [P.calHonda, P.tierraHonda], [P.tierraLuz, P.tierra], [P.tierra, P.tierraSombra], [P.tierraSombra, P.tierraHonda], [P.tierraHonda, P.maderaHonda],
  [P.piedraLuz, P.piedra], [P.piedra, P.piedraSombra], [P.piedraSombra, P.lineaSuave], [P.maderaLuz, P.madera], [P.madera, P.maderaSombra], [P.maderaSombra, P.maderaHonda], [P.maderaHonda, P.linea],
  [P.tejaLuz, P.teja], [P.teja, P.tejaSombra], [P.tejaSombra, P.maderaHonda], [P.pajaLuz, P.paja], [P.paja, P.pajaSombra], [P.pajaSombra, P.pajaHonda], [P.rosado, P.tejaLuz], [P.espuma, P.aguaLuz], [P.aguaLuz, P.agua],
  [P.agua, P.aguaHonda], [P.aguaHonda, P.azul], [P.arenaLuz, P.arena], [P.arena, P.arenaSombra], [P.arenaSombra, P.tierraSombra], [P.rojo, P.rojoSombra], [P.hojaLuz, P.hoja], [P.hoja, P.hojaSombra], [P.hojaSombra, P.hojaHonda],
  [P.fuegoLuz, P.fuego], [P.flor, P.paja], [P.lineaSuave, P.linea],
]);
export const oscuro = (q: number): number => OSCURO.get(q) ?? q;

/** El dibujo de frente. x: la columna que cae en la x = 0 del mundo. y: la fila del suelo, la primera que ya no es pared. */
export type Frente = { l: Lienzo; x: number; y: number };
/** Una ventana (o lo que sea) copiada del frente al costado: su recorte y a cuánto de la esquina va. */
export type Copia = { de: readonly [x0: number, y0: number, x1: number, y1: number]; a: number };
type Lado = { /** Columna de pared pelada, que se repite. */ limpia: number; copias?: readonly Copia[]; /** La altura del alero, para su sombra. */ alero?: number };

const CLARO = new Map<number, number>([[P.cal, P.hueso], [P.calSombra, P.cal], [P.tierra, P.tierraLuz]]);
/** Los revoques, que son lo único que se gasta: ni rejas ni postigos ni molduras de piedra. */
const REVOQUE: ReadonlySet<number> = new Set([P.cal, P.calSombra, P.hueso, P.tierra, P.tierraLuz]);
/**
 * Los años sobre una pared: la humedad que sube del suelo, los chorreados que bajan de la cornisa y algún
 * desconchado con el ladrillo a la vista. a: a lo largo de la pared; z: la altura. Cada casa, los suyos.
 */
function gastado(q: number, a: number, z: number, semilla: number, alero = 0): number {
  if (!REVOQUE.has(q)) return q;
  const x = Math.floor(a), h = Math.floor(z * ALZA);
  // La sombra que hace el alero.
  const bajo = alero ? Math.floor(alero * ALZA) - h : 99;
  if (bajo >= 0 && (bajo < 4 || (bajo < 6 && (x + h) & 1))) return oscuro(q);
  // El sol pega desparejo: paños más claros, de borde roto.
  if (ruido(x, h * 2.2, 21, semilla + 990) + (azar(x >> 1, h >> 1, 991) - 0.5) * 0.14 > 0.66) q = CLARO.get(q) ?? q;
  const tramo = Math.floor(x / 9), f = x / 9 - tramo;
  const sube = 2 + (azar(tramo, semilla, 981) * (1 - f) + azar(tramo + 1, semilla, 981) * f) * 9;
  if (h < sube - 1 || (h < sube && (x + h) & 1)) return oscuro(q);
  const cx = Math.floor(x / 31), cz = Math.floor(h / 23);
  if (azar(cx, cz * 7 + semilla, 982) < 0.13) {
    const i = x - cx * 31 - 8 - Math.floor(azar(cx, cz, 983) * 12), j = h - cz * 23 - 7 - Math.floor(azar(cx, cz, 984) * 8);
    const d = Math.hypot(i / 7, j / 4.5) + (azar(x >> 1, h >> 1, 985) - 0.5) * 0.5;
    if (d < 1) return h % 4 === 0 || (x + (Math.floor(h / 4) & 1) * 4) % 8 === 0 ? P.tierraSombra : P.teja;
    if (d < 1.3 && j > 0) return oscuro(q);
  }
  return q;
}
const leer = ({ l }: Frente, x: number, y: number): number => { const q = x < 0 || y < 0 || x >= l.an || y >= l.al ? 0 : l.px[y * l.an + x]!; return q >>> 24 === 255 ? q : 0; };
/** La fila de la fachada que cae a esa altura. */
const filaDe = (f: Frente, z: number): number => f.y - 1 - Math.floor(z * ALZA + 1e-6);
export const altoDe = (f: Frente, fila: number): number => (f.y - fila) / ALZA;

/** El material de un muro con su fachada al sur y su costado al este. Lo de arriba lleva la rampa. */
export function muro(f: Frente, lado: Lado, arriba: Material = CAL, corrido = 0): Material {
  return {
    rampa: arriba.rampa,
    textura: (t) => {
      const { p, n } = t, fila = filaDe(f, p[2]);
      const semilla = f.l.an + f.x;
      if (n[1] > 0.9) return gastado(leer(f, Math.floor(p[0] + 1e-6) + f.x, fila), p[0], p[2], semilla, lado.alero);
      if (n[0] > 0.9) {
        const k = Math.floor(corrido - p[1] + 1e-6);
        for (const { de: [x0, y0, x1, y1], a } of lado.copias ?? []) if (k >= a && k < a + x1 - x0 && fila >= y0 && fila < y1) { const q = leer(f, x0 + k - a, fila); if (q) return oscuro(q); }
        // Los filetes del dibujo no dan la vuelta: se toma el color de más arriba.
        let q = leer(f, lado.limpia, fila);
        for (let k = 1; q === P.linea && k < 6; k++) q = leer(f, lado.limpia, fila - k);
        return q ? oscuro(gastado(q, k + 500, p[2], semilla, lado.alero)) : 0;
      }
      return arriba.textura?.(t) ?? 0;
    },
  };
}

/** Un bloque con las medidas en el mundo de la pieza: la textura recibe el punto tal cual. */
export const bloque = (m: Modelo, mat: Material, a: V3, b: V3): Modelo =>
  m.convexo(mat, [{ n: [-1, 0, 0], p: a }, { n: [0, -1, 0], p: a }, { n: [0, 0, -1], p: a }, { n: [1, 0, 0], p: b }, { n: [0, 1, 0], p: b }, { n: [0, 0, 1], p: b }], [0, 0, 0], bolaDe(a, b));
export const bolaDe = (a: V3, b: V3): { c: V3; r: number } => ({ c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r: Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2 });
/** Un pedazo de la fachada que sobresale: columnas, balcones, carteles. En filas y columnas del dibujo. */
export function saliente(m: Modelo, f: Frente, [x0, y0, x1, y1]: readonly [number, number, number, number], vuelo: number, arriba: Material = CAL, desde = 0): void {
  bloque(m, muro(f, { limpia: x1 - 2 }, arriba), [x0 - f.x, desde - 1, altoDe(f, y1)], [x1 - f.x, desde + vuelo, altoDe(f, y0)]);
}
/** Una moldura todo alrededor. */
export const cornisa = (m: Modelo, mat: Material, x0: number, x1: number, y0: number, y1: number, z: number, alto: number, vuela = 1.6): void => { m.caja(mat, [x0 - vuela, y0 - vuela, z], [x1 + vuela, y1 + vuela, z + alto]); };

/** Tejas en hileras, con alguna quemada. alto: el de la cumbrera; largo: lo que mide cada hilera a lo alto. */
export const tejas = (alto: number, semilla: number, largo = 3.6): Material => ({
  rampa: [P.tejaSombra, P.tejaSombra, P.teja, P.teja, P.tejaLuz],
  textura: ({ p, n }) => {
    const a = Math.abs(n[1]) > Math.abs(n[0]) ? p[0] : p[1], baja = (alto - p[2]) / largo;
    if (n[2] < 0.15) return -1;
    const fila = Math.floor(baja), col = Math.floor((a + (fila & 1) * 2) / 4), en = a + (fila & 1) * 2 - col * 4;
    if (en < 1) return -2;
    // Paños con verdín, tejas corridas y de otras hornadas.
    const verdin = azar(Math.floor(a / 9), Math.floor(baja / 2), semilla + 2) < 0.04;
    if (verdin && azar(col, fila, semilla + 3) < 0.4) return P.tejaSombra;
    const otra = azar(col, fila, semilla + 1);
    if (otra < 0.07) return en >= 2 && en < 3 ? P.rosado : P.tejaLuz;
    const corrida = azar(col, fila, semilla + 4) < 0.05 ? 0.5 : 0.24;
    return (baja - fila < corrida ? -1 : 0) + (azar(col, fila, semilla) < 0.17 ? -1 : 0) + (en >= 2 && en < 3 ? 1 : 0);
  },
});
/** Techo a cuatro aguas con la cumbrera de este a oeste. z0: alero por abajo; zc: la cumbrera; cum: cuánto se mete en cada punta. */
export function cuatroAguas(m: Modelo, mat: Material, x0: number, x1: number, y0: number, y1: number, z0: number, zc: number, cum: number, grueso = 2.6): void {
  const z1 = z0 + grueso, my = (y0 + y1) / 2, h = zc - z1, fy = (y1 - y0) / 2;
  m.convexo(mat, [
    { n: [0, 0, -1], p: [0, 0, z0] }, { n: [1, 0, 0], p: [x1, 0, 0] }, { n: [-1, 0, 0], p: [x0, 0, 0] }, { n: [0, 1, 0], p: [0, y1, 0] }, { n: [0, -1, 0], p: [0, y0, 0] },
    { n: [0, h, fy], p: [0, y1, z1] }, { n: [0, -h, fy], p: [0, y0, z1] }, { n: [h, 0, cum], p: [x1, 0, z1] }, { n: [-h, 0, cum], p: [x0, 0, z1] },
  ], [0, 0, 0], bolaDe([x0, y0, z0], [x1, y1, zc]));
  if (x1 - x0 > cum * 2 + 2) m.juntas(() => m.hueso({ rampa: mat.rampa, textura: ({ p }) => (Math.floor(p[0] + 200) % 5 === 0 ? -1 : 1) }, [x0 + cum, my, zc - 0.5], [x1 - cum, my, zc - 0.5], 1.5));
}
/** A dos aguas, con la cumbrera de norte a sur: la punta da al frente. */
export function dosAguas(m: Modelo, mat: Material, x0: number, x1: number, y0: number, y1: number, z0: number, zc: number, grueso = 2.6): void {
  const cx = (x0 + x1) / 2, w = (x1 - x0) / 2, h = zc - z0;
  for (const s of [-1, 1]) {
    // Cada faldón es una losa inclinada.
    const n: V3 = [s * h, 0, w];
    m.convexo(mat, [{ n, p: [cx + s * w, 0, z0 + grueso] }, { n: [-n[0], 0, -n[2]], p: [cx + s * w, 0, z0] }, { n: [0, 1, 0], p: [0, y1, 0] }, { n: [0, -1, 0], p: [0, y0, 0] }, { n: [s, 0, 0], p: [cx + s * w, 0, 0] }, { n: [-s, 0, 0], p: [cx, 0, 0] }],
      [0, 0, 0], bolaDe([Math.min(cx, cx + s * w), y0, z0], [Math.max(cx, cx + s * w), y1, zc + grueso]));
  }
  m.hueso({ rampa: mat.rampa, textura: ({ p }) => (Math.floor(p[1] + 200) % 5 === 0 ? -1 : 1) }, [cx, y0 + 1, zc + grueso - 0.4], [cx, y1 - 1, zc + grueso - 0.4], 1.5);
}
/** El cuerpo que va debajo de un techo a dos aguas: la fachada llega hasta la punta. */
export function piñon(m: Modelo, mat: Material, x0: number, x1: number, y0: number, y1: number, zp: number, zc: number): void {
  const w = (x1 - x0) / 2, h = zc - zp;
  m.convexo(mat, [{ n: [0, 0, -1], p: [0, 0, 0] }, { n: [1, 0, 0], p: [x1, 0, 0] }, { n: [-1, 0, 0], p: [x0, 0, 0] }, { n: [0, 1, 0], p: [0, y1, 0] }, { n: [0, -1, 0], p: [0, y0, 0] }, { n: [h, 0, w], p: [x1, 0, zp] }, { n: [-h, 0, w], p: [x0, 0, zp] }],
    [0, 0, 0], bolaDe([x0, y0, 0], [x1, y1, zc]));
}
/** El piso de una azotea, de ladrillo. */
export const LADRILLO: Material = { rampa: [P.pajaHonda, P.pajaSombra, P.tierraSombra, P.tierra], textura: ({ p }) => { const f = Math.floor(p[1] / 4), a = p[0] + (f & 1) * 4; return p[1] - f * 4 < 1 || a - Math.floor(a / 8) * 8 < 1 ? -1 : azar(Math.floor(a / 8), f, 12) < 0.2 ? 1 : 0; } };
/** Azotea con su pretil y sus pilares con copete de teja. */
export function azotea(m: Modelo, mat: Material, x0: number, x1: number, y0: number, y1: number, z: number, pilares = 4, alto = 6): void {
  bloque(m, LADRILLO, [x0, y0, z - 1], [x1, y1, z + 0.6]);
  m.juntas(() => {
    m.caja(mat, [x0, y0, z], [x1, y0 + 3, z + alto]); m.caja(mat, [x0, y0, z], [x0 + 3, y1, z + alto]);
    m.caja(mat, [x0, y1 - 3, z], [x1, y1, z + alto]); m.caja(mat, [x1 - 3, y0, z], [x1, y1, z + alto]);
  });
  const uno = (x: number, y: number): void => { m.caja(mat, [x - 2.6, y - 2.6, z], [x + 2.6, y + 2.6, z + alto + 3]); m.caja(liso(P.tejaSombra, P.teja, P.teja, P.tejaLuz), [x - 3.2, y - 3.2, z + alto + 3], [x + 3.2, y + 3.2, z + alto + 4.4]); };
  for (let i = 0; i < pilares; i++) { const x = x0 + 2 + ((x1 - x0 - 4) * i) / (pilares - 1); uno(x, y1 - 2); }
  uno(x1 - 2, y0 + 2); uno(x0 + 2, y0 + 2);
}
export function chimenea(m: Modelo, mat: Material, x: number, y: number, z: number, alto = 11): void {
  m.caja(mat, [x - 4, y - 3.5, z], [x + 4, y + 3.5, z + alto]);
  m.caja(liso(P.linea, P.linea), [x - 2, y + 3, z + alto - 5], [x + 2, y + 3.7, z + alto - 2]);
  m.caja(liso(P.tejaSombra, P.teja, P.teja, P.tejaLuz), [x - 5, y - 4.5, z + alto], [x + 5, y + 4.5, z + alto + 2]);
}
export function cruz(m: Modelo, x: number, y: number, z: number, t = 1): void {
  const q = liso(P.maderaHonda, P.maderaSombra, P.madera, P.maderaLuz);
  m.juntas(() => { m.caja(q, [x - 1 * t, y - 1 * t, z], [x + 1 * t, y + 1 * t, z + 11 * t]); m.caja(q, [x - 4 * t, y - 1 * t, z + 5.6 * t], [x + 4 * t, y + 1 * t, z + 7.8 * t]); });
}
/** Media naranja de azulejos o de teja, con sus gajos. */
export function cupula(m: Modelo, x: number, y: number, z: number, r: number, alto: number, azulejo = true, gajos = 12): void {
  const a: Material = azulejo
    ? { rampa: [P.azul, P.azul, P.aguaHonda, P.agua, P.aguaLuz], textura: ({ p }) => { const g = ((Math.atan2(p[1], p[0]) / Math.PI + 1) * gajos) / 2, e = g - Math.floor(g); return e < 0.14 ? P.cal : Math.floor(p[2] / 3) * 3 + 0.8 > p[2] ? -1 : 0; } }
    : { rampa: [P.tejaSombra, P.tejaSombra, P.teja, P.tejaLuz], textura: ({ p }) => { const g = ((Math.atan2(p[1], p[0]) / Math.PI + 1) * gajos) / 2; return g - Math.floor(g) < 0.16 ? -1 : 0; } };
  m.elipsoide(a, [x, y, z], [r, r, alto]);
}
/** Un hueco con su campana, visto de frente o de costado: se pinta sobre el muro. */
export function campana(m: Modelo, x: number, y: number, z: number, cara: 'sur' | 'este', an = 7, al = 13): void {
  const hondo = liso(P.linea, P.linea, P.maderaHonda, P.maderaHonda), oro = liso(P.pajaHonda, P.pajaSombra, P.pajaLuz, P.flor);
  const d = 0.8, w = an / 2;
  m.caja(hondo, cara === 'sur' ? [x - w, y - 1, z] : [x - 1, y - w, z], cara === 'sur' ? [x + w, y + d, z + al] : [x + d, y + w, z + al]);
  const c: V3 = cara === 'sur' ? [x, y + 1.2, z + al * 0.32] : [x + 1.2, y, z + al * 0.32];
  m.juntas(() => { m.tronco(oro, c, 2.6, 1.6, 4.2, 9); m.elipsoide(oro, [c[0], c[1], c[2] + 4.2], [1.6, 1.6, 1.4]); });
}
