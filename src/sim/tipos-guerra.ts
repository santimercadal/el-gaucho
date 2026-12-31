/** El estado de la pieza «guerra»: méritos, la batalla en curso y si se cayó prisionero. Lo lleva guerra.ts. */
import type { IdBatalla, Lado } from './campanas.ts';
import type { Punto } from './mapa.ts';
import type { IdBando } from './tipos-bandos.ts';

export type Cual = IdBando | 'propio';
export const PAPELES = ['lanza', 'pie', 'caballada', 'heridos'] as const;
/** Las cuatro maneras de estar. */
export type Papel = (typeof PAPELES)[number];
export type Fase = 'junta' | 'frente' | 'choque' | 'desbande' | 'despues';
/** fila: de pie y con los suyos. caido: herido en el suelo. corre: se va del campo. fuera: no está (o todavía no llegó). */
export const ESTADOS_SOLDADO = ['fila', 'caido', 'muerto', 'rendido', 'corre', 'fuera'] as const;
export type EstadoSoldado = (typeof ESTADOS_SOLDADO)[number];
export type Soldado = {
  /** Su lugar en la lista de la batalla: de ahí salen la cara, la ropa, el arma y el nombre. */ n: number;
  pos: Punto; vida: number; estado: EstadoSoldado;
  /** Le bajaron el caballo. */ aPie: boolean;
  /** Ya lo vendaste. */ atendido: boolean;
};
/** Lo que hiciste ahí. */
export const HECHOS_PELEA = ['derribos', 'vendas', 'salvo', 'calma', 'remonta', 'espanto', 'perdono', 'remato'] as const;
export type Hizo = Record<(typeof HECHOS_PELEA)[number], number>;
/** Uno de los tuyos en el suelo. */
export type TuyoCaido = { id: string; pos: Punto; cargado: boolean };
export type EnCurso = {
  id: IdBatalla;
  /** De qué lado te presentaste. null: mirando. */ lado: 0 | 1 | null; papel: Papel | null;
  /** Vacía: el campo está lejos. */ gente: Soldado[];
  hizo: Hizo; /** Ya se hizo la cuenta de cómo te fue. */ cerrada: boolean;
  /** A quién llevás cargado: el n de un soldado, o -1. */ carga: number;
  tuyos: TuyoCaido[]; /** Los tuyos que no quisieron entrar con ese bando. */ noVan: string[];
  /** Caballos sin jinete que quedan por agarrar después. */ sueltos: number;
};
export const COMOS = ['firme', 'huyo', 'preso', 'miro'] as const;
export type Como = (typeof COMOS)[number];
export type Preso = {
  bando: Lado; pos: Punto; desde: number; hasta: number;
  /** La última noche que se probó escapar, o -1. */ fuga: number; charlas: number;
};
export type Guerra = {
  version: 1;
  merito: Record<Cual, number>;
  /** Dónde estuviste y cómo saliste. */ hechas: { id: IdBatalla; lado: 0 | 1 | null; como: Como }[];
  batalla: EnCurso | null; preso: Preso | null;
};
