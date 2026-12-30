/** Reparte los paneles de las campañas entre sus tres piezas. */
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import type { Opcion, Panel } from './paneles.ts';
import { botonesGuerra, deGuerra } from './paneles-guerra.ts';
import { botonesHechos, deHechos } from './paneles-hechos.ts';
import { botonesTropa, deTropa } from './paneles-tropa.ts';

export const deCampana = (m: Mundo, e: EstadoCampana): Panel => (e.de === 'guerra' ? deGuerra : e.de === 'tropa' ? deTropa : deHechos)(m, e);
export const botonesCampana = (m: Mundo, quien: string): Opcion[] => [...botonesGuerra(m, quien), ...botonesTropa(m, quien), ...botonesHechos(m, quien)];
