/** Tipos de los papeles, la ley y el calabozo. Los lleva cabildo.ts. */
export type Papel = { falso: boolean; /** Minuto en que vence, o 0 si no vence. */ hasta: number };
export const CLASES_PAPEL = ['papeleta', 'titulo', 'carta'] as const;
export type ClasePapel = (typeof CLASES_PAPEL)[number];
export const FALTAS = ['cuero', 'pelea', 'deuda', 'sinPapeles', 'papelFalso', 'pasquin', 'robo', 'bando'] as const;
export type Falta = (typeof FALTAS)[number];
export const CELDAS = ['gaucho', 'charrua', 'portugues', 'liberto', 'bachiller'] as const;
export type Celda = (typeof CELDAS)[number];
export const PASQUINES = ['alcalde', 'realista', 'artiguista', 'porteno', 'portugues'] as const;
export type ClasePasquin = (typeof PASQUINES)[number];
export type Preso = {
  por: Falta; desde: number; hasta: number;
  /** Quién te tocó en la celda, cuánto conversaron y si ya te enseñó. */
  celda: Celda; charlas: number; aprendio: boolean;
  /** Cada salida de estas se prueba una vez. fuga: el día del último intento, o -1. */
  amigo: boolean; letrado: boolean; fuga: number;
};
export type Cabildo = {
  papeles: Partial<Record<ClasePapel, Papel>>;
  /** Adentro del calabozo, hasta qué minuto. */
  preso: Preso | null;
  /** Reales de multa que quedaron debiendo. */
  multa: number;
  /** Los que conociste adentro. */
  conocidos: Celda[];
  /** Lecciones de letras, hasta LETRADO.lecciones. */
  letras: number;
  /** El pasquín que llevás escrito. */
  pasquin: ClasePasquin | null;
  /** Lo que el letrado te pidió a cambio. */
  favor: number | null;
  /** Hasta qué minuto vale la presentación del letrado. */
  presentado: number;
  /** Días: el último en que se pidió audiencia, el de la audiencia concedida y el del último pasquín. -1: nunca. */
  pedida: number; audiencia: number; clavado: number;
  /** Minuto de la última denuncia de contrabando, o -1. */
  denuncio: number;
};
export type PedidoCabildo = { tipo: 'cabildo'; que: string; dato?: string | number };
export type AccionCabildo = { tipo: 'verCabildo'; donde: string };
export type EstadoCabildo = { tipo: 'cabildo'; vista: string; quien?: string; mensaje: string } | { tipo: 'preso'; vista: string; mensaje: string };
