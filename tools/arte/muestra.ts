/** Compone un pedazo del mundo para revisar: node tools/arte/muestra.ts salida.png [x y an al zoom] */
import { writeFileSync } from 'node:fs';
import { ASPECTO_INICIAL as A, PIES, dibujarPersonaje, type Aspecto, type Vista } from '../../src/arte/personaje.ts';
import { MUNDO_AL, MUNDO_AN, OBJETOS, TIPOS } from '../../src/sim/mapa.ts';
import { dibujarObjeto } from './objetos.ts';
import { aPNG } from './png.ts';
import { dibujarSuelo } from './suelo.ts';

const [salida, ...num] = process.argv.slice(2);
if (!salida) throw new Error('Uso: node tools/arte/muestra.ts salida.png [x y an al zoom]');
const [x = 0, y = 0, an = MUNDO_AN, al = MUNDO_AL, zoom = 1] = num.map(Number);
const l = dibujarSuelo(x, y, an, al);

const gente: [number, number, Vista, Aspecto][] = [
  [0.3, 0.8, 'frente', A],
  [0.45, 0.88, 'costado', { ...A, tela: 2, guarda: 5, sombrero: 3, colorSombrero: 1, diseno: 2 }],
  [0.62, 0.74, 'espalda', { ...A, tela: 3, guarda: 0, diseno: 3 }],
  [0.74, 0.9, 'frente', { ...A, prenda: 1, tela: 0, chiripa: 3, sombrero: 0, peinado: 1, pelo: 1, barba: 0, piel: 0, panuelo: 1 }],
];
const cosas = [
  ...OBJETOS.map((o) => ({ y: o.y, dibujar: () => l.pegar(dibujarObjeto(o.tipo, o.variante), Math.round(o.x - TIPOS[o.tipo].an / 2) - x, o.y - (TIPOS[o.tipo].al - 2) - y, o.espejo) })),
  ...gente.map(([fx, fy, vista, asp]) => {
    const px = x + Math.round(an * fx);
    const py = y + Math.round(al * fy);
    return { y: py, dibujar: () => l.pegar(dibujarPersonaje(asp, vista, 0), px - 12 - x, py - PIES - y) };
  }),
];
cosas.sort((a, b) => a.y - b.y).forEach((c) => c.dibujar());
writeFileSync(salida, aPNG(zoom > 1 ? l.ampliar(zoom) : l));
