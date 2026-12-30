/** Qué hacen los botones de la ciudad. Sin Phaser. */
import type { Mundo, Pedido } from '../sim/tipos.ts';
import type { EstadoCiudad } from '../sim/tipos-ciudad.ts';
import { CERRAR, panel, pedir, queDecir, type Respuesta } from './elegir-comun.ts';

/** Un botón 'ciudad-…' apretado desde la charla con quien. */
export const desdeCharlaCiudad = (_m: Mundo, quien: string, id: string): Respuesta | null =>
  panel({ tipo: 'ciudad', vista: id.slice('ciudad-'.length), quien, mensaje: '' }, true);

export function eligeCiudad(_m: Mundo, e: EstadoCiudad, id: string): Respuesta | null {
  const [que, ...resto] = id.split(':') as [string, ...string[]];
  const dato = resto.join(':');
  if (id === 'vuelta') return CERRAR;
  if (e.tipo === 'ciudad') {
    if (id === 'volver') {
      if (e.vista === 'guardar' || e.vista === 'sacar') return panel({ tipo: 'ciudad', vista: 'cuarto', mensaje: '' }, true);
      return e.quien === undefined ? CERRAR : panel({ tipo: 'gente', quien: e.quien, vista: 'charla', paginas: null, pagina: 0, mensaje: '' }, true);
    }
    if (que === 'ver') return panel({ tipo: 'ciudad', vista: dato, mensaje: '' }, true);
  }
  // En el arcón el verbo es la misma vista: 'guardar:2', 'sacar:plata'.
  const numero = dato !== '' && /^\d+$/.test(dato) ? Number(dato) : dato;
  const pedido: Pedido = { tipo: 'ciudad', que, ...(dato === '' ? {} : { dato: numero }) };
  return pedir(pedido, (ok, dicho) => {
    // Irse a dormir o pasar el portón no deja nada que mirar; lo dicho queda en pantalla.
    if (ok && (que === 'dormir' || e.tipo === 'guardia')) return CERRAR;
    const mensaje = queDecir(ok, dicho);
    if (e.tipo === 'guardia') return panel({ tipo: 'guardia', mensaje });
    if (ok && que === 'tambores') return panel({ ...e, vista: 'tambores', mensaje }, true);
    return panel({ ...e, mensaje });
  });
}
