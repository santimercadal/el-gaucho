/** Lo que comparten las respuestas de los paneles. Sin Phaser. */
import type { ClaseObra, Manera, Pedido, Sucesor } from '../sim/tipos.ts';
import type { Estado } from './paneles.ts';

export type Respuesta =
  | { a: 'cerrar' } | { a: 'menu' } | /** Otra vida, otro año: el campo se arma de nuevo. */ { a: 'amanecer' } | { a: 'heredar'; quien: Sucesor } | { a: 'colocar'; obra: ClaseObra; manera?: Manera }
  /** nuevo: es otro panel, el foco arranca de cero. */
  | { a: 'panel'; estado: Estado; nuevo?: boolean }
  /** dicho: los carteles que contestó la simulación. */
  | { a: 'pedir'; pedido: Pedido; luego: (ok: boolean, dicho: string) => Respuesta };

export const CERRAR: Respuesta = { a: 'cerrar' };
export const panel = (estado: Estado, nuevo = false): Respuesta => ({ a: 'panel', estado, nuevo });
export const NO = 'Ahora no se puede.';
export const pedir = (pedido: Pedido, luego: (ok: boolean, dicho: string) => Respuesta): Respuesta => ({ a: 'pedir', pedido, luego });
export const queDecir = (ok: boolean, dicho: string, si = ''): string => dicho || (ok ? si : NO);
