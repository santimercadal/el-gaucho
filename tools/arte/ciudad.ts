/** Las banderas de los mástiles, para que las tome iso/campo.ts. */
import { Lienzo } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { pol, type Pt } from './objetos.ts';

/** Tela de una bandera de 31×20, sin ondear todavía. */
function tela(v: number): Lienzo {
  const t = new Lienzo(31, 20);
  const franjas = (a: number, b: number, c: number, h: number): void => { t.rect(0, 0, 31, h, a); t.rect(0, h, 31, 20 - 2 * h, b); t.rect(0, 20 - h, 31, h, c); };
  if (v === 0) {
    franjas(P.rojo, P.flor, P.rojo, 5);
    t.rect(6, 7, 7, 7, P.rojo); t.rect(9, 7, 4, 3, P.hueso); t.rect(6, 10, 3, 4, P.hueso); t.punto(9, 13, P.flor); t.rect(7, 5, 5, 2, P.brasa);
  } else if (v === 1) {
    franjas(P.azul, P.hueso, P.azul, 7);
    pol(t, [[0, 0], [7, 0], [31, 16], [31, 20], [24, 20], [0, 4]], P.rojo);
  } else if (v === 2) franjas(P.aguaLuz, P.hueso, P.aguaLuz, 7);
  else if (v === 3) {
    t.rect(0, 0, 31, 20, P.hueso);
    pol(t, [[10, 6], [21, 6], [21, 12], [18, 16], [13, 16], [10, 12]], P.rojo);
    t.rect(13, 8, 5, 6, P.hueso);
    for (const [x, y] of [[15, 8], [13, 10], [15, 10], [17, 10], [15, 12]] as Pt[]) t.punto(x, y, P.azul);
    for (const [x, y] of [[11, 7], [15, 7], [19, 7], [11, 11], [19, 11]] as Pt[]) t.punto(x, y, P.flor);
    t.rect(12, 3, 7, 3, P.paja); for (const x of [12, 15, 18]) t.punto(x, 2, P.paja);
  } else if (v === 4) {
    t.rect(0, 0, 31, 20, P.azul);
    t.linea(0, 0, 28, 19, P.hueso, 4); t.linea(27, 0, 0, 19, P.hueso, 4);
    t.linea(1, 0, 29, 19, P.rojo, 2); t.linea(28, 0, 0, 19, P.rojo, 2);
    t.rect(11, 0, 9, 20, P.hueso); t.rect(0, 6, 31, 8, P.hueso);
    t.rect(13, 0, 5, 20, P.rojo); t.rect(0, 8, 31, 4, P.rojo);
  } else if (v === 6) {
    // Nueve franjas y el sol en el cantón. En veinte filas, la primera y la última llevan una de más.
    t.rect(0, 0, 31, 20, P.hueso);
    for (let i = 0; i < 4; i++) t.rect(0, 3 + i * 4, 31, 2, P.azul);
    t.rect(0, 0, 12, 11, P.hueso);
    t.elipse(4, 3, 4, 4, P.flor);
    for (const [x, y] of [[5, 1], [6, 1], [5, 8], [6, 8], [2, 4], [2, 5], [9, 4], [9, 5], [3, 2], [8, 2], [3, 7], [8, 7]] as Pt[]) t.punto(x, y, P.flor);
  } else {
    t.rect(0, 0, 31, 20, P.hoja);
    pol(t, [[15.5, 1], [29, 10], [15.5, 19], [2, 10]], P.flor);
    pol(t, [[11, 7], [20, 7], [20, 12], [15.5, 15], [11, 12]], P.hojaSombra);
    t.elipse(13, 8, 5, 5, P.azul);
    t.rect(13, 4, 5, 3, P.paja); t.punto(15, 3, P.pajaLuz);
  }
  return t;
}

/** La sombra de cada color de las banderas. */
const PLIEGUE = (q: number): number => new Map<number, number>([
  [P.rojo, P.rojoSombra], [P.flor, P.paja], [P.hueso, P.calSombra], [P.azul, P.marHondo], [P.aguaLuz, P.agua],
  [P.hoja, P.hojaSombra], [P.hojaSombra, P.hojaHonda], [P.paja, P.pajaSombra], [P.brasa, P.rojoSombra],
]).get(q) ?? q;

/** El color de la bandera v en esa columna y esa fila. De la columna 100 en adelante, el lado del pliegue en sombra. */
export function banderaDe(v: number): (x: number, fila: number) => number { const t = tela(v); return (x, fila) => (x >= 100 ? PLIEGUE(t.leer(x - 100, fila)) : t.leer(x, fila)); }
