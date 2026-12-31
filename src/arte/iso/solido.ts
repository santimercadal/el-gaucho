/**
 * El modelador isométrico: cada cosa se describe con volúmenes y de acá salen los píxeles, siempre con la misma
 * luz, las mismas rampas de la paleta y el mismo contorno. Puro: sirve en Node y en el navegador.
 *
 * Mundo: x al este, y al sur, z para arriba. En pantalla, u = x − y; v = (x + y) / 2 − z · ALZA.
 * Un píxel de suelo del mundo ocupa un píxel de pantalla: las distancias del juego no cambian.
 */
import { Lienzo, SOMBRA } from '../lienzo.ts';
import { P } from '../paleta.ts';

export type V3 = readonly [number, number, number];
/** Lo que sube en pantalla cada unidad de alto, con la cámara a 30°. */
export const ALZA = Math.sqrt(1.5);
export const aPantalla = (x: number, y: number, z = 0): { u: number; v: number } => ({ u: x - y, v: (x + y) / 2 - z * ALZA });
export const aMundo = (u: number, v: number): { x: number; y: number } => ({ x: v + u / 2, y: v - u / 2 });

const punto3 = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const resta = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const uno = (a: V3): V3 => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
/** Hacia adentro de la pantalla. */
const MIRA: V3 = uno([-1, -1, -1 / ALZA]);
/** De dónde viene el sol: de arriba, a la izquierda. Las sombras caen a la derecha. */
export const SOL: V3 = uno([-0.45, 0.34, 0.85]);

/** De lo más oscuro a lo más claro. */
export type Rampa = readonly number[];
/** Dónde pegó el rayo, en las medidas propias de la pieza, para la textura. */
export type Toque = { p: V3; n: V3; u: number; v: number };
export type Material = {
  rampa: Rampa;
  /** Suma o resta escalones de la rampa, o devuelve un color entero si pasa de 0xffffff. */
  textura?: (t: Toque) => number;
  /** Donde da verdadero se ve lo de atrás: rejas, calados, siluetas en chapa. Solo para piezas finas. */
  hueco?: (t: { p: V3; n: V3 }) => boolean;
  /** Alumbra solo: ni sol ni sombra. */ brilla?: boolean;
  /** No lleva raya interior contra lo que tiene al lado. */ blando?: boolean;
};
type Corte = { t: number; n: V3 };
type Pieza = { mat: Material; grupo: number; toca: (o: V3, d: V3) => Corte | null; /** A las medidas de la pieza. */ propio: (p: V3) => V3; propioN: (n: V3) => V3; sombra: boolean;
  /** La bola que la encierra, y la misma en pantalla: lo que cae afuera ni se prueba. */ c: V3; r: number; u: number; v: number; ru: number };

/** Una posición: gira en el plano, inclina y corre. Las piezas se arman adentro. */
export type Pose = { readonly en: (p: V3) => V3; readonly giro: (n: V3) => V3; readonly deshace: (p: V3) => V3; readonly deshaceN: (n: V3) => V3 };
const IGUAL: Pose = { en: (p) => p, giro: (n) => n, deshace: (p) => p, deshaceN: (n) => n };
type Matriz = readonly [V3, V3, V3];
const porM = (m: Matriz, p: V3): V3 => [punto3(m[0], p), punto3(m[1], p), punto3(m[2], p)];
const vuelta = (m: Matriz): Matriz => [[m[0][0], m[1][0], m[2][0]], [m[0][1], m[1][1], m[2][1]], [m[0][2], m[1][2], m[2][2]]];
const mult = (a: Matriz, b: Matriz): Matriz => { const c = vuelta(b); return a.map((f) => [punto3(f, c[0]), punto3(f, c[1]), punto3(f, c[2])] as V3) as unknown as Matriz; };
/** yaw: vuelta en el plano. cabeceo: levanta lo de adelante (x). rolido: vuelca de costado. */
export function matriz(yaw: number, cabeceo = 0, rolido = 0): Matriz {
  const [cy, sy, cc, sc, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(cabeceo), Math.sin(cabeceo), Math.cos(rolido), Math.sin(rolido)];
  return mult(mult([[cy, -sy, 0], [sy, cy, 0], [0, 0, 1]], [[cc, 0, -sc], [0, 1, 0], [sc, 0, cc]]), [[1, 0, 0], [0, cr, -sr], [0, sr, cr]]);
}

/** Un dibujo y dónde apoya en el suelo. */
export type Cuadro = { l: Lienzo; ox: number; oy: number };
type Marca = { p: V3; n: V3; color: number; alto: number; desde: number };

export class Modelo {
  private piezas: Pieza[] = [];
  private marcas: Marca[] = [];
  private pose: Pose = IGUAL;
  private grupo = 0;

  /** Todo lo que se arme adentro queda en esa posición, sobre la de afuera. */
  en(p: V3, m: Matriz, hacer: () => void): this {
    const antes = this.pose;
    const t = vuelta(m);
    this.pose = {
      en: (q) => { const r = porM(m, q); return antes.en([r[0] + p[0], r[1] + p[1], r[2] + p[2]]); },
      giro: (n) => antes.giro(porM(m, n)),
      deshace: (q) => porM(t, resta(antes.deshace(q), p)),
      deshaceN: (n) => porM(t, antes.deshaceN(n)),
    };
    hacer();
    this.pose = antes;
    return this;
  }
  /** Las piezas de un mismo grupo no se separan con raya. */
  juntas(hacer: () => void): this {
    const antes = this.grupo;
    this.grupo = this.piezas.length + 1;
    hacer();
    this.grupo = antes;
    return this;
  }
  /** bola: centro y radio que encierran la pieza, en las medidas de afuera. */
  private sumar(mat: Material, toca: Pieza['toca'], centro: V3 = [0, 0, 0], sombra = true, bola: { c: V3; r: number } = { c: [0, 0, 0], r: Infinity }): this {
    const { pose } = this;
    const e = aPantalla(...(bola.c as [number, number, number])), { hueco } = mat;
    const entero = toca;
    if (hueco) toca = (o, d) => {
      const k = entero(o, d);
      return k && hueco({ p: resta(pose.deshace([o[0] + d[0] * k.t, o[1] + d[1] * k.t, o[2] + d[2] * k.t]), centro), n: pose.deshaceN(k.n) }) ? null : k;
    };
    this.piezas.push({ mat, toca, sombra, c: bola.c, r: bola.r + 0.01, u: e.u, v: e.v, ru: bola.r * Math.SQRT2 + 1, grupo: this.grupo || this.piezas.length + 1, propio: (p) => resta(pose.deshace(p), centro), propioN: pose.deshaceN });
    return this;
  }
  elipsoide(mat: Material, c: V3, r: V3, sombra = true): this {
    const { pose } = this;
    return this.sumar(mat, (o0, d0) => {
      const o = resta(pose.deshace(o0), c), d = pose.deshaceN(d0);
      const a: V3 = [o[0] / r[0], o[1] / r[1], o[2] / r[2]], b: V3 = [d[0] / r[0], d[1] / r[1], d[2] / r[2]];
      const A = punto3(b, b), B = punto3(a, b), D = B * B - A * (punto3(a, a) - 1);
      if (D < 0) return null;
      const t = (-B - Math.sqrt(D)) / A;
      return { t, n: pose.giro(uno([(a[0] + b[0] * t) / r[0], (a[1] + b[1] * t) / r[1], (a[2] + b[2] * t) / r[2]])) };
    }, c, sombra, { c: pose.en(c), r: Math.max(...r) });
  }
  /** Un cuerpo de caras planas: cada cara, su normal y un punto. */
  convexo(mat: Material, caras: readonly { n: V3; p: V3 }[], centro: V3 = [0, 0, 0], bola?: { c: V3; r: number }): this {
    const planos = caras.map((q) => { const n = this.pose.giro(uno(q.n)); return { n, d: punto3(n, this.pose.en(q.p)) }; });
    return this.sumar(mat, (o, d) => {
      let entra = -Infinity, sale = Infinity, cual = -1;
      for (let i = 0; i < planos.length; i++) {
        const { n, d: k } = planos[i]!;
        const baja = punto3(n, d), falta = k - punto3(n, o);
        if (Math.abs(baja) < 1e-9) { if (falta < 0) return null; continue; }
        const t = falta / baja;
        if (baja < 0) { if (t > entra) { entra = t; cual = i; } } else if (t < sale) sale = t;
      }
      return cual >= 0 && entra < sale ? { t: entra, n: planos[cual]!.n } : null;
    }, centro, true, bola && { c: this.pose.en(bola.c), r: bola.r });
  }
  /** De una esquina a la otra. */
  caja(mat: Material, a: V3, b: V3): this {
    return this.convexo(mat, [{ n: [-1, 0, 0], p: a }, { n: [0, -1, 0], p: a }, { n: [0, 0, -1], p: a }, { n: [1, 0, 0], p: b }, { n: [0, 1, 0], p: b }, { n: [0, 0, 1], p: b }], a, { c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r: Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2 });
  }
  /** Tronco de n lados: radio abajo y arriba, y cuánto se achata a lo ancho. */
  tronco(mat: Material, c: V3, r0: number, r1: number, alto: number, lados = 10, chato = 1): this {
    const caras: { n: V3; p: V3 }[] = [{ n: [0, 0, -1], p: c }, { n: [0, 0, 1], p: [c[0], c[1], c[2] + alto] }];
    for (let i = 0; i < lados; i++) {
      const a = ((i + 0.5) * 2 * Math.PI) / lados;
      caras.push({ n: [Math.cos(a), Math.sin(a) / chato, (r0 - r1) / alto], p: [c[0] + Math.cos(a) * r0, c[1] + Math.sin(a) * r0 * chato, c[2]] });
    }
    // Las caras son planas: las esquinas quedan un poco más afuera que el radio.
    const ancho = (Math.max(r0, r1) * Math.max(1, chato)) / Math.cos(Math.PI / lados);
    return this.convexo(mat, caras, c, { c: [c[0], c[1], c[2] + alto / 2], r: Math.hypot(ancho, alto / 2) });
  }
  /** De un punto a otro, con el grosor de cada punta: brazos, patas, ramas. */
  hueso(mat: Material, a0: V3, b0: V3, ra: number, rb = ra): this {
    const a = this.pose.en(a0), b = this.pose.en(b0);
    const ba = resta(b, a), m0 = punto3(ba, ba), rr = ra - rb, d2 = m0 - rr * rr;
    return this.sumar(mat, (o, d) => {
      const oa = resta(o, a), ob = resta(o, b);
      const m1 = punto3(ba, oa), m2 = punto3(ba, d), m3 = punto3(d, oa), m5 = punto3(oa, oa), m6 = punto3(ob, d), m7 = punto3(ob, ob);
      const k2 = d2 - m2 * m2, k1 = d2 * m3 - m1 * m2 + m2 * rr * ra, k0 = d2 * m5 - m1 * m1 + m1 * rr * ra * 2 - m0 * ra * ra;
      const h = k1 * k1 - k0 * k2;
      if (h >= 0 && Math.abs(k2) > 1e-9) {
        const t = (-Math.sqrt(h) - k1) / k2, y = m1 - ra * rr + t * m2;
        if (y > 0 && y < d2) return { t, n: uno([0, 1, 2].map((i) => d2 * (oa[i]! + t * d[i]!) - ba[i]! * y) as unknown as V3) };
      }
      const h1 = m3 * m3 - m5 + ra * ra, h2 = m6 * m6 - m7 + rb * rb;
      let r: Corte | null = null;
      if (h1 > 0) { const t = -m3 - Math.sqrt(h1); r = { t, n: uno([0, 1, 2].map((i) => oa[i]! + t * d[i]!) as unknown as V3) }; }
      if (h2 > 0) { const t = -m6 - Math.sqrt(h2); if (!r || t < r.t) r = { t, n: uno([0, 1, 2].map((i) => ob[i]! + t * d[i]!) as unknown as V3) }; }
      return r;
    }, a0, Math.max(ra, rb) > 0.8, { c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r: Math.sqrt(m0) / 2 + Math.max(ra, rb) });
  }

  private pega(o: V3, d: V3, u: number, v: number, lista: readonly Pieza[]): { c: Corte; q: Pieza } | null {
    let mejor: { c: Corte; q: Pieza } | null = null;
    for (const q of lista) { const du = q.u - u, dv = q.v - v; if (du * du + dv * dv > q.ru * q.ru) continue; const c = q.toca(o, d); if (c && (!mejor || c.t < mejor.c.t)) mejor = { c, q }; }
    return mejor;
  }
  private tapado(p: V3, propia: Pieza | null): boolean {
    for (const q of this.piezas) {
      if (q === propia || !q.sombra) continue;
      const x = q.c[0] - p[0], y = q.c[1] - p[1], z = q.c[2] - p[2], a = x * SOL[0] + y * SOL[1] + z * SOL[2];
      if (x * x + y * y + z * z - a * a > q.r * q.r || a < -q.r) continue;
      const c = q.toca(p, SOL); if (c && c.t > 0.6) return true;
    }
    return false;
  }

  /** Un punto que se pinta al final, como un ojo: a este tamaño un volumen no alcanza. n: para dónde mira; desde: cuánto tiene que dar a la cámara. */
  marca(color: number, p: V3, n: V3, alto = 1, desde = 0.35): this {
    this.marcas.push({ p: this.pose.en(p), n: this.pose.giro(n), color, alto, desde });
    return this;
  }
  /** Lo que ocupa en pantalla todo lo armado, con la sombra o sin ella. */
  medidas(sombra = false): { u0: number; v0: number; u1: number; v1: number } {
    const r = { u0: Infinity, v0: Infinity, u1: -Infinity, v1: -Infinity };
    const sumar = (u: number, v: number, ru: number, rv: number): void => { r.u0 = Math.min(r.u0, u - ru); r.v0 = Math.min(r.v0, v - rv); r.u1 = Math.max(r.u1, u + ru); r.v1 = Math.max(r.v1, v + rv); };
    for (const q of this.piezas) {
      sumar(q.u, q.v, q.ru, q.ru);
      const t = q.c[2] / SOL[2], e = aPantalla(q.c[0] - SOL[0] * t, q.c[1] - SOL[1] * t);
      if (sombra && q.sombra && q.c[2] > -q.r) sumar(e.u, e.v, q.ru * 1.25, q.ru);
    }
    return r;
  }
  /** El dibujo justo a la medida, con su apoyo. */
  retrato(o: { sombra?: boolean; propia?: boolean; contorno?: boolean; corte?: number } = {}): Cuadro {
    const r = this.medidas(o.sombra !== false);
    const ox = Math.ceil(-r.u0) + 1, oy = Math.ceil(-r.v0) + 1;
    return recortar({ l: this.dibujar(ox + Math.ceil(r.u1) + 1, oy + Math.ceil(r.v1) + 1, ox, oy, o), ox, oy });
  }
  /** El dibujo en un lienzo de an × al, con el origen del modelo en (ox, oy). corte: lo de más abajo queda bajo el agua. */
  dibujar(an: number, al: number, ox: number, oy: number, { sombra = true, propia = true, contorno = true, corte = -Infinity }: { sombra?: boolean; propia?: boolean; contorno?: boolean; corte?: number } = {}): Lienzo {
    const l = new Lienzo(an, al);
    const hondo = new Float64Array(an * al).fill(Infinity), de = new Int32Array(an * al), ramp: (Rampa | null)[] = new Array(an * al).fill(null), blando = new Uint8Array(an * al);
    const LEJOS = 400;
    for (let y = 0; y < al; y++) {
      const fila = this.piezas.filter((q) => Math.abs(q.v - (y + 0.5 - oy)) <= q.ru);
      if (fila.length) for (let x = 0; x < an; x++) {
      const u = x + 0.5 - ox, v = y + 0.5 - oy, s = aMundo(u, v);
      const o: V3 = [s.x - MIRA[0] * LEJOS, s.y - MIRA[1] * LEJOS, -MIRA[2] * LEJOS];
      const g = this.pega(o, MIRA, u, v, fila);
      if (!g) continue;
      const i = y * an + x, { c, q } = g;
      const p: V3 = [o[0] + MIRA[0] * c.t, o[1] + MIRA[1] * c.t, o[2] + MIRA[2] * c.t];
      if (p[2] < corte) continue;
      hondo[i] = c.t; de[i] = q.grupo; ramp[i] = q.mat.rampa; blando[i] = q.mat.blando ? 1 : 0;
      const { rampa } = q.mat;
      const tex = q.mat.textura?.({ p: q.propio(p), n: q.propioN(c.n), u: x, v: y }) ?? 0;
      if (tex > 0xffffff) { l.px[i] = tex; continue; }
      // Media luz: lo que mira a la cámara queda en el color de la pieza, no en la sombra.
      let luz = 0.5 + 0.5 * punto3(c.n, SOL);
      if (propia && !q.mat.brilla && this.tapado(p, q)) luz = Math.min(luz, 0.3);
      const k = q.mat.brilla ? rampa.length - 1 : Math.floor(luz * rampa.length);
      l.px[i] = rampa[Math.max(0, Math.min(rampa.length - 1, k + Math.round(tex)))]!;
      }
    }
    // Rayas de adentro: donde una pieza tapa a otra, la de atrás se oscurece.
    if (contorno) {
      const raya: [number, number][] = [];
      for (let y = 0; y < al; y++) for (let x = 0; x < an; x++) {
        const i = y * an + x;
        if (!de[i]) continue;
        for (const j of [i - 1, i + 1, i - an, i + an]) {
          if (j < 0 || j >= an * al || !de[j] || de[j] === de[i] || (blando[i] && blando[j])) continue;
          if (hondo[i]! - hondo[j]! > 1.6) { raya.push([i, ramp[i]![0]!]); break; }
        }
      }
      for (const [i, q] of raya) l.px[i] = q;
      l.contorno(P.linea);
    }
    for (const { p, n, color, alto, desde } of this.marcas) {
      if (n[0] + n[1] < desde) continue;
      const e = aPantalla(p[0], p[1], p[2]), x = Math.floor(ox + e.u), y = Math.floor(oy + e.v), i = y * an + x;
      // Algo se puso adelante: un ala, un arma.
      if (x < 0 || y < 0 || x >= an || y >= al || !de[i] || hondo[i]! < LEJOS + punto3(p, MIRA) - 2.5 - punto3([aMundo(e.u, e.v).x, aMundo(e.u, e.v).y, 0], MIRA)) continue;
      for (let j = 0; j < alto; j++) l.punto(x, y + j, color);
    }
    if (sombra) for (let y = 0; y < al; y++) for (let x = 0; x < an; x++) {
      const i = y * an + x;
      if (l.px[i]) continue;
      const s = aMundo(x + 0.5 - ox, y + 0.5 - oy);
      if (this.tapado([s.x, s.y, 0], null)) l.px[i] = SOMBRA;
    }
    return l;
  }
}

/** Saca lo vacío de los bordes y corre el apoyo. */
export function recortar({ l, ox, oy }: Cuadro): Cuadro {
  let x0 = l.an, y0 = l.al, x1 = -1, y1 = -1;
  for (let y = 0; y < l.al; y++) for (let x = 0; x < l.an; x++) if (l.px[y * l.an + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return { l: new Lienzo(1, 1), ox: 0, oy: 0 };
  const r = new Lienzo(x1 - x0 + 1, y1 - y0 + 1);
  for (let y = 0; y < r.al; y++) r.px.set(l.px.subarray((y + y0) * l.an + x0, (y + y0) * l.an + x1 + 1), y * r.an);
  return { l: r, ox: ox - x0, oy: oy - y0 };
}
