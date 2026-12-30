/** Los números de las faenas. Distancias en píxeles, tiempos en segundos de juego salvo que diga otra cosa. */
import type { ClaseFaena } from './tipos.ts';

/** meses: 0 es enero. desde y hasta: horas del día en que se trabaja. */
export const CALENDARIO: Record<ClaseFaena, { meses: readonly number[]; desde: number; hasta: number; cuando: string }> = {
  yerra: { meses: [3, 4, 8, 9], desde: 7, hasta: 16, cuando: 'La yerra es en abril y mayo, o en setiembre y octubre.' },
  trigo: { meses: [11, 0], desde: 7, hasta: 16, cuando: 'El trigo se corta en diciembre y enero.' },
  esquila: { meses: [9, 10], desde: 7, hasta: 16, cuando: 'Se esquila en octubre y noviembre.' },
  tambo: { meses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], desde: 4, hasta: 8, cuando: '' },
};

export const FAENAS_COMUN = {
  /** Más lejos que esto se corta; más cerca que "mano" el botón es de la faena. */
  lejos: 500, mano: 330, /** Desde acá el rótulo dice para dónde queda. */ lugar: 170,
  /** Anotaciones que se guardan y largo máximo de la clave. */
  tope: 60, clave: 40,
  /** Lo que cansa una faena entera. */
  sueno: 14, agua: 14,
  /** Trato o renombre por terminarla bien, por hacerla a las apuradas y por dejarla por la mitad. */
  bien: 10, mal: -4, cortada: -2,
  /** Aciertos desde los que se considera bien hecha, y por debajo de los que se hace notar. */
  buena: 0.6, floja: 0.35,
};

/** Lo que rinde una faena entera y sin errores. plata en reales. Referencia: un cuero vale 8 a 14. */
export const PAGA = {
  yerra: { plata: 18, carneAsada: 2 },
  trigo: { plata: 14, pan: 6 },
  esquila: { plata: 7, lana: 3 },
  tambo: { leche: 3, queso: 4 },
} as const;

/** El corral de la yerra y la esquila: medio ancho y medio alto. */
export const CORRAL = { ancho: 72, alto: 56 };

export const YERRA = {
  terneros: 4, correr: 42, rx: 46, ry: 26,
  /** El tiro: a cuánto llega y la franja del pulso. */
  alcance: 72, franja: [0.35, 0.65], periodo: 1.4,
  /** Voltear: segundos de tirar parejo; arriba de "tiron" hay que aflojar; lo que se pierde por segundo si no. */
  voltear: 9, tiron: 0.7, pierde: 0.16, calma: [1.1, 1.4], aviso: 0.45, dura: 0.9, mano: 62,
  /** El hierro: segundos hasta quemar del todo y el momento justo. */
  hierro: 2.6, marca: [0.5, 0.72],
};

export const TRIGO = {
  columnas: 10, hileras: 5, lado: 16,
  /** Del trigal, desde el centro de la faena: arriba a la izquierda. */
  x: -80, y: -96, alcance: 24, periodo: 0.75, franja: [0.3, 0.7],
  /** La era: centro respecto de la faena, radio y el anillo por donde hay que andar. */
  era: { x: 0, y: 40 }, radio: 40, cerca: 38, lejos: 100,
  vueltas: 6, yeguas: 3, /** Radianes por segundo, de a pie y montado. */ tranco: 1.0, galope: 1.5,
  paladas: 12, viento: 0.6, calma: [1.8, 3], sopla: [1.6, 2], entrePaladas: 0.9, aventar: 72,
};

export const ESQUILA = {
  ovejas: 4, asusta: 60, huye: 20, apura: 30, sustoAndando: 0.4, sustoAgachado: 0.14, calma: 0.7, disparada: 90,
  mano: 26, pared: 14, maniar: 2.5, tijera: 9, quieta: [1.8, 1.8], aviso: 0.6, sacude: 0.8, sacudon: 0.7, tajo: 0.08,
};

export const TAMBO = {
  vacas: 3, engancha: 30, sigue: 52, pierde: 84, llega: 22, sentarse: 30,
  tirones: 36, parejo: [0.3, 0.65], rapido: 0.22, lento: 0.9, derrama: 0.025,
};
