/** Las armas: llevarlas en la mano, el arco, la honda, el trabuco, el sable y de dónde salen. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { figuraDe, rotuloAccion } from '../src/escenas/mundo-vista.ts';
import { armar } from '../src/escenas/paneles.ts';
import { responder } from '../src/escenas/elegir.ts';
import { apuntando, siguienteArma } from '../src/sim/armas.ts';
import { armaEnMano, hojaPara } from '../src/sim/armas-mano.ts';
import { dar, tiene } from '../src/sim/bolsa.ts';
import { aTexto, deTexto } from '../src/sim/guardado.ts';
import { puestosDe } from '../src/sim/guerra-campo.ts';
import { cabeza } from '../src/sim/guerra-rato.ts';
import { accionPosible, avanzar, heredar, pedir } from '../src/sim/mundo.ts';
import { peonesNuevos } from '../src/sim/peones.ts';
import { TIRO, TRABUCO } from '../src/sim/numeros-armas.ts';
import { CAZA } from '../src/sim/numeros-caza.ts';
import { PRECIOS, RECETAS } from '../src/sim/numeros.ts';
import { ARMAS, type Arma, type Articulo, type Aviso, type Bicho, type ClaseBicho, type Mundo, type Receta } from '../src/sim/tipos.ts';
import type { Soldado } from '../src/sim/tipos-guerra.ts';
import { aLas, entrarCon, montar, textos, type Campo } from './guerra-util.ts';
import { APRETAR, QUIETO, correr, despejar, nuevo } from './util.ts';

const cuantos = (m: Mundo, a: Articulo): number => m.jugador.bolsa.reduce((s, b) => s + (b.articulo === a ? b.cantidad : 0), 0);
const rotulo = (m: Mundo): string => { const a = accionPosible(m); return a ? rotuloAccion(m, a, false) : ''; };
/** En campo abierto, con un arma en la mano y un bicho a tanto para el este. */
function campo(arma: Arma, clase: ClaseBicho, lejos: number, municion?: [Articulo, number]): { m: Mundo; b: Bicho } {
  const m = nuevo(1);
  despejar(m);
  m.jugador.pos = { x: 6000, y: 3000 };
  avanzar(m, QUIETO, 0.05);
  const b: Bicho = { id: -77, clase, pos: { x: m.jugador.pos.x + lejos, y: m.jugador.pos.y }, espejo: false, paso: 0, corre: false };
  Object.assign(m, { vacas: [], caballos: [], gente: [], cruce: null, viboras: [], bichos: [b], clima: 'despejado' });
  dar(m, arma, 1);
  if (municion) dar(m, ...municion);
  assert.ok(pedir(m, { tipo: 'empunar', arma }));
  return { m, b };
}
/** Aprieta esos segundos con el bicho clavado en su lugar, y suelta. */
function tirar(m: Mundo, b: { pos: { x: number; y: number } }, segundos: number): Aviso[] {
  const pos = { ...b.pos };
  const avisos: Aviso[] = [];
  for (let t = 0; t < segundos; t += 0.05) { b.pos = { ...pos }; avisos.push(...avanzar(m, APRETAR, 0.05)); }
  b.pos = { ...pos };
  avisos.push(...avanzar(m, QUIETO, 0.05));
  return avisos;
}

test('R pasa de un arma a la otra y vuelve a la mano libre; en la bolsa hay un botón', () => {
  const m = nuevo(1);
  for (const a of ['arco', 'sable', 'trabuco'] as const) dar(m, a, 1);
  const vistas: (Arma | null)[] = [];
  for (let i = 0; i < 5; i++) { const a = siguienteArma(m); assert.ok(pedir(m, { tipo: 'empunar', arma: a })); vistas.push(armaEnMano(m)); }
  assert.deepEqual(vistas, ['facon', 'sable', 'arco', 'trabuco', null]);
  assert.equal(pedir(m, { tipo: 'empunar', arma: 'lanza' }), false, 'la que no se tiene, no');
  const i = m.jugador.bolsa.findIndex((b) => b.articulo === 'sable');
  const e = { tipo: 'bolsa', elegido: i, tirando: false, mensaje: '' } as const;
  assert.ok(armar(m, e).pie.some((o) => o.id === 'empunar'));
  const r = responder(m, e, 'empunar');
  assert.ok(r && 'pedido' in r, JSON.stringify(r));
  assert.ok(pedir(m, r.pedido));
  assert.equal(armaEnMano(m), 'sable');
  assert.equal(figuraDe(m).arma, 'sable');
  assert.ok(armar(m, e).pie.some((o) => o.id === 'guardar-arma'));
  assert.ok(pedir(m, { tipo: 'tirar', bulto: i }));
  assert.equal(armaEnMano(m), null, 'lo que se tiró ya no está en la mano');
});

test('el arco: corta si no se tensa, voltea al venado si llega, y la flecha se recupera al carnear', () => {
  const { m, b } = campo('arco', 'venado', 160, ['flecha', 3]);
  assert.equal(rotulo(m), 'Tensar el arco');
  const corta = tirar(m, b, 0.2);
  assert.ok(textos(corta).some((t) => t.startsWith('Corta')), textos(corta).join('|'));
  assert.ok(corta.some((a) => a.tipo === 'tiro' && a.que === 'flecha'));
  assert.equal(cuantos(m, 'flecha'), 2);
  b.pos = { x: m.jugador.pos.x + 160, y: m.jugador.pos.y };
  avanzar(m, APRETAR, 0.05);
  assert.ok(apuntando(m));
  assert.equal(figuraDe(m).arma, 'arcoTenso');
  avanzar(m, QUIETO, 0.05);
  b.pos = { x: m.jugador.pos.x + 160, y: m.jugador.pos.y };
  const bien = tirar(m, b, TIRO.arco.sube + 0.1);
  assert.equal(b.estado, 'caido', textos(bien).join('|'));
  assert.equal(cuantos(m, 'flecha'), 0);
  m.jugador.pos = { x: b.pos.x - 10, y: b.pos.y };
  correr(m, CAZA.carnear.venado + 0.3, APRETAR);
  assert.equal(cuantos(m, 'flecha'), 1);
});

test('sin flechas el botón no ofrece tirar, y una oveja o un bicho caído no son blanco', () => {
  const { m, b } = campo('arco', 'nandu', 100);
  assert.notEqual(accionPosible(m)?.tipo, 'gesta');
  dar(m, 'flecha', 1);
  assert.equal(accionPosible(m)?.tipo, 'gesta');
  b.clase = 'oveja';
  assert.notEqual(accionPosible(m)?.tipo, 'gesta');
});

test('la honda gasta piedras: voltea una mulita, y al ñandú hay que darle dos veces', () => {
  const uno = campo('honda', 'mulita', 90, ['piedra', 5]);
  tirar(uno.m, uno.b, 0.9);
  assert.equal(uno.b.estado, 'caido');
  assert.equal(cuantos(uno.m, 'piedra'), 4);
  const { m, b } = campo('honda', 'nandu', 90, ['piedra', 5]);
  tirar(m, b, 0.9);
  assert.equal(b.estado, undefined);
  assert.ok(b.corre);
  b.pos = { x: m.jugador.pos.x + 90, y: m.jugador.pos.y };
  tirar(m, b, 0.9);
  assert.equal(b.estado, 'caido');
});

test('el trabuco se carga quieto, tira una vez, espanta a los demás y los peones van a mirar', () => {
  const { m, b } = campo('trabuco', 'chancho', 60, ['polvora', 2]);
  b.pos.x += 300;
  assert.equal(rotulo(m), 'Mantené: cargar el trabuco');
  const antes = { ...m.jugador.pos };
  for (let t = 0; t < TRABUCO.carga + 0.2 && !m.armas.cargado; t += 0.05) avanzar(m, { ...APRETAR, dir: { x: 1, y: 0 } }, 0.05);
  assert.ok(m.armas.cargado && Math.abs(m.jugador.pos.x - antes.x) < 8, 'cargando no se camina');
  assert.equal(cuantos(m, 'polvora'), 1);
  avanzar(m, QUIETO, 0.05);
  const otro: Bicho = { id: -78, clase: 'nandu', pos: { x: m.jugador.pos.x, y: m.jugador.pos.y + 200 }, espejo: false, paso: 0, corre: false };
  b.pos = { x: m.jugador.pos.x + 30, y: m.jugador.pos.y };
  b.humor = 'cansado';
  m.bichos = [b, otro];
  const p = peonesNuevos()[0]!;
  m.peones = [p];
  p.pos = { x: m.jugador.pos.x - 300, y: m.jugador.pos.y };
  p.estado = 'ronda';
  let avisos: Aviso[] = [];
  // Alguna vez no prende: se carga y se tira de nuevo.
  for (let i = 0; i < 5 && !avisos.some((a) => a.tipo === 'disparo'); i++) { m.armas.cargado = true; b.humor = 'cansado'; avisos = tirar(m, b, TRABUCO.apunta + 0.1); }
  assert.ok(avisos.some((a) => a.tipo === 'disparo'));
  assert.equal(b.estado, 'caido');
  assert.equal(m.armas.cargado, false);
  assert.ok(otro.corre);
  assert.equal(p.estado, 'busca');
});

test('con lluvia, la pólvora falla mucho más', () => {
  const fallas = (clima: Mundo['clima']): number => {
    let n = 0;
    const { m, b } = campo('trabuco', 'nandu', 40);
    for (let i = 0; i < 60; i++) {
      Object.assign(m, { clima, bichos: [b] });
      Object.assign(b, { pos: { x: m.jugador.pos.x + 40, y: m.jugador.pos.y }, golpes: 0, corre: false });
      delete b.estado;
      m.armas.cargado = true;
      if (!tirar(m, b, TRABUCO.apunta + 0.1).some((a) => a.tipo === 'disparo')) n++;
    }
    return n;
  };
  const seco = fallas('despejado'), mojado = fallas('lluvia');
  assert.ok(seco < 12 && mojado > 15, `${seco} ${mojado}`);
});

// ---------- En la batalla ----------
function frenteA(c: Campo, lejos: number): Soldado {
  aLas(c.m, 10.6);
  avanzar(c.m, QUIETO, 0.05);
  const s = c.b.gente.find((q) => q.estado === 'fila' && puestosDe(c.q)[q.n]!.lado !== c.b.lado)!;
  for (const o of c.b.gente) if (o !== s) o.estado = 'fuera';
  quieto(c, s, lejos);
  return s;
}
function quieto(c: Campo, s: Soldado, lejos: number): void {
  s.pos = { x: c.m.jugador.pos.x + lejos, y: c.m.jugador.pos.y };
  Object.assign(cabeza(s), { modo: 'vuelve', espera: 9, contra: null, aviso: 0 });
}
test('en la pelea se tira con el arco, y el sable sirve arriba del caballo', () => {
  const c = entrarCon('sarandi', 0, 'pie');
  dar(c.m, 'arco', 1);
  dar(c.m, 'flecha', 4);
  pedir(c.m, { tipo: 'empunar', arma: 'arco' });
  const s = frenteA(c, 140);
  assert.equal(rotulo(c.m), 'Tensar el arco');
  for (let t = 0; t < 1.1; t += 0.05) { quieto(c, s, 140); avanzar(c.m, APRETAR, 0.05); }
  quieto(c, s, 140);
  avanzar(c.m, QUIETO, 0.05);
  assert.ok(s.vida < 100 && s.vida > 0, `${s.vida}`);

  const d = entrarCon('sarandi', 0, 'pie');
  d.m.jugador.bolsa = d.m.jugador.bolsa.filter((b) => b.articulo !== 'lanza');
  dar(d.m, 'sable', 1);
  montar(d.m);
  assert.equal(hojaPara(d.m, true), 'sable');
  const t = frenteA(d, 24);
  assert.equal(rotulo(d.m), 'Tirar un sablazo');
  avanzar(d.m, APRETAR, 0.05);
  assert.ok(t.vida < 100);
});

test('después de la batalla se levantan las armas de los muertos, una vez cada uno', () => {
  const c = entrarCon('sarandi', 0, 'pie');
  aLas(c.m, 16);
  avanzar(c.m, QUIETO, 0.05);
  const ps = puestosDe(c.q);
  const s = c.b.gente.find((q) => ps[q.n]!.arma === 'sable')!;
  for (const o of c.b.gente) if (o !== s) o.estado = 'fuera';
  Object.assign(s, { estado: 'muerto', atendido: false, pos: { x: c.m.jugador.pos.x + 10, y: c.m.jugador.pos.y } });
  assert.equal(rotulo(c.m), 'Levantarle el arma');
  avanzar(c.m, APRETAR, 0.05);
  assert.ok(tiene(c.m, 'sable') && s.atendido);
  avanzar(c.m, QUIETO, 0.05);
  assert.notEqual(rotulo(c.m), 'Levantarle el arma');
});

// ---------- De dónde salen, y guardar ----------
test('arco, flechas, honda y caronero se hacen a mano; el resto se compra', () => {
  for (const que of ['arco', 'flecha', 'honda', 'caronero'] as const satisfies readonly Receta[]) {
    const m = nuevo(1);
    for (const p of RECETAS[que].pide) dar(m, p.de[0], p.cuantos);
    assert.ok(pedir(m, { tipo: 'fabricar', que }), que);
    assert.equal(cuantos(m, RECETAS[que].da[0]), RECETAS[que].da[1], que);
  }
  const m = nuevo(1);
  const v = m.vecinos.find((q) => q.quien === 'pulpero')!;
  Object.assign(m, { minuto: 600 });
  Object.assign(v, { presente: true });
  m.jugador.pos = { x: v.pos.x, y: v.pos.y + 10 };
  m.jugador.plata = 200;
  for (const a of ['caronero', 'trabuco', 'polvora'] as const) assert.ok(pedir(m, { tipo: 'comprar', articulo: a }) && tiene(m, a) && PRECIOS.venta[a] > 0, a);
});

test('con el caronero solo también se carnea', () => {
  const { m, b } = campo('caronero', 'venado', 12);
  m.jugador.bolsa = m.jugador.bolsa.filter((q) => q.articulo !== 'facon');
  b.estado = 'caido';
  assert.equal(accionPosible(m)?.tipo, 'cazar');
});

test('el arma en la mano y la carga se guardan; lo roto se arregla, y la partida vieja abre', () => {
  const m = nuevo(1);
  dar(m, 'trabuco', 1);
  pedir(m, { tipo: 'empunar', arma: 'trabuco' });
  m.armas.cargado = true;
  const texto = aTexto(m)!;
  assert.deepEqual(deTexto(texto)!.armas, { mano: 'trabuco', cargado: true });
  const con = (armas: unknown): Mundo['armas'] => deTexto(JSON.stringify({ ...JSON.parse(texto), armas }))!.armas;
  for (const malo of [undefined, null, 7, { mano: 'cañon', cargado: 'si' }, { mano: 'arco' }, { mano: '__proto__' }]) assert.deepEqual(con(malo), { mano: null, cargado: false });
  m.muerte = { causa: 'bala', minuto: m.minuto };
  heredar(m, 'Otra', m.aspecto);
  assert.deepEqual(m.armas, { mano: null, cargado: false });
  assert.ok(m.tumbas.some((t) => t.bolsa.some((b) => b.articulo === 'trabuco')), 'el fierro aguanta los dos años');
});

test('cada arma se dibuja en la mano', () => {
  const m = nuevo(1);
  for (const a of ARMAS) { if (!tiene(m, a)) dar(m, a, 1); pedir(m, { tipo: 'empunar', arma: a }); assert.notEqual(figuraDe(m).arma, 'nada', a); }
});
