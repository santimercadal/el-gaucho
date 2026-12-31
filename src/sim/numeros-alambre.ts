/** Los números del alambrado. Plata en reales, tiempo en segundos de mano o minutos de juego. */
import { MINUTOS_DIA } from './tiempo.ts';

export const HILOS = { /** Pasar entre los hilos. */ pasar: 1.3, /** Abrir o cerrar la portera sin bajarse. */ montado: 1.1, cortar: 2.6, arreglar: 3,
  /** Hasta dónde se alcanza la portera. */ portera: 42 };
/** olvida: minutos que aguanta abierta si te fuiste lejos. cobra: reales por cada una. */
export const PORTERA = { olvida: 200, lejos: 520, cobra: 6, tope: 60, renombre: -4, guarda: 24 };
/** oyen: la chance de que se oiga, de noche y de día. arreglan: lo que tarda en estar como nuevo. */
export const CORTE = { oyenNoche: 0.2, oyenDia: 0.65, agachado: 0.6, buscado: 18, fama: -3, arreglan: MINUTOS_DIA, lejos: 620, tope: 24, alcance: 44 };
/** Segundos de cada paso, la franja buena del tirón y lo que se paga. Una cuadra son tres postes; por día, dos cuadras. */
export const OBRA = { pozo: 2.2, poste: 1.5, estirar: 1.5, atar: 1.4, bien: [0.68, 0.9] as const, postes: 3, porDia: 2, paga: 7, multa: 1, golpe: 3, papel: 3, oficio: 1.2, desde: 6, hasta: 18.5, ve: 700, habla: 38 };
export const CAMPO = {
  /** Lo que vale quedarse con el papel, y con uno viejo en la mano. */ compra: 120, conPapelViejo: 80,
  /** Desde que rige el Código Rural, la mitad del vecino es obligatoria. */ codigo: 1876, medianero: 24, rebaja: 0.6, vacas: 2, irse: 40, plazo: 2, /** Meses que espera respuesta. */ espera: 3,
  puestero: 8, /** Recorridas que se perdonan. */ faltas: 3, /** Meses que se aguanta plantado. */ aguanta: 6, buscado: 12, cerca: 900, visita: 420, desaloja: 300,
};
