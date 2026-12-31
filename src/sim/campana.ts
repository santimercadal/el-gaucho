/** Las piezas de las campañas (docs/etapa-9.md) y del epílogo (docs/etapa-10.md) juntas, para que el resto del juego las llame una sola vez. */
import { accionGuerra, correrGuerra, figurantesGuerra, gestarGuerra, heredarGuerra, moverGuerra, pedidoGuerra, trasGuerra, utileriaGuerra, validarGuerra, guerraNuevo } from './guerra.ts';
import { accionTropa, correrTropa, figurantesTropa, gestarTropa, heredarTropa, moverTropa, pedidoTropa, trasTropa, utileriaTropa, validarTropa, tropaNuevo } from './tropa.ts';
import { accionHechos, correrHechos, figurantesHechos, gestarHechos, heredarHechos, moverHechos, pedidoHechos, trasHechos, utileriaHechos, validarHechos, hechosNuevo } from './hechos.ts';
import { accionAnos, correrAnos, figurantesAnos, gestarAnos, heredarAnos, moverAnos, pedidoAnos, trasAnos, utileriaAnos, validarAnos, anosNuevo } from './anos.ts';
import { accionAlambre, correrAlambre, figurantesAlambre, gestarAlambre, heredarAlambre, moverAlambre, pedidoAlambre, trasAlambre, utileriaAlambre, validarAlambre, alambreNuevo } from './alambre.ts';
import { accionRazas, correrRazas, figurantesRazas, gestarRazas, heredarRazas, moverRazas, pedidoRazas, trasRazas, utileriaRazas, validarRazas, razasNuevo } from './razas.ts';
import { accionSueltos, correrSueltos, figurantesSueltos, gestarSueltos, heredarSueltos, moverSueltos, pedidoSueltos, trasSueltos, utileriaSueltos, validarSueltos, sueltosNuevo } from './sueltos.ts';
import { utileriaMate } from './mate.ts';
import type { AccionCampana, Figurante, Utileria } from './tipos-campana.ts';
import type { AccionPosible, Mundo, Orden, Pedido } from './tipos.ts';

export const campanaNueva = (): Pick<Mundo, 'guerra' | 'tropa' | 'gesta' | 'anos' | 'alambre' | 'razas' | 'sueltos'> => ({ ...guerraNuevo(), ...tropaNuevo(), ...hechosNuevo(), ...anosNuevo(), ...alambreNuevo(), ...razasNuevo(), ...sueltosNuevo() });
/** En la pelea manda la guerra; después, lo que esté pasando; al final, lo que está siempre ahí. */
export const accionCampana = (m: Mundo): AccionCampana | null => accionGuerra(m) ?? accionHechos(m) ?? accionTropa(m) ?? accionAnos(m) ?? accionSueltos(m) ?? accionRazas(m) ?? accionAlambre(m);
const GESTAR = { guerra: gestarGuerra, tropa: gestarTropa, hechos: gestarHechos, anos: gestarAnos, alambre: gestarAlambre, razas: gestarRazas, sueltos: gestarSueltos };
export function gestar(m: Mundo, posible: AccionPosible, orden: Orden, nueva: boolean, dt: number): boolean {
  return posible.tipo === 'gesta' && GESTAR[posible.de](m, orden, nueva, dt);
}
export function moverCampana(m: Mundo, dt: number): void { moverGuerra(m, dt); moverTropa(m, dt); moverHechos(m, dt); moverAnos(m, dt); moverAlambre(m, dt); moverRazas(m, dt); moverSueltos(m, dt); }
export function correrCampana(m: Mundo, antes: number): void { correrGuerra(m, antes); correrTropa(m, antes); correrHechos(m, antes); correrAnos(m, antes); correrAlambre(m, antes); correrRazas(m, antes); correrSueltos(m, antes); }
const PEDIDO = { guerra: pedidoGuerra, tropa: pedidoTropa, hechos: pedidoHechos, anos: pedidoAnos, alambre: pedidoAlambre, razas: pedidoRazas, sueltos: pedidoSueltos };
export const pedidoCampana = (m: Mundo, p: Pedido): boolean | null => (p.tipo === 'campana' ? PEDIDO[p.de](m, p) : null);
export function trasCampana(m: Mundo, p: Pedido, pasar: (m: Mundo, minutos: number) => void): void { trasGuerra(m, p, pasar); trasTropa(m, p, pasar); trasHechos(m, p, pasar); trasAnos(m, p, pasar); trasAlambre(m, p, pasar); trasRazas(m, p, pasar); trasSueltos(m, p, pasar); }
export function heredarCampana(m: Mundo, sigue: boolean): void { heredarGuerra(m, sigue); heredarTropa(m, sigue); heredarHechos(m, sigue); heredarAnos(m, sigue); heredarAlambre(m, sigue); heredarRazas(m, sigue); heredarSueltos(m, sigue); }
export function validarCampana(dato: unknown, m: Mundo): void { validarGuerra(dato, m); validarTropa(dato, m); validarHechos(dato, m); validarAnos(dato, m); validarAlambre(dato, m); validarRazas(dato, m); validarSueltos(dato, m); }
export const figurantes = (m: Mundo): Figurante[] => [...figurantesGuerra(m), ...figurantesTropa(m), ...figurantesHechos(m), ...figurantesAnos(m), ...figurantesAlambre(m), ...figurantesRazas(m), ...figurantesSueltos(m)];
export const utileria = (m: Mundo): Utileria[] => [...utileriaGuerra(m), ...utileriaTropa(m), ...utileriaHechos(m), ...utileriaAnos(m), ...utileriaAlambre(m), ...utileriaRazas(m), ...utileriaSueltos(m), ...utileriaMate(m)];
