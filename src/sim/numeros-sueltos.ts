/** Los números de la gente que sobra. Distancias en píxeles; los días son de juego (cada uno, un mes del almanaque). */
import { mes } from './tiempo.ts';

export const DESDE = {
  /** Desde acá hay rancheríos. */ rancherios: mes(1876, 1), anio: 1876,
  /** El gobierno de Latorre: desde marzo de 1876 hasta fines de 1880. */ partida: mes(1876, 3), partidaFin: mes(1881, 1),
  /** Desde acá trabajar para otro da papel, */ conchabo: 1872,
  /** Hasta acá crecen los rancheríos. */ crecen: [1876, 1882] as const,
};

export const RANCHERIO = {
  cuantos: 12, /** El del pago, a menos de esto del pago (2 km). */ pago: 480,
  /** Del camino al fogón. */ orilla: 190, /** Cada cuánto se prueba un lugar sobre los caminos. */ paso: 700,
  ranchos: [4, 7] as const, gente: [6, 10] as const,
  /** Más lejos que esto no se arma la lista. */ ve: 900,
  hablar: 40, fogon: 46,
};

export const DAR = {
  /** Lo que se da de una vez. */ reales: [2, 10] as const,
  /** Cuánto sube el trato del rancherío. */ comida: 6, plata: [4, 12] as const,
  /** Desde acá te hacen lugar en el fogón. */ fogon: -20,
};
/** Minutos: hasta cuándo se duerme en el fogón. */
export const FOGON = { amanece: 390, /** Desde esta hora se puede pedir lugar, y hasta que amanece. */ desde: 1140, comida: 30 };

/** Días de juego de papel que deja cada trabajo, y el tope juntado. */
export const CONCHABO = { faena: 4, tropa: 3, carneada: 2, obra: 6, tope: 24 };

export const VAGO = {
  multa: 12, /** Lo que dura la obra pública, en minutos: un mes de pico y pala. */ obra: 1440,
  /** Segundos de andar por el campo para que te busquen de más. */ cada: 170,
};

export const CUATRERO = {
  /** Minutos de la noche en que se trama y se sale. */ desde: 1200, hasta: 300,
  /** Segundos con la tenaza. */ cortar: 4, /** Minutos que lleva arrear y carnear. */ lleva: 120,
  /** Carne que toca: la otra mitad queda en el rancherío. */ carne: 4,
  oida: 0.35, /** De los que se oyen, cuántos terminan presos. */ preso: 0.3,
  buscado: 30, fama: -8, trato: 10,
  /** Más lejos que esto del rancherío ya se puede buscar hilo. */ lejos: 260,
  /** Lo que paga la partida por el dato, y lo que se olvida de vos. */ soplo: 5, olvida: 10,
};
