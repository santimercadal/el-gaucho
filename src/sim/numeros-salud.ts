/** Números de la salud y de dejar pasar una estación. "Segundos" son de juego sin dormir: 600 son un día. */
import type { MalHondo } from './tipos.ts';

export const HONDO = {
  /** Valor con el que aparece cada mal. */
  arranca: { infeccion: 30, descompostura: 30, pulmonia: 30, viruela: 10, coral: 30 } satisfies Record<MalHondo, number>,
  /** Puntos por segundo que crece sin tratar y que baja tratado. */
  crece: 100 / 900, baja: 100 / 1400,
  /** Salud por segundo con el mal en 100. */
  dano: { infeccion: 0.2, descompostura: 0.1, pulmonia: 0.2, viruela: 0.2, coral: 0.25 } satisfies Record<MalHondo, number>,
  /** Tratado, el daño pesa esto. */
  alivio: 0.4,
  /** Recién acá es grave; antes, el mal no baja la salud de este piso. */
  grave: 90, piso: 15, medio: 50,
  /** Agua por segundo que saca la descompostura en 100. */
  secar: 100 / 600,
};

export const REMEDIO = {
  /** Minutos de juego que dura el efecto de una toma, y cada cuánto se puede repetir. */
  dura: 720, cada: 360,
  /** Lo que baja de entrada y la probabilidad de que prenda. */
  yuyo: { baja: 15, prende: 0.75 }, agua: { baja: 10, prende: 0.65 }, vino: { baja: 20, prende: 0.85 }, sabina: { baja: 25, prende: 0.7 },
  /** Lo que empeora el que no era. */
  equivocado: 10,
};

export const CUIDADO = {
  /** A cuántos píxeles cuida la pareja o Sabina, y acompaña cualquiera. */
  cerca: 200, compania: 100,
  /** Cuánto apuran la cura: dormir en el piso y alguien que te cuide (la cama rinde lo de CAMA). */
  dormir: 1.2, alguien: 1.4,
};

export const HERIDA = {
  /** Salud perdida de golpe que abre una herida. */
  golpe: 8,
  /** Minutos hasta el aviso y hasta que se infecta o cierra. */
  avisa: 120, infecta: 240,
  riesgo: { sucia: 0.7, lavada: 0.3, tapada: 0.4, cuidada: 0.03 },
};

export const PANZA = {
  /** Probabilidad de que caiga mal el agua de creciente, la de bañado y un empacho de comida pasada. */
  creciente: 0.45, banado: 0.35, empacho: 0.25, /** Desde acá los arroyos bajan sucios. */ sucia: 30, turba: 0.15,
  /** Minutos hasta que se nota. */ tarda: 180,
};

export const PECHO = { /** Minutos seguidos de enfriamiento. */ aguanta: 480, riesgo: 0.7 };

export const VIRUELA = {
  /** Probabilidad por día de juego de que empiece un brote, y días que dura (mínimo y azar). */
  brote: 0.03, dura: [2, 3], brotes: 2,
  /** Por hora cerca de su gente; a cuántos píxeles; días hasta que se nota (mínimo y azar). */
  contagio: 0.08, cerca: 120, incuba: [3, 2],
  /** El mal en que se define, y la probabilidad de salir con cuidado y sin él. */
  crisis: 70, /** Pasada la crisis, baja tantas veces más rápido. */ mejora: 2, conCuidado: 0.75, solo: 0.35,
  /** La vacuna llegó a Montevideo en julio de 1805. */
  vacuna: { anio: 1805, mes: 6, sitio: 'montevideo' },
};

export const CORAL = {
  /** Probabilidad de que una víbora nueva sea de coral. */
  rara: 0.025, /** Minutos hasta que se ve doble (mínimo y azar). */ tarda: [150, 150],
  /** Quieto y solo, crece despacio. */ solo: 100 / 1500, /** Recaída acompañado: probabilidad por segundo y cuánto. */ recae: 1 / 600, golpe: 10,
};

export const YUYO = { radio: 16, /** Minutos hasta que vuelve: dos meses. */ vuelve: 2880, /** En otoño rinde más. */ otono: 3, resto: 1 };

export const CASERO = { /** Charques que da una carne. */ charque: 2, /** A cuánto del estaqueadero. */ estaqueadero: 30, panuelo: 1, poncho: 4 };

export const PASAR = {
  /** Tres días, de a tramos. */
  dias: 3, tramo: 45,
  /** Comida que gasta cada persona en tres días (puntos de COMIDA); un chico, la mitad. */
  racion: 200, chico: 0.5,
  /** Leña por día según la estación, y lo que suma cada persona de más. */
  lena: { verano: 1, 'otoño': 2, invierno: 3, primavera: 1.5 }, lenaPorPersona: 0.5,
  agua: 250,
  /** Las necesidades no bajan de acá mientras haya de qué. */
  necesidad: 80,
  /** Lo que tiene que crecer un mal para que te despierte. */
  agrava: 10,
};
