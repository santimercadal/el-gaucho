/** El pago: vendimia, vino, perro, casas, la gente, la marca, la luz, el dueño, la minga, el baile y la herencia. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ASPECTO_INICIAL } from '../src/arte/personaje.ts';
import { validarMundo } from '../src/sim/guardado.ts';
import { PUESTOS, type Punto } from '../src/sim/mapa.ts';
import { accionPosible, avanzar, heredar, pasarMinutos, pedir } from '../src/sim/mundo.ts';
import { BAILE, CASA, DESGASTE, DUENO, LAZO, OBRAS, TRATO, VINO } from '../src/sim/numeros.ts';
import { recordar, torcer, validarPago } from '../src/sim/pago.ts';
import { MINUTOS_DIA } from '../src/sim/tiempo.ts';
import type { Aviso, ClaseObra, Mundo, Obra, QuienVecino } from '../src/sim/tipos.ts';
import { cambioTodo, choque } from '../src/sim/vivo.ts';
import { APRETAR, QUIETO, carteles, correr, despejar, hay, nuevo, poner, tocar } from './util.ts';

/** Primer rancho que entra en el campo del sudeste, lejos de todo. */
const CAMPO: Punto = { x: 1656, y: 1260 };
const A_MANO: Punto = { x: CAMPO.x, y: CAMPO.y + 24 };

const mundo = (semilla = 1): Mundo => {
  const m = nuevo(semilla);
  despejar(m);
  m.vacas = [];
  return m;
};
/** Marzo de 1797 es el día 0; cada día, un mes. */
const hora = (m: Mundo, dia: number, h: number): void => { m.minuto = dia * MINUTOS_DIA + h * 60; };
const bien = (m: Mundo): void => { m.jugador.cuerpo = { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 }; };
const paso = (m: Mundo): Aviso[] => avanzar(m, QUIETO, 0.05);
/** Pasa un rato de una vez, con todo lo que trae, y da un cuadro. */
const rato = (m: Mundo, minutos: number): Aviso[] => { bien(m); pasarMinutos(m, minutos); m.muerte = null; bien(m); return paso(m); };
const llevar = (m: Mundo, articulo: Mundo['jugador']['bolsa'][number]['articulo'], cantidad: number): number =>
  m.jugador.bolsa.push({ articulo, cantidad, nacio: Math.floor(m.minuto), calidad: 1 }) - 1;
const cuantos = (m: Mundo, articulo: string): number => m.jugador.bolsa.reduce((s, b) => s + (b.articulo === articulo ? b.cantidad : 0), 0);

function levantar(m: Mundo, clase: ClaseObra, pos: Punto, extra: Partial<Obra> = {}): Obra {
  const o: Obra = { id: m.serie++, clase, pos: { ...pos }, puesto: { ...OBRAS[clase].cuesta }, avance: 1, estado: 100, cueros: [], sol: 0, desde: 0, hasta: 0, cosecha: 0, ...extra };
  m.obras.push(o);
  cambioTodo(m);
  return o;
}
/** Semilla que hace salir lo que se busca. */
function hasta<T>(probar: (semilla: number) => T | null, tope = 400): T {
  for (let s = 1; s <= tope; s++) { const r = probar(s); if (r !== null) return r; }
  throw new Error('no salió con ninguna semilla');
}

/** Espera la franja y aprieta; o afuera, para errar. */
function golpe(m: Mundo, bien_ = true): void {
  for (let i = 0; i < 200; i++) {
    const a = accionPosible(m);
    assert.equal(a?.tipo, 'compas');
    const p = (a as { pulso: number }).pulso;
    if (bien_ ? p > 0.38 && p < 0.62 : p < 0.2) { tocar(m); return; }
    paso(m);
  }
  assert.fail('el pulso no pasa por ahí');
}

function enVendimia(): Mundo {
  const m = mundo();
  hora(m, 0, 9);
  poner(m, { x: 430, y: 1312 });
  paso(m);
  assert.ok(pedir(m, { tipo: 'sumarseVendimia' }));
  return m;
}
const PARRA = { x: 470, y: 1298 };
const LAGAR = { x: 410, y: 1340 };

test('vendimia: tres canastos, pisada, espera, vino y sarmientos; una por año', () => {
  const m = enVendimia();
  for (let vuelta = 0; vuelta < 3; vuelta++) {
    poner(m, PARRA);
    for (let i = 0; i < 8; i++) golpe(m);
    assert.equal(m.vendimia.paso, 'cargar');
    assert.deepEqual(accionPosible(m), { tipo: 'canasto', que: 'levantar' });
    tocar(m);
    poner(m, LAGAR);
    assert.deepEqual(accionPosible(m), { tipo: 'canasto', que: 'volcar' });
    tocar(m);
  }
  assert.equal(m.vendimia.paso, 'pisar');
  for (let i = 0; i < 12; i++) golpe(m);
  assert.equal(m.vendimia.paso, 'espera');
  assert.equal(m.vendimia.aciertos, 1);
  assert.equal(m.trato.chacarera, TRATO.vendimia);
  assert.equal(m.trato.chacarero, TRATO.vendimia);
  assert.equal(pedir(m, { tipo: 'cobrarVino' }), false);
  m.minuto += 4320;
  bien(m);
  paso(m);
  assert.equal(m.vendimia.paso, 'listo');
  assert.ok(pedir(m, { tipo: 'cobrarVino' }));
  const vino = m.montones.find((q) => q.bolsa.some((b) => b.articulo === 'damajuana'))!;
  assert.equal(vino.bolsa[0]!.cantidad, 5);
  assert.equal(vino.bolsa[0]!.calidad, 1);
  assert.equal(cuantos(m, 'sarmiento'), 3);
  assert.equal(m.vida.vendimias, 1);
  hora(m, 0, 10);
  poner(m, { x: 430, y: 1312 });
  paso(m);
  assert.equal(pedir(m, { tipo: 'sumarseVendimia' }), false);
});

test('vendimia: errar no frena, fuera de horario no se entra y la temporada se cierra', () => {
  const m = enVendimia();
  poner(m, PARRA);
  golpe(m, false);
  golpe(m);
  assert.equal(m.vendimia.golpes, 2);
  assert.equal(m.vendimia.aciertos, 0.5);
  assert.equal(m.vendimia.avance, 0.25);
  // Irse no castiga: otro día de la temporada sigue donde estaba.
  poner(m, { x: 330, y: 330 });
  m.minuto += MINUTOS_DIA;
  bien(m);
  paso(m);
  assert.equal(m.vendimia.paso, 'cortar');
  hora(m, 2, 10);
  paso(m);
  assert.equal(m.vendimia.paso, 'nada');

  const tarde = mundo();
  hora(tarde, 0, 19);
  poner(tarde, { x: 430, y: 1312 });
  paso(tarde);
  assert.equal(pedir(tarde, { tipo: 'sumarseVendimia' }), false);
  hora(tarde, 3, 10);
  paso(tarde);
  assert.equal(pedir(tarde, { tipo: 'sumarseVendimia' }), false, 'en junio no hay uva');
});

test('vino: calienta, da sueño, tuerce el rumbo, achica el lazo y se pasa solo', () => {
  const m = mundo();
  bien(m);
  m.jugador.cuerpo.calor = 50;
  assert.equal(pedir(m, { tipo: 'tomarVino' }), false);
  llevar(m, 'damajuana', 3);
  assert.ok(pedir(m, { tipo: 'tomarVino' }));
  assert.equal(m.jugador.cuerpo.calor, 75);
  assert.equal(m.jugador.cuerpo.sueno, 100 + VINO.sueno);
  assert.equal(m.jugador.males.borracho, VINO.borracho);
  assert.notEqual(torcer(m, { x: 1, y: 0 }).y, 0);
  for (let i = 0; i < 5; i++) { llevar(m, 'damajuana', 1); pedir(m, { tipo: 'tomarVino' }); }
  assert.equal(m.jugador.males.borracho, VINO.tope);
  m.jugador.males.borracho = 1;
  correr(m, 2);
  assert.equal(m.jugador.males.borracho, undefined);
  assert.deepEqual(torcer(m, { x: 1, y: 0 }), { x: 1, y: 0 });
});

test('borracho, un tiro que antes entraba ahora yerra', () => {
  const tirar = (borracho: boolean): string => {
    const m = nuevo();
    despejar(m);
    const v = m.vacas[0]!;
    poner(m, { x: v.pos.x - 30, y: v.pos.y });
    if (borracho) m.jugador.males.borracho = 100;
    avanzar(m, APRETAR, 0.05);
    correr(m, LAZO.periodo * 0.38, APRETAR);
    avanzar(m, QUIETO, 0.05);
    return v.estado;
  };
  assert.equal(tirar(false), 'enlazada');
  assert.equal(tirar(true), 'asustada');
});

test('una herida rompe una damajuana; el desgaste de a poco, no', () => {
  const m = mundo();
  llevar(m, 'damajuana', 2);
  paso(m);
  m.jugador.cuerpo.agua = 0;
  correr(m, 3);
  assert.equal(cuantos(m, 'damajuana'), 2);
  m.jugador.cuerpo.salud -= 45;
  hay(paso(m), 'rompio');
  assert.equal(cuantos(m, 'damajuana'), 1);
});

test('perro: huye de quien se arrima parado, se gana con tres comidas en tres días y obedece', () => {
  const m = mundo();
  hora(m, 0, 9);
  const p = m.perro;
  poner(m, { x: p.pos.x - 40, y: p.pos.y });
  const antes = p.pos.x;
  correr(m, 0.5, { dir: { x: 1, y: 0 }, accion: false, agachado: false });
  assert.ok(p.pos.x > antes, 'se aleja');
  poner(m, { x: p.pos.x - 45, y: p.pos.y });
  const quieto = { ...p.pos };
  correr(m, 0.5, { dir: { x: 1, y: 0 }, accion: false, agachado: true });
  assert.deepEqual(p.pos, quieto, 'agachado no lo espanta');

  poner(m, { x: p.pos.x - 20, y: p.pos.y });
  assert.notEqual(accionPosible(m)?.tipo, 'convidarPerro', 'sin carne no hay con qué');
  llevar(m, 'carneAsada', 9);
  for (let dia = 1; dia <= 3; dia++) {
    assert.equal(accionPosible(m)?.tipo, 'convidarPerro');
    tocar(m);
    assert.equal(p.confianza, dia);
    assert.notEqual(accionPosible(m)?.tipo, 'convidarPerro', 'una vez por día');
    if (dia < 3) { m.minuto += MINUTOS_DIA; bien(m); }
  }
  assert.equal(p.estado, 'sigue');
  assert.equal(cuantos(m, 'carneAsada'), 6);
  assert.equal(accionPosible(m)?.tipo, 'verPerro');
  assert.equal(pedir(m, { tipo: 'nombrarPerro', nombre: '  <> ' }), false);
  assert.ok(pedir(m, { tipo: 'nombrarPerro', nombre: 'Cimarrón' }));
  assert.equal(p.nombre, 'Cimarrón');
  assert.ok(pedir(m, { tipo: 'perro', que: 'quedarse' }));
  const lugar = { ...p.pos };
  poner(m, { x: lugar.x + 120, y: lugar.y });
  correr(m, 3);
  assert.deepEqual(p.pos, lugar);
  poner(m, { x: lugar.x + 30, y: lugar.y });
  assert.ok(pedir(m, { tipo: 'perro', que: 'seguir' }));
  poner(m, { x: lugar.x - 140, y: lugar.y });
  correr(m, 4);
  assert.ok(Math.hypot(p.pos.x - m.jugador.pos.x, p.pos.y - m.jugador.pos.y) < 60, 'te sigue');
});

const conPerro = (m: Mundo, pos: Punto): void => {
  Object.assign(m.perro, { estado: 'sigue', confianza: 3, nombre: 'Bayo', comio: m.minuto, pos: { ...pos }, casa: null });
};

test('perro: ladra cuando hay quien te busca, y no todo el tiempo', () => {
  const m = nuevo();
  m.viboras = [];
  poner(m, { x: 640, y: 940 });
  conPerro(m, { x: 660, y: 940 });
  assert.ok(!correr(m, 3).some((a) => a.tipo === 'ladrido'));
  m.peones[0]!.pos = { x: 760, y: 940 };
  m.peones[0]!.estado = 'busca';
  const ladridos = correr(m, 6).filter((a) => a.tipo === 'ladrido').length;
  assert.equal(ladridos, 1);
});

test('perro: come cada dos días; sin comida a los cinco se va y hay que ganarlo de nuevo', () => {
  const m = mundo();
  poner(m, { x: 640, y: 940 });
  conPerro(m, { x: 660, y: 940 });
  llevar(m, 'carneAsada', 1);
  m.minuto += 2900;
  bien(m);
  paso(m);
  assert.equal(cuantos(m, 'carneAsada'), 0);
  assert.equal(m.perro.comio, m.minuto);
  // De un montón que tenga cerca también.
  m.montones.push({ id: m.serie++, clase: 'suelo', pos: { x: 700, y: 940 }, bolsa: [{ articulo: 'carneAsada', cantidad: 2, nacio: Math.floor(m.minuto) + 2000, calidad: 1 }], plata: 0, obra: null, casa: null, desde: m.minuto });
  m.minuto += 2900;
  bien(m);
  paso(m);
  assert.equal(m.montones[0]!.bolsa[0]!.cantidad, 1);
  m.montones = [];
  assert.match(carteles(rato(m, 2900)), /hambre/);
  rato(m, 4400);
  assert.equal(m.perro.estado, 'seFue');
  assert.equal(m.perro.confianza, 0);
  poner(m, { x: 330, y: 330 });
  m.minuto += MINUTOS_DIA + 10;
  bien(m);
  paso(m);
  assert.equal(m.perro.estado, 'cimarron');
});

const ARCON_CHACRA = { x: 320, y: 1214 };
function enLaChacra(h: number, agachado: boolean): { m: Mundo; arcon: number; sacar: () => Aviso[] } {
  const m = mundo();
  hora(m, 0, h);
  poner(m, ARCON_CHACRA);
  const orden = { ...QUIETO, agachado };
  avanzar(m, orden, 0.05);
  const arcon = m.montones.find((q) => q.casa === 'chacra')!;
  assert.ok(arcon.bolsa.length && arcon.plata > 0, 'hay comida y plata');
  return {
    m, arcon: arcon.id,
    sacar: () => { assert.ok(pedir(m, { tipo: 'sacar', monton: arcon.id, que: 0 }), 'no pudo sacar'); return avanzar(m, orden, 0.05); },
  };
}

test('casas: sin que te vean no cuesta nada', () => {
  for (const [h, agachado] of [[10, true], [1, true]] as const) {
    const { m, sacar } = enLaChacra(h, agachado);
    sacar();
    assert.equal(m.fama, 0);
    assert.equal(m.buscado, 0);
    assert.equal(m.trato.chacarera, 0);
  }
});

test('casas: con la casa alerta o alguien despierto, se sabe; un reproche por visita', () => {
  // De noche y parado, el que duerme se despierta.
  const { m, sacar } = enLaChacra(1, false);
  const avisos = sacar();
  hay(avisos, 'grito');
  assert.equal(m.fama, -CASA.fama);
  assert.ok(m.buscado > CASA.buscado - 1);
  assert.equal(m.trato.chacarera, TRATO.robo);
  assert.equal(m.trato.chacarero, TRATO.robo);
  assert.ok(Math.abs(m.trato.curandera - TRATO.robo * TRATO.contagio) < 1e-9);
  assert.equal(m.vida.robos, 1);
  sacar();
  assert.equal(m.vida.robos, 1);
  assert.equal(m.fama, -CASA.fama);
});

test('casas: el perro de la puerta da la alerta si no vas agachado, y vuelve la gente', () => {
  const m = mundo();
  hora(m, 0, 10);
  poner(m, { x: 344, y: 1290 });
  avanzar(m, { ...QUIETO, agachado: true }, 0.05);
  assert.equal(m.casas.chacra.alerta, 0);
  hay(paso(m), 'ladrido');
  assert.ok(m.casas.chacra.alerta > m.minuto);
  const c = m.vecinos.find((v) => v.quien === 'chacarera')!;
  assert.ok(Math.hypot(c.pos.x - 344, c.pos.y - 1240) < 40, 'en la puerta');
});

test('casas: el arcón se repone a los seis días', () => {
  const { m, arcon } = enLaChacra(10, true);
  const q = m.montones.find((c) => c.id === arcon)!;
  q.bolsa = [];
  q.plata = 0;
  poner(m, { x: 344, y: 1420 });
  m.minuto += CASA.repone - 100;
  bien(m);
  paso(m);
  assert.equal(q.plata, 0);
  m.minuto += 200;
  paso(m);
  assert.ok(q.plata > 0 && q.bolsa.length > 0);
});

/** Un rancho con cosas y vos lejos; pasa una noche. Devuelve cuánto faltó. */
function noche(semilla: number, perro: boolean): { m: Mundo; faltan: number } {
  const m = mundo(semilla);
  levantar(m, 'rancho', CAMPO);
  m.montones.push({ id: m.serie++, clase: 'suelo', pos: { x: CAMPO.x, y: CAMPO.y + 30 }, bolsa: [{ articulo: 'vara', cantidad: 30, nacio: 0, calidad: 1 }], plata: 30, obra: null, casa: null, desde: 0 });
  m.montones.push({ id: m.serie++, clase: 'escondite', pos: { x: CAMPO.x + 20, y: CAMPO.y + 30 }, bolsa: [], plata: 50, obra: null, casa: null, desde: 0 });
  if (perro) Object.assign(m.perro, { estado: 'queda', confianza: 3, comio: m.minuto + 900, pos: { ...A_MANO }, casa: { ...A_MANO } });
  hora(m, 0, 23);
  rato(m, 240);
  return { m, faltan: 30 - (m.montones[0]!.bolsa[0]?.cantidad ?? 0) };
}

test('tu rancho: a veces roban hasta un tercio, los escondites no, y al volver se avisa', () => {
  const m = hasta((s) => { const r = noche(s, false); return r.faltan ? r.m : null; });
  assert.equal(m.montones[0]!.bolsa[0]!.cantidad, 20);
  assert.equal(m.montones[0]!.plata, 20);
  assert.equal(m.montones[1]!.plata, 50);
  assert.deepEqual(m.falta, { vara: 10, plata: 10 });
  poner(m, A_MANO);
  assert.match(carteles(paso(m)), /Te robaron.*10 de vara, 10 reales/);
  assert.deepEqual(m.falta, {});
  let sin = 0, con = 0;
  for (let s = 1; s <= 400; s++) { if (noche(s, false).faltan) sin++; if (noche(s, true).faltan) con++; }
  assert.ok(sin > 30 && con < sin / 2.5, `${sin} sin perro, ${con} con perro`);
});

const junto = (m: Mundo, quien: 'pulpero' | 'curandera'): void => { poner(m, { x: PUESTOS[quien].x, y: PUESTOS[quien].y + 16 }); paso(m); };

test('la gente: regalos una vez por día, amigos que dan cada seis días y enemigos que no atienden', () => {
  const m = mundo();
  hora(m, 0, 10);
  junto(m, 'pulpero');
  const i = llevar(m, 'galleta', 5);
  assert.ok(pedir(m, { tipo: 'regalar', quien: 'pulpero', bulto: i }));
  assert.equal(m.trato.pulpero, TRATO.regalo);
  assert.equal(pedir(m, { tipo: 'regalar', quien: 'pulpero', bulto: i }), false);
  assert.equal(pedir(m, { tipo: 'regalar', quien: 'puestero', bulto: i }), false, 'no está al lado');

  m.trato.pulpero = TRATO.regala;
  const galletas = cuantos(m, 'galleta');
  hay(paso(m), 'consiguio');
  assert.equal(cuantos(m, 'galleta'), galletas + 3);
  correr(m, 1);
  assert.equal(cuantos(m, 'galleta'), galletas + 3);
  m.minuto += TRATO.cadaRegalo + 60;
  bien(m);
  paso(m);
  assert.equal(cuantos(m, 'galleta'), galletas + 6);

  m.trato.pulpero = TRATO.niega;
  m.jugador.plata = 100;
  assert.equal(pedir(m, { tipo: 'comprar', articulo: 'galleta' }), false);
  assert.equal(pedir(m, { tipo: 'vender', bulto: llevar(m, 'cuero', 1) }), false);
  // Un regalo es la única vuelta.
  m.hechos = [];
  assert.ok(pedir(m, { tipo: 'regalar', quien: 'pulpero', bulto: m.jugador.bolsa.findIndex((b) => b.articulo === 'galleta') }));
  assert.ok(m.trato.pulpero > TRATO.niega && pedir(m, { tipo: 'comprar', articulo: 'galleta' }));
  junto(m, 'curandera');
  m.trato.curandera = -80;
  m.jugador.males.sangrado = 100;
  assert.ok(pedir(m, { tipo: 'curarse' }), 'Sabina cura a cualquiera');
});

test('la gente: recordar anota, corre la voz y no se pasa de rango; el saqueo se acuerda', () => {
  const m = mundo();
  recordar(m, 'paisano', 'ayuda', 12);
  assert.equal(m.trato.paisano, 12);
  assert.ok(Math.abs(m.trato.pulpero - 3.6) < 1e-9);
  for (let i = 0; i < 80; i++) recordar(m, 'paisano', 'regalo', 50);
  assert.equal(m.trato.paisano, 100);
  assert.equal(m.hechos.length, 60);

  const s = mundo();
  hora(s, 0, 10);
  junto(s, 'pulpero');
  s.tumbas.push({ pos: { ...s.jugador.pos }, nombre: 'Otro', minuto: 0, enterrada: false, tela: 0, bolsa: [], plata: 5 });
  assert.ok(pedir(s, { tipo: 'llevar', tumba: 0, que: 'todo' }));
  assert.equal(s.trato.pulpero, TRATO.saqueo);
  assert.equal(s.hechos[0]!.que, 'saqueo');
});

const DIBUJO = [0, 0, 62, 34, 34, 62, 8, 8, 28, 0, 0];

function conCorral(semilla = 1): { m: Mundo; corral: Obra } {
  const m = nuevo(semilla);
  m.viboras = [];
  const corral = levantar(m, 'corral', { x: CAMPO.x, y: CAMPO.y });
  const v = m.vacas[0]!;
  v.pos = { x: corral.pos.x, y: corral.pos.y - 34 };
  v.estado = 'enlazada';
  m.vacas = [v];
  poner(m, { x: corral.pos.x - 26, y: corral.pos.y - 34 });
  return { m, corral };
}

test('marca: se dibuja, se pone en el corral en cinco segundos y ya no se cambia', () => {
  const { m } = conCorral();
  m.peones = [];
  assert.equal(accionPosible(m)?.tipo === 'trabajar', false, 'sin marca no hay nada que marcar');
  for (const malo of [[], [1, 2], Array(11).fill(0), Array(11).fill(2048), Array(11).fill(1.5)]) assert.equal(pedir(m, { tipo: 'marca', dibujo: malo as number[] }), false);
  assert.ok(pedir(m, { tipo: 'marca', dibujo: DIBUJO }));
  assert.ok(pedir(m, { tipo: 'marca', dibujo: DIBUJO }), 'sin animales marcados se cambia');
  assert.equal(accionPosible(m)?.tipo === 'trabajar', false, 'sin fuego no hay hierro caliente');
  levantar(m, 'fogon', { x: CAMPO.x, y: CAMPO.y + 30 }).hasta = m.minuto + 500;
  assert.equal(accionPosible(m)?.tipo, 'trabajar');
  const v = m.vacas[0]!;
  // Se marca de un tirón: mientras tanto la vaca queda sujeta.
  correr(m, 5.2, APRETAR);
  assert.ok(v.mia && v.estado === 'suelta' && v.casa);
  assert.equal(pedir(m, { tipo: 'marca', dibujo: DIBUJO }), false);
});

test('contramarca: un peón que la ve de cerca a veces la reconoce', () => {
  let limpias = 0, reclamadas = 0;
  for (let s = 1; s <= 12; s++) {
    const { m } = conCorral(s);
    const v = m.vacas[0]!;
    Object.assign(v, { estado: 'suelta', mia: true, conDueno: true, casa: { ...v.pos } });
    m.peones = [{ ...m.peones[0]!, pos: { x: v.pos.x + 30, y: v.pos.y } }];
    paso(m);
    if (v.mia) limpias++;
    else { reclamadas++; assert.ok(m.buscado > 24); assert.equal(v.casa, null); }
    const antes = v.mia;
    paso(m);
    assert.equal(v.mia, antes, 'no se vuelve a sortear enseguida');
  }
  assert.ok(limpias && reclamadas);
});

test('luz mala: sale de noche, se corre, se apaga y se cava', () => {
  const m = hasta((s) => {
    const q = mundo(s);
    poner(q, { x: 1500, y: 1200 });
    hora(q, 0, 21);
    rato(q, 65);
    return q.luz ? q : null;
  });
  const l = m.luz!;
  // Se arrima: se corre, y agachado menos.
  const corre = (agachado: boolean): number => {
    l.pos = { x: 1500, y: 1140 };
    l.origen = { ...l.pos };
    poner(m, { x: 1500, y: 1200 });
    correr(m, 0.5, { ...QUIETO, agachado });
    return 1140 - l.pos.y;
  };
  const parado = corre(false), agachado = corre(true);
  assert.ok(parado > agachado && agachado > 0);
  poner(m, { x: l.pos.x, y: l.pos.y + 10 });
  paso(m);
  assert.equal(l.estado, 'apagada');
  assert.equal(accionPosible(m)?.tipo, 'trabajar');
  correr(m, 6.2, APRETAR);
  assert.equal(m.luz, null);

  const vistos = new Set<string>();
  for (let s = 1; s <= 60 && vistos.size < 3; s++) {
    const q = mundo(s);
    poner(q, { x: 1500, y: 1200 });
    q.luz = { pos: { x: 1500, y: 1200 }, origen: { x: 1500, y: 1200 }, estado: 'apagada', hasta: q.minuto + 600 };
    const cartel = carteles(correr(q, 6.2, APRETAR));
    if (/plata/.test(cartel)) { vistos.add('plata'); assert.ok(q.jugador.plata >= 15 && q.jugador.plata <= 60); }
    if (/hueso/.test(cartel)) { vistos.add('hueso'); assert.equal(q.fama, 3); }
    if (/Nada/.test(cartel)) { vistos.add('nada'); assert.equal(q.jugador.plata + q.fama, 0); }
  }
  assert.equal(vistos.size, 3);
  // Si amanece, se va.
  m.luz = { pos: { x: 100, y: 100 }, origen: { x: 100, y: 100 }, estado: 'ronda', hasta: m.minuto + 1 };
  correr(m, 1);
  assert.equal(m.luz, null);
});

function conDueno(semilla = 1): { m: Mundo; rancho: Obra } {
  const m = mundo(semilla);
  const rancho = levantar(m, 'rancho', CAMPO);
  poner(m, A_MANO);
  paso(m);
  m.minuto += DUENO.aparece + 10;
  bien(m);
  paso(m);
  assert.equal(m.visita?.estado, 'viene');
  correr(m, 8);
  poner(m, { x: m.visita!.pos.x, y: m.visita!.pos.y + 14 });
  assert.equal(accionPosible(m)?.tipo, 'verVisita');
  return { m, rancho };
}

test('el dueño: llega a los seis días y, pagado, no vuelve', () => {
  const { m } = conDueno();
  assert.equal(pedir(m, { tipo: 'visita', que: 'pagar' }), false);
  m.jugador.plata = 40;
  assert.ok(pedir(m, { tipo: 'visita', que: 'pagar' }));
  assert.equal(m.jugador.plata, 10);
  assert.ok(m.tierra.arreglada);
  m.minuto += DUENO.vuelve * 2;
  bien(m);
  paso(m);
  paso(m);
  assert.equal(m.visita, null);
});

test('el dueño: hablarle depende de la suerte y de la fama', () => {
  const resultado = (fama: number, s: number): boolean => {
    const { m } = conDueno(s);
    m.fama = fama;
    assert.ok(pedir(m, { tipo: 'visita', que: 'hablar' }));
    assert.notEqual(m.tierra.arreglada, m.tierra.negada);
    return m.tierra.arreglada;
  };
  let buenos = 0, malos = 0;
  for (let s = 1; s <= 20; s++) { if (resultado(100, s)) buenos++; if (resultado(-100, s)) malos++; }
  assert.ok(buenos > 14 && malos < 8, `${buenos} ${malos}`);
});

test('el dueño: negado, vuelve al año y rompe lo que tiene techo', () => {
  const { m, rancho } = conDueno();
  assert.ok(pedir(m, { tipo: 'visita', que: 'negarse' }));
  m.minuto += 300;
  paso(m);
  assert.equal(m.visita, null);
  m.minuto += DUENO.vuelve;
  bien(m);
  rancho.estado = 100;
  assert.match(carteles(paso(m)), /rompieron/);
  assert.ok(rancho.estado <= 100 - DUENO.rompe && rancho.estado >= DESGASTE.minimo);
  assert.equal((m.visita as Mundo['visita'])?.estado, 'espera');
});

function amigos(m: Mundo, ...q: QuienVecino[]): void { for (const a of q) m.trato[a] = TRATO.amigo; }

test('minga: con dos amigos y carne, la obra queda hecha en ocho horas', () => {
  const m = mundo();
  hora(m, 0, 9);
  const o = levantar(m, 'enramada', CAMPO, { avance: 0, puesto: {} });
  poner(m, { x: CAMPO.x, y: CAMPO.y + 30 });
  llevar(m, 'carneAsada', 5);
  amigos(m, 'paisano', 'pulpero');
  assert.equal(pedir(m, { tipo: 'llamarGente', obra: o.id }), false, 'faltan materiales');
  o.puesto = { palo: 4, vara: 5, paja: 4 };
  m.trato.pulpero = 0;
  assert.equal(pedir(m, { tipo: 'llamarGente', obra: o.id }), false, 'un amigo no alcanza');
  m.trato.pulpero = TRATO.amigo;
  const antes = m.minuto;
  assert.ok(pedir(m, { tipo: 'llamarGente', obra: o.id }));
  assert.equal(o.avance, 1);
  assert.equal(cuantos(m, 'carneAsada'), 1);
  assert.equal(m.minuto - antes, 480);
  assert.equal(m.trato.paisano, TRATO.amigo + TRATO.minga);
  assert.equal(pedir(m, { tipo: 'llamarGente', obra: o.id }), false);
});

function bailando(semilla = 1): Mundo {
  const m = mundo(semilla);
  const rancho = levantar(m, 'rancho', CAMPO);
  hora(m, 0, 20);
  levantar(m, 'fogon', { x: CAMPO.x, y: CAMPO.y + 70 }, { hasta: m.minuto + 1440 });
  poner(m, A_MANO);
  llevar(m, 'damajuana', 1);
  llevar(m, 'carneAsada', 4);
  assert.equal(pedir(m, { tipo: 'baile', obra: rancho.id }), false, 'no hay a quién convidar');
  amigos(m, 'paisano', 'pulpero', 'puestero');
  m.trato.curandera = BAILE.trato - 1;
  assert.ok(pedir(m, { tipo: 'baile', obra: rancho.id }));
  assert.equal(cuantos(m, 'damajuana') + cuantos(m, 'carneAsada'), 0);
  paso(m);
  return m;
}
const mitad = (m: Mundo): void => { m.minuto = m.baile!.hasta - BAILE.minutos / 2 - 0.05; bien(m); paso(m); };
const terminar = (m: Mundo): void => { m.minuto = m.baile!.hasta; bien(m); paso(m); };

test('baile: vienen los que te quieren, se quedan junto al fuego y todos salen contentos', () => {
  const m = hasta((s) => { const q = bailando(s); mitad(q); return q.baile!.pelea === 'no' ? q : null; });
  assert.deepEqual(m.baile!.invitados, ['pulpero', 'paisano', 'puestero']);
  for (const quien of m.baile!.invitados) {
    const v = m.vecinos.find((q) => q.quien === quien)!;
    assert.ok(v.presente && Math.hypot(v.pos.x - CAMPO.x, v.pos.y - CAMPO.y - 70) < 70);
    assert.ok(choque(m)(v.pos.x, v.pos.y));
  }
  const fama = m.fama;
  terminar(m);
  assert.equal(m.baile, null);
  assert.equal(m.fama, fama + BAILE.fama);
  assert.equal(m.trato.paisano, TRATO.amigo + TRATO.baile);
  assert.equal(m.vida.bailes, 1);
});

test('baile: una pelea se separa o se deja, y cada cosa pesa', () => {
  const conPelea = (): Mundo => hasta((s) => { const q = bailando(s); mitad(q); return q.baile!.pelea === 'ahora' ? q : null; });
  for (const [que, trato, fama] of [['separar', 6, 3], ['dejar', -8, -3]] as const) {
    const m = conPelea();
    poner(m, { x: CAMPO.x, y: CAMPO.y + 70 });
    assert.equal(accionPosible(m)?.tipo, 'verPelea');
    assert.ok(pedir(m, { tipo: 'pelea', que }));
    assert.equal(m.trato.pulpero, TRATO.amigo + trato);
    assert.equal(m.fama, fama);
    assert.equal(pedir(m, { tipo: 'pelea', que }), false);
  }
  const m = conPelea();
  terminar(m);
  assert.equal(m.trato.pulpero, TRATO.amigo - 8 + TRATO.baile, 'ignorarla es dejarla');
});

test('herencia: quedan la marca, las vacas y el perro en el rancho; lo demás empieza de nuevo', () => {
  const m = nuevo();
  levantar(m, 'rancho', CAMPO);
  m.marca = [...DIBUJO];
  Object.assign(m.vacas[0]!, { mia: true, casa: { x: CAMPO.x, y: CAMPO.y + 40 } });
  conPerro(m, { x: 640, y: 940 });
  m.trato.paisano = 60;
  m.hechos.push({ quien: 'paisano', que: 'baile', minuto: 1 });
  m.regalos.paisano = 1;
  m.vendimia.paso = 'espera';
  m.tierra = { visto: 100, arreglada: true, negada: false };
  m.falta = { vara: 2 };
  m.luz = { pos: { x: 1, y: 1 }, origen: { x: 1, y: 1 }, estado: 'ronda', hasta: 9999 };
  m.muerte = { causa: 'sed', minuto: m.minuto };
  heredar(m, 'Reyes', ASPECTO_INICIAL);
  assert.deepEqual(m.marca, DIBUJO);
  assert.ok(m.vacas[0]!.mia);
  assert.equal(m.perro.nombre, 'Bayo');
  assert.equal(m.perro.estado, 'queda');
  assert.ok(Math.hypot(m.perro.pos.x - CAMPO.x, m.perro.pos.y - CAMPO.y) < 60);
  assert.equal(m.trato.paisano, 0);
  assert.deepEqual([m.hechos, m.regalos, m.falta], [[], {}, {}]);
  assert.equal(m.vendimia.paso, 'nada');
  assert.deepEqual([m.luz, m.visita, m.baile, m.tierra.arreglada], [null, null, null, true]);
  despejar(m);
  poner(m, { x: m.perro.pos.x + 30, y: m.perro.pos.y + 10 });
  paso(m);
  assert.equal(m.perro.estado, 'sigue', 'sigue a la persona nueva');
});

const CAMPOS = ['perro', 'vendimia', 'marca', 'trato', 'hechos', 'regalos', 'casas', 'luz', 'visita', 'baile', 'tierra', 'ronda', 'falta'] as const;

test('guardado: lo del pago va y vuelve entero', () => {
  const m = bailando();
  conPerro(m, A_MANO);
  m.marca = [...DIBUJO];
  recordar(m, 'paisano', 'regalo', 8);
  m.regalos.paisano = m.minuto;
  m.falta = { vara: 3, plata: 2 };
  m.vendimia = { paso: 'cargar', avance: 1, canastos: 2, aciertos: 0.75, golpes: 16, desde: m.minuto, anio: 1797 };
  m.luz = { pos: { x: 10, y: 20 }, origen: { x: 30, y: 40 }, estado: 'apagada', hasta: m.minuto + 60 };
  m.visita = { tipo: 'dueno', pos: { ...A_MANO }, estado: 'espera', pide: 30 };
  m.tierra = { visto: m.minuto, arreglada: false, negada: true };
  m.casas.puesto = { alerta: m.minuto + 100, repuso: m.minuto };
  m.ronda = m.minuto;
  const otro = validarMundo(JSON.parse(JSON.stringify({ version: 3, ...m })))!;
  for (const k of CAMPOS) assert.deepEqual(otro[k], m[k], k);
});

test('guardado: con basura en cualquier campo del pago queda algo sano', () => {
  const basura: unknown[] = [undefined, null, 7, -1, 1e99, NaN, 'x', true, [], [null, 3, 'a'], {}, { pos: 'no' }, { pos: { x: -5, y: 1e9 }, estado: 'otro', tipo: 'dueno' },
    { obra: 1, hasta: 1e99, invitados: ['nadie'] }, { visto: 'ayer' }, Array(11).fill(-1), Array(500).fill({ quien: 'paisano', que: 'volar', minuto: -3 }), JSON.parse('{"__proto__":{"a":1}}')];
  const sano = (m: Mundo, que: string): void => {
    assert.ok(choque(m)(m.perro.pos.x, m.perro.pos.y), que);
    assert.ok(['cimarron', 'sigue', 'queda', 'ladra', 'seFue'].includes(m.perro.estado), que);
    assert.ok(Object.values(m.trato).every((v) => v >= -100 && v <= 100), que);
    assert.ok(m.hechos.length <= 60 && m.hechos.every((h) => h.minuto >= 0), que);
    assert.ok(m.marca === null || m.marca.length === 11, que);
    assert.ok(Number.isFinite(m.ronda + m.tierra.visto + m.vendimia.avance + m.casas.chacra.alerta), que);
    assert.ok(m.baile === null || m.baile.invitados.length > 0, que);
    assert.ok(m.visita === null || choque(m)(m.visita.pos.x, m.visita.pos.y), que);
    assert.ok(Object.values(m.falta).every((n) => Number.isInteger(n) && n > 0), que);
  };
  const m = mundo();
  for (const campo of CAMPOS) {
    for (const b of basura) {
      validarPago({ [campo]: b }, m);
      sano(m, `${campo}: ${JSON.stringify(b)?.slice(0, 40)}`);
      // Y adentro de cada campo que tenga partes.
      const original = mundo()[campo] as unknown;
      const partes = original && typeof original === 'object' ? Object.keys(original) : ['pos', 'origen', 'estado', 'hasta', 'obra', 'invitados', 'pelea', 'pide', 'tipo'];
      for (const parte of partes) {
        validarPago({ [campo]: { pos: { x: 500, y: 500 }, tipo: 'dueno', [parte]: b } }, m);
        sano(m, `${campo}.${parte}`);
      }
    }
  }
  for (const b of basura) assert.doesNotThrow(() => validarPago(b, m));
});
