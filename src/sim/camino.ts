/** Camino por el mapa para las entidades: rejilla de 16 px y búsqueda a lo ancho, con tope de una búsqueda por cuadro. */
import { MUNDO_AL, MUNDO_AN, libre, type Punto } from './mapa.ts';

export type Choque = (x: number, y: number) => boolean;

/** La vaca es más ancha que una persona. */
export const libreVaca: Choque = (x, y) => libre(x - 9, y) && libre(x, y) && libre(x + 9, y);

const LADO = 16;
const AN = Math.ceil(MUNDO_AN / LADO);
const AL = Math.ceil(MUNDO_AL / LADO);
const VECINAS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const;
const centro = (c: number): Punto => ({ x: (c % AN) * LADO + 8, y: Math.floor(c / AN) * LADO + 8 });

/** ¿Se puede ir derecho? Prueba cada 4 px. */
export function derecho(a: Punto, b: Punto, esLibre: Choque = libre): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4);
  for (let i = 1; i <= n; i++) if (!esLibre(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false;
  return true;
}

type Rejilla = { salidas: Int16Array };
const rejillas = new WeakMap<Choque, Rejilla>();

/** Rejilla para un choque que parte de otro fijo: copia lo ya calculado y después se le olvidan las celdas que cambian. */
export function rejillaPropia(nuevo: Choque, base: typeof libre | Choque): void {
  rejillas.set(nuevo, { salidas: rejillaDe(base as Choque).salidas.slice() });
}
/** Borra lo calculado cerca de un punto. */
export function olvidarCeldas(esLibre: Choque, p: Punto, radio: number): void {
  const r = rejillaDe(esLibre);
  const lejos = radio + LADO * 1.5;
  for (let y = Math.max(0, Math.floor((p.y - lejos) / LADO)); y <= Math.min(AL - 1, Math.floor((p.y + lejos) / LADO)); y++)
    for (let x = Math.max(0, Math.floor((p.x - lejos) / LADO)); x <= Math.min(AN - 1, Math.floor((p.x + lejos) / LADO)); x++) r.salidas[y * AN + x] = -1;
}

/** Bits de salida de cada celda, calculados la primera vez que se miran. -1: todavía no. */
function salidas(r: Rejilla, c: number, esLibre: Choque): number {
  let bits = r.salidas[c]!;
  if (bits >= 0) return bits;
  bits = 0;
  const a = centro(c);
  const cx = c % AN;
  const cy = Math.floor(c / AN);
  if (esLibre(a.x, a.y)) {
    VECINAS.forEach(([dx, dy], i) => {
      const x = cx + dx;
      const y = cy + dy;
      if (x < 0 || y < 0 || x >= AN || y >= AL) return;
      if (!derecho(a, centro(y * AN + x), esLibre)) return;
      // En diagonal no se corta una esquina.
      if (dx && dy && !(esLibre(a.x + dx * LADO, a.y) && esLibre(a.x, a.y + dy * LADO))) return;
      bits |= 1 << i;
    });
  }
  r.salidas[c] = bits;
  return bits;
}

/** La celda desde la que se llega derecho a p, o -1. */
function celdaDe(p: Punto, esLibre: Choque): number {
  const cx = Math.floor(p.x / LADO);
  const cy = Math.floor(p.y / LADO);
  let mejor = -1;
  let cerca = Infinity;
  for (let y = Math.max(0, cy - 2); y <= Math.min(AL - 1, cy + 2); y++)
    for (let x = Math.max(0, cx - 2); x <= Math.min(AN - 1, cx + 2); x++) {
      const q = centro(y * AN + x);
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < cerca && esLibre(q.x, q.y) && derecho(p, q, esLibre)) { mejor = y * AN + x; cerca = d; }
    }
  return mejor;
}

function rejillaDe(esLibre: Choque): Rejilla {
  let r = rejillas.get(esLibre);
  if (!r) rejillas.set(esLibre, (r = { salidas: new Int16Array(AN * AL).fill(-1) }));
  return r;
}

let lista = false;
/** Arma las rejillas enteras de una vez (un par de décimas de segundo), para que no caiga en medio del juego. */
export function prepararCaminos(): void {
  if (lista) return;
  lista = true;
  for (const f of [libre, libreVaca]) for (let c = 0; c < AN * AL; c++) salidas(rejillaDe(f), c, f);
}

const previo = new Int32Array(AN * AL);
const cola = new Int32Array(AN * AL);

/** Puntos a recorrer desde a hasta b (o hasta lo más cerca de b que se llegue). Vacío si no hay cómo. */
export function buscarCamino(a: Punto, b: Punto, esLibre: Choque = libre): Punto[] {
  const r = rejillaDe(esLibre);
  const desde = celdaDe(a, esLibre);
  if (desde < 0) return [];
  previo.fill(-1);
  previo[desde] = desde;
  cola[0] = desde;
  let fin = 1;
  let mejor = desde;
  let cerca = Infinity;
  for (let i = 0; i < fin; i++) {
    const c = cola[i]!;
    const q = centro(c);
    const d = Math.hypot(q.x - b.x, q.y - b.y);
    if (d < cerca) { cerca = d; mejor = c; }
    if (d <= LADO * 0.75) break;
    const bits = salidas(r, c, esLibre);
    for (let k = 0; k < 8; k++) {
      if (!(bits & (1 << k))) continue;
      const n = c + VECINAS[k]![0] + VECINAS[k]![1] * AN;
      if (previo[n]! >= 0) continue;
      previo[n] = c;
      cola[fin++] = n;
    }
  }
  const camino: Punto[] = [];
  for (let c = mejor; ; c = previo[c]!) {
    camino.push(centro(c));
    if (c === desde) break;
  }
  camino.reverse();
  if (derecho(camino[camino.length - 1]!, b, esLibre)) camino.push({ x: b.x, y: b.y });
  return camino;
}

/** Lo que recuerda una entidad de su camino. No se guarda. */
export type Ruta = { puntos: Punto[]; destino: Punto; espera: number; quieto: number };
export const rutaVacia = (): Ruta => ({ puntos: [], destino: { x: -1e6, y: -1e6 }, espera: 0, quieto: 0 });
/** Una búsqueda por cuadro como mucho: se repone al empezar cada uno. */
export const cupo = { busquedas: 1 };

/** Acerca pos a destino. Devuelve el rumbo tomado (cero si no se movió). */
export function andarHacia(pos: Punto, destino: Punto, velocidad: number, dt: number, ruta: Ruta, esLibre: Choque = libre): Punto {
  const nada = { x: 0, y: 0 };
  const falta = Math.hypot(destino.x - pos.x, destino.y - pos.y);
  if (falta < 1 || !(dt > 0)) return nada;
  ruta.espera -= dt;
  let meta: Punto | undefined;
  if (falta < 120 && derecho(pos, destino, esLibre)) {
    ruta.puntos = [];
    meta = destino;
  } else {
    const cambio = Math.hypot(destino.x - ruta.destino.x, destino.y - ruta.destino.y);
    if (cupo.busquedas > 0 && ruta.espera <= 0 && (cambio > 24 || !ruta.puntos.length || ruta.quieto > 0.5)) {
      cupo.busquedas--;
      ruta.puntos = buscarCamino(pos, destino, esLibre);
      ruta.destino = { x: destino.x, y: destino.y };
      ruta.espera = 0.7;
      ruta.quieto = 0;
    }
    while (ruta.puntos.length && Math.hypot(ruta.puntos[0]!.x - pos.x, ruta.puntos[0]!.y - pos.y) < 1.5) ruta.puntos.shift();
    // El primer punto es el centro de la celda de partida: si ya se ve el siguiente, se saltea.
    if (ruta.puntos.length > 1 && derecho(pos, ruta.puntos[1]!, esLibre)) ruta.puntos.shift();
    meta = ruta.puntos[0];
  }
  if (!meta) { ruta.quieto += dt; return nada; }
  const dx = meta.x - pos.x;
  const dy = meta.y - pos.y;
  const largo = Math.hypot(dx, dy) || 1;
  const paso = Math.min(velocidad * dt, largo);
  const antes = { x: pos.x, y: pos.y };
  const nx = pos.x + (dx / largo) * paso;
  const ny = pos.y + (dy / largo) * paso;
  if (esLibre(nx, ny)) { pos.x = nx; pos.y = ny; }
  else if (esLibre(nx, pos.y)) pos.x = nx;
  else if (esLibre(pos.x, ny)) pos.y = ny;
  const andado = Math.hypot(pos.x - antes.x, pos.y - antes.y);
  ruta.quieto = andado < paso * 0.3 ? ruta.quieto + dt : 0;
  return andado ? { x: (pos.x - antes.x) / andado, y: (pos.y - antes.y) / andado } : nada;
}
