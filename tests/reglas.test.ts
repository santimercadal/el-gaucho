/** Cada regla del plano de la etapa 2, con al menos un caso. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ASPECTO_INICIAL } from '../src/arte/personaje.ts';
import { CARNEADA, INICIO, OBJETOS, PASO, PUESTOS, libre } from '../src/sim/mapa.ts';
import { accionPosible, avanzar, crearMundo, fecha, heredar, mojado, pasada, pedir, peso, precios } from '../src/sim/mundo.ts';
import { PAJONALES } from '../src/sim/lugares.ts';
import { tapado, ve } from '../src/sim/peones.ts';
import { MINUTOS_DIA } from '../src/sim/tiempo.ts';
import type { Mundo } from '../src/sim/tipos.ts';
import { APRETAR, QUIETO, carteles, correr, despejar, hay, nuevo, poner, tocar } from './util.ts';

const FOGON = { x: 300, y: 320 };
const LEJOS = { x: 700, y: 400 };
const vacio = (semilla = 1): Mundo => { const m = nuevo(semilla); despejar(m); return m; };
const bulto = (m: Mundo, a: string): number => m.jugador.bolsa.findIndex((b) => b.articulo === a);
const hora = (m: Mundo, dia: number, h: number): void => { m.minuto = dia * MINUTOS_DIA + h * 60; };

test('partida nueva: 1/3/1797 a las 7 con lo puesto', () => {
  const m = nuevo();
  assert.deepEqual([fecha(m).anio, fecha(m).mes, fecha(m).hora, fecha(m).dia], [1797, 2, 7, 1]);
  assert.deepEqual(m.jugador.bolsa.map((b) => b.articulo), ['facon', 'lazo', 'chifle', 'galleta']);
  assert.equal(m.jugador.chifle, 4);
  assert.deepEqual(m.jugador.pos, INICIO);
  assert.equal(m.vacas.length, 8);
  assert.equal(OBJETOS.filter((o) => o.tipo === 'vaca').length, 0);
  assert.equal(m.vacas.filter((v) => !v.conDueno).length, 5);
  assert.equal(crearMundo(1, 'X', { ...ASPECTO_INICIAL, sombrero: 0 }).jugador.ropa.sombrero.donde, 'perdida');
});

test('dt con tope, y nada con basura', () => {
  const m = vacio();
  const antes = m.minuto;
  avanzar(m, QUIETO, 100);
  assert.ok(m.minuto - antes <= 0.121);
  const fijo = m.minuto;
  for (const dt of [NaN, -1, 0]) avanzar(m, QUIETO, dt);
  avanzar(m, { dir: { x: NaN, y: Infinity }, accion: false, agachado: false }, 0.05);
  assert.ok(Number.isFinite(m.jugador.pos.x) && m.minuto > fijo);
});

test('necesidades: ritmos, sed de verano y avisos', () => {
  const m = vacio();
  poner(m, FOGON);
  const a = correr(m, 60);
  const c = m.jugador.cuerpo;
  assert.ok(Math.abs(c.comida - (100 - 6000 / 900)) < 0.5);
  assert.ok(Math.abs(c.agua - 90) < 0.5);
  assert.equal(carteles(a).includes('hambre'), false);
  const verano = vacio();
  poner(verano, FOGON);
  hora(verano, 10, 7); // enero
  assert.equal(fecha(verano).estacion, 'verano');
  correr(verano, 30);
  assert.ok(Math.abs(verano.jugador.cuerpo.agua - (100 - 3000 * 1.3 / 600)) < 0.5);
  c.comida = 25.05;
  assert.ok(carteles(correr(m, 1)).includes('Tenés hambre.'));
});

test('en cero quita salud, avisa y mata; con todo bien se recupera', () => {
  const m = vacio();
  poner(m, FOGON);
  m.jugador.cuerpo.salud = 50;
  correr(m, 30);
  assert.ok(m.jugador.cuerpo.salud > 54);
  for (const [k, causa] of [['comida', 'hambre'], ['agua', 'sed']] as const) {
    const q = vacio();
    poner(q, FOGON);
    q.jugador.cuerpo[k] = 0;
    const a = correr(q, 245);
    assert.ok(carteles(a).includes('muy mal'));
    hay(a, 'murio');
    assert.equal(q.muerte?.causa, causa);
    assert.deepEqual(avanzar(q, QUIETO, 0.05), []);
  }
});

test('sin dormir se gasta la salud, y antes de morir te caés dormido', () => {
  const m = vacio();
  poner(m, FOGON);
  m.jugador.cuerpo.sueno = 0;
  correr(m, 30, QUIETO, () => { if (!m.jugador.durmiendo) m.jugador.cuerpo.sueno = 0; });
  assert.ok(m.jugador.cuerpo.salud < 90);
  m.jugador.cuerpo.salud = 10;
  m.jugador.cuerpo.sueno = 0;
  assert.ok(carteles(avanzar(m, QUIETO, 0.05)).includes('de sueño'));
  assert.ok(m.jugador.durmiendo);
  assert.equal(m.muerte, null);
});

test('se camina más lento flojo, agachado y cargado', () => {
  const avance = (preparar: (m: Mundo) => void, agachado = false): number => {
    const m = vacio();
    poner(m, { x: 700, y: 640 });
    m.vacas = [];
    preparar(m);
    const x = m.jugador.pos.x;
    correr(m, 1, { dir: { x: -1, y: 0 }, accion: false, agachado });
    return x - m.jugador.pos.x;
  };
  const normal = avance(() => {});
  assert.ok(Math.abs(normal - 64) < 1);
  assert.ok(Math.abs(avance((m) => { m.jugador.cuerpo.agua = 10; }) - 64 * 0.8) < 1);
  assert.ok(avance(() => {}, true) < normal * 0.6);
  assert.ok(avance((m) => { m.jugador.bolsa.push({ articulo: 'cuero', cantidad: 4, nacio: 0, calidad: 1 }); assert.ok(peso(m) > 30); }) < normal * 0.7);
});

test('clima: la lluvia siempre viene de un nublado de más de una hora', () => {
  for (const semilla of [1, 2, 3]) {
    const m = vacio(semilla);
    let anterior = m.clima;
    let desde = m.minuto;
    let lluvias = 0;
    for (let i = 1; i < 600; i++) {
      // Justo antes de cada cambio de tramo.
      m.minuto = i * 180 - 0.05;
      m.jugador.cuerpo = { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 };
      avanzar(m, QUIETO, 0.05);
      if (m.clima === anterior) continue;
      if (m.clima === 'lluvia' && anterior !== 'tormenta') { assert.equal(anterior, 'nublado'); assert.ok(m.minuto - desde >= 60); lluvias++; }
      if (m.clima === 'tormenta') assert.equal(anterior, 'lluvia');
      anterior = m.clima;
      desde = m.minuto;
    }
    assert.ok(lluvias > 3);
  }
});

test('mojarse: lluvia, poncho un minuto, paso del arroyo', () => {
  const m = vacio();
  poner(m, LEJOS);
  const tramo = (): void => { m.clima = 'lluvia'; m.jugador.cuerpo.calor = 100; };
  correr(m, 50, QUIETO, tramo);
  const r = m.jugador.ropa;
  assert.ok(r.torso.agua > 30);
  assert.equal(r.chiripa.agua, 0);
  assert.equal(r.panuelo.agua, 0);
  const a = correr(m, 70, QUIETO, tramo);
  assert.ok(r.chiripa.agua > 0);
  assert.equal(mojado(m), 2);
  assert.ok(carteles(a).includes('empapada'));
  const camisa = crearMundo(1, 'X', { ...ASPECTO_INICIAL, prenda: 1 });
  despejar(camisa);
  poner(camisa, LEJOS);
  correr(camisa, 10, QUIETO, () => { camisa.clima = 'lluvia'; });
  assert.ok(camisa.jugador.ropa.chiripa.agua > 0);

  const v = vacio();
  poner(v, PASO);
  assert.ok(libre(PASO.x, PASO.y));
  correr(v, 3);
  assert.ok(v.jugador.ropa.botas.agua > 90 && v.jugador.ropa.chiripa.agua > 90);
  assert.equal(v.jugador.ropa.torso.agua, 0);
});

test('secarse: al sol lento, al fogón rápido y colgada el doble; lo colgado queda', () => {
  const secado = (donde: { x: number; y: number }, colgar: boolean): number => {
    const m = vacio();
    poner(m, donde);
    hora(m, 1, 11);
    m.jugador.ropa.torso.agua = 100;
    if (colgar) assert.ok(pedir(m, { tipo: 'colgar', prenda: 'torso' }));
    correr(m, 20, QUIETO, () => { m.clima = 'despejado'; });
    return 100 - m.jugador.ropa.torso.agua;
  };
  const sol = secado(LEJOS, false);
  const fogon = secado(FOGON, false);
  const colgada = secado(FOGON, true);
  assert.ok(sol > 2 && sol < 6, `${sol}`);
  assert.ok(Math.abs(fogon - 16) < 0.5 && Math.abs(colgada - 32) < 0.5);

  const m = vacio();
  poner(m, LEJOS);
  assert.equal(pedir(m, { tipo: 'colgar', prenda: 'torso' }), false);
  poner(m, FOGON);
  assert.ok(pedir(m, { tipo: 'colgar', prenda: 'torso' }));
  const lugar = m.jugador.ropa.torso.lugar!;
  poner(m, LEJOS);
  assert.equal(pedir(m, { tipo: 'ponerse', prenda: 'torso' }), false);
  assert.ok(carteles(avanzar(m, QUIETO, 0.05)).includes('colgada'));
  assert.deepEqual(m.jugador.ropa.torso.lugar, lugar);
  poner(m, FOGON);
  assert.ok(pedir(m, { tipo: 'ponerse', prenda: 'torso' }));
  assert.ok(pedir(m, { tipo: 'sacarse', prenda: 'torso' }));
  assert.equal(m.jugador.ropa.torso.donde, 'guardada');
  assert.equal(pedir(m, { tipo: 'sacarse', prenda: 'torso' }), false);
  assert.ok(pedir(m, { tipo: 'ponerse', prenda: 'torso' }));
});

test('frío: empapado de noche en invierno cae rápido y enfría; el fogón lo arregla', () => {
  const m = vacio();
  poner(m, LEJOS);
  hora(m, 3, 1); // junio
  assert.equal(fecha(m).estacion, 'invierno');
  correr(m, 60);
  const seco = 100 - m.jugador.cuerpo.calor;
  hora(m, 3, 1);
  for (const p of Object.values(m.jugador.ropa)) p.agua = 100;
  m.jugador.cuerpo.calor = 30;
  const a = correr(m, 60);
  assert.ok(seco < 30, `seco cae ${seco}`);
  assert.equal(m.jugador.cuerpo.calor, 0);
  assert.ok(m.jugador.males.enfriado);
  assert.ok(carteles(a).includes('enfriamiento'));
  poner(m, FOGON);
  correr(m, 280, QUIETO, () => { m.jugador.cuerpo.agua = 100; m.jugador.cuerpo.comida = 100; m.clima = 'despejado'; });
  assert.ok(m.jugador.cuerpo.calor > 90);
  assert.equal(m.jugador.males.enfriado, undefined);
});

test('comer, chifle, agua del pozo y asar', () => {
  const m = vacio();
  const c = m.jugador.cuerpo;
  c.comida = 10;
  assert.ok(pedir(m, { tipo: 'comer', bulto: bulto(m, 'galleta') }));
  assert.equal(c.comida, 25);
  assert.equal(pedir(m, { tipo: 'comer', bulto: bulto(m, 'facon') }), false);
  assert.equal(pedir(m, { tipo: 'comer', bulto: 99 }), false);
  c.agua = 0;
  for (let i = 0; i < 4; i++) assert.ok(pedir(m, { tipo: 'tomarChifle' }));
  assert.equal(c.agua, 100);
  assert.equal(pedir(m, { tipo: 'tomarChifle' }), false);
  c.agua = 10;
  poner(m, { x: 370, y: 560 });
  assert.equal(accionPosible(m)?.tipo, 'tomarAgua');
  tocar(m);
  assert.ok(c.agua > 40);
  assert.equal(m.jugador.chifle, 4);
  m.jugador.bolsa.push({ articulo: 'carneCruda', cantidad: 2, nacio: m.minuto, calidad: 1 });
  poner(m, FOGON);
  assert.equal(accionPosible(m)?.tipo, 'asar');
  tocar(m);
  c.comida = 0;
  pedir(m, { tipo: 'comer', bulto: bulto(m, 'carneAsada') });
  assert.equal(c.comida, 45);
  assert.ok(pedir(m, { tipo: 'tirar', bulto: bulto(m, 'carneAsada') }));
  assert.equal(bulto(m, 'carneAsada'), -1);
});

test('la carne se pasa (en verano antes) y comerla pasada enferma la mitad de las veces', () => {
  const b = (articulo: 'carneCruda' | 'carneAsada', nacio: number) => ({ articulo, cantidad: 1, nacio, calidad: 1 });
  const otono = 420;
  const enero = 10 * MINUTOS_DIA + 420;
  assert.equal(pasada(b('carneCruda', otono), otono + 1439), false);
  assert.equal(pasada(b('carneCruda', otono), otono + 1440), true);
  assert.equal(pasada(b('carneCruda', enero), enero + 720), true);
  assert.equal(pasada(b('carneAsada', otono), otono + 2879), false);
  assert.equal(pasada(b('carneAsada', otono), otono + 2880), true);
  const m = vacio();
  let enfermo = 0;
  for (let i = 0; i < 400; i++) {
    m.minuto = 5000;
    m.jugador.males = {};
    m.jugador.bolsa = [b('carneCruda', 0)];
    pedir(m, { tipo: 'comer', bulto: 0 });
    if (m.jugador.males.empacho) enfermo++;
  }
  assert.ok(enfermo > 150 && enfermo < 250, `${enfermo}`);
  // La pasada no se salva en el fuego.
  m.jugador.bolsa = [b('carneCruda', 0)];
  poner(m, FOGON);
  assert.notEqual(accionPosible(m)?.tipo, 'asar');
});

test('dormir: el tiempo corre, se repone y se despierta solo o por peligro', () => {
  const m = vacio();
  poner(m, FOGON);
  hora(m, 0, 22);
  m.jugador.cuerpo.sueno = 30;
  assert.equal(accionPosible(m)?.tipo, 'dormir');
  tocar(m);
  assert.ok(m.jugador.durmiendo);
  assert.equal(accionPosible(m), null);
  const antes = m.minuto;
  correr(m, 1);
  assert.ok(m.minuto - antes > 45);
  const a = correr(m, 30);
  assert.equal(m.jugador.durmiendo, false);
  assert.ok(m.jugador.cuerpo.sueno > 95);
  assert.ok(carteles(a).includes('Dormiste bien'));

  m.jugador.durmiendo = true;
  assert.ok(pedir(m, { tipo: 'despertar' }));
  m.jugador.durmiendo = true;
  avanzar(m, { ...QUIETO, dir: { x: 1, y: 0 } }, 0.05);
  assert.equal(m.jugador.durmiendo, false);

  const p = nuevo();
  p.viboras = [];
  poner(p, PUESTOS.curandera);
  p.jugador.durmiendo = true;
  p.peones[0]!.pos = { x: 260, y: 296 };
  p.peones[0]!.estado = 'persigue';
  assert.ok(carteles(avanzar(p, QUIETO, 0.05)).includes('Arriba'));
  assert.equal(p.jugador.durmiendo, false);
});

/** Un peón parado mirando a la derecha y alguien a la distancia dada. */
function frenteAlPeon(d: number, h = 12): Mundo {
  const m = nuevo();
  m.viboras = [];
  m.peones = [m.peones[0]!];
  hora(m, 0, h);
  m.peones[0]!.pos = { x: 1000, y: 492 };
  m.peones[0]!.mirada = { vista: 'costado', espejo: false, paso: 0 };
  poner(m, { x: 1000 + d, y: 492 });
  return m;
}

test('la vista: cono, noche, fogón, árboles y pajonal', () => {
  const si = (m: Mundo): boolean => ve(m, m.peones[0]!);
  assert.ok(si(frenteAlPeon(130)));
  assert.equal(si(frenteAlPeon(150)), false);
  assert.equal(si(frenteAlPeon(-100)), false);
  assert.ok(si(frenteAlPeon(60, 0)));
  assert.equal(si(frenteAlPeon(90, 0)), false);
  const fuego = frenteAlPeon(0, 0);
  poner(fuego, FOGON);
  fuego.peones[0]!.pos = { x: 300 - 120, y: 320 };
  assert.ok(si(fuego));

  const tala = OBJETOS.find((o) => o.tipo === 'tala' && !o.fuera)!;
  assert.ok(tapado({ x: tala.x - 40, y: tala.y - 4 }, { x: tala.x + 40, y: tala.y - 4 }));
  assert.ok(tapado({ x: 380, y: 575 }, { x: 560, y: 575 }), 'la pulpería tapa');

  const pasto = PAJONALES.find((p) => libre(p.x, p.y) && libre(p.x - 60, p.y) && !tapado({ x: p.x - 60, y: p.y }, p))!;
  const m = frenteAlPeon(60);
  poner(m, pasto);
  m.peones[0]!.pos = { x: pasto.x - 60, y: pasto.y };
  assert.ok(si(m));
  m.jugador.agachado = true;
  assert.equal(si(m), false);
  m.peones[0]!.pos = { x: pasto.x - 20, y: pasto.y };
  assert.ok(si(m));
});

test('peón: solo le importa si hay motivo; sospecha, grita, apunta a la vista, tira uno y recarga', () => {
  const sin = frenteAlPeon(80);
  correr(sin, 0.5);
  assert.equal(sin.peones[0]!.estado, 'ronda');

  const m = frenteAlPeon(80);
  m.buscado = 60;
  const p = m.peones[0]!;
  avanzar(m, QUIETO, 0.05);
  assert.equal(p.estado, 'sospecha');
  const hastaGrito = correr(m, 1.25);
  hay(hastaGrito, 'grito');
  assert.equal(hastaGrito.some((a) => a.tipo === 'disparo'), false);
  assert.ok(m.buscado > 60);
  correr(m, 0.4);
  assert.equal(p.estado, 'apunta');
  assert.ok(p.apunta > 0 && p.apunta < 1);
  const tiro = correr(m, 1.3);
  assert.equal(tiro.filter((a) => a.tipo === 'disparo').length, 1);
  assert.equal(p.estado, 'recarga');
  assert.equal(correr(m, 6).some((a) => a.tipo === 'disparo'), false);
});

test('peón: se lo pierde, busca 20 s y vuelve a la ronda', () => {
  const m = frenteAlPeon(80);
  const p = m.peones[0]!;
  p.estado = 'persigue';
  avanzar(m, QUIETO, 0.05);
  poner(m, { x: 200, y: 900 });
  correr(m, 2);
  assert.equal(p.estado, 'busca');
  correr(m, 21);
  assert.equal(p.estado, 'vuelve');
  correr(m, 70, QUIETO, () => { m.jugador.cuerpo.agua = 100; });
  assert.equal(p.estado, 'ronda');
});

test('el tiro acierta más de cerca; hiere, sangra, se venda y se pierde el pañuelo', () => {
  const aciertos = (d: number): number => {
    let n = 0;
    for (let s = 1; s <= 120; s++) {
      const m = frenteAlPeon(d);
      m.semilla = s * 977;
      m.peones[0]!.estado = 'apunta';
      m.peones[0]!.apunta = 0.99;
      const t = avanzar(m, QUIETO, 0.05).find((a) => a.tipo === 'disparo');
      if (t?.tipo === 'disparo' && t.acerto) n++;
    }
    return n;
  };
  assert.ok(aciertos(30) > aciertos(95) + 20);

  const m = frenteAlPeon(20);
  let a = avanzar(m, QUIETO, 0);
  for (let s = 1; !m.jugador.males.sangrado; s++) {
    m.semilla = s;
    m.peones[0]!.estado = 'apunta';
    m.peones[0]!.apunta = 0.99;
    a = avanzar(m, QUIETO, 0.05);
  }
  hay(a, 'herida');
  assert.ok(Math.abs(m.jugador.cuerpo.salud - 55) < 1);
  m.peones = [];
  correr(m, 10);
  assert.ok(m.jugador.cuerpo.salud < 51);
  assert.ok(pedir(m, { tipo: 'vendarse' }));
  assert.equal(m.jugador.ropa.panuelo.donde, 'perdida');
  assert.equal(m.jugador.males.sangrado, undefined);
  assert.equal(pedir(m, { tipo: 'ponerse', prenda: 'panuelo' }), false);
  m.jugador.males.sangrado = 100;
  assert.equal(pedir(m, { tipo: 'vendarse' }), false);
});

test('buscado baja con los días', () => {
  const m = vacio();
  poner(m, FOGON);
  m.buscado = 50;
  correr(m, 600, QUIETO, () => { m.jugador.cuerpo = { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 }; });
  assert.ok(Math.abs(m.buscado - 42) < 0.5);
});

function frenteAVibora(d: number, semilla = 1): Mundo {
  const m = nuevo(semilla);
  m.peones = [];
  hora(m, 0, 12);
  const nido = PAJONALES.find((p) => libre(p.x, p.y) && libre(p.x + 40, p.y))!;
  m.viboras = [{ id: 0, pos: { x: nido.x, y: nido.y }, espejo: false, estado: 'quieta' }];
  poner(m, { x: nido.x + d, y: nido.y });
  return m;
}

test('yarará: avisa moviendo el pasto, muerde de cerca y la bota frena 7 de cada 10', () => {
  const lejos = frenteAVibora(25);
  const a = avanzar(lejos, QUIETO, 0.05);
  hay(a, 'pastoSeMueve');
  assert.equal(lejos.viboras[0]!.estado, 'alerta');
  assert.equal(correr(lejos, 3).some((q) => q.tipo === 'picadura'), false);

  const cerca = frenteAVibora(10);
  cerca.jugador.ropa.botas.donde = 'guardada';
  assert.equal(correr(cerca, 0.7).some((q) => q.tipo === 'picadura'), false);
  hay(correr(cerca, 0.5), 'picadura');
  assert.equal(cerca.jugador.males.veneno, 100);

  let pican = 0;
  for (let s = 1; s <= 300; s++) {
    const m = frenteAVibora(10, s);
    if (correr(m, 1.2).some((q) => q.tipo === 'picadura')) pican++;
  }
  assert.ok(pican > 60 && pican < 120, `${pican}`);
});

test('yarará: con el facón se la mata', () => {
  const m = frenteAVibora(20);
  assert.equal(accionPosible(m)?.tipo, 'matarVibora');
  tocar(m);
  assert.equal(m.viboras[0]!.estado, 'muerta');
  assert.equal(m.vida.viboras, 1);
});

test('veneno: mata en 240 s quieto, en la mitad caminando', () => {
  const hasta = (anda: boolean): number => {
    const m = vacio();
    poner(m, FOGON);
    m.jugador.males.veneno = 100;
    let t = 0;
    let lado = 1;
    while (!m.muerte && t < 1000) {
      correr(m, 1, { ...QUIETO, dir: { x: anda ? lado : 0, y: 0 } });
      lado = -lado;
      m.jugador.cuerpo.agua = m.jugador.cuerpo.comida = m.jugador.cuerpo.sueno = 100;
      t++;
    }
    assert.equal(m.muerte?.causa, 'veneno');
    return t;
  };
  assert.ok(Math.abs(hasta(false) - 240) <= 2);
  assert.ok(Math.abs(hasta(true) - 120) <= 3);
});

test('curandera: para 3 de cada 4 y si no frena; los yuyos alivian poco', () => {
  let cura = 0;
  for (let s = 1; s <= 400; s++) {
    const m = vacio(s * 31);
    poner(m, PUESTOS.curandera);
    m.jugador.males.veneno = 100;
    assert.ok(pedir(m, { tipo: 'curarse' }));
    if (m.jugador.males.veneno === undefined) cura++;
    else {
      assert.equal(m.jugador.males.veneno, 50);
      assert.equal(pedir(m, { tipo: 'curarse' }), false);
    }
  }
  assert.ok(cura > 270 && cura < 330, `${cura}`);
  const lejos = vacio();
  lejos.jugador.males.veneno = 100;
  poner(lejos, LEJOS);
  assert.equal(pedir(lejos, { tipo: 'curarse' }), false);
  // El frenado se va solo sin matar.
  const m = vacio();
  poner(m, FOGON);
  m.jugador.males.veneno = 50;
  correr(m, 300, QUIETO, () => { m.jugador.cuerpo.agua = m.jugador.cuerpo.comida = 100; });
  assert.equal(m.jugador.males.veneno, undefined);
  assert.ok(m.jugador.cuerpo.salud > 50);
  assert.equal(pedir(m, { tipo: 'usarYuyos' }), false);
  m.jugador.males = { veneno: 100, empacho: 100 };
  m.jugador.bolsa.push({ articulo: 'yuyos', cantidad: 9, nacio: 0, calidad: 1 });
  for (let i = 0; i < 9; i++) pedir(m, { tipo: 'usarYuyos' });
  assert.equal(m.jugador.males.veneno, 60);
});

test('pulpería: horario, precios, marcado a la mitad y compras', () => {
  const m = vacio();
  const p = precios(m);
  assert.equal(p.compra.cueroMarcado! * 2, p.compra.cuero);
  poner(m, PUESTOS.pulpero);
  hora(m, 0, 12);
  avanzar(m, QUIETO, 0.05);
  assert.equal(accionPosible(m)?.tipo, 'hablar');
  m.jugador.bolsa.push({ articulo: 'cueroMarcado', cantidad: 1, nacio: 0, calidad: 1 }, { articulo: 'cuero', cantidad: 1, nacio: 0, calidad: 0.5 });
  assert.equal(pedir(m, { tipo: 'comprar', articulo: 'facon' }), false);
  pedir(m, { tipo: 'vender', bulto: bulto(m, 'cueroMarcado') });
  assert.equal(m.jugador.plata, 4);
  assert.ok(Math.abs(m.buscado - 8) < 0.1);
  pedir(m, { tipo: 'vender', bulto: bulto(m, 'cuero') });
  assert.equal(m.jugador.plata, 8);
  assert.ok(pedir(m, { tipo: 'comprar', articulo: 'yuyos' }));
  assert.equal(m.jugador.plata, 5);
  assert.equal(pedir(m, { tipo: 'comprar', articulo: 'cuero' }), false);
  assert.equal(pedir(m, { tipo: 'vender', bulto: bulto(m, 'facon') }), false);
  hora(m, 0, 22);
  avanzar(m, QUIETO, 0.05);
  assert.equal(pedir(m, { tipo: 'comprar', articulo: 'galleta' }), false);
});

test('carneada: de 8 a 12, tres tareas, carne y fama', () => {
  const m = vacio();
  poner(m, FOGON);
  let dias = 0;
  for (let d = 0; d < 40; d++) {
    hora(m, d, 7.99);
    correr(m, 0.5);
    if (m.carneada.activa) dias++;
    hora(m, d, 11.99);
    correr(m, 0.5);
    assert.equal(m.carneada.activa, false);
    m.jugador.cuerpo = { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 };
  }
  assert.ok(dias > 20 && dias < 40, `${dias}`);
  m.carneada = { activa: true, avance: 0, ayudaste: false };
  hora(m, 0, 9);
  poner(m, CARNEADA);
  avanzar(m, QUIETO, 0.05);
  assert.equal(accionPosible(m)?.tipo, 'ayudar');
  correr(m, 6, APRETAR);
  const medio = m.carneada.avance;
  assert.ok(medio > 0.4 && medio < 0.6);
  correr(m, 1);
  assert.equal(m.carneada.avance, medio);
  const a = correr(m, 7, APRETAR);
  hay(a, 'consiguio');
  assert.equal(m.jugador.bolsa[bulto(m, 'carneCruda')]!.cantidad, 3);
  assert.equal(m.fama, 8);
  assert.equal(m.vida.ayudas, 1);
});

test('preguntar anota el tema tal cual, sin repetir y con tope', () => {
  const m = vacio();
  assert.ok(pedir(m, { tipo: 'preguntar', tema: 'paisano-vacas' }));
  assert.ok(m.sabidos.includes('paisano-vacas'));
  for (let i = 0; i < 300; i++) pedir(m, { tipo: 'preguntar', tema: `tema${i}` });
  pedir(m, { tipo: 'preguntar', tema: 'tema299' });
  assert.equal(m.sabidos.length, 120);
  assert.equal(new Set(m.sabidos).size, 120);
  assert.equal(pedir(m, { tipo: 'preguntar', tema: 'x'.repeat(41) }), false);
  assert.equal(pedir(m, { tipo: 'preguntar', tema: '' }), false);
});

function morir(m: Mundo): void {
  m.jugador.cuerpo.agua = 0;
  m.jugador.cuerpo.salud = 0.01;
  hay(correr(m, 1), 'murio');
}

test('morir y heredar: dos años después, otra persona, y lo que quedó se recupera', () => {
  const m = vacio();
  poner(m, LEJOS);
  m.jugador.plata = 17;
  m.vida = { cueros: 2, vacas: 2, ayudas: 3, viboras: 1, nacio: 420, arboles: 4, obras: 2, vendimias: 1, robos: 1, bailes: 1 };
  m.sabidos = ['paisano-vacas'];
  morir(m);
  assert.equal(pedir(m, { tipo: 'tomarChifle' }), false);
  const muerte = m.muerte!.minuto;
  const dia = fecha(m).dia;
  heredar(m, 'Rosario', { ...ASPECTO_INICIAL, piel: 1 });
  despejar(m);
  assert.equal(m.muerte, null);
  assert.equal(m.nombre, 'Rosario');
  assert.deepEqual([fecha(m).dia, fecha(m).hora, fecha(m).minuto, fecha(m).anio], [dia + 24, 7, 0, 1799]);
  assert.equal(m.jugador.plata, 0);
  assert.deepEqual(m.sabidos, []);
  assert.deepEqual(m.vida, { cueros: 0, vacas: 0, ayudas: 0, viboras: 0, nacio: m.minuto, arboles: 0, obras: 0, vendimias: 0, robos: 0, bailes: 0 });
  assert.deepEqual([m.tumbas.length, m.tumbas[0]!.nombre, m.tumbas[0]!.plata, m.tumbas[0]!.minuto], [1, 'Cruz', 17, muerte]);
  poner(m, m.tumbas[0]!.pos);
  assert.equal(accionPosible(m)?.tipo, 'recoger');
  correr(m, 1, APRETAR);
  assert.equal(m.jugador.plata, 0);
  assert.ok(pedir(m, { tipo: 'llevar', tumba: 0, que: 'todo' }));
  assert.equal(m.jugador.plata, 17);
  assert.equal(m.jugador.bolsa.find((b) => b.articulo === 'facon')!.cantidad, 2);
  assert.equal(m.jugador.bolsa.find((b) => b.articulo === 'galleta')!.cantidad, 1);
  assert.notEqual(accionPosible(m)?.tipo, 'recoger');
  // La cruz queda.
  assert.deepEqual([m.tumbas.length, m.tumbas[0]!.bolsa, m.tumbas[0]!.plata], [1, [], 0]);
});

test('las tumbas nuevas van al final y con el tope se van las más viejas', () => {
  const m = vacio();
  for (let i = 0; i < 9; i++) {
    morir(m);
    heredar(m, `Ana ${'abcdefghi'[i]}`, ASPECTO_INICIAL);
    despejar(m);
  }
  assert.deepEqual(m.tumbas.map((t) => t.nombre), ['Ana b', 'Ana c', 'Ana d', 'Ana e', 'Ana f', 'Ana g'].map((_, i) => `Ana ${'abcdefgh'[i + 2]}`));
  assert.ok(m.tumbas.every((t, i) => !i || t.minuto > m.tumbas[i - 1]!.minuto));
});

test('al que corre se le acierta menos', () => {
  const aciertos = (anda: boolean): number => {
    let n = 0;
    for (let s = 1; s <= 200; s++) {
      const m = frenteAlPeon(40);
      m.semilla = s * 977;
      m.peones[0]!.estado = 'apunta';
      m.peones[0]!.apunta = 0.99;
      const t = avanzar(m, { ...QUIETO, dir: { x: anda ? 1 : 0, y: 0 } }, 0.05).find((a) => a.tipo === 'disparo');
      if (t?.tipo === 'disparo' && t.acerto) n++;
    }
    return n;
  };
  assert.ok(aciertos(false) > aciertos(true) + 40);
});

test('una cimarrona enlazada no le importa a nadie', () => {
  const m = frenteAlPeon(80);
  const v = m.vacas.find((q) => !q.conDueno)!;
  v.estado = 'enlazada';
  v.pos = { x: 1110, y: 500 };
  correr(m, 0.5);
  assert.equal(m.peones[0]!.estado, 'ronda');
});

test('descalzo la yarará muerde siempre', () => {
  for (let s = 1; s <= 60; s++) {
    const m = frenteAVibora(10, s);
    m.jugador.ropa.botas.donde = 'guardada';
    assert.ok(correr(m, 1.2).some((q) => q.tipo === 'picadura'));
  }
});

test('hay más yararás con calor que en invierno', () => {
  const cuantas = (dia: number): number => {
    const m = vacio(3);
    poner(m, FOGON);
    hora(m, dia, -0.001);
    avanzar(m, QUIETO, 0.05);
    return m.viboras.length;
  };
  assert.equal(cuantas(11), 8); // febrero
  assert.equal(cuantas(4), 2); // julio
});

test('el alero de la curandera: ahí se duerme y no se moja', () => {
  const m = vacio();
  poner(m, PUESTOS.curandera);
  hora(m, 0, 23);
  avanzar(m, QUIETO, 0.05);
  m.vecinos = [];
  assert.equal(accionPosible(m)?.tipo, 'dormir');
  correr(m, 10, QUIETO, () => { m.clima = 'lluvia'; });
  assert.equal(m.jugador.ropa.torso.agua, 0);
});

/** Muere ahí y hereda. */
function caer(m: Mundo, p: { x: number; y: number }, nombre = 'Lucero'): void {
  poner(m, p);
  morir(m);
  heredar(m, nombre, ASPECTO_INICIAL);
}

test('lo entierran si hay gente a menos de 220 px o en el rancho; si no, queda el cuerpo', () => {
  const solo = vacio();
  solo.vecinos = [];
  caer(solo, LEJOS);
  assert.equal(solo.tumbas[0]!.enterrada, false);
  assert.equal(solo.tumbas[0]!.tela, ASPECTO_INICIAL.tela);
  const peon = nuevo();
  peon.viboras = [];
  peon.vecinos = [];
  peon.peones[0]!.pos = { x: LEJOS.x + 200, y: LEJOS.y };
  peon.peones[1]!.pos = { x: 1300, y: 460 };
  caer(peon, LEJOS);
  assert.equal(peon.tumbas[0]!.enterrada, true);
  const rancho = vacio();
  rancho.vecinos = [];
  caer(rancho, PUESTOS.curandera);
  assert.equal(rancho.tumbas[0]!.enterrada, true);
  const vecino = vacio();
  caer(vecino, { x: PUESTOS.curandera.x + 190, y: PUESTOS.curandera.y });
  assert.equal(vecino.tumbas[0]!.enterrada, true);
});

test('dos años después el mundo está en orden y la comida y los cueros se perdieron', () => {
  const m = nuevo(4);
  m.buscado = 80;
  m.clima = 'tormenta';
  m.carneada = { activa: true, avance: 0.5, ayudaste: true };
  m.vacas[0]!.estado = 'osamenta';
  m.vacas[1]!.estado = 'enlazada';
  m.peones[0]!.estado = 'persigue';
  m.viboras = [];
  m.jugador.ropa.torso = { donde: 'colgada', agua: 50, lugar: { x: 300, y: 320 } };
  for (const a of ['carneCruda', 'carneAsada', 'cuero', 'cueroMarcado', 'yuyos'] as const) m.jugador.bolsa.push({ articulo: a, cantidad: 1, nacio: 0, calidad: 1 });
  caer(m, LEJOS);
  assert.deepEqual(m.tumbas[0]!.bolsa.map((b) => b.articulo), ['facon', 'lazo', 'chifle']);
  assert.equal(m.buscado, 0);
  assert.equal(m.clima, 'despejado');
  assert.deepEqual(m.carneada, { activa: false, avance: 0, ayudaste: false });
  assert.ok(m.vacas.every((v) => v.estado === 'suelta'));
  assert.ok(m.peones.every((p) => p.estado === 'ronda'));
  assert.ok(m.viboras.length > 0);
  assert.deepEqual(m.jugador.ropa.torso, { donde: 'puesta', agua: 0, lugar: null });
  assert.ok(carteles(avanzar(m, QUIETO, 0.05)).includes('dos años'));
});

test('enterrar: primero recoger, después 6 s de acción', () => {
  const m = vacio();
  m.vecinos = [];
  caer(m, LEJOS, 'Ana');
  despejar(m);
  m.vecinos = [];
  poner(m, LEJOS);
  assert.equal(accionPosible(m)?.tipo, 'recoger');
  assert.ok(pedir(m, { tipo: 'llevar', tumba: 0, que: 'todo' }));
  assert.equal(accionPosible(m)?.tipo, 'enterrar');
  correr(m, 4, APRETAR);
  const a = accionPosible(m);
  assert.ok(a?.tipo === 'enterrar' && a.avance > 0.6 && a.avance < 0.7);
  // Soltar es volver a empezar.
  correr(m, 0.1);
  correr(m, 5.9, APRETAR);
  assert.equal(m.tumbas[0]!.enterrada, false);
  const fin = correr(m, 0.2, APRETAR);
  assert.equal(m.tumbas[0]!.enterrada, true);
  assert.ok(carteles(fin).includes('sepultura'));
  correr(m, 0.1);
  assert.notEqual(accionPosible(m)?.tipo, 'enterrar');
});

test('varias muertes en el mismo lugar no traban ni enciman acciones', () => {
  const m = vacio();
  for (let i = 0; i < 4; i++) {
    despejar(m);
    m.vecinos = m.vecinos.filter((v) => v.quien !== 'curandera');
    for (const v of m.vecinos) v.presente = false;
    caer(m, LEJOS, `Ana ${'abcd'[i]}`);
  }
  despejar(m);
  m.vecinos = [];
  poner(m, LEJOS);
  const vistas: string[] = [];
  for (let i = 0; i < 20; i++) {
    const a = accionPosible(m);
    if (a?.tipo === 'recoger') { vistas.push('recoger'); pedir(m, { tipo: 'llevar', tumba: a.tumba, que: 'todo' }); }
    else if (a?.tipo === 'enterrar') { vistas.push('enterrar'); correr(m, 6.2, APRETAR); correr(m, 0.1); }
    else break;
  }
  assert.deepEqual(vistas, [...Array(4).fill('recoger'), ...Array(4).fill('enterrar')]);
  assert.ok(m.tumbas.every((t) => t.enterrada && !t.bolsa.length));
});

const PLATERIA = (): Mundo['tumbas'][number] => ({
  pos: { ...LEJOS }, nombre: 'Ana', minuto: 0, enterrada: false, tela: 0, plata: 30,
  bolsa: [{ articulo: 'facon', cantidad: 1, nacio: 0, calidad: 1 }, { articulo: 'cuero', cantidad: 5, nacio: 0, calidad: 0.5 }],
});
/** Alguien solo junto a un muerto, sin testigos. */
function juntoAlMuerto(enterrada = false): Mundo {
  const m = vacio();
  m.vecinos = [];
  m.tumbas = [{ ...PLATERIA(), enterrada }];
  poner(m, LEJOS);
  return m;
}
const unidades = (m: Mundo, a: string): number => [...m.jugador.bolsa, ...m.tumbas.flatMap((t) => t.bolsa)].filter((b) => b.articulo === a).reduce((s, b) => s + b.cantidad, 0);

test('llevar: un bulto, la plata o todo; exige estar al lado y rechaza índices inválidos', () => {
  const m = juntoAlMuerto();
  for (const tumba of [-1, 1, 0.5, NaN, Infinity]) assert.equal(pedir(m, { tipo: 'llevar', tumba, que: 'todo' }), false);
  for (const tumba of [-1, 7, NaN]) assert.equal(pedir(m, { tipo: 'enterrar', tumba }), false);
  for (const que of [-1, 2, 0.5, NaN, 'length' as 'todo', '0' as 'todo']) assert.equal(pedir(m, { tipo: 'llevar', tumba: 0, que }), false);
  poner(m, { x: LEJOS.x + 40, y: LEJOS.y });
  assert.equal(pedir(m, { tipo: 'llevar', tumba: 0, que: 'todo' }), false);
  assert.equal(pedir(m, { tipo: 'enterrar', tumba: 0 }), false);
  poner(m, LEJOS);
  assert.ok(pedir(m, { tipo: 'llevar', tumba: 0, que: 0 }));
  assert.equal(m.tumbas[0]!.bolsa.length, 1);
  assert.ok(pedir(m, { tipo: 'llevar', tumba: 0, que: 'plata' }));
  assert.deepEqual([m.jugador.plata, m.tumbas[0]!.plata], [30, 0]);
  assert.equal(pedir(m, { tipo: 'llevar', tumba: 0, que: 'plata' }), false);
  assert.ok(pedir(m, { tipo: 'llevar', tumba: 0, que: 'todo' }));
  assert.equal(pedir(m, { tipo: 'llevar', tumba: 0, que: 'todo' }), false);
  assert.equal(m.fama, 0);
});

test('llevar: lo que no entra por peso o por lugar se queda, sin perder ni duplicar', () => {
  const m = juntoAlMuerto();
  assert.ok(pedir(m, { tipo: 'llevar', tumba: 0, que: 'todo' }));
  assert.ok(peso(m) <= 50);
  assert.equal(m.tumbas[0]!.bolsa[0]!.cantidad, 2); // de 5 cueros entran 3
  assert.equal(unidades(m, 'cuero'), 5);
  assert.equal(pedir(m, { tipo: 'llevar', tumba: 0, que: 0 }), false);
  assert.ok(carteles(avanzar(m, QUIETO, 0.05)).includes('cargar'));
  assert.equal(unidades(m, 'cuero'), 5);

  const lleno = juntoAlMuerto();
  lleno.jugador.bolsa = Array.from({ length: 24 }, (_, i) => ({ articulo: 'galleta' as const, cantidad: 1, nacio: 0, calidad: i / 30 }));
  assert.equal(pedir(lleno, { tipo: 'llevar', tumba: 0, que: 0 }), false);
  assert.equal(lleno.tumbas[0]!.bolsa.length, 2);
  // Con un bulto igual casi completo, se completa y el resto queda.
  lleno.jugador.bolsa[0] = { articulo: 'galleta', cantidad: 98, nacio: 0, calidad: 1 };
  lleno.tumbas[0]!.bolsa = [{ articulo: 'galleta', cantidad: 4, nacio: 0, calidad: 1 }];
  assert.ok(pedir(lleno, { tipo: 'llevar', tumba: 0, que: 0 }));
  assert.deepEqual([lleno.jugador.bolsa[0]!.cantidad, lleno.tumbas[0]!.bolsa[0]!.cantidad], [99, 3]);
  // La acción sigue avisando que hay algo, y desde el panel se puede enterrar igual.
  assert.equal(accionPosible(lleno)?.tipo, 'recoger');
  assert.ok(pedir(lleno, { tipo: 'enterrar', tumba: 0 }));
});

test('saquear a la vista baja la fama una vez por muerto, y el doble si estaba enterrado', () => {
  const CLARO = { x: 900, y: 620 };
  const aCampo = (enterrada: boolean): Mundo => {
    const m = juntoAlMuerto(enterrada);
    m.tumbas[0]!.pos = { ...CLARO };
    poner(m, CLARO);
    return m;
  };
  for (const [enterrada, baja] of [[false, 8], [true, 16]] as const) {
    const m = aCampo(enterrada);
    m.vecinos = nuevo().vecinos;
    hora(m, 0, 12);
    const testigo = m.vecinos.find((v) => v.quien === 'paisano')!;
    testigo.presente = true;
    testigo.pos = { x: CLARO.x + 80, y: CLARO.y };
    pedir(m, { tipo: 'llevar', tumba: 0, que: 'plata' });
    pedir(m, { tipo: 'llevar', tumba: 0, que: 0 });
    assert.equal(m.fama, -baja);
  }
  // Un peón de espaldas no ve; de frente, sí.
  for (const [espejo, fama] of [[false, 0], [true, -8]] as const) {
    const m = aCampo(false);
    m.peones = [nuevo().peones[0]!];
    hora(m, 0, 12);
    m.peones[0]!.pos = { x: CLARO.x + 80, y: CLARO.y };
    m.peones[0]!.mirada = { vista: 'costado', espejo, paso: 0 };
    pedir(m, { tipo: 'llevar', tumba: 0, que: 'plata' });
    assert.equal(m.fama, fama);
  }
});

test('enterrar desde el panel: media hora, fama si tenía cosas, y ya no se saca nada', () => {
  const m = juntoAlMuerto();
  const antes = m.minuto;
  const agua = m.jugador.cuerpo.agua;
  assert.ok(pedir(m, { tipo: 'enterrar', tumba: 0 }));
  assert.equal(m.minuto, antes + 30);
  assert.ok(m.jugador.cuerpo.agua < agua);
  assert.equal(m.fama, 3);
  assert.deepEqual([m.tumbas[0]!.enterrada, m.tumbas[0]!.bolsa, m.tumbas[0]!.plata], [true, [], 0]);
  assert.equal(pedir(m, { tipo: 'llevar', tumba: 0, que: 'todo' }), false);
  assert.equal(pedir(m, { tipo: 'enterrar', tumba: 0 }), false);
  assert.ok(carteles(avanzar(m, QUIETO, 0.05)).includes('sepultura'));

  const vacia = juntoAlMuerto();
  vacia.tumbas[0]!.bolsa = [];
  vacia.tumbas[0]!.plata = 0;
  assert.ok(pedir(vacia, { tipo: 'enterrar', tumba: 0 }));
  assert.equal(vacia.fama, 0);
  // La que ya estaba cerrada desde la muerte conserva lo suyo y no se vuelve a enterrar.
  const cerrada = juntoAlMuerto(true);
  assert.equal(accionPosible(cerrada)?.tipo, 'recoger');
  assert.equal(pedir(cerrada, { tipo: 'enterrar', tumba: 0 }), false);
  assert.ok(pedir(cerrada, { tipo: 'llevar', tumba: 0, que: 'todo' }));
});

test('una tumba cerrada no le saca el lugar a la charla', () => {
  const m = juntoAlMuerto(true);
  m.vecinos = nuevo().vecinos;
  hora(m, 0, 12);
  m.tumbas[0]!.pos = { ...PUESTOS.curandera };
  poner(m, PUESTOS.curandera);
  avanzar(m, QUIETO, 0.05);
  assert.equal(accionPosible(m)?.tipo, 'hablar');
});

test('vencido por el sueño, apretar para andar no te levanta enseguida ni repite el cartel', () => {
  const m = vacio();
  poner(m, LEJOS);
  m.jugador.cuerpo.sueno = 0;
  m.jugador.cuerpo.salud = 10;
  const andar = { ...QUIETO, dir: { x: 1, y: 0 } };
  const x = m.jugador.pos.x;
  let avisos = correr(m, 0.5, andar);
  assert.ok(m.jugador.durmiendo);
  assert.equal(pedir(m, { tipo: 'despertar' }), false);
  assert.ok(m.jugador.pos.x - x < 5);
  avisos = [...avisos, ...correr(m, 2, andar)];
  assert.equal(m.jugador.durmiendo, false, 'pasado el mínimo, se levanta');
  assert.equal(carteles(avisos).split('Te caíste de sueño').length - 1, 1);
});
