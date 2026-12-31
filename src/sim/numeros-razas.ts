/** Los números de la pieza «razas». Plata en reales; los plazos, en minutos (un día de juego es un mes). */
import { MINUTOS_DIA } from './tiempo.ts';

export const CAMPO = {
  /** El primer año en el litoral y en el sur, y cuántos más tarda en llegar bien adentro. */ desde: 1860, atraso: 12, hereford: 1865,
  lonRio: -58, lonAdentro: -56, latCosta: -34.6, latAdentro: -33,
  /** Qué parte del ganado con dueño sale mestiza el primer año, cuánto suma cada año y dónde para. */ empieza: 0.12, porAnio: 0.025, tope: 0.6,
};
export const VALOR = { mestiza: 1.5, fina: 2, mocha: 1.1 };
export const PRECIO_SERVICIO = 20;
export const PRECIO_TORITO = 90;
export const CRIA = { prenez: 9 * MINUTOS_DIA, /** Lo que tarda en dejar de ser ternera. */ ternera: 12 * MINUTOS_DIA, /** Cada cuánto sirve el torito. */ torito: 3 * MINUTOS_DIA };
/** Puertera abierta: la chance de que el toro del vecino se cruce. */
export const DESCUIDO = { suerte: 0.35, cerca: 1200 };
export const DURO = {
  /** Chance de que el verano venga seco o el invierno bravo. */ seca: 0.35, invierno: 0.25,
  /** Si ya está flaca y sigue sin amparo, la chance de morirse en cada mes malo. */ muere: 0.25,
  /** Hasta dónde llega el corral desde donde pasta. */ corral: 220,
};
export const DESCORNE = { anio: 1881, minutos: 30, /** Cuánto queda caliente el hierro después de la yerra. */ brasero: 6 * 60, radio: 60 };
