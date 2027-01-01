/** Correr a pie: el aire que se gasta, lo que lo acorta y cuándo no se puede. El del caballo está en caballos.ts. */
import { cartel } from './avisos.ts';
import { peso } from './bolsa.ts';
import { lastreCiudad } from './ciudad.ts';
import { embarazoAvanzado } from './hijos.ts';
import { lastreGuerra } from './guerra.ts';
import { AGUANTE, NECESIDAD, PASOS } from './numeros.ts';
import type { Mundo } from './tipos.ts';

const entre = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));

/** De AGUANTE.peor a 1: con hambre, sed, sueño, enfermo o muy cargado, el aire dura menos y vuelve más despacio. */
export function fuelleTuyo(m: Mundo): number {
  const { cuerpo: c, males } = m.jugador;
  let f = 1;
  for (const k of ['comida', 'agua', 'sueno'] as const) if (c[k] < NECESIDAD.aviso) f *= AGUANTE.falta;
  if (Object.keys(males).length) f *= AGUANTE.enfermo;
  const libre = PASOS.pesoLibre * AGUANTE.liviano;
  f *= 1 - (1 - AGUANTE.cargado) * entre((peso(m) - libre) / (PASOS.pesoLibre - libre), 0, 1);
  return Math.max(AGUANTE.peor, f);
}

/** Con las manos llenas, un animal en el lazo o una panza de ocho meses no se corre. */
const impedido = (m: Mundo): boolean => embarazoAvanzado(m) || lastreCiudad(m) < 1 || lastreGuerra(m) < 1
  || m.vacas.some((v) => v.estado === 'enlazada') || m.caballos.some((c) => c.estado === 'enlazado');

/** ¿Corre en este cuadro? El que se quedó sin aire tiene que juntar un poco antes de volver a arrancar. */
export function corriendo(m: Mundo, quiere: boolean): boolean {
  const j = m.jugador;
  return quiere && !j.agachado && j.aire > 0 && (j.corre || j.aire >= AGUANTE.minimo) && !impedido(m);
}

/** Gasta o repone el aire del cuadro. Correr también da sed. */
export function respirar(m: Mundo, corre: boolean, anduvo: boolean, dt: number): void {
  const j = m.jugador;
  const f = fuelleTuyo(m);
  if (corre && anduvo) {
    j.aire = Math.max(0, j.aire - (100 / (AGUANTE.corre * f)) * dt);
    j.cuerpo.agua = Math.max(0, j.cuerpo.agua - (100 / NECESIDAD.agua) * AGUANTE.sed * dt);
    if (j.aire === 0) cartel(m, f < AGUANTE.flojo ? 'Te quedaste sin aire. Así como estás no das para más.' : 'Te quedaste sin aire.');
  } else j.aire = Math.min(100, j.aire + (100 / (j.durmiendo ? AGUANTE.duerme : anduvo ? AGUANTE.anda : AGUANTE.para)) * f * dt);
  j.corre = corre && anduvo && j.aire > 0;
}
