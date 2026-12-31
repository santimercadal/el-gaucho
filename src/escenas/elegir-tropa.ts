/** Qué hacen los botones de la pieza «tropa». Sin Phaser. */
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import { CERRAR, panel, pedir, queDecir, type Respuesta } from './elegir-comun.ts';

export function eligeTropa(_m: Mundo, e: EstadoCampana, id: string): Respuesta | null {
  if (id === 'chau') return CERRAR;
  if (id === 'ver:irse') return panel({ ...e, vista: 'irse', mensaje: '' }, true);
  if (id === 'volver') return panel({ ...e, vista: 'gente', mensaje: '' }, true);
  const [que, dato] = id.split(':') as [string, string?];
  if (!['enganchar', 'licencia', 'cobrar', 'vales', 'curar', 'desertar', 'requisa'].includes(que)) return null;
  const valor = dato === undefined ? {} : { dato: que === 'enganchar' ? Number(dato) : dato };
  return pedir({ tipo: 'campana', de: 'tropa', que, ...valor }, (ok, dicho) =>
    // Lo que se termina con el pedido no deja nada que mirar; lo dicho queda en pantalla.
    (ok && (que === 'desertar' || que === 'requisa') ? CERRAR : panel({ ...e, mensaje: queDecir(ok, dicho) })));
}
export const desdeCharlaTropa = (_m: Mundo, _quien: string, _id: string): Respuesta | null => null;
