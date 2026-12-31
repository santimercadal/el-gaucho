/** Lo que te pasa a vos: golpes, tiros y que te bajen del caballo. Las heridas son las de siempre (cuerpo.ts y salud.ts). */
import { avisar, cartel } from './avisos.ts';
import { montado, voltear } from './caballos.ts';
import { danar, ponerMal } from './cuerpo.ts';
import { puede } from './destrezas.ts';
import { cabeza, rato } from './guerra-rato.ts';
import { dist } from './lugares.ts';
import { CUERPO_A_CUERPO } from './numeros-guerra.ts';
import { azar } from './tiempo.ts';
import type { Causa, Mundo } from './tipos.ts';
import type { Soldado } from './tipos-guerra.ts';

/** Un golpe que entró. Entre uno y otro hay un respiro: nadie cae de tres juntos. */
export function teDan(m: Mundo, cuanto: number, causa: Causa, texto: string): boolean {
  const r = rato(m);
  if (r.respiro > 0 || m.muerte) return false;
  r.respiro = CUERPO_A_CUERPO.respiro;
  m.jugador.durmiendo = false;
  r.sosten = null;
  avisar(m, { tipo: 'herida' });
  if (cuanto >= 12 && m.jugador.males.sangrado === undefined && azar(m) < 0.35) { ponerMal(m, 'sangrado', 100); cartel(m, `${texto} Sangra: vendate.`); } else cartel(m, texto);
  danar(m, Math.round(cuanto), causa);
  return true;
}
/** El que venía amagando baja el golpe. Si te corriste, pega en el aire. */
export function golpeBajo(m: Mundo, s: Soldado, cuanto: number): void {
  const arriba = montado(m);
  if (dist(s.pos, m.jugador.pos) > CUERPO_A_CUERPO.alcance + 8 || (arriba && rato(m).vel > 90)) return;
  // El poncho por delante, agachado; sabiendo, para más.
  const cubre = !arriba && m.jugador.agachado ? CUERPO_A_CUERPO.cubierto * (puede(m, 'ponchoAlBrazo') ? 0.6 : 1) : 1;
  teDan(m, cuanto * cubre * (puede(m, 'guardia') ? 0.85 : 1), 'lanza', cubre < 1 ? 'Lo paró el poncho. Casi todo.' : 'Te alcanzaron.');
}
/** El que tenías encima quedó abierto. */
export function atajar(m: Mundo, s: Soldado): void {
  Object.assign(cabeza(s), { aviso: 0, abierto: CUERPO_A_CUERPO.abierto * (puede(m, 'leerAlOtro') ? 1.5 : 1), espera: 1.8 });
}
export function bajarte(m: Mundo): void {
  if (voltear(m, 'Te bajaron del caballo.')) Object.assign(rato(m), { entre: 0, respiro: CUERPO_A_CUERPO.respiro, ristre: false });
}
