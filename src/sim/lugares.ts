/** Preguntas sobre dónde se está parado. */
import { CUADRO_INICIAL, type Cuadro } from './andar.ts';
import { CASAS, OBJETOS, PUESTOS, adentroDe, orillaAgua, type Punto, type Tipo } from './mapa.ts';
import { DESGASTE, PAJA, RADIO } from './numeros.ts';
import type { Mirada, Mundo, Obra } from './tipos.ts';
import { PLANTA, enCaja, hecha } from './vivo.ts';

export const dist = (a: Punto, b: Punto): number => Math.hypot(a.x - b.x, a.y - b.y);
export const FOGONES: Punto[] = OBJETOS.filter((o) => o.tipo === 'fogon');
export const POZOS: Punto[] = OBJETOS.filter((o) => o.tipo === 'pozo');
export const PAJONALES: Punto[] = OBJETOS.filter((o) => o.tipo === 'pajonal');

const ZONA = 64;
/** Índice por zona de los objetos fijos de ciertos tipos, armado una vez. Da los índices en OBJETOS de los de alrededor (hasta 64 px). */
export function indiceDe(tipos: readonly Tipo[]): (p: Punto) => number[] {
  const zonas = new Map<number, number[]>();
  OBJETOS.forEach((o, i) => {
    if (!tipos.includes(o.tipo)) return;
    const k = Math.floor(o.y / ZONA) * 1000 + Math.floor(o.x / ZONA);
    (zonas.get(k) ?? zonas.set(k, []).get(k)!).push(i);
  });
  return (p) => {
    const r: number[] = [];
    const cx = Math.floor(p.x / ZONA);
    const cy = Math.floor(p.y / ZONA);
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) r.push(...(zonas.get(y * 1000 + x) ?? []));
    return r;
  };
}

/** Un fuego prendido: los del mapa arden siempre, el tuyo mientras tenga leña. */
export const cercaDeFogon = (m: Mundo, p: Punto, radio = RADIO.fogon): boolean =>
  FOGONES.some((f) => dist(f, p) <= radio) || m.obras.some((o) => o.clase === 'fogon' && hecha(o) && o.hasta > m.minuto && dist(o.pos, p) <= radio);
/** El rancho o la enramada donde se está parado. */
export const techoPropio = (m: Mundo, p: Punto) => m.obras.find((o) => hecha(o) && (o.clase === 'rancho' ? adentroDe(o.pos, p) : o.clase === 'enramada' && enCaja(PLANTA.enramada, o.pos, p))) ?? null;
/** Cuánto resguarda el techo que hay ahí: 0 nada, 0,5 un techo tuyo que gotea, 1 entero. */
export function resguardo(m: Mundo, p: Punto): number {
  if (dist(p, PUESTOS.curandera) <= RADIO.techo || CASAS.some((c) => adentroDe(c, p))) return 1;
  const techo = techoPropio(m, p);
  return !techo ? 0 : techo.estado < DESGASTE.gotea ? 0.5 : 1;
}
/** El alero de la curandera, una casa ajena o un techo tuyo. */
export const bajoTecho = (m: Mundo, p: Punto): boolean => resguardo(m, p) > 0;
/** La percha del rancho en el que se está, o null. */
export function perchaEn(m: Mundo, p: Punto): Obra | null {
  const rancho = m.obras.find((o) => o.clase === 'rancho' && hecha(o) && adentroDe(o.pos, p));
  return (rancho && m.obras.find((o) => o.clase === 'percha' && hecha(o) && adentroDe(rancho.pos, o.pos))) || null;
}
export const hayAgua = (m: Mundo, p: Punto): boolean => orillaAgua(p.x, p.y) < RADIO.agua || POZOS.some((q) => dist(q, p) <= RADIO.pozo)
  || m.obras.some((o) => o.clase === 'pozo' && hecha(o) && dist(o.pos, p) <= RADIO.pozo);
/** Un pajonal cortado no esconde hasta que vuelve a crecer. */
export const cortado = (m: Mundo, objeto: number): boolean => m.cortados.some((c) => c.objeto === objeto && m.minuto - c.desde < PAJA.vuelve);
const PAJA_CERCA = indiceDe(['pajonal']);
/** El pajonal en el que se está parado (índice en OBJETOS), sin contar los cortados. -1: ninguno. */
export function pajonalEn(m: Mundo, p: Punto): number {
  for (const i of PAJA_CERCA(p)) {
    const q = OBJETOS[i]!;
    if (Math.abs(q.x - p.x) < 14 && p.y > q.y - 18 && p.y < q.y + 5 && !cortado(m, i)) return i;
  }
  return -1;
}
export const enPajonal = (m: Mundo, p: Punto): boolean => pajonalEn(m, p) >= 0;

/** Vista y espejo según el rumbo, con el ciclo de paso llevado aparte. */
export const miradaDe = (c: Cuadro = CUADRO_INICIAL): Mirada => ({ vista: c.vista, espejo: c.espejo, paso: c.paso });
export const haciaDonde = (mirada: Mirada): Punto =>
  mirada.vista === 'frente' ? { x: 0, y: 1 } : mirada.vista === 'espalda' ? { x: 0, y: -1 } : { x: mirada.espejo ? -1 : 1, y: 0 };
