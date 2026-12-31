/** Qué ya cambió según el año del mapa: lo consultan los textos y los dibujos, sin arrastrar nada pesado. */
import { azar as deCelda } from '../arte/lienzo.ts';
import type { Aspecto } from '../arte/personaje.ts';
import { BOMBACHA, OTRA_GENTE } from './numeros-anos.ts';
import { anioActual } from './zonas.ts';

/** Pasó una generación: en los mismos puestos hay otra gente. */
export const otraGente = (): boolean => anioActual() >= OTRA_GENTE;
/** Sin Cabildo ni murallas: la ley los suprimió y las mandó tirar. */
export const sinMuros = (): boolean => anioActual() >= 1829;
/** Con Constitución y jefes políticos. */
export const enRepublica = (): boolean => anioActual() >= 1830;
/** La ley de diciembre de 1842 ya corre. */
export const abolida = (): boolean => anioActual() >= 1843;
/** Hace rato que casi todos cambiaron el chiripá por la bombacha. Quién no, sale de su ropa: siempre el mismo, y sin mirar las canas. */
export const llevaBombacha = (a: Aspecto): boolean => anioActual() >= BOMBACHA.desde && a.prenda !== 3
  && deCelda(a.piel * 7 + a.tela, a.chiripa * 11 + a.panuelo * 3 + a.diseno, 977) < BOMBACHA.casiTodos;
