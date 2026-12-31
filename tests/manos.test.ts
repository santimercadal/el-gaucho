/** Hacerse las cosas con las manos: de la piedra del suelo al hacha, y los paneles de casilleros. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { armar, type Estado } from '../src/escenas/paneles.ts';
import { responder } from '../src/escenas/elegir.ts';
import { PARA_QUE, DE_DONDE } from '../src/escenas/para-que.ts';
import { calcularPantalla } from '../src/plataforma/pantalla.ts';
import { medirFicha, moverEnFicha } from '../src/escenas/ventana-ficha.ts';
import { desgastar } from '../src/sim/bolsa.ts';
import { validarMundo } from '../src/sim/guardado.ts';
import { alcanzaPara, ingredientes } from '../src/sim/manos.ts';
import { OBJETOS } from '../src/sim/mapa.ts';
import { accionPosible, pedir } from '../src/sim/mundo.ts';
import { JUNTAR, PAJA, RECETAS, TALA } from '../src/sim/numeros.ts';
import { ARTICULOS, type Articulo, type Mundo, type Receta } from '../src/sim/tipos.ts';
import { QUIETO, correr, despejar, nuevo, poner } from './util.ts';

const APRETAR = { ...QUIETO, accion: true };
const medir = (s: string): number => s.length * 6 - 1;
const cuantos = (m: Mundo, a: Articulo): number => m.jugador.bolsa.reduce((s, b) => s + (b.articulo === a ? b.cantidad : 0), 0);
const poneEn = (m: Mundo, a: Articulo, cantidad = 1): void => { m.jugador.bolsa.push({ articulo: a, cantidad, nacio: 0, calidad: 1 }); };
/** Sin nada en la bolsa y sin nadie cerca. */
function pelado(): Mundo {
  const m = nuevo(1);
  despejar(m);
  m.vecinos.forEach((v) => { v.presente = false; });
  m.jugador.bolsa = [];
  m.minuto = 11 * 60;
  return m;
}
/** Al lado de un objeto de ese tipo donde el botón ofrezca esa tarea. */
function alLado(m: Mundo, tipo: string, tarea: string): number {
  for (const o of OBJETOS.filter((q) => q.tipo === tipo)) for (const [dx, dy] of [[-16, 4], [16, 4], [0, 14], [0, -16]] as const) {
    poner(m, { x: o.x + dx, y: o.y + dy });
    const a = accionPosible(m);
    if (a?.tipo === 'trabajar' && a.tarea === tarea) return o.id;
  }
  throw new Error(`No hay dónde ${tarea}`);
}

test('sin nada encima: piedra, vara, paja, cuerda, y de ahí un hacha que voltea un árbol', () => {
  const m = pelado();
  const roca = alLado(m, 'piedra', 'piedra');
  correr(m, JUNTAR.piedra.segundos + 0.2, APRETAR);
  assert.equal(cuantos(m, 'piedra'), JUNTAR.piedra.da[1]);
  assert.ok(m.cortados.some((c) => c.objeto === roca));
  const otra = accionPosible(m);
  assert.ok(!(otra?.tipo === 'trabajar' && otra.id === roca), 'de ahí ya no se saca');

  // Con la piedra se cortan varas y paja: el facón no hace falta.
  correr(m, 0.1);
  alLado(m, 'sauce', 'ramas');
  correr(m, JUNTAR.ramas.segundos + 0.2, APRETAR);
  assert.equal(cuantos(m, 'vara'), JUNTAR.ramas.da[1]);
  correr(m, 0.1);
  alLado(m, 'pajonal', 'paja');
  correr(m, PAJA.segundos + 0.2, APRETAR);
  assert.equal(cuantos(m, 'paja'), PAJA.da);

  assert.equal(pedir(m, { tipo: 'fabricar', que: 'hachaPiedra' }), false, 'falta la cuerda');
  assert.ok(pedir(m, { tipo: 'fabricar', que: 'cuerda' }));
  assert.ok(pedir(m, { tipo: 'fabricar', que: 'hachaPiedra' }));
  assert.ok(pedir(m, { tipo: 'fabricar', que: 'lanza' }), 'con la otra vara y una piedra sale una lanza');
  assert.deepEqual((['piedra', 'vara', 'cuerda', 'hachaPiedra', 'lanza'] as const).map((a) => cuantos(m, a)), [2, 0, 0, 1, 1]);

  correr(m, 0.1);
  const arbol = alLado(m, 'sauce', 'talar');
  correr(m, TALA.golpePiedra * TALA.golpes.sauce + 0.3, APRETAR);
  assert.notEqual(m.arboles.find((a) => a.objeto === arbol)!.estado, 'herido');
  assert.ok(Math.abs(m.jugador.bolsa.find((b) => b.articulo === 'hachaPiedra')!.calidad - (1 - TALA.golpes.sauce / TALA.aguanta)) < 1e-9);
  const otro = validarMundo(JSON.parse(JSON.stringify({ version: 4, ...m })))!;
  assert.deepEqual(otro.jugador.bolsa, m.jugador.bolsa);
  assert.deepEqual(otro.cortados, m.cortados);
});

test('el hacha de piedra se rompe, y dos juntas rinden lo de dos', () => {
  const m = pelado();
  poneEn(m, 'hachaPiedra', 2);
  let golpes = 0, rotas = 0;
  while (m.jugador.bolsa.length && golpes < 500) { golpes++; if (desgastar(m, 0, 1 / TALA.aguanta)) rotas++; }
  assert.equal(golpes, TALA.aguanta * 2);
  assert.equal(rotas, 2);
});

test('las recetas: sin lugar en la bolsa no se pierde nada, y sin filo no se corta', () => {
  const m = pelado();
  poneEn(m, 'vara');
  assert.equal(pedir(m, { tipo: 'fabricar', que: 'lanza' }), false);
  poneEn(m, 'cueroChico', 2);
  poneEn(m, 'facon');
  while (m.jugador.bolsa.length < 24) m.jugador.bolsa.push({ articulo: 'cuero', cantidad: 1, nacio: 0, calidad: m.jugador.bolsa.length / 100 });
  const antes = structuredClone(m.jugador.bolsa);
  assert.equal(pedir(m, { tipo: 'fabricar', que: 'tientos' }), false);
  assert.deepEqual(m.jugador.bolsa, antes);
  m.jugador.bolsa.pop();
  assert.ok(pedir(m, { tipo: 'fabricar', que: 'tientos' }));
  assert.equal(cuantos(m, 'cuerda'), RECETAS.tientos.da[1]);
});

test('el panel de fabricar dice qué falta y dónde conseguirlo, y se hace desde la ficha', () => {
  const m = pelado();
  let e: Estado = { tipo: 'fabricar', mensaje: '' };
  const r = responder(m, e, 'f:hachaPiedra');
  assert.ok(r?.a === 'panel' && r.estado.tipo === 'fabricar');
  e = r.estado;
  let p = armar(m, e);
  assert.deepEqual(p.ficha!.pide!.map((q) => q.falta), [true, true, true]);
  assert.ok(p.ficha!.textos.some((t) => t.texto === DE_DONDE.piedra));
  assert.equal(p.pie.find((o) => o.id === 'hacer')!.activo, false);
  for (const a of ['piedra', 'palo', 'cuerda'] as const) poneEn(m, a);
  p = armar(m, e);
  assert.ok(p.pie.find((o) => o.id === 'hacer')!.activo && p.ficha!.pide!.every((q) => !q.falta), 'sirve palo en lugar de vara');
  const h = responder(m, e, 'hacer');
  assert.ok(h?.a === 'pedir' && pedir(m, h.pedido) && cuantos(m, 'hachaPiedra') === 1);
  // Todo ingrediente tiene quien diga de dónde sale, y todo artículo, para qué sirve.
  for (const que of Object.keys(RECETAS) as Receta[]) for (const q of ingredientes(m, que)) assert.ok(DE_DONDE[q.de[0]!], q.de[0]);
  for (const a of ARTICULOS) assert.ok(PARA_QUE[a].length > 5 && PARA_QUE[a].length < 75, a);
  assert.equal(alcanzaPara(m, 'velas'), false);
});

test('en la compu la bolsa y el fabricar entran en casilleros, y con las flechas se llega a todo', () => {
  const m = nuevo(1);
  m.jugador.plata = 30;
  m.jugador.males = { sangrado: 50 };
  for (const cuales of [ARTICULOS.slice(0, 24), ARTICULOS.slice(-24)]) {
  m.jugador.bolsa = cuales.map((articulo) => ({ articulo, cantidad: 9, nacio: 0, calidad: 0.5 }));
  const estados: Estado[] = [...m.jugador.bolsa.map((_, elegido): Estado => ({ tipo: 'bolsa', elegido, tirando: true, mensaje: 'No entra más en la bolsa.' })),
    ...(Object.keys(RECETAS) as Receta[]).map((elegida): Estado => ({ tipo: 'fabricar', elegida, mensaje: 'Hace falta algo con filo: un facón o una piedra.' }))];
  for (const [an, al] of [[1280, 720], [1280, 800], [1366, 768], [1536, 730], [1920, 1080], [1920, 945], [2560, 1440], [2560, 1300]] as const) {
    const s = calcularPantalla(an, al, 1);
    for (const e of estados) {
      const p = armar(m, e);
      const q = medirFicha(p, s.an, s.al, 20, medir, 0);
      assert.ok(q, `${p.titulo} ${p.elegida} en ${an}×${al}`);
      assert.equal(q.paginas, 1);
      for (const r of q.renglones) if (r.x >= q.ficha!.caja.x) assert.ok(r.x + medir(r.texto) <= q.ficha!.caja.x + q.ficha!.caja.an, r.texto);
      const visto = new Set([p.elegida!]);
      for (const id of visto) for (const rumbo of ['arriba', 'abajo', 'izquierda', 'derecha'] as const) visto.add(moverEnFicha(q, id, rumbo, p.elegida));
      for (const o of [...p.lista, ...p.pie]) if (o.activo !== false) assert.ok(visto.has(o.id), `${p.titulo}: no se llega a ${o.id}`);
    }
  }
  }
});
