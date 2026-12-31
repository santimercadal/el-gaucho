/** Rampas y texturas del isométrico. Todo sale de la paleta. */
import { azar } from '../lienzo.ts';
import { P, type Tono } from '../paleta.ts';
import type { Material, Toque } from './solido.ts';

export const deTono = (q: Tono, hondo: number = P.lineaSuave): Material => ({ rampa: [hondo, q.sombra, q.base, q.luz] });
export const liso = (...rampa: number[]): Material => ({ rampa });

/** Hojas en matas: cada mata es un bollito con su luz arriba a la izquierda y su sombra abajo. talle: el ancho de la mata. */
export const follaje = (semilla: number, talle = 7, rampa: readonly number[] = [P.hojaHonda, P.hojaSombra, P.hoja, P.hojaLuz]): Material => ({
  rampa,
  textura: ({ u, v }) => {
    const alto = talle * 0.72, ci = Math.floor(u / talle), cj = Math.floor(v / alto);
    let d = Infinity, dx = 0, dy = 0, a = 0;
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
      const x = (i + 0.15 + azar(i, j, semilla) * 0.7) * talle - u, y = (j + 0.15 + azar(i, j, semilla + 1) * 0.7) * alto - v, e = x * x + y * y * 1.9;
      if (e < d) { d = e; dx = x; dy = y; a = azar(i, j, semilla + 2); }
    }
    const luz = (dx * 0.8 + dy * 1.5) / talle + (a - 0.5) * 0.7;
    // Alguna hojita suelta, para que el borde no quede liso.
    return luz + (azar(Math.floor(u), Math.floor(v), semilla + 3) < 0.09 ? -0.8 : 0) - 0.1;
  },
});

/** La quincha: hebras que bajan por el faldón, en capas con el borde deshilachado. */
export function quincha(alto: number, semilla: number): Material {
  return {
    rampa: [P.pajaHonda, P.pajaSombra, P.paja, P.pajaLuz],
    textura: ({ p, n }: Toque) => {
      const a = Math.abs(n[1]) > Math.abs(n[0]) ? p[0] : p[1];
      const baja = alto - p[2];
      const hebra = Math.floor(a);
      const capa = 5.5, d = baja + azar(hebra, 3, semilla) * 2.2, fila = Math.floor(d / capa), en = d - fila * capa;
      if (n[2] < 0.2) return hebra % 2 ? -1 : 0;
      return (en < 1.1 && fila > 0 ? -1 : 0) + (azar(hebra >> 1, fila, semilla + 1) < 0.24 ? -1 : azar(hebra, fila, semilla + 2) > 0.8 ? 1 : 0);
    },
  };
}
/** Revoque de barro, con grietas y algún terrón a la vista. */
export const adobe = (semilla: number): Material => ({
  rampa: [P.tierraHonda, P.tierraSombra, P.tierra, P.tierraLuz],
  textura: ({ p, n }) => {
    const a = Math.abs(n[1]) > Math.abs(n[0]) ? p[0] : p[1];
    const fila = Math.floor(p[2] / 4), largo = 8, col = Math.floor((a + (fila & 1) * 4) / largo);
    const roto = azar(col, fila, semilla) < 0.3;
    if (p[2] < 2.4) return -1;
    if (!roto) return azar(Math.floor(a), Math.floor(p[2]), semilla + 5) < 0.03 ? -1 : 0;
    const ex = (a + (fila & 1) * 4) - col * largo, ez = p[2] - fila * 4;
    return ex < 0.9 || ez < 0.8 ? -1 : azar(col, fila, semilla + 1) < 0.4 ? 1 : 0;
  },
});
/** Panes de tierra cortados con el pasto puesto: hileras trabadas, con la raíz verde en cada junta. */
export const terron = (semilla: number): Material => ({
  rampa: [P.lineaSuave, P.tierraHonda, P.tierraSombra, P.tierra],
  textura: ({ p, n }) => {
    const a = Math.floor(Math.abs(n[1]) > Math.abs(n[0]) ? p[0] : p[1]) + 200, z = Math.floor(p[2]), fila = Math.floor(z / 5), en = z - fila * 5, corre = a + (fila & 1) * 6 + Math.floor(azar(fila, 1, semilla) * 3), col = Math.floor(corre / 12);
    if (en === 0) return azar(a, fila, semilla + 2) < 0.62 ? P.pastoHondo : -1;
    if (en === 1 && azar(a, fila, semilla + 3) < 0.26) return P.pastoSombra;
    if (corre % 12 === 0) return -1;
    return azar(a >> 1, z, semilla + 5) < 0.1 ? -1 : azar(col, fila, semilla + 1) < 0.3 ? 1 : 0;
  },
});
/** Piedra encimada sin mezcla: cada una de su tamaño y su tono, con la junta oscura. */
export const pirca = (semilla: number): Material => ({
  rampa: [P.lineaSuave, P.piedraSombra, P.piedra, P.piedraLuz],
  textura: ({ p, n }) => {
    const a = Math.floor(Math.abs(n[1]) > Math.abs(n[0]) ? p[0] : p[1]) + 200, z = Math.floor(p[2]), fila = Math.floor(z / 5), en = z - fila * 5;
    const trozo = Math.floor(a / 18), x = a - trozo * 18, corte = 6 + Math.floor(azar(trozo, fila, semilla) * 7), entero = azar(trozo, fila, semilla + 4) < 0.2;
    if (en === 0 || x === 0 || (!entero && x === corte)) return azar(a, z, semilla + 6) < 0.12 ? P.secoSombra : P.piedraSombra;
    const cual = azar(trozo * 2 + (x > corte ? 1 : 0), fila, semilla + 1);
    return (en === 4 && cual > 0.3 ? 1 : 0) + (cual < 0.22 ? -1 : cual > 0.82 ? 1 : 0);
  },
});
/** Madera: vetas a lo largo. eje: por dónde corre. */
export const madera = (eje: 0 | 1 | 2, semilla = 1, rampa: readonly number[] = [P.maderaHonda, P.maderaSombra, P.madera, P.maderaLuz]): Material => ({
  rampa,
  textura: ({ p }) => {
    const [a, b] = eje === 2 ? [p[0] + p[1], p[2]] : eje === 0 ? [p[1] + p[2], p[0]] : [p[0] + p[2], p[1]];
    return azar(Math.floor(a), Math.floor(b / 5), semilla) < 0.2 ? -1 : 0;
  },
});
export const PIEDRA: Material = liso(P.lineaSuave, P.piedraSombra, P.piedra, P.piedraLuz);
