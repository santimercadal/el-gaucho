/**
 * Del mundo a la pantalla: dónde cae cada punto, para dónde mira cada uno y qué tapa a qué. Sin Phaser.
 * La simulación sigue en sus coordenadas de siempre, x al este e y al sur; acá se la mira desde el sudeste.
 */
import { ALZA, aMundo } from '../arte/iso/solido.ts';
import type { Punto } from '../sim/pais.ts';

type Mirada = { vista: 'frente' | 'espalda' | 'costado'; espejo: boolean };
export type Vista = { x: number; y: number; an: number; al: number };

/** El píxel donde cae un punto del suelo. alto: cuánto está levantado. */
export const enPantalla = (p: Punto, alto = 0): Punto => ({ x: Math.round(p.x - p.y), y: Math.round((p.x + p.y) / 2 - alto * ALZA) });
export const enMundo = (p: Punto): Punto => aMundo(p.x, p.y);
/** Las teclas van con la pantalla: arriba sube. */
export const andarDe = (d: Punto): Punto => ({ x: d.y + d.x, y: d.y - d.x });
/** Un corrimiento medido en el cuerpo de alguien (adelante, a la derecha, arriba), en píxeles de pantalla. */
export function delCuerpo(rumbo: number, adelante: number, derecha: number, alto: number): Punto {
  const a = (rumbo * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a);
  return enPantalla({ x: adelante * c - derecha * s, y: adelante * s + derecha * c }, alto);
}

// ───────────────────────── Rumbos ─────────────────────────

export const rumboHacia = (dx: number, dy: number): number => (Math.round((Math.atan2(dy, dx) * 4) / Math.PI) + 8) % 8;
/** La simulación mira para cuatro lados. */
export const rumboDe = (m: Mirada): number => (m.vista === 'costado' ? (m.espejo ? 4 : 0) : m.vista === 'frente' ? 2 : 6);
const lejosDe = (a: number, b: number): number => Math.min((a - b + 8) % 8, (b - a + 8) % 8);

/** Para dónde mira cada uno: hacia donde anduvo; quieto, como quedó, salvo que la simulación lo haya dado vuelta. */
export class Rumbos {
  private de = new Map<string, { x: number; y: number; rumbo: number; tic: number }>();
  private tic = 0;

  /** Una vez por cuadro: olvida a los que ya no están. */
  correr(): void {
    this.tic++;
    if (this.tic % 600 === 0) for (const [k, q] of this.de) if (q.tic < this.tic - 600) this.de.delete(k);
  }
  seguir(clave: string, pos: Punto, mirada: Mirada): number {
    const pide = rumboDe(mirada);
    let q = this.de.get(clave);
    if (!q) this.de.set(clave, (q = { x: pos.x, y: pos.y, rumbo: pide, tic: this.tic }));
    q.tic = this.tic;
    const dx = pos.x - q.x, dy = pos.y - q.y, d = Math.hypot(dx, dy);
    if (d > 40) { q.x = pos.x; q.y = pos.y; q.rumbo = pide; } else if (d >= 1.2) {
      const va = rumboHacia(dx, dy);
      // Si camina para atrás o lo empujan, manda la mirada.
      q.rumbo = lejosDe(va, pide) <= 1 ? va : pide;
      q.x = pos.x; q.y = pos.y;
    } else if (lejosDe(q.rumbo, pide) > 1) q.rumbo = pide;
    return q.rumbo;
  }
  /** Los animales que la simulación solo da vuelta de costado: andando van para donde van. */
  seguirLado(clave: string, pos: Punto, espejo: boolean): number {
    const pide = espejo ? 4 : 0;
    let q = this.de.get(clave);
    if (!q) this.de.set(clave, (q = { x: pos.x, y: pos.y, rumbo: pide, tic: this.tic }));
    q.tic = this.tic;
    const dx = pos.x - q.x, dy = pos.y - q.y, d = Math.hypot(dx, dy);
    if (d > 40) { q.x = pos.x; q.y = pos.y; q.rumbo = pide; } else if (d >= 1.2) { q.rumbo = rumboHacia(dx, dy); q.x = pos.x; q.y = pos.y; } else if (lejosDe(q.rumbo, pide) > 2) q.rumbo = pide;
    return q.rumbo;
  }
  ver(clave: string): number {
    return this.de.get(clave)?.rumbo ?? 0;
  }
}
export const rumbos = new Rumbos();

// ───────────────────────── Qué tapa a qué ─────────────────────────

/**
 * Lo chico se ordena por un punto: más abajo en pantalla, más adelante. Con algo ancho eso falla en las puntas, así que
 * cada cosa grande guarda su planta y lo chico se corrige contra ella.
 * cuerpo: una caja; adentro queda detrás. abierto: adentro queda adelante (una enramada). fondo: solo las paredes de atrás.
 */
export type Cajon = { x0: number; y0: number; x1: number; y1: number; clase: 'cuerpo' | 'abierto' | 'fondo'; poner: (hondo: number) => void };
type Puesto = Cajon & { base: number; d: number };
const CELDA = 256;
/** Hasta dónde asoma el dibujo de quien está al lado. */
const AIRE = 44;
const GRUESO = 8;

const delante = (c: Cajon, x: number, y: number): boolean =>
  c.clase === 'fondo' ? (y >= c.y1 || x >= c.x0 + GRUESO) && (x >= c.x1 || y >= c.y0 + GRUESO)
    : y >= c.y1 || x >= c.x1 || (c.clase === 'abierto' && y > c.y0 && x > c.x0);

export class Hondura {
  private cajones = new Map<string, Puesto>();
  private celdas = new Map<string, Puesto[]>();
  private sucio = false;
  /** Cambia cada vez que se reordena: lo que está quieto tiene que volver a preguntar. */
  version = 0;

  registrar(clave: string, c: Cajon): void {
    // El fondo de una casa va antes que todo lo que haya adentro.
    const base = c.clase === 'fondo' ? c.x0 + c.y0 : (c.x0 + c.x1 + c.y0 + c.y1) / 2;
    this.cajones.set(clave, { ...c, base, d: base });
    this.sucio = true;
  }
  sacar(clave: string): void {
    if (this.cajones.delete(clave)) this.sucio = true;
  }
  vaciar(): void {
    this.cajones.clear();
    this.sucio = true;
  }

  /** Reordena lo grande, si cambió algo. */
  ordenar(): void {
    if (!this.sucio) return;
    this.sucio = false;
    this.version++;
    const l = [...this.cajones.values()].sort((a, b) => a.base - b.base);
    const antes: [Puesto, Puesto][] = [];
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      const a = l[i]!, b = l[j]!;
      if (a.x0 > b.x1 + 300 || b.x0 > a.x1 + 300 || a.y0 > b.y1 + 300 || b.y0 > a.y1 + 300) continue;
      const mismo = a.x0 === b.x0 && a.y1 === b.y1 && a.clase !== b.clase;
      const ab = mismo ? a.clase === 'fondo' : a.y1 <= b.y0 + 1 || a.x1 <= b.x0 + 1, ba = mismo ? b.clase === 'fondo' : b.y1 <= a.y0 + 1 || b.x1 <= a.x0 + 1;
      // Si vale de los dos lados están uno a cada costado y no se tapan.
      if (ab !== ba) antes.push(ab ? [a, b] : [b, a]);
    }
    for (const c of l) c.d = c.base;
    for (let v = 0, cambio = true; cambio && v < 12; v++) {
      cambio = false;
      for (const [a, b] of antes) if (b.d < a.d + 4) { b.d = a.d + 4; cambio = true; }
    }
    this.celdas.clear();
    for (const c of l) {
      const m = Math.max(c.x1 - c.x0, c.y1 - c.y0) + AIRE;
      for (let j = Math.floor((c.y0 - m) / CELDA); j <= Math.floor((c.y1 + m) / CELDA); j++) for (let i = Math.floor((c.x0 - m) / CELDA); i <= Math.floor((c.x1 + m) / CELDA); i++) {
        const k = `${i},${j}`;
        (this.celdas.get(k) ?? this.celdas.set(k, []).get(k)!).push(c);
      }
      c.poner(c.d);
    }
  }

  /** La profundidad de algo chico apoyado ahí. Los agregados le suman o le restan menos de medio punto. */
  en(p: Punto): number {
    let d = p.x + p.y;
    for (const c of this.celdas.get(`${Math.floor(p.x / CELDA)},${Math.floor(p.y / CELDA)}`) ?? []) {
      if (p.x < c.x0 - AIRE || p.y < c.y0 - AIRE) continue;
      const falta = p.x + p.y - c.d;
      if (delante(c, p.x, p.y)) { if (d <= c.d + 1) d = c.d + 1 + falta * 0.0004; } else if (d >= c.d - 1) d = c.d - 1 + falta * 0.0004;
    }
    return d;
  }
}
export const hondura = new Hondura();
export const hondo = (p: Punto): number => hondura.en(p);

/** Si algo parado ahí asoma en la pantalla. */
export function seVe(v: Vista, p: Punto, medio: number, alto: number): boolean {
  const e = enPantalla(p);
  return e.x + medio > v.x && e.x - medio < v.x + v.an && e.y + medio / 2 > v.y && e.y - alto < v.y + v.al;
}
/** Las filas de píxeles que pinta un rectángulo del suelo. */
export function filasDe(c: { x0: number; y0: number; x1: number; y1: number }, fila: (x: number, y: number, an: number) => void): void {
  for (let y = Math.ceil((c.x0 + c.y0) / 2); y < Math.ceil((c.x1 + c.y1) / 2); y++) {
    const m = y + 0.5, a = Math.ceil(Math.max(2 * (c.x0 - m), 2 * (m - c.y1)) - 0.5), b = Math.ceil(Math.min(2 * (c.x1 - m), 2 * (m - c.y0)) - 0.5);
    if (b > a) fila(a, y, b - a);
  }
}
/** El borde de ese rectángulo: lo que la fila de arriba o la de abajo no cubren, y las puntas. */
export function bordeDe(c: { x0: number; y0: number; x1: number; y1: number }, tramo: (x: number, y: number, an: number) => void): void {
  const filas: [x: number, y: number, fin: number][] = [];
  filasDe(c, (x, y, an) => { filas.push([x, y, x + an]); });
  filas.forEach(([x, y, fin], i) => {
    const antes = filas[i - 1], sigue = filas[i + 1];
    const a = Math.max(x + 1, antes?.[0] ?? fin, sigue?.[0] ?? fin), b = Math.min(fin - 1, antes?.[2] ?? x, sigue?.[2] ?? x);
    if (a >= b) tramo(x, y, fin - x);
    else { tramo(x, y, a - x); tramo(b, y, fin - b); }
  });
}
