/** El panel del mate y lo que hace cada botón. */
import type { Mundo } from '../sim/tipos.ts';
import { calderaCerca, comoEsta, faltaParaMatear, juntar, rueda, sePuedeMatear } from '../sim/mate.ts';
import { CERRAR, NO, panel, pedir, type Respuesta } from './elegir-comun.ts';
import { NOMBRE_ARTICULO, mensaje } from './paneles-comun.ts';
import type { Opcion, Panel, Parrafo } from './paneles.ts';

export type EstadoMate = { tipo: 'mate'; mensaje: string };
export const abrirMate = (): EstadoMate => ({ tipo: 'mate', mensaje: '' });
const AGUA = { fria: 'El fuego se apagó y el agua está fría.', calienta: 'El agua se está calentando. Que no hierva.', lista: 'La caldera canta. El agua está a punto.',
  hervida: 'Hirvió. Así la yerba se quema: un chorro de agua fría la salva.' } as const;

/** Lo que dice la tecla F al lado del fuego. */
export function rotuloMate(m: Mundo): string {
  if (!sePuedeMatear(m)) return '';
  const agua = calderaCerca(m) ? comoEsta(m) : null;
  return agua === null ? 'Hacer mate' : agua === 'lista' ? 'Cebar mate' : agua === 'hervida' ? 'Hirvió el agua' : 'Ver la caldera';
}
export function mate(m: Mundo, e: EstadoMate): Panel {
  const agua = calderaCerca(m) ? comoEsta(m) : null;
  const falta = faltaParaMatear(m).map((a) => (a === 'mate' ? 'mate y bombilla' : 'yerba'));
  const yerba = m.jugador.bolsa.filter((b) => b.articulo === 'yerba').reduce((s, b) => s + b.cantidad, 0);
  const conAgua = m.jugador.chifle > 0 && m.jugador.bolsa.some((b) => b.articulo === 'chifle');
  const pie: Opcion[] = [];
  const parrafos: Parrafo[] = [];
  if (agua) {
    parrafos.push({ texto: AGUA[agua], ...(agua === 'hervida' ? { tono: 'alerta' as const } : {}) });
    const estan = rueda(m);
    if (estan.length) parrafos.push({ texto: `Cerca del fuego: ${juntar(estan.map((q) => q.nombre))}. El mate se convida.` });
    if (agua === 'hervida') pie.push({ id: 'enfriar', rotulo: 'Echarle agua fría', activo: conAgua, destacado: conAgua });
    if (agua === 'lista' || agua === 'hervida') pie.push({ id: 'cebar', rotulo: estan.length ? 'Cebar y convidar' : 'Cebar', activo: !falta.length, destacado: agua === 'lista' });
    pie.push({ id: 'sacar', rotulo: 'Sacar la caldera' });
  } else if (sePuedeMatear(m)) {
    parrafos.push({ texto: 'La caldera se apoya en las brasas. Hay que sacarla cuando canta, antes de que hierva.' });
    if (!conAgua) parrafos.push({ texto: 'No tenés agua en el chifle.', tono: 'alerta' });
    pie.push({ id: 'poner', rotulo: 'Poner la caldera', activo: conAgua, destacado: conAgua });
  } else parrafos.push({ texto: `Para matear hace falta un fuego prendido y ${NOMBRE_ARTICULO.caldera.toLowerCase()}.` });
  if (falta.length) parrafos.push({ texto: `Te falta ${juntar(falta)}. Se compra en la pulpería.`, tono: 'alerta' });
  else parrafos.push({ texto: `Yerba: te alcanza para ${yerba} ${yerba === 1 ? 'vez' : 'veces'}.`, tono: 'tenue' });
  return { titulo: 'El mate', parrafos: [...parrafos, ...mensaje(e.mensaje)], lista: [], pie, cerrar: true };
}
export function deMate(id: string): Respuesta | null {
  if (id !== 'poner' && id !== 'sacar' && id !== 'enfriar' && id !== 'cebar') return null;
  // Con la caldera en el fuego hay que esperar: el panel se va y el juego sigue.
  return pedir({ tipo: 'mate', que: id }, (ok, dicho) => (ok ? CERRAR : panel({ tipo: 'mate', mensaje: dicho || NO })));
}
