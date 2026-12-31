/** El estado que guarda sueltos.ts. */
export type Sueltos = {
  version: 1;
  /** Papel por haber trabajado: hasta qué minuto y con quién. */
  conchabo: { hasta: number; patron: string } | null;
  /** La partida ya te avisó una vez que andar suelto se paga. */
  avisado: boolean;
  /** Cómo te tiene cada rancherío, de -100 a 100, por su id. */
  trato: Record<string, number>;
  /** Cuántas veces le diste algo a cada uno, por su id. */
  dados: Record<string, number>;
  /** Rancheríos que saben que fuiste con el cuento a la partida. */
  delatados: string[];
  /** Salida de cuatrero en curso: con quién, y hasta qué minuto. */
  salida: { quien: string; hasta: number } | null;
};
