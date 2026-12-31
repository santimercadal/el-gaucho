/** Los modelos en isométrico: la gente, los caballos, los animales y todo lo que va al atlas del mundo. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { dibujarAnimal } from '../src/arte/iso/animales.ts';
import { COLORES_PELAJE, MARCHAS, dibujarCaballoIso, type Montura } from '../src/arte/iso/caballo.ts';
import { TALLES, dibujarCrio, dibujarPersonaIso } from '../src/arte/iso/persona.ts';
import { ALZA, type Cuadro } from '../src/arte/iso/solido.ts';
import { GENTE } from '../src/arte/gente.ts';
import { SOMBRA } from '../src/arte/lienzo.ts';
import { MOJADO, P, PELOS, PIELES, TELAS } from '../src/arte/paleta.ts';
import { ASPECTO_INICIAL as A, COMO_SIEMPRE, LIMITES, type Aspecto, type Figura } from '../src/arte/personaje.ts';
import { OBJETOS } from '../src/sim/mapa.ts';
import { DIVISAS } from '../src/sim/bandos.ts';
import { PELAJES } from '../src/sim/tipos.ts';
import { UNIFORMES } from '../src/sim/tipos-campana.ts';
import { MUNDO } from '../tools/arte/iso/mundo.ts';

const PALETA = new Set<number>([0, SOMBRA, ...Object.values(P), ...COLORES_PELAJE, ...[...PIELES, ...PELOS, ...TELAS].flatMap((q) => [q.base, q.sombra, q.luz]), ...MOJADO.flatMap((m) => [...m.values()])]);
const opaco = (q: number): boolean => q >>> 24 === 255;
const clave = (q: Cuadro): string => `${q.ox},${q.oy},${q.l.an},${q.l.px.join()}`;
const llenos = (q: Cuadro): number => q.l.px.reduce((n, p) => n + Number(opaco(p)), 0);
/** Cuánto sube lo más alto y cuánto baja lo más bajo, desde el apoyo. */
function alto({ l, oy }: Cuadro): { sube: number; baja: number } {
  const filas = [...Array(l.al).keys()].filter((y) => l.px.subarray(y * l.an, (y + 1) * l.an).some(opaco));
  return { sube: oy - filas[0]!, baja: filas.at(-1)! - oy };
}
const sano = (q: Cuadro, quien: string): void => {
  assert.ok(llenos(q) > 20, `${quien} vacío`);
  if (q.l.px.some((p) => !PALETA.has(p))) assert.fail(`${quien} fuera de la paleta`);
};
const figura = (f: Partial<Figura> = {}): Figura => ({ ...COMO_SIEMPRE, ...f });
const RUMBOS = [0, 1, 2, 3, 4, 5, 6, 7];
/** Un aspecto por cada opción de cada campo. */
const MUESTRA: Aspecto[] = [A, ...(Object.keys(LIMITES) as (keyof Aspecto)[]).flatMap((k) => Array.from({ length: LIMITES[k] }, (_, v) => ({ ...A, [k]: v })))];

test('mundo: cada modelo del atlas tiene cuerpo, usa la paleta, y su apoyo cae en el dibujo', () => {
  const frames = (JSON.parse(readFileSync(new URL('../public/arte/objetos.json', import.meta.url), 'utf8')) as { frames: Record<string, { pivot?: { x: number; y: number }; frame: { w: number; h: number } }> }).frames;
  for (const [nombre, hacer] of MUNDO) {
    const q = hacer(), f = frames[nombre];
    sano(q, nombre);
    assert.ok(f, `${nombre}: falta correr npm run arte`);
    assert.deepEqual([f.frame.w, f.frame.h, f.pivot], [q.l.an, q.l.al, { x: q.ox / q.l.an, y: q.oy / q.l.al }], nombre);
    assert.ok(Math.abs(q.ox - q.l.an / 2) < q.l.an && q.oy > -4 && q.oy < q.l.al * 1.6 + 4, `${nombre} apoya en ${q.ox},${q.oy} de ${q.l.an}×${q.l.al}`);
  }
});

test('mundo: todo lo que pide el mapa tiene su modelo', () => {
  const pedidos = new Set(OBJETOS.filter((o) => o.tipo !== 'vaca' && o.tipo !== 'caballo').map((o) => `${o.tipo}-${o.variante}`));
  assert.deepEqual([...pedidos].filter((n) => !MUNDO.has(n)), []);
});

test('mundo: por la puerta de la casa se pasa y el techo tapa lo de adentro', () => {
  const lee = (nombre: string) => { const q = MUNDO.get(nombre)!(); return (x: number, y: number, z: number): boolean => opaco(q.l.leer(Math.floor(q.ox + x - y), Math.floor(q.oy + (x + y) / 2 - z * ALZA))); };
  const [baja, fondo, techo] = [lee('casa-baja'), lee('casa-fondo'), lee('casa-techo')];
  // La hoja y el marco tapan un poco del lado de donde se mira.
  for (let x = -1; x <= 6; x++) assert.ok(!baja(x, 0, 1), `puerta tapada en ${x}`);
  for (const x of [-30, 30]) assert.ok(baja(x, 0, 4), 'pared');
  for (let x = -46; x <= 46; x += 4) for (let y = -46; y <= -8; y += 4) {
    assert.ok(fondo(x, y, 0), `sin piso en ${x},${y}`);
    assert.ok(techo(x, y, 34), `sin techo en ${x},${y}`);
  }
});

test('gente: los ocho rumbos son distintos, de pie apoya en el mismo lugar y usa la paleta', () => {
  for (const a of MUESTRA) {
    const l = RUMBOS.map((r) => dibujarPersonaIso(a, r));
    l.forEach((q, r) => {
      sano(q, `${JSON.stringify(a)} ${r}`);
      const { sube, baja } = alto(q);
      assert.ok(baja >= 0 && baja <= 6 && sube > 20 && sube < 44, `${JSON.stringify(a)} ${r}: ${sube} ${baja}`);
    });
    assert.equal(new Set(l.map(clave)).size, 8);
  }
  for (const r of RUMBOS) assert.equal(new Set(([0, 1, 2] as const).map((p) => clave(dibujarPersonaIso(A, r, p)))).size, 3, `el paso, ${r}`);
});

test('gente: lo que se elige se ve de algún lado', () => {
  const vista = (a: Aspecto): string => [0, 1, 4].map((r) => clave(dibujarPersonaIso(a, r))).join('|');
  for (const k of Object.keys(LIMITES) as (keyof Aspecto)[]) {
    // Lampiño, en camisa y de vincha: ni la barba tapa el pañuelo ni el poncho el chiripá.
    const base: Aspecto = { ...A, barba: 0, sombrero: k === 'pelo' || k === 'peinado' ? 0 : 1, prenda: k === 'diseno' || k === 'guarda' ? 0 : 1 };
    assert.equal(new Set(Array.from({ length: LIMITES[k] }, (_, v) => vista({ ...base, [k]: v }))).size, LIMITES[k], k);
  }
  assert.equal(new Set(Object.values(GENTE).map(vista)).size, Object.keys(GENTE).length, 'la gente del pago');
});

test('gente: la ropa, las armas, los uniformes, la cinta y mojarse cambian el dibujo', () => {
  const a = { ...A, barba: 0, prenda: 1 };
  for (const r of [0, 1, 3, 6]) {
    const con = (f: Partial<Figura>): string => { const q = dibujarPersonaIso(a, r, 0, figura(f)); sano(q, JSON.stringify(f)); return clave(q); };
    const p = COMO_SIEMPRE.puesta;
    const distintas = [
      con({}), ...(Object.keys(p) as (keyof typeof p)[]).filter((k) => k !== 'panuelo' || r < 3).map((k) => con({ puesta: { ...p, [k]: false } })),
      con({ mojado: 1 }), con({ mojado: 2 }), ...(['facon', 'trabuco', 'hachaAlta', 'hachaBaja', 'lanza', 'sable', 'fusil'] as const).map((arma) => con({ arma })),
      ...UNIFORMES.map((uniforme) => con({ uniforme })), con({ postura: 'agachado' }), con({ postura: 'acostado' }), con({ bombacha: true }),
    ];
    assert.equal(new Set(distintas).size, distintas.length, `rumbo ${r}`);
  }
  // De frente y de espalda, sobre cualquier color de sombrero.
  for (const sombrero of [1, 2, 3]) for (let colorSombrero = 0; colorSombrero < 7; colorSombrero++) for (const divisa of DIVISAS) for (const r of [1, 5]) {
    const q = { ...A, sombrero, colorSombrero, panuelo: (divisa + 1) % 7 };
    assert.notEqual(clave(dibujarPersonaIso(q, r, 0, figura({ divisa }))), clave(dibujarPersonaIso(q, r)), `${sombrero} ${colorSombrero} ${divisa}`);
  }
});

test('gente: agachada y acostada es más baja, y los chicos crecen', () => {
  const sube = (q: Cuadro): number => alto(q).sube, sin = { ...A, sombrero: 0 }, adulto = sube(dibujarPersonaIso(sin, 0));
  assert.ok(sube(dibujarPersonaIso(sin, 0, 0, figura({ postura: 'agachado' }))) <= adulto - 4);
  assert.ok(sube(dibujarPersonaIso(sin, 2, 0, figura({ postura: 'acostado' }))) < adulto * 0.75);
  const [guri, mozo] = [TALLES.guri, TALLES.mozo].map((t) => sube(dibujarPersonaIso(sin, 0, 0, COMO_SIEMPRE, t))) as [number, number];
  assert.ok(guri < mozo && mozo < adulto && guri / adulto > 0.5, `${guri} ${mozo} ${adulto}`);
  for (const r of RUMBOS) { const q = dibujarCrio(A, r); sano(q, 'crío'); assert.ok(q.l.an < 20 && q.l.al < 20); }
});

test('caballos: cada pelaje, marcha y apero; con jinete se suma alguien arriba', () => {
  const jinete = { aspecto: A, figura: figura({ postura: 'montado' }) };
  for (const r of RUMBOS) assert.equal(new Set(PELAJES.map((_, k) => clave(dibujarCaballoIso(k, r, 'quieto', 'pelo')))).size, PELAJES.length, `rumbo ${r}`);
  for (const r of [0, 3, 6]) {
    const marchas = MARCHAS.map((m) => dibujarCaballoIso(1, r, m, 'recado'));
    marchas.forEach((q, i) => sano(q, MARCHAS[i]!));
    assert.equal(new Set(marchas.map(clave)).size, MARCHAS.length);
    assert.equal(new Set((['pelo', 'recado', 'cargado'] as Montura[]).map((m) => clave(dibujarCaballoIso(1, r, 'quieto', m)))).size, 3);
    const solo = alto(dibujarCaballoIso(1, r, 'quieto', 'recado')).sube, montado = dibujarCaballoIso(1, r, 'quieto', 'recado', jinete);
    sano(montado, 'jinete');
    assert.ok(alto(montado).sube > solo + 2, `${r}: ${alto(montado).sube} de ${solo}`);
    assert.notEqual(clave(dibujarCaballoIso(1, r, 'quieto', 'recado', { ...jinete, ancas: jinete })), clave(montado));
    // Nadando no se le ven las patas.
    assert.ok(alto(dibujarCaballoIso(1, r, 'quieto', 'pelo', undefined, 9)).baja < alto(dibujarCaballoIso(1, r, 'quieto', 'pelo')).baja);
  }
});

test('animales: están todos, con sus rumbos y sus pasos', () => {
  const nombres = [
    ...['vibora', 'coral'].flatMap((v) => ['quieta', 'alerta', 'ataca', 'muerta', 'anda-1', 'anda-2'].map((n) => `${v}-${n}`)),
    ...['perro', 'perro-ajeno'].flatMap((p) => ['quieto', '1', '2', 'ladra', 'echado'].map((n) => `${p}-${n}`)), 'perro-flaco',
    ...['nandu', 'venado', 'ternero', 'oveja', 'oveja-esquilada', 'buey', 'tatu', 'mulita', 'peludo', 'chancho'].flatMap((n) => [0, 1, 2].map((p) => `${n}-${p}`)),
    'ternero-atado', 'oveja-maneada', 'chancho-caido', 'vaca-0', 'vaca-1-1', 'vaca-caida-2',
  ];
  const vistos = new Set<string>();
  for (const n of nombres) {
    const l = RUMBOS.map((r) => dibujarAnimal(n, r)!);
    for (const q of l) { assert.ok(q, n); sano(q, n); }
    assert.equal(new Set(l.map(clave)).size, 8, n);
    vistos.add(clave(l[0]!));
  }
  assert.equal(vistos.size, nombres.length, 'dos animales iguales');
  assert.equal(dibujarAnimal('gliptodonte-0', 0), null);
});
