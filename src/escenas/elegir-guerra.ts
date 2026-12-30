/** Qué hacen los botones de la pieza «guerra». Los de la charla empiezan con 'guerra-'. */
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import type { Respuesta } from './elegir-comun.ts';

export const eligeGuerra = (_m: Mundo, _e: EstadoCampana, _id: string): Respuesta | null => null;
export const desdeCharlaGuerra = (_m: Mundo, _quien: string, _id: string): Respuesta | null => null;
