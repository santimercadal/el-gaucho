/** Aspectos fijos de los vecinos y los peones: salen de la misma función que quien juega. */
import { ASPECTO_INICIAL, type Aspecto } from './personaje.ts';
import type { QuienVecino } from '../sim/tipos.ts';

const g = (a: Partial<Aspecto>): Aspecto => ({ ...ASPECTO_INICIAL, ...a });

export const GENTE: Record<QuienVecino | 'peon0' | 'peon1', Aspecto> = {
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
  // Peones: los dos con la divisa azul de la estancia, pero se distinguen de lejos.
  peon0: g({ piel: 2, peinado: 0, pelo: 0, barba: 1, sombrero: 1, colorSombrero: 6, prenda: 0, diseno: 5, tela: 3, guarda: 0, panuelo: 0, chiripa: 6 }),
  peon1: g({ piel: 3, peinado: 2, pelo: 0, barba: 0, sombrero: 2, colorSombrero: 3, prenda: 2, tela: 3, guarda: 6, panuelo: 0, chiripa: 5 }),
};
