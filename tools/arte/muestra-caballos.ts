/** Muestras ampliadas de caballos y jinete: node tools/arte/muestra-caballos.ts <carpeta> */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ASIENTO, CABALLO_AL, CABALLO_AN, MARCHAS, delante, dibujarCaballo, type Marcha, type Montura } from '../../src/arte/caballo.ts';
import { Lienzo } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { ASPECTO_INICIAL as A, MONTADO, VISTAS, dibujarPersonaje, type Aspecto, type Figura, type Vista } from '../../src/arte/personaje.ts';
import { aPNG } from './png.ts';

const destino = process.argv[2] ?? 'muestras';
mkdirSync(destino, { recursive: true });
const AN = CABALLO_AN + 2;
const AL = CABALLO_AL + 10;
const FIGURA: Figura = { puesta: { sombrero: true, torso: true, panuelo: true, chiripa: true, botas: true }, mojado: 0, postura: 'montado', arma: 'nada' };

function grilla(columnas: number, filas: number, z: number, nombre: string, celda: (i: number, j: number, l: Lienzo, x: number, y: number) => void): void {
  const l = new Lienzo(columnas * AN, filas * AL);
  l.rect(0, 0, l.an, l.al, P.pasto);
  for (let j = 0; j < filas; j++) for (let i = 0; i < columnas; i++) celda(i, j, l, i * AN + 1, j * AL + 9);
  writeFileSync(join(destino, `${nombre}.png`), aPNG(l.ampliar(z)));
}
function montado(l: Lienzo, x: number, y: number, pelaje: number, vista: Vista, marcha: Marcha, montura: Montura, a: Aspecto = A): void {
  const s = ASIENTO[vista][marcha];
  const paso = marcha === 'paso1' || marcha === 'galope1' ? 1 : marcha === 'paso2' || marcha === 'galope3' ? 2 : 0;
  l.pegar(dibujarCaballo(pelaje, vista, marcha, montura), x, y);
  l.pegar(dibujarPersonaje(a, vista, paso, FIGURA), x + s.x - MONTADO.x, y + s.y - MONTADO.y);
  l.pegar(delante(pelaje, vista, marcha, montura), x, y);
}

grilla(5, 2, 8, 'pelajes', (i, j, l, x, y) => l.pegar(dibujarCaballo(j * 5 + i, 'costado', 'quieto', 'pelo'), x, y));
for (const vista of VISTAS) {
  grilla(5, 2, 6, `marchas-${vista}`, (i, j, l, x, y) => { const m = MARCHAS[j * 5 + i]; if (m) l.pegar(dibujarCaballo(0, vista, m, 'pelo'), x, y); });
  grilla(5, 2, 6, `jinete-${vista}`, (i, j, l, x, y) => { const m = MARCHAS[j * 5 + i]; if (m) montado(l, x, y, 1, vista, m, 'recado'); });
}
grilla(3, 3, 8, 'vistas', (i, j, l, x, y) => {
  const montura = (['pelo', 'recado', 'cargado'] as const)[j]!;
  if (j === 0) l.pegar(dibujarCaballo(3, VISTAS[i]!, 'quieto', montura), x, y);
  else montado(l, x, y, j === 1 ? 0 : 9, VISTAS[i]!, 'quieto', montura);
});
grilla(3, 3, 6, 'cargado', (i, j, l, x, y) => l.pegar(dibujarCaballo([2, 5, 8][j]!, VISTAS[i]!, 'quieto', j === 0 ? 'recado' : 'cargado'), x, y));
grilla(5, 2, 6, 'pelajes-frente', (i, j, l, x, y) => l.pegar(dibujarCaballo(j * 5 + i, i < 0 ? 'costado' : 'frente', 'quieto', 'pelo'), x, y));
// El jinete con las otras prendas, descalzo y armado.
const DESCALZO: Figura = { ...FIGURA, puesta: { ...FIGURA.puesta, botas: false } };
const VARIANTES: [Partial<Aspecto>, Figura][] = [
  [{ prenda: 1, tela: 0, chiripa: 3 }, FIGURA], [{ prenda: 2, tela: 0, guarda: 3 }, FIGURA], [{ prenda: 3, tela: 0, chiripa: 4, barba: 0, peinado: 2, sombrero: 4 }, FIGURA],
  [{}, DESCALZO], [{}, { ...FIGURA, arma: 'facon' }], [{}, { ...FIGURA, arma: 'trabuco' }],
];
grilla(VARIANTES.length, VISTAS.length, 6, 'jinete-ropa', (i, j, l, x, y) => {
  const [cambios, figura] = VARIANTES[i]!;
  const vista = VISTAS[j]!;
  const s = ASIENTO[vista].quieto;
  l.pegar(dibujarCaballo(0, vista, 'quieto', 'recado'), x, y);
  l.pegar(dibujarPersonaje({ ...A, ...cambios }, vista, 0, figura), x + s.x - MONTADO.x, y + s.y - MONTADO.y);
  l.pegar(delante(0, vista, 'quieto', 'recado'), x, y);
});
