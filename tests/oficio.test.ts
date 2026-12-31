/** El oficio de la etapa 3: cada regla de las secciones Oficio y Herencia, con al menos un caso. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ASPECTO_INICIAL } from '../src/arte/personaje.ts';
import { buscarCamino } from '../src/sim/camino.ts';
import { TOPE, aTexto, deTexto, validarMundo } from '../src/sim/guardado.ts';
import { bajoTecho, cercaDeFogon, enPajonal, hayAgua, PAJONALES, resguardo } from '../src/sim/lugares.ts';
import { CASAS, INICIO, OBJETOS, adentroDe, libre, type Punto } from '../src/sim/mapa.ts';
import { SITIOS } from '../src/sim/sitios.ts';
import { accionPosible, avanzar, heredar, pedir, peso } from '../src/sim/mundo.ts';
import { dejarEn, montonesDe } from '../src/sim/montones.ts';
import { correrOficio } from '../src/sim/oficio.ts';
import { CUERO, FUEGO, OBRAS, TALA } from '../src/sim/numeros.ts';
import { falta, puedePlantar, terminar } from '../src/sim/obras.ts';
import { MINUTOS_DIA, fecha } from '../src/sim/tiempo.ts';
import { ARTICULOS, CLASES_OBRA, type Articulo, type Bulto, type ClaseObra, type Monton, type Mundo, type Obra } from '../src/sim/tipos.ts';
import { PLANTA, choque, choqueVaca } from '../src/sim/vivo.ts';
import { APRETAR, QUIETO, correr, despejar, hay, nuevo, poner } from './util.ts';

const bien = (m: Mundo): void => { m.jugador.cuerpo = { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 }; };
const vacio = (semilla = 1): Mundo => { const m = nuevo(semilla); despejar(m); m.vacas = []; return m; };
const hora = (m: Mundo, dia: number, h: number): void => { m.minuto = dia * MINUTOS_DIA + h * 60; };
const bulto = (a: Articulo, cantidad = 1, calidad = 1, nacio = 420): Bulto => ({ articulo: a, cantidad, nacio, calidad });
const en = (m: Mundo, a: Articulo): number => m.jugador.bolsa.findIndex((b) => b.articulo === a);
const cuantos = (b: Bulto[], a: Articulo): number => b.filter((q) => q.articulo === a).reduce((s, q) => s + q.cantidad, 0);
/** Pasa minutos de juego de un salto, con ese cielo, sin que el cuerpo lo sienta ni cambie el tiempo. */
function saltar(m: Mundo, minutos: number, clima: Mundo['clima'] = 'despejado'): void {
  const antes = m.minuto;
  const era = m.clima;
  m.clima = clima;
  m.minuto += minutos;
  correrOficio(m, antes);
  m.clima = era;
}

/** Un llano donde entra de todo, buscado una sola vez. */
let llano: Punto | undefined;
function campo(m: Mundo): Punto {
  if (llano) return llano;
  for (let y = 200; y < 1400 && !llano; y += 24)
    for (let x = 200; x < 1900; x += 40) {
      if (!puedePlantar(m, 'corral', { x, y }).motivo && !puedePlantar(m, 'corral', { x: x + 150, y }).motivo && !puedePlantar(m, 'rancho', { x, y }).motivo) { llano = { x, y }; break; }
    }
  assert.ok(llano, 'no hay llano');
  return llano;
}

/** Planta, entrega materiales y deja la obra hecha, sin trabajarla. */
function alzar(m: Mundo, clase: ClaseObra, pos: Punto): Obra {
  const r = puedePlantar(m, clase, pos);
  assert.equal(r.motivo, null, `${clase}: ${r.motivo}`);
  assert.ok(pedir(m, { tipo: 'plantar', obra: clase, pos }));
  const o = m.obras.at(-1)!;
  terminar(m, o);
  return o;
}
/** El primer lugar donde entra, buscando desde ahí. */
function hueco(m: Mundo, clase: ClaseObra, desde: Punto): Punto {
  for (let y = desde.y - 200; y < desde.y + 400; y += 12) for (let x = desde.x - 200; x < desde.x + 450; x += 16) if (!puedePlantar(m, clase, { x, y }).motivo) return { x, y };
  return assert.fail(`no entra ${clase}`);
}
/** Un rancho en el llano y quien juega adentro. */
function conRancho(m: Mundo): Obra {
  const r = alzar(m, 'rancho', campo(m));
  poner(m, { x: r.pos.x, y: r.pos.y - 26 });
  return r;
}

const arbol = (tipo: string): number => OBJETOS.findIndex((o, i) => {
  if (o.tipo !== tipo || o.fuera) return false;
  const m = nuevo();
  // Solo, con lugar seco para pararse de los dos lados, y que sea el más cercano.
  const p = { x: o.x - 16, y: o.y };
  return choque(m)(p.x, p.y) && choque(m)(o.x + 20, o.y) && libre(o.x, o.y - 1, new Set([o.id])) && !OBJETOS.some((q, j) => j !== i && ['sauce', 'espinillo', 'tala', 'coronilla', 'pajonal'].includes(q.tipo) && Math.hypot(q.x - p.x, q.y - p.y) < 30) && !hayAgua(m, p);
});

function junto(m: Mundo, i: number): void {
  m.jugador.bolsa.push(bulto('hacha'));
  poner(m, { x: OBJETOS[i]!.x - 16, y: OBJETOS[i]!.y });
}

/** Tala hasta el crujido y devuelve los golpes que hicieron falta. */
function hachar(m: Mundo, i: number): number {
  let golpes = 0;
  for (let c = 0; c < 400 && !m.arboles.some((a) => a.objeto === i && a.estado !== 'herido'); c++) {
    bien(m);
    golpes += avanzar(m, APRETAR, 0.05).filter((a) => a.tipo === 'golpe').length;
  }
  return golpes;
}

test('talar cada árbol: golpes, crujido, caída, montón, tocón y paso libre', () => {
  for (const tipo of ['sauce', 'espinillo', 'tala', 'coronilla'] as const) {
    const i = arbol(tipo);
    assert.ok(i >= 0, tipo);
    const m = vacio();
    m.semilla = 4;
    junto(m, i);
    const o = OBJETOS[i]!;
    assert.equal(choque(m)(o.x, o.y - 1), false);
    assert.deepEqual(accionPosible(m), { tipo: 'trabajar', tarea: 'talar', id: i, avance: 0 });
    assert.equal(hachar(m, i), TALA.golpes[tipo], tipo);
    assert.equal(m.arboles[0]!.estado, 'cayendo');
    // Salvo mala suerte, para el lado contrario.
    const lado = m.arboles[0]!.lado;
    poner(m, { x: o.x - lado * 20, y: o.y });
    const a = correr(m, TALA.cruje + 0.1);
    hay(a, 'cayo');
    assert.equal(m.arboles[0]!.estado, 'tocon');
    assert.equal(m.jugador.cuerpo.salud, 100);
    assert.equal(m.vida.arboles, 1);
    assert.ok(choque(m)(o.x, o.y - 1), 'se puede pasar por donde estaba');
    assert.ok(buscarCamino({ x: o.x - 24, y: o.y }, { x: o.x, y: o.y - 2 }, choque(m)).length > 0);
    const q = m.montones[0]!;
    for (const [art, n] of Object.entries(TALA.da[tipo])) assert.equal(cuantos(q.bolsa, art as Articulo), n, `${tipo} ${art}`);
    assert.ok(choque(m)(q.pos.x, q.pos.y));
    // A los dos años vuelve.
    poner(m, INICIO);
    saltar(m, TALA.vuelve - 100);
    assert.equal(m.arboles.length, 1);
    saltar(m, 200);
    assert.equal(m.arboles.length, 0);
    assert.equal(choque(m)(o.x, o.y - 1), false);
  }
});

test('el árbol puede caerte encima; los golpes quedan; el ombú no se tala y sin hacha tampoco', () => {
  const i = arbol('tala');
  let encima = 0;
  for (let s = 1; s <= 100; s++) {
    const m = vacio(s);
    junto(m, i);
    m.arboles.push({ objeto: i, golpes: TALA.golpes.tala - 1, estado: 'herido', cae: 0, lado: 1, desde: 0 });
    hachar(m, i);
    if (m.arboles[0]!.lado === -1) encima++;
    if (s > 100 || encima !== 1 || m.arboles[0]!.lado !== -1) continue;
    const a = correr(m, TALA.cruje + 0.1);
    hay(a, 'herida');
    assert.ok(Math.abs(m.jugador.cuerpo.salud - (100 - TALA.dano)) < 0.5);
    const muere = vacio(s);
    junto(muere, i);
    muere.arboles.push({ objeto: i, golpes: 0, estado: 'cayendo', cae: 0.05, lado: -1, desde: 0 });
    muere.jugador.cuerpo.salud = 20;
    correr(muere, 0.2);
    assert.equal(muere.muerte?.causa, 'arbol');
  }
  assert.ok(encima > 15 && encima < 45, `${encima}`);

  const m = vacio();
  junto(m, i);
  correr(m, 2, APRETAR);
  assert.equal(m.arboles[0]!.golpes, 2);
  correr(m, 5);
  assert.equal(m.arboles[0]!.golpes, 2);
  m.jugador.bolsa.splice(en(m, 'hacha'), 1);
  const sinHacha = accionPosible(m);
  assert.ok(sinHacha?.tipo === 'trabajar' && sinHacha.tarea === 'ramas', 'sin hacha solo salen varas');
  const ombu = OBJETOS.find((o) => o.tipo === 'ombu')!;
  junto(m, i);
  poner(m, { x: ombu.x - 20, y: ombu.y });
  const a = accionPosible(m);
  assert.ok(!(a?.tipo === 'trabajar' && a.tarea === 'talar' && OBJETOS[a.id]!.tipo === 'ombu'));
});

test('el tocón no vuelve con alguien parado ni con una obra encima', () => {
  const m = vacio();
  const i = arbol('tala');
  const o = OBJETOS[i]!;
  m.arboles.push({ objeto: i, golpes: 0, estado: 'tocon', cae: 0, lado: 1, desde: 0 });
  poner(m, { x: o.x, y: o.y - 1 });
  saltar(m, TALA.vuelve + 10);
  assert.equal(m.arboles.length, 1);
  poner(m, INICIO);
  m.obras.push({ id: 90, clase: 'percha', pos: { x: o.x, y: o.y }, puesto: {}, avance: 0, estado: 100, cueros: [], sol: 0, desde: 0, hasta: 0, cosecha: 0 });
  saltar(m, 10);
  assert.equal(m.arboles.length, 1);
  m.obras = [];
  saltar(m, 10);
  assert.equal(m.arboles.length, 0);
});

test('el monte no vuelve pegado a una obra: la partida se sigue pudiendo cargar', () => {
  const m = vacio();
  const f = alzar(m, 'fogon', campo(m));
  const i = OBJETOS.findIndex((o) => o.tipo === 'tala' && !o.fuera);
  const o = OBJETOS[i]!;
  // Un tocón justo afuera del margen, pero con el tronco asomando.
  f.pos = { x: o.x - 24, y: o.y };
  m.arboles.push({ objeto: i, golpes: 0, estado: 'tocon', cae: 0, lado: 1, desde: 0 });
  saltar(m, TALA.vuelve + 10);
  assert.equal(m.arboles.length, 1);
});

test('paja: con facón, 3 s, 4 a la bolsa, no esconde y vuelve en dos días; primero la yarará', () => {
  const m = vacio();
  const p = PAJONALES.find((q) => choque(m)(q.x, q.y) && !hayAgua(m, q) && !OBJETOS.some((o) => o.tipo === 'pajonal' && o !== q && Math.hypot(o.x - q.x, o.y - q.y) < 30))!;
  poner(m, p);
  assert.ok(enPajonal(m, p));
  const a = accionPosible(m);
  assert.ok(a?.tipo === 'trabajar' && a.tarea === 'paja');
  correr(m, 2.9, APRETAR);
  assert.equal(cuantos(m.jugador.bolsa, 'paja'), 0);
  correr(m, 0.2, APRETAR);
  assert.equal(cuantos(m.jugador.bolsa, 'paja'), 4);
  assert.equal(enPajonal(m, p), false);
  assert.notEqual(accionPosible(m)?.tipo, 'trabajar');
  poner(m, INICIO);
  saltar(m, 2881);
  assert.ok(enPajonal(m, p) && !m.cortados.length);
  poner(m, p);
  m.viboras = [{ id: 1, pos: { x: p.x + 28, y: p.y }, espejo: false, estado: 'quieta' }];
  assert.equal(accionPosible(m)?.tipo, 'matarVibora');
});

test('obra completa de cada clase: poner, agua, trabajar soltando y seguir, y lo que queda', () => {
  const m = vacio();
  const c = campo(m);
  const r = { x: Math.round((c.x - 8) / 16) * 16 + 8, y: c.y };
  const lugares: Record<ClaseObra, Punto> = {
    rancho: r, catre: { x: r.x - 34, y: r.y - 38 }, arcon: { x: r.x - 8, y: r.y - 40 }, estante: { x: r.x + 14, y: r.y - 41 }, mesa: { x: r.x + 36, y: r.y - 26 }, percha: { x: r.x + 40, y: r.y - 45 },
    corral: { x: c.x + 150, y: c.y }, enramada: { x: 0, y: 0 }, fogon: { x: 0, y: 0 }, pozo: { x: 0, y: 0 }, estaqueadero: { x: 0, y: 0 }, noque: { x: 0, y: 0 }, parral: { x: 0, y: 0 },
  };
  const orden: ClaseObra[] = ['rancho', 'catre', 'arcon', 'estante', 'mesa', 'percha', 'corral', 'enramada', 'fogon', 'pozo', 'estaqueadero', 'noque', 'parral'];
  assert.deepEqual([...orden].sort(), [...CLASES_OBRA].sort());
  for (const clase of orden) {
    if (lugares[clase].x === 0) lugares[clase] = hueco(m, clase, c);
    assert.ok(pedir(m, { tipo: 'plantar', obra: clase, pos: lugares[clase] }), `${clase}: ${puedePlantar(m, clase, lugares[clase]).motivo}`);
    const o = m.obras.at(-1)!;
    assert.deepEqual(falta(o), OBRAS[clase].cuesta);
    poner(m, { x: o.pos.x, y: o.pos.y + 6 });
    m.jugador.bolsa = [bulto('facon'), bulto('chifle')];
    assert.equal(accionPosible(m)?.tipo, 'verObra', clase);
    assert.equal(pedir(m, { tipo: 'poner', obra: o.id }), false);
    // Se entrega en dos tandas.
    m.jugador.bolsa = [bulto('facon'), bulto('chifle')];
    const [primero, n] = Object.entries(OBRAS[clase].cuesta)[0] as [Articulo, number];
    m.jugador.bolsa.push(bulto(primero, 1));
    assert.ok(pedir(m, { tipo: 'poner', obra: o.id }));
    assert.equal(falta(o)[primero], n > 1 ? n - 1 : undefined);
    for (const [art, q] of Object.entries(falta(o))) m.jugador.bolsa.push(bulto(art as Articulo, q + 2));
    if (Object.keys(falta(o)).length) assert.ok(pedir(m, { tipo: 'poner', obra: o.id }));
    assert.deepEqual(falta(o), {});
    if (OBRAS[clase].agua) {
      m.jugador.chifle = OBRAS[clase].agua - 1;
      assert.equal(accionPosible(m)?.tipo, 'verObra', 'sin agua no se empieza');
    }
    m.jugador.chifle = 4;
    const a = accionPosible(m);
    assert.ok(a?.tipo === 'trabajar' && a.tarea === 'levantar' && a.id === o.id, clase);
    bien(m);
    correr(m, OBRAS[clase].segundos / 2, APRETAR, () => bien(m));
    assert.ok(o.avance > 0.4 && o.avance < 0.6, `${clase} ${o.avance}`);
    correr(m, 1, QUIETO);
    assert.ok(o.avance < 0.6);
    correr(m, OBRAS[clase].segundos / 2 + 0.2, APRETAR, () => bien(m));
    assert.equal(o.avance, 1, clase);
    assert.equal(m.jugador.chifle, 4 - OBRAS[clase].agua);
    assert.ok(choque(m)(m.jugador.pos.x, m.jugador.pos.y), `${clase}: nadie adentro`);
    correr(m, 0.1);
  }
  assert.equal(m.vida.obras, orden.length);
  assert.equal(m.montones.filter((q) => q.obra !== null).length, 2);
  // Con todo levantado se entra por la puerta y se llega a cada cosa.
  const rancho = m.obras[0]!;
  const desde = { x: rancho.pos.x, y: rancho.pos.y + 40 };
  const camino = buscarCamino(desde, { x: rancho.pos.x, y: rancho.pos.y - 20 }, choque(m));
  assert.ok(camino.length && adentroDe(rancho.pos, camino.at(-1)!), 'camino por la puerta');
});

test('lugares inválidos, con su motivo', () => {
  const m = vacio();
  const no = (clase: ClaseObra, p: Punto, motivo: RegExp): void => {
    assert.match(puedePlantar(m, clase, p).motivo ?? 'entra', motivo, `${clase} ${p.x},${p.y}`);
    const antes = m.obras.length;
    assert.equal(pedir(m, { tipo: 'plantar', obra: clase, pos: p }), false);
    assert.equal(m.obras.length, antes);
  };
  no('fogon', { x: 885, y: 400 }, /agua/);
  // Donde hay, o va a haber, un pueblo.
  no('fogon', SITIOS.find((q) => q.id === 'trinidad' || q.clase === 'pueblo')!.pos, /papeles/);
  no('fogon', { x: CASAS[0].x + 100, y: CASAS[0].y }, /casa ajena/);
  no('fogon', { x: 470, y: 640 }, /casa ajena/);
  no('fogon', { x: 1330, y: 420 }, /casa ajena/);
  no('fogon', INICIO, /paso de todos|medio|ajena/);
  no('fogon', { x: NaN, y: 3 }, /no se puede/);
  no('mesa', campo(m), /adentro del rancho/);
  const t = OBJETOS[arbol('tala')]!;
  no('estaqueadero', t, /medio|pasto|agua|ajena|borde/);
  assert.equal(puedePlantar(m, 'rancho', campo(m)).pos.x % 16, 8);
  const r = conRancho(m);
  no('pozo', { x: r.pos.x + 30, y: r.pos.y }, /encima|adentro/);
  no('mesa', { x: r.pos.x, y: r.pos.y - 14 }, /puerta/);
  no('mesa', { x: r.pos.x + 46, y: r.pos.y - 30 }, /adentro del rancho/);
  alzar(m, 'mesa', { x: r.pos.x - 34, y: r.pos.y - 28 });
  no('mesa', { x: r.pos.x - 30, y: r.pos.y - 28 }, /ya hay/);
  // Muebles que dejarían un rincón sin salida.
  m.obras.length = 1;
  alzar(m, 'estante', { x: r.pos.x - 12, y: r.pos.y - 41 });
  alzar(m, 'estante', { x: r.pos.x - 36, y: r.pos.y - 10 });
  no('mesa', { x: r.pos.x - 35, y: r.pos.y - 35 }, /pasar/);
  m.tumbas.push({ pos: { x: r.pos.x + 150, y: r.pos.y - 5 }, nombre: 'Ana', minuto: 1, enterrada: true, tela: 0, bolsa: [], plata: 0 });
  no('fogon', m.tumbas[0]!.pos, /muerto/);
});

test('al terminar nadie queda encerrado: entidades afuera y vacas fuera del rancho', () => {
  for (const clase of ['rancho', 'corral', 'pozo', 'enramada'] as const) {
    const m = nuevo();
    despejar(m);
    const c = campo(m);
    assert.ok(pedir(m, { tipo: 'plantar', obra: clase, pos: c }));
    const o = m.obras[0]!;
    const pared = clase === 'enramada' ? { x: o.pos.x - 35, y: o.pos.y - 1 } : clase === 'pozo' ? { x: o.pos.x, y: o.pos.y - 3 } : { x: o.pos.x - 30, y: o.pos.y - 2 };
    poner(m, pared);
    m.vacas[0]!.pos = { x: o.pos.x, y: o.pos.y - 25 };
    m.vacas[1]!.pos = { ...pared };
    terminar(m, o);
    assert.ok(choque(m)(m.jugador.pos.x, m.jugador.pos.y));
    for (const v of m.vacas) assert.ok(choqueVaca(m)(v.pos.x, v.pos.y));
    const lejos = { x: o.pos.x, y: o.pos.y + 90 };
    for (const p of [m.jugador.pos, ...(clase === 'rancho' ? [m.vacas[0]!.pos, m.vacas[1]!.pos] : [])]) {
      const camino = buscarCamino(p, lejos, choque(m));
      assert.ok(camino.length && Math.hypot(camino.at(-1)!.x - lejos.x, camino.at(-1)!.y - lejos.y) < 20, `${clase}: encerrado`);
    }
    if (clase === 'rancho') assert.ok(!adentroDe(o.pos, m.vacas[0]!.pos));
  }
});

test('el rancho: techo, sueño en el piso, sobre cueros y en catre, gotera y percha', () => {
  const m = vacio();
  const r = conRancho(m);
  assert.ok(bajoTecho(m, m.jugador.pos));
  const dormir = (): number => {
    m.jugador.cuerpo.sueno = 20;
    assert.equal(accionPosible(m)?.tipo, 'dormir');
    m.jugador.durmiendo = true;
    const antes = m.jugador.cuerpo.sueno;
    for (let i = 0; i < 4; i++) avanzar(m, QUIETO, 0.05);
    m.jugador.durmiendo = false;
    return m.jugador.cuerpo.sueno - antes;
  };
  const piso = dormir();
  dejarEn(m, m.jugador.pos, [bulto('cueroSeco', 2)], 0);
  assert.equal(m.montones[0]!.clase, 'pila');
  poner(m, { x: r.pos.x + 20, y: r.pos.y - 20 });
  assert.ok(Math.abs(dormir() / piso - 1.2) < 0.01);
  alzar(m, 'catre', { x: r.pos.x - 34, y: r.pos.y - 38 });
  poner(m, { x: r.pos.x + 20, y: r.pos.y - 20 });
  assert.ok(Math.abs(dormir() / piso - 1.6) < 0.01);

  assert.equal(resguardo(m, m.jugador.pos), 1);
  r.estado = 44;
  assert.equal(resguardo(m, m.jugador.pos), 0.5);
  m.jugador.ropa.torso.agua = 0;
  const mojado = (): number => { const antes = m.jugador.ropa.torso.agua; correr(m, 10, QUIETO, () => { m.clima = 'lluvia'; bien(m); }); return m.jugador.ropa.torso.agua - antes; };
  assert.ok(Math.abs(mojado() - 4) < 0.3);
  r.estado = 100;
  m.jugador.ropa.torso.agua = 0;
  assert.equal(mojado(), 0);

  // Sin percha ni fuego no se cuelga.
  assert.equal(pedir(m, { tipo: 'colgar', prenda: 'torso' }), false);
  alzar(m, 'percha', { x: r.pos.x + 40, y: r.pos.y - 45 });
  poner(m, { x: r.pos.x + 20, y: r.pos.y - 20 });
  m.jugador.ropa.torso.agua = 100;
  assert.ok(pedir(m, { tipo: 'colgar', prenda: 'torso' }));
  correr(m, 20, QUIETO, () => { m.clima = 'lluvia'; bien(m); });
  assert.ok(Math.abs(100 - m.jugador.ropa.torso.agua - 8) < 0.3, `${m.jugador.ropa.torso.agua}`);
});

test('comer al lado de la mesa suma 5', () => {
  const m = vacio();
  const r = conRancho(m);
  alzar(m, 'mesa', { x: r.pos.x - 34, y: r.pos.y - 28 });
  poner(m, { x: r.pos.x - 30, y: r.pos.y - 15 });
  m.jugador.cuerpo.comida = 10;
  assert.ok(pedir(m, { tipo: 'comer', bulto: en(m, 'galleta') }));
  assert.equal(m.jugador.cuerpo.comida, 30);
});

test('fogón: arde con leña, se carga hasta el tope y la lluvia lo apaga al doble si está al aire', () => {
  const m = vacio();
  const f = alzar(m, 'fogon', campo(m));
  poner(m, { x: f.pos.x, y: f.pos.y + 12 });
  assert.ok(cercaDeFogon(m, m.jugador.pos));
  assert.equal(pedir(m, { tipo: 'echarLena', obra: f.id }), false);
  m.jugador.bolsa.push(bulto('lena', 9));
  let veces = 0;
  while (pedir(m, { tipo: 'echarLena', obra: f.id })) veces++;
  assert.equal(f.hasta - m.minuto, FUEGO.tope);
  assert.equal(veces, 4);
  saltar(m, 100, 'lluvia');
  assert.ok(Math.abs(f.hasta - m.minuto - (FUEGO.tope - 200)) < 1);
  saltar(m, 100);
  assert.ok(Math.abs(f.hasta - m.minuto - (FUEGO.tope - 300)) < 1);
  saltar(m, 2000);
  assert.equal(cercaDeFogon(m, m.jugador.pos), false);
  // Bajo la enramada no se moja.
  const e = alzar(m, 'enramada', { x: f.pos.x, y: f.pos.y + 16 });
  assert.ok(bajoTecho(m, f.pos) && e);
  f.hasta = m.minuto + 600;
  saltar(m, 100, 'lluvia');
  assert.ok(Math.abs(f.hasta - m.minuto - 500) < 1);
});

test('pozo, corral y desgaste: se gasta, repara debajo de 80 y nunca baja de 5', () => {
  const m = nuevo();
  despejar(m);
  const c = campo(m);
  const p = alzar(m, 'pozo', c);
  poner(m, { x: c.x, y: c.y + 14 });
  assert.ok(hayAgua(m, m.jugador.pos));
  m.jugador.cuerpo.agua = 50;
  assert.equal(accionPosible(m)?.tipo, 'tomarAgua');

  const corral = alzar(m, 'corral', { x: c.x + 150, y: c.y });
  const v = m.vacas[0]!;
  v.mia = true;
  v.pos = { x: corral.pos.x, y: corral.pos.y - 35 };
  v.casa = null;
  saltar(m, 1);
  assert.ok(v.casa);
  poner(m, INICIO);
  correr(m, 60, QUIETO, () => bien(m));
  assert.ok(Math.abs(v.pos.x - corral.pos.x) < 56 && v.pos.y < corral.pos.y && v.pos.y > corral.pos.y - 70, 'la vaca se queda');

  const e = alzar(m, 'enramada', hueco(m, 'enramada', c));
  p.estado = e.estado = 100;
  saltar(m, MINUTOS_DIA);
  assert.ok(Math.abs(e.estado - 98.8) < 0.01 && Math.abs(p.estado - 98.8) < 0.01);
  saltar(m, 120, 'tormenta');
  assert.ok(Math.abs(e.estado - (98.8 - 0.1 - 10)) < 0.01, `${e.estado}`);
  assert.ok(p.estado > 98);
  saltar(m, MINUTOS_DIA * 200);
  assert.deepEqual([e.estado, p.estado], [5, 5]);

  e.estado = 79;
  poner(m, { x: e.pos.x, y: e.pos.y });
  m.jugador.bolsa = [bulto('facon'), bulto('paja', 2)];
  bien(m);
  const a = accionPosible(m);
  assert.ok(a?.tipo === 'trabajar' && a.tarea === 'reparar');
  correr(m, 4.1, APRETAR, () => bien(m));
  assert.ok(e.estado > 99.9);
  assert.equal(cuantos(m.jugador.bolsa, 'paja'), 1);
  e.estado = 80;
  assert.notEqual(accionPosible(m)?.tipo, 'trabajar');
  // El pozo no lleva techo: va una vara.
  p.estado = 50;
  poner(m, { x: c.x, y: c.y + 14 });
  m.jugador.bolsa.push(bulto('vara'));
  correr(m, 0.1);
  correr(m, 4.1, APRETAR, () => bien(m));
  assert.ok(p.estado > 74);
  assert.equal(cuantos(m.jugador.bolsa, 'vara'), 0);
});

test('parral: uva a los tres años, de febrero a abril, una vez por año, y dos damajuanas a los dos días', () => {
  const m = vacio();
  const p = alzar(m, 'parral', campo(m));
  poner(m, { x: p.pos.x, y: p.pos.y + 10 });
  const marzo = (anios: number): void => { hora(m, anios * 12, 10); };
  marzo(2);
  assert.notEqual(accionPosible(m)?.tipo, 'trabajar');
  marzo(3);
  assert.ok(fecha(m).mes === 2);
  p.estado = 100;
  const a = accionPosible(m);
  assert.ok(a?.tipo === 'trabajar' && a.tarea === 'cosechar');
  correr(m, 10.1, APRETAR, () => bien(m));
  assert.equal(p.cosecha, fecha(m).anio);
  assert.notEqual(accionPosible(m)?.tipo, 'trabajar');
  saltar(m, 2 * MINUTOS_DIA - 60);
  assert.equal(m.montones.length, 0);
  saltar(m, 120);
  assert.equal(cuantos(m.montones[0]!.bolsa, 'damajuana'), 2);
  marzo(4);
  hora(m, 4 * 12 + 4, 10); // julio
  p.estado = 100;
  assert.notEqual(accionPosible(m)?.tipo, 'trabajar');
});

test('tirar deja en el suelo y se junta; un montón vacío desaparece; peso y topes', () => {
  const m = vacio();
  poner(m, campo(m));
  assert.ok(pedir(m, { tipo: 'tirar', bulto: en(m, 'galleta') }));
  poner(m, { x: m.jugador.pos.x + 10, y: m.jugador.pos.y });
  assert.ok(pedir(m, { tipo: 'tirar', bulto: en(m, 'lazo') }));
  assert.equal(m.montones.length, 1);
  poner(m, { x: m.jugador.pos.x + 20, y: m.jugador.pos.y });
  assert.ok(pedir(m, { tipo: 'tirar', bulto: en(m, 'chifle') }));
  assert.equal(m.montones.length, 2);
  const [q, otro] = m.montones as [Monton, Monton];
  poner(m, q.pos);
  assert.equal(accionPosible(m)?.tipo, 'verMonton');
  assert.ok(pedir(m, { tipo: 'sacar', monton: q.id, que: 'todo' }));
  assert.ok(!m.montones.includes(q));
  assert.equal(pedir(m, { tipo: 'sacar', monton: q.id, que: 0 }), false);
  poner(m, { x: 0, y: 0 });
  assert.equal(pedir(m, { tipo: 'sacar', monton: otro.id, que: 0 }), false, 'de lejos no');

  poner(m, campo(m));
  m.montones = [];
  const troncos = dejarEn(m, m.jugador.pos, [bulto('palo', 20)], 7)!;
  for (const malo of [-1, 5, 1.5, NaN]) assert.equal(pedir(m, { tipo: 'sacar', monton: troncos.id, que: malo }), false);
  assert.ok(pedir(m, { tipo: 'sacar', monton: troncos.id, que: 'todo' }));
  assert.ok(peso(m) <= 50 && peso(m) > 42, `${peso(m)}`);
  assert.equal(m.jugador.plata, 7);
  assert.equal(pedir(m, { tipo: 'sacar', monton: troncos.id, que: 0 }), false);
  assert.equal(cuantos(troncos.bolsa, 'palo') + cuantos(m.jugador.bolsa, 'palo'), 20);

  // Arcón y estante: lo que entra por peso; vacíos siguen.
  const h = vacio();
  const r = conRancho(h);
  for (const [clase, kilos, x] of [['arcon', 200, -36], ['estante', 100, 36]] as const) {
    const o = alzar(h, clase, { x: r.pos.x + x, y: r.pos.y - 28 });
    const caja = h.montones.find((c) => c.obra === o.id)!;
    poner(h, { x: o.pos.x - Math.sign(x) * 4, y: o.pos.y + 10 });
    assert.deepEqual(accionPosible(h), { tipo: 'verMonton', monton: caja.id });
    for (let i = 0; i < 30; i++) {
      h.jugador.bolsa = [bulto('damajuana', 2)];
      pedir(h, { tipo: 'meter', monton: caja.id, bulto: 0 });
    }
    assert.equal(cuantos(caja.bolsa, 'damajuana'), kilos / 20);
    h.jugador.plata = 5;
    assert.ok(pedir(h, { tipo: 'meter', monton: caja.id, bulto: 'plata' }));
    assert.equal(caja.plata, 5);
    caja.bolsa = [bulto('facon')];
    h.jugador.bolsa = [];
    assert.ok(pedir(h, { tipo: 'sacar', monton: caja.id, que: 'todo' }));
    assert.ok(h.montones.includes(caja), 'el mueble queda');
  }

  // Con la lista llena se pierde lo tirado más viejo, no se pasa del tope.
  const lleno = vacio();
  for (let i = 0; i < 80; i++) {
    lleno.minuto += 1;
    assert.ok(dejarEn(lleno, { x: 100 + (i % 20) * 30, y: 500 + Math.floor(i / 20) * 30 }, [bulto('palo')], 0));
  }
  assert.equal(lleno.montones.length, 60);
});

test('lo que queda al aire se arruina: la carne a los dos días; herramientas, madera y plata no', () => {
  const m = vacio();
  poner(m, campo(m));
  const q = dejarEn(m, m.jugador.pos, [bulto('carneAsada', 2, 1, 420), bulto('carneCruda', 1, 1, 420), bulto('hacha'), bulto('palo')], 4)!;
  saltar(m, 2800);
  assert.equal(q.bolsa.length, 4);
  saltar(m, 100);
  assert.deepEqual(q.bolsa.map((b) => b.articulo), ['hacha', 'palo']);
  assert.equal(q.plata, 4);
  const solo = dejarEn(m, { x: m.jugador.pos.x + 30, y: m.jugador.pos.y }, [bulto('carneCruda', 1, 1, 0)], 0)!;
  saltar(m, 1);
  assert.ok(!m.montones.includes(solo));
});

test('esconder y cavar: 20 minutos, no se ve, y en otro lado no hay nada', () => {
  const m = vacio();
  poner(m, campo(m));
  m.jugador.plata = 30;
  const antes = m.minuto;
  assert.ok(pedir(m, { tipo: 'esconder', que: 'plata' }));
  assert.ok(Math.abs(m.minuto - antes - 20) < 0.01);
  assert.ok(pedir(m, { tipo: 'esconder', que: en(m, 'lazo') }));
  assert.equal(m.jugador.plata, 0);
  assert.equal(m.montones.length, 1);
  assert.equal(m.montones[0]!.clase, 'escondite');
  assert.notEqual(accionPosible(m)?.tipo, 'verMonton');
  assert.equal(pedir(m, { tipo: 'sacar', monton: m.montones[0]!.id, que: 'todo' }), false);
  assert.equal(montonesDe(m, { pos: m.jugador.pos } as Obra).length, 0);
  assert.equal(pedir(m, { tipo: 'esconder', que: en(m, 'facon') }), false, 'el facón con el que se cava');
  const sitio = { ...m.jugador.pos };
  poner(m, { x: sitio.x + 30, y: sitio.y });
  const t = m.minuto;
  assert.ok(pedir(m, { tipo: 'cavar' }));
  assert.ok(m.minuto > t + 19);
  assert.ok(correr(m, 0.05).some((a) => a.tipo === 'cartel' && /nada/.test(a.texto)));
  assert.equal(m.montones[0]!.clase, 'escondite');
  poner(m, { x: sitio.x + 10, y: sitio.y });
  assert.ok(pedir(m, { tipo: 'cavar' }));
  assert.equal(m.montones[0]!.clase, 'suelo');
  assert.equal(accionPosible(m)?.tipo, 'verMonton');
  assert.ok(pedir(m, { tipo: 'sacar', monton: m.montones[0]!.id, que: 'todo' }));
  assert.equal(m.jugador.plata, 30);
  const sin = vacio();
  sin.jugador.bolsa = [bulto('lazo')];
  assert.equal(pedir(sin, { tipo: 'esconder', que: 0 }), false);
});

test('cuero fresco: aguanta un día y después pierde, en la bolsa o tirado', () => {
  const m = vacio();
  poner(m, campo(m));
  const nacio = Math.floor(m.minuto);
  m.jugador.bolsa.push(bulto('cuero', 1, 1, nacio));
  dejarEn(m, m.jugador.pos, [bulto('cueroMarcado', 1, 1, nacio)], 0);
  saltar(m, 1400);
  assert.equal(m.jugador.bolsa.at(-1)!.calidad, 1);
  saltar(m, 40 + MINUTOS_DIA);
  assert.ok(Math.abs(m.jugador.bolsa.at(-1)!.calidad - 0.7) < 0.02);
  assert.ok(Math.abs(m.montones[0]!.bolsa[0]!.calidad - 0.7) < 0.02);
});

test('estaqueado: junta sol, la lluvia le saca, y sale seco', () => {
  const m = vacio();
  const e = alzar(m, 'estaqueadero', campo(m));
  poner(m, { x: e.pos.x, y: e.pos.y + 6 });
  assert.equal(accionPosible(m)?.tipo, 'verObra');
  hora(m, 1, 9);
  m.jugador.bolsa.push(bulto('cueroSeco'), bulto('cueroMarcado', 2, 1, Math.floor(m.minuto)));
  assert.equal(pedir(m, { tipo: 'cargarCuero', obra: e.id, bulto: en(m, 'cueroSeco') }), false);
  assert.ok(pedir(m, { tipo: 'cargarCuero', obra: e.id, bulto: en(m, 'cueroMarcado') }));
  assert.equal(pedir(m, { tipo: 'cargarCuero', obra: e.id, bulto: en(m, 'cueroMarcado') }), false, 'entra uno');
  saltar(m, 60, 'lluvia');
  assert.equal(e.sol, 0);
  assert.ok(Math.abs(e.cueros[0]!.calidad - 0.9) < 0.001);
  saltar(m, 200);
  assert.ok(Math.abs(e.sol - 200) < 0.01);
  // De noche no junta.
  hora(m, 1, 23);
  saltar(m, 60);
  assert.ok(Math.abs(e.sol - 200) < 0.01);
  hora(m, 2, 9);
  saltar(m, 250);
  assert.equal(e.cueros[0]!.articulo, 'cueroSecoMarcado');
  assert.ok(pedir(m, { tipo: 'sacarCueros', obra: e.id }));
  assert.equal(e.cueros.length, 0);
  assert.equal(m.jugador.bolsa.find((b) => b.articulo === 'cueroSecoMarcado')!.calidad, 0.9);
});

test('pila: bajo techo, la polilla entra al año y airear la renueva', () => {
  const m = vacio();
  conRancho(m);
  m.jugador.bolsa.push(bulto('cueroSeco', 3));
  assert.ok(pedir(m, { tipo: 'tirar', bulto: en(m, 'cueroSeco') }));
  const q = m.montones[0]!;
  assert.equal(q.clase, 'pila');
  assert.ok(pedir(m, { tipo: 'tirar', bulto: en(m, 'galleta') }));
  assert.equal(m.montones[1]!.clase, 'suelo');
  assert.equal(pedir(m, { tipo: 'meter', monton: q.id, bulto: en(m, 'facon') }), false);
  saltar(m, CUERO.polilla - 10);
  assert.equal(q.bolsa[0]!.calidad, 1);
  saltar(m, 10 + 5 * MINUTOS_DIA);
  assert.ok(Math.abs(q.bolsa[0]!.calidad - 0.9) < 0.001);
  assert.ok(pedir(m, { tipo: 'airear', monton: q.id }));
  saltar(m, 5 * MINUTOS_DIA);
  assert.ok(Math.abs(q.bolsa[0]!.calidad - 0.9) < 0.001);
});

test('noque: cuatro con corteza y agua, suela a los tres días, la mitad pasados nueve; lazo y botas', () => {
  const curtir = (dias: number): Mundo => {
    const m = vacio();
    const n = alzar(m, 'noque', campo(m));
    poner(m, { x: n.pos.x, y: n.pos.y + 6 });
    m.jugador.bolsa = [bulto('facon'), bulto('cueroSeco', 5)];
    assert.equal(pedir(m, { tipo: 'cargarCuero', obra: n.id, bulto: 1 }), false, 'sin corteza');
    m.jugador.bolsa.push(bulto('corteza', 6));
    m.jugador.chifle = 0;
    assert.equal(pedir(m, { tipo: 'cargarCuero', obra: n.id, bulto: 1 }), false, 'sin agua');
    m.jugador.chifle = 4;
    for (let i = 0; i < 4; i++) assert.ok(pedir(m, { tipo: 'cargarCuero', obra: n.id, bulto: en(m, 'cueroSeco') }));
    assert.equal(pedir(m, { tipo: 'cargarCuero', obra: n.id, bulto: en(m, 'cueroSeco') }), false, 'lleno');
    assert.deepEqual([n.cueros.length, cuantos(m.jugador.bolsa, 'corteza'), m.jugador.chifle], [4, 2, 0]);
    saltar(m, dias * MINUTOS_DIA);
    assert.ok(pedir(m, { tipo: 'sacarCueros', obra: n.id }));
    return m;
  };
  assert.equal(cuantos(curtir(1).jugador.bolsa, 'cueroSeco'), 5);
  const bueno = curtir(3.1);
  assert.equal(cuantos(bueno.jugador.bolsa, 'suela'), 4);
  assert.equal(bueno.jugador.bolsa.find((b) => b.articulo === 'suela')!.calidad, 1);
  assert.equal(curtir(9.1).jugador.bolsa.find((b) => b.articulo === 'suela')!.calidad, CUERO.pasado);

  const m = bueno;
  m.jugador.bolsa = m.jugador.bolsa.filter((b) => b.articulo === 'suela');
  assert.ok(pedir(m, { tipo: 'fabricar', que: 'lazo' }));
  m.jugador.ropa.botas = { donde: 'perdida', agua: 0, lugar: null };
  assert.ok(pedir(m, { tipo: 'fabricar', que: 'botas' }));
  assert.equal(m.jugador.ropa.botas.donde, 'puesta');
  assert.deepEqual([cuantos(m.jugador.bolsa, 'suela'), cuantos(m.jugador.bolsa, 'lazo')], [2, 1]);
  m.jugador.bolsa = [];
  assert.equal(pedir(m, { tipo: 'fabricar', que: 'lazo' }), false);
});

test('desarmar devuelve la mitad, y el rancho solo se desarma vacío', () => {
  const m = vacio();
  const r = conRancho(m);
  const a = alzar(m, 'arcon', { x: r.pos.x - 36, y: r.pos.y - 28 });
  const caja = m.montones[0]!;
  caja.bolsa.push(bulto('damajuana'));
  poner(m, { x: r.pos.x, y: r.pos.y - 8 });
  assert.equal(pedir(m, { tipo: 'desarmar', obra: r.id }), false);
  poner(m, { x: a.pos.x + 4, y: a.pos.y + 10 });
  assert.ok(pedir(m, { tipo: 'desarmar', obra: a.id }));
  assert.ok(m.montones.every((q) => q.obra === null && q.clase === 'suelo'));
  assert.equal(m.montones.reduce((s, q) => s + cuantos(q.bolsa, 'palo'), 0), 1);
  assert.equal(m.montones.reduce((s, q) => s + cuantos(q.bolsa, 'damajuana'), 0), 1);
  poner(m, { x: r.pos.x, y: r.pos.y + 6 });
  assert.ok(pedir(m, { tipo: 'desarmar', obra: r.id }));
  assert.equal(m.obras.length, 0);
  assert.ok(choque(m)(r.pos.x - 30, r.pos.y - 2), 'la pared ya no está');
  assert.equal(m.montones.reduce((s, q) => s + cuantos(q.bolsa, 'paja'), 0), 8);
});

/** Un mundo con todo adentro. */
function poblado(): Mundo {
  const m = nuevo(6);
  m.viboras = [];
  const r = conRancho(m);
  alzar(m, 'arcon', { x: r.pos.x - 36, y: r.pos.y - 28 });
  const c = campo(m);
  const e = alzar(m, 'estaqueadero', { x: c.x + 100, y: c.y });
  e.cueros = [bulto('cuero', 1, 0.8)];
  e.sol = 100;
  const f = alzar(m, 'fogon', { x: c.x + 150, y: c.y });
  assert.ok(f.hasta > 0);
  assert.ok(pedir(m, { tipo: 'plantar', obra: 'pozo', pos: { x: c.x + 200, y: c.y } }));
  m.obras.at(-1)!.puesto = { palo: 2 };
  m.montones[0]!.bolsa.push(bulto('damajuana', 2));
  dejarEn(m, m.jugador.pos, [bulto('cueroSeco', 2)], 0);
  dejarEn(m, { x: c.x, y: c.y + 60 }, [bulto('hacha'), bulto('carneAsada'), bulto('cuero')], 9);
  dejarEn(m, { x: c.x + 60, y: c.y + 60 }, [bulto('galleta')], 3, 'escondite');
  const tala = arbol('tala');
  const sauce = arbol('sauce');
  m.arboles.push({ objeto: tala, golpes: 0, estado: 'tocon', cae: 0, lado: -1, desde: 400 }, { objeto: sauce, golpes: 2, estado: 'herido', cae: 0, lado: 1, desde: 0 });
  m.cortados.push({ objeto: OBJETOS.findIndex((o) => o.tipo === 'pajonal'), desde: 410.5 });
  poner(m, { x: r.pos.x + 20, y: r.pos.y - 20 });
  return m;
}

test('ida y vuelta del guardado con todo adentro', () => {
  const m = poblado();
  const texto = aTexto(m)!;
  assert.ok(texto);
  const leido = deTexto(texto)!;
  assert.deepEqual(leido, m);
  assert.equal(choque(leido)(m.obras[0]!.pos.x - 30, m.obras[0]!.pos.y - 2), false);
});

test('la partida más grande posible con oficio entra en el tope', () => {
  const m = poblado();
  m.minuto = 999999.123456789;
  const lleno = Array.from({ length: 24 }, (_, i) => bulto('cueroSecoMarcado', 99, 0.123456789012345, 123456.789012345 - i));
  m.jugador.bolsa = lleno;
  while (m.montones.length < 60) m.montones.push({ id: m.serie++, clase: 'suelo', pos: { x: m.obras[0]!.pos.x, y: m.obras[0]!.pos.y + 40 }, bolsa: lleno, plata: 99999, obra: null, casa: null, desde: 999999.123456789 });
  for (const q of m.montones) q.bolsa = lleno;
  m.tumbas = Array.from({ length: 6 }, () => ({ pos: { ...INICIO }, nombre: 'ÑÑÑÑÑÑÑÑÑÑÑÑÑÑ', minuto: 999999.123456789, enterrada: false, tela: 5, bolsa: lleno, plata: 99999 }));
  m.sabidos = Array.from({ length: 120 }, (_, i) => `${i}`.padEnd(40, 'ñ'));
  const texto = aTexto(m);
  assert.ok(texto && texto.length <= TOPE, `${JSON.stringify(m).length}`);
});

test('datos basura en cada campo del oficio: nunca tira la partida ni deja nada imposible', () => {
  const bueno = JSON.parse(aTexto(poblado())!) as Record<string, any>;
  const malos: unknown[] = [null, true, 'x', -1, 1e300, NaN, Infinity, 1.5, {}, [], [null], { x: 'a' }, 'rancho', 0];
  const caminos: string[][] = [];
  const andar = (o: unknown, camino: string[]): void => {
    caminos.push(camino);
    if (typeof o === 'object' && o) for (const k of Object.keys(o)) if (camino.length < 5 && (!/^\d+$/.test(k) || Number(k) < 3)) andar((o as Record<string, unknown>)[k], [...camino, k]);
  };
  for (const k of ['arboles', 'obras', 'montones', 'cortados', 'serie']) andar(bueno[k], [k]);
  assert.ok(caminos.length > 100, `${caminos.length}`);
  for (const camino of caminos) {
    for (const malo of malos) {
      const copia = structuredClone(bueno);
      let o = copia;
      for (const k of camino.slice(0, -1)) o = o[k];
      o[camino.at(-1)!] = malo;
      const m = validarMundo(copia)!;
      const que = `${camino.join('.')} = ${String(malo)}`;
      assert.ok(m, que);
      revisarOficio(m, que);
    }
  }
  // Ids repetidos, referencias colgadas y listas enormes.
  const trampa = structuredClone(bueno);
  trampa.obras = Array.from({ length: 1000 }, () => trampa.obras[0]);
  trampa.montones = Array.from({ length: 1000 }, (_, i) => ({ id: i + 1, clase: 'arcon', obra: 999, casa: 'x', pos: { x: 700, y: 640 }, bolsa: [{ articulo: 'oro', cantidad: 1 }, { articulo: ARTICULOS[0], cantidad: 1e9 }], plata: 1e12 }));
  trampa.arboles = Array.from({ length: 1000 }, (_, i) => ({ objeto: i, estado: 'tocon' }));
  const m = validarMundo(trampa)!;
  assert.equal(m.obras.length, 1);
  assert.ok(m.montones.length <= 60);
  revisarOficio(m, 'trampa');
  avanzar(m, QUIETO, 0.05);
});

function revisarOficio(m: Mundo, que: string): void {
  assert.ok(m.obras.length <= 40 && m.montones.length <= 60 && m.arboles.length <= 200 && m.cortados.length <= 80, que);
  assert.equal(new Set(m.obras.map((o) => o.id)).size, m.obras.length, que);
  assert.equal(new Set(m.montones.map((q) => q.id)).size, m.montones.length, que);
  assert.ok(Number.isInteger(m.serie) && [...m.obras, ...m.montones].every((q) => q.id < m.serie), que);
  for (const o of m.obras) {
    assert.ok(CLASES_OBRA.includes(o.clase) && o.avance >= 0 && o.avance <= 1 && o.estado >= 5 && o.estado <= 100 && o.cueros.length <= 4, que);
    assert.ok([o.pos.x, o.pos.y, o.sol, o.desde, o.hasta, o.cosecha].every(Number.isFinite), que);
    assert.ok(PLANTA[o.clase]);
  }
  for (const q of m.montones) {
    assert.ok(q.obra === null || m.obras.some((o) => o.id === q.obra && o.avance >= 1), que);
    assert.ok(q.plata >= 0 && q.plata <= 99999 && q.bolsa.length <= 24, que);
    assert.ok(q.bolsa.every((b) => b.cantidad >= 1 && b.cantidad <= 99 && b.calidad >= 0 && b.calidad <= 1), que);
    if (q.obra === null && q.casa === null && q.clase !== 'escondite') assert.ok(choque(m)(q.pos.x, q.pos.y), que);
  }
  assert.ok(m.arboles.every((a) => a.golpes >= 0 && a.cae >= 0 && a.cae <= TALA.cruje && Math.abs(a.lado) === 1), que);
  assert.ok(choque(m)(m.jugador.pos.x, m.jugador.pos.y), que);
}

test('heredar: quedan rancho, montones y escondites con dos años de desgaste; se pudren cueros y comida', () => {
  const m = poblado();
  const n = m.obras.length;
  const r = m.obras[0]!;
  r.estado = 90;
  m.jugador.cuerpo.agua = 0;
  m.jugador.cuerpo.salud = 0.001;
  correr(m, 0.2);
  assert.ok(m.muerte);
  heredar(m, 'Ñata', ASPECTO_INICIAL);
  despejar(m);
  assert.equal(m.obras.length, n);
  assert.ok(Math.abs(r.estado - (90 - 1.2 * 24)) < 0.5, `${r.estado}`);
  assert.equal(m.obras.find((o) => o.clase === 'fogon')!.hasta, 0);
  assert.equal(m.obras.find((o) => o.clase === 'estaqueadero')!.cueros.length, 0);
  const queda = m.montones.flatMap((q) => q.bolsa.map((b) => b.articulo));
  assert.ok(queda.includes('damajuana') && queda.includes('hacha'));
  assert.ok(!queda.some((a) => /cuero|carne|galleta/.test(a)), queda.join(' '));
  assert.ok(m.montones.some((q) => q.clase === 'escondite' && q.plata === 3));
  assert.equal(m.arboles.length, 0, 'en dos años se cerró la herida y volvió el monte');
  assert.equal(m.cortados.length, 0);
  assert.ok(choque(m)(m.jugador.pos.x, m.jugador.pos.y));
  assert.ok(deTexto(aTexto(m)!));
});

test('dormido el reloj corre igual, y nada de esto cuesta por cuadro', () => {
  const m = poblado();
  for (let i = 0; i < 50; i++) dejarEn(m, { x: 600 + i * 16, y: 1000 }, [bulto('palo')], 0);
  const antes = performance.now();
  for (let i = 0; i < 2000; i++) { bien(m); avanzar(m, QUIETO, 0.05); accionPosible(m); }
  assert.ok((performance.now() - antes) / 2000 < 0.5);
  const t = performance.now();
  for (let i = 0; i < 100; i++) puedePlantar(m, 'corral', { x: 300 + i * 9, y: 900 });
  assert.ok((performance.now() - t) / 100 < 8, `${(performance.now() - t) / 100}`);
});

test('quien muere en su rancho queda enterrado afuera', () => {
  const m = poblado();
  const rancho = m.obras.find((o) => o.clase === 'rancho')!;
  m.jugador.pos = { x: rancho.pos.x, y: rancho.pos.y - 20 };
  m.muerte = { causa: 'sed', minuto: m.minuto };
  heredar(m, 'Otra', m.aspecto);
  const t = m.tumbas.at(-1)!;
  assert.ok(t.enterrada && !adentroDe(rancho.pos, t.pos));
  assert.ok(Math.hypot(t.pos.x - rancho.pos.x, t.pos.y - rancho.pos.y) < 170);
});
