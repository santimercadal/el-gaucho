/** Dibujos de la pieza «anos» del epílogo. */
import { Lienzo } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import type { Extra } from './extras.ts';
import { palo, parte, tenir } from './objetos.ts';

/** Un tocón de asiento de mesa, con la pava tiznada y el mate. Va al lado de quien está sentado a la puerta. */
function matePuerta(l: Lienzo): void {
  l.sombra(1, 20, 18, 4);
  // El tocón: la tapa con sus anillos y el tronco abajo.
  parte(l, (t) => { palo(t, 3, 13, 14, 8); t.elipse(3, 10, 14, 6, P.maderaLuz); });
  l.elipse(6, 11, 8, 4, P.madera);
  l.elipse(8, 12, 4, 2, P.maderaLuz);
  for (const [x, y, al] of [[6, 17, 3], [10, 17, 4], [13, 16, 4]] as const) l.rect(x, y, 1, al, P.maderaSombra);
  // La pava, con el pico a la izquierda y el asa arriba.
  parte(l, (t) => {
    t.elipse(4, 6, 7, 6, P.piedraSombra);
    t.rect(5, 5, 5, 2, P.piedraSombra);
    t.linea(3, 8, 1, 5, P.piedraSombra);
    t.rect(5, 2, 5, 1, P.piedraSombra); t.punto(4, 3, P.piedraSombra); t.punto(10, 3, P.piedraSombra); t.punto(4, 4, P.piedraSombra); t.punto(10, 4, P.piedraSombra);
  });
  tenir(l, 5, 7, P.piedraLuz); tenir(l, 5, 8, P.piedra); tenir(l, 6, 7, P.piedra);
  // El mate y la bombilla.
  parte(l, (t) => { t.elipse(12, 8, 4, 5, P.madera); t.punto(12, 9, P.maderaLuz); t.rect(12, 8, 4, 1, P.hojaSombra); t.linea(14, 7, 16, 4, P.hueso); });
}

export const ANOS10: Extra[] = [{ nombre: 'mate-puerta', dibujar: () => { const l = new Lienzo(20, 24); matePuerta(l); return l; } }];
