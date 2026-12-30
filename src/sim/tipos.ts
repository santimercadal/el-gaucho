/** Contrato de la simulación. Las escenas leen el Mundo y mandan órdenes; nunca lo modifican. */
import type { Aspecto, Vista } from '../arte/personaje.ts';
import type { Punto } from './mapa.ts';

/** Prendas que se sacan por separado. 'torso' es el poncho, la camisa o el chaleco del Aspecto. */
export const PRENDAS_CUERPO = ['sombrero', 'torso', 'panuelo', 'chiripa', 'botas'] as const;
export type PrendaCuerpo = (typeof PRENDAS_CUERPO)[number];
/** puesta: encima. colgada: secándose junto a un fogón. guardada: en la bolsa. perdida: ya no está (o se usó de venda). */
export type EstadoPrenda = { donde: 'puesta' | 'colgada' | 'guardada' | 'perdida'; agua: number; lugar: Punto | null };

export const ARTICULOS = ['facon', 'lazo', 'chifle', 'carneCruda', 'carneAsada', 'galleta', 'cuero', 'cueroMarcado', 'yuyos'] as const;
export type Articulo = (typeof ARTICULOS)[number];
/** nacio: minuto de juego en que se obtuvo; decide si la carne se pasó. calidad 0 a 1, para cueros. */
export type Bulto = { articulo: Articulo; cantidad: number; nacio: number; calidad: number };

/** Todo de 0 a 100, y 100 es estar bien. */
export type Cuerpo = { salud: number; comida: number; agua: number; sueno: number; calor: number };
export type Mal = 'veneno' | 'sangrado' | 'empacho' | 'enfriado';
export type Causa = 'hambre' | 'sed' | 'frio' | 'veneno' | 'bala' | 'sangrado' | 'empacho' | 'enfriado';

export type Mirada = { vista: Vista; espejo: boolean; paso: 0 | 1 | 2 };

export type Jugador = {
  pos: Punto; mirada: Mirada; agachado: boolean; durmiendo: boolean;
  cuerpo: Cuerpo; males: Partial<Record<Mal, number>>;
  ropa: Record<PrendaCuerpo, EstadoPrenda>;
  bolsa: Bulto[]; plata: number; chifle: number;
};

export type EstadoVaca = 'suelta' | 'enlazada' | 'asustada' | 'muerta' | 'osamenta';
export type Vaca = { id: number; variante: number; pos: Punto; espejo: boolean; paso: 0 | 1 | 2; estado: EstadoVaca; conDueno: boolean; faena: number;
  /** Veces que se cortó la faena. */
  cortes: number;
  /** Minuto de juego en que murió o quedó en osamenta. */
  desde: number };

export type EstadoPeon = 'ronda' | 'sospecha' | 'persigue' | 'apunta' | 'recarga' | 'busca' | 'vuelve';
/** apunta: 0 a 1 mientras encara el arma; al llegar a 1 dispara. */
export type Peon = { id: number; pos: Punto; mirada: Mirada; estado: EstadoPeon; apunta: number };

export type Vibora = { id: number; pos: Punto; espejo: boolean; estado: 'quieta' | 'alerta' | 'ataca' | 'huye' | 'muerta' };

export type QuienVecino = 'curandera' | 'pulpero' | 'paisano' | 'carneador' | 'carneadora';
export type Vecino = { quien: QuienVecino; pos: Punto; mirada: Mirada; presente: boolean };

export type Clima = 'despejado' | 'nublado' | 'lluvia' | 'tormenta';
export type Vida = { cueros: number; vacas: number; ayudas: number; viboras: number; nacio: number };
/**
 * minuto: cuándo murió. enterrada: si había gente cerca, o si alguien lo enterró después; si no, el cuerpo sigue ahí.
 * tela: color del poncho, para reconocerlo. Queda aunque se levante lo que tenía; la más nueva va al final.
 */
export type Tumba = { pos: Punto; nombre: string; minuto: number; enterrada: boolean; tela: number; bolsa: Bulto[]; plata: number;
  /** Ya te vieron sacándole algo: la fama no baja dos veces por el mismo muerto. */
  saqueoVisto?: boolean };

export type Mundo = {
  semilla: number;
  /** Minutos de juego desde el 1 de marzo de 1797 a las 0. Un día de juego es un mes del almanaque. */
  minuto: number;
  clima: Clima;
  nombre: string; aspecto: Aspecto;
  jugador: Jugador; vacas: Vaca[]; peones: Peon[]; viboras: Vibora[]; vecinos: Vecino[]; tumbas: Tumba[];
  /** 0 a 100: cuánto te buscan los de la estancia. */
  buscado: number;
  /** -100 a 100. */
  fama: number;
  /** Temas que ya preguntaste en esta vida. Quien hereda empieza sin ninguno. */
  sabidos: string[];
  carneada: { activa: boolean; avance: number; ayudaste: boolean };
  vida: Vida;
  muerte: { causa: Causa; minuto: number } | null;
};

/** Lo que el jugador hace en este cuadro. accion se mantiene apretada en enlazar, carnear y sujetar. */
export type Orden = { dir: Punto; accion: boolean; agachado: boolean };

export type AccionPosible =
  | { tipo: 'hablar'; quien: QuienVecino } | { tipo: 'enlazar'; vaca: number; punteria: number } | { tipo: 'soltar'; vaca: number } | { tipo: 'sujetar'; vaca: number }
  | { tipo: 'carnear'; vaca: number; avance: number } | { tipo: 'ayudar'; avance: number } | { tipo: 'tomarAgua' } | { tipo: 'asar' }
  | { tipo: 'dormir' } | { tipo: 'matarVibora'; vibora: number } | { tipo: 'recoger'; tumba: number }
  | { tipo: 'enterrar'; tumba: number; avance: number };

/** Pedidos desde los paneles. Devuelven false si no se puede. */
export type Pedido =
  | { tipo: 'comer'; bulto: number } | { tipo: 'tirar'; bulto: number } | { tipo: 'tomarChifle' } | { tipo: 'usarYuyos' } | { tipo: 'vendarse' }
  | { tipo: 'sacarse'; prenda: PrendaCuerpo } | { tipo: 'ponerse'; prenda: PrendaCuerpo } | { tipo: 'colgar'; prenda: PrendaCuerpo }
  | { tipo: 'vender'; bulto: number } | { tipo: 'comprar'; articulo: Articulo } | { tipo: 'curarse' } | { tipo: 'preguntar'; tema: string } | { tipo: 'despertar' }
  /** Sobre un muerto que se tiene al lado. enterrar desde el panel lo entierra con lo que le quede. */
  | { tipo: 'llevar'; tumba: number; que: number | 'plata' | 'todo' } | { tipo: 'enterrar'; tumba: number };

/** Cosas que pasaron en este cuadro: la escena las muestra y después las olvida. */
export type Aviso =
  | { tipo: 'cartel'; texto: string } | { tipo: 'grito'; donde: Punto; texto: string } | { tipo: 'disparo'; desde: Punto; hasta: Punto; acerto: boolean }
  | { tipo: 'pastoSeMueve'; donde: Punto } | { tipo: 'picadura' } | { tipo: 'herida' } | { tipo: 'consiguio'; articulo: Articulo; cantidad: number } | { tipo: 'murio' };
