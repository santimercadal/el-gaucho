/** Qué hacen los botones de la pieza «razas». Los de la charla empiezan con 'razas-'. */
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import { CERRAR, panel, pedir, queDecir, type Respuesta } from './elegir-comun.ts';

export function eligeRazas(_m: Mundo, e: EstadoCampana, id: string): Respuesta | null {
  if (id === 'volver') return e.dato === undefined ? CERRAR : panel({ tipo: 'gente', quien: e.dato, vista: 'charla', paginas: null, pagina: 0, mensaje: '' }, true);
  const [que, resto] = id.split(':') as [string, string?];
  if (resto === undefined) return null;
  const dato = que === 'descornar' ? Number(resto) : e.dato;
  if (dato === undefined) return null;
  return pedir({ tipo: 'campana', de: 'razas', que: que === 'descornar' ? que : id, dato }, (ok, dicho) => panel({ ...e, mensaje: queDecir(ok, dicho) }));
}
export const desdeCharlaRazas = (_m: Mundo, quien: string, id: string): Respuesta | null =>
  panel({ tipo: 'campana', de: 'razas', vista: id.slice('razas-'.length), dato: quien, mensaje: '' }, true);
