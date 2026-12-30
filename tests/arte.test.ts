import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { inflateSync } from 'node:zlib';
import { ACOSTADO_AL, ACOSTADO_AN, ACOSTADO_APOYO } from '../src/arte/personaje.ts';
import { SOMBRA } from '../src/arte/lienzo.ts';
import { P } from '../src/arte/paleta.ts';
import { OBJETOS } from '../src/sim/mapa.ts';
import { ARTICULOS } from '../src/sim/tipos.ts';

const leer = (f: string): Buffer => readFileSync(new URL(`../public/arte/${f}`, import.meta.url));
type Marco = { x: number; y: number; w: number; h: number };
const atlas = JSON.parse(leer('objetos.json').toString('utf8')) as { frames: Record<string, { frame: Marco }> };
const cuadros = new Set(Object.keys(atlas.frames));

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

/** Lo que sumó la etapa 2, con su tamaño. */
const NUEVOS: [string[], number, number][] = [
  [['quieta', 'alerta', 'ataca', 'muerta', 'anda-1', 'anda-2'].map((n) => `vibora-${n}`), 28, 16],
  [['osamenta-0', 'osamenta-1'], 40, 24],
  [['vaca-caida-0', 'vaca-caida-1', 'vaca-caida-2'], 40, 32],
  [['cruz'], 20, 28],
  [['resto-0', 'resto-1', 'resto-ropa'], 32, 24],
  [['carneada-0'], 40, 32],
  [['carneada-1'], 40, 40],
  [['sombrero', 'torso', 'panuelo', 'chiripa', 'botas'].map((n) => `cuelga-${n}`), 16, 20],
  [['fogon-0', 'fogon-1', 'fogon-2'], 24, 28],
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

// Un nombre que falta no da error en Phaser: dibuja otra cosa en su lugar.
test('todo lo que pide el mapa está dibujado', () => {
  const pedidos = new Set(OBJETOS.flatMap((o) => {
    const n = `${o.tipo}-${o.variante}`;
    return o.tipo === 'vaca' ? [n, `${n}-1`, `${n}-2`] : [n];
  }));
  assert.deepEqual([...pedidos].filter((n) => !cuadros.has(n)), []);
});

test('los cuadros de la etapa 2 están, miden lo suyo, no están vacíos ni cortados', () => {
  // En el borde solo puede haber contorno o sombra: otra cosa es un dibujo cortado.
  const orilla = new Set<number>([0, SOMBRA, P.linea, P.maderaHonda, P.pajaHonda, P.piedraSombra, P.brasa]);
  for (const [nombres, an, al] of NUEVOS)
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
      assert.ok(llenos >= 6, `${nombre} vacío`);
    }
});

test('los restos calzan con el cuerpo acostado y la ropa es gris, para teñir', () => {
  const pixeles = (nombre: string): [number, number, number][] => {
    const m = atlas.frames[nombre]!.frame;
    assert.deepEqual([m.w, m.h], [ACOSTADO_AN, ACOSTADO_AL]);
    return Array.from({ length: m.w * m.h }, (_, i): [number, number, number] => [i % m.w, Math.floor(i / m.w), imagen.pixel(m.x + (i % m.w), m.y + Math.floor(i / m.w))])
      .filter(([, , q]) => q >>> 24 === 255);
  };
  for (const n of ['resto-0', 'resto-ropa']) assert.equal(Math.max(...pixeles(n).map(([, y]) => y)), ACOSTADO_APOYO - 1, n);
  const grises = new Set<number>([P.gris, P.grisLuz, P.grisSombra, P.linea]);
  assert.ok(pixeles('resto-ropa').every(([, , q]) => grises.has(q)));
  // Con la ropa puesta encima, los huesos se siguen viendo.
  const tapados = new Set(pixeles('resto-ropa').map(([x, y]) => `${x},${y}`));
  const huesos = pixeles('resto-0').filter(([, , q]) => q === P.hueso);
  assert.ok(huesos.filter(([x, y]) => !tapados.has(`${x},${y}`)).length > huesos.length * 0.6);
});

test('el atlas usa solo la paleta', () => {
  const paleta = new Set<number>([0, SOMBRA, ...Object.values(P)]);
  assert.deepEqual(imagen.colores.filter((q) => !paleta.has(q)).map((q) => q.toString(16)), []);
});

test('la fuente tiene todo lo que escribe un texto en rioplatense y entra en su hoja', () => {
  const xml = leer('fuente.xml').toString('utf8');
  const letras = new Map([...xml.matchAll(/<char id="(\d+)" x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)"/g)].map((m) => [Number(m[1]), m.slice(2).map(Number)]));
  const pedidas = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzÁÉÍÓÚáéíóúÑñÜü0123456789 ¿¡!?,.;:()-—"\'/+×%';
  assert.deepEqual([...pedidas].filter((ch) => !letras.has(ch.codePointAt(0)!)), []);
  for (const [cod, [x, y, an, al]] of letras) assert.ok(x! + an! <= 128 && y! + al! <= 128, `${String.fromCodePoint(cod)} fuera de la hoja`);
});
