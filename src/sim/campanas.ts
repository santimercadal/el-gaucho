/**
 * El calendario de la guerra: qué pasó, cuándo, dónde y quién ganó. Datos y cuentas, sin estado y sin importar nada pesado.
 * Nadie cambia estas fechas jugando. Un mes del almanaque es un día de juego. Lo dudoso, en docs/etapa-9.md.
 */
import type { Punto } from './mapa.ts';
import { MINUTOS_DIA, mes, mesDe } from './tiempo.ts';
import type { IdBando } from './tipos-bandos.ts';

export type Lado = IdBando | 'ingles';
export const IDS_BATALLA = ['cardal', 'piedras', 'cerrito', 'guayabos', 'indiaMuerta', 'catalan', 'tacuarembo', 'rincon', 'sarandi', 'ituzaingo'] as const;
export type IdBatalla = (typeof IDS_BATALLA)[number];
export type Batalla0 = {
  id: IdBatalla; nombre: string; /** Mes corrido. */ mes: number; /** Centro del campo: seco y parejo en 560 × 340 para cada lado. */ pos: Punto;
  /** El 0 forma al oeste y el 1 al este. */ lados: readonly [Lado, Lado]; gana: 0 | 1;
  /** Hombres de cada lado, para contarlo. */ hombres: readonly [number, number];
  /** Horas del día en que se arrima la gente, empieza y termina. */ junta: number; empieza: number; termina: number;
  /** Cañones de cada lado. */ canones: readonly [number, number];
};
const b = (id: IdBatalla, nombre: string, anio: number, m: number, pos: [number, number], lados: [Lado, Lado], gana: 0 | 1, hombres: [number, number], horas: [number, number, number], canones: [number, number]): Batalla0 =>
  ({ id, nombre, mes: mes(anio, m), pos: { x: pos[0], y: pos[1] }, lados, gana, hombres, junta: horas[0], empieza: horas[1], termina: horas[2], canones });
export const BATALLAS: readonly Batalla0[] = [
  b('cardal', 'el Cardal', 1807, 1, [10576, 36066], ['realista', 'ingles'], 1, [2300, 3000], [6, 9, 13], [2, 2]),
  b('piedras', 'Las Piedras', 1811, 5, [9364, 31937], ['realista', 'artiguista'], 1, [1230, 1100], [7, 11, 17], [2, 1]),
  b('cerrito', 'el Cerrito', 1812, 12, [9670, 35000], ['porteno', 'realista'], 0, [2000, 1600], [5, 8, 13], [1, 2]),
  b('guayabos', 'Guayabos', 1815, 1, [-11328, -56508], ['artiguista', 'porteno'], 0, [1500, 800], [8, 12, 17], [0, 1]),
  b('indiaMuerta', 'India Muerta', 1816, 11, [54923, 6096], ['artiguista', 'portugues'], 1, [1700, 950], [7, 10, 15], [0, 2]),
  b('catalan', 'el Catalán', 1817, 1, [7761, -72492], ['artiguista', 'portugues'], 1, [3400, 2500], [4, 6, 11], [1, 2]),
  b('tacuarembo', 'Tacuarembó', 1820, 1, [14917, -47068], ['portugues', 'artiguista'], 0, [3000, 2500], [5, 8, 12], [2, 1]),
  b('rincon', 'el Rincón', 1825, 9, [-32663, -15216], ['portugues', 'artiguista'], 1, [700, 250], [6, 9, 13], [0, 0]),
  b('sarandi', 'Sarandí', 1825, 10, [5740, 5563], ['artiguista', 'portugues'], 0, [2000, 2000], [6, 9, 14], [1, 0]),
  b('ituzaingo', 'Ituzaingó', 1827, 2, [36521, -87576], ['porteno', 'portugues'], 0, [7700, 6300], [4, 7, 14], [2, 2]),
];
export const laBatalla = (id: string): Batalla0 | undefined => BATALLAS.find((q) => q.id === id);
/** La que se pelea este mes. */
export const batallaDelMes = (minuto: number): Batalla0 | null => { const k = mesDe(minuto); return BATALLAS.find((q) => q.mes === k) ?? null; };
/** La próxima, con los meses que faltan (0: este mes), hasta tantos meses adelante. */
export function batallaQueViene(minuto: number, hasta = 2): { batalla: Batalla0; faltan: number } | null {
  const k = mesDe(minuto);
  const q = BATALLAS.find((z) => z.mes >= k && z.mes - k <= hasta);
  return q ? { batalla: q, faltan: q.mes - k } : null;
}
/** ¿De qué lado se puede formar siendo de ese bando? Orientales y porteños pelearon juntos en 1812 y en 1827. */
export function ladoDe(q: Batalla0, bando: IdBando): 0 | 1 | null {
  const i = q.lados.indexOf(bando);
  if (i >= 0) return i as 0 | 1;
  if (bando === 'artiguista' && (q.id === 'cerrito' || q.id === 'ituzaingo')) return 0;
  return bando === 'porteno' && q.id === 'piedras' ? 1 : null;
}

export type Campamento0 = { id: string; nombre: string; bando: IdBando; /** Meses corridos; hasta no se incluye. */ desde: number; hasta: number; pos: Punto; /** Quien manda ahí. */ jefe: string; /** Gente que se dice que hay. */ cuantos: number };
const c = (id: string, nombre: string, bando: IdBando, desde: number, hasta: number, x: number, y: number, jefe: string, cuantos: number): Campamento0 => ({ id, nombre, bando, desde, hasta, pos: { x, y }, jefe, cuantos });
/** Secos y parejos en 280 × 200 para cada lado. */
export const CAMPAMENTOS: readonly Campamento0[] = [
  c('mercedes', 'el campo de Mercedes', 'artiguista', mes(1811, 3), mes(1811, 5), -29294, -6425, 'Benavídez', 300),
  c('sitio-1', 'el campo del Cerrito', 'artiguista', mes(1811, 6), mes(1811, 11), 9446, 35267, 'Artigas', 2000),
  c('ayui', 'el campamento del Ayuí', 'artiguista', mes(1812, 6), mes(1812, 10), -30417, -58373, 'Artigas', 6000),
  c('sitio-2', 'el campo sitiador', 'porteno', mes(1812, 10), mes(1814, 7), 9446, 35267, 'Rondeau', 3000),
  c('purificacion', 'Purificación', 'artiguista', mes(1815, 5), mes(1818, 5), -32214, -40524, 'Artigas', 1500),
  c('lecor', 'el campo de Lecor', 'portugues', mes(1817, 2), mes(1820, 9), 10681, 34068, 'Lecor', 4000),
  c('norte', 'el campo del norte', 'artiguista', mes(1818, 6), mes(1820, 2), 6639, -52512, 'Artigas', 1200),
  c('florida', 'el campo de la Florida', 'artiguista', mes(1825, 5), mes(1826, 3), 9109, 14621, 'Lavalleja', 1000),
  c('durazno', 'el campo del Durazno', 'porteno', mes(1826, 3), mes(1828, 11), 2147, -4534, 'Alvear', 4000),
];
export const campamentosDe = (minuto: number): Campamento0[] => { const k = mesDe(minuto); return CAMPAMENTOS.filter((q) => k >= q.desde && k < q.hasta); };

/** El Éxodo: la columna sale del Cerrito a fin de octubre de 1811 y llega al Ayuí en junio de 1812. */
export const EXODO = { sale: mes(1811, 11), llega: mes(1812, 6), vuelve: mes(1812, 10) };
/** La de la diagonal roja es de enero de 1815: antes, los de Artigas formaban sin bandera propia. */
export const hayBandera = (lado: Lado, k: number): boolean => lado !== 'artiguista' || k >= mes(1815, 1);
/** Donde el campo es de la batalla o del campamento no crece monte: medio ancho y medio alto. */
export const CLAROS: readonly { pos: Punto; rx: number; ry: number }[] = [
  ...BATALLAS.map((q) => ({ pos: q.pos, rx: 520, ry: 300 })), ...CAMPAMENTOS.map((q) => ({ pos: q.pos, rx: 270, ry: 190 })),
];
/** Minuto en que empieza ese mes corrido (marzo de 1797 es el 2). */
export const minutoDelMes = (k: number): number => (k - 2) * MINUTOS_DIA;
