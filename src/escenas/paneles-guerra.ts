/** Paneles de la pieza «guerra». */
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import type { Opcion, Panel } from './paneles.ts';

export const deGuerra = (_m: Mundo, e: EstadoCampana): Panel => ({ titulo: '…', cerrar: true, parrafos: [{ texto: e.mensaje || '…' }], lista: [], pie: [] });
/** Botones que se suman a la charla con quien. */
export const botonesGuerra = (_m: Mundo, _quien: string): Opcion[] => [];
