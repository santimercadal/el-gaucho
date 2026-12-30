/** Pieza «hechos» de las campañas: contrato en docs/etapa-9.md. Por ahora, vacía. */
import type { AccionCampana, Figurante, PedidoCampana, Utileria } from './tipos-campana.ts';
import type { Hechos } from './tipos-hechos.ts';
import type { Mundo, Orden, Pedido } from './tipos.ts';

export const hechosNuevo = (): { gesta: Hechos } => ({ gesta: { version: 1 } });
/** Lo que ofrece el botón, a pie o a caballo. */
export const accionHechos = (_m: Mundo): AccionCampana | null => null;
/** Con la gesta a la vista, cada cuadro: nueva es el toque recién hecho. true: las manos están ocupadas y no se anda. */
export const gestarHechos = (_m: Mundo, _orden: Orden, _nueva: boolean, _dt: number): boolean => false;
export function moverHechos(_m: Mundo, _dt: number): void { /* cada cuadro */ }
export function correrHechos(_m: Mundo, _antes: number): void { /* con el reloj, también durmiendo */ }
export const pedidoHechos = (_m: Mundo, _p: PedidoCampana): boolean => false;
export function trasHechos(_m: Mundo, _p: Pedido, _pasar: (m: Mundo, minutos: number) => void): void { /* lo que lleva tiempo */ }
export function heredarHechos(m: Mundo, _sigue: boolean): void { Object.assign(m, hechosNuevo()); }
export function validarHechos(_dato: unknown, m: Mundo): void { Object.assign(m, hechosNuevo()); }
/** Lo que hay que dibujar cerca de quien juega. */
export const figurantesHechos = (_m: Mundo): readonly Figurante[] => [];
export const utileriaHechos = (_m: Mundo): readonly Utileria[] => [];

// ---------- Lo que usan las otras piezas (firmas fijas) ----------
/** Al almanaque. vivido: estabas ahí; si no, te lo contaron. */
export function apuntarHecho(_m: Mundo, _texto: string, _vivido: boolean): void { /* la pieza hechos */ }
/** Te dieron la suerte de estancia de tu rancho, y vale hoy. */
export const tierraDada = (_m: Mundo): boolean => false;
