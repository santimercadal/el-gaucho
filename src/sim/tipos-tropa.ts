/** El estado del enganche, la leva y la requisa. Lo lleva tropa.ts. */
import type { IdBatalla } from './campanas.ts';
import type { IdBando } from './tipos-bandos.ts';

export const TAREAS = ['lena', 'lanza', 'guardia', 'arreo', 'agua'] as const;
export type ClaseTarea = (typeof TAREAS)[number];
export const PLAZOS_ENGANCHE = [6, 12] as const;

export type Enganche = {
  bando: IdBando; desde: number; hasta: number;
  /** Reales que te deben, y qué parte se puede cobrar de la última caja que llegó. */ debe: number; caja: number;
  faltas: number; merito: number;
  /** Hasta qué minuto tenés permiso, o 0. */ licencia: number;
  orden: { clase: ClaseTarea; plazo: number } | null;
  /** Órdenes dadas, y el día de la última. */ ordenes: number; ordenDia: number; racionDia: number;
  /** Último minuto en que se te vio donde tenías que estar. */ visto: number;
  /** La pelea a la que hay que presentarse, y si fuiste. */ batalla: { id: IdBatalla; estuvo: boolean } | null;
};
export type Requisa = {
  fase: 'aviso' | 'llego';
  /** Cuándo llegan. */ llega: number; bando: IdBando; vacas: number; caballos: number; escondidos: boolean;
};
/** Un papel por lo que se llevaron. bueno: algún día lo pagan. */
export type Vale = { bando: IdBando; reales: number; desde: number; bueno: boolean };
export type Tropa = {
  version: 1;
  enganche: Enganche | null;
  /** De qué bandos te fuiste sin permiso, y cuándo. */ desertor: Partial<Record<IdBando, number>>;
  requisa: Requisa | null;
  /** Antes de este minuto no vuelven a requisar. 0: todavía sin fecha. */ proxRequisa: number;
  vales: Vale[];
  /** Última vez que te quisieron levar. */ leva: number;
  /** Último día que te curaron en un campamento. */ curado: number;
  /** El caballo prestado para el ejercicio, o 0. */ reyuno: number;
};
