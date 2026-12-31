/** Aspectos fijos de los vecinos y los peones: salen de la misma función que quien juega. */
import { ASPECTO_INICIAL, type Aspecto } from './personaje.ts';
import type { QuienVecino } from '../sim/tipos.ts';

const g = (a: Partial<Aspecto>): Aspecto => ({ ...ASPECTO_INICIAL, ...a });

export const GENTE: Record<QuienVecino | 'peon0' | 'peon1' | 'dueno', Aspecto> = {
  // Sabina: vieja, cobriza, rodete canoso, pollera parda y blusa verde.
  curandera: g({ piel: 3, peinado: 3, pelo: 4, barba: 0, sombrero: 0, prenda: 3, tela: 4, panuelo: 5, chiripa: 5 }),
  // Pulpero: blanco, sin sombrero, bigote colorado, camisa blanca y chaleco negro.
  pulpero: g({ piel: 0, peinado: 0, pelo: 3, barba: 1, sombrero: 0, prenda: 2, tela: 0, guarda: 6, panuelo: 2, chiripa: 3 }),
  // Paisano: canoso, barba, sombrero pardo y poncho pardo rayado.
  paisano: g({ piel: 2, peinado: 1, pelo: 4, barba: 2, sombrero: 1, colorSombrero: 5, prenda: 0, diseno: 4, tela: 5, guarda: 0, panuelo: 3, chiripa: 6 }),
  // Carneador: africano, gorro de manga colorado, en camisa.
  carneador: g({ piel: 4, peinado: 0, pelo: 0, barba: 1, sombrero: 3, colorSombrero: 1, prenda: 1, tela: 0, panuelo: 1, chiripa: 5 }),
  // Carneadora: trenza, pañuelo colorado en la cabeza, pollera azul.
  carneadora: g({ piel: 1, peinado: 2, pelo: 0, barba: 0, sombrero: 4, colorSombrero: 1, prenda: 3, tela: 0, panuelo: 3, chiripa: 3 }),
  // Puestero: barba negra, sombrero negro y poncho colorado de una franja amarilla.
  puestero: g({ piel: 2, peinado: 1, pelo: 0, barba: 2, sombrero: 1, colorSombrero: 6, prenda: 0, diseno: 1, tela: 1, guarda: 2, panuelo: 0, chiripa: 5 }),
  // Los canarios de la chacra. Ella: pañuelo blanco en la cabeza, blusa amarilla y pollera colorada.
  chacarera: g({ piel: 0, peinado: 1, pelo: 1, barba: 0, sombrero: 4, colorSombrero: 0, prenda: 3, tela: 2, panuelo: 4, chiripa: 1 }),
  // Él: sombrero de paja, pelo rubio sin barba, camisa blanca, chaleco colorado y calzón verde.
  chacarero: g({ piel: 0, peinado: 0, pelo: 2, barba: 0, sombrero: 1, colorSombrero: 2, prenda: 2, tela: 0, guarda: 1, panuelo: 4, chiripa: 4 }),
  // El del papel: de pueblo, todo de negro, con corbatín y medias blancas, canoso y afeitado.
  dueno: g({ piel: 0, peinado: 0, pelo: 4, barba: 0, sombrero: 1, colorSombrero: 6, prenda: 1, tela: 6, panuelo: 0, chiripa: 6 }),
  // Peones: los dos con la divisa azul de la estancia, pero se distinguen de lejos.
  peon0: g({ piel: 2, peinado: 0, pelo: 0, barba: 1, sombrero: 1, colorSombrero: 6, prenda: 0, diseno: 5, tela: 3, guarda: 0, panuelo: 0, chiripa: 6 }),
  peon1: g({ piel: 3, peinado: 2, pelo: 0, barba: 0, sombrero: 2, colorSombrero: 3, prenda: 2, tela: 3, guarda: 6, panuelo: 0, chiripa: 5 }),
};

/** Los mismos puestos después de 1850: otra gente, y no se confunde con la de antes ni de lejos. */
export const GENTE_DESPUES: Record<QuienVecino, Aspecto> = {
  // Braulia: joven todavía, trenza negra, blusa amarilla y pollera verde.
  curandera: g({ piel: 3, peinado: 2, pelo: 0, barba: 0, sombrero: 0, prenda: 3, tela: 2, panuelo: 1, chiripa: 4 }),
  // Etchart: vasco, barba colorada, gorra oscura, camisa blanca y chaleco azul.
  pulpero: g({ piel: 0, peinado: 0, pelo: 1, barba: 2, sombrero: 3, colorSombrero: 6, prenda: 2, tela: 0, guarda: 3, panuelo: 1, chiripa: 6 }),
  // Goyo Lemos: joven, de bigote, sombrero negro y poncho azul de guarda.
  paisano: g({ piel: 2, peinado: 0, pelo: 0, barba: 1, sombrero: 1, colorSombrero: 6, prenda: 0, diseno: 2, tela: 3, guarda: 0, panuelo: 1, chiripa: 5 }),
  // Liborio: africano, canoso, sin sombrero, en camisa azul.
  carneador: g({ piel: 4, peinado: 0, pelo: 4, barba: 2, sombrero: 0, prenda: 1, tela: 3, panuelo: 2, chiripa: 0 }),
  // Nemesia: morena, rodete, blusa colorada y pollera parda.
  carneadora: g({ piel: 3, peinado: 3, pelo: 0, barba: 0, sombrero: 0, prenda: 3, tela: 1, panuelo: 0, chiripa: 5 }),
  // Ceferino: canoso, sombrero pardo y poncho pardo liso.
  puestero: g({ piel: 1, peinado: 1, pelo: 4, barba: 2, sombrero: 1, colorSombrero: 5, prenda: 0, diseno: 0, tela: 5, guarda: 5, panuelo: 6, chiripa: 3 }),
  // Los de la Liguria. Assunta: pañuelo verde en la cabeza, blusa blanca y pollera azul.
  chacarera: g({ piel: 0, peinado: 1, pelo: 0, barba: 0, sombrero: 4, colorSombrero: 4, prenda: 3, tela: 0, panuelo: 1, chiripa: 3 }),
  // Bautista: sombrero de paja, bigote negro, camisa blanca y chaleco pardo.
  chacarero: g({ piel: 0, peinado: 0, pelo: 0, barba: 1, sombrero: 1, colorSombrero: 2, prenda: 2, tela: 0, guarda: 5, panuelo: 1, chiripa: 6 }),
};
