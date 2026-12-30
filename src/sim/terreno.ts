/** Qué hay en cada punto del suelo: agua, vado, camino o pasto. Lo usan el dibujo, los choques y lo que se siembra. */
import { ruido } from '../arte/lienzo.ts';
import { enMuelle } from './traza.ts';
import { AGUAS, CAMINOS_PAGO, CAMINOS_REALES, COSTA, PASO, PASOS_RIO, enTierra, tierraEn, type Paso, type Punto, type Tierra, type Tramo } from './pais.ts';

export const RADIO_PASO = 34;
/** Medio ancho del agua más ancha que un caballo cruza a nado. */
export const NADO = 35;
/** Hasta esta distancia de la orilla los valores son exactos; más lejos, LEJOS. */
const ALCANCE = 120;
export const LEJOS = 999;
const LADO = 256;
const clave = (cx: number, cy: number): number => (cy + 2048) * 8192 + cx + 4096;

function indexar(lineas: readonly { l: readonly Punto[]; ancho: number }[]): Map<number, Tramo[]> {
  const r = new Map<number, Tramo[]>();
  lineas.forEach(({ l, ancho }, de) => {
    // 14: lo que el ruido corre la orilla.
    const m = ancho + ALCANCE + 14;
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1]!;
      const b = l[i]!;
      const t: Tramo = { ax: a.x, ay: a.y, bx: b.x, by: b.y, ancho, de };
      for (let cx = Math.floor((Math.min(a.x, b.x) - m) / LADO); cx <= Math.floor((Math.max(a.x, b.x) + m) / LADO); cx++)
        for (let cy = Math.floor((Math.min(a.y, b.y) - m) / LADO); cy <= Math.floor((Math.max(a.y, b.y) + m) / LADO); cy++) {
          const k = clave(cx, cy);
          const v = r.get(k);
          if (v) v.push(t); else r.set(k, [t]);
        }
    }
  });
  return r;
}
const NADA: readonly Tramo[] = [];
const AGUAS_HONDAS = AGUAS.filter((a) => !a.baja);
const AGUAS_BAJAS = AGUAS.filter((a) => a.baja);
const HONDAS = indexar(AGUAS_HONDAS);
const BAJAS = indexar(AGUAS_BAJAS);
const BORDE = indexar([{ l: COSTA, ancho: 0 }]);
const CAMINOS = indexar([...CAMINOS_PAGO, ...CAMINOS_REALES].map((l) => ({ l, ancho: 11 })));
const en = (r: Map<number, Tramo[]>, x: number, y: number): readonly Tramo[] => r.get(clave(Math.floor(x / LADO), Math.floor(y / LADO))) ?? NADA;

/** Distancia al borde del tramo más cercano: negativa adentro. */
function alBorde(l: readonly Tramo[], x: number, y: number): number {
  let mejor = LEJOS;
  for (let i = 0; i < l.length; i++) {
    const t = l[i]!;
    const dx = t.bx - t.ax;
    const dy = t.by - t.ay;
    const s = Math.max(0, Math.min(1, ((x - t.ax) * dx + (y - t.ay) * dy) / (dx * dx + dy * dy || 1)));
    const d = Math.hypot(x - t.ax - dx * s, y - t.ay - dy * s) - t.ancho;
    if (d < mejor) mejor = d;
  }
  return mejor;
}

// El lado de adentro de la costa, según para dónde está recorrida.
const GIRO = Math.sign(COSTA.reduce((s, p, i) => { const q = COSTA[(i + 1) % COSTA.length]!; return s + p.x * q.y - q.x * p.y; }, 0));
const tierra = new Map<number, boolean>();
/** Distancia a la costa: positiva en tierra. */
function aCosta(x: number, y: number): number {
  const l = en(BORDE, x, y);
  if (!l.length) {
    const k = clave(Math.floor(x / LADO), Math.floor(y / LADO));
    let si = tierra.get(k);
    if (si === undefined) tierra.set(k, (si = enTierra((Math.floor(x / LADO) + 0.5) * LADO, (Math.floor(y / LADO) + 0.5) * LADO)));
    return si ? LEJOS : -LEJOS;
  }
  let mejor = Infinity;
  let lado = 0;
  for (const t of l) {
    const dx = t.bx - t.ax;
    const dy = t.by - t.ay;
    const largo = Math.hypot(dx, dy) || 1;
    const s = Math.max(0, Math.min(1, ((x - t.ax) * dx + (y - t.ay) * dy) / (largo * largo)));
    const d = Math.hypot(x - t.ax - dx * s, y - t.ay - dy * s);
    const cruz = (dx * (y - t.ay) - dy * (x - t.ax)) / largo;
    // En una esquina empatan los dos tramos: manda el que se ve más de frente.
    if (d < mejor - 1e-6 || (d < mejor + 1e-6 && Math.abs(cruz) > Math.abs(lado))) { mejor = Math.min(mejor, d); lado = cruz; }
  }
  return lado * GIRO > 0 ? mejor : -mejor;
}

const torcidoX = (x: number, y: number): number => x + (ruido(x, y, 40, 7) - 0.5) * 26;
const torcidoY = (x: number, y: number): number => y + (ruido(x, y, 40, 8) - 0.5) * 26;
/** ¿Puede haber agua por acá? Criba barata para no calcular ruido de más. */
export const cercaDeAgua = (x: number, y: number): boolean => en(HONDAS, x, y).length > 0 || en(BAJAS, x, y).length > 0 || en(BORDE, x, y).length > 0 || aCosta(x, y) < 0;
/** Costa y agua que no se cruza a pie. Negativo adentro del agua, positivo en tierra. */
export function orillaHonda(x: number, y: number): number {
  if (!cercaDeAgua(x, y) || enMuelle(x, y)) return LEJOS;
  const a = torcidoX(x, y);
  const b = torcidoY(x, y);
  return Math.min(alBorde(en(HONDAS, x, y), a, b), aCosta(a, b));
}
export function orillaAgua(x: number, y: number): number {
  if (!cercaDeAgua(x, y) || enMuelle(x, y)) return LEJOS;
  const a = torcidoX(x, y);
  const b = torcidoY(x, y);
  return Math.min(alBorde(en(HONDAS, x, y), a, b), alBorde(en(BAJAS, x, y), a, b), aCosta(a, b));
}
/** Distancia al agua honda sin el ruido de la orilla, que la corre menos de 19 px. Barata: sirve para descartar. */
export const aguaCruda = (x: number, y: number): number => (cercaDeAgua(x, y) ? Math.min(alBorde(en(HONDAS, x, y), x, y), aCosta(x, y)) : LEJOS);
/** Medio ancho del río en el que se está, o Infinity en el mar y los ríos del borde. 0: no hay agua honda. */
export function anchoDelAgua(x: number, y: number): number {
  if (orillaHonda(x, y) >= 0) return 0;
  const a = torcidoX(x, y);
  const b = torcidoY(x, y);
  if (aCosta(a, b) < 0) return Infinity;
  let r = 0;
  for (const t of en(HONDAS, x, y)) if (alBorde([t], a, b) < 0) r = Math.max(r, t.ancho);
  return r;
}
/** ¿Lo cruza un caballo? En seco, en un paso o a nado si no es ancho. */
export const nadable = (x: number, y: number): boolean => !cercaDeAgua(x, y) || orillaHonda(x, y) >= 0 || pasoEn(x, y) !== null || anchoDelAgua(x, y) <= NADO;
/** El río, arroyo o cañada que pasa a menos de d de ahí, por su nombre. */
export function aguaAhi(x: number, y: number, d = 60): string | null {
  let mejor: string | null = null;
  let cerca = d;
  for (const [indice, lista] of [[HONDAS, AGUAS_HONDAS], [BAJAS, AGUAS_BAJAS]] as const)
    for (const t of en(indice, x, y)) { const e = alBorde([t], x, y); if (e < cerca) { cerca = e; mejor = lista[t.de]!.nombre; } }
  return mejor;
}
/** ¿Puede haber agua honda en la celda de 64 con ese centro? */
export const aguaCerca = (x: number, y: number): boolean => aguaCruda(x, y) < 28 + 46;
/** Distancia al mar, al Plata, a la laguna o a los ríos del borde: ahí la orilla es arena. */
export const orillaCosta = (x: number, y: number): number => aCosta(x, y);
/** Negativo adentro del camino. */
export function orillaCamino(x: number, y: number): number {
  const l = en(CAMINOS, x, y);
  return l.length ? alBorde(l, x + (ruido(x, y, 28, 3) - 0.5) * 14, y + (ruido(x, y, 28, 4) - 0.5) * 14) : LEJOS;
}

const PASOS = new Map<number, Paso[]>();
for (const p of PASOS_RIO) {
  const r = p.largo + 60;
  for (let cx = Math.floor((p.pos.x - r) / LADO); cx <= Math.floor((p.pos.x + r) / LADO); cx++)
    for (let cy = Math.floor((p.pos.y - r) / LADO); cy <= Math.floor((p.pos.y + r) / LADO); cy++) (PASOS.get(clave(cx, cy)) ?? PASOS.set(clave(cx, cy), []).get(clave(cx, cy))!).push(p);
}
/** El vado que alcanza ese punto. */
export function pasoEn(x: number, y: number): Paso | null {
  for (const p of PASOS.get(clave(Math.floor(x / LADO), Math.floor(y / LADO))) ?? []) if (hondoEnPaso(p, x, y) < RADIO_PASO) return p;
  return null;
}
/** Qué tan al borde del vado está: 0 en el medio, RADIO_PASO en la orilla del vado. */
export function hondoEnPaso(p: Paso, x: number, y: number): number {
  const dx = x - p.pos.x;
  const dy = y - p.pos.y;
  if (p.pos === PASO) return Math.hypot(dx, dy * 1.3);
  const cruza = Math.abs(dx * p.ux + dy * p.uy);
  return cruza > p.largo ? RADIO_PASO + cruza - p.largo : (Math.abs(dy * p.ux - dx * p.uy) * RADIO_PASO) / p.ancho;
}

export type Terreno = 'pasto' | 'camino' | 'agua' | 'paso';
export function terreno(x: number, y: number): Terreno {
  if (cercaDeAgua(x, y)) {
    if (orillaHonda(x, y) < 0) return pasoEn(x, y) ? 'paso' : 'agua';
    if (orillaAgua(x, y) < 0) return 'paso';
  }
  return orillaCamino(x, y) < 0 ? 'camino' : 'pasto';
}

const PASO_TIERRA = 512;
const vertices = new Map<number, Tierra>();
function vertice(i: number, j: number): Tierra {
  const k = clave(i, j);
  let v = vertices.get(k);
  if (!v) vertices.set(k, (v = tierraEn(i * PASO_TIERRA, j * PASO_TIERRA)));
  return v;
}
/** tierraEn, muestreado ralo y suavizado: se puede pedir por píxel. */
export function tierraAhi(x: number, y: number): Tierra {
  const i = Math.floor(x / PASO_TIERRA);
  const j = Math.floor(y / PASO_TIERRA);
  const u = x / PASO_TIERRA - i;
  const v = y / PASO_TIERRA - j;
  const [a, b, c, d] = [vertice(i, j), vertice(i + 1, j), vertice(i, j + 1), vertice(i + 1, j + 1)];
  const m = (q: keyof Tierra): number => (a[q] * (1 - u) + b[q] * u) * (1 - v) + (c[q] * (1 - u) + d[q] * u) * v;
  return { sierra: m('sierra'), banado: m('banado'), palmar: m('palmar') };
}
