/** El estado de la pieza «hechos» (m.gesta). Lo demás sale del reloj. */
import type { Punto } from './mapa.ts';
import type { QuienVecino } from './tipos.ts';

export const SITUACIONES = ['rueda', 'buey', 'parto', 'entierro', 'vuelve', 'compartir'] as const;
export type Situacion = (typeof SITUACIONES)[number];
/** no: nunca se pidió (o se volvió a empezar). espera: anotado, sin resolver. plazo: con posesión, falta poblar. dada: cumplida. perdida: pasó a otro. */
export const ESTADOS_TIERRA = ['no', 'espera', 'plazo', 'dada', 'perdida'] as const;
export type EstadoTierra = (typeof ESTADOS_TIERRA)[number];

export type Hechos = {
  version: 1;
  /** Ids de lo que ya sabés, vivido o contado (ver charla-hechos.ts). */
  sabe: string[];
  exodo: {
    /** Vas con la columna. */ va: boolean;
    /** Las situaciones que ya salieron. */ hechas: Situacion[];
    /** La que hay ahora, donde pasó y cuándo empezó. */ ahora: { que: Situacion; pos: Punto; desde: number } | null;
    /** Minuto desde el que puede salir otra. */ proxima: number;
    /** Manos que diste. */ ayudas: number;
  };
  /** Los del pago que se fueron y en qué minuto vuelven. null: todavía no decidieron. */
  pago: { quien: QuienVecino; vuelve: number }[] | null;
  tierra: { estado: EstadoTierra; /** Cuándo vence la espera o el plazo; en perdida, desde cuándo se puede pedir de nuevo. */ vence: number; prorroga: boolean; /** El papel lo firmó el gobierno de antes y falta revalidarlo. */ anulada: boolean };
  /** Cosas que se hacen una sola vez. */
  hizo: string[];
};
