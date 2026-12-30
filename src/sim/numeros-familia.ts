/** Los números de la gente que se conoce, la pareja y los hijos. Un día de juego es un mes: un año son doce días. */
import { MINUTOS_DIA } from './tiempo.ts';

export const MES = MINUTOS_DIA;
export const ANIO = 12 * MINUTOS_DIA;

export const EDADES = {
  /** Noviazgo y pareja, de los dos lados. Nunca menos. */ adulto: 18,
  /** Quien sigue la partida. */ sigue: 16, elige: 16, brazos: 2, grande: 12, aprende: 6, acompana: 8,
  /** Se va con quien lo cuida si la casa se parte. */ chico: 12,
  canas: 45, /** Años en que terminan de encanecer todos. */ encanece: 12,
  /** Hasta cuándo se puede llevar un embarazo. */ embarazo: 45,
};

export const GENTE = {
  /** Solteras al empezar, en el pago, y el tope de la lista. */ solteras: 8, pago: 2, tope: 16,
  /** Edad al llegar: de, y cuánto más. */ edad: [19, 15],
  /** Hasta dónde se las busca, en píxeles desde el pago. */ lejos: 17000,
  /** Se las ve desde esta distancia. */ aparece: 1100,
  /** Chance por día. */ compromete: 0.015, seVa: 0.006, llega: 0.12, limpia: 0.08,
  /** Con este aprecio, espera un poco antes de armar su vida con otro. */ espera: 40,
  recuerdos: 9, charlas: 3,
};

export const APRECIO = {
  saludo: 4, charla: 5, gusta: 9, regalo: 4, marcado: -6, baile: 9, faena: 7, visita: 10, plantada: -8, cumplio: 10, fallo: -12,
  perdon: 10, no: -3, insiste: -8, robo: -20, robado: -8, ausencia: -1, /** Arriba de esto, lo bueno suma la mitad. */ cuesta: 60,
  /** Días sin verse hasta que pesa, si ya había algo. */ extrana: 8,
};

export const JUNTARSE = { /** Días de conocerse, vivencias y clases distintas de vivencia. */ dias: 6, vivencias: 5, clases: 3,
  aprecio: 55, /** Si su plan es otro, hace falta esto para que lo cambie. */ cambia: 74, casarse: 50, edad: 25, insiste: 4, buscado: 40, fama: -20 };

export const CURA_PASA = { /** Días entre una pasada y otra: mínimo y cuánto más. */ cada: 5, mas: 4, hora: 8, /** Hasta dónde llega, y a cuánto casa en un pueblo. */ pago: 6000, pueblo: 600 };

export const CASA_DE_DOS = {
  /** Píxeles: la casa, y estar juntos. */ cerca: 130, juntos: 200,
  /** Minutos de fuego que deja, y leña que junta como mucho. */ fuego: 240, lena: 12, /** Arreglo por hora de trabajo. */ arregla: 1.5,
  /** Chance de salir en el día. */ sale: 0.12,
  /** Días de ausencia hasta que se enfría, hasta que manda recado y hasta que se puede ir. */ enfria: 4, recado: 8, seVa: 12,
  porDia: 1, frio: -1.5, hambre: -3, sinTecho: -4, buscado: -2, /** Chance por día de irse. */ chanceAusente: 0.35, chanceHarta: 0.2, harta: 5,
  /** Lo que baja la chance de ladrones con la pareja en casa, o con un hijo grande. */ cuida: 0.3, cuidaHijo: 0.6,
};

export const EMBARAZO = {
  dura: 9 * MES, /** Desde acá, quien lo lleva no galopa ni doma. */ avanzado: 6 * MES, /** Cuándo se avisa si viene con riesgo. */ aviso: 7 * MES,
  espera: 12, aprecio: 50, chicos: 4, /** Trato con Sabina para que venga. */ sabina: 10,
  /** Riesgo para quien pare y para la criatura; lo que suman los años y el hambre; y lo que queda con partera. */
  riesgo: 0.03, criatura: 0.05, anios: 0.03, desde: 38, hambre: 0.02, partera: 0.25, avisa: 0.05,
  /** Salud que saca si lo lleva quien juega: con partera, sin ella, y si se complica. */ dano: [12, 28, 65],
};

export const HIJOS = {
  tope: 10, /** A cuánto ven lo que hacés. */ ve: 200, /** Chance por día de fiebre antes de los 6, y con un brote. */ fiebre: 0.004, brote: 0.012,
  /** Cada día con fiebre: se cura; y si no lo cuida nadie, o sí, se muere. */ sana: 0.6, muere: 0.05, cuidado: 0.01,
  andar: 28, sigue: 62, corre: 210, atras: 36, aparece: 520, cerca: 22, carinoVuelve: 20,
};
/** Puntos por cosa vista. Quien juega aprende haciendo, más despacio. */
export const SABE = { carneada: 3, lazo: 3, caballo: 0.04, manos: 2, palabra: 1.5, robo: 5, ayuda: 2, yo: 0.35 };

export const LEGADO = { /** Lo que queda del trato, bueno y malo. */ trato: 0.6, renombre: 0.6, fama: 0.5, aprecio: 0.4, ancestros: 12, /** Edad de quien no te conocía. */ edad: [18, 12] };
