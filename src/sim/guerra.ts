/** Pieza «guerra» de las campañas: contrato en docs/etapa-9.md. Por ahora, vacía. */
import type { AccionCampana, Figurante, PedidoCampana, Utileria } from './tipos-campana.ts';
import type { IdBando } from './tipos-bandos.ts';
import type { Guerra } from './tipos-guerra.ts';
import type { Mundo, Orden, Pedido } from './tipos.ts';

export const guerraNuevo = (): { guerra: Guerra } => ({ guerra: { version: 1 } });
/** Lo que ofrece el botón, a pie o a caballo. */
export const accionGuerra = (_m: Mundo): AccionCampana | null => null;
/** Con la gesta a la vista, cada cuadro: nueva es el toque recién hecho. true: las manos están ocupadas y no se anda. */
export const gestarGuerra = (_m: Mundo, _orden: Orden, _nueva: boolean, _dt: number): boolean => false;
export function moverGuerra(_m: Mundo, _dt: number): void { /* cada cuadro */ }
export function correrGuerra(_m: Mundo, _antes: number): void { /* con el reloj, también durmiendo */ }
export const pedidoGuerra = (_m: Mundo, _p: PedidoCampana): boolean => false;
export function trasGuerra(_m: Mundo, _p: Pedido, _pasar: (m: Mundo, minutos: number) => void): void { /* lo que lleva tiempo */ }
export function heredarGuerra(m: Mundo, _sigue: boolean): void { Object.assign(m, guerraNuevo()); }
export function validarGuerra(_dato: unknown, m: Mundo): void { Object.assign(m, guerraNuevo()); }
/** Lo que hay que dibujar cerca de quien juega. */
export const figurantesGuerra = (_m: Mundo): readonly Figurante[] => [];
export const utileriaGuerra = (_m: Mundo): readonly Utileria[] => [];

// ---------- Lo que usan las otras piezas (firmas fijas) ----------
export const NOMBRE_GRADO = ['soldado', 'cabo', 'sargento', 'alférez', 'capitán'] as const;
/** 0 a 4. El bando propio también tiene grado. */
export const gradoDe = (_m: Mundo, _bando: IdBando | 'propio'): number => 0;
/** Está en el campo, un día de pelea, con las fuerzas formadas. */
export const enBatalla = (_m: Mundo): boolean => false;
/** Suma o resta lo que se tiene en cuenta para el grado. */
export function sumarMerito(_m: Mundo, _bando: IdBando | 'propio', _cuanto: number): void { /* la pieza guerra */ }
