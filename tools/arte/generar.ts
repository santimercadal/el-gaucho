/** Genera todo el arte del juego en public/arte/. Determinista: mismo código, mismos bytes. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Lienzo } from '../../src/arte/lienzo.ts';
import { ETAPA6 } from './etapa6.ts';
import { ETAPA8 } from './etapa8.ts';
import { ETAPA9 } from './etapa9.ts';
import { EXTRAS } from './extras.ts';
import { hacerFuente } from './fuente.ts';
import { TAMANOS, dibujarIcono } from './icono.ts';
import { MUNDO } from './iso/mundo.ts';
import { aPNG } from './png.ts';

const salida = fileURLToPath(new URL('../../public/arte/', import.meta.url));
mkdirSync(salida, { recursive: true });
function escribir(nombre: string, datos: Buffer | string): void {
  writeFileSync(salida + nombre, datos);
  console.log(`${nombre.padEnd(16)} ${(Buffer.byteLength(datos) / 1024).toFixed(1).padStart(8)} KB`);
}

// Atlas por estantes, de más alto a más bajo.
const SEP = 2;
const ANCHO = 1024;
/** Lo que se ve de frente: íconos, naipes y tabas, banderas, humo. Los bichos y la gente los dibuja el juego mientras anda (src/escenas/Album.ts). */
const planos = [...EXTRAS, ...ETAPA6, ...ETAPA8, ...ETAPA9].map((e) => ({ nombre: e.nombre, l: e.dibujar() }));
type Puesto = { nombre: string; l: Lienzo; /** Dónde apoya, si es del mundo. */ ox?: number; oy?: number };
const cuadros = [...planos as Puesto[], ...[...MUNDO].map(([nombre, hacer]) => ({ nombre, ...hacer() }))]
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
  frames[p.nombre] = { frame: { x: p.x, y: p.y, ...medida }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, ...medida }, sourceSize: medida, ...(p.ox === undefined ? {} : { pivot: { x: p.ox / p.l.an, y: p.oy! / p.l.al } }) };
}
escribir('objetos.png', aPNG(atlas));
escribir('objetos.json', JSON.stringify({ frames, meta: { image: 'objetos.png', size: { w: atlas.an, h: atlas.al }, scale: '1' } }));

const { hoja, xml } = hacerFuente();
escribir('fuente.png', aPNG(hoja));
escribir('fuente.xml', xml);
const grande = hacerFuente(true);
escribir('fuente-grande.png', aPNG(grande.hoja));
escribir('fuente-grande.xml', grande.xml);

for (const t of TAMANOS) escribir(`icono-${t}.png`, aPNG(dibujarIcono(t)));
