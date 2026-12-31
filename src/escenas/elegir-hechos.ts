/** Qué hacen los botones de la pieza «hechos». Los de la charla empiezan con 'hechos-'. */
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Mundo, Pedido } from '../sim/tipos.ts';
import { CERRAR, panel, pedir, queDecir, type Respuesta } from './elegir-comun.ts';

export function eligeHechos(_m: Mundo, e: EstadoCampana, id: string): Respuesta | null {
  if (id === 'volver') return e.dato === undefined ? CERRAR : panel({ tipo: 'gente', quien: e.dato, vista: 'charla', paginas: null, pagina: 0, mensaje: '' }, true);
  const [boton, dato] = id.split(':') as [string, string?];
  // «volver» ya es cerrar el panel: dejar la columna va con otro nombre.
  const que = boton === 'volver-pago' ? 'volver' : boton;
  const pedido: Pedido = { tipo: 'campana', de: 'hechos', que, ...(dato === undefined ? {} : { dato }) };
  return pedir(pedido, (ok, dicho) => {
    // Lo que corre el reloj no deja nada que mirar.
    if (ok && (que === 'marchar' || que === 'esperarPlaya')) return CERRAR;
    return panel({ ...e, mensaje: queDecir(ok, dicho) });
  });
}
export const desdeCharlaHechos = (_m: Mundo, quien: string, id: string): Respuesta | null =>
  panel({ tipo: 'campana', de: 'hechos', vista: id.slice('hechos-'.length), dato: quien, mensaje: '' }, true);
