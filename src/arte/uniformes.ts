/** La ropa de tropa de línea: casaca, correaje, pantalón y gorro. Gastada y despareja, como en la época. */
import { azar } from './lienzo.ts';
import { P, TELAS, type Tono } from './paleta.ts';
import type { Uniforme } from '../sim/tipos-campana.ts';

type Gorro = 'bicornio' | 'morrion' | 'barretina' | 'galera' | 'manga';
export type RopaUniforme = {
  casaca: Tono;
  /** Cuello y puños. */ vueltas: number;
  correaje: number;
  /** Dos bandoleras cruzadas o una sola. */ cruzado: boolean;
  pantalon: Tono;
  /** De la rodilla al tobillo. */ polaina: number;
  calzado: number | null;
  chiripa: boolean;
  gorro: Gorro;
  pluma: number; banda: number; chapa: number | null;
  /** El pecho de otro color. */ peto?: number;
};

const tono = (base: number, sombra: number, luz: number): Tono => ({ nombre: '', base, sombra, luz });
const BLANCA = tono(P.cal, P.calSombra, P.hueso);

const AZUL = TELAS[3]!;
const VERDE = TELAS[4]!;
const PARDA = TELAS[5]!;
const NEGRA = TELAS[6]!;
const GRIS = tono(P.piedraSombra, P.lineaSuave, P.piedra);

export const ROPA_UNIFORME: Record<Uniforme, RopaUniforme> = {
  realista: { casaca: BLANCA, vueltas: P.rojo, correaje: P.calHonda, cruzado: true, pantalon: BLANCA, polaina: NEGRA.base, calzado: NEGRA.sombra, chiripa: false, gorro: 'bicornio', pluma: P.rojo, banda: NEGRA.base, chapa: null },
  ingles: { casaca: tono(P.rojo, P.rojoSombra, P.rojoLuz), vueltas: P.azul, correaje: P.hueso, cruzado: true, pantalon: tono(P.piedra, P.piedraSombra, P.piedraLuz), polaina: P.piedraSombra, calzado: NEGRA.sombra, chiripa: false, gorro: 'morrion', pluma: P.hueso, banda: NEGRA.luz, chapa: P.flor },
  porteno: { casaca: AZUL, vueltas: P.rojo, correaje: P.hueso, cruzado: true, pantalon: BLANCA, polaina: P.calSombra, calzado: NEGRA.sombra, chiripa: false, gorro: 'morrion', pluma: P.aguaLuz, banda: P.aguaLuz, chapa: null },
  libertos: { casaca: GRIS, vueltas: P.rojo, correaje: P.tierraLuz, cruzado: false, pantalon: tono(P.calSombra, P.calHonda, P.cal), polaina: P.calSombra, calzado: null, chiripa: false, gorro: 'manga', pluma: P.rojo, banda: P.rojo, chapa: null },
  blandengue: { casaca: AZUL, vueltas: P.rojo, correaje: P.tierraLuz, cruzado: false, pantalon: PARDA, polaina: P.hueso, calzado: P.tierraSombra, chiripa: true, gorro: 'galera', pluma: P.rojo, banda: P.rojo, chapa: null, peto: P.rojo },
  portugues: { casaca: PARDA, vueltas: P.flor, correaje: NEGRA.base, cruzado: true, pantalon: tono(P.azul, AZUL.sombra, AZUL.luz), polaina: NEGRA.base, calzado: NEGRA.sombra, chiripa: false, gorro: 'barretina', pluma: P.hojaSombra, banda: P.flor, chapa: P.piedraLuz },
  imperio: { casaca: VERDE, vueltas: P.flor, correaje: P.hueso, cruzado: true, pantalon: BLANCA, polaina: P.calSombra, calzado: NEGRA.sombra, chiripa: false, gorro: 'morrion', pluma: P.flor, banda: P.flor, chapa: null },
};

/** Cuánto le falta a cada uno: sale de cómo es, así la misma persona se ve siempre igual. */
export const desgaste = (semilla: number, k: number): number => azar(semilla, k, 1807);

// ───────────────────────── Gorros ─────────────────────────
// Frente y espalda se escriben por la mitad y se espejan. K: fieltro, J: su luz, M: banda, F: chapa, P: pluma.
