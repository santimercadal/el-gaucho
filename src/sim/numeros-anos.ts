/** Los números de la pieza «anos». */
export const SALTO = {
  /** Años del almanaque en que se ofrece. Más tarde no entra una generación entera. */ desde: 1829, ultimo: 1848,
  /** Adónde se llega: marzo de 1872, a las siete. */ anio: 1872, mes: 3, hora: 7,
  /** Quien juega tiene que llegar a viejo: años cumplidos en 1872. */ minimo: 50,
  /** Edad de quien sigue. */ nietos: [20, 30],
  /** Cuando sigue el propio hijo, hasta qué edad. */ hijo: 37,
  /** Edades para tener hijos. */ ella: [18, 43], el: [18, 58],
  /** Edad que nadie pasa, y la chance de llegar con menos. */ tope: 85, joven: 0.9, viejo: 0.35,
  /** Cuánto queda. */ fama: 0.4, renombre: 0.3, vacas: 3, tios: 3, candidatos: 3,
  /** Desde la puerta del rancho, en píxeles. */ puerta: 46,
};
export const VIEJO = {
  /** Entre qué años no amanece. */ desde: 1873, hasta: 1879, hora: 6,
  /** Días que espera que se elija; después lo entierra la familia. */ espera: 3,
  cerca: 30, cuentos: 24, /** Está afuera entre estas horas. */ sale: 6, entra: 21,
  /** Hasta dónde se busca un árbol o el agua. */ arbol: 420, agua: 620,
};
export const LIBRO = { vidas: 30, hechos: 3, texto: 120 };
/** Desde acá los puestos del pago los ocupa otra gente. [a verificar]: es criterio del juego, no un dato. */
export const OTRA_GENTE = 1850;
/** La fama que hace que se acuerden bien o mal del apellido. */
export const APELLIDO = { buena: 8, mala: -8 };
/** Desde cuándo casi todos andan de bombacha. */
export const BOMBACHA = { desde: 1860, casiTodos: 0.85 };
