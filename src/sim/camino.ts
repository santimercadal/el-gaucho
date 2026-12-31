/** Camino por el mapa para las entidades: rejilla de 16 px y búsqueda a lo ancho, con tope de una búsqueda por cuadro. */
import { MUNDO_AL, MUNDO_AN, libre, type Punto } from './mapa.ts';
import { versionZonas } from './zonas.ts';

export type Choque = (x: number, y: number) => boolean;

/** La vaca es más ancha que una persona. */
export const libreVaca: Choque = (x, y) => libre(x - 9, y) && libre(x, y) && libre(x + 9, y);

const LADO = 16;
/** La búsqueda mira una ventana de este tamaño alrededor de quien camina. */
const AN = 144;
const AL = 128;
/** Lo calculado se guarda por zonas de 32×32 celdas. */
const Z = 32;
const VECINAS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const;
/** La misma salida vista desde la otra celda. */
const VUELTA = [1, 0, 3, 2, 7, 6, 5, 4] as const;

/** ¿Se puede ir derecho? Prueba cada 4 px. */
export function derecho(a: Punto, b: Punto, esLibre: Choque = libre): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4);
  for (let i = 1; i <= n; i++) if (!esLibre(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false;
  return true;
}

type Rejilla = { zonas: Map<number, Int16Array>; /** Las que comparte con otro choque: se copian antes de borrarles algo. */ ajenas: Set<number>; version: number };
const rejillas = new WeakMap<Choque, Rejilla>();
const claveZona = (cx: number, cy: number): number => (Math.floor(cy / Z) + 1024) * 4096 + Math.floor(cx / Z) + 2048;
const enZona = (cx: number, cy: number): number => (cy & (Z - 1)) * Z + (cx & (Z - 1));

function rejillaDe(esLibre: Choque): Rejilla {
  let r = rejillas.get(esLibre);
  if (!r || r.version !== versionZonas()) rejillas.set(esLibre, (r = { zonas: new Map(), ajenas: new Set(), version: versionZonas() }));
  return r;
}
/** Rejilla para un choque que parte de otro fijo: usa lo ya calculado y después se le olvidan las celdas que cambian. */
export function rejillaPropia(nuevo: Choque, base: typeof libre | Choque): void {
  const { zonas } = rejillaDe(base as Choque);
  rejillas.set(nuevo, { zonas: new Map(zonas), ajenas: new Set(zonas.keys()), version: versionZonas() });
}
/** Borra lo calculado cerca de un punto. */
export function olvidarCeldas(esLibre: Choque, p: Punto, radio: number): void {
  const r = rejillaDe(esLibre);
  const lejos = radio + LADO * 1.5;
  for (let y = Math.floor((p.y - lejos) / LADO); y <= Math.floor((p.y + lejos) / LADO); y++)
    for (let x = Math.floor((p.x - lejos) / LADO); x <= Math.floor((p.x + lejos) / LADO); x++) {
      const k = claveZona(x, y);
      // Una zona nueva y propia: así lo que se calcule de acá en más no cae en la compartida.
      let z = r.zonas.get(k) ?? new Int16Array(Z * Z).fill(-1);
      if (r.ajenas.delete(k)) z = z.slice();
      z[enZona(x, y)] = -1;
      r.zonas.set(k, z);
    }
}

/** Bits de salida de cada celda, calculados la primera vez que se miran. -1: todavía no. */
function salidas(r: Rejilla, cx: number, cy: number, esLibre: Choque): number {
  const k = claveZona(cx, cy);
  let z = r.zonas.get(k);
  if (!z) r.zonas.set(k, (z = new Int16Array(Z * Z).fill(-1)));
  const i = enZona(cx, cy);
  let bits = z[i]!;
  if (bits >= 0) return bits;
  bits = 0;
  const a = { x: cx * LADO + 8, y: cy * LADO + 8 };
  if (esLibre(a.x, a.y)) {
    VECINAS.forEach(([dx, dy], v) => {
      // Si la vecina ya se calculó, el paso es el mismo de un lado que del otro.
      const suyos = r.zonas.get(claveZona(cx + dx, cy + dy))?.[enZona(cx + dx, cy + dy)] ?? -1;
      if (suyos >= 0) { bits |= ((suyos >> VUELTA[v]!) & 1) << v; return; }
      if (!derecho(a, { x: a.x + dx * LADO, y: a.y + dy * LADO }, esLibre)) return;
      // En diagonal no se corta una esquina.
      if (dx && dy && !(esLibre(a.x + dx * LADO, a.y) && esLibre(a.x, a.y + dy * LADO))) return;
      bits |= 1 << v;
    });
  }
  z[i] = bits;
  return bits;
}

/** La celda desde la que se llega derecho a p, o null. */
function celdaDe(p: Punto, esLibre: Choque): Punto | null {
  const cx = Math.floor(p.x / LADO);
  const cy = Math.floor(p.y / LADO);
  let mejor: Punto | null = null;
  let cerca = Infinity;
  for (let y = cy - 2; y <= cy + 2; y++)
    for (let x = cx - 2; x <= cx + 2; x++) {
      const q = { x: x * LADO + 8, y: y * LADO + 8 };
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < cerca && esLibre(q.x, q.y) && derecho(p, q, esLibre)) { mejor = { x, y }; cerca = d; }
    }
  return mejor;
}

let lista = false;
/** Arma de una vez las rejillas del pago (un par de décimas de segundo), para que no caiga en medio del juego. */
export function prepararCaminos(): void {
  if (lista) return;
  lista = true;
  for (const f of [libre as Choque, libreVaca]) for (let y = 0; y < MUNDO_AL / LADO; y++) for (let x = 0; x < MUNDO_AN / LADO; x++) salidas(rejillaDe(f), x, y, f);
}

const previo = new Int32Array(AN * AL);
const cola = new Int32Array(AN * AL);

/** Puntos a recorrer desde a hasta b (o hasta lo más cerca de b que se llegue). Vacío si no hay cómo. */
export function buscarCamino(a: Punto, b: Punto, esLibre: Choque = libre): Punto[] {
  const r = rejillaDe(esLibre);
  const salida = celdaDe(a, esLibre);
  if (!salida) return [];
  // La ventana se corre hacia el destino, pero siempre contiene la salida con aire atrás.
  const corre = (de: number, hacia: number, ancho: number): number => Math.floor(de - ancho / 2 + Math.max(-ancho / 4, Math.min(ancho / 4, (hacia / LADO - de) / 2)));
  const x0 = corre(salida.x, b.x, AN);
  const y0 = corre(salida.y, b.y, AL);
  const centro = (c: number): Punto => ({ x: (x0 + (c % AN)) * LADO + 8, y: (y0 + Math.floor(c / AN)) * LADO + 8 });
  const desde = (salida.y - y0) * AN + salida.x - x0;
  previo.fill(-1);
  previo[desde] = desde;
  cola[0] = desde;
  let fin = 1;
  let mejor = desde;
  let cerca = Infinity;
  for (let i = 0; i < fin; i++) {
    const c = cola[i]!;
    const x = c % AN;
    const y = Math.floor(c / AN);
    const d = Math.hypot((x0 + x) * LADO + 8 - b.x, (y0 + y) * LADO + 8 - b.y);
    if (d < cerca) { cerca = d; mejor = c; }
    if (d <= LADO * 0.75) break;
    const bits = salidas(r, x0 + x, y0 + y, esLibre);
    for (let k = 0; k < 8; k++) {
      if (!(bits & (1 << k))) continue;
      const nx = x + VECINAS[k]![0];
      const ny = y + VECINAS[k]![1];
      if (nx < 0 || ny < 0 || nx >= AN || ny >= AL) continue;
      const n = ny * AN + nx;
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
