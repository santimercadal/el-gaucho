/** Qué hacen los botones de la pieza «sueltos». Los de la charla empiezan con 'sueltos-'. */
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import { CERRAR, panel, pedir, queDecir, type Respuesta } from './elegir-comun.ts';

export function eligeSueltos(_m: Mundo, e: EstadoCampana, id: string): Respuesta | null {
  if (id === 'volver') return panel({ ...e, vista: 'gente', mensaje: '' }, true);
  if (id.startsWith('ver-')) return panel({ ...e, vista: id.slice(4), mensaje: '' }, true);
  const dato = e.dato;
  return pedir({ tipo: 'campana', de: 'sueltos', que: id, ...(dato === undefined ? {} : { dato }) }, (ok, dicho) => {
    // Lo que corre el reloj o te pone en marcha no deja nada que mirar.
    if (ok && (id === 'fogon' || id === 'voy' || id === 'sumar')) return CERRAR;
    return panel({ ...e, vista: e.vista === 'trama' ? 'gente' : e.vista, mensaje: queDecir(ok, dicho) });
  });
}
export const desdeCharlaSueltos = (_m: Mundo, _quien: string, _id: string): Respuesta | null => null;
