/** Genera todo el arte del juego en public/arte/. Determinista: mismo código, mismos bytes. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Lienzo } from '../../src/arte/lienzo.ts';
import { MUNDO_AL, MUNDO_AN, TIPOS, TROZO, type Tipo } from '../../src/sim/mapa.ts';
import { EXTRAS } from './extras.ts';
import { hacerFuente } from './fuente.ts';
import { VARIANTES, dibujarObjeto } from './objetos.ts';
import { aPNG } from './png.ts';
import { dibujarSuelo } from './suelo.ts';

const salida = fileURLToPath(new URL('../../public/arte/', import.meta.url));
mkdirSync(salida, { recursive: true });
function escribir(nombre: string, datos: Buffer | string): void {
  writeFileSync(salida + nombre, datos);
  console.log(`${nombre.padEnd(16)} ${(Buffer.byteLength(datos) / 1024).toFixed(1).padStart(8)} KB`);
}

// Atlas por estantes, de más alto a más bajo.
const SEP = 2;
const ANCHO = 512;
const cuadros = [...EXTRAS.map((e) => ({ nombre: e.nombre, l: e.dibujar() })), ...(Object.keys(TIPOS) as Tipo[])
  .flatMap((tipo) => Array.from({ length: VARIANTES(tipo) }, (_, v) => [
    { nombre: `${tipo}-${v}`, l: dibujarObjeto(tipo, v) },
    // La vaca además camina: tipo-variante-paso.
    ...(tipo === 'vaca' ? ([1, 2] as const).map((p) => ({ nombre: `${tipo}-${v}-${p}`, l: dibujarObjeto(tipo, v, p) })) : []),
  ]).flat())]
  .sort((a, b) => b.l.al - a.l.al || b.l.an - a.l.an || (a.nombre < b.nombre ? -1 : 1));
let x = 0;
let y = 0;
let estante = 0;
const puestos = cuadros.map((q) => {
  if (x + q.l.an > ANCHO) { x = 0; y += estante + SEP; estante = 0; }
  const p = { ...q, x, y };
  x += q.l.an + SEP;
  estante = Math.max(estante, q.l.al);
  return p;
});
const atlas = new Lienzo(ANCHO, y + estante);
const frames: Record<string, unknown> = {};
for (const p of puestos) {
  // Copia directa: la sombra tiene que quedar tal cual, sin mezclarse.
  for (let j = 0; j < p.l.al; j++) atlas.px.set(p.l.px.subarray(j * p.l.an, (j + 1) * p.l.an), (p.y + j) * atlas.an + p.x);
  const medida = { w: p.l.an, h: p.l.al };
  frames[p.nombre] = { frame: { x: p.x, y: p.y, ...medida }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, ...medida }, sourceSize: medida };
}
escribir('objetos.png', aPNG(atlas));
escribir('objetos.json', JSON.stringify({ frames, meta: { image: 'objetos.png', size: { w: atlas.an, h: atlas.al }, scale: '1' } }));

const t0 = performance.now();
for (let cy = 0; cy * TROZO < MUNDO_AL; cy++)
  for (let cx = 0; cx * TROZO < MUNDO_AN; cx++)
    escribir(`suelo-${cx}-${cy}.png`, aPNG(dibujarSuelo(cx * TROZO, cy * TROZO, Math.min(TROZO, MUNDO_AN - cx * TROZO), Math.min(TROZO, MUNDO_AL - cy * TROZO))));
console.log(`suelo en ${((performance.now() - t0) / 1000).toFixed(1)} s`);

const { hoja, xml } = hacerFuente();
escribir('fuente.png', aPNG(hoja));
escribir('fuente.xml', xml);
