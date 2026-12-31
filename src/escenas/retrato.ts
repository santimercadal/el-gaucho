/** La figura de alguien, sola en su textura: para los paneles, la mesa de juego y la creación de personaje. */
import { TALLES, posar } from '../arte/iso/persona.ts';
import { Modelo } from '../arte/iso/solido.ts';
import { COMO_SIEMPRE } from '../arte/personaje.ts';
import { llevaBombacha } from '../sim/epoca.ts';
import type { Vestido } from './Album.ts';
import { textura } from './dibujo.ts';

/** Lo que mide el cuadro y dónde quedan los pies. */
export const RETRATO = { an: 24, al: 36, x: 12, y: 33 };
/** Con lugar para la sombra. */
export const PARADO = { an: 48, al: 42, x: 16, y: 34 };

/** rumbo 1: de frente. */
export function retratar(escena: Phaser.Scene, clave: string, q: Vestido, rumbo = 1, paso: 0 | 1 | 2 = 0, medida = RETRATO): void {
  const m = new Modelo(), figura = q.figura ?? COMO_SIEMPRE;
  posar(m, q.aspecto, rumbo, paso, llevaBombacha(q.aspecto) ? { ...figura, bombacha: true } : figura, TALLES[q.talle ?? 'grande']);
  textura(escena, clave, m.dibujar(medida.an, medida.al, medida.x, medida.y, { sombra: medida === PARADO }));
}
