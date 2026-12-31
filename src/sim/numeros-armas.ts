/** Los números de las armas (docs/armas.md). Distancias en píxeles, tiempos en segundos, y puntos de salud. */
import { CHANCHO } from './numeros-caza.ts';
import type { ClaseBicho } from './tipos.ts';

/** De cerca. chancho: lo que vale cada puntazo contra el cimarrón. */
export const HOJA = {
  lanza: { alcance: 30, saca: 42, chancho: 2, caza: 42 },
  sable: { alcance: 38, saca: 46, chancho: 1.5, caza: 34 },
  caronero: { alcance: 36, saca: 42, chancho: 1.5, caza: 34 },
  facon: { alcance: 30, saca: 36, chancho: 1, caza: 28 },
} as const;
/** El sable de a caballo: no pide carrera, pero con carrera pega más. */
export const SABLAZO = { alcance: 38, saca: 38, porFuerza: 30, cada: 0.9 };

/** min y max: hasta dónde llega recién estirado y estirado del todo; sube: lo que tarda en eso; tiembla: desde cuándo falla el pulso. */
export const TIRO = {
  arco: { min: 50, max: 210, sube: 1, tiembla: 2.6, saca: 48, bicho: 2, chancho: 1 },
  honda: { min: 35, max: 150, sube: 0.8, tiembla: 2.2, saca: 24, bicho: 1, chancho: 0.5 },
} as const;
/** Lo que erra un pulso cansado, y uno con vino encima. */
export const PULSO = { cansado: 0.5, borracho: 0.4 };
export const TRABUCO = {
  /** A quemarropa no se erra; a lo último, casi siempre. */ alcance: 110, cerca: 40, lejos: 0.35, apunta: 0.5,
  saca: 85, chancho: 3, /** Cuántos más agarra la perdigonada, y medio ancho en radianes. */ mas: 2, abre: 0.4,
  /** De pie y a caballo. */ carga: 9, cargaMontado: 14,
  /** Que prenda la cazoleta y no salga el tiro; con lluvia, casi la mitad de las veces. */ falla: 0.06, mojado: 0.45,
  /** Hasta dónde lo oyen los peones y hasta dónde se espantan los animales. */ oye: 460, espanta: 280,
};
/** Lo que aguanta cada animal: una flecha voltea a todos menos al chancho. */
export const AGUANTA: Record<ClaseBicho, number> = { nandu: 2, venado: 2, tatu: 1, mulita: 1, peludo: 1, oveja: 2, chancho: CHANCHO.aguanta };
/** Contra un matrero, según lo mejor que se lleve. */
export const MATRERO = { trabuco: 0.85, sable: 0.68, caronero: 0.68, lanza: 0.62, facon: 0.6, nada: 0.3, /** Que deje algo tirado al irse. */ deja: 0.4 };
/** Lo que se levanta de un muerto con fusil: el fusil se lo lleva la tropa. */
export const DESPOJO = { cargas: 2, caronero: 0.3 };
