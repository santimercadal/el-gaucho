/** Lo que comparten las piezas de las campañas y del epílogo, y lo que mira el dibujo. */
import type { Aspecto } from '../arte/personaje.ts';
import type { Punto } from './mapa.ts';
import type { Mirada } from './tipos.ts';
import type { IdBando } from './tipos-bandos.ts';

/** Con qué ropa va la tropa. El gaucho de tropa va con la suya: sin uniforme. */
export const UNIFORMES = ['realista', 'ingles', 'porteno', 'libertos', 'blandengue', 'portugues', 'imperio'] as const;
export type Uniforme = (typeof UNIFORMES)[number];
export type ArmaDeGuerra = 'nada' | 'facon' | 'lanza' | 'sable' | 'fusil';

/** Alguien a dibujar en un campo, un campamento o una caravana. La simulación arma la lista; Campana.ts la pinta. */
export type Figurante = {
  /** Único en la lista y estable mientras exista. */ id: string;
  /** De una paleta corta: cada combinación distinta de aspecto, uniforme, arma y postura es una textura. */ aspecto: Aspecto;
  uniforme?: Uniforme;
  pos: Punto; mirada: Mirada;
  /** Pelaje del caballo que monta, o -1 si va a pie. */ caballo: number;
  /** A caballo: cómo anda. A pie no se mira. */ marcha: 'quieto' | 'paso' | 'galope';
  arma: ArmaDeGuerra; postura: 'parado' | 'agachado' | 'acostado';
  /** Lo que se le ve arriba de la cabeza. */ signo?: 'pide' | 'manda' | 'rinde';
  /** Lleva la bandera de ese bando. */ bandera?: IdBando | 'ingles';
};
/** Una cosa puesta en el campo por un tiempo: carpa, fogón, cañón, carreta, bandera. cuadro: nombre en objetos.png. */
export type Utileria = {
  id: string; cuadro: string; pos: Punto; espejo: boolean;
  /** Si se mueve, cuántos cuadros tiene: `${cuadro}-0`, `${cuadro}-1`… */ cuadros?: number;
  /** Va pegada al suelo: no tapa a nadie. */ piso?: boolean;
  /** Lo que frena, desde el punto de apoyo: medio ancho y alto. */ base?: readonly [number, number];
};
/** La acción del botón que ofrece cualquiera de las piezas. */
export type PiezaCampana = 'guerra' | 'tropa' | 'hechos' | 'anos' | 'alambre' | 'razas' | 'sueltos';
export type AccionCampana =
  /** Se toca o se mantiene: lo que dure lo lleva la pieza. avance: 0 a 1 para la barra, o null. */
  | { tipo: 'gesta'; de: PiezaCampana; rotulo: string; avance: number | null }
  /** Abre un panel de esa pieza. */
  | { tipo: 'verCampana'; de: PiezaCampana; vista: string; dato?: string; rotulo: string };
export type PedidoCampana = { tipo: 'campana'; de: PiezaCampana; que: string; dato?: string | number };
export type EstadoCampana = { tipo: 'campana'; de: PiezaCampana; vista: string; dato?: string; mensaje: string };
