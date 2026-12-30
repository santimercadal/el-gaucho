/** Paneles de la pieza «tropa». */
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import type { Opcion, Panel } from './paneles.ts';

export const deTropa = (_m: Mundo, e: EstadoCampana): Panel => ({ titulo: '…', cerrar: true, parrafos: [{ texto: e.mensaje || '…' }], lista: [], pie: [] });
/** Botones que se suman a la charla con quien. */
export const botonesTropa = (_m: Mundo, _quien: string): Opcion[] => [];
