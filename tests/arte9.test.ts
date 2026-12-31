/** Los dibujos de la etapa 9: utilería de campaña, armas largas, uniformes y quién los pinta. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { dibujarCaballo } from '../src/arte/caballo.ts';
import { Lienzo, SOMBRA } from '../src/arte/lienzo.ts';
import { MOJADO, P, PELOS, PIELES, TELAS } from '../src/arte/paleta.ts';
import { ASPECTO_INICIAL as A, CUADRO_AL, CUADRO_AN, LANZA_ARRIBA, LANZA_LADO, LIMITES, PIES, VISTAS, dibujarPersonaje, hojaPersonaje, type Aspecto, type Figura } from '../src/arte/personaje.ts';
import { TIPOS, type Tipo } from '../src/sim/mapa.ts';
import { PELAJES } from '../src/sim/tipos.ts';
import { UNIFORMES, type Figurante, type Utileria } from '../src/sim/tipos-campana.ts';
import { ETAPA6 } from '../tools/arte/etapa6.ts';
import { ETAPA8 } from '../tools/arte/etapa8.ts';
import { ETAPA9 } from '../tools/arte/etapa9.ts';
import { EXTRAS } from '../tools/arte/extras.ts';
import { VARIANTES } from '../tools/arte/objetos.ts';

// Phaser no corre en Node: alcanza con que se pueda importar.
registerHooks({ resolve: (q, contexto, sigue) => (q === 'motor-phaser' ? { url: 'data:text/javascript,export default { Scene: class {} }', shortCircuit: true } : sigue(q, contexto)) });
(globalThis as { ImageData?: unknown }).ImageData ??= class { data: Uint8ClampedArray; constructor(an: number, al: number) { this.data = new Uint8ClampedArray(an * al * 4); } };
const { Campana, TOPE_TEXTURAS, claveFigurante, cuadroDeUtileria, figuraDeFigurante } = await import('../src/escenas/Campana.ts');

const PALETA = new Set<number>([0, SOMBRA, ...Object.values(P), ...[...PIELES, ...PELOS, ...TELAS].flatMap((q) => [q.base, q.sombra, q.luz]), ...MOJADO.flatMap((m) => [...m.values()])]);
const opaco = (q: number): boolean => q >>> 24 === 255;
const filas = (l: Lienzo): number[] => [...Array(l.al).keys()].filter((y) => [...Array(l.an).keys()].some((x) => opaco(l.leer(x, y))));

const BANDERAS = ['artiguista', 'realista', 'porteno', 'portugues', 'imperio', 'ingles'];
const tira = (nombre: string, n: number): string[] => Array.from({ length: n }, (_, i) => `${nombre}-${i}`);
/** La tabla de docs/etapa-9.md, con sus medidas. */
const TABLA: [string[], number, number][] = [
  [['carpa-0', 'carpa-1'], 48, 36], [['carpa-jefe'], 64, 50], [['toldito'], 40, 32], [tira('fogata', 3), 26, 33],
  [['canon', 'canon-fuego'], 64, 33], [['balas'], 18, 15], [['carreta-0', 'carreta-1', 'carreta-rota'], 80, 56], [tira('buey', 3), 46, 33],
  [['pabellon'], 26, 32], [['poste-lanza'], 22, 43], [['tapado'], 38, 16], [['lanchon', 'lanchon-remo'], 96, 44], [tira('humo', 4), 34, 28],
  [BANDERAS.flatMap((b) => tira(`bandera-${b}`, 3)), 42, 52], [['caballada'], 72, 30], [tira('flete', 4), 56, 48], [['mesa-campana'], 32, 27],
];
const DE_CABALLO = new Set<number>(PELAJES.flatMap((_, i) => [...dibujarCaballo(i, 'costado', 'quieto', 'pelo').px]));
const DIBUJOS = new Map(ETAPA9.map((e) => [e.nombre, e.dibujar()]));

test('arte9: cada cuadro de la tabla está, mide lo suyo, usa la paleta y apoya abajo', () => {
  for (const [nombres, an, al] of TABLA)
    for (const nombre of nombres) {
      const l = DIBUJOS.get(cuadroDeUtileria(nombre));
      assert.ok(l, `falta ${nombre}`);
      assert.deepEqual([l.an, l.al], [an, al], nombre);
      // Los fletes llevan el pelaje de los caballos del juego, que tiene su propia tabla en caballo.ts.
      if (nombre.startsWith('flete')) assert.ok([...l.px].every((q) => PALETA.has(q) || DE_CABALLO.has(q)), `${nombre} con un pelaje que no existe`);
      else assert.deepEqual([...l.px].filter((q) => !PALETA.has(q)), [], `${nombre} fuera de la paleta`);
      assert.ok(l.px.filter(opaco).length > 20, `${nombre} vacío`);
      if (!nombre.startsWith('humo')) assert.ok(filas(l).at(-1)! >= al - 6, `${nombre} apoya en ${filas(l).at(-1)} de ${al}`);
    }
  for (const s of ['pide', 'manda', 'rinde']) assert.ok(DIBUJOS.has(`signo-${s}`), s);
});

test('arte9: ningún cuadro pisa a otro del atlas y los que se mueven cambian', () => {
  const nombres = [...EXTRAS, ...ETAPA6, ...ETAPA8, ...ETAPA9].map((e) => e.nombre)
    .concat((Object.keys(TIPOS) as Tipo[]).flatMap((t) => tira(t, VARIANTES(t))));
  assert.deepEqual(nombres.filter((n, i) => nombres.indexOf(n) !== i), []);
  for (const t of [tira('fogata', 3), tira('buey', 3), tira('humo', 4), ['carreta-campana-0', 'carreta-campana-1'], ['canon', 'canon-fuego'], ['lanchon', 'lanchon-remo'], ...BANDERAS.map((b) => tira(`bandera-${b}`, 3))])
    assert.equal(new Set(t.map((n) => DIBUJOS.get(n)!.px.join())).size, t.length, t[0]);
});

const PUESTA = { sombrero: true, torso: true, panuelo: true, chiripa: true, botas: true };
const figura = (f: Partial<Figura> = {}): Figura => ({ puesta: PUESTA, mojado: 0, postura: 'parado', arma: 'nada', ...f });
const MUESTRA: Aspecto[] = [A, ...(Object.keys(LIMITES) as (keyof Aspecto)[]).flatMap((k) => Array.from({ length: LIMITES[k] }, (_, v) => ({ ...A, [k]: v })))];

test('arte9: cada uniforme y cada arma dibujan las tres vistas sin salirse', () => {
  for (const uniforme of [undefined, ...UNIFORMES])
    for (const arma of ['nada', 'facon', 'lanza', 'sable', 'fusil'] as const)
      for (const postura of ['parado', 'agachado', 'montado', 'acostado'] as const)
        for (const a of uniforme ? MUESTRA : [A]) {
          const f = figura({ arma, postura, ...(uniforme ? { uniforme } : {}), enRistre: postura === 'montado', divisa: 1, mojado: a.piel === 0 ? 2 : 0 });
          for (const vista of VISTAS)
            for (const paso of [0, 1, 2] as const) {
              const l = dibujarPersonaje(a, vista, paso, f);
              const donde = `${uniforme} ${arma} ${postura} ${vista} ${paso}`;
              const larga = arma === 'lanza' && postura !== 'acostado';
              const medida = postura === 'acostado' ? [32, 24] : larga ? [CUADRO_AN + LANZA_LADO * 2, CUADRO_AL + LANZA_ARRIBA] : [CUADRO_AN, CUADRO_AL];
              assert.deepEqual([l.an, l.al], medida, donde);
              if (l.px.some((q) => !PALETA.has(q))) assert.fail(`color ajeno: ${donde}`);
              // El borde libre dice que no se cortó nada.
              for (let y = 0; y < l.al; y++) if (opaco(l.leer(0, y)) || opaco(l.leer(l.an - 1, y))) assert.fail(`toca el costado: ${donde}`);
              for (let x = 0; x < l.an; x++) if (opaco(l.leer(x, 0))) assert.fail(`toca arriba: ${donde}`);
              if (!larga && (postura === 'parado' || postura === 'agachado') && filas(l).at(-1) !== PIES - 1) assert.fail(`no apoya: ${donde}`);
            }
        }
});

test('arte9: los uniformes y las armas se distinguen', () => {
  for (const vista of VISTAS) {
    const uno = (f: Partial<Figura>): string => dibujarPersonaje(A, vista, 0, figura(f)).px.join();
    assert.equal(new Set([undefined, ...UNIFORMES].map((u) => uno(u ? { uniforme: u } : {}))).size, UNIFORMES.length + 1, vista);
    assert.equal(new Set((['nada', 'facon', 'lanza', 'sable', 'fusil'] as const).map((arma) => uno({ arma }))).size, 5, vista);
  }
});

test('arte9: la hoja de la lanza trae a la persona en el mismo lugar', () => {
  const h = hojaPersonaje(A, figura({ arma: 'lanza' }));
  assert.deepEqual([h.an, h.al], [(CUADRO_AN + LANZA_LADO * 2) * 3, (CUADRO_AL + LANZA_ARRIBA) * 3]);
});

// Huella calculada antes de sumar las armas largas y los uniformes.
test('arte9: las figuras de antes salen idénticas', () => {
  const h = createHash('sha256');
  let s = 1811;
  const al = (n: number): number => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return Math.floor((s / 4294967296) * n); };
  for (let i = 0; i < 60; i++) {
    const a = { ...A };
    for (const k of Object.keys(LIMITES) as (keyof Aspecto)[]) a[k] = al(LIMITES[k]);
    for (const postura of ['parado', 'agachado', 'acostado', 'montado'] as const)
      for (const arma of ['nada', 'facon', 'trabuco', 'hachaAlta', 'hachaBaja'] as const)
        for (const v of ['frente', 'costado', 'espalda'] as const)
          for (const p of [0, 1, 2] as const) h.update(new Uint8Array(dibujarPersonaje(a, v, p, figura({ mojado: (i % 3) as 0 | 1 | 2, postura, arma, ...(i % 4 ? {} : { divisa: i % 7 }) })).px.buffer));
  }
  assert.equal(h.digest('hex'), '762930d76d1ae04bc17f5970a92877a9e32fd1910c531611b5cc654077dd62cc');
});

// ───────── Campana.ts, con una escena de mentira ─────────

function escenaFalsa() {
  const imagenes = new Set<Record<string, unknown>>();
  const imagen = (_x?: number, _y?: number, clave?: string, cuadro?: string) => {
    const dato: Record<string, unknown> = { clave, cuadro, visible: true, height: 32 };
    const img: unknown = new Proxy(dato, {
      get: (t, k: string) => k in t ? t[k] : (...v: unknown[]) => {
        if (k === 'setVisible') t.visible = v[0];
        if (k === 'setTexture') { t.clave = v[0]; t.cuadro = v[1]; }
        if (k === 'setFrame') t.cuadro = v[0];
        if (k === 'destroy') imagenes.delete(t);
        return img;
      },
    });
    imagenes.add(dato);
    return img;
  };
  const hojas = new Map<string, unknown>();
  const atlas = [...EXTRAS, ...ETAPA9].map((e) => e.nombre);
  const crear = (clave: string, an: number, alto: number) => {
    const t = { width: an, height: alto, context: { putImageData() {} }, refresh() {}, setFilter() {}, setSize() {}, has: () => false, add: () => ({ setTrim() {} }), getFrameNames: () => atlas };
    hojas.set(clave, t);
    return t;
  };
  crear('objetos', 1, 1);
  for (let p = 0; p < 10; p++) { crear(`caballo-${p}-recado`, 1, 1); crear(`delante-${p}-recado`, 1, 1); }
  const textures = { exists: (k: string) => hojas.has(k), get: (k: string) => hojas.get(k), createCanvas: crear, remove: (k: string) => hojas.delete(k) };
  const escena = { textures, add: { image: imagen }, game: { textures }, events: { once() {} } };
  return { escena: escena as unknown as Phaser.Scene, imagenes, propias: () => [...hojas.keys()].filter((k) => k.startsWith('tropa-')) };
}

const gente = (n: number): Figurante[] => Array.from({ length: n }, (_, i) => ({
  id: `s${i}`, aspecto: { ...A, piel: i % 2, barba: i % 3 }, ...(i % 4 ? { uniforme: UNIFORMES[i % UNIFORMES.length]! } : {}),
  pos: { x: 40 + (i % 12) * 30, y: 80 + Math.floor(i / 12) * 40 }, mirada: { vista: VISTAS[i % 3]!, espejo: i % 2 === 0, paso: 0 },
  caballo: i % 5 === 0 ? i % 10 : -1, marcha: i % 2 ? 'galope' : 'paso', arma: (['lanza', 'sable', 'fusil', 'facon', 'nada'] as const)[i % 5]!,
  postura: i % 11 === 0 ? 'acostado' : 'parado', ...(i % 9 === 0 ? { signo: 'pide' as const } : {}), ...(i % 17 === 0 ? { bandera: 'artiguista' as const } : {}),
}));
const cosas = (n: number): Utileria[] => Array.from({ length: n }, (_, i) => ({
  id: `u${i}`, cuadro: ['fogata', 'carreta', 'carpa-0', 'bandera-ingles', 'buey'][i % 5]!, ...([3, 2, 0, 3, 3][i % 5] ? { cuadros: [3, 2, 0, 3, 3][i % 5]! } : {}),
  pos: { x: 30 + (i % 10) * 36, y: 90 + Math.floor(i / 10) * 60 }, espejo: false,
}));
const VISTA = { x: 0, y: 0, an: 480, al: 300 };

test('campana: con 48 personas y 30 cosas comparte hojas y no pasa de 2 ms por cuadro', () => {
  const { escena, imagenes, propias } = escenaFalsa();
  const c = new Campana(escena);
  const g = gente(48);
  const u = cosas(30);
  for (let i = 0; i < 80; i++) c.pintar(g, u, i * 16, VISTA);
  assert.equal(propias().length, new Set(g.map(claveFigurante)).size);
  const empezo = performance.now();
  for (let i = 0; i < 300; i++) c.pintar(g, u, 2000 + i * 16, VISTA);
  const porCuadro = (performance.now() - empezo) / 300;
  assert.ok(porCuadro < 2, `${porCuadro.toFixed(2)} ms`);
  const nombres = [...imagenes].map((q) => String(q.cuadro));
  assert.ok(nombres.some((n) => n.startsWith('carreta-campana-')) && !nombres.includes('carreta-0'), 'la carreta de campaña');
  c.destruir();
  assert.equal(propias().length + imagenes.size, 0);
});

test('campana: lo de afuera no se dibuja y las hojas viejas se tiran', () => {
  const { escena, imagenes, propias } = escenaFalsa();
  const c = new Campana(escena);
  c.pintar(gente(48), cosas(30), 0, { x: 5000, y: 5000, an: 480, al: 300 });
  assert.equal(imagenes.size + propias().length, 0);
  // Muchas caras distintas, de a una.
  for (let i = 0; i < TOPE_TEXTURAS * 2; i++) c.pintar([{ ...gente(2)[1]!, aspecto: { ...A, tela: i % 7, chiripa: Math.floor(i / 7) % 7, guarda: Math.floor(i / 49) } }], [], i, VISTA);
  assert.equal(propias().length, TOPE_TEXTURAS);
  c.pintar([], [], 1e4, VISTA);
  assert.equal(imagenes.size, 0);
});

test('campana: el humo se abre y se va', () => {
  const { escena, imagenes } = escenaFalsa();
  const c = new Campana(escena);
  c.pintar([], [], 1000, VISTA);
  c.disparo({ x: 100, y: 100 }, { x: 200, y: 100 });
  assert.equal(imagenes.size, 2);
  c.pintar([], [], 1700, VISTA);
  assert.deepEqual([...imagenes].map((q) => q.cuadro), ['humo-1']);
  c.pintar([], [], 4000, VISTA);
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
  const atlas = new Set([...EXTRAS, ...ETAPA6, ...ETAPA8, ...ETAPA9].map((e) => e.nombre)
    .concat((Object.keys(TIPOS) as Tipo[]).flatMap((t) => tira(t, VARIANTES(t)))));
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
    for (const nombre of cuantos ? tira(cuadro, cuantos) : [cuadro]) assert.ok(atlas.has(cuadroDeUtileria(nombre)), `falta ${nombre}`);
});
