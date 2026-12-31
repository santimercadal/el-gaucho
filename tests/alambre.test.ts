/** El alambre: trazado, porteras, hilos, corte, trabajo de cuadrilla y la tierra del rancho. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { responder } from '../src/escenas/elegir.ts';
import { armar } from '../src/escenas/paneles.ts';
import { botonesAlambre } from '../src/escenas/paneles-alambre.ts';
import { accionPosible } from '../src/sim/acciones.ts';
import { cortarAlambre, estaAbierta, estaCortado } from '../src/sim/alambre.ts';
import { desalojar, lugarDelMayordomo, precioCampo } from '../src/sim/alambre-campo.ts';
import { tapadosPorObras } from '../src/sim/alambre-cajas.ts';
import { cuadrillas, figurantesObra, lugarCapataz, lugarDeTrabajo, trabajando } from '../src/sim/alambre-obra.ts';
import { alambreDeZona, anioAlambre, cuadrillasCerca, TRAMO } from '../src/sim/alambre-traza.ts';
import { dar, tiene } from '../src/sim/bolsa.ts';
import { precios } from '../src/sim/trato.ts';
import { aTexto, deTexto } from '../src/sim/guardado.ts';
import type { Objeto } from '../src/sim/cosas.ts';
import { pedir } from '../src/sim/mundo.ts';
import { CORTE, OBRA, PORTERA } from '../src/sim/numeros-alambre.ts';
import { MINUTOS_DIA, mes } from '../src/sim/tiempo.ts';
import type { Mundo, Obra, Vaca } from '../src/sim/tipos.ts';
import { choque } from '../src/sim/vivo.ts';
import { cercanos } from '../src/sim/zonas.ts';
import { contesta, entra } from './paneles-util.ts';
import { APRETAR, QUIETO, carteles, correr, despejar, nuevo, poner, tocar } from './util.ts';

/** Un mundo en ese año, a esa hora, lejos de todo lo que molesta. */
function en(anio: number, m = 5, hora = 10): Mundo {
  const w = nuevo();
  despejar(w);
  w.minuto = mes(anio, m) * MINUTOS_DIA - 2 * MINUTOS_DIA + hora * 60;
  w.vacas = [];
  w.jugador.cuerpo = { ...w.jugador.cuerpo, salud: 100, comida: 100, agua: 100, sueno: 100 };
  correr(w, 0.1);
  return w;
}
const NORTE = { x: 1376, y: 128 };
const porteraN = (): Objeto => cercanos(NORTE, 40, ['portera'])[0]!;
/** Un tramo del pago con pasto de los dos lados. */
function tramoLibre(m: Mundo): Objeto {
  const libre = choque(m);
  const q = cercanos(NORTE, 700, ['alambre']).find((o) => o.y === 128 && Math.abs(o.x - NORTE.x) > 120 && [-14, -10, 7, 12, 18].every((d) => [-8, 0, 8].every((e) => libre(o.x + e, o.y + d))));
  assert.ok(q, 'no hay tramo libre');
  return q;
}
const rancho = (m: Mundo, x = 1240, y = 480): Obra => {
  const o = { id: m.serie++, clase: 'rancho', pos: { x, y }, puesto: {}, avance: 1, estado: 60, hasta: 0, cueros: [], cosecha: 0, desde: 0, sol: 0 } as unknown as Obra;
  m.obras.push(o);
  return o;
};
const vaca = (m: Mundo): void => { m.vacas.push({ id: m.serie++, pos: { x: 1300, y: 500 }, mia: true, estado: 'suelta' } as unknown as Vaca); };

test('antes de 1871 no hay un solo alambre, y después el país se cierra', () => {
  const cuantos = (a: number): number => { let n = 0; for (let zy = -12; zy < 12; zy++) for (let zx = -12; zx < 12; zx++) n += alambreDeZona(zx, zy, a, 1).filter((o) => o.tipo !== 'alambreObra').length; return n; };
  assert.equal(cuantos(1828), 0);
  assert.equal(cuantos(1870), 0);
  const [a, b] = [cuantos(1875), cuantos(1882)];
  assert.ok(a > 0 && b > a, `${a} y ${b}`);
  assert.deepEqual(alambreDeZona(2, 0, 1880, 1), alambreDeZona(2, 0, 1880, 1));
  assert.equal(anioAlambre(1200, 400), 1874);
});

test('la portera cerrada frena, y abierta se pasa', () => {
  const m = en(1876);
  const o = porteraN();
  assert.ok(o, 'falta la portera');
  poner(m, { x: o.x, y: o.y + 12 });
  assert.equal(choque(m)(o.x, o.y), false);
  assert.deepEqual(accionPosible(m), { tipo: 'gesta', de: 'alambre', rotulo: 'Abrir la portera', avance: null });
  tocar(m);
  assert.ok(estaAbierta(m, o.id));
  assert.equal(choque(m)(o.x, o.y), true);
  correr(m, 0.45, { ...QUIETO, dir: { x: 0, y: -1 } });
  assert.ok(m.jugador.pos.y < o.y - 8, `quedó en ${m.jugador.pos.y}`);
  tocar(m);
  assert.ok(!estaAbierta(m, o.id));
  assert.equal(choque(m)(o.x, o.y), false);
});

test('a caballo se abre manteniendo, sin bajarse', () => {
  const m = en(1876);
  const o = porteraN();
  poner(m, { x: o.x, y: o.y + 14 });
  const c = m.caballos[0]!;
  Object.assign(c, { dueno: 'mio', estado: 'montado', pos: { ...m.jugador.pos } });
  const posible = accionPosible(m);
  assert.equal(posible?.tipo === 'gesta' && posible.rotulo, 'Abrir la portera');
  correr(m, 0.4, APRETAR);
  assert.ok(!estaAbierta(m, o.id), 'un toque no alcanza');
  correr(m, 1.2, APRETAR);
  assert.ok(estaAbierta(m, o.id));
  assert.equal(m.caballos.find((q) => q.id === c.id)!.estado, 'montado');
});

test('la portera que se deja abierta y lejos se paga', () => {
  const m = en(1876);
  const o = porteraN();
  poner(m, { x: o.x, y: o.y + 12 });
  tocar(m);
  poner(m, { x: o.x + 900, y: o.y - 60 });
  m.minuto += PORTERA.olvida + 5;
  correr(m, 1);
  assert.ok(!estaAbierta(m, o.id));
  assert.equal(m.alambre.debe, PORTERA.cobra);
  m.jugador.plata = 0;
  assert.equal(pedir(m, { tipo: 'campana', de: 'alambre', que: 'pagarPorteras' }), false);
  m.jugador.plata = 20;
  assert.equal(pedir(m, { tipo: 'campana', de: 'alambre', que: 'pagarPorteras' }), true);
  assert.equal(m.jugador.plata, 20 - PORTERA.cobra);
  assert.deepEqual(botonesAlambre(m, 'cualquiera'), []);
});

test('se pasa entre los hilos y se queda del otro lado', () => {
  const m = en(1876);
  const o = tramoLibre(m);
  poner(m, { x: o.x, y: o.y + 9 });
  const p = accionPosible(m);
  assert.equal(p?.tipo === 'gesta' && p.rotulo, 'Pasar entre los hilos');
  correr(m, 1.5, APRETAR);
  assert.ok(m.jugador.pos.y < o.y - 4, `quedó en ${m.jugador.pos.y}`);
  assert.equal(choque(m)(m.jugador.pos.x, m.jugador.pos.y), true);
  // Sin soltar no se vuelve a pasar.
  correr(m, 2, APRETAR);
  assert.ok(m.jugador.pos.y < o.y - 4);
});

test('la tenaza corta agachado, y a los días está como nuevo', () => {
  const m = en(1876);
  const o = tramoLibre(m);
  poner(m, { x: o.x, y: o.y + 9 });
  assert.equal(cortarAlambre(m, m.jugador.pos), false, 'sin tenaza no');
  dar(m, 'tenaza', 1);
  assert.ok(tiene(m, 'tenaza'));
  correr(m, 0.1, { ...QUIETO, agachado: true });
  correr(m, 3, { ...APRETAR, agachado: true });
  assert.equal(m.alambre.cortes.length, 1);
  const id = m.alambre.cortes[0]!.objeto;
  assert.ok(estaCortado(m, id));
  assert.equal(choque(m)(o.x, o.y - 2), true);
  poner(m, { x: o.x + 1100, y: o.y - 60 });
  m.minuto += CORTE.arreglan + 5;
  correr(m, 1);
  assert.equal(m.alambre.cortes.length, 0);
});

test('la tenaza se vende recién con el alambre', () => {
  assert.equal(precios(en(1826)).venta.tenaza, undefined);
  assert.ok(precios(en(1876)).venta.tenaza! > 0);
});

test('lo levantado antes queda en pie: el alambre lo rodea', () => {
  const m = en(1876);
  const q = tramoLibre(m);
  rancho(m, q.x, q.y + 10);
  assert.ok(tapadosPorObras(m).has(q.id));
  m.obras = [];
  assert.equal(tapadosPorObras(m).size, 0);
});

/** La primera cuadrilla con todo el frente libre. */
function conCuadrilla(m: Mundo) {
  const l = cuadrillasCerca({ x: 1200, y: 400 }, 9000, 1875);
  assert.ok(l.length > 3, `hay ${l.length}`);
  const c = l.find((k) => { poner(m, lugarCapataz(k)); return choque(m)(m.jugador.pos.x, m.jugador.pos.y) && cuadrillas(m).some((z) => z.id === k.id); });
  assert.ok(c);
  return c;
}

test('alambrar una cuadra: pozo, poste, tirón y atadura', () => {
  const m = en(1875);
  conCuadrilla(m);
  assert.ok(figurantesObra(m).length >= 3);
  const p = accionPosible(m);
  assert.equal(p?.tipo === 'verCampana' && p.vista, 'cuadrilla');
  const estado = { tipo: 'campana', de: 'alambre', vista: 'cuadrilla', mensaje: '' } as const;
  entra(armar(m, estado));
  contesta(m, estado);
  const antes = m.jugador.plata;
  assert.equal(pedir(m, { tipo: 'campana', de: 'alambre', que: 'contratar' }), true);
  for (let i = 0; i < OBRA.postes; i++) {
    assert.ok(trabajando(m), `poste ${i}`);
    poner(m, lugarDeTrabajo(m)!);
    correr(m, OBRA.pozo + 0.1, APRETAR); correr(m, 0.1);
    correr(m, OBRA.poste + 0.1, APRETAR); correr(m, 0.1);
    if (i === 0) {
      correr(m, 0.4, APRETAR);
      assert.match(carteles(correr(m, 0.1)), /flojo/);
    }
    correr(m, OBRA.estirar * 0.8, APRETAR); correr(m, 0.1);
    correr(m, OBRA.atar + 0.1, APRETAR); correr(m, 0.1);
  }
  assert.ok(!trabajando(m));
  assert.equal(m.jugador.plata, antes + OBRA.paga);
  assert.equal(m.alambre.clavados.length, OBRA.postes);
});

test('de más, el hilo salta', () => {
  const m = en(1875);
  conCuadrilla(m);
  m.jugador.plata = 10;
  pedir(m, { tipo: 'campana', de: 'alambre', que: 'contratar' });
  poner(m, lugarDeTrabajo(m)!);
  correr(m, OBRA.pozo + 0.1, APRETAR); correr(m, 0.1);
  correr(m, OBRA.poste + 0.1, APRETAR); correr(m, 0.1);
  assert.match(carteles(correr(m, OBRA.estirar + 0.2, APRETAR)), /Saltó/);
  assert.equal(m.jugador.plata, 10 - OBRA.multa);
});

/** Con el rancho en el campo cerrado y el mayordomo en la puerta. */
function conMayordomo(): Mundo {
  const m = en(1875);
  const o = rancho(m);
  poner(m, { x: o.pos.x, y: o.pos.y + 60 });
  correr(m, 1);
  assert.equal(m.alambre.campo.estado, 'oferta');
  assert.ok(lugarDelMayordomo(m));
  return m;
}
const manda = (m: Mundo, que: string): boolean => pedir(m, { tipo: 'campana', de: 'alambre', que });
const pasarMes = (m: Mundo): void => { m.minuto += MINUTOS_DIA; correr(m, 0.6); };

test('el mayordomo ofrece cuatro salidas y el panel entra', () => {
  const m = conMayordomo();
  poner(m, lugarDelMayordomo(m)!);
  const p = accionPosible(m);
  assert.equal(p?.tipo === 'verCampana' && p.vista, 'mayordomo');
  const e = { tipo: 'campana', de: 'alambre', vista: 'mayordomo', mensaje: '' } as const;
  entra(armar(m, e));
  contesta(m, e);
  assert.equal(responder(m, e, 'volver')?.a, 'cerrar');
  m.jugador.plata = precioCampo(m);
  assert.ok(manda(m, 'comprar'));
  assert.equal(m.jugador.plata, 0);
  assert.equal(m.alambre.campo.estado, 'comprado');
  assert.equal(lugarDelMayordomo(m), null);
});

test('la mitad del vecino se cobra recién con el Código Rural, en 1876', () => {
  const m = en(1874);
  m.gesta.tierra.estado = 'dada';
  m.gesta.hizo.push('revalido');
  const o = rancho(m);
  poner(m, { x: o.pos.x, y: o.pos.y + 60 });
  correr(m, 1);
  assert.equal(m.alambre.campo.estado, 'medianero');
  const e = { tipo: 'campana', de: 'alambre', vista: 'mayordomo', mensaje: '' } as const;
  assert.match(JSON.stringify(armar(m, e)), /Ley que lo obligue no hay/);
  for (let i = 0; i < 5; i++) pasarMes(m);
  assert.equal(m.alambre.campo.estado, 'medianero');
  m.minuto = en(1876).minuto;
  assert.match(JSON.stringify(armar(m, e)), /Lo dice el Código Rural/);
  correr(m, 0.6);
  assert.equal(m.alambre.campo.estado, 'arreglado');
});

test('de puestero se cobra, y hay que arreglar lo cortado', () => {
  const m = conMayordomo();
  m.jugador.plata = 0;
  assert.ok(manda(m, 'puestero'));
  pasarMes(m);
  assert.ok(m.jugador.plata > 0);
  assert.ok(m.alambre.campo.corte >= 0);
  assert.ok(estaCortado(m, m.alambre.campo.corte));
  for (let i = 0; i < 3; i++) pasarMes(m);
  assert.equal(m.alambre.campo.estado, 'yendose');
  pasarMes(m); pasarMes(m);
  assert.equal(m.obras.length, 0);
});

test('plantarse cuesta una vaca por mes y termina en desalojo', () => {
  const m = conMayordomo();
  for (let i = 0; i < 3; i++) vaca(m);
  assert.ok(manda(m, 'plantarse'));
  pasarMes(m);
  assert.equal(m.vacas.filter((v) => v.mia).length, 2);
  for (let i = 0; i < 6; i++) pasarMes(m);
  assert.equal(m.obras.length, 0);
  assert.equal(m.alambre.campo.estado, 'libre');
});

test('el desalojo deja en el suelo lo que había adentro', () => {
  const m = conMayordomo();
  const o = m.obras[0]!;
  m.montones.push({ id: m.serie++, clase: 'arcon', pos: { ...o.pos }, bolsa: [{ articulo: 'galleta', cantidad: 3, nacio: 0, calidad: 1 }], plata: 12, obra: o.id, casa: null, desde: 0 } as never);
  desalojar(m);
  const q = m.montones.find((k) => k.plata === 12);
  assert.ok(q && q.obra === null && q.clase === 'suelo');
});

test('se guarda y se lee igual; lo roto se descarta', () => {
  const m = en(1876);
  const o = porteraN();
  poner(m, { x: o.x, y: o.y + 12 });
  tocar(m);
  m.alambre.debe = 12;
  const r = deTexto(aTexto(m)!)!;
  assert.deepEqual(r.alambre.abiertas, m.alambre.abiertas);
  assert.equal(r.alambre.debe, 12);
  assert.equal(choque(r)(o.x, o.y), true);
  const roto = JSON.parse(aTexto(m)!) as { alambre: unknown };
  const malo = (alambre: unknown): Mundo => deTexto(JSON.stringify({ ...roto, alambre }))!;
  assert.deepEqual(malo({ abiertas: [{ objeto: 5, desde: 'x' }, null], cortes: 'no', debe: -4, campo: { estado: 'rey', rancho: 99 }, hizo: [3] }).alambre,
    { ...malo(null).alambre });
});

test('cada tramo mide lo mismo', () => assert.equal(TRAMO, 32));
