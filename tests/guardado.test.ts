import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ASPECTO_INICIAL, LIMITES, type Aspecto } from '../src/arte/personaje.ts';
import { libreVaca } from '../src/sim/camino.ts';
import { NOMBRE_INICIAL, TOPE, aTexto, cargar, deTexto, guardar, limpiarNombre, validarMundo, type Almacen } from '../src/sim/guardado.ts';
import { nombreDeCopia } from '../src/plataforma/partida.ts';
import { libre } from '../src/sim/mapa.ts';
import { avanzar, pedir } from '../src/sim/mundo.ts';
import { ARTICULOS, type Mundo } from '../src/sim/tipos.ts';
import { QUIETO, correr, nuevo } from './util.ts';

const memoria = (valor: string | null = null): Almacen & { valor: string | null } => ({
  valor,
  getItem() { return this.valor; },
  setItem(_: string, v: string) { this.valor = v; },
});
const v2 = (datos: object): Mundo => validarMundo({ version: 2, ...datos })!;

/** Todo lo que sale de validar tiene que servir para jugar. */
function sano(m: Mundo): void {
  const j = m.jugador;
  assert.ok(libre(j.pos.x, j.pos.y));
  for (const v of m.vacas) assert.ok(libreVaca(v.pos.x, v.pos.y));
  for (const p of [...m.peones, ...m.viboras, ...m.tumbas]) assert.ok(libre(p.pos.x, p.pos.y));
  for (const v of Object.values(j.cuerpo)) assert.ok(v >= 0 && v <= 100);
  assert.ok(Number.isFinite(m.minuto) && Number.isInteger(m.semilla) && Number.isFinite(m.buscado) && Number.isFinite(m.fama));
  assert.ok(j.bolsa.length <= 24 && m.sabidos.length <= 120 && m.tumbas.length <= 6 && m.viboras.length <= 8);
  assert.ok(m.obras.length <= 40 && m.montones.length <= 60 && m.arboles.length <= 200 && m.cortados.length <= 80);
  assert.ok(m.nombre.length <= 14 && m.nombre.length > 0);
  assert.ok(JSON.stringify(m).length <= TOPE);
  for (let i = 0; i < 100; i++) avanzar(m, QUIETO, 0.05);
}

test('sin partida o con basura que no es una partida, no hay partida', () => {
  for (const d of [null, undefined, 0, 'x', [], {}, { version: 10 }, { version: '3' }, NaN, () => 0]) assert.equal(validarMundo(d), null);
  for (const texto of [null, '', '{', 'null', '[1,2]', '"hola"', `{"version":2,"x":"${'a'.repeat(TOPE)}"}`]) assert.equal(cargar(memoria(texto)), null);
  assert.equal(cargar(), null); // en Node no hay localStorage utilizable
});

test('la versión 1 conserva nombre y aspecto', () => {
  const m = cargar(memoria(JSON.stringify({ version: 1, nombre: 'Tano', aspecto: { ...ASPECTO_INICIAL, tela: 2 } })), 55)!;
  assert.equal(m.nombre, 'Tano');
  assert.equal(m.aspecto.tela, 2);
  assert.equal(m.minuto, 420);
  sano(m);
});

test('ida y vuelta con todo adentro', () => {
  const m = nuevo(8);
  correr(m, 30);
  m.jugador.pos = { x: 300, y: 320 };
  pedir(m, { tipo: 'colgar', prenda: 'torso' });
  pedir(m, { tipo: 'preguntar', tema: 'vacas' });
  m.tumbas.push({ pos: { x: 700, y: 640 }, nombre: 'Ñata', minuto: 300, enterrada: false, tela: 3, bolsa: [{ articulo: 'cuero', cantidad: 2, nacio: 100, calidad: 0.75 }], plata: 3 });
  m.jugador.males = { veneno: 50, sangrado: 100 };
  m.vacas[1]!.estado = 'muerta';
  m.vacas[1]!.faena = 0.4;
  m.vacas[1]!.cortes = 2;
  m.vacas[1]!.desde = 200;
  m.peones[1]!.estado = 'busca';
  const disco = memoria();
  assert.equal(guardar(m, disco), true);
  // Lo que nace con la zona no se guarda: vuelve solo al acercarse.
  Object.assign(m, { caballos: m.caballos.filter((c) => c.id >= 0), bichos: [], gente: [], cruce: null });
  assert.deepEqual(cargar(disco), m);
  assert.deepEqual([cargar(disco)!.tumbas[0]!.minuto, cargar(disco)!.tumbas[0]!.enterrada, cargar(disco)!.tumbas[0]!.tela], [300, false, 3]);
  // Los avisos pendientes no van.
  assert.equal(disco.valor!.includes('cartel'), false);
  const bloqueado: Almacen = { getItem() { throw new Error('bloqueado'); }, setItem() { throw new Error('bloqueado'); } };
  assert.equal(guardar(m, bloqueado), false);
  assert.equal(cargar(bloqueado), null);
});

test('la partida más grande posible entra en el tope', () => {
  const m = nuevo(9);
  const lleno = Array.from({ length: 24 }, (_, i) => ({ articulo: 'cueroMarcado' as const, cantidad: 99, nacio: 123456.789012345 - i, calidad: 0.123456789012345 }));
  m.minuto = 999999.123456789;
  m.jugador.bolsa = lleno;
  m.tumbas = Array.from({ length: 6 }, (_, i) => ({ pos: { x: 700.123456789012 + i, y: 640.123456789012 }, nombre: 'ÑÑÑÑÑÑÑÑÑÑÑÑÑÑ', minuto: 999999.123456789, enterrada: false, tela: 5, bolsa: lleno, plata: 99999 }));
  m.sabidos = Array.from({ length: 120 }, (_, i) => `${i}`.padEnd(40, 'ñ'));
  const disco = memoria();
  assert.equal(guardar(m, disco), true, `${JSON.stringify(m).length}`);
  assert.ok(disco.valor!.length <= TOPE, `${disco.valor!.length}`);
  assert.equal(cargar(disco)!.tumbas.length, 6);
});

test('campo por campo: tipos cambiados, NaN, infinitos y fuera de rango', () => {
  const base = nuevo(3);
  base.tumbas.push({ pos: { x: 700, y: 640 }, nombre: 'Ana', minuto: 10, enterrada: false, tela: 2, bolsa: [{ articulo: 'cuero', cantidad: 1, nacio: 5, calidad: 1 }], plata: 2 });
  base.muerte = { causa: 'sed', minuto: 100 };
  const bueno = JSON.parse(JSON.stringify({ version: 2, ...base })) as Record<string, unknown>;
  const malos: unknown[] = [null, true, 'x', -1, 1e300, -1e300, NaN, Infinity, 1.5, {}, [], [null], { x: 'a' }, 'a'.repeat(5000), { length: 9 }];
  const caminos: string[][] = [];
  const andar = (o: unknown, camino: string[]): void => {
    if (camino.length) caminos.push(camino);
    if (typeof o === 'object' && o) for (const k of Object.keys(o)) if (camino.length < 4) andar((o as Record<string, unknown>)[k], [...camino, k]);
  };
  andar(bueno, []);
  assert.ok(caminos.length > 100);
  for (const camino of caminos) {
    if (camino[0] === 'version') continue;
    for (const malo of malos) {
      const copia = structuredClone(bueno);
      let o = copia as Record<string, any>;
      for (const k of camino.slice(0, -1)) o = o[k];
      o[camino.at(-1)!] = malo;
      const m = validarMundo(copia);
      assert.ok(m, `${camino.join('.')} tiró la partida`);
      assert.ok(libre(m.jugador.pos.x, m.jugador.pos.y), camino.join('.'));
      assert.ok(Object.values(m.jugador.cuerpo).every((v) => v >= 0 && v <= 100), camino.join('.'));
      assert.ok(Number.isFinite(m.minuto) && m.tumbas.every((t) => Number.isFinite(t.minuto)), camino.join('.'));
      avanzar(m, QUIETO, 0.05);
    }
  }
});

test('que ya te vieron saquear se guarda', () => {
  const leer = (v: unknown): boolean | undefined => v2({ tumbas: [{ pos: { x: 700, y: 640 }, nombre: 'Ana', saqueoVisto: v }] }).tumbas[0]!.saqueoVisto;
  assert.equal(leer(true), true);
  for (const malo of [undefined, 1, 'si', false, null]) assert.equal(leer(malo), undefined);
});

test('los campos de la tumba caen a un valor seguro', () => {
  const leer = (t: object): Mundo['tumbas'][number] => v2({ tumbas: [{ pos: { x: 700, y: 640 }, nombre: 'Ana', ...t }] }).tumbas[0]!;
  for (const malo of [undefined, 1, 'no', null, {}]) assert.equal(leer({ enterrada: malo }).enterrada, true);
  assert.equal(leer({ enterrada: false }).enterrada, false);
  for (const malo of [-1, 99, 1.5, NaN, '2', null]) assert.equal(leer({ tela: malo }).tela, 0);
});

test('posiciones imposibles vuelven a un lugar seguro', () => {
  const agua = { x: 885, y: 400 };
  assert.equal(libre(agua.x, agua.y), false);
  const m = v2({ jugador: { pos: agua }, vacas: [{ id: 0, pos: agua }], peones: [{ id: 0, pos: { x: 470, y: 580 } }], viboras: [{ id: 0, pos: agua }], tumbas: [{ pos: agua, nombre: 'A' }] });
  sano(m);
  assert.equal(m.viboras.length, 0);
});

test('listas enormes, textos largos y __proto__', () => {
  const enorme = Array.from({ length: 100000 }, (_, i) => i);
  const bultos = Array.from({ length: 1000 }, () => ({ articulo: 'galleta', cantidad: 1 }));
  const m = v2({
    nombre: 'x'.repeat(100000),
    sabidos: enorme.map(String),
    viboras: enorme.map((id) => ({ id, pos: { x: 300, y: 320 } })),
    tumbas: enorme.map(() => ({ pos: { x: 300, y: 320 }, nombre: '<img src=x>'.repeat(100), bolsa: bultos })),
    jugador: { bolsa: enorme.map(() => ({ articulo: ARTICULOS[0], cantidad: 1e9 })), males: { veneno: 1e12 } },
  });
  sano(m);
  assert.equal(m.jugador.bolsa.length, 0);
  assert.equal(m.tumbas.length, 6);
  assert.ok(m.tumbas.every((t) => !t.nombre.includes('<')));
  const trampa = validarMundo(JSON.parse('{"version":2,"__proto__":{"nombre":"Trampa","buscado":90},"jugador":{"__proto__":{"plata":500},"males":{"__proto__":{"veneno":100}}},"aspecto":{"__proto__":{"piel":0}},"constructor":{"prototype":{"x":1}}}'))!;
  assert.equal(trampa.nombre, NOMBRE_INICIAL);
  assert.equal(trampa.buscado, 0);
  assert.equal(trampa.jugador.plata, 0);
  assert.deepEqual(trampa.jugador.males, {});
  assert.deepEqual(trampa.aspecto, ASPECTO_INICIAL);
  assert.equal(({} as { x?: number }).x, undefined);
  assert.equal(validarMundo(Object.create({ version: 2 })), null);
  assert.equal(validarMundo({ version: 2, get nombre(): string { throw new Error('no'); } }), null);
});

test('límites del aspecto', () => {
  for (const campo of Object.keys(LIMITES) as (keyof Aspecto)[]) {
    const leer = (v: unknown): number => validarMundo({ version: 1, aspecto: { [campo]: v } })!.aspecto[campo];
    assert.equal(leer(LIMITES[campo] - 1), LIMITES[campo] - 1);
    for (const malo of [-1, LIMITES[campo], 1.5, NaN, Infinity, '1', null]) assert.equal(leer(malo), ASPECTO_INICIAL[campo]);
  }
});

test('nombre', () => {
  assert.equal(limpiarNombre('  Josecito  '), 'Josecito');
  assert.equal(limpiarNombre("Ña D'Ávila"), "Ña D'Ávila");
  assert.equal(limpiarNombre('<script>9!'), 'script');
  assert.equal(limpiarNombre('a'.repeat(40)).length, 14);
  assert.equal(limpiarNombre('Juan   el\n\tTano'), 'Juan el Tano');
  assert.equal(limpiarNombre('Ñato'), 'Ñato');
  assert.equal(validarMundo({ version: 1, nombre: '123' })!.nombre, NOMBRE_INICIAL);
});

test('la copia en archivo va y vuelve igual, y lo que no es una partida se rechaza', () => {
  const m = nuevo(3);
  m.jugador.plata = 17;
  assert.deepEqual(deTexto(aTexto(m)!), m);
  for (const malo of ['', 'hola', '{}', '[]', 'null', '{"version":10}', 'x'.repeat(TOPE + 1)]) assert.equal(deTexto(malo), null);
  m.nombre = "Ñata O'Paz";
  assert.equal(nombreDeCopia(m), 'el-gaucho-nata-opaz-marzo-1797.json');
});
