/** Los números de la caza. Distancias en píxeles, tiempos en segundos. */
import type { Articulo, ClaseBicho } from './tipos.ts';

export const CAZA = {
  /** A cuánto se asusta cada uno, y a cuánto por segundo dispara. */
  huye: { nandu: 120, venado: 120, tatu: 64, mulita: 72, peludo: 56, chancho: 110, oveja: 46 } satisfies Record<ClaseBicho, number>,
  corre: { nandu: 120, venado: 120, tatu: 60, mulita: 62, peludo: 56, chancho: 100, oveja: 50 } satisfies Record<ClaseBicho, number>,
  anda: 12,
  /** Lo que se achica el susto si vas agachado; los que se entierran ven poco y oyen todo. */ agachado: 0.5, callado: 0.36,
  /** Lo que corre asustado antes de enterrarse, y lo que tarda en volver a salir. */ cava: 2.4, sale: 25, lejos: 110,
  /** A cuánto lo acorrala el perro. */ perro: 62,
  mano: 20, cueva: 34, facon: 28, lanza: 42,
  /** Probabilidad de que se zafe si se lo agarra corriendo. */ zafa: 0.4,
  /** Segundos de cuchillo por animal, y de cavar. */
  carnear: { nandu: 5, venado: 6, tatu: 3, mulita: 3, peludo: 3, chancho: 8, oveja: 6 } satisfies Record<ClaseBicho, number>, cavar: 4,
  /** Lo que se aprende de campo con cada uno. */ saber: 1,
};
/** El chancho no dispara de quien anda a pie: bufa, embiste y queda cansado. Ahí se lo mata. */
export const CHANCHO = {
  ve: 78, veAgachado: 44, bufa: 0.9, embiste: 1.3, corre: 140, choca: 13, cansado: 2.4, sigue: 150,
  /** Salud que saca; con las botas puestas, esta parte. */ saca: 16, botas: 0.7, sangra: 0.3,
  /** Puntazos que aguanta, y lo que vale cada uno. Descuidado, el doble. */ aguanta: 3, facon: 1, lanza: 2, boleado: 7,
};
/** Lo que se saca de cada uno. [a verificar] */
export const SACA: Record<ClaseBicho, Partial<Record<Articulo, number>>> = {
  nandu: { carneCruda: 3, pluma: 4, grasa: 1 },
  venado: { carneCruda: 3, cueroChico: 1 },
  tatu: { carneCruda: 2 },
  mulita: { carneCruda: 1 },
  peludo: { carneCruda: 1, grasa: 1 },
  chancho: { carneCruda: 4, grasa: 3, cueroChico: 1 },
  oveja: { carneCruda: 3, lana: 2, grasa: 1, cueroChico: 1 },
};
/** Grasa que lleva una hornada de velas, y cuántas salen. */
export const VELAS = { grasa: 2, salen: 3 };
