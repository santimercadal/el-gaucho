/** La tenaza de alambrador que se lleva en la bolsa. */
import { Lienzo } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { parte, pol } from './objetos.ts';

/** Tenaza de alambrador: mandíbula de pico y los dos brazos largos. */
export function itemTenaza(): Lienzo {
  const l = new Lienzo(16, 16);
  parte(l, (t) => { t.linea(6, 7, 2, 13, P.piedraSombra, 2); t.linea(8, 7, 11, 13, P.piedra, 2); });
  parte(l, (t) => {
    pol(t, [[5, 7], [4, 4], [6, 1], [8, 2], [7, 5], [9, 6], [8, 8]], P.piedra);
    pol(t, [[10, 7], [12, 4], [10, 1], [9, 2], [10, 4], [8, 6]], P.piedraSombra);
    t.rect(5, 3, 1, 3, P.piedraLuz);
  });
  l.punto(8, 7, P.hueso);
  return l;
}
