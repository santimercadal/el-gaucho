/** El puerto: cueros, fardos y cajones, los barcos fondeados y los botes. */
import { Lienzo, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { parte, pol, tenir, volumen } from './objetos.ts';
import { sobre } from './pais.ts';

/** Pila de cueros doblados, cada uno de su pelaje. 'pie' es donde apoya. */
export function pila(t: Lienzo, x: number, pie: number, an: number, cuantos: number, semilla: number): void {
  const pelos = [[P.madera, P.maderaLuz, P.maderaSombra], [P.tierraSombra, P.tierra, P.tierraHonda], [P.maderaLuz, P.tierra, P.madera], [P.maderaSombra, P.madera, P.maderaHonda]];
  for (let i = 0; i < cuantos; i++) {
    const [b, luz, s] = pelos[Math.floor(azar(i, semilla, 311) * 4)]!;
    const corre = Math.floor(azar(i, semilla, 312) * 3) - 1;
    const y = pie - (i + 1) * 4;
    t.rect(x + corre, y, an - (i % 2), 4, b!);
    t.rect(x + corre, y, an - (i % 2), 1, luz!);
    t.rect(x + corre, y + 3, an - (i % 2), 1, P.linea);
    t.rect(x + corre + an - 4, y + 1, 3, 2, s!);
    if (azar(i, semilla, 313) < 0.6) t.rect(x + corre + 3 + Math.floor(azar(i, semilla, 314) * (an - 10)), y + 1, 4, 2, i % 2 ? P.cal : s!);
  }
}

/** Cuero estirado, secándose. */
export function cuero(l: Lienzo, x: number, y: number, an: number, al: number): void {
  parte(l, (t) => {
    pol(t, [[x, y], [x + 4, y + 2], [x + an - 4, y + 2], [x + an, y], [x + an - 2, y + 7], [x + an - 2, y + al - 7], [x + an, y + al], [x + an - 4, y + al - 2], [x + 4, y + al - 2], [x, y + al], [x + 2, y + al - 7], [x + 2, y + 7]], P.tierraSombra);
    volumen(t, P.tierraSombra, P.tierra, P.tierraHonda, 2);
    t.elipse(x + 4, y + 5, 5, 8, P.maderaSombra);
    t.elipse(x + 5, y + al - 10, 4, 5, P.cal);
  });
}

/** Fardo de cueros atado con tientos, visto de frente y un poco de arriba. */
export function fardo(l: Lienzo, x: number, y: number, an: number, al: number, semilla: number): void {
  parte(l, (t) => {
    pol(t, [[x + 2, y], [x + an - 2, y], [x + an, y + 3], [x + an, y + al - 1], [x + an - 1, y + al], [x + 1, y + al], [x, y + al - 1], [x, y + 3]], P.madera);
    sobre(t, (i, j) => {
      let q: number = j < y + 4 ? P.maderaLuz : (j - y) % 3 === 0 ? P.maderaSombra : P.madera;
      if (i >= x + an - 4) q = j < y + 4 ? P.madera : P.maderaSombra;
      if (azar(i >> 2, j >> 1, semilla) < 0.12) q = j < y + 4 ? P.tierra : P.tierraSombra;
      t.punto(i, j, q);
    });
    for (const i of [x + 4, x + an - 7]) {
      for (let j = y; j < y + al; j++) { tenir(t, i, j, j < y + 4 ? P.pajaLuz : P.paja); tenir(t, i + 1, j, P.pajaHonda); }
      tenir(t, i - 1, y + (al >> 1) + 1, P.pajaLuz);
    }
  });
}
