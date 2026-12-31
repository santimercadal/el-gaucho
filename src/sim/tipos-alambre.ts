/** El estado del alambrado. */
export const ESTADOS_CAMPO = [
  /** Todavía no vino nadie. */ 'libre',
  /** El mayordomo espera respuesta: con papel, por el medianero; sin papel, por la tierra. */ 'medianero', 'oferta',
  /** Arreglado: pagaste tu parte. Comprado: ahora tenés papel. */ 'arreglado', 'comprado',
  /** Trabajás para la estancia y seguís en el rancho. */ 'puestero',
  /** Te plantaste: cada mes se pierde algo. */ 'plantado',
  /** Cobraste, o te echaron, y hay que irse. */ 'yendose',
] as const;
export type EstadoCampo = (typeof ESTADOS_CAMPO)[number];
export type Marcado = { /** Id del objeto. */ objeto: number; desde: number };
export type Alambre = {
  abiertas: Marcado[]; cortes: Marcado[];
  /** Tramos de obra que clavaste. */ clavados: number[];
  /** Reales que debés por porteras mal cerradas, y cuántas fueron. */ debe: number; porteras: number;
  /** Cuadras hechas y el día de la última, para no trabajar de más. */ cuadras: number; dia: number; hoy: number;
  campo: {
    estado: EstadoCampo; /** Id del rancho del que se habla. */ rancho: number; desde: number; /** Meses ya contados desde entonces. */ mes: number;
    /** Como puestero: el corte que toca arreglar este mes, o -1. */ corte: number;
    /** Recorridas sin hacer, o meses plantado. */ cuenta: number; /** Ya discutiste el precio. */ discutio: boolean; rebaja: boolean;
  };
  /** Cosas que se dicen una sola vez. */ hizo: string[];
};
