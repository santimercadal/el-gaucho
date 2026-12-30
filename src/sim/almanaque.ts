/** El almanaque: qué mes es, qué toca, qué pasó y si se puede dejar pasar una estación. Todo puro: no cambia el Mundo. */
import { pasada } from './bolsa.ts';
import { dist } from './lugares.ts';
import { adentroDe, orillaAgua } from './mapa.ts';
import { montonesDe } from './montones.ts';
import { CARNE, COMIDA, VENDIMIA } from './numeros.ts';
import { PASAR } from './numeros-salud.ts';
import { MESES, MINUTOS_DIA, fecha, fechaDe, type Estacion } from './tiempo.ts';
import type { Articulo, Bulto, Mundo, Obra } from './tipos.ts';
import { hecha } from './vivo.ts';

export type VistaAlmanaque = {
  titulo: string; estacion: Estacion; tiempo: string; faenas: string[]; novedades: string[];
  estacionPosible: { puede: boolean; motivo: string; gasta: string };
};

const mayuscula = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
const mesDe = (minuto: number): string => { const f = fechaDe(minuto); return `${mayuscula(MESES[f.mes]!)} de ${f.anio}`; };

const TIEMPO: Record<Estacion, string> = {
  verano: 'Calor y seca, con tormentas cortas. La carne dura poco.',
  'otoño': 'Fresco y cambiante.',
  invierno: 'Frío, garúa larga y heladas al alba.',
  primavera: 'Templado, con chaparrones.',
};

/** meses: 0 a 11. */
const FAENAS: { meses: readonly number[]; texto: string }[] = [
  { meses: [3, 4, 8, 9], texto: 'Yerra: en el puesto y en las estancias.' },
  { meses: [11, 0], texto: 'Trigo: siega y trilla, en la chacra.' },
  { meses: [9, 10], texto: 'Esquila: en el puesto y en las estancias.' },
  { meses: [1, 2, 3].filter((x) => x >= VENDIMIA.desdeMes && x <= VENDIMIA.hastaMes), texto: 'Vendimia: en la chacra.' },
  { meses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], texto: 'Tambo: todo el año, de madrugada, en la chacra.' },
];

/** Lo que se gasta guardado: comida que aguante (y la fresca, mientras no se pase) y leña. */
const COMIBLE = ['carneAsada', 'carneCruda', 'galleta', 'charque', 'pan', 'leche', 'queso'] as const;
export type Comible = (typeof COMIBLE)[number];
export const esComible = (a: Articulo): a is Comible => (COMIBLE as readonly string[]).includes(a);

/** El rancho propio, hecho y con vos adentro. */
export const enCasa = (m: Mundo): Obra | null => m.obras.find((o) => o.clase === 'rancho' && hecha(o) && adentroDe(o.pos, m.jugador.pos)) ?? null;

/** Minutos que le quedan a un bulto antes de pasarse. */
export function leQueda(b: Bulto, minuto: number): number {
  if (b.articulo === 'leche') return b.nacio + CARNE.leche - minuto;
  if (b.articulo === 'carneAsada') return b.nacio + CARNE.asada - minuto;
  if (b.articulo === 'carneCruda') return b.nacio + (fechaDe(b.nacio).estacion === 'verano' ? CARNE.crudaVerano : CARNE.cruda) - minuto;
  return Infinity;
}

/** Los montones de la casa y la bolsa: de ahí se saca. */
export const despensa = (m: Mundo, casa: Obra): Bulto[][] => [...montonesDe(m, casa).map((q) => q.bolsa), m.jugador.bolsa];

/** Bocas en la casa: vos, la pareja y los hijos que viven ahí (un chico come la mitad). */
export function bocas(m: Mundo): number {
  const chico = (nacio: number): boolean => m.minuto - nacio < 12 * 12 * MINUTOS_DIA;
  return 1 + (m.pareja ? 1 : 0) + m.hijos.reduce((s, h) => s + (h.estado === 'casa' ? (chico(h.nacio) ? PASAR.chico : 1) : 0), 0);
}
export const racion = (m: Mundo): number => PASAR.racion * bocas(m);
export const lenaQuePide = (m: Mundo): number => Math.ceil(PASAR.dias * (PASAR.lena[fecha(m).estacion] + PASAR.lenaPorPersona * (bocas(m) - 1)));

const aguaCerca = (m: Mundo, casa: Obra): boolean =>
  orillaAgua(casa.pos.x, casa.pos.y) < PASAR.agua || m.obras.some((o) => o.clase === 'pozo' && hecha(o) && dist(o.pos, casa.pos) <= PASAR.agua);

/** Cuántos puntos de comida alcanzan a comerse antes de pasarse, gastando parejo en los tres días. */
export function comidaQueAlcanza(m: Mundo, casa: Obra): number {
  const total = PASAR.dias * MINUTOS_DIA;
  const pide = racion(m);
  const bultos = despensa(m, casa).flat().filter((b) => esComible(b.articulo) && !pasada(b, m.minuto))
    .sort((a, b) => leQueda(a, m.minuto) - leQueda(b, m.minuto));
  let van = 0;
  for (const b of bultos) van = Math.max(van, Math.min(van + COMIDA[b.articulo as Comible] * b.cantidad, pide * Math.min(1, leQueda(b, m.minuto) / total)));
  return van;
}
export const lenaQueHay = (m: Mundo, casa: Obra): number => despensa(m, casa).flat().reduce((s, b) => s + (b.articulo === 'lena' ? b.cantidad : 0), 0);

export function estacionPosible(m: Mundo): VistaAlmanaque['estacionPosible'] {
  const gasta = `Comida para ${PASAR.dias} días (unos ${Math.ceil(racion(m) / COMIDA.charque)} charques) y ${lenaQuePide(m)} de leña.`;
  const no = (motivo: string) => ({ puede: false, motivo, gasta });
  const casa = enCasa(m);
  if (!casa) return no(m.obras.some((o) => o.clase === 'rancho' && hecha(o)) ? 'Tenés que estar en tu rancho.' : 'Te falta un rancho propio.');
  if (!aguaCerca(m, casa)) return no('No hay agua cerca: un pozo o un arroyo.');
  const hay = comidaQueAlcanza(m, casa);
  if (hay < racion(m)) return no(`No alcanza la comida: faltan unos ${Math.ceil((racion(m) - hay) / COMIDA.charque)} charques.`);
  const lena = lenaQueHay(m, casa);
  if (lena < lenaQuePide(m)) return no(`No alcanza la leña: faltan ${lenaQuePide(m) - lena}.`);
  return { puede: true, motivo: '', gasta };
}

export function almanaque(m: Mundo): VistaAlmanaque {
  const { mes, estacion } = fecha(m);
  return {
    titulo: mesDe(m.minuto), estacion, tiempo: TIEMPO[estacion],
    faenas: FAENAS.filter((f) => f.meses.includes(mes)).map((f) => f.texto),
    novedades: m.apuntes.slice(-10).reverse().map((a) => `${mesDe(a.minuto)}: ${a.texto}`),
    estacionPosible: estacionPosible(m),
  };
}
