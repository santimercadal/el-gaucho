import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { inflateSync } from 'node:zlib';
import { SOMBRA } from '../src/arte/lienzo.ts';
import { P, TELAS } from '../src/arte/paleta.ts';
import { GENTE } from '../src/arte/gente.ts';
import { ARTICULOS } from '../src/sim/tipos.ts';

const leer = (f: string): Buffer => readFileSync(new URL(`../public/arte/${f}`, import.meta.url));
type Marco = { x: number; y: number; w: number; h: number };
const atlas = JSON.parse(leer('objetos.json').toString('utf8')) as { frames: Record<string, { frame: Marco }> };

/** Lee el PNG con paleta que escribe tools/arte/png.ts: sin filtros, 4 u 8 bits. */
function png(b: Buffer): { colores: number[]; pixel: (x: number, y: number) => number } {
  const trozos = new Map<string, Buffer>();
  for (let i = 8; i < b.length; i += 12 + b.readUInt32BE(i)) trozos.set(b.toString('latin1', i + 4, i + 8), b.subarray(i + 8, i + 8 + b.readUInt32BE(i)));
  const cab = trozos.get('IHDR')!;
  const bits = cab[8]!;
  const paso = Math.ceil((cab.readUInt32BE(0) * bits) / 8) + 1;
  const crudo = inflateSync(trozos.get('IDAT')!);
  const plte = trozos.get('PLTE')!;
  const trns = trozos.get('tRNS') ?? Buffer.alloc(0);
  const colores = Array.from({ length: plte.length / 3 }, (_, i) => (((trns[i] ?? 255) << 24) | plte.readUIntBE(i * 3, 3)) >>> 0);
  return {
    colores,
    pixel: (x, y) => {
      if (bits === 8) return colores[crudo[y * paso + 1 + x]!]!;
      const par = crudo[y * paso + 1 + (x >> 1)]!;
      return colores[x & 1 ? par & 15 : par >> 4]!;
    },
  };
}
const imagen = png(leer('objetos.png'));

/** Los dibujos planos de la etapa 2, con su tamaño. Los modelos van en arte-iso.test.ts. */
const NUEVOS: [string[], number, number][] = [
  [['sombrero', 'torso', 'panuelo', 'chiripa', 'botas'].map((n) => `cuelga-${n}`), 16, 20],
  [[...ARTICULOS, 'carnePasada'].map((n) => `item-${n}`), 16, 16],
  [['comida', 'agua', 'sueno', 'calor', 'salud', 'veneno', 'sangrado', 'empacho', 'enfriado'].map((n) => `icono-${n}`), 9, 9],
  [['icono-bolsa', 'icono-mano', 'icono-agachado'], 16, 16],
  [['signo-duda', 'signo-alerta'], 11, 13],
  [['signo-mira'], 13, 13],
  [['gota'], 3, 8],
  [['salpica'], 9, 6],
  [['humo'], 12, 12],
  [['fogonazo'], 16, 16],
];

/** Lo que sumó la etapa 3. */
const ETAPA_3: [string[], number, number][] = [
  [['luz-1', 'luz-2'], 16, 16],
  [['guitarra'], 12, 20],
  [['carga-bulto'], 18, 13],
  [['carga-agua'], 32, 19],
  [['carga-balde'], 10, 16],
  [['icono-borracho', 'signo-nota'], 9, 9],
];
// La luz no lleva contorno: es un resplandor.
const SIN_CONTORNO = /^luz-/;

function revisar(lista: [string[], number, number][]): void {
  // En el borde solo puede haber contorno o sombra: otra cosa es un dibujo cortado.
  const orilla = new Set<number>([0, SOMBRA, P.linea, P.maderaHonda, P.pajaHonda, P.piedraSombra, P.brasa]);
  for (const [nombres, an, al] of lista)
    for (const nombre of nombres) {
      const m = atlas.frames[nombre]?.frame;
      assert.ok(m, `falta ${nombre}`);
      assert.deepEqual([m.w, m.h], [an, al], nombre);
      let llenos = 0;
      for (let y = 0; y < al; y++)
        for (let x = 0; x < an; x++) {
          const q = imagen.pixel(m.x + x, m.y + y);
          if (q >>> 24 === 255) llenos++;
          if (x === 0 || y === 0 || x === an - 1 || y === al - 1) assert.ok(orilla.has(q) || nombre.startsWith('icono-'), `${nombre} cortado en ${x},${y}`);
        }
      assert.ok(llenos >= (SIN_CONTORNO.test(nombre) ? 4 : 6), `${nombre} vacío`);
    }
}

test('los cuadros de la etapa 2 están, miden lo suyo, no están vacíos ni cortados', () => revisar(NUEVOS));
// Los artículos nuevos ya entran en la primera lista por ARTICULOS.
test('los cuadros de la etapa 3 están, miden lo suyo, no están vacíos ni cortados', () => revisar(ETAPA_3));

test('la gente nueva se distingue de la que ya estaba', () => {
  const vistos = Object.values(GENTE).map((a) => JSON.stringify([a.prenda, a.tela, a.chiripa, a.sombrero, a.colorSombrero]));
  assert.equal(new Set(vistos).size, vistos.length);
});

test('el atlas usa solo la paleta', () => {
  const paleta = new Set<number>([0, SOMBRA, ...Object.values(P), ...TELAS.flatMap((q) => [q.base, q.sombra, q.luz])]);
  assert.deepEqual(imagen.colores.filter((q) => !paleta.has(q)).map((q) => q.toString(16)), []);
});

test('la fuente tiene todo lo que escribe un texto en rioplatense y entra en su hoja', () => {
  const xml = leer('fuente.xml').toString('utf8');
  const letras = new Map([...xml.matchAll(/<char id="(\d+)" x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)"/g)].map((m) => [Number(m[1]), m.slice(2).map(Number)]));
  const pedidas = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzÁÉÍÓÚáéíóúÑñÜü0123456789 ¿¡!?,.;:()-—"\'/+×%';
  assert.deepEqual([...pedidas].filter((ch) => !letras.has(ch.codePointAt(0)!)), []);
  for (const [cod, [x, y, an, al]] of letras) assert.ok(x! + an! <= 128 && y! + al! <= 128, `${String.fromCodePoint(cod)} fuera de la hoja`);
});

// Una letra que la fuente no tiene no da error: desaparece («Joo»).
test('la letra del juego tiene todo lo que se escribe en el juego', () => {
  const tiene = new Set([...readFileSync('public/arte/fuente.xml', 'utf8').matchAll(/<char id="(\d+)"/g)].map((q) => String.fromCharCode(Number(q[1]))));
  for (const carpeta of ['src/sim', 'src/escenas', 'src/plataforma'])
    for (const f of readdirSync(carpeta).filter((n) => n.endsWith('.ts'))) {
      const texto = readFileSync(`${carpeta}/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*/g, '');
      // En guardado.ts, estos tres se nombran para limpiarlos de lo que se escribe.
      for (const c of new Set(texto)) assert.ok(tiene.has(c) || /\s/.test(c) || (f === 'guardado.ts' && '\u2018\u2019\u00b4'.includes(c)), `${carpeta}/${f} usa «${c}» y la fuente no lo tiene`);
    }
});
