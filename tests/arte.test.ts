import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { inflateSync } from 'node:zlib';
import { ACOSTADO_AL, ACOSTADO_AN, ACOSTADO_APOYO } from '../src/arte/personaje.ts';
import { SOMBRA } from '../src/arte/lienzo.ts';
import { P } from '../src/arte/paleta.ts';
import { OBJETOS, TIPOS } from '../src/sim/mapa.ts';
import { GENTE } from '../src/arte/gente.ts';
import { dibujarCaballo } from '../src/arte/caballo.ts';
import { ARTICULOS, PELAJES } from '../src/sim/tipos.ts';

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

/** Lo que sumó la etapa 3: la tabla de docs/etapa-3.md. */
const arboles = ['tala', 'espinillo', 'sauce', 'coronilla'];
const perro = ['quieto', '1', '2', 'ladra', 'echado'];
const ETAPA_3: [string[], number, number][] = [
  ...(['sauce', 'coronilla', 'parra'] as const).map((t): [string[], number, number] => [[`${t}-0`, `${t}-1`], TIPOS[t].an, TIPOS[t].al]),
  [['lagar-0'], TIPOS.lagar.an, TIPOS.lagar.al],
  [arboles.map((a) => `tocon-${a}`), 20, 14],
  [arboles.map((a) => `caido-${a}`), 60, 30],
  [['pajonal-cortado'], 24, 12],
  [['casa-fondo', 'casa-frente', 'casa-techo', 'rancho-obra-1', 'rancho-obra-2', 'rancho-obra-3'], 132, 100],
  [['enramada-0'], 84, 56],
  [['corral-obra', 'corral-obra-fondo', 'corral-obra-frente'], 120, 88],
  [['noque-0', 'noque-1'], 32, 24],
  [['parral-0', 'parral-1', 'parral-2'], 72, 44],
  [['parra-2', 'parra-3'], TIPOS.parra.an, TIPOS.parra.al],
  [['estaqueadero-0', 'estaqueadero-1', 'estaqueadero-2'], 40, 32],
  [['planta-obra'], 16, 16],
  [['catre-0'], 30, 20],
  [['arcon-0', 'arcon-1'], 22, 20],
  [['estante-0'], 26, 26],
  [['mesa-0'], 26, 20],
  [['percha-0'], 14, 26],
  [['fogon-apagado'], 24, 28],
  [['monton-0', 'monton-1', 'monton-2'], 24, 18],
  [['lenos'], 28, 18],
  ...[10, 16, 22, 28].map((al, i): [string[], number, number] => [[`pila-${i + 1}`], 34, al]),
  [['damajuana-suelo'], 14, 18],
  [['tierra-removida'], 20, 10],
  [['perro', 'perro-ajeno'].flatMap((p) => perro.map((n) => `${p}-${n}`)), 28, 20],
  [['luz-1', 'luz-2'], 16, 16],
  [['canasto-lleno'], 16, 14],
  [['guitarra'], 12, 20],
  [['carga-bulto'], 18, 13],
  [['carga-agua'], 32, 19],
  [['carga-balde'], 10, 16],
  [['icono-borracho', 'signo-nota'], 9, 9],
];
// La luz no lleva contorno: es un resplandor.
const SIN_CONTORNO = /^luz-/;

// Un nombre que falta no da error en Phaser: dibuja otra cosa en su lugar.
test('todo lo que pide el mapa está dibujado', () => {
  const pedidos = new Set(OBJETOS.flatMap((o) => {
    const n = `${o.tipo}-${o.variante}`;
    return o.tipo === 'vaca' ? [n, `${n}-1`, `${n}-2`] : [n];
  }));
  assert.deepEqual([...pedidos].filter((n) => !cuadros.has(n)), []);
});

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

test('las capas de la casa calzan: con techo no se ve el piso y sin techo se entra por la puerta', () => {
  const [fondo, frente, techo] = ['casa-fondo', 'casa-frente', 'casa-techo'].map((n) => {
    const m = atlas.frames[n]!.frame;
    return (x: number, y: number) => imagen.pixel(m.x + x, m.y + y) >>> 24 === 255;
  }) as [(x: number, y: number) => boolean, (x: number, y: number) => boolean, (x: number, y: number) => boolean];
  for (let y = 0; y < 100; y++)
    for (let x = 0; x < 132; x++) if (fondo(x, y) || frente(x, y)) assert.ok(techo(x, y), `el techo no tapa ${x},${y}`);
  // El piso libre (-50 a 50, -50 a -6 desde el punto 66,98) y el vano de la puerta.
  for (let x = 16; x < 116; x++) for (let y = 48; y < 92; y++) assert.ok(fondo(x, y), `sin piso en ${x},${y}`);
  for (let x = 58; x < 74; x++) for (let y = 81; y < 96; y++) assert.ok(!frente(x, y), `puerta tapada en ${x},${y}`);
});

test('la gente nueva se distingue de la que ya estaba', () => {
  const vistos = Object.values(GENTE).map((a) => JSON.stringify([a.prenda, a.tela, a.chiripa, a.sombrero, a.colorSombrero]));
  assert.equal(new Set(vistos).size, vistos.length);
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
  // Los caballos atados de los campamentos van con el pelaje de los del juego.
  const paleta = new Set<number>([0, SOMBRA, ...Object.values(P), ...PELAJES.flatMap((_, i) => [...dibujarCaballo(i, 'costado', 'quieto', 'pelo').px])]);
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
