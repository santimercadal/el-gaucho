import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acercar, acreedores, aireALaVista, estadoDe, golpeNuevo, latido, LARGO, LLENA, monton, nombreCorto, relleno, seguirGolpe, YA_NO_LLENA } from '../src/escenas/hud-cuentas.ts';
import { nombreCon } from '../src/sim/parroquia.ts';
import type { Deuda } from '../src/sim/tipos.ts';
import { nuevo } from './util.ts';

test('la barra se achica llena, crece al bajar y avisa abajo del aviso', () => {
  assert.equal(estadoDe(100, 25), 'llena');
  assert.equal(estadoDe(LLENA, 25), 'llena');
  assert.equal(estadoDe(LLENA - 1, 25), 'media');
  assert.equal(estadoDe(25, 25), 'media');
  assert.equal(estadoDe(24.9, 25), 'baja');
  assert.equal(estadoDe(0, 25, 'llena'), 'baja');
  // En el borde no tiembla: la que estaba llena aguanta un poco.
  assert.equal(estadoDe(YA_NO_LLENA, 25, 'llena'), 'llena');
  assert.equal(estadoDe(YA_NO_LLENA - 0.1, 25, 'llena'), 'media');
  assert.equal(estadoDe(YA_NO_LLENA, 25, 'media'), 'media');
  assert.ok(LARGO.llena < LARGO.media && LARGO.media < LARGO.baja);
});

test('crece y se achica de a píxeles enteros, sin pasarse', () => {
  let an = LARGO.llena;
  for (let i = 0; i < 40; i++) {
    const q = acercar(an, LARGO.media, 16.7);
    assert.ok(Number.isInteger(q) && q >= an && q - an <= 3);
    an = q;
  }
  assert.equal(an, LARGO.media);
  assert.equal(acercar(15, LARGO.llena, 500), LARGO.llena);
  assert.equal(acercar(20, 30, 0), 21);
  assert.equal(relleno(0, 40), 0);
  assert.equal(relleno(0.2, 40), 1);
  assert.equal(relleno(100, 40), 40);
});

test('late de a dos golpes; con menos movimiento queda quieta en la forma grande', () => {
  assert.deepEqual([0, 200, 300, 500, 900, 1000].map((t) => latido(t, false)), [true, false, true, false, false, true]);
  assert.ok([0, 200, 500, 900].every((t) => latido(t, true)));
});

test('lo que se pierde o se gana de golpe queda marcado un momento; el desgaste no', () => {
  let g = golpeNuevo(80);
  g = seguirGolpe(g, 79.9, 16);
  assert.equal(g.queda, 0);
  g = seguirGolpe(g, 50, 16);
  assert.ok(g.queda > 0);
  assert.equal(g.de, 79.9);
  // Otro golpe enseguida se suma al primero.
  g = seguirGolpe(g, 30, 100);
  assert.equal(g.de, 79.9);
  g = seguirGolpe(g, 30, 5000);
  assert.equal(g.queda, 0);
  g = seguirGolpe(g, 75, 16);
  assert.equal(g.de, 30);
});

test('el aire aparece al usarlo o si falta, y se va al rato de llenarse', () => {
  assert.equal(aireALaVista(100, false, 0, 16).ve, false);
  assert.equal(aireALaVista(100, true, 0, 16).ve, true);
  const falta = aireALaVista(60, false, 0, 16);
  assert.equal(falta.ve, true);
  assert.equal(aireALaVista(100, false, falta.queda, 16).ve, true);
  assert.equal(aireALaVista(100, false, falta.queda, 60_000).ve, false);
});

test('el montón de monedas cambia con la plata', () => {
  assert.deepEqual([0, 1, 7, 8, 31, 32, 127, 128, 511, 512, 100_000].map(monton), [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
});

test('a quién se debe: el total, cuántos y el que más apura', () => {
  const m = nuevo();
  assert.equal(acreedores(m), null);
  m.minuto = 100_000;
  const deuda = (con: string, cuanto: number, clase: Deuda['clase'], desde: number): Deuda => ({ con, cuanto, clase, desde, plazo: 0, faltas: 0 });
  m.deudas = [deuda('pulpero', 35, 'fiado', m.minuto)];
  assert.deepEqual(acreedores(m), { total: 35, cuantos: 1, con: 'pulpero', nombre: nombreCon('pulpero'), apuro: 0 });
  // La atrasada pasa adelante, aunque sea más chica.
  m.deudas.push(deuda('cosme', 10, 'fiado', m.minuto - 20_000));
  assert.deepEqual([acreedores(m)!.total, acreedores(m)!.cuantos, acreedores(m)!.con, acreedores(m)!.apuro], [45, 2, 'cosme', 2]);
  // Entre dos al día manda la de juego.
  m.deudas = [deuda('pulpero', 90, 'fiado', m.minuto - 10), deuda('benito', 5, 'juego', m.minuto)];
  assert.equal(acreedores(m)!.con, 'benito');
  // Y el que ya viene a cobrar, antes que nadie.
  m.cobrador = { con: 'pulpero', pos: { x: 0, y: 0 }, mirada: m.jugador.mirada, estado: 'viene', cuantos: 1, hasta: 0 };
  assert.deepEqual([acreedores(m)!.con, acreedores(m)!.apuro], ['pulpero', 2]);
});

test('un nombre largo se acorta sin dejar solo el «Don»', () => {
  const medir = (s: string): number => s.length * 6;
  assert.equal(nombreCorto('Francisco Banguela', 70, medir), 'Francisco');
  assert.equal(nombreCorto('Don Cosme', 10, medir), 'Don Cosme');
  assert.equal(nombreCorto('Mosquera', 70, medir), 'Mosquera');
});
