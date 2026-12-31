/** Los dibujos de la etapa 9: utilería de campaña, armas largas, uniformes y quién los pinta. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { Lienzo, SOMBRA } from '../src/arte/lienzo.ts';
import { P, TELAS } from '../src/arte/paleta.ts';
import { ASPECTO_INICIAL as A } from '../src/arte/personaje.ts';
import { dibujarAnimal } from '../src/arte/iso/animales.ts';
import { UNIFORMES, type Figurante, type Utileria } from '../src/sim/tipos-campana.ts';
import { ETAPA6 } from '../tools/arte/etapa6.ts';
import { ETAPA8 } from '../tools/arte/etapa8.ts';
import { ETAPA9 } from '../tools/arte/etapa9.ts';
import { EXTRAS } from '../tools/arte/extras.ts';
import { MUNDO } from '../tools/arte/iso/mundo.ts';

// Phaser no corre en Node: alcanza con que se pueda importar.
registerHooks({ resolve: (q, contexto, sigue) => (q === 'motor-phaser' ? { url: 'data:text/javascript,export default { Scene: class {} }', shortCircuit: true } : sigue(q, contexto)) });
(globalThis as { ImageData?: unknown }).ImageData ??= class { data: Uint8ClampedArray; constructor(an: number, al: number) { this.data = new Uint8ClampedArray(an * al * 4); } };
const { Campana, cuadroDeUtileria, figuraDeFigurante } = await import('../src/escenas/Campana.ts');

const PALETA = new Set<number>([0, SOMBRA, ...Object.values(P), ...TELAS.flatMap((q) => [q.base, q.sombra, q.luz])]);
const opaco = (q: number): boolean => q >>> 24 === 255;
const filas = (l: Lienzo): number[] => [...Array(l.al).keys()].filter((y) => [...Array(l.an).keys()].some((x) => opaco(l.leer(x, y))));

const BANDERAS = ['artiguista', 'realista', 'porteno', 'portugues', 'imperio', 'ingles'];
const tira = (nombre: string, n: number): string[] => Array.from({ length: n }, (_, i) => `${nombre}-${i}`);
/** La tabla de docs/etapa-9.md, con sus medidas. */
const TABLA: [string[], number, number][] = [
  [tira('humo', 4), 34, 28], [BANDERAS.flatMap((b) => tira(`bandera-${b}`, 3)), 42, 52],
];
const DIBUJOS = new Map(ETAPA9.map((e) => [e.nombre, e.dibujar()]));

test('arte9: cada cuadro de la tabla está, mide lo suyo, usa la paleta y apoya abajo', () => {
  for (const [nombres, an, al] of TABLA)
    for (const nombre of nombres) {
      const l = DIBUJOS.get(cuadroDeUtileria(nombre));
      assert.ok(l, `falta ${nombre}`);
      assert.deepEqual([l.an, l.al], [an, al], nombre);
      assert.deepEqual([...l.px].filter((q) => !PALETA.has(q)), [], `${nombre} fuera de la paleta`);
      assert.ok(l.px.filter(opaco).length > 20, `${nombre} vacío`);
      if (!nombre.startsWith('humo')) assert.ok(filas(l).at(-1)! >= al - 6, `${nombre} apoya en ${filas(l).at(-1)} de ${al}`);
    }
  for (const s of ['pide', 'manda', 'rinde']) assert.ok(DIBUJOS.has(`signo-${s}`), s);
});

test('arte9: ningún cuadro pisa a otro del atlas y los que se mueven cambian', () => {
  const nombres = [...[...EXTRAS, ...ETAPA6, ...ETAPA8, ...ETAPA9].map((e) => e.nombre), ...MUNDO.keys()];
  assert.deepEqual(nombres.filter((n, i) => nombres.indexOf(n) !== i), []);
  for (const t of [tira('humo', 4), ...BANDERAS.map((b) => tira(`bandera-${b}`, 3))])
    assert.equal(new Set(t.map((n) => DIBUJOS.get(n)!.px.join())).size, t.length, t[0]);
});

// ───────── Campana.ts, con una escena de mentira ─────────

/** Lo justo de Phaser para que anden el álbum y el elenco. */
function escenaFalsa() {
  const oyen = new Map<string, (() => void)[]>();
  const events = { on: (q: string, f: () => void) => { oyen.set(q, [...(oyen.get(q) ?? []), f]); }, once() {} };
  const hojas = new Map<string, { key: string; cuadros: Set<string>; [k: string]: unknown }>();
  const crear = (key: string) => {
    const cuadros = new Set<string>();
    const t = {
      key, cuadros, context: { putImageData() {}, clearRect() {} }, refresh() {}, setFilter() {}, getFrameNames: () => [...cuadros],
      add: (n: string) => { cuadros.add(n); return {}; }, remove: (n: string) => cuadros.delete(n),
    };
    hojas.set(key, t);
    return t;
  };
  for (const n of [...EXTRAS, ...ETAPA9].map((e) => e.nombre).concat([...MUNDO.keys()])) (hojas.get('objetos') ?? crear('objetos')).cuadros.add(n);
  const textures = { get: (k: string) => hojas.get(k), createCanvas: crear };
  const imagenes = new Set<Imagen>();
  class Imagen {
    scene = escena;
    texture = { key: 'objetos' };
    frame = { name: '__BASE', customPivot: true };
    visible = true;
    x = 0; y = 0; depth = 0; displayOriginY = 30; height = 32;
    get cuadro(): string { return this.frame.name; }
    setTexture(key: string, name: string): this {
      assert.ok(hojas.get(key)?.cuadros.has(name), `${name} no está en ${key}`);
      this.texture = { key };
      this.frame = { name, customPivot: true };
      return this;
    }
    setFrame(name: string): this { return this.setTexture(this.texture.key, name); }
    setPosition(x: number, y: number): this { this.x = x; this.y = y; return this; }
    setDepth(d: number): this { this.depth = d; return this; }
    setVisible(v: boolean): this { this.visible = v; return this; }
    setOrigin(): this { return this; }
    setFlipX(): this { return this; }
    setAlpha(): this { return this; }
    destroy(): void { imagenes.delete(this); }
  }
  const escena = { textures, events, game: { textures, events }, add: { image: (_x: number, _y: number, key: string, name?: string) => { const q = new Imagen(); imagenes.add(q); return name ? q.setTexture(key, name) : q; } } };
  /** Un cuadro del juego. */
  const paso = (f: () => void): void => { for (const g of oyen.get('prestep') ?? []) g(); f(); for (const g of oyen.get('prerender') ?? []) g(); };
  return { escena: escena as unknown as Phaser.Scene, imagenes, paso, album: () => [...hojas.values()].filter((t) => t.key.startsWith('album-')) };
}

const gente = (n: number): Figurante[] => Array.from({ length: n }, (_, i) => ({
  id: `s${i}`, aspecto: { ...A, piel: i % 2, barba: i % 3 }, ...(i % 4 ? { uniforme: UNIFORMES[i % UNIFORMES.length]! } : {}),
  pos: { x: 40 + (i % 12) * 30, y: 80 + Math.floor(i / 12) * 40 }, mirada: { vista: (['frente', 'costado', 'espalda'] as const)[i % 3]!, espejo: i % 2 === 0, paso: 0 },
  caballo: i % 5 === 0 ? i % 10 : -1, marcha: i % 2 ? 'galope' : 'paso', arma: (['lanza', 'sable', 'fusil', 'facon', 'nada'] as const)[i % 5]!,
  postura: i % 11 === 0 ? 'acostado' : 'parado', ...(i % 9 === 0 ? { signo: 'pide' as const } : {}), ...(i % 17 === 0 ? { bandera: 'artiguista' as const } : {}),
}));
const cosas = (n: number): Utileria[] => Array.from({ length: n }, (_, i) => ({
  id: `u${i}`, cuadro: ['fogata', 'carreta', 'carpa-0', 'bandera-ingles', 'buey'][i % 5]!, ...([3, 2, 0, 3, 3][i % 5] ? { cuadros: [3, 2, 0, 3, 3][i % 5]! } : {}),
  pos: { x: 30 + (i % 10) * 36, y: 90 + Math.floor(i / 10) * 60 }, espejo: false,
}));
/** En pantalla. */
const VISTA = { x: -400, y: 0, an: 1000, al: 500 };

test('campana: 48 personas y 30 cosas aparecen enseguida y después no pasan de 2 ms por cuadro', () => {
  const { escena, imagenes, paso, album } = escenaFalsa();
  const c = new Campana(escena), g = gente(48), u = [...cosas(30), { id: 'f', cuadro: 'flete-1', pos: { x: 200, y: 160 }, espejo: true }];
  // Se dibujan de a pocos, para no trabar: en dos segundos y medio de juego están todos.
  for (let i = 0; i < 150; i++) paso(() => c.pintar(g, u, i * 16, VISTA));
  assert.equal([...imagenes].filter((q) => !q.visible).length, 0);
  assert.ok(imagenes.size >= 48 + 31, `${imagenes.size}`);
  assert.ok([...imagenes].some((q) => /^c4\/4\/pelo\/pasta/.test(q.cuadro)), 'el caballo de la soga');
  const dibujados = album().reduce((n, t) => n + t.cuadros.size, 0);
  const empezo = performance.now();
  for (let i = 0; i < 300; i++) paso(() => c.pintar(g, u, 2400 + (i % 40) * 16, VISTA));
  const porCuadro = (performance.now() - empezo) / 300;
  assert.ok(porCuadro < 2, `${porCuadro.toFixed(2)} ms`);
  assert.ok(album().reduce((n, t) => n + t.cuadros.size, 0) < dibujados + 60, 'lo ya dibujado se aprovecha');
  const nombres = [...imagenes].map((q) => q.cuadro);
  assert.ok(nombres.some((n) => n.startsWith('carreta-campana-')) && !nombres.includes('carreta-0'), 'la carreta de campaña');
  c.destruir();
  assert.equal(imagenes.size, 0);
});

test('campana: lo de afuera no se dibuja y lo que se deja de ver se va', () => {
  const { escena, imagenes, paso, album } = escenaFalsa();
  const c = new Campana(escena);
  paso(() => c.pintar(gente(48), cosas(30), 0, { x: 5000, y: 5000, an: 480, al: 300 }));
  assert.equal(imagenes.size + album().length, 0);
  paso(() => c.pintar(gente(4), [], 16, VISTA));
  assert.ok(imagenes.size > 0 && album().length > 0);
  paso(() => c.pintar([], [], 32, VISTA));
  assert.equal(imagenes.size, 0);
});

test('campana: el humo se abre y se va', () => {
  const { escena, imagenes, paso } = escenaFalsa();
  const c = new Campana(escena);
  paso(() => c.pintar([], [], 1000, VISTA));
  c.disparo({ x: 100, y: 100 }, { x: 200, y: 100 });
  assert.equal(imagenes.size, 2);
  paso(() => c.pintar([], [], 1700, VISTA));
  assert.deepEqual([...imagenes].map((q) => q.cuadro), ['humo-1']);
  paso(() => c.pintar([], [], 4000, VISTA));
  assert.equal(imagenes.size, 0);
});

test('campana: a caballo manda la montura, acostado no empuña nada', () => {
  const f = gente(2)[1]!;
  assert.equal(figuraDeFigurante({ ...f, caballo: 2, arma: 'lanza', marcha: 'galope' }).enRistre, true);
  assert.equal(figuraDeFigurante({ ...f, caballo: 2 }).postura, 'montado');
  assert.deepEqual([figuraDeFigurante({ ...f, caballo: 2, postura: 'acostado' }).postura, figuraDeFigurante({ ...f, postura: 'acostado' }).arma], ['acostado', 'nada']);
});

test('arte9: todo lo que la tropa y los hechos ponen en el campo está en el atlas', async () => {
  const { CAMPAMENTOS } = await import('../src/sim/campanas.ts');
  const { cosasDe } = await import('../src/sim/tropa-campo.ts');
  const atlas = new Set([...[...EXTRAS, ...ETAPA6, ...ETAPA8, ...ETAPA9].map((e) => e.nombre), ...MUNDO.keys()]);
  const pedidos = CAMPAMENTOS.flatMap((c) => cosasDe(c).map((u) => [u.cuadro, u.cuadros] as const));
  // Las escenas de los hechos dependen del momento: se leen los nombres del código.
  for (const archivo of ['hechos.ts', 'hechos-escenas.ts', 'hechos-exodo.ts']) {
    const codigo = readFileSync(new URL(`../src/sim/${archivo}`, import.meta.url), 'utf8');
    // cosa(id, 'cuadro', …), cosa(id, falta ? 'uno' : 'otro', …) y los que arman la Utileria a mano.
    for (const [, uno, otro, resto] of codigo.matchAll(/(?:cosa\([^,\n]+, (?:[^'?,\n]+\? )?|cuadro: )'([a-z0-9-]+)'(?: : '([a-z0-9-]+)')?([^\n]*?)(?=cosa\(|\r?\n)/g)) {
      const n = /cuadros: (\d)/.exec(resto!);
      // En `anda ? 'buey' : 'buey-0'` la cuenta es del primero.
      pedidos.push([uno!, n ? Number(n[1]) : undefined]);
      if (otro) pedidos.push([otro, undefined]);
    }
  }
  assert.ok(pedidos.length > 40);
  for (const de of ['carreta', 'buey', 'lanchon', 'lanchon-remo', 'tapado', 'bandera-ingles']) assert.ok(pedidos.some(([q]) => q === de), `no se leyó ${de}`);
  for (const [cuadro, cuantos] of pedidos)
    for (const nombre of cuantos ? tira(cuadro, cuantos) : [cuadro]) assert.ok(atlas.has(cuadroDeUtileria(nombre)) || dibujarAnimal(nombre, 0) || /^flete-[0-3]$/.test(nombre), `falta ${nombre}`);
});
