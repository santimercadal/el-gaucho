/** Qué hacen los botones de la pieza «guerra». Sin Phaser. */
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import { CERRAR, panel, pedir, queDecir, type Respuesta } from './elegir-comun.ts';

const DE_PRESO = ['fugarse', 'noche', 'conversar', 'servir', 'esperar'];
export function eligeGuerra(m: Mundo, e: EstadoCampana, id: string): Respuesta | null {
  if (id === 'chau') return CERRAR;
  if (id === 'menu') return { a: 'menu' };
  const hacer = (que: string, dato?: string): Respuesta => pedir({ tipo: 'campana', de: 'guerra', que, ...(dato ? { dato } : {}) }, (ok, dicho) => panel({ ...e, vista: e.vista === 'rematar' ? 'rendido' : e.vista, mensaje: queDecir(ok, dicho) }, true));
  if (DE_PRESO.includes(id)) return m.guerra.preso ? hacer(id) : null;
  if (id === 'volver') return panel({ ...e, vista: 'rendido', mensaje: '' }, true);
  const [clase, uno, dos] = id.split(':');
  if (uno === undefined || dos === undefined) return null;
  if (clase === 'mas') return panel({ ...e, dato: `${uno}:${dos}`, mensaje: '' });
  if (clase === 'ver' && uno === 'rematar') return panel({ ...e, vista: 'rematar', dato: dos, mensaje: '' }, true);
  return clase === 'presentarse' || clase === 'rendido' ? hacer(clase, `${uno}:${dos}`) : null;
}
export const desdeCharlaGuerra = (_m: Mundo, _quien: string, _id: string): Respuesta | null => null;
