/** Lo que guarda la pieza «anos»: el salto a 1872, quién quedó para contarlo y el libro del rancho. */
import type { Aspecto } from '../arte/personaje.ts';
import type { Punto } from './mapa.ts';
import type { Genero } from './tipos.ts';

/** Una vida jugada. murio null: todavía vive, sentada a la puerta. */
export type PaginaVida = { id: number; nombre: string; genero: Genero | null; aspecto: Aspecto; nacio: number; murio: number | null; /** De quién era. */ de: string; vida: string; /** De su almanaque, dicho por quien lo vivió. */ hechos: string[]; donde: Punto | null };
/** minuto: cuándo pasó, para que se le escape el año. */
export type Cuento = { minuto: number; texto: string };
export type Viejo = {
  id: number; nombre: string; aspecto: Aspecto; genero: Genero | null;
  /** Era quien se jugaba. Si no, cuenta lo que le contaron. */ propio: boolean;
  /** La mañana en que no despierta. */ hasta: number; /** Cuándo no despertó, o null. Espera que se elija dónde enterrarlo. */ fin: number | null;
  /** Ya mezclados; van: cuántos contó de esta vuelta. */ cuentos: Cuento[]; van: number;
};
export type Anos = {
  version: 1;
  /** Desde qué minuto se dejaron correr los años, o null. */ salto: number | null;
  /** Cómo nombran a la familia, y con qué fama llegó. */ apellido: string; fama: number;
  /** Donde vive la familia: el rancho, o el fogón desde donde se saltó. */ lugar: Punto | null;
  viejo: Viejo | null; vidas: PaginaVida[];
};
