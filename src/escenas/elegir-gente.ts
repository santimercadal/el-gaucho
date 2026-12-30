/** Qué hace cada botón de los paneles de tu gente. Sin Phaser. */
import type { Mundo, Pedido } from '../sim/tipos.ts';
import { companero } from '../sim/seguidores.ts';
import { panel, pedir, queDecir, type Respuesta } from './elegir-comun.ts';
import type { Estado } from './paneles.ts';

type De<T extends Estado['tipo']> = Extract<Estado, { tipo: T }>;
export const aTuGente = (mensaje = '', quien?: string): Respuesta => panel({ tipo: 'tuGente', vista: 'gente', mensaje, ...(quien === undefined ? {} : { quien }) }, true);

/** Si viene, se lo ve en la lista; si no, sigue la charla con lo que contestó. */
export const proponerle = (quien: string, sigue: (dicho: string) => Respuesta): Respuesta =>
  pedir({ tipo: 'proponer', quien }, (ok, dicho) => (ok ? aTuGente(dicho, quien) : sigue(queDecir(ok, dicho))));

export function eligeTuGente(m: Mundo, e: De<'tuGente'>, id: string): Respuesta | null {
  const [clase, ...resto] = id.split(':');
  const dato = resto.join(':');
  if (id === 'familia') return panel({ tipo: 'familia', mensaje: '' }, true);
  if (id === 'repartir') return panel({ tipo: 'tuGente', vista: 'repartir', mensaje: '' }, true);
  if (clase === 'c') return aTuGente('', dato);
  if (clase === 'r') return pedir({ tipo: 'repartir', cuanto: Number(dato) }, (ok, dicho) => (ok ? aTuGente(dicho) : panel({ ...e, mensaje: queDecir(ok, dicho) })));
  const quien = e.quien;
  if (id === 'volver' && (quien === undefined || e.vista === 'gente')) return aTuGente();
  if (quien === undefined || !companero(m, quien)) return aTuGente();
  if (id === 'volver' || id === 'no') return aTuGente('', quien);
  if (id === 'mandar' || id === 'caballos' || id === 'despedir') return panel({ tipo: 'tuGente', quien, vista: id, mensaje: '' }, true);
  const luego = (pedido: Pedido): Respuesta => pedir(pedido, (ok, dicho) => aTuGente(queDecir(ok, dicho), companero(m, quien) ? quien : undefined));
  if (clase === 'm') return luego({ tipo: 'mandar', quien, que: dato as Extract<Pedido, { tipo: 'mandar' }>['que'] });
  if (clase === 'k') return luego({ tipo: 'cumplir', quien, caballo: Number(dato) });
  if (id === 'cumplir') return luego({ tipo: 'cumplir', quien });
  if (id === 'curar') return luego({ tipo: 'curarA', quien });
  if (id === 'aprender') return luego({ tipo: 'aprenderDe', quien });
  if (id === 'despedir-si') return luego({ tipo: 'despedir', quien });
  return null;
}
