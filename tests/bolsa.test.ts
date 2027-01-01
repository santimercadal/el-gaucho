/** La bolsa, la maleta y las alforjas: acomodar, pasar de un lado a otro y no perder ni duplicar nada. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { armar, type Estado } from '../src/escenas/paneles.ts';
import { responder, type Respuesta } from '../src/escenas/elegir.ts';
import { casilleros } from '../src/sim/acomodo.ts';
import { agregar, dar, enLugares, lugaresBolsa, mover, ordenar, pesoDe, type Lado } from '../src/sim/bolsa.ts';
import { correrCaballos, kilosCaballo, lugaresCaballo, sumarCaballo, tirarAlforjas } from '../src/sim/caballos.ts';
import { surtirCasas } from '../src/sim/casas.ts';
import { aTexto, deTexto, validarMundo } from '../src/sim/guardado.ts';
import { heredar, pedir } from '../src/sim/mundo.ts';
import { ALFORJAS, CABALLO, CASA, MALETA, PRECIOS, TOPES } from '../src/sim/numeros.ts';
import { CASAS } from '../src/sim/mapa.ts';
import type { Articulo, Bulto, Caballo, Donde, Monton, Mundo } from '../src/sim/tipos.ts';
import { carteles, despejar, nuevo, poner } from './util.ts';
import { avisosDe } from '../src/sim/mundo.ts';

const b = (articulo: Articulo, cantidad = 1, lugar?: number, calidad = 1): Bulto => ({ articulo, cantidad, nacio: 0, calidad, ...(lugar === undefined ? {} : { lugar }) });
const en = (lista: readonly Bulto[], lugares = TOPES.bultos): (string | null)[] => enLugares(lista, lugares).map((q) => (q ? `${q.articulo}:${q.cantidad}` : null));
const lado = (lista: Bulto[], lugares = 6, kilos = Infinity): Lado => ({ lista, lugares, kilos, admite: () => true });
const dicho = (m: Mundo): string => carteles(avisosDe(m));

/** Con un caballo ensillado al lado, un arcón propio y una pila de cueros a mano. */
function armado(): { m: Mundo; c: Caballo; arcon: Monton; pila: Monton } {
  const m = nuevo();
  despejar(m);
  m.vacas = [];
  m.caballos = [];
  m.montones = [];
  m.jugador.bolsa = [];
  const c = sumarCaballo(m, { pos: { x: m.jugador.pos.x + 12, y: m.jugador.pos.y }, semilla: 0.4, recado: true })!;
  poner(m, { x: c.pos.x - 12, y: c.pos.y });
  const monton = (clase: Monton['clase']): Monton => {
    const q: Monton = { id: m.serie++, clase, pos: { ...m.jugador.pos }, bolsa: [], plata: 0, obra: null, casa: null, desde: m.minuto };
    m.montones.push(q);
    return q;
  };
  return { m, c, arcon: monton('suelo'), pila: monton('pila') };
}

// ---------- Acomodar ----------
test('mover a un casillero vacío guarda el lugar y no corre a los demás', () => {
  const l = lado([b('facon', 1, 0), b('lazo', 1, 1), b('paja', 3, 2)]);
  assert.equal(mover(l, 1, l, 5), 1);
  assert.deepEqual(en(l.lista, 6), ['facon:1', null, 'paja:3', null, null, 'lazo:1']);
});

test('partir una pila, al casillero que se diga o al primero libre', () => {
  const l = lado([b('paja', 10, 0)]);
  assert.equal(mover(l, 0, l, 4, 3), 3);
  assert.equal(mover(l, 0, l, undefined, 2), 2);
  assert.deepEqual(en(l.lista, 6), ['paja:5', 'paja:2', null, null, 'paja:3', null]);
  // Ni de más, ni de menos, ni fuera de la bolsa: no cambia nada.
  const antes = structuredClone(l.lista);
  for (const [desde, hasta, cuanto] of [[0, 3, 0], [0, 3, 6], [0, 3, -1], [0, 3, 1.5], [0, 6, 1], [0, -1, 1], [0, 2.5, 1], [3, 2, 1], [0, 0, 1], [0, undefined, 5]] as const)
    assert.equal(mover(l, desde, l, hasta, cuanto), 0, `${desde} ${hasta} ${cuanto}`);
  assert.deepEqual(l.lista, antes);
});

test('juntar dos iguales respeta el tope; las cosas distintas se cambian de lugar', () => {
  const l = lado([b('vela', 60, 0), b('vela', 60, 1), b('facon', 1, 2), b('cuero', 1, 3, 0.5), b('cuero', 1, 4, 0.9)]);
  assert.equal(mover(l, 0, l, 1), TOPES.cantidad - 60);
  assert.deepEqual(en(l.lista, 6).slice(0, 2), ['vela:21', 'vela:99']);
  assert.equal(mover(l, 2, l, 0), 1);
  assert.deepEqual(en(l.lista, 6).slice(0, 3), ['facon:1', 'vela:99', 'vela:21']);
  // Dos cueros de distinta calidad no son iguales: se cambian.
  mover(l, 3, l, 4);
  assert.equal(enLugares(l.lista, 6)[3]!.calidad, 0.9);
  // Media pila sobre otra cosa no se puede.
  assert.equal(mover(l, 1, l, 0, 5), 0);
});

test('la carne de distinto día no se junta', () => {
  const l = lado([b('carneCruda', 1, 0), { ...b('carneCruda', 1, 1), nacio: 50 }]);
  mover(l, 0, l, 1);
  assert.equal(l.lista.length, 2);
});

test('ordenar junta las pilas y deja todo seguido, sin perder nada', () => {
  const lista = [b('vela', 50, 7), b('paja', 2, 20), b('vela', 80, 3), b('facon', 1, 11), b('paja', 1, 0)];
  ordenar(lista);
  assert.deepEqual(en(lista, 6), ['facon:1', 'paja:3', 'vela:99', 'vela:31', null, null]);
});

test('agregar pone lo nuevo en el primer hueco y no mueve lo demás', () => {
  const lista = [b('facon', 1, 0), b('lazo', 1, 2)];
  agregar(lista, b('paja', 1));
  agregar(lista, b('vara', 1));
  assert.deepEqual(en(lista, 4), ['facon:1', 'paja:1', 'lazo:1', 'vara:1']);
});

// ---------- De un lado a otro ----------
test('bolsa, caballo, arcón y pila con las mismas funciones, eligiendo el lugar', () => {
  const { m, c, arcon, pila } = armado();
  m.jugador.bolsa = [b('paja', 8, 0), b('cuero', 2, 1)];
  const a: Donde = { monton: arcon.id }, k: Donde = { caballo: c.id };
  assert.ok(pedir(m, { tipo: 'mover', de: 'bolsa', desde: 0, a: k, hasta: 5 }));
  assert.deepEqual(casilleros(m, k)![5]?.cantidad, 8);
  assert.ok(pedir(m, { tipo: 'mover', de: k, desde: 5, a, hasta: 2, cantidad: 3 }));
  assert.ok(pedir(m, { tipo: 'mover', de: 'bolsa', desde: 1, a: { monton: pila.id } }));
  assert.equal(pila.bolsa[0]!.cantidad, 2);
  assert.ok(pedir(m, { tipo: 'mover', de: a, desde: 2, a: 'bolsa', hasta: 9 }));
  assert.equal(casilleros(m, 'bolsa')![9]?.cantidad, 3);
  assert.equal(c.carga[0]!.cantidad, 5);
  assert.ok(pedir(m, { tipo: 'ordenar', donde: 'bolsa' }));
  assert.equal(casilleros(m, 'bolsa')![0]?.articulo, 'paja');
});

test('lo que no va, no va: recado al caballo, paja a la pila, peso de más y lejos', () => {
  const { m, c, pila } = armado();
  const k: Donde = { caballo: c.id };
  m.jugador.bolsa = [b('recado', 1, 0), b('paja', 1, 1), b('damajuana', 3, 2)];
  assert.ok(!pedir(m, { tipo: 'mover', de: 'bolsa', desde: 0, a: k }));
  assert.match(dicho(m), /recado va puesto/);
  assert.ok(!pedir(m, { tipo: 'mover', de: 'bolsa', desde: 1, a: { monton: pila.id } }));
  assert.ok(pedir(m, { tipo: 'mover', de: 'bolsa', desde: 2, a: k }));
  // 40 kg: entran dos damajuanas de 20 y la tercera queda.
  assert.equal(pesoDe(c.carga), 40);
  assert.equal(casilleros(m, 'bolsa')![2]?.cantidad, 1);
  assert.ok(!pedir(m, { tipo: 'mover', de: 'bolsa', desde: 1, a: k }));
  poner(m, { x: c.pos.x + 300, y: c.pos.y });
  assert.equal(casilleros(m, k), null);
  assert.ok(!pedir(m, { tipo: 'mover', de: k, desde: 0, a: 'bolsa' }));
  assert.equal(pesoDe(c.carga), 40);
});

test('cambiar entre dos lados respeta lo que cada uno recibe y aguanta', () => {
  const { m, c } = armado();
  m.jugador.bolsa = [b('damajuana', 2, 0)];
  c.carga = [b('recado', 1, 0), b('paja', 1, 1)];
  const k: Donde = { caballo: c.id };
  // El recado que ya estaba (partida vieja) no vuelve a la carga, y 40 kg de vino entran justo en su lugar.
  assert.ok(pedir(m, { tipo: 'mover', de: 'bolsa', desde: 0, a: k, hasta: 1 }) === false);
  c.carga = [b('paja', 1, 1)];
  assert.ok(pedir(m, { tipo: 'mover', de: 'bolsa', desde: 0, a: k, hasta: 1 }));
  assert.equal(c.carga[0]!.articulo, 'damajuana');
  assert.equal(m.jugador.bolsa[0]!.articulo, 'paja');
});

test('de un arcón ajeno solo se saca, y sacar sigue siendo robar', () => {
  const m = nuevo();
  despejar(m);
  const casa = CASAS[0]!;
  poner(m, casa.arcon);
  surtirCasas(m);
  const q = m.montones.find((k) => k.casa === casa.id)!;
  m.casas[casa.id].alerta = m.minuto + 100;
  m.jugador.bolsa = [b('paja', 1, 0)];
  const d: Donde = { monton: q.id };
  assert.ok(!pedir(m, { tipo: 'mover', de: 'bolsa', desde: 0, a: d }));
  assert.ok(!pedir(m, { tipo: 'ordenar', donde: d }));
  assert.ok(!pedir(m, { tipo: 'mover', de: d, desde: 0, a: d, hasta: 9 }));
  const fama = m.fama;
  assert.ok(pedir(m, { tipo: 'mover', de: d, desde: 0, a: 'bolsa', cantidad: 1 }));
  assert.ok(m.fama < fama, 'se tiene que saber');
});

// ---------- Nunca se duplica ni se pierde ----------
/** Todo lo que hay, contando lo puesto. */
function inventario(m: Mundo): Record<string, number> {
  const r: Record<string, number> = {};
  const sumar = (k: string, n: number): void => { r[k] = (r[k] ?? 0) + n; };
  for (const q of [m.jugador.bolsa, m.ciudad.arcon, ...m.caballos.map((c) => c.carga), ...m.montones.map((x) => x.bolsa), ...m.tumbas.map((t) => t.bolsa)])
    for (const x of q) sumar(`${x.articulo}/${x.calidad}`, x.cantidad);
  if (m.jugador.maleta) sumar('maleta/1', 1);
  for (const c of m.caballos) { if (c.alforjas) sumar('alforjas/1', 1); if (c.recado) sumar('recado/1', 1); }
  return r;
}

test('miles de órdenes al azar, con guardado de por medio: el total no cambia nunca', () => {
  let { m } = armado();
  const c0 = m.caballos[0]!;
  const pila = m.montones[1]!;
  m.jugador.bolsa = [b('facon'), b('maleta', 2), b('alforjas'), b('recado'), b('paja', 99), b('paja', 40), b('cuero', 20, undefined, 0.5), b('vela', 99), b('vela', 70), b('damajuana', 3), b('lena', 9), b('alhaja', 5)];
  const ids = { caballo: c0.id, suelo: m.montones[0]!.id, pila: pila.id };
  const antes = inventario(m);
  let semilla = 12345;
  const azar = (n: number): number => { semilla = (semilla * 48271) % 2147483647; return semilla % n; };
  let hechas = 0;
  for (let i = 0; i < 6000; i++) {
    const donde: Donde[] = ['bolsa', { caballo: ids.caballo }, { monton: ids.suelo }, { monton: ids.pila }];
    const de = donde[azar(4)]!, a = azar(2) ? de : donde[azar(4)]!;
    const llenos = (casilleros(m, de) ?? []).flatMap((q, k) => (q ? [{ q, k }] : []));
    const uno = llenos.length ? llenos[azar(llenos.length)]! : null;
    const que = azar(12);
    let ok: boolean;
    if (que === 0) ok = pedir(m, { tipo: 'ordenar', donde: de });
    else if (que === 1) ok = pedir(m, { tipo: 'maleta', que: azar(2) ? 'ponerse' : 'sacarse' });
    else if (que === 2) ok = pedir(m, { tipo: 'caballo', caballo: ids.caballo, que: azar(2) ? 'alforjas' : 'sinAlforjas' });
    else if (que === 3) ok = pedir(m, { tipo: 'cargar', caballo: ids.caballo, bulto: azar(m.jugador.bolsa.length + 1) });
    else if (que === 4) ok = pedir(m, { tipo: 'descargar', caballo: ids.caballo, bulto: azar(15) });
    else ok = pedir(m, { tipo: 'mover', de, desde: uno?.k ?? azar(40), a, ...(azar(3) ? { hasta: azar(34) } : {}), ...(azar(3) ? {} : { cantidad: 1 + azar(uno?.q.cantidad ?? 5) }) });
    if (ok) hechas++;
    avisosDe(m);
    assert.deepEqual(inventario(m), antes, `orden ${i}`);
    const c = m.caballos[0]!;
    assert.ok(m.jugador.bolsa.length <= lugaresBolsa(m), 'la bolsa se pasó de lugares');
    assert.ok(c.carga.length <= lugaresCaballo(c) && pesoDe(c.carga) <= kilosCaballo(c) + 1e-6, 'el caballo se pasó');
    for (const lista of [m.jugador.bolsa, c.carga, ...m.montones.map((x) => x.bolsa)]) {
      assert.ok(lista.every((x) => x.cantidad >= 1 && x.cantidad <= TOPES.cantidad));
      const puestos = lista.flatMap((x) => (x.lugar === undefined ? [] : [x.lugar]));
      assert.equal(new Set(puestos).size, puestos.length, 'dos cosas en un casillero');
    }
    if (i % 500 === 499) {
      m = deTexto(aTexto(m)!)!;
      assert.deepEqual(inventario(m), antes, `después de guardar, orden ${i}`);
    }
  }
  assert.ok(hechas > 1500, `solo ${hechas} órdenes hicieron algo`);
});

// ---------- Maleta y alforjas ----------
test('la maleta suma lugares; vacía se saca, llena no y dice por qué', () => {
  const { m } = armado();
  assert.ok(!pedir(m, { tipo: 'maleta', que: 'ponerse' }));
  dar(m, 'maleta', 1);
  assert.ok(pedir(m, { tipo: 'maleta', que: 'ponerse' }));
  assert.equal(lugaresBolsa(m), TOPES.bultos + MALETA.lugares);
  assert.equal(m.jugador.bolsa.length, 0);
  assert.ok(pedir(m, { tipo: 'maleta', que: 'sacarse' }));
  assert.deepEqual(m.jugador.bolsa.map((q) => q.articulo), ['maleta']);
  pedir(m, { tipo: 'maleta', que: 'ponerse' });
  for (let i = 0; i < TOPES.bultos; i++) assert.ok(dar(m, 'cuero', 1, 0.5 + i / 100));
  avisosDe(m);
  // Con 24 adentro no queda dónde meter la propia maleta.
  assert.ok(!pedir(m, { tipo: 'maleta', que: 'sacarse' }));
  assert.match(dicho(m), /maleta va llena/);
  assert.ok(m.jugador.maleta && m.jugador.bolsa.length === TOPES.bultos);
  // Con lo de los últimos casilleros y lugar de sobra, al sacarla todo queda entre los 24.
  m.jugador.bolsa = [b('facon', 1, 30), b('lazo', 1, 31)];
  assert.ok(pedir(m, { tipo: 'maleta', que: 'sacarse' }));
  assert.ok(m.jugador.bolsa.every((q) => q.lugar! < TOPES.bultos));
});

test('las alforjas piden recado, suman lugares y kilos, y llenas no se sacan', () => {
  const { m, c } = armado();
  const que = (q: 'alforjas' | 'sinAlforjas' | 'desensillar' | 'ensillar'): boolean => pedir(m, { tipo: 'caballo', caballo: c.id, que: q });
  assert.ok(!que('alforjas'));
  dar(m, 'alforjas', 1);
  c.recado = false;
  assert.ok(!que('alforjas'));
  assert.match(dicho(m), /sobre el recado/);
  c.recado = true;
  assert.ok(que('alforjas'));
  assert.equal(lugaresCaballo(c), CABALLO.bultos + ALFORJAS.lugares);
  assert.equal(kilosCaballo(c), CABALLO.carga + ALFORJAS.kilos);
  assert.ok(!que('desensillar'));
  assert.ok(que('sinAlforjas') && que('alforjas'));
  // 60 kg: de más para el recado solo.
  m.jugador.bolsa = [b('damajuana', 3, 0)];
  assert.ok(pedir(m, { tipo: 'cargar', caballo: c.id, bulto: 0 }));
  assert.equal(pesoDe(c.carga), 60);
  avisosDe(m);
  assert.ok(!que('sinAlforjas'));
  assert.match(dicho(m), /Van llenas/);
  // Nueve bultos livianos tampoco entran sin ellas.
  c.carga = [];
  for (let i = 0; i < 9; i++) agregar(c.carga, b('cuero', 1, undefined, i / 10), lugaresCaballo(c));
  c.carga.forEach((q) => { q.articulo = 'vela'; });
  assert.ok(!que('sinAlforjas'));
  c.carga.pop();
  assert.ok(que('sinAlforjas'));
  assert.ok(c.carga.every((q) => q.lugar! < CABALLO.bultos));
  assert.equal(m.jugador.bolsa.filter((q) => q.articulo === 'alforjas').length, 1);
});

// ---------- El caballo que se va ----------
function conAlforjas(): { m: Mundo; c: Caballo } {
  const { m, c } = armado();
  m.montones = [];
  c.alforjas = true;
  c.carga = [b('facon', 1, 0), b('vela', 10, 12)];
  return { m, c };
}
const suelto = (m: Mundo): string[] => m.montones.flatMap((q) => q.bolsa.map((x) => `${x.articulo}:${x.cantidad}`)).sort();

test('robo de noche: se van con todo puesto, y se dice', () => {
  const { m, c } = conAlforjas();
  c.estado = 'queda';
  const total = m.caballos.length;
  // Lejos y solo, noche tras noche, hasta que se lo llevan.
  poner(m, { x: c.pos.x + 900, y: c.pos.y });
  let texto = '';
  for (let dia = 0; dia < 300 && m.caballos.length === total; dia++) {
    m.jugador.cuerpo = { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 };
    const antes = m.minuto;
    m.minuto += 1440;
    correrCaballos(m, antes);
    texto += carteles(avisosDe(m));
  }
  assert.equal(m.caballos.length, 0);
  assert.match(texto, /alforjas/);
});

test('venderlo o soltarlo pide sacar antes alforjas y recado', () => {
  const { m, c } = conAlforjas();
  c.carga = [];
  assert.ok(!pedir(m, { tipo: 'caballo', caballo: c.id, que: 'soltar' }));
  assert.equal(m.caballos.length, 1);
});

test('el que pasa a otras manos deja la carga y las alforjas en el suelo', () => {
  const { m, c } = conAlforjas();
  assert.ok(tirarAlforjas(m, c));
  assert.deepEqual(suelto(m), ['alforjas:1', 'facon:1', 'vela:10']);
  assert.ok(!c.alforjas && !c.carga.length);
  assert.ok(!tirarAlforjas(m, c));
});

test('se escapa o lo perdés al morir: las alforjas y lo que aguanta quedan donde estaba; en el rancho, siguen puestas', () => {
  const { m, c } = conAlforjas();
  c.carga.push(b('carneCruda', 2, 3), b('cuero', 1, 4));
  m.jugador.maleta = true;
  m.jugador.bolsa = [b('facon', 1, 0), b('galleta', 2, 1)];
  m.muerte = { causa: 'sed', minuto: m.minuto };
  heredar(m, 'Otra', m.aspecto);
  assert.equal(m.caballos.length, 0);
  assert.deepEqual(suelto(m), ['alforjas:1', 'facon:1', 'vela:10']);
  // La maleta quedó en el cuerpo, y quien hereda no la lleva puesta.
  assert.ok(!m.jugador.maleta);
  assert.deepEqual(m.tumbas.at(-1)!.bolsa.map((q) => q.articulo).sort(), ['facon', 'maleta']);
  // Y se puede levantar del cuerpo.
  const t = m.tumbas.at(-1)!;
  poner(m, t.pos);
  assert.ok(pedir(m, { tipo: 'llevar', tumba: m.tumbas.length - 1, que: 'todo' }));
  assert.equal(m.jugador.bolsa.filter((q) => q.articulo === 'maleta').length, 1);
});

test('las alforjas y el casillero de cada cosa se guardan y se leen con el caballo', () => {
  const { m } = conAlforjas();
  const otro = deTexto(aTexto(m)!)!;
  assert.equal(otro.caballos[0]!.alforjas, true);
  assert.equal(otro.caballos[0]!.carga.find((q) => q.articulo === 'vela')!.lugar, 12);
});

// ---------- Guardado ----------
test('una partida de la versión 8 abre igual: sin maleta ni alforjas y cada cosa en su orden', () => {
  const { m, c } = armado();
  m.jugador.bolsa = [b('facon'), b('paja', 5), b('vela', 2)];
  c.carga = [b('lena', 3)];
  const viejo = JSON.parse(JSON.stringify({ ...m, version: 8 })) as { jugador: Record<string, unknown>; caballos: Record<string, unknown>[] };
  delete viejo.jugador.maleta;
  delete viejo.caballos[0]!.alforjas;
  const n = validarMundo(viejo)!;
  assert.equal(n.jugador.maleta, false);
  assert.equal(n.caballos[0]!.alforjas, false);
  assert.deepEqual(n.jugador.bolsa.map((q) => [q.articulo, q.cantidad, q.lugar]), [['facon', 1, 0], ['paja', 5, 1], ['vela', 2, 2]]);
  assert.deepEqual(n.caballos[0]!.carga.map((q) => [q.articulo, q.lugar]), [['lena', 0]]);
  assert.match(aTexto(n)!, /"version":9/);
});

test('lo guardado a mano no rompe ni regala: lugares repetidos o de afuera, cantidades y alforjas sin recado', () => {
  const { m, c } = armado();
  m.jugador.bolsa = [b('paja', 5, 3), b('vela', 2, 3), b('facon', 1, 99), b('lazo', 1, -4), b('vara', 1000, 1), b('lena', -2, 2)];
  c.recado = false;
  c.alforjas = true;
  c.carga = [b('facon')];
  const n = validarMundo({ ...structuredClone(m), version: 9 })!;
  assert.deepEqual(n.jugador.bolsa.map((q) => q.articulo), ['paja', 'vela', 'facon', 'lazo']);
  const lugares = enLugares(n.jugador.bolsa, TOPES.bultos).filter(Boolean);
  assert.equal(lugares.length, 4);
  assert.ok(!n.caballos[0]!.alforjas && !n.caballos[0]!.carga.length);
  // Sin maleta no entran más de 24.
  const lleno = { ...structuredClone(m), version: 9, jugador: { ...m.jugador, maleta: false, bolsa: Array.from({ length: 40 }, (_, i) => b('vela', 1, i)) } };
  assert.equal(validarMundo(lleno)!.jugador.bolsa.length, TOPES.bultos);
  assert.equal(validarMundo({ ...lleno, jugador: { ...lleno.jugador, maleta: true } })!.jugador.bolsa.length, TOPES.bultos + MALETA.lugares);
});

// ---------- Conseguirlas y usarlas con la pantalla de hoy ----------
test('se fabrica la maleta, la pulpería vende las dos y en las casas aparecen', () => {
  const { m } = armado();
  m.jugador.bolsa = [b('suela'), b('cuerda', 2), b('facon')];
  assert.ok(pedir(m, { tipo: 'fabricar', que: 'maleta' }));
  assert.equal(m.jugador.bolsa.filter((q) => q.articulo === 'maleta').length, 1);
  assert.ok(PRECIOS.venta.maleta! > 0 && PRECIOS.venta.alforjas! > 0);
  const vistas = new Set<Articulo>();
  const casa = CASAS[0]!;
  poner(m, casa.arcon);
  for (let i = 0; i < 40; i++) {
    m.minuto += CASA.repone + 1;
    m.casas[casa.id].repuso = 1;
    poner(m, { x: casa.x, y: casa.y + 200 });
    surtirCasas(m);
    for (const q of m.montones.find((k) => k.casa === casa.id)!.bolsa) vistas.add(q.articulo);
  }
  assert.ok(vistas.has('maleta') && vistas.has('alforjas'), [...vistas].join());
});

test('con los paneles de hoy: ponerse y sacarse la maleta, poner y sacar las alforjas', () => {
  const { m, c } = armado();
  dar(m, 'maleta', 1);
  dar(m, 'alforjas', 1);
  const bolsa: Estado = { tipo: 'bolsa', elegido: 0, tirando: false, mensaje: '' };
  const apretar = (e: Estado, id: string): Respuesta => {
    assert.ok(armar(m, e).pie.some((o) => o.id === id && o.activo !== false), `falta el botón ${id}`);
    const r = responder(m, e, id)!;
    assert.ok(r.a === 'pedir');
    return r.luego(pedir(m, r.pedido), dicho(m));
  };
  apretar(bolsa, 'ponerse-maleta');
  assert.ok(m.jugador.maleta);
  assert.equal(armar(m, bolsa).casillas, TOPES.bultos + MALETA.lugares + 1);
  const ficha: Estado = { tipo: 'caballo', caballo: c.id, vista: 'caballo', lado: 'cargar', soltando: false, mensaje: '' };
  apretar(ficha, 'alforjas');
  assert.ok(c.alforjas);
  apretar(ficha, 'sinAlforjas');
  assert.ok(!c.alforjas);
  apretar(bolsa, 'sacar-maleta');
  assert.ok(!m.jugador.maleta);
});
