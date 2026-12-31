/** Con qué se pega y con qué se tira, según lo que se lleva en la mano. Aparte de armas.ts porque lo usan también la caza y la guerra. */
import { tiene } from './bolsa.ts';
import type { Arma, Mundo } from './tipos.ts';

export type DeTiro = 'arco' | 'honda' | 'trabuco';
export type Hoja = 'lanza' | 'sable' | 'caronero' | 'facon';
export const esDeTiro = (a: Arma): a is DeTiro => a === 'arco' || a === 'honda' || a === 'trabuco';
export const armaEnMano = (m: Mundo): Arma | null => (m.armas.mano && tiene(m, m.armas.mano) ? m.armas.mano : null);
export const tiraDeLejos = (m: Mundo): boolean => { const a = armaEnMano(m); return !!a && esDeTiro(a); };
const DE_A_PIE: readonly Hoja[] = ['lanza', 'sable', 'caronero', 'facon'];
const DE_A_CABALLO: readonly Hoja[] = ['lanza', 'sable'];
/** Con lo que se pega de cerca: lo de la mano si sirve; si no, lo más largo que se lleve. A caballo, solo lanza o sable. */
export function hojaPara(m: Mundo, arriba: boolean): Hoja | null {
  const sirven = arriba ? DE_A_CABALLO : DE_A_PIE;
  const mano = armaEnMano(m);
  return sirven.find((h) => h === mano) ?? sirven.find((h) => tiene(m, h)) ?? null;
}
