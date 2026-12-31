/** Qué hacen los botones de la pieza «anos». */
import { loQueCuenta } from '../sim/anos.ts';
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import { CERRAR, panel, pedir, queDecir, type Respuesta } from './elegir-comun.ts';

const ver = (vista: string, dato?: string): Respuesta => panel({ tipo: 'campana', de: 'anos', vista, ...(dato === undefined ? {} : { dato }), mensaje: '' }, true);
export function eligeAnos(m: Mundo, e: EstadoCampana, id: string): Respuesta | null {
  const [boton, dato] = id.split(':') as [string, string?];
  switch (boton) {
    case 'volver': return CERRAR;
    case 'atras': return ver('salto');
    case 'quien': case 'libro': return ver(boton);
    case 'c': return ver('sigue', dato);
    case 'seguro': return ver('seguro', e.dato);
    case 'no': return ver('sigue', e.dato);
    case 'hoja': return ver('libro', dato);
    case 'amanecer': return { a: 'amanecer' };
    case 'saltar': return pedir({ tipo: 'campana', de: 'anos', que: 'saltar', dato: e.dato ?? '' }, (ok, dicho) => (ok ? ver('llegada') : panel({ ...e, mensaje: queDecir(ok, dicho) })));
    case 'contar': {
      // Se arma antes de pedir: después, ya va por el siguiente.
      const texto = loQueCuenta(m);
      return pedir({ tipo: 'campana', de: 'anos', que: 'contar' }, (ok, dicho) => (ok ? ver('viejo', texto) : panel({ ...e, mensaje: queDecir(ok, dicho) })));
    }
    case 'en': return pedir({ tipo: 'campana', de: 'anos', que: 'enterrar', dato: dato ?? '' }, (ok, dicho) => (ok ? CERRAR : panel({ ...e, mensaje: queDecir(ok, dicho) })));
    default: return null;
  }
}
/** Desde el almanaque. */
export const desdeAlmanaque = (id: string): Respuesta | null => (id === 'anos-salto' || id === 'anos-libro' ? ver(id.slice('anos-'.length)) : null);
export const desdeCharlaAnos = (_m: Mundo, _quien: string, _id: string): Respuesta | null => null;
