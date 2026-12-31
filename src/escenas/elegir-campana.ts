/** Reparte los botones de las campañas y del epílogo entre sus piezas. */
import type { EstadoCampana, PiezaCampana } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import type { Respuesta } from './elegir-comun.ts';
import { desdeCharlaAlambre, eligeAlambre } from './elegir-alambre.ts';
import { desdeCharlaAnos, eligeAnos } from './elegir-anos.ts';
import { desdeCharlaGuerra, eligeGuerra } from './elegir-guerra.ts';
import { desdeCharlaHechos, eligeHechos } from './elegir-hechos.ts';
import { desdeCharlaRazas, eligeRazas } from './elegir-razas.ts';
import { desdeCharlaSueltos, eligeSueltos } from './elegir-sueltos.ts';
import { desdeCharlaTropa, eligeTropa } from './elegir-tropa.ts';

const eligen = () => ({ guerra: eligeGuerra, tropa: eligeTropa, hechos: eligeHechos, anos: eligeAnos, alambre: eligeAlambre, razas: eligeRazas, sueltos: eligeSueltos });
const charlan = () => ({ guerra: desdeCharlaGuerra, tropa: desdeCharlaTropa, hechos: desdeCharlaHechos, anos: desdeCharlaAnos, alambre: desdeCharlaAlambre, razas: desdeCharlaRazas, sueltos: desdeCharlaSueltos });
export const eligeCampana = (m: Mundo, e: EstadoCampana, id: string): Respuesta | null => eligen()[e.de](m, e, id);
/** Los de la charla llevan adelante el nombre de su pieza. */
export function desdeCharlaCampana(m: Mundo, quien: string, id: string): Respuesta | null {
  const de = charlan();
  const pieza = id.slice(0, id.indexOf('-'));
  return Object.hasOwn(de, pieza) ? de[pieza as PiezaCampana](m, quien, id) : null;
}
