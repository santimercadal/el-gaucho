/** Los papeles y lo que se debe. Liviano: lo miran las partidas, la visita y los paneles. */
import { puede } from './destrezas.ts';
import { PAPELES, PARTIDA } from './numeros-cabildo.ts';
import { tieneConchabo } from './sueltos-conchabo.ts';
import { azar } from './tiempo.ts';
import type { Mundo } from './tipos.ts';
import type { ClasePapel } from './tipos-cabildo.ts';

/** El papel que llevás encima, si vale hoy. */
export function papelDe(m: Mundo, clase: ClasePapel): 'buena' | 'falsa' | null {
  const p = m.cabildo.papeles[clase];
  return !p || (p.hasta && m.minuto >= p.hasta) ? null : p.falso ? 'falsa' : 'buena';
}
/** La papeleta de conchabo que llevás encima, si vale hoy. */
export const papeleta = (m: Mundo): 'buena' | 'falsa' | null => papelDe(m, 'papeleta');
/** La chance de que un papel falso pase. */
export const chanceDeColar = (m: Mundo): number =>
  Math.min(PAPELES.tope, PAPELES.cuela + (m.yo.sabe['mañas'] / 100) * PAPELES.maniaS + (puede(m, 'caraDePiedra') ? PAPELES.cara : 0));
/** Alguien mira ese papel. Gasta azar solo si es falso. false: no coló, y te lo sacan. */
export function cuelaPapel(m: Mundo, clase: ClasePapel): boolean {
  if (papelDe(m, clase) !== 'falsa' || azar(m) < chanceDeColar(m)) return true;
  delete m.cabildo.papeles[clase];
  return false;
}

/** Lo que la partida suma o perdona por tus papeles, aparte de lo que te encuentre encima. */
export function porPapeles(m: Mundo, k: { buscado: boolean; cueros: number; caballo: unknown }): { vago: number; perdonado: boolean; pendiente: number } {
  // Haber trabajado para alguien vale como el papel.
  const tiene = papeleta(m) !== null || tieneConchabo(m);
  return {
    vago: !tiene && !k.buscado && (m.buscado >= PARTIDA.vagoBuscado || m.fama <= PARTIDA.vagoFama) ? PARTIDA.vago : 0,
    perdonado: tiene && k.buscado && !k.cueros && !k.caballo && m.buscado < PARTIDA.perdona,
    pendiente: m.cabildo.multa,
  };
}
