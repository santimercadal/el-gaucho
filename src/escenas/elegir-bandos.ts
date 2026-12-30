/** Qué hacen los botones de los bandos. Sin Phaser. */
import { DIVISAS, porQueNoLevantar } from '../sim/bandos.ts';
import { limpiarNombre } from '../sim/guardado.ts';
import type { Mundo, Pedido } from '../sim/tipos.ts';
import type { EstadoBando } from '../sim/tipos-bandos.ts';
import { CERRAR, panel, pedir, queDecir, type Respuesta } from './elegir-comun.ts';

const ver = (vista: string, quien?: string, mensaje = ''): Respuesta => panel({ tipo: 'bando', vista, mensaje, ...(quien === undefined ? {} : { quien }) }, true);

/** Un botón 'bandos-…' apretado desde la charla con quien. */
export const desdeCharlaBandos = (_m: Mundo, quien: string, id: string): Respuesta | null =>
  id === 'bandos-causa' ? ver('causa', quien) : id === 'bandos-opina' ? ver('opina', quien) : null;

export function eligeBandos(m: Mundo, e: EstadoBando, id: string): Respuesta | null {
  const quien = e.quien;
  const luego = (pedido: Pedido, vista: string, con = quien): Respuesta => pedir(pedido, (ok, dicho) => ver(vista, con, queDecir(ok, dicho)));
  if (id === 'volver') {
    if (e.vista === 'levantar' || e.vista === 'dejar' || e.vista === 'soltar') return ver('bando');
    if (quien === undefined) return panel({ tipo: 'tuGente', vista: 'gente', mensaje: '' }, true);
    return m.gente.some((g) => g.quien === quien) ? panel({ tipo: 'gente', quien, vista: 'charla', paginas: null, pagina: 0, mensaje: '' }, true) : CERRAR;
  }
  if (quien !== undefined) {
    if (id === 'jurar' || id === 'negar' || id === 'tomar' || id === 'entregar') return luego({ tipo: 'bando', que: id, dato: quien }, 'causa');
    return null;
  }
  if (id === 'levantar') {
    const no = porQueNoLevantar(m);
    return no ? panel({ ...e, mensaje: no }) : panel({ tipo: 'bando', vista: 'levantar', mensaje: '', nombre: '', divisa: 0 }, true);
  }
  if (id === 'dejar' || id === 'soltar') return ver(id);
  if (id === 'dejar-si') return luego({ tipo: 'bando', que: 'dejar' }, 'bando');
  if (id === 'soltar-si') return luego({ tipo: 'bando', que: 'soltar' }, 'bando');
  if (id === 'color') return panel({ ...e, divisa: ((e.divisa ?? 0) + 1) % DIVISAS.length, mensaje: '' });
  if (id === 'nombrar') {
    const nombre = limpiarNombre(e.nombre ?? '');
    if (!nombre) return panel({ ...e, mensaje: 'Escribile un nombre.' });
    return pedir({ tipo: 'bando', que: 'levantar', nombre, dato: e.divisa ?? 0 }, (ok, dicho) => (ok ? ver('bando', undefined, dicho) : panel({ ...e, mensaje: queDecir(ok, dicho) })));
  }
  return null;
}
