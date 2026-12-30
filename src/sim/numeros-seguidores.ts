/** Los números de tu gente. Minutos de juego, reales y píxeles. */
export const SIGUEN = {
  /** Cuántos entran, y cuántos más sabiendo mandar. */ cupo: 3, mandar: 2,
  /** Lo que hace falta que te quieran para venirse, y cuánto menos con labia. */ aprecio: 25, labia: 10,
  /** Con menos fama que esto, nadie. */ fama: -25,
  /** Lealtad al sumarse. */ empieza: 45,
  /** De menos que esto avisa que se va; al otro día, se va. */ avisa: 15, /** Y con menos que esto, enojado. */ bronca: 6,
  /** Con esta puede seguir por vos, y con esta se queda con tu heredero. */ hereda: 60, queda: 45,
  /** Días sin comer que aguanta, y cuántos más sabiendo mandar. */ hambre: 3, aguante: 2,
  /** Minuto del día en que se come y en que se termina de trabajar. */ come: 1200, trabaja: 1080,
  /** Días que espera lo que pidió antes de empezar a cansarse. */ paciencia: 10,
  /** Minutos hasta que se lo puede volver a hablar. */ vuelve: 34560,
  tope: 40,
};
/** Lo que suma o saca de lealtad. dia: comido y cumplido. sinCumplir: comido, pero esperando. */
export const LEALTAD = { dia: 1, sinCumplir: 0.4, cansado: -2, hambre: -7, cumplir: 25, pelea: 4, curar: 6, despedida: 0, tacano: -3 };
/** topeCada: lo más que afirma un reparto por cabeza. Con plata reales ganados y sin repartir en dias, se comenta. */
export const REPARTO = { topeCada: 14, dias: 4, plata: 40, opciones: [10, 30, 60] };
export const LABOR = { lena: 5, paja: 6, vara: 2, /** Con tanto apilado ya no junta más. */ sobra: 24, leche: 2, manso: 8, techo: 5, /** Leños por noche para el fuego. */ fuego: 3,
  /** Lo que queda de la chance de que entren ladrones, por cada uno que cuida. */ cuida: 0.4, /** Más rápido se levanta una obra, por cada uno al lado. */ obra: 0.5 };
export const PLATA_PEDIDA = 40;
/** Con cuánto de algún saber se le puede enseñar, y lo que lleva. */
export const ENSENARLE = { pide: 35, minutos: 180 };
export const HERIDA = { dura: 4320, /** Chance por día de que se muera si anda, y si descansa sin comer. */ andando: 0.12, sinComer: 0.06, /** Pierde una pelea: se lastima; ya lastimado, se muere. */ lastima: 0.3, mata: 0.35 };
export const VAN = {
  /** Lo que suma cada uno a la chance de sacarse de encima un asalto. */ asalto: 0.15, /** Cerca para contar en una pelea o en una obra. */ junto: 260, /** De a pie y de a caballo. */ sigue: 62, corre: 210, atras: 34, /** Más lejos que esto, aparece atrás tuyo. */ aparece: 560,
  /** De a pie, si te vas a caballo, espera; pasado esto se vuelve. */ pierde: 1500, ve: 1100, hablar: 30, /** De la mesa, para sentarse también. */ mesa: 170 };
