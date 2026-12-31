import { dibujarAnimal } from '../src/arte/iso/animales.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { eligeSueltos } from '../src/escenas/elegir-sueltos.ts';
import { armar, type Estado } from '../src/escenas/paneles.ts';
import { minutoDelMes } from '../src/sim/campanas.ts';
import { multaVago, vistaCruce } from '../src/sim/charla-pais.ts';
import { accionCruce, hacerCruce, moverCruce, pedidoCruce } from '../src/sim/cruces.ts';
import { aTexto, deTexto, validarMundo } from '../src/sim/guardado.ts';
import { libre } from '../src/sim/mapa.ts';
import { anioDelMapa, cercanos } from '../src/sim/zonas.ts';
import { pedir } from '../src/sim/mundo.ts';
import { CUATRERO, DESDE, RANCHERIO } from '../src/sim/numeros-sueltos.ts';
import { enTierra } from '../src/sim/pais.ts';
import { companero } from '../src/sim/seguidores.ts';
import { sueltoDe } from '../src/sim/sueltos-gente.ts';
import { LUGARES, alPago, rancherios } from '../src/sim/sueltos-lugares.ts';
import { accionSueltos, cosasDe, cuatrerear, darConchabo, figuraDe, figurantesSueltos, porQueNoFogon, tamano, tieneConchabo, utileriaSueltos, vecinosDe, correrSueltos } from '../src/sim/sueltos.ts';
import { orillaAgua, orillaCamino } from '../src/sim/terreno.ts';
import { MINUTOS_DIA, mes } from '../src/sim/tiempo.ts';
import type { Mundo, Obra } from '../src/sim/tipos.ts';
import { contesta, entra } from './paneles-util.ts';
import { correr, despejar, nuevo, poner } from './util.ts';

const hora = (anio: number, m: number, h = 10): number => minutoDelMes(mes(anio, m)) + h * 60;
function en(minuto: number, k = 0, semilla = 1): Mundo {
  const m = nuevo(semilla);
  m.minuto = minuto;
  despejar(m);
  poner(m, rancherios()[k]!);
  return m;
}
/** Parado al lado del que hace ese número de la lista de hoy. */
function junto(m: Mundo, n: number, k = 0): string {
  const lista = vecinosDe(m, k);
  const i = lista.findIndex((q) => q.n === n);
  const p = figuraDe(m, lista[i]!, i).pos;
  poner(m, p);
  return lista[i]!.id;
}
const pide = (m: Mundo, que: string, dato: string): boolean => pedir(m, { tipo: 'campana', de: 'sueltos', que, dato });

test('antes de 1876 no hay rancheríos, y antes de 1872 no hay conchabo', () => {
  const m = en(hora(1875, 6));
  assert.equal(figurantesSueltos(m).length, 0);
  assert.equal(utileriaSueltos(m).length, 0);
  assert.equal(accionSueltos(m), null);
  assert.equal(vecinosDe(m, 0).length, 0);
  m.minuto = hora(1871, 12);
  darConchabo(m, 10, 'alguien');
  assert.ok(!tieneConchabo(m));
  m.minuto = hora(1872, 2);
  darConchabo(m, 2, 'el vasco');
  assert.ok(tieneConchabo(m));
  m.minuto += 3 * MINUTOS_DIA;
  assert.ok(!tieneConchabo(m));
  correrSueltos(m, m.minuto - 1);
  assert.equal(m.sueltos.conchabo, null);
});

test('doce rancheríos, repartidos, en tierra firme y uno cerca del pago', () => {
  const todos = rancherios();
  assert.equal(todos.length, RANCHERIO.cuantos);
  // El monte se corre recién cuando llegan.
  anioDelMapa(1876);
  assert.ok(alPago(todos[0]!) > 0 && alPago(todos[0]!) < RANCHERIO.pago, `el del pago a ${alPago(todos[0]!)}`);
  for (const [i, c] of todos.entries()) {
    for (const [x, y] of [...LUGARES.ranchos, LUGARES.tendal, LUGARES.fogon, LUGARES.perro, LUGARES.trastos]) {
      const p = { x: c.x + x, y: c.y + y };
      assert.ok(enTierra(p.x, p.y) && orillaAgua(p.x, p.y) > 0 && orillaCamino(p.x, p.y) > 0 && libre(p.x, p.y), `rancherío ${i}: ${x},${y}`);
    }
    for (const d of todos.slice(i + 1)) assert.ok(Math.hypot(c.x - d.x, c.y - d.y) > 1500, `rancherío ${i} encimado`);
  }
});

test('crecen de 1876 a 1882, con ranchos y gente con nombre propio', () => {
  for (let k = 0; k < RANCHERIO.cuantos; k++) {
    const antes = tamano(k, hora(1876, 1));
    const despues = tamano(k, hora(1884, 1));
    assert.deepEqual(antes, { ranchos: 4, gente: 6 });
    assert.ok(despues.ranchos >= 5 && despues.ranchos <= 7 && despues.gente >= 8 && despues.gente <= 10);
    const m = en(hora(1884, 1), k);
    const lista = vecinosDe(m, k);
    assert.equal(new Set(lista.map((q) => q.nombre)).size, despues.gente);
    assert.equal(figurantesSueltos(m).length, despues.gente);
    assert.equal(utileriaSueltos(m).length, despues.ranchos + 4);
  }
  const m = en(hora(1884, 1));
  m.obras.push({ id: 1, clase: 'rancho', avance: 1, pos: { ...rancherios()[0]! }, puesto: {} } as unknown as Obra);
  assert.ok(cosasDe(m, 0).length < tamano(0, m.minuto).ranchos + 4, 'nada encima de lo tuyo');
});

test('hablar, dar y acordarse; los paneles entran y contestan', () => {
  for (const vista of ['gente', 'trabajo', 'trama', 'fogon']) {
    const m = en(hora(1884, 10, 21));
    m.jugador.plata = 100;
    for (let n = 0; n < 12; n++) {
      if (!vecinosDe(m, 0).some((q) => q.n === n)) continue;
      const id = junto(m, n);
      const e: Estado = { tipo: 'campana', de: 'sueltos', vista, dato: id, mensaje: 'Algo que se dijo recién, de largo parecido a un cartel.' };
      entra(armar(m, e));
      contesta(m, e);
    }
  }
  const m = en(hora(1877, 6, 12));
  const id = junto(m, 0);
  const a = accionSueltos(m);
  assert.ok(a?.tipo === 'verCampana' && a.vista === 'gente');
  m.jugador.plata = 20;
  assert.ok(pide(m, 'plata', id));
  assert.equal(m.jugador.plata, 18);
  assert.equal(m.sueltos.dados[id], 1);
  assert.ok(m.sueltos.trato['rancherio-0']! > 0);
  m.jugador.bolsa = [];
  assert.ok(!pide(m, 'comida', id));
  const r = eligeSueltos(m, { tipo: 'campana', de: 'sueltos', vista: 'gente', dato: id, mensaje: '' }, 'ver-trabajo');
  assert.ok(r?.a === 'panel');
});

test('el fogón: se duerme hasta que amanece, salvo que te tengan marcado', () => {
  const m = en(hora(1877, 6, 21));
  const antes = m.minuto;
  assert.ok(pide(m, 'fogon', 'rancherio-0'));
  assert.ok(m.minuto > antes + 8 * 60 && !m.jugador.durmiendo);
  m.minuto = hora(1877, 7, 21);
  m.sueltos.delatados = ['rancherio-0'];
  assert.ok(porQueNoFogon(m, 0));
  assert.ok(!pide(m, 'fogon', 'rancherio-0'));
});

test('quien tiene rancho puede sumar gente', () => {
  const m = en(hora(1877, 6, 12));
  const id = junto(m, 4);
  assert.ok(!pide(m, 'sumar', id), 'sin rancho');
  m.obras.push({ id: 1, clase: 'rancho', avance: 1, pos: { x: 500, y: 500 }, puesto: {}, estado: 100 } as unknown as Obra);
  junto(m, 4);
  assert.ok(!pide(m, 'sumar', id), 'sin trato');
  m.sueltos.trato['rancherio-0'] = 60;
  junto(m, 4);
  assert.ok(pide(m, 'sumar', id));
  assert.ok(companero(m, id));
  assert.ok(!vecinosDe(m, 0).some((q) => q.id === id), 'ya no está en el rancherío');
  assert.equal(validarMundo(JSON.parse(aTexto(m)!))!.companeros.length, 1);
});

// ---------- La partida ----------
function alto(m: Mundo): void {
  m.cruce = null;
  const c = hacerCruce(m, 'partida', { x: m.jugador.pos.x + 30, y: m.jugador.pos.y });
  assert.ok(c);
  for (let i = 0; i < 80 && c.estado !== 'espera'; i++) moverCruce(m, 0.05);
  assert.equal(c.estado, 'espera');
}
const opciones = (m: Mundo): string[] => vistaCruce(m)!.opciones.map((o) => o.que);

test('la partida de Latorre: avisa una vez, y después cobra, hace palear o encierra', () => {
  const m = en(hora(1877, 6), 3);
  alto(m);
  assert.ok(m.sueltos.avisado);
  assert.ok(!opciones(m).includes('ir'));
  alto(m);
  assert.deepEqual(opciones(m), ['ir', 'negarse', 'monte']);
  assert.equal(accionCruce(m)?.tipo, 'verCruce');
  m.jugador.plata = 50;
  assert.deepEqual(opciones(m), ['pagar', 'ir', 'negarse', 'monte']);
  entra(armar(m, { tipo: 'cruce', mensaje: '' }));
  assert.equal(pedir(m, { tipo: 'cruce', que: 'pagar' }), true);
  assert.equal(m.jugador.plata, 50 - multaVago(1));

  alto(m);
  const antes = m.minuto;
  assert.ok(pedir(m, { tipo: 'cruce', que: 'ir' }));
  assert.ok(m.minuto >= antes + MINUTOS_DIA);
  assert.ok(tieneConchabo(m));
  alto(m);
  assert.ok(!opciones(m).includes('ir'), 'con conchabo no se pide nada');

  m.sueltos.conchabo = null;
  alto(m);
  assert.ok(pedidoCruce(m, { tipo: 'cruce', que: 'negarse' }));
  assert.ok(m.cabildo.preso);
});

test('fuera de 1876 a 1880 no hay quien pida trabajo, nadie pide trabajo', () => {
  for (const t of [hora(1875, 6), hora(1882, 6)]) {
    const m = en(t, 3);
    m.sueltos.avisado = true;
    alto(m);
    assert.ok(!opciones(m).includes('ir'));
  }
});

// ---------- Cuatrerear ----------
test('cuatrerear: de noche, con alambre se saca; sin alambre, se avisa', () => {
  const m = en(hora(1877, 6, 12));
  let id = junto(m, 4);
  assert.ok(!pide(m, 'voy', id), 'de día no');
  m.minuto = hora(1877, 6, 22);
  id = junto(m, 4);
  assert.ok(pide(m, 'negar', id));
  assert.deepEqual(figurantesSueltos(m).filter((f) => f.id.startsWith('sueltos:salida')), []);
  assert.ok(pide(m, 'voy', id));
  assert.equal(m.sueltos.salida?.quien, id);
  assert.ok(!cuatrerear(m, () => false));
  assert.ok(m.sueltos.salida, 'sin hilo se sigue buscando');
  poner(m, { x: rancherios()[0]!.x + 400, y: rancherios()[0]!.y + 400 });
  assert.notEqual(accionSueltos(m)?.tipo, 'gesta', 'sin hilo a mano, el botón queda libre');
  anioDelMapa(1877);
  const hilo = cercanos(rancherios()[0]!, 2600, ['alambre', 'alambreV']).find((o) => Math.hypot(o.x - rancherios()[0]!.x, o.y - rancherios()[0]!.y) > CUATRERO.lejos + 20)!;
  poner(m, { x: hilo.x + 8, y: hilo.y + 8 });
  assert.equal(accionSueltos(m)?.tipo, 'gesta');
  assert.ok(figurantesSueltos(m).some((f) => f.id === `sueltos:salida:${id}`));
  m.vacas = [];
  // Con el alambre de verdad: la tenaza la lleva el otro.
  assert.ok(!m.jugador.bolsa.some((b) => b.articulo === 'tenaza'));
  assert.ok(cuatrerear(m));
  assert.equal(m.alambre.cortes.length, 1);
  assert.equal(m.sueltos.salida, null);
  assert.equal(m.jugador.bolsa.find((b) => b.articulo === 'carneCruda')?.cantidad, CUATRERO.carne);
  assert.ok(m.sueltos.trato['rancherio-0']! > 0);

  // Que alguna vez se oiga, y que cueste.
  let oido = false;
  for (let semilla = 1; semilla < 60 && !oido; semilla++) {
    const q = en(hora(1877, 6, 22), 0, semilla);
    q.sueltos.salida = { quien: id, hasta: q.minuto + 100 };
    cuatrerear(q, () => true);
    oido = q.buscado >= CUATRERO.buscado && q.fama < 0;
  }
  assert.ok(oido);
  const t = en(hora(1877, 6, 22));
  t.sueltos.salida = { quien: id, hasta: t.minuto + 100 };
  correr(t, 0.1);
  t.minuto += 200;
  correrSueltos(t, t.minuto - 1);
  assert.equal(t.sueltos.salida, null);
});

test('avisarle a la partida no se olvida', () => {
  const m = en(hora(1877, 6, 22));
  const id = junto(m, 2);
  assert.ok(pide(m, 'soplar', id));
  assert.deepEqual(m.sueltos.delatados, ['rancherio-0']);
  junto(m, 2);
  assert.ok(!pide(m, 'plata', id));
});

// ---------- Guardado y arte ----------
test('guardado ida y vuelta, y con datos rotos', () => {
  const m = en(hora(1877, 6, 22));
  m.sueltos = { version: 1, conchabo: { hasta: m.minuto + 500, patron: 'la yerra' }, avisado: true, trato: { 'rancherio-0': 12 }, dados: { 'rancherio-0:4': 2 }, delatados: ['rancherio-3'], salida: { quien: 'rancherio-0:4', hasta: m.minuto + 200 } };
  assert.deepEqual(deTexto(aTexto(m)!)!.sueltos, m.sueltos);
  const roto = { ...JSON.parse(aTexto(m)!), sueltos: { conchabo: { hasta: 'x', patron: 3 }, avisado: 'si', trato: { 'rancherio-0': 1e9, __proto__: 4 }, dados: 7, delatados: ['nadie', 5], salida: { quien: 'rancherio-99:99', hasta: 1e99 } } };
  assert.deepEqual(validarMundo(roto)!.sueltos, { version: 1, conchabo: null, avisado: false, trato: {}, dados: {}, delatados: [], salida: null });
  for (const basura of [null, 4, 'x', []]) assert.equal(validarMundo({ ...JSON.parse(aTexto(m)!), sueltos: basura })!.sueltos.salida, null);
  assert.equal(sueltoDe('rancherio-0:99'), null);
  assert.equal(sueltoDe('rancherio-00:1'), null);
});

test('todo cuadro usado está en el atlas', () => {
  const atlas = JSON.parse(readFileSync(new URL('../public/arte/objetos.json', import.meta.url), 'utf8')).frames as object;
  assert.ok(DESDE.rancherios > 0);
  for (let k = 0; k < RANCHERIO.cuantos; k++)
    for (const u of cosasDe(en(hora(1884, 1), k), k))
      for (const c of u.cuadros ? Array.from({ length: u.cuadros }, (_, i) => `${u.cuadro}-${i}`) : [u.cuadro]) assert.ok(c in atlas || dibujarAnimal(c, 0), c);
});
