/** Etapa 17: la caza y lo que se saca de cada animal. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accionPosible } from '../src/sim/acciones.ts';
import { dar, tiene } from '../src/sim/bolsa.ts';
import { fabricar } from '../src/sim/obras.ts';
import { FOGONES } from '../src/sim/lugares.ts';
import { avanzar } from '../src/sim/mundo.ts';
import { CAZA, CHANCHO, SACA } from '../src/sim/numeros-caza.ts';
import { PESO, PRECIOS, RECETAS } from '../src/sim/numeros.ts';
import type { Articulo, Bicho, ClaseBicho, Mundo } from '../src/sim/tipos.ts';
import { rotuloAccion } from '../src/escenas/mundo-vista.ts';
import { APRETAR, QUIETO, correr, despejar, nuevo } from './util.ts';

const CLASES = Object.keys(SACA) as ClaseBicho[];
/** En campo abierto, con el facón y un solo bicho a tanto para el este. */
function campo(clase: ClaseBicho, lejos: number, mas: Partial<Bicho> = {}): { m: Mundo; b: Bicho } {
  const m = nuevo(1);
  despejar(m);
  m.jugador.pos = { x: 6000, y: 3000 };
  avanzar(m, QUIETO, 0.05);
  const b: Bicho = { id: -77, clase, pos: { x: m.jugador.pos.x + lejos, y: m.jugador.pos.y }, espejo: false, paso: 0, corre: false, ...mas };
  Object.assign(m, { vacas: [], caballos: [], gente: [], cruce: null, viboras: [], bichos: [b] });
  if (!tiene(m, 'facon')) dar(m, 'facon', 1);
  return { m, b };
}
const cuantos = (m: Mundo, a: Articulo): number => m.jugador.bolsa.reduce((s, b) => s + (b.articulo === a ? b.cantidad : 0), 0);
const mantener = (m: Mundo, s: number): void => { for (let t = 0; t < s; t += 0.05) avanzar(m, APRETAR, 0.05); };
const solo = (m: Mundo, b: Bicho): void => { m.bichos = m.bichos.includes(b) ? [b] : []; };

test('de cada animal se saca lo suyo, con el facón', () => {
  for (const clase of CLASES) {
    const { m, b } = campo(clase, 12, { estado: 'caido', faena: 0 });
    m.jugador.bolsa = m.jugador.bolsa.filter((q) => q.articulo === 'facon');
    const a = accionPosible(m);
    assert.equal(a?.tipo === 'cazar' && a.que, 'carnear', clase);
    assert.match(rotuloAccion(m, a!, false), /^Mantené: carnear (el|la) /);
    mantener(m, CAZA.carnear[clase] + 0.3);
    assert.ok(!m.bichos.includes(b), clase);
    for (const [q, n] of Object.entries(SACA[clase])) assert.equal(cuantos(m, q as Articulo), n, `${clase}: ${q}`);
  }
});

test('sin facón no se carnea ni se agarra', () => {
  const { m, b } = campo('mulita', 10);
  m.jugador.bolsa = [];
  avanzar(m, APRETAR, 0.05);
  assert.equal(b.estado, undefined);
  b.estado = 'caido';
  assert.notEqual(accionPosible(m)?.tipo, 'cazar');
});

test('la mulita se deja agarrar quieta; asustada corre y se entierra, y se la saca cavando', () => {
  const uno = campo('mulita', 14);
  avanzar(uno.m, APRETAR, 0.05);
  assert.equal(uno.b.estado, 'caido');
  assert.ok(uno.m.tomados.some((t) => t.id === -77));

  const { m, b } = campo('mulita', 40);
  for (let i = 0; i < 400 && b.estado !== 'cueva'; i++) { m.jugador.pos = { x: b.pos.x - 40, y: b.pos.y }; avanzar(m, QUIETO, 0.05); solo(m, b); }
  assert.equal(b.estado, 'cueva');
  m.jugador.pos = { x: b.pos.x - 14, y: b.pos.y };
  avanzar(m, QUIETO, 0.05);
  const a = accionPosible(m);
  assert.equal(a?.tipo === 'cazar' && a.que, 'cavar');
  mantener(m, CAZA.cavar);
  assert.equal(b.estado, 'caido');
});

test('de la cueva sale sola cuando no hay nadie', () => {
  const { m, b } = campo('tatu', 40, { estado: 'cueva' });
  correr(m, 3);
  assert.equal(b.estado, 'cueva', 'con gente cerca, no sale');
  m.jugador.pos = { x: b.pos.x - 200, y: b.pos.y };
  correr(m, 1);
  assert.equal(b.estado, undefined);
});

test('con el perro al lado no corre ni se entierra', () => {
  const { m, b } = campo('peludo', 40);
  Object.assign(m.perro, { estado: 'sigue', casa: null, pos: { x: b.pos.x - 20, y: b.pos.y } });
  const antes = { ...b.pos };
  for (let i = 0; i < 100; i++) { m.perro.pos = { x: b.pos.x - 20, y: b.pos.y }; avanzar(m, QUIETO, 0.05); }
  assert.deepEqual(b.pos, antes);
  assert.equal(b.estado, undefined);
});

test('el chancho bufa, embiste y lastima al que se queda; de costado, pasa de largo', () => {
  const quieto = campo('chancho', 60);
  const salud = quieto.m.jugador.cuerpo.salud;
  for (let i = 0; i < 80; i++) avanzar(quieto.m, QUIETO, 0.05);
  assert.ok(quieto.m.jugador.cuerpo.salud < salud - CHANCHO.saca * CHANCHO.botas + 2);

  const { m, b } = campo('chancho', 60);
  let vio = '';
  for (let i = 0; i < 80 && b.humor !== 'cansado'; i++) {
    avanzar(m, b.humor === 'embiste' ? { ...QUIETO, dir: { x: 0, y: 1 } } : QUIETO, 0.05);
    if (b.humor && !vio.endsWith(b.humor)) vio += ` ${b.humor}`;
  }
  assert.equal(vio, ' bufa embiste cansado');
  assert.ok(m.jugador.cuerpo.salud > salud - 2, 'se corrió a tiempo');
});

test('al chancho se le entra cansado; de frente, solo con lanza', () => {
  const { m, b } = campo('chancho', 24, { humor: 'bufa' });
  assert.notEqual(accionPosible(m)?.tipo, 'cazar');
  let golpes = 0;
  while (b.estado !== 'caido' && golpes < 9) {
    b.humor = 'cansado';
    b.pos = { x: m.jugador.pos.x + 24, y: m.jugador.pos.y };
    avanzar(m, QUIETO, 0.02);
    avanzar(m, APRETAR, 0.02);
    golpes++;
  }
  assert.equal(golpes, CHANCHO.aguanta);
  const con = campo('chancho', 36, { humor: 'bufa' });
  dar(con.m, 'lanza', 1);
  const a = accionPosible(con.m);
  assert.equal(a?.tipo === 'cazar' && a.que, 'herir');
});

test('carnear oveja ajena a la vista cuesta el buen nombre', () => {
  const { m } = campo('oveja', 12, { estado: 'caido', conDueno: true });
  assert.match(rotuloAccion(m, accionPosible(m)!, false), /que es de otro$/);
  const sinDueno = campo('oveja', 12, { estado: 'caido' });
  assert.doesNotMatch(rotuloAccion(sinDueno.m, accionPosible(sinDueno.m)!, false), /otro/);
});

test('en el país hay de todos, y las ovejas andan en majada', () => {
  const hay = new Map<ClaseBicho, number>();
  const m = nuevo(1);
  despejar(m);
  for (let i = 0; i < 260 && hay.size < CLASES.length; i++) {
    m.minuto = (i % 2 ? 2 : 13) * 60;
    m.jugador.pos = { x: 5000 + (i % 20) * 2600, y: 4000 + Math.floor(i / 20) * 2600 };
    Object.assign(m, { vacas: [], caballos: [], bichos: [], viboras: [], muerte: null });
    avanzar(m, QUIETO, 0.02);
    for (const b of m.bichos) hay.set(b.clase, Math.max(hay.get(b.clase) ?? 0, m.bichos.filter((q) => q.clase === b.clase).length));
  }
  assert.deepEqual([...hay.keys()].sort(), [...CLASES].sort());
  assert.ok(hay.get('oveja')! >= 4);
});

test('la grasa se hace vela al fuego, y el cuero chico retoba boleadoras', () => {
  const m = nuevo(1);
  despejar(m);
  dar(m, 'grasa', RECETAS.velas.pide[0].cuantos);
  m.jugador.pos = { x: 6000, y: 3000 };
  assert.equal(fabricar(m, 'velas'), false);
  m.jugador.pos = { x: FOGONES[0]!.x, y: FOGONES[0]!.y + 20 };
  assert.ok(fabricar(m, 'velas'));
  assert.equal(cuantos(m, 'vela'), RECETAS.velas.da[1]);
  assert.equal(cuantos(m, 'grasa'), 0);
  assert.equal(fabricar(m, 'velas'), false);
  dar(m, 'cueroChico', 1);
  assert.equal(fabricar(m, 'boleadoras'), false, 'sin piedras no');
  dar(m, 'piedra', 3);
  assert.ok(fabricar(m, 'boleadoras'));
  assert.equal(cuantos(m, 'cueroChico'), 0);
  for (const a of ['pluma', 'grasa', 'cueroChico', 'vela'] as const) assert.ok(PESO[a] > 0 && PRECIOS.compra[a] > 0);
});
