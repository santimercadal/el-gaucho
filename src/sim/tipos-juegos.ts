/** Contrato de los juegos de la pulpería. Todo es JSON plano: la mesa se guarda con la partida. Ver docs/etapa-6.md. */
import type { Naipe } from './naipes.ts';

/** De 0 a 1 cada una. */
export type Manera = {
  /** Cuánto canta sin cartas. */ miente: number; /** Cuánto le cuesta decir que no. */ quiere: number;
  /** Qué tan bien juega: con 0 se equivoca seguido y cuenta mal. */ juega: number;
  /** Cuánto se le nota lo que tiene. */ gestos: number; /** Chance de hacer trampa. */ trampa: number;
};
/** Lo que se escapa antes de cantar o de contestar. Nunca es seguro. */
export type Gesto = 'traga' | 'miraCartas' | 'sonrie' | 'rasca' | 'quieto' | 'tamborilea';
export type Sena = 'dos' | 'cuatro' | 'cinco' | 'once' | 'diez' | 'as' | 'siete' | 'tres' | 'dosComun' | 'nada';

export type CantoTruco = 'truco' | 'retruco' | 'valeCuatro';
export type CantoEnvido = 'envido' | 'realEnvido' | 'faltaEnvido';
export type CantoFlor = 'flor' | 'conFlorEnvido' | 'conFlorRealEnvido' | 'contraflorAlResto';
export type JugadaTruco =
  | { tipo: 'carta'; naipe: Naipe }
  | { tipo: 'canto'; que: CantoTruco | CantoEnvido | CantoFlor }
  | { tipo: 'responder'; quiere: boolean }
  /** Decir los tantos, del envido o de la flor. 'son buenas' es no decirlos. */
  | { tipo: 'tantos'; dice: number } | { tipo: 'sonBuenas' }
  /** Los tantos que dijo el otro no daban: solo cuando las cartas ya se vieron. */
  | { tipo: 'reclamar' }
  | { tipo: 'sena'; que: Sena } | { tipo: 'mazo' }
  /** Terminó la mano y se vieron las cartas: dar la que sigue. */
  | { tipo: 'seguir' };
export type OpcionesTruco = {
  /** 2, 4 o 6. La silla 0 es quien juega; los equipos son pares contra impares. */ sillas: 2 | 4 | 6;
  hasta: 30 | 40; semilla: number;
  /** Cuánto disimula quien juega, de 0 a 1. */ cara: number;
};
/** Lo que pasó, en orden, para mostrarlo de a uno. */
export type SucesoTruco =
  | { tipo: 'reparte'; mano: number; muestra: Naipe } | { tipo: 'carta'; silla: number; naipe: Naipe }
  | { tipo: 'canta'; silla: number; que: CantoTruco | CantoEnvido | CantoFlor } | { tipo: 'responde'; silla: number; quiere: boolean }
  | { tipo: 'dice'; silla: number; tantos: number | null } | { tipo: 'vuelta'; gana: number | null }
  /** Con un reclamo bueno, cuantos es negativo para el que contó mal. */
  | { tipo: 'puntos'; equipo: 0 | 1; cuantos: number; por: 'truco' | 'envido' | 'flor' | 'florCallada' | 'malContado' | 'mazo' }
  /** Alguien reclamó los tantos de los otros: si tenía razón, atrás vienen los puntos que cambian de dueño. */
  | { tipo: 'reclama'; silla: number; bien: boolean } | /** Miró las cartas y no reclama. */ { tipo: 'sigue'; silla: number }
  /** Las cartas que se ven al final de la mano, por silla. */
  | { tipo: 'muestran'; cartas: Naipe[][] } | { tipo: 'pescado'; silla: number; que: 'mentira' | 'sena' }
  /** tapada: la hizo un rival y quien juega no la vio; que viene en 'nada'. */
  | { tipo: 'sena'; silla: number; que: Sena; tapada?: true } | { tipo: 'mazo'; silla: number } | { tipo: 'termino'; gana: 0 | 1 };

export type JugadaConga =
  | { tipo: 'levantar'; de: 'mazo' | 'pozo' } | { tipo: 'tirar'; naipe: Naipe }
  /** Tira esa carta boca abajo y corta. */ | { tipo: 'cortar'; naipe: Naipe }
  | { tipo: 'reenganchar'; quiere: boolean } | { tipo: 'seguir' };
export type SucesoConga =
  | { tipo: 'reparte'; mano: number } | { tipo: 'levanta'; silla: number; de: 'mazo' | 'pozo' } | { tipo: 'tira'; silla: number; naipe: Naipe }
  | { tipo: 'corta'; silla: number; conga: boolean } | { tipo: 'suma'; silla: number; puntos: number } | { tipo: 'muestran'; cartas: Naipe[][] }
  | { tipo: 'afuera'; silla: number } | { tipo: 'reengancha'; silla: number; con: number } | { tipo: 'termino'; gana: number };

export type CaraTaba = 'suerte' | 'culo' | 'costado' | 'pinino';
export type JugadaTaba =
  /** pulso: 0 a 1, qué tan cerca del centro de la franja se soltó. */
  | { tipo: 'tirar'; pulso: number } | { tipo: 'revisar' } | { tipo: 'cambiarTaba' };
export type SucesoTaba =
  | { tipo: 'cae'; silla: number; cara: CaraTaba } | { tipo: 'gana'; silla: number; veces: number; /** Con culo paga solo quien tiró; si no está, pagan todos los demás. */ paga?: number }
  | { tipo: 'revisada'; cargada: boolean } | { tipo: 'cambia' };
