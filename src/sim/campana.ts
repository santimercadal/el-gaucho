/** Las tres piezas de las campañas juntas, para que el resto del juego las llame una sola vez. Reglas en docs/etapa-9.md. */
import { accionGuerra, correrGuerra, figurantesGuerra, gestarGuerra, guerraNuevo, heredarGuerra, moverGuerra, pedidoGuerra, trasGuerra, utileriaGuerra, validarGuerra } from './guerra.ts';
import { accionHechos, correrHechos, figurantesHechos, gestarHechos, hechosNuevo, heredarHechos, moverHechos, pedidoHechos, trasHechos, utileriaHechos, validarHechos } from './hechos.ts';
import { accionTropa, correrTropa, figurantesTropa, gestarTropa, heredarTropa, moverTropa, pedidoTropa, trasTropa, tropaNuevo, utileriaTropa, validarTropa } from './tropa.ts';
import type { AccionCampana, Figurante, Utileria } from './tipos-campana.ts';
import type { AccionPosible, Mundo, Orden, Pedido } from './tipos.ts';

export const campanaNueva = (): Pick<Mundo, 'guerra' | 'tropa' | 'gesta'> => ({ ...guerraNuevo(), ...tropaNuevo(), ...hechosNuevo() });
/** En la pelea manda la guerra; después, lo que esté pasando; al final, el campamento. */
export const accionCampana = (m: Mundo): AccionCampana | null => accionGuerra(m) ?? accionHechos(m) ?? accionTropa(m);
export function gestar(m: Mundo, posible: AccionPosible, orden: Orden, nueva: boolean, dt: number): boolean {
  if (posible.tipo !== 'gesta') return false;
  return (posible.de === 'guerra' ? gestarGuerra : posible.de === 'tropa' ? gestarTropa : gestarHechos)(m, orden, nueva, dt);
}
export function moverCampana(m: Mundo, dt: number): void { moverGuerra(m, dt); moverTropa(m, dt); moverHechos(m, dt); }
export function correrCampana(m: Mundo, antes: number): void { correrGuerra(m, antes); correrTropa(m, antes); correrHechos(m, antes); }
export function pedidoCampana(m: Mundo, p: Pedido): boolean | null {
  if (p.tipo !== 'campana') return null;
  return (p.de === 'guerra' ? pedidoGuerra : p.de === 'tropa' ? pedidoTropa : pedidoHechos)(m, p);
}
export function trasCampana(m: Mundo, p: Pedido, pasar: (m: Mundo, minutos: number) => void): void { trasGuerra(m, p, pasar); trasTropa(m, p, pasar); trasHechos(m, p, pasar); }
export function heredarCampana(m: Mundo, sigue: boolean): void { heredarGuerra(m, sigue); heredarTropa(m, sigue); heredarHechos(m, sigue); }
export function validarCampana(dato: unknown, m: Mundo): void { validarGuerra(dato, m); validarTropa(dato, m); validarHechos(dato, m); }
export const figurantes = (m: Mundo): Figurante[] => [...figurantesGuerra(m), ...figurantesTropa(m), ...figurantesHechos(m)];
export const utileria = (m: Mundo): Utileria[] => [...utileriaGuerra(m), ...utileriaTropa(m), ...utileriaHechos(m)];
