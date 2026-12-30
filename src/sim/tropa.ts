/** Pieza «tropa» de las campañas: contrato en docs/etapa-9.md. Por ahora, vacía. */
import type { AccionCampana, Figurante, PedidoCampana, Utileria } from './tipos-campana.ts';
import type { Campamento0 } from './campanas.ts';
import type { IdBando } from './tipos-bandos.ts';
import type { Tropa } from './tipos-tropa.ts';
import type { Mundo, Orden, Pedido } from './tipos.ts';

export const tropaNuevo = (): { tropa: Tropa } => ({ tropa: { version: 1 } });
/** Lo que ofrece el botón, a pie o a caballo. */
export const accionTropa = (_m: Mundo): AccionCampana | null => null;
/** Con la gesta a la vista, cada cuadro: nueva es el toque recién hecho. true: las manos están ocupadas y no se anda. */
export const gestarTropa = (_m: Mundo, _orden: Orden, _nueva: boolean, _dt: number): boolean => false;
export function moverTropa(_m: Mundo, _dt: number): void { /* cada cuadro */ }
export function correrTropa(_m: Mundo, _antes: number): void { /* con el reloj, también durmiendo */ }
export const pedidoTropa = (_m: Mundo, _p: PedidoCampana): boolean => false;
export function trasTropa(_m: Mundo, _p: Pedido, _pasar: (m: Mundo, minutos: number) => void): void { /* lo que lleva tiempo */ }
export function heredarTropa(m: Mundo, _sigue: boolean): void { Object.assign(m, tropaNuevo()); }
export function validarTropa(_dato: unknown, m: Mundo): void { Object.assign(m, tropaNuevo()); }
/** Lo que hay que dibujar cerca de quien juega. */
export const figurantesTropa = (_m: Mundo): readonly Figurante[] => [];
export const utileriaTropa = (_m: Mundo): readonly Utileria[] => [];

// ---------- Lo que usan las otras piezas (firmas fijas) ----------
/** Con quién diste la palabra, o null. */
export const enganchado = (_m: Mundo): IdBando | null => null;
/** Se anota una falta: no estuviste donde tenías que estar. */
export function faltar(_m: Mundo): void { /* la pieza tropa */ }
/** Te fuiste sin permiso: te buscan los tuyos. */
export function desertar(_m: Mundo): void { /* la pieza tropa */ }
/** El campamento en el que se está parado, o null. */
export const campamentoCerca = (_m: Mundo): Campamento0 | null => null;
