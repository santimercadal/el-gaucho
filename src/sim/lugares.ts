/** Preguntas sobre dónde se está parado. */
import { CUADRO_INICIAL, type Cuadro } from './andar.ts';
import { CASAS, OBJETOS, PUESTOS, adentroDe, orillaAgua, type Punto, type Tipo } from './mapa.ts';
import { cercanos } from './zonas.ts';
import { puede } from './destrezas.ts';
import { techoCiudad } from './ciudad-techo.ts';
import { DESTREZA } from './numeros-gente.ts';
import { DESGASTE, PAJA, RADIO } from './numeros.ts';
import type { Mirada, Mundo, Obra } from './tipos.ts';
import { PLANTA, enCaja, hecha } from './vivo.ts';

export const dist = (a: Punto, b: Punto): number => Math.hypot(a.x - b.x, a.y - b.y);
const delPago = (tipo: Tipo): Punto[] => OBJETOS.filter((o) => o.tipo === tipo && !o.fuera);
/** Solo los del pago. Para saber qué hay cerca, en cualquier parte: cercanos de zonas.ts. */
export const FOGONES: Punto[] = delPago('fogon');
export const POZOS: Punto[] = delPago('pozo');
export const PAJONALES: Punto[] = delPago('pajonal');

/** Los ids de los objetos de esos tipos que hay alrededor (hasta 64 px). */
export function indiceDe(tipos: readonly Tipo[]): (p: Punto) => number[] { return (p) => cercanos(p, 64, tipos).map((o) => o.id); }

/** Un fuego prendido: los del mapa arden siempre, el tuyo mientras tenga leña. */
export const cercaDeFogon = (m: Mundo, p: Punto, radio = RADIO.fogon): boolean =>
  cercanos(p, radio, ['fogon']).some((f) => dist(f, p) <= radio) || m.obras.some((o) => o.clase === 'fogon' && hecha(o) && o.hasta > m.minuto && dist(o.pos, p) <= radio);
/** El rancho o la enramada donde se está parado. */
export const techoPropio = (m: Mundo, p: Punto) => m.obras.find((o) => hecha(o) && (o.clase === 'rancho' ? adentroDe(o.pos, p) : o.clase === 'enramada' && enCaja(PLANTA.enramada, o.pos, p))) ?? null;
const MONTE: readonly Tipo[] = ['tala', 'espinillo', 'coronilla', 'sauce', 'ceibo', 'palmera', 'ombu'];
/** Entre árboles, sabiendo acomodarse: repara como una enramada. */
export function aRefugio(m: Mundo, p: Punto): boolean {
  if (!puede(m, 'refugio')) return false;
  const arboles = cercanos(p, DESTREZA.radioMonte, MONTE).filter((o) => dist(o, p) < DESTREZA.radioMonte && !m.arboles.some((a) => a.objeto === o.id && a.estado === 'tocon'));
  return arboles.length >= DESTREZA.monte;
}
/** Cuánto resguarda el techo que hay ahí: 0 nada, 0,5 un techo tuyo que gotea, 1 entero. */
export function resguardo(m: Mundo, p: Punto): number {
  if (techoCiudad(m) && dist(p, m.jugador.pos) <= RADIO.techo) return 1;
  if (dist(p, PUESTOS.curandera) <= RADIO.techo || CASAS.some((c) => adentroDe(c, p))) return 1;
  const techo = techoPropio(m, p);
  if (!techo && m.jugador.durmiendo && aRefugio(m, p)) return 1;
  return !techo ? 0 : techo.estado < DESGASTE.gotea ? 0.5 : 1;
}
/** El alero de la curandera, una casa ajena o un techo tuyo. */
export const bajoTecho = (m: Mundo, p: Punto): boolean => resguardo(m, p) > 0;
/** La percha del rancho en el que se está, o null. */
export function perchaEn(m: Mundo, p: Punto): Obra | null {
  const rancho = m.obras.find((o) => o.clase === 'rancho' && hecha(o) && adentroDe(o.pos, p));
  return (rancho && m.obras.find((o) => o.clase === 'percha' && hecha(o) && adentroDe(rancho.pos, o.pos))) || null;
}
export const hayAgua = (m: Mundo, p: Punto): boolean => orillaAgua(p.x, p.y) < RADIO.agua || cercanos(p, RADIO.pozo, ['pozo']).some((q) => dist(q, p) <= RADIO.pozo)
  || m.obras.some((o) => o.clase === 'pozo' && hecha(o) && dist(o.pos, p) <= RADIO.pozo);
/** Un pajonal cortado no esconde hasta que vuelve a crecer. */
export const cortado = (m: Mundo, objeto: number): boolean => m.cortados.some((c) => c.objeto === objeto && m.minuto - c.desde < PAJA.vuelve);
const PAJAS: readonly Tipo[] = ['pajonal'];
/** El pajonal en el que se está parado (su id), sin contar los cortados. -1: ninguno. */
export function pajonalEn(m: Mundo, p: Punto): number {
  for (const q of cercanos(p, 18, PAJAS)) if (Math.abs(q.x - p.x) < 14 && p.y > q.y - 18 && p.y < q.y + 5 && !cortado(m, q.id)) return q.id;
  return -1;
}
/** Donde uno se pierde de vista: pajonal, junco o cardal. */
export const enPajonal = (m: Mundo, p: Punto): boolean => pajonalEn(m, p) >= 0 || cercanos(p, 18, ['junco', 'cardo']).some((q) => Math.abs(q.x - p.x) < 12 && p.y > q.y - 18 && p.y < q.y + 5);

/** Vista y espejo según el rumbo, con el ciclo de paso llevado aparte. */
export const miradaDe = (c: Cuadro = CUADRO_INICIAL): Mirada => ({ vista: c.vista, espejo: c.espejo, paso: c.paso });
export const haciaDonde = (mirada: Mirada): Punto =>
  mirada.vista === 'frente' ? { x: 0, y: 1 } : mirada.vista === 'espalda' ? { x: 0, y: -1 } : { x: mirada.espejo ? -1 : 1, y: 0 };
