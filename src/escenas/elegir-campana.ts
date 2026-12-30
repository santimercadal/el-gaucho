/** Reparte los botones de las campañas entre sus tres piezas. */
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import type { Respuesta } from './elegir-comun.ts';
import { desdeCharlaGuerra, eligeGuerra } from './elegir-guerra.ts';
import { desdeCharlaHechos, eligeHechos } from './elegir-hechos.ts';
import { desdeCharlaTropa, eligeTropa } from './elegir-tropa.ts';

export const eligeCampana = (m: Mundo, e: EstadoCampana, id: string): Respuesta | null => (e.de === 'guerra' ? eligeGuerra : e.de === 'tropa' ? eligeTropa : eligeHechos)(m, e, id);
export const desdeCharlaCampana = (m: Mundo, quien: string, id: string): Respuesta | null =>
  id.startsWith('guerra-') ? desdeCharlaGuerra(m, quien, id) : id.startsWith('tropa-') ? desdeCharlaTropa(m, quien, id) : id.startsWith('hechos-') ? desdeCharlaHechos(m, quien, id) : null;
