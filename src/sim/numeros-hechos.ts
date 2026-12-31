/** Los números de la pieza «hechos». */
import { mes } from './tiempo.ts';
import type { Situacion } from './tipos-hechos.ts';

export const COLUMNA = {
  /** Horas del día en que se anda. */ sale: 6, para: 19,
  carretas: 6, /** Píxeles entre una carreta y la otra. */ hueco: 104, /** Con quien juega más lejos que esto, no se arma nada. */ cerca: 900,
  /** Para que pase algo, hay que andar a esta distancia de la punta o del fogón. */ situacion: 320,
  /** Minutos entre una situación y otra, lo que espera, y a qué distancia se la abandona. */ cada: 360, espera: 1440, olvida: 1200,
};
/** rotulo y segundos: lo que se hace manteniendo el botón. Sin segundos, se conversa. */
export const SITUACION: Record<Situacion, { rotulo: string; segundos: number; empieza: string; termina: string; fama: number }> = {
  rueda: { rotulo: 'Levantar la rueda', segundos: 6, empieza: 'Una carreta quedó atrás, con una rueda rota.', termina: 'La rueda quedó puesta. Atada con tientos y fe.', fama: 2 },
  buey: { rotulo: 'Arrear el buey', segundos: 3, empieza: 'Se les abrió un buey. Anda perdido por ahí cerca.', termina: 'El buey volvió a la tropa, ofendido.', fama: 2 },
  parto: { rotulo: 'Calentar agua y ayudar', segundos: 8, empieza: 'Hay una mujer de parto al costado del camino.', termina: 'Nació bien. Llora fuerte, que es lo que hace falta.', fama: 4 },
  entierro: { rotulo: 'Cavar', segundos: 8, empieza: 'Alguien no llegó. Los suyos no tienen fuerza para cavar.', termina: 'Quedó una cruz de dos ramas. La columna no espera.', fama: 3 },
  vuelve: { rotulo: 'El que se vuelve', segundos: 0, empieza: 'Un hombre dio vuelta la carreta: se vuelve.', termina: '', fama: 0 },
  compartir: { rotulo: 'La familia sin comida', segundos: 0, empieza: 'Una familia se sentó al costado. No tienen qué comer.', termina: '', fama: 0 },
};

export const TIERRA = {
  /** Del reglamento a la entrada de Lecor. */ desde: mes(1815, 9), hasta: mes(1817, 2),
  /** Con esta plata ya no sos de los más infelices: se espera. */ holgado: 400, esperaMeses: 2,
  /** Meses enteros para poblar, sin contar el que corre; y lo que da la prórroga. */ plazo: 2, prorroga: 3,
  corrales: 2, /** Meses hasta poder pedir de nuevo. */ otraVez: 12,
};

/** Lo que se vende barato mientras están los ingleses. */
export const GENEROS = { facon: 8, hacha: 10, chifle: 4 } as const;
export const AGUA_INGLESA = 4;

export const PLAYA = {
  mes: mes(1825, 4), /** Horas contadas desde las 0 de ese día. */ empieza: 19, llegan: 23, bajan: 25, termina: 29,
  cerca: 700, /** Los caballos tuyos que cuentan. */ caballos: 220,
};
export const BAJADA = { desde: mes(1828, 8), hasta: mes(1829, 2), cerca: 900, /** Comida que se les deja. */ fama: 4 };
export const CHASQUE_PAZ = { /** Meses después de la paz en que todavía puede caer. */ meses: 6 };
