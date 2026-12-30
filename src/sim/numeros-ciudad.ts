/** Los números de Montevideo. Plata en reales; un día de juego son 1440 minutos y un mes del almanaque. Los precios son de juego. [a verificar] */
export const PORTON = {
  /** Cierran a esta hora y abren a esta otra. [a verificar] */ cierra: 21, abre: 6,
  /** Desde qué distancia se ofrece hablar con la guardia. */ cerca: 26,
};
export const GUARDIA = {
  /** Lo buscado desde lo que te pueden reconocer, y la chance de base y por cada punto de más. */ reconoce: 40, base: 0.25, porPunto: 0.01,
  peaje: 1,
  /** Chance de convencer: base, y lo que suman la destreza (ver destrezas.ts), la ropa de ciudad y cada punto de palabra. */ labia: 0.35, ropa: 0.25, palabra: 0.003,
  /** De que un papel falso pase: base y por cada punto de mañas. */ falso: 0.35, mañas: 0.006,
};
export const PENA = { agachado: 0.12, parado: 0.45, /** De día, sin papeles, te ven siempre. */ dia: 1, /** Minutos en que seguir empujando no cuenta como insistir. */ empuja: 8, /** Con João atrás. */ joaoAgachado: 0.15, joaoParado: 0.6 };
export const CUARTO = {
  /** Por mes. */ precio: 4, /** Minutos que te guarda las cosas después de vencido. */ guarda: 1440, maximo: 12,
};
export const CASA = { precio: 120 };
export type ChangaNum = { paga: number; total: number; /** Minutos para terminarla. */ plazo: number; /** Lo que gasta cada viaje. */ cansa: number };
export const CHANGA: Record<'bultos' | 'agua' | 'faroles', ChangaNum> = {
  bultos: { paga: 6, total: 6, plazo: 600, cansa: 2 },
  agua: { paga: 5, total: 4, plazo: 600, cansa: 1.5 },
  /** total: los faroles que haya. */ faroles: { paga: 5, total: 0, plazo: 420, cansa: 0.3 },
};
/** Por cuánto se multiplica el paso con un bulto o los baldes encima, y por cada fardo de contrabando. */
export const LASTRE = { carga: 0.72, fardo: 0.92 };
export const RADIO_CIUDAD = { puesto: 22, farol: 26, puerta: 20 };
export const BARRACA = {
  /** Sobre lo que paga la pulpería. */ mas: 1.3, /** Sobre eso, el cuero con marca. */ marcado: 0.8,
  /** Lo que sube lo buscado por cada cuero marcado, y de más si mira un soldado. */ buscado: 3, avisa: 15,
  /** Chance de que haya un soldado mirando en cada turno de tres horas. */ soldado: 0.3,
};
export const CONTRABANDO = {
  compra: { yerba: 6, tabaco: 8, genero: 11 }, venta: { yerba: 11, tabaco: 15, genero: 21 },
  tope: 3, /** De que te revisen al cruzar un portón con fardos. */ revisa: 0.4, ropa: 0.15, mañas: 0.003,
};
export const TRAJE = { precio: 30 };
export const COMEDIAS = {
  desde: 19, hasta: 23, minutos: 150, salud: 6, palabra: 2,
  precio: { luneta: 4, parado: 1, cazuela: 2, arriba: 1 },
};
export const TAMBORES = { desde: 10, hasta: 22, minutos: 180, salud: 8, monte: 1, palabra: 1, /** Changas de agua para que Tomás te invite, y reales puestos para que te invite Jacinta. */ aguas: 3, puso: 10 };
export const JOAO = {
  precio: 200, sube: 250, tasado: 150,
  /** Lo que Jacinta ya tiene y lo que junta por día. */ tiene: 60, lava: 1,
  letrado: 20, /** Minutos hasta el fallo, y chance base de que salga bien. */ pleito: 4320, gana: 0.75,
  montos: [5, 20],
  /** Lo que te buscan si se van, y los minutos antes de volver a probar si los agarran. */ buscado: 35, espera: 4320, recargo: 40,
};
