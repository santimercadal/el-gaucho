/** Reparte los paneles de las campañas y del epílogo entre sus piezas. */
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import type { Opcion, Panel } from './paneles.ts';
import { botonesAlambre, deAlambre } from './paneles-alambre.ts';
import { botonesAnos, deAnos } from './paneles-anos.ts';
import { botonesGuerra, deGuerra } from './paneles-guerra.ts';
import { botonesHechos, deHechos } from './paneles-hechos.ts';
import { botonesRazas, deRazas } from './paneles-razas.ts';
import { botonesSueltos, deSueltos } from './paneles-sueltos.ts';
import { botonesTropa, deTropa } from './paneles-tropa.ts';

// Con función y no con tabla suelta: los paneles se importan entre ellos.
const partes = () => ({ guerra: deGuerra, tropa: deTropa, hechos: deHechos, anos: deAnos, alambre: deAlambre, razas: deRazas, sueltos: deSueltos });
export const deCampana = (m: Mundo, e: EstadoCampana): Panel => partes()[e.de](m, e);
export const botonesCampana = (m: Mundo, quien: string): Opcion[] => [...botonesGuerra(m, quien), ...botonesTropa(m, quien), ...botonesHechos(m, quien), ...botonesAnos(m, quien), ...botonesAlambre(m, quien), ...botonesRazas(m, quien), ...botonesSueltos(m, quien)];
