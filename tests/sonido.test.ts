import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLAVE_AJUSTES, ajustes, cambiarAjuste, leerAjustes, olvidarAjustes, porDefecto, ponerAjustes, validarAjustes } from '../src/plataforma/ajustes.ts';
import { AMBIENTES, FRECUENCIA, NIVEL, SONIDOS, nivel, sintetizar, sintetizarAmbiente, type Ambiente, type Id } from '../src/plataforma/banco.ts';
import { Cupo, VOCES, arrancarSonido, curvaTope, encendido, estadoDelSonido, muestra, sonar, ambientar, pausarSonido } from '../src/plataforma/sonido.ts';
import { elegir, panelDePausa, type Contexto } from '../src/escenas/paneles-pausa.ts';
import { Oido, aguaCerca, deMesa, dePedido, deTrabajo, entornoDe, lejos, mezclaDe, pasoDe, ratosDe, tocaCampana, type Entorno } from '../src/escenas/sonidos.ts';
import { montado } from '../src/sim/caballos.ts';
import { nuevo } from './util.ts';

const IDS = Object.keys(SONIDOS) as Id[];
const dia: Entorno = { hora: 12, luz: 1, estacion: 'primavera', clima: 'despejado', lluvia: 0, mojado: 0, fuerza: 0.2, rafaga: 0, adentro: false, ciudad: 0, arroyo: null, olas: null, fuego: null };
const noche: Entorno = { ...dia, hora: 23, luz: 0 };

// ───────── La síntesis ─────────

test('cada sonido empieza y termina en cero, no satura, no tiene continua y los de un grupo quedan parejos', () => {
  for (const id of IDS) for (let toma = 0; toma < SONIDOS[id].tomas; toma++) {
    const x = sintetizar(id, toma);
    let pico = 0, suma = 0;
    for (const v of x) { pico = Math.max(pico, Math.abs(v)); suma += v; }
    assert.ok(x.every(Number.isFinite), id);
    assert.ok(Math.abs(x[0]!) < 0.01 && Math.abs(x.at(-1)!) < 0.001, `${id} hace clic`);
    assert.ok(pico > 0.2 && pico < 0.89, `${id} pico ${pico}`);
    assert.ok(Math.abs(suma / x.length) < 0.005, `${id} continua`);
    assert.ok(Math.abs(nivel(x) / NIVEL - 1) < 0.1, `${id} nivel ${nivel(x)}`);
    assert.ok(x.length / FRECUENCIA < 5.5, `${id} largo`);
  }
});

test('los ambientes dan la vuelta sin salto', () => {
  for (const id of Object.keys(AMBIENTES) as Ambiente[]) {
    const x = sintetizarAmbiente(id);
    let salto = 0, pico = 0;
    for (let i = 1; i < x.length; i++) { salto = Math.max(salto, Math.abs(x[i]! - x[i - 1]!)); pico = Math.max(pico, Math.abs(x[i]!)); }
    assert.ok(Math.abs(x[0]! - x.at(-1)!) <= salto, `${id} costura`);
    assert.ok(pico < 0.89, id);
  }
});

test('el tope no deja pasar de -1 dB ni con muchos a la vez', () => {
  const c = curvaTope();
  assert.ok(Math.max(...c) < 10 ** (-1 / 20));
  assert.equal(c[(c.length - 1) / 2], 0);
});

test('hay un tope de voces, se corta lo menos importante y nada se repite enseguida', () => {
  const q = new Cupo();
  assert.ok(q.pide('boton', 0, 1));
  assert.equal(q.pide('boton', 0.01, 1), null);
  q.vaciar();
  let cortadas = 0;
  // De importancia 1, cada uno distinto para que no los frene la repetición.
  const chicos = IDS.filter((i) => SONIDOS[i].p === 1);
  for (let i = 0; i < VOCES; i++) q.pide(chicos[i]!, 0, 10)!.cortar = () => { cortadas++; };
  assert.equal(q.voces.length, VOCES);
  assert.ok(q.pide('trueno', 0, 3), 'lo importante entra');
  assert.deepEqual([q.voces.length, cortadas], [VOCES, 1]);
  q.vaciar();
  for (const id of IDS.filter((i) => SONIDOS[i].p > 1).slice(0, VOCES)) q.pide(id, 0, 10);
  assert.equal(q.voces.length, VOCES);
  assert.equal(q.pide('pasoPasto', 5, 1), null, 'lo chico no saca a lo grande');
  assert.ok(q.pide('pasoPasto', 20, 1), 'las que terminaron dejan lugar');
});

test('sin audio en el navegador no pasa nada', () => {
  assert.doesNotThrow(() => { arrancarSonido(); sonar('boton'); ambientar({ viento: { vol: 1, pan: 0 } }); muestra('ambiente'); pausarSonido(true); });
  assert.deepEqual(estadoDelSonido(), { estado: 'sin', sonando: 0 });
});

// ───────── Qué suena cuándo ─────────

test('de noche hay grillos, en verano chicharras, y con lluvia se callan los dos', () => {
  assert.equal(mezclaDe(dia).grillos.vol, 0);
  assert.ok(mezclaDe(noche).grillos.vol > 0.5);
  assert.ok(mezclaDe({ ...noche, estacion: 'invierno' }).grillos.vol < mezclaDe(noche).grillos.vol);
  assert.equal(mezclaDe(dia).chicharras.vol, 0);
  assert.ok(mezclaDe({ ...dia, estacion: 'verano' }).chicharras.vol > 0);
  const llueve = { lluvia: 0.6, clima: 'lluvia' as const };
  assert.equal(mezclaDe({ ...noche, ...llueve }).grillos.vol, 0);
  assert.equal(mezclaDe({ ...dia, estacion: 'verano', ...llueve }).chicharras.vol, 0);
});

test('la lluvia suena distinta afuera y bajo techo', () => {
  const afuera = mezclaDe({ ...dia, lluvia: 0.6 }), adentro = mezclaDe({ ...dia, lluvia: 0.6, adentro: true });
  assert.deepEqual([afuera.lluviaPasto.vol, afuera.lluviaTecho.vol], [0.6, 0]);
  assert.ok(adentro.lluviaTecho.vol === 0.6 && adentro.lluviaPasto.vol < 0.2);
  assert.ok(adentro.viento.vol < afuera.viento.vol);
});

test('el viento crece con las ráfagas y abre el filtro', () => {
  const a = mezclaDe(dia).viento, b = mezclaDe({ ...dia, fuerza: -0.8, rafaga: 1 }).viento;
  assert.ok(b.vol > a.vol && b.corte! > a.corte!);
});

test('ciudad, trinos y ranas, cada cosa a su hora', () => {
  assert.equal(mezclaDe(dia).murmullo.vol, 0);
  assert.ok(mezclaDe({ ...dia, ciudad: 1 }).murmullo.vol > 0.5);
  assert.equal(mezclaDe({ ...noche, ciudad: 1 }).murmullo.vol, 0);
  assert.deepEqual(ratosDe({ ...dia, hora: 7 }).map((r) => r.id), ['trino']);
  assert.deepEqual(ratosDe(dia), []);
  assert.deepEqual(ratosDe({ ...noche, arroyo: { vol: 0.6, pan: 0 } }).map((r) => r.id), ['rana']);
  assert.deepEqual(ratosDe(noche), []);
});

test('la campana toca al alba, al mediodía y a la oración, una vez', () => {
  assert.equal(tocaCampana(12 * 60 - 1, 12 * 60), true);
  assert.equal(tocaCampana(12 * 60, 12 * 60 + 1), false);
  assert.equal(tocaCampana(1440 * 3 + 359, 1440 * 3 + 361), true);
  assert.equal(tocaCampana(600, 1400), false, 'un salto de horas no es un toque');
});

test('más lejos, más bajo y más hacia su lado', () => {
  const yo = { x: 1000, y: 1000 };
  const aca = lejos(yo, yo), cerca = lejos({ x: 1060, y: 940 }, yo), lejisimos = lejos({ x: 1300, y: 700 }, yo), afuera = lejos({ x: 3000, y: 0 }, yo);
  assert.deepEqual(aca, { vol: 1, pan: 0 });
  assert.ok(cerca.vol > lejisimos.vol && cerca.pan > 0 && lejisimos.pan > cerca.pan);
  assert.equal(afuera.vol, 0);
  assert.ok(lejos({ x: 900, y: 1100 }, yo).pan < 0);
});

test('el agua se oye más cuanto más cerca, del lado en que está', () => {
  // Una orilla derecha en x = 300: el agua queda hacia +x, que en pantalla es abajo a la derecha.
  const orilla = (x: number): number => 300 - x;
  const a = aguaCerca({ x: 250, y: 0 }, orilla)!, b = aguaCerca({ x: 40, y: 0 }, orilla)!;
  assert.ok(a.vol > b.vol && b.vol > 0 && a.pan > 0);
  assert.equal(aguaCerca({ x: -900, y: 0 }, orilla), null);
});

test('cada suelo tiene su paso', () => {
  assert.equal(pasoDe('pasto', {}), 'pasoPasto');
  assert.equal(pasoDe('camino', {}), 'pasoTierra');
  assert.equal(pasoDe('paso', {}), 'pasoAgua');
  assert.equal(pasoDe('agua', { muelle: true }), 'pasoMadera');
  assert.equal(pasoDe('camino', { ciudad: true }), 'pasoPiedra');
  assert.equal(pasoDe('pasto', { ciudad: true, plaza: true }), 'pasoTierra');
  assert.equal(pasoDe('pasto', { adentro: true }), 'pasoTierra');
});

test('pedidos, mesa y trabajos tienen su sonido', () => {
  assert.equal(dePedido({ tipo: 'comer', bulto: 0 }), 'comer');
  assert.equal(dePedido({ tipo: 'mate', que: 'cebar' }), 'mate');
  assert.equal(dePedido({ tipo: 'rumbo', sitio: null }), null);
  assert.equal(deMesa({ de: 'truco', que: { tipo: 'reparte', mano: 0, muestra: 0 } }), 'repartir');
  assert.equal(deMesa({ de: 'conga', que: { tipo: 'tira', silla: 1, naipe: 3 } }), 'naipe');
  assert.equal(deMesa({ de: 'taba', que: { tipo: 'cae', silla: 0, cara: 'suerte' } }), 'taba');
  assert.equal(deMesa({ de: 'mesa', que: { tipo: 'paga', cuanto: 2 } }), null);
  assert.equal(deTrabajo({ tipo: 'trabajar', tarea: 'piedra', id: 1, avance: 0 }, nuevo())?.id, 'pico');
  assert.equal(deTrabajo({ tipo: 'trabajar', tarea: 'talar', id: 1, avance: 0 }, nuevo()), null);
});

function oir() {
  const sonados: Id[] = [];
  const oido = new Oido({ sonar: (id) => sonados.push(id), ambientar: () => {} }, () => 0.5);
  return { oido, sonados };
}
const NADA = { fuegos: [], rayos: 0 };

test('los pasos van al compás de los pies que se dibujan', () => {
  const m = nuevo(), { oido, sonados } = oir();
  m.vacas = []; m.bichos = []; m.peones = [];
  const cuadro = (paso: 0 | 1 | 2): void => { m.jugador.mirada = { ...m.jugador.mirada, paso }; oido.cuadro(m, 16, 0, NADA); };
  for (const p of [0, 0, 1, 1, 1, 0, 0, 2, 2, 0] as const) cuadro(p);
  assert.equal(sonados.filter((s) => s.startsWith('paso')).length, 2);
});

test('abrir una partida no suena; cobrar y pagar sí', () => {
  const m = nuevo(), { oido, sonados } = oir();
  oido.cuadro(m, 0, 0, NADA);
  assert.deepEqual(sonados, []);
  m.jugador.plata += 5;
  oido.cuadro(m, 16, 0, NADA);
  m.jugador.plata -= 2;
  oido.pedido(m, { tipo: 'comprar', articulo: 'yerba' }, true);
  assert.deepEqual(sonados, ['cobrar', 'pagar']);
});

test('lo que avisa el mundo suena, y lo de muy lejos no', () => {
  const m = nuevo(), { oido, sonados } = oir(), yo = m.jugador.pos;
  assert.equal(montado(m), null);
  oido.avisos(m, [
    { tipo: 'disparo', desde: yo, hasta: yo, acerto: false }, { tipo: 'tiro', que: 'flecha', desde: yo, hasta: yo }, { tipo: 'golpe', donde: yo },
    { tipo: 'cayo', objeto: 1 }, { tipo: 'herida' }, { tipo: 'murio' }, { tipo: 'ladrido', donde: { x: yo.x + 5000, y: yo.y } },
  ]);
  assert.deepEqual(sonados, ['trabuco', 'arco', 'facon', 'arbol', 'herida', 'muerte']);
  sonados.length = 0;
  oido.accion(m, { tipo: 'trabajar', tarea: 'talar', id: 1, avance: 0 }, true, 16);
  oido.avisos(m, [{ tipo: 'golpe', donde: yo }]);
  assert.deepEqual(sonados, ['hacha']);
});

test('el trueno llega un rato después del relámpago', () => {
  const m = nuevo(), { oido, sonados } = oir();
  m.vacas = []; m.bichos = [];
  oido.cuadro(m, 16, 0, NADA);
  oido.cuadro(m, 16, 0, { fuegos: [], rayos: 1 });
  assert.ok(!sonados.includes('trueno'));
  for (let i = 0; i < 200; i++) oido.cuadro(m, 16, 0, { fuegos: [], rayos: 1 });
  assert.equal(sonados.filter((s) => s === 'trueno').length, 1);
});

test('el entorno sale del Mundo sin tocarlo', () => {
  const m = nuevo(), antes = structuredClone(m);
  const e = entornoDe(m, [{ x: m.jugador.pos.x + 30, y: m.jugador.pos.y }]);
  assert.ok(e.fuego!.vol > 0.5);
  assert.equal(e.ciudad, 0);
  assert.deepEqual(m, antes);
});

// ───────── Los ajustes ─────────

const c = (a = porDefecto()): Contexto => ({ dedo: false, ajustes: a, tamanos: ['normal'] });

test('de fábrica el sonido está prendido en 4, y lo raro vuelve ahí', () => {
  const d = porDefecto();
  assert.deepEqual([d.sonido, d.volGeneral, d.volAmbiente, d.volEfectos], ['si', '4', '4', '4']);
  assert.deepEqual(validarAjustes({ sonido: 'fuerte', volGeneral: '9', volAmbiente: 3, volEfectos: '-1' }), d);
  assert.equal(leerAjustes('{"volGeneral":"0"}').volGeneral, '0');
  assert.equal(encendido(d), true);
  assert.equal(encendido({ ...d, sonido: 'no' }), false);
  assert.equal(encendido({ ...d, volGeneral: '0' }), false);
});

test('la sección Sonido dibuja los escalones y al mover uno se oye la muestra', () => {
  const p = panelDePausa({ v: 'seccion', seccion: 'sonido' }, 'pausa', c());
  assert.deepEqual(p.lista.map((o) => o.rotulo), ['Sonido', 'General', 'Ambiente', 'Efectos']);
  assert.deepEqual(p.lista[1]!.escalones, { van: 4, de: 5 });
  assert.equal(p.lista[0]!.escalones, undefined);
  const vista = { v: 'seccion', seccion: 'sonido' } as const;
  assert.equal(elegir(vista, 'pausa', 'op:volAmbiente', c()).muestra, 'ambiente');
  assert.equal(elegir(vista, 'pausa', 'op:volEfectos', c()).muestra, 'efectos');
  assert.equal(elegir(vista, 'pausa', 'op:letra', c()).muestra, undefined);
  // Tocando se da la vuelta, así el dedo llega a todos; con las flechas se frena en la punta.
  const lleno = c({ ...porDefecto(), volGeneral: '5' });
  assert.equal(elegir(vista, 'pausa', 'op:volGeneral', lleno).ajustes!.volGeneral, '0');
  assert.equal(elegir(vista, 'pausa', 'op:volGeneral', lleno, 1, true).ajustes!.volGeneral, '5');
  assert.equal(elegir(vista, 'pausa', 'op:volGeneral', lleno, -1, true).ajustes!.volGeneral, '4');
});

test('el apagado queda guardado', () => {
  const guardado = new Map<string, string>(), antes = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => void guardado.set(k, v) } });
  try {
    olvidarAjustes();
    cambiarAjuste('sonido', 'no');
    assert.match(guardado.get(CLAVE_AJUSTES)!, /"sonido":"no"/);
    olvidarAjustes();
    assert.equal(ajustes().sonido, 'no');
    assert.equal(encendido(), false);
  } finally {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: antes });
    olvidarAjustes();
    ponerAjustes(porDefecto());
  }
});
