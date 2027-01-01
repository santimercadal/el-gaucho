/** Cómo es y cómo está una persona. El dibujo sale de iso/persona.ts. */
import { PELOS, PIELES, TELAS } from './paleta.ts';
import type { Uniforme } from '../sim/tipos-campana.ts';
import type { PrendaCuerpo } from '../sim/tipos.ts';

/** Todo lo que se elige al crear un personaje. Son índices: así se guarda y se valida fácil. */
export type Aspecto = {
  piel: number; peinado: number; pelo: number; barba: number; sombrero: number; colorSombrero: number;
  prenda: number; diseno: number; tela: number; guarda: number; panuelo: number; chiripa: number;
};
// Lo nuevo va siempre al final de cada lista: lo guardado son índices.
export const PEINADOS = ['Corto', 'Largo', 'Trenza', 'Rodete'];
export const BARBAS = ['Sin barba', 'Bigote', 'Barba'];
export const SOMBREROS = ['Sin sombrero', 'Panza de burro', 'Vincha', 'Gorro de manga', 'Pañuelo atado'];
export const PRENDAS = ['Poncho', 'Camisa', 'Chaleco', 'Pollera'];
export const DISENOS = ['Liso', 'Una franja', 'Dos franjas', 'Guarda pampa', 'Rayado', 'Con ribete'];
export const LIMITES: Record<keyof Aspecto, number> = {
  piel: PIELES.length, peinado: PEINADOS.length, pelo: PELOS.length, barba: BARBAS.length, sombrero: SOMBREROS.length,
  colorSombrero: TELAS.length, prenda: PRENDAS.length, diseno: DISENOS.length, tela: TELAS.length, guarda: TELAS.length, panuelo: TELAS.length, chiripa: TELAS.length,
};
export const ASPECTO_INICIAL: Aspecto = {
  piel: 1, peinado: 0, pelo: 0, barba: 2, sombrero: 1, colorSombrero: 5, prenda: 0, diseno: 1, tela: 1, guarda: 0, panuelo: 0, chiripa: 6,
};

export type Vista = 'frente' | 'espalda' | 'costado';

/** Cómo está alguien en este momento, aparte de cómo es. */
export type Figura = {
  puesta: Record<PrendaCuerpo, boolean>;
  mojado: 0 | 1 | 2;
  postura: 'parado' | 'agachado' | 'acostado' | 'montado';
  /** El hacha, levantada o en el golpe. */
  arma: 'nada' | 'facon' | 'trabuco' | 'hachaAlta' | 'hachaBaja' | 'lanza' | 'sable' | 'fusil' | 'caronero' | 'arco' | 'arcoTenso' | 'honda' | 'hondaGira' | 'bolas' | 'bolasGira';
  /** Por dónde va lo que se revolea: 0 a 3. */ giro?: number;
  /** A pie y corriendo: echado para adelante y a zancadas. */ corre?: boolean;
  /** Ropa de tropa de línea: tapa lo que se eligió al crear. Quien juega no la lleva. */
  uniforme?: Uniforme;
  /** A caballo y con la lanza: baja para cargar. */
  enRistre?: boolean;
  /** La cinta del bando en el sombrero o la vincha: índice de TELAS. */
  divisa?: number;
  /** Bombacha en vez de chiripá: cuestión de años. Con pollera, uniforme o sin chiripá puesto no cambia nada. */
  bombacha?: boolean;
};
export const COMO_SIEMPRE: Figura = { puesta: { sombrero: true, torso: true, panuelo: true, chiripa: true, botas: true }, mojado: 0, postura: 'parado', arma: 'nada' };
