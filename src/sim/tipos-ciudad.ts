/** Tipos de vivir y trabajar en Montevideo. Los lleva ciudad.ts. */
import type { Bulto } from './tipos.ts';

export type ClaseChanga = 'bultos' | 'agua' | 'faroles';
/** hecho y total: viajes o faroles. lleva: el bulto o los baldes encima; en los faroles, que el primer yesquero se apagó. */
export type Changa = { clase: ClaseChanga; hecho: number; total: number; desde: number; lleva: boolean };
export const FARDOS = ['yerba', 'tabaco', 'genero'] as const;
export type Fardo = (typeof FARDOS)[number];
/** La ropa de campo guardada mientras se anda de ciudad. */
export type DeCampo = { prenda: number; tela: number; guarda: number; diseno: number; chiripa: number };
export const FINES = ['compra', 'fuga'] as const;
export const DESTINOS = ['puerto', 'campo', 'norte', 'armas'] as const;
/** La libertad de João. Todo en reales y minutos de juego. */
export type Joao = {
  /** Jacinta ya te contó. */ sabe: boolean;
  /** Lo juntado, contando lo tuyo, y lo que pusiste vos. */ junta: number; puso: number;
  /** Don Jaume subió el precio. tasado: lo fijó el juez y no se mueve. */ subio: boolean; tasado: boolean;
  /** Minuto en que sale el fallo, o 0. */ pleito: number;
  /** João dijo que sí a irse. huye: viene con vos ahora. */ quiere: boolean; huye: boolean;
  /** Antes de este minuto no se puede volver a probar. recargo: los agarraron, y el precio subió. */ espera: number; recargo: boolean;
  fin: (typeof FINES)[number] | null;
  /** Lo que eligió él, ya libre. */ destino: (typeof DESTINOS)[number] | null;
};
export type Ciudad = {
  /** Minuto hasta el que vale el permiso de la guardia. 0: no tenés. */
  pase: number;
  /** El cuarto alquilado: hasta qué minuto está pago. */
  cuarto: { hasta: number } | null;
  /** Compraste la casa. */
  casa: boolean;
  /** Lo que dejaste en el cuarto o en la casa. */
  arcon: Bulto[]; guardada: number;
  changa: Changa | null;
  /** Último día en que hiciste cada changa, y cuántas veces le acarreaste agua a Tomás. */
  hechas: Partial<Record<ClaseChanga, number>>; aguas: number;
  /** Día en que la guardia ya te dijo que no a las buenas. */ negado: number;
  /** Fardos sin papeles. */ fardos: Partial<Record<Fardo, number>>;
  /** La ropa de ciudad que compraste; puesta si deCampo no es null. */ traje: boolean; deCampo: DeCampo | null;
  /** Último día de función y año de los últimos tambores; invitado: el año en que vale la invitación. */ funcion: number; tambores: number; invitado: number;
  joao: Joao;
};
export type PedidoCiudad = { tipo: 'ciudad'; que: string; dato?: string | number };
export type AccionCiudad = { tipo: 'verGuardia' } | { tipo: 'changa'; rotulo: string } | { tipo: 'verCuarto' };
export type EstadoCiudad = { tipo: 'guardia'; mensaje: string } | { tipo: 'ciudad'; vista: string; quien?: string; mensaje: string };
