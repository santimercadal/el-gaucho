/** Lo que se lleva encima trabajando en Montevideo: el bulto al hombro y los baldes en balancín. */
import { Lienzo } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { fardo } from './ciudad-puerto.ts';
import type { Extra } from './extras.ts';
import { parte, pol, tenir } from './objetos.ts';

function hoja(nombre: string, an: number, al: number, fn: (l: Lienzo) => void): Extra {
  return { nombre, dibujar: () => { const l = new Lienzo(an, al); fn(l); return l; } };
}

/** Un balde de duelas con agua, de 7 de ancho. (x, y) es la boca, arriba a la izquierda. */
function baldecito(l: Lienzo, x: number, y: number): void {
  parte(l, (t) => {
    pol(t, [[x, y], [x + 7, y], [x + 6, y + 7], [x + 1, y + 7]], P.madera);
    t.rect(x + 1, y + 1, 2, 6, P.maderaLuz);
    t.rect(x + 5, y + 1, 1, 6, P.maderaSombra);
    for (let i = x; i < x + 7; i++) tenir(t, i, y + 4, i < x + 2 ? P.piedraLuz : P.piedraSombra);
    t.rect(x, y, 7, 1, P.maderaLuz);
    t.rect(x + 1, y + 1, 5, 1, P.aguaLuz);
  });
}

/** De frente o de espalda: el palo cruzado en los hombros y un balde de cada lado. */
function balancin(l: Lienzo): void {
  for (const x of [5, 26]) l.rect(x, 4, 1, 6, P.maderaHonda);
  baldecito(l, 2, 10);
  baldecito(l, 23, 10);
  parte(l, (t) => { t.rect(2, 2, 28, 2, P.madera); t.rect(2, 2, 28, 1, P.maderaLuz); });
}

/** De costado: el balde de este lado, colgando. */
function colgado(l: Lienzo): void {
  l.rect(4, 1, 1, 6, P.maderaHonda);
  baldecito(l, 1, 7);
}

export const ETAPA8: Extra[] = [
  hoja('carga-bulto', 18, 13, (l) => fardo(l, 1, 1, 15, 10, 31)),
  hoja('carga-agua', 32, 19, balancin),
  hoja('carga-balde', 10, 16, colgado),
];
