/** Paneles de la pieza «razas». */
import { AVISO_FINA, DESCORNE_QUE_ES, NOMBRE_RAZA, SOBRE_EL_TORO } from '../sim/charla-razas.ts';
import { PRECIO_SERVICIO, PRECIO_TORITO } from '../sim/numeros-razas.ts';
import { claveDe } from '../sim/razas-zona.ts';
import { descornables, juntoAlBrasero, porQueNo, servibles, vendedor } from '../sim/razas.ts';
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import { mayuscula, mensaje, reales } from './paneles-comun.ts';
import type { Opcion, Panel, Parrafo } from './paneles.ts';

const p = (texto: string, tono?: Parrafo['tono']): Parrafo => (tono ? { texto, tono } : { texto });
const de = (e: EstadoCampana, titulo: string, parrafos: Parrafo[], lista: Opcion[] = []): Panel =>
  ({ titulo, parrafos: [...parrafos, ...mensaje(e.mensaje)], lista, pie: [{ id: 'volver', rotulo: 'Volver' }], cerrar: true });

function toros(m: Mundo, e: EstadoCampana): Panel {
  const v = e.dato === undefined ? null : vendedor(m, e.dato);
  if (!v) return de(e, 'Toros de raza', [p('«Acá no hay toros de esos.»')]);
  const n = servibles(m).length;
  // Primero los servicios y después los toritos: así entra una clase por hoja.
  const lista = (['servicio', 'torito'] as const).flatMap((que) => v.toros.map((raza): Opcion => ({
    id: `${que}:${raza}`,
    rotulo: que === 'servicio' ? `Servicio ${NOMBRE_RAZA[raza]}` : `Torito ${NOMBRE_RAZA[raza]}`,
    detalle: reales(que === 'servicio' ? PRECIO_SERVICIO : PRECIO_TORITO),
    tenue: !!porQueNo(m, v.g.quien, que),
  })));
  return de(e, 'Toros de raza', [
    // Lo que aguantan se dice al cerrar trato: las dos cosas juntas no dejan lugar para la lista.
    p(e.mensaje ? AVISO_FINA : SOBRE_EL_TORO[v.toros[v.toros.length - 1]!]),
    p(`Tenés ${reales(m.jugador.plata)}. Vacas para servir: ${n}.`, 'tenue'),
  ], lista);
}

function descorne(m: Mundo, e: EstadoCampana): Panel {
  if (!juntoAlBrasero(m)) return de(e, 'Descornar', [p('El hierro ya se enfrió o no queda ternera sin descornar.')]);
  return de(e, 'Descornar', DESCORNE_QUE_ES.map((t) => p(t)), descornables(m).map((v, i) => ({
    id: `descornar:${v.id}`, rotulo: `Descornar ternera ${i + 1}`, detalle: mayuscula(NOMBRE_RAZA[claveDe(v)]),
  })));
}

export const deRazas = (m: Mundo, e: EstadoCampana): Panel => (e.vista === 'descorne' ? descorne(m, e) : toros(m, e));
/** Botones que se suman a la charla con quien. */
export const botonesRazas = (m: Mundo, quien: string): Opcion[] => (vendedor(m, quien) ? [{ id: 'razas-toros', rotulo: 'Toros de raza' }] : []);
