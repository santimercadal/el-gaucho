/** Lo que comparten los paneles: cómo se nombran las cosas y cómo se escriben. */
import { PESO } from '../sim/numeros.ts';
import { pasada } from '../sim/mundo.ts';
import { reales } from '../sim/avisos.ts';
import { debeEnTotal } from '../sim/deudas.ts';
import type { Articulo, Bulto, Mundo } from '../sim/tipos.ts';
import type { Parrafo } from './paneles.ts';

export const NOMBRE_ARTICULO: Record<Articulo, string> = {
  facon: 'Facón', lazo: 'Lazo', chifle: 'Chifle', carneCruda: 'Carne cruda', carneAsada: 'Carne asada',
  galleta: 'Galleta', cuero: 'Cuero', cueroMarcado: 'Cuero marcado', yuyos: 'Yuyos',
  hacha: 'Hacha', palo: 'Palo', vara: 'Vara', lena: 'Leña', paja: 'Paja', corteza: 'Corteza', cueroSeco: 'Cuero seco',
  cueroSecoMarcado: 'Seco marcado', suela: 'Suela', sarmiento: 'Sarmiento', damajuana: 'Damajuana', alhaja: 'Alhaja', recado: 'Recado',
  charque: 'Charque', pan: 'Pan', leche: 'Leche', queso: 'Queso', lana: 'Lana', marcela: 'Marcela', guaco: 'Guaco', lanza: 'Lanza', boleadoras: 'Boleadoras', tenaza: 'Tenaza', yerba: 'Yerba', mate: 'Mate y bombilla', caldera: 'Caldera', pluma: 'Pluma', grasa: 'Grasa', cueroChico: 'Cuero chico', vela: 'Vela', piedra: 'Piedra', cuerda: 'Cuerda', hachaPiedra: 'Hacha de piedra',
  caronero: 'Facón caronero', sable: 'Sable', arco: 'Arco', flecha: 'Flecha', honda: 'Honda', trabuco: 'Trabuco', polvora: 'Pólvora y plomo', maleta: 'Maleta', alforjas: 'Alforjas',
};
export const esComida = (a: Articulo): boolean => a === 'carneCruda' || a === 'carneAsada' || a === 'galleta' || a === 'charque' || a === 'pan' || a === 'leche' || a === 'queso';
export const esCueroFresco = (a: Articulo): boolean => a === 'cuero' || a === 'cueroMarcado';
export const esCuero = (a: Articulo): boolean => esCueroFresco(a) || a === 'cueroSeco' || a === 'cueroSecoMarcado';
/** Lo que vale según cómo salió. */
export const conCalidad = (a: Articulo): boolean => esCuero(a) || a === 'suela' || a === 'damajuana' || a === 'hachaPiedra';

export const kilos = (k: number): string => `${(Math.round(k * 10) / 10).toString().replace('.', ',')} kg`;
export { reales };
/** La plata que se lleva encima y, aparte, lo que se debe, en negativo. */
export const enContra = (m: Mundo): string => { const d = debeEnTotal(m); return d ? `Deudas: -${d}` : ''; };
export const enMano = (m: Mundo): string => `Tenés ${reales(m.jugador.plata)}.${enContra(m) ? ` ${enContra(m)}.` : ''}`;
export const icono = (b: Bulto, minuto: number): string => `item-${pasada(b, minuto) ? 'carnePasada' : b.articulo}`;
export const mensaje = (texto: string): Parrafo[] => (texto ? [{ texto, tono: 'alerta' }] : []);
export const mayuscula = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
export const conCantidad = (b: Bulto): string => NOMBRE_ARTICULO[b.articulo] + (b.cantidad > 1 ? ` ×${b.cantidad}` : '');
export const pesoBulto = (b: Bulto): string => kilos(PESO[b.articulo] * b.cantidad);
