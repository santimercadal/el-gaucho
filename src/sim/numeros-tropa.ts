/** Los números del enganche, las obligaciones, la leva y la requisa. Un día de juego es un mes del almanaque. */
import { MINUTOS_DIA } from './tiempo.ts';

/** Distancias en píxeles. */
export const CAMPO = { /** Se está adentro. */ rx: 280, ry: 200, /** Desde acá se dibuja. */ vista: 700, /** Para no contarte ausente. */ presente: 800, hablar: 30 };
export const ENGANCHE = {
  /** Reales por mes, y lo que suma cada grado. La caja llega cada tantos meses: vacía, por la mitad o entera. */
  paga: 2, porGrado: 1, cada: 3, sinCaja: 0.4, media: 0.7,
  /** Días sin aparecer que se toleran, y faltas con las que te dan por desertor. */ ausencia: 3, faltas: 4,
  trato: 5, cumplido: 10, /** Meses que un desertor no vuelve, y que lo buscan. */ rencor: 24,
  desertar: { buscado: 25, trato: -25, fama: -8 },
};
export const LICENCIA = { merito: 2, faltas: 2, dias: 4 };
export const ORDEN = { /** Días que se tiene, contando el de hoy. */ plazo: 2 };
export const GUARDIA = {
  desde: 20, hasta: 5, /** Segundos de turno. */ dura: 24, /** Radio del puesto. */ puesto: 60,
  cabeceos: [4, 18] as const, despertar: 2.5, ruido: [9, 12] as const, voz: 4,
};
export const LANZA = { dura: 90, tiros: 3, aciertos: 2, alcance: 40, rearme: 90, /** Píxeles por segundo: más que el trote del más ligero, menos que el galope del más lerdo. */ galope: 155 };
export const ARREO = { dura: 100, caballos: 4, huye: 70, corre: 62, entra: 56 };
export const CARGA = { segundos: 3, radio: 26 };
export const LEVA = {
  chance: 0.4, cada: 12 * MINUTOS_DIA, meses: 12, precio: 25,
  /** Chance de convencer al cabo: base, más la labia y la fama sobre 250. */ hablar: 0.25,
};
export const REQUISA = {
  chance: 0.25, cada: 10 * MINUTOS_DIA, /** Del aviso a la llegada, en minutos. */ aviso: 240, espera: 360,
  /** Hasta qué distancia del rancho se cuenta lo tuyo, y desde dónde se te considera en casa. */ rancho: 600, casa: 500,
  topeVacas: 3, topeCaballos: 2, valeVaca: 8, valeCaballo: 12, bueno: 0.5, /** Días hasta que se puede cobrar un vale. */ cobra: 6,
  descubren: 0.25, discutir: 0.4, plantarse: 0.25, porCompanero: 0.2, trato: -10, buscado: 15,
};
export const CURA = { salud: 20, minutos: 30 };
