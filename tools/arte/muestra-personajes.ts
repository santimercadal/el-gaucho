import { writeFileSync } from 'node:fs';
import { Lienzo } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { ASPECTO_INICIAL as A, dibujarPersonaje, hojaPersonaje, type Aspecto } from '../../src/arte/personaje.ts';
import { aPNG } from './png.ts';
const v: Aspecto[] = [
  A, { ...A, tela: 0, guarda: 1, diseno: 3, barba: 0, peinado: 2, sombrero: 2, colorSombrero: 1, piel: 3 },
  { ...A, tela: 2, guarda: 5, piel: 4, barba: 1, sombrero: 3, colorSombrero: 1, diseno: 2 },
  { ...A, prenda: 1, tela: 0, chiripa: 3, sombrero: 0, peinado: 1, pelo: 1, barba: 0, piel: 0, panuelo: 1 },
  { ...A, prenda: 2, tela: 0, guarda: 3, pelo: 4, panuelo: 1, colorSombrero: 6 }, { ...A, tela: 4, guarda: 2, diseno: 4, pelo: 3, piel: 0, sombrero: 0 },
  { ...A, tela: 6, guarda: 1, diseno: 5, barba: 0 }, { ...A, tela: 3, guarda: 0, diseno: 3, barba: 1, piel: 2 }, { ...A, tela: 5, guarda: 2, diseno: 0, sombrero: 3, colorSombrero: 4 },
];
const l = new Lienzo(24 * 3 + 9 * 25 + 6, 100);
l.rect(0, 0, l.an, l.al, P.pasto);
l.pegar(hojaPersonaje(A), 0, 2);
v.forEach((a, i) => { l.pegar(dibujarPersonaje(a, 'frente', 0), 76 + i * 25, 2); l.pegar(dibujarPersonaje(a, 'costado', 1), 76 + i * 25, 34); l.pegar(dibujarPersonaje(a, 'espalda', 0), 76 + i * 25, 66); });
writeFileSync(process.argv[2]!, aPNG(l.ampliar(5)));
