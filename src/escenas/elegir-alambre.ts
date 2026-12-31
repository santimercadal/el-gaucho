/** Qué hacen los botones de la pieza «alambre». Los de la charla empiezan con 'alambre-'. */
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import { CERRAR, panel, pedir, queDecir, type Respuesta } from './elegir-comun.ts';

export function eligeAlambre(_m: Mundo, e: EstadoCampana, id: string): Respuesta | null {
  if (id === 'volver') return CERRAR;
  // Lo que cierra el trato, o manda a trabajar, no deja nada que mirar en el panel.
  return pedir({ tipo: 'campana', de: 'alambre', que: id }, (ok, dicho) => (ok && id !== 'discutir' ? CERRAR : panel({ ...e, mensaje: queDecir(ok, dicho) })));
}
export const desdeCharlaAlambre = (_m: Mundo, quien: string, id: string): Respuesta | null => (id !== 'alambre-porteras' ? null
  : pedir({ tipo: 'campana', de: 'alambre', que: 'pagarPorteras' }, (ok, dicho) => panel({ tipo: 'gente', quien, vista: 'charla', paginas: null, pagina: 0, mensaje: queDecir(ok, dicho) })));
