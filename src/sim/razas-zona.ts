/**
 * Lo de las razas que no necesita el Mundo entero: cómo se llama cada dibujo, cuánto vale cada vaca
 * y dónde aparecen las mestizas. Lo importan el ganado, la fauna y el guardado, así que no puede dar la vuelta.
 */
import { azar as deCelda } from '../arte/lienzo.ts';
import { enMapa, type Punto } from './pais.ts';
import { esInglesa, sitiosCerca } from './sitios.ts';
import { CAMPO, VALOR } from './numeros-razas.ts';
import { PELOS_DE, RAZAS, SIN_CUERNOS, type Clave, type Fina, type Raza } from './tipos-razas.ts';
import type { Vaca } from './tipos.ts';

export const claveDe = (v: Pick<Vaca, 'raza'>): Clave => v.raza ?? 'criolla';
export const esFina = (r: Clave): r is Fina => r === 'durham' || r === 'hereford' || r === 'angus';
export const sinCuernos = (v: Pick<Vaca, 'raza' | 'mocha'>): boolean => v.mocha === true || SIN_CUERNOS.includes(claveDe(v));

/** El nombre del cuadro en objetos.png para cada vaca, en cualquier estado. */
export function cuadroVaca(v: Pick<Vaca, 'id' | 'variante' | 'paso' | 'estado' | 'raza' | 'mocha' | 'ternera'>): string {
  if (v.estado === 'osamenta') return `osamenta-${sinCuernos(v) ? 'mocha-' : ''}${Math.abs(v.id) % 2}`;
  const clave = claveDe(v);
  const pelo = v.variante % PELOS_DE[clave];
  // La marca de mocha solo hace falta en las que de otro modo tendrían cuernos.
  const m = v.mocha && !SIN_CUERNOS.includes(clave) ? 'm' : '';
  if (v.estado === 'muerta') return clave === 'criolla' && !m ? `vaca-caida-${pelo}` : `vaca-caida-${clave}-${pelo}${m}`;
  const paso = v.paso ? `-${v.paso}` : '';
  // Las terneras todavía no tienen cuernos.
  if (v.ternera !== undefined) return `ternera-${clave}-${pelo}${paso}`;
  return clave === 'criolla' && !m ? `vaca-${pelo}${paso}` : `vaca-${clave}-${pelo}${m}${paso}`;
}

/** La que se repone en su lugar de nacimiento vuelve a ser la criolla de siempre. */
export function soltarRaza(v: Vaca): void {
  delete v.raza;
  delete v.mocha;
  delete v.ternera;
  delete v.flaca;
}

/** Cuánto multiplica la raza lo que se paga por esa vaca o por su carne. Flaca, no vale de más. */
export function valorPorRaza(v: Pick<Vaca, 'raza' | 'mocha' | 'flaca'>, anio: number): number {
  if (v.flaca) return 1;
  const base = v.raza === undefined ? 1 : esFina(v.raza) ? VALOR.fina : anio >= VALOR.pagan ? VALOR.mestiza : VALOR.mestizaAntes;
  return v.mocha ? base * VALOR.mocha : base;
}

/** 0 a 1: qué tan cerca se está del río Uruguay o de la costa del Plata, por donde entran los toros. */
export function cercaniaPuerto(p: Punto): number {
  const oeste = enMapa(CAMPO.lonRio, 0).x;
  const centro = enMapa(CAMPO.lonAdentro, 0).x;
  const sur = enMapa(0, CAMPO.latCosta).y;
  const norte = enMapa(0, CAMPO.latAdentro).y;
  const de = (v: number, lejos: number, cerca: number): number => Math.max(0, Math.min(1, (v - lejos) / (cerca - lejos)));
  return Math.max(de(p.x, centro, oeste), de(p.y, norte, sur));
}
/** El año desde el que se consiguen toros finos en ese campo. */
export const anioDeRaza = (p: Punto): number => CAMPO.desde + Math.round((1 - cercaniaPuerto(p)) * CAMPO.atraso);
/** Qué toros se consiguen ahí ese año. Antes de 1860, ninguno. */
export function torosEn(p: Punto, anio: number): Fina[] {
  if (anio < anioDeRaza(p)) return [];
  return anio >= CAMPO.hereford ? ['durham', 'hereford', 'angus'] : ['durham', 'angus'];
}
/** Qué parte del ganado con dueño es mestiza ahí ese año. */
export function parteMestiza(p: Punto, anio: number): number {
  const desde = anioDeRaza(p);
  if (anio < desde) return 0;
  const { ingleses: q, en1880: [adentro, puerto], en1900 } = CAMPO;
  if (sitiosCerca(p.x, p.y).some((s) => esInglesa(s, anio) && Math.hypot(s.pos.x - p.x, s.pos.y - p.y) < q.radio)) return Math.min(q.tope, q.empieza + (anio - desde) * q.porAnio);
  const en1880 = adentro! + (puerto! - adentro!) * cercaniaPuerto(p);
  return anio <= 1880 ? en1880 * ((anio - desde + 1) / (1881 - desde)) : Math.min(en1900, en1880 + ((en1900 - en1880) * (anio - 1880)) / 20);
}
/** La raza de la vaca k de la tropa del cuadrado (bx, by): sin azar de la partida, siempre la misma. */
export function razaDeZona(bx: number, by: number, k: number, p: Punto, anio: number): Raza | undefined {
  const toros = torosEn(p, anio);
  if (!toros.length) return undefined;
  if (deCelda(bx * 8 + k, by, 1860) >= parteMestiza(p, anio)) return undefined;
  // Toda la tropa tiende a la sangre del mismo toro.
  return `mestiza-${toros[Math.floor(deCelda(bx, by, 1861) * toros.length)]!}`;
}

/** Lo guardado de una vaca que no viene de fábrica: solo lo que sea válido. */
export function razaGuardada(dato: unknown, minuto: number): Pick<Vaca, 'raza' | 'mocha' | 'ternera' | 'flaca'> {
  const de = (k: string): unknown => (typeof dato === 'object' && dato !== null && Object.hasOwn(dato, k) ? (dato as Record<string, unknown>)[k] : undefined);
  const raza = RAZAS.find((r) => r === de('raza'));
  const ternera = de('ternera');
  return {
    ...(raza ? { raza } : {}),
    ...(de('mocha') === true ? { mocha: true as const } : {}),
    ...(typeof ternera === 'number' && ternera >= 0 && ternera <= minuto ? { ternera } : {}),
    ...(de('flaca') === true && raza ? { flaca: true as const } : {}),
  };
}
