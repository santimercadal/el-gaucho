/** Junta cuadros en una hoja para mirarlos: cada uno apoyado en el centro de su casilla. */
import { writeFileSync } from 'node:fs';
import { Lienzo } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import type { Cuadro } from '../../src/arte/iso/solido.ts';
import { aPNG } from './png.ts';

export function hoja(cuadros: readonly (Cuadro | null)[], columnas: number, an: number, al: number, salida: string, zoom = 2, pie = 0.72): void {
  const l = new Lienzo(columnas * an, Math.ceil(cuadros.length / columnas) * al);
  l.px.fill(P.pasto);
  cuadros.forEach((q, i) => { if (q) l.pegar(q.l, (i % columnas) * an + Math.round(an * 0.45) - q.ox, Math.floor(i / columnas) * al + Math.round(al * pie) - q.oy); });
  writeFileSync(salida, aPNG(l.ampliar(zoom)));
}
