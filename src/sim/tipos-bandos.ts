/** Tipos de los bandos. Los lleva bandos.ts. */
export const BANDOS = ['artiguista', 'realista', 'porteno', 'portugues'] as const;
export type IdBando = (typeof BANDOS)[number];
/** 'propio': el tuyo. */
export type MiBando = { cual: IdBando | 'propio'; desde: number; /** Solo el propio. */ nombre: string; divisa: number };
export const CLASES_ENCARGO = ['parte', 'caballos', 'cueros', 'viveres', 'esconder'] as const;
export type ClaseEncargo = (typeof CLASES_ENCARGO)[number];
/** Uno por vez. dador y destino: 'idDelSitio:n'. */
export type Encargo = {
  clase: ClaseEncargo; bando: IdBando; dador: string; destino: string; cuanto: number; entregado: number; desde: number; plazo: number; paga: number;
  /** esconder: noches seguidas sin comer. */ hambre: number;
};
export type Bandos = {
  mio: MiBando | null;
  /** -100 a 100: cómo te tiene cada uno. */
  trato: Record<IdBando, number>;
  /** Los que dejaste, del más viejo al más nuevo. */
  dejados: { cual: IdBando | 'propio'; minuto: number }[];
  encargo: Encargo | null;
  /** Encargos cumplidos para cada uno. */
  cumplidos: Record<IdBando, number>;
  /** Cuándo le dijiste que no a cada uno. */
  negado: Partial<Record<IdBando, number>>;
  /** Hasta qué minuto nadie te da otro encargo. */
  descanso: number;
};
export type PedidoBando = { tipo: 'bando'; que: string; dato?: string | number; nombre?: string };
export type EstadoBando = { tipo: 'bando'; vista: string; mensaje: string; nombre?: string; divisa?: number; /** Con quién se está hablando. */ quien?: string };
