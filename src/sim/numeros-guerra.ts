/** Los números de la pelea. Píxeles, segundos reales y puntos de salud, salvo que se diga otra cosa. */
export const GRADO = {
  /** Mérito para cabo, sargento, alférez y capitán, y lo que hace falta de palabra para mandar. */
  pide: [12, 30, 55, 90], palabra: [0, 15, 35, 55], tope: 150,
  /** Cuántos más entran en tu gente. */ cupo: [0, 0, 1, 2, 3],
};
export const CAMPO_PELEA = {
  /** Desde acá hay gente en el campo, y más lejos se la olvida. */ arma: 1300, olvida: 2300,
  /** Adentro: medio ancho y medio alto. */ rx: 620, ry: 380, /** Donde se cruzan los dos lados. */ medioX: 280, medioY: 190,
  /** Más lejos que esto del centro, te fuiste. */ seFue: 780, aviso: 640, /** Se oyen las cajas. */ oye: 3200,
};
/** Parte de la pelea en que terminan el fuego de lejos y el entrevero. */
export const TRAMOS = { frente: 0.3, choque: 0.8, /** Hora en que ya no queda nadie. */ noche: 20 };
export const ANIMO = { gana: 45, vos: 1.5, tope: 14 };
export const TROPA = {
  marcha: 38, corre: 74, huye: 88, paso: 62, carga: 168, /** Radianes por segundo que dobla un caballo lanzado. */ dobla: 0.9,
  junto: 20, busca: 90, separa: 15, /** A esto se te paran, para que se te vea. */ deVos: 19, /** Los que quedan siempre en pie del lado que gana, y del otro. */ minimo: [6, 10] as const,
  /** Parte que cae según el momento: el que pierde y el que gana. */ caen: { frente: [0.14, 0.08], choque: [0.5, 0.32], desbande: [0.6, 0.34] } as const,
  muere: 0.4, /** Del que pierde, al quebrarse. */ rinde: 0.28,
};
export const FUSIL = {
  cada: [6, 9] as const, apunta: 1.5, /** Suelto, en el entrevero. */ suelto: [5, 8] as const, lejos: 460, acierta: 0.5,
  quieto: 1.25, galope: 0.4, agachado: 0.5, saca: [17, 26] as const, /** Cuántos te apuntan a la vez. */ aVos: 2,
};
export const CANON = { cada: [7, 11] as const, /** De la voz al golpe. */ aviso: 1.6, radio: 36, saca: 30, aVos: 0.3, /** Parte de eso en el entrevero, y si andás con los heridos o los caballos. */ choque: 0.35, atras: 0.35 };
export const CUERPO_A_CUERPO = {
  alcance: 28, /** Lo que tarda en bajar el golpe: ahí se ataja. */ aviso: 0.7, cada: [1.3, 2.4] as const, saca: [10, 16] as const,
  /** Cuántos se te vienen a la vez, y cuántos menos por cada uno de los tuyos al lado. */ juntos: 3,
  /** Segundos sin que te vuelva a entrar otro. */ respiro: 0.9, /** Con el poncho por delante. */ cubierto: 0.45, abierto: 1.3,
};
export const LANZA_ENEMIGA = { alcance: 24, saca: [14, 21] as const, lejos: 340, frena: 1.35, /** Segundos entre dos que te cargan. */ cada: [6, 10] as const, desvia: 13 };
export const TU_LANZA = {
  /** Largo adelante y a los lados. */ largo: 42, ancho: 19, /** De esta velocidad para arriba sirve, y con esta va entera. */ desde: 55, entera: 175,
  saca: 34, porFuerza: 58, /** Después de un lanzazo hay que sacarla y volver a acomodarla. */ cada: 2.2, corto: 30, alcanceCorto: 38, ofrece: 240, /** Hasta acá del centro, en el entrevero, el botón es la lanza. */ campo: 460,
};
/** De a pie. Lo que alcanza y saca cada hoja, en numeros-armas.ts. */
export const TU_FACON = { cada: 0.5 };
/** Frenado a caballo entre varios. */
export const BAJAR = { cuantos: 2, radio: 46, lento: 45, segundos: 2.2, aviso: 0.8 };
export const BOLAS = {
  /** De cerca y de lejos, y segundos hasta el tiro más largo. */ min: 40, max: 180, sube: 1.3, /** Cuánto se puede errar. */ franja: 0.17,
  pierde: 0.2, /** Segundos que queda atado un caballo. */ ata: 14, aturde: 2.6, saber: 1.2,
};
export const VENDAR = { radio: 28, segundos: 1.6, carreta: 46 };
export const CABALLADA = { radio: 54, /** Susto que mete cada cañonazo, y el que sube solo por segundo. */ canon: 34, sube: 1.6, avisa: 40, calma: 55, /** Partes de la pelea en que vienen a llevársela. */ vienen: [0.33, 0.52, 0.68] as const, roba: 3, espanta: 52, pide: [9, 14] as const };
export const RENDITE = { radio: 40, segundos: 3.2, suelta: 76, lento: 70, flojo: 30 };
export const MERITO = {
  derribos: 2, vendas: 2, salvo: 3, calma: 2, remonta: 3, espanto: 3, perdono: 2, remato: -4, tope: 12,
  firme: 4, gana: 2, huir: -8, miedo: -3, trato: 6, fama: 4, /** Lo que se nota después de hacer bastante. */ bastante: 8,
  rematar: { fama: -10, trato: -6 }, perdonar: { fama: 2, trato: 3 }, huirTrato: -8, huirFama: -3, preso: 2,
};
export const TUYOS = { cada: 5, cae: 0.1, yaHerido: 0.35, ayuda: [3, 5] as const, radio: 190, pelea: 64, lealtad: 6, dejado: -25, muereSolo: 0.5, palabra: 4 };
export const PRESO = {
  /** Meses de encierro, y los que se sirven si uno se cambia. */ dias: 4, sirve: 2, marcha: 300, tranco: 60,
  piso: { comida: 32, agua: 40, sueno: 32, calor: 35, salud: 15 }, noche: [20, 5] as const,
  fuga: { chance: 0.42, monte: 0.25, mañas: 0.2, dias: 1, golpe: 12, tope: 0.85, lejos: 640 }, trato: 6, contra: -12, tope: 8,
};
