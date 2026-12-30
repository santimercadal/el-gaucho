/** Los números del Cabildo: papeles, audiencia, multas y calabozo. Un día de juego es un mes del almanaque. */
import { MINUTOS_DIA } from './tiempo.ts';
import type { ClasePapel, Falta } from './tipos-cabildo.ts';

/** En reales. falso: lo que cobra el escribano por inventarlo. */
export const PAPEL: Record<ClasePapel, { buena: number; falso: number }> = {
  papeleta: { buena: 8, falso: 4 }, titulo: { buena: 90, falso: 30 }, carta: { buena: 12, falso: 6 },
};
export const PAPELES = {
  /** La papeleta vence al año. */ vence: 12 * MINUTOS_DIA, minutos: 30,
  /** Lo que hay que valer en algún lado para tener patrón, y la fama para que alguien firme una carta. */ patron: 8, fama: 10,
  /** Chance de que un papel falso cuele: base, lo que suman las mañas (a 100) y la cara de piedra. */ cuela: 0.55, maniaS: 0.35, cara: 0.15, tope: 0.95,
};
/** Abre el escribano, y da audiencia el alcalde, de tal hora a tal otra. */
export const HORAS = { escribano: [8, 18], alcalde: [7, 12], noche: [21, 6] } as const;
export const AUDIENCIA = {
  /** Puntos de presencia que hacen falta. */ pide: 2, minutos: 40,
  ropa: 2, sinRopa: -3, botas: -2, chaleco: 1, mojado: -2, porFama: 25, carta: 2, letrado: 3, armado: -2,
  /** Chance de que el facón no esté cuando salís. */ faconPerdido: 0.2,
  causa: { base: 5, porBuscado: 10, chance: 0.5, punto: 0.08, letrado: 0.15 },
  denuncia: { premio: 4, cada: 30 * MINUTOS_DIA, fama: -5, renombre: -8, bando: 5, recupera: 0.6 },
};
export const LETRADO = {
  presentar: 10, escribir: 8, leccion: 5, lecciones: 3, palabra: 60, defensa: 25, /** Vale la presentación. */ vale: MINUTOS_DIA,
  favores: [['galleta', 3], ['yuyos', 2], ['damajuana', 1]] as const,
};
export const PARTIDA = {
  /** Lo que cobran por andar sin papeleta a quien ya da que hablar. */ vago: 3, vagoBuscado: 20, vagoFama: -30,
  /** Con papeleta buena y sin nada raro, hasta este buscado te dejan seguir. */ perdona: 60,
  /** Desde acá te llevan: sin papeles y corrido o sin poder pagar; con tantos cueros ajenos; o debiendo tanto. */ buscado: 60, cueros: 6, deuda: 40,
  /** Lo que se anota si el papel falso no cuela en el campo. */ falso: 10,
  /** Si el título resulta falso. */ titulo: 20,
};
export const PASQUIN = {
  papel: 1, minutos: 30, radio: 60, /** Chance de que te vean: parado, agachado, y lo que quitan las mañas (a 100) o suma la noche clara. */ visto: 0.4, agachado: -0.2, mañas: -0.15, claro: 0.1,
  fama: 2, alcalde: 4, bando: 8, renombre: 3,
};
export const PELEA = { /** Chance de que el soldado te lleve después de unas piñas en la ciudad. */ preso: 0.35 };
/** Días de condena y reales para salir pagando. */
export const CONDENA: Record<Falta, { dias: number; multa: number }> = {
  pelea: { dias: 2, multa: 12 }, sinPapeles: { dias: 2, multa: 15 }, deuda: { dias: 3, multa: 10 }, cuero: { dias: 4, multa: 30 },
  pasquin: { dias: 4, multa: 30 }, papelFalso: { dias: 5, multa: 40 }, robo: { dias: 6, multa: 50 }, bando: { dias: 6, multa: 60 },
};
export const CALABOZO = {
  fama: -5,
  /** Adentro nadie se muere de hambre ni de sed: de acá no se baja. */ piso: { comida: 20, agua: 40, sueno: 60, calor: 60, salud: 30 },
  /** Con lo que se sale, como mucho. */ flaco: { comida: 30, salud: 75 },
  /** De a cuánto corre el reloj adentro. */ tranco: 60,
  charla: 30, leccion: 180,
  amigo: { minutos: MINUTOS_DIA / 2, base: 0.75, porDia: 0.08, fama: 200, lealtad: 40, cuestaLealtad: 5, cuestaTrato: 8, cuestaRenombre: 10 },
  defensa: { minutos: MINUTOS_DIA / 2, chance: 0.65, labia: 0.1 },
  leva: { dias: 2, paga: 8, bando: 15 },
  fuga: { chance: 0.3, mañas: 0.25, monte: 0.2, ayuda: 0.2, tope: 0.85, dias: 2, golpe: 15, buscado: 60 },
  /** Nunca más que esto adentro. */ tope: 40 * MINUTOS_DIA,
};
