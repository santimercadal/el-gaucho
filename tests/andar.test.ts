import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CUADRO_INICIAL, PASO_MAXIMO, VELOCIDAD, elegirCuadro, mover } from '../src/sim/andar.ts';
import { INICIO, libre, terreno } from '../src/sim/mapa.ts';

const siempre = (): boolean => true;
const nada = { x: 0, y: 0 };

test('velocidad: la diagonal no es más rápida y el paso de tiempo tiene tope', () => {
  for (const dir of [{ x: 1, y: 0 }, { x: 1, y: 1 }, { x: -30, y: 4 }, { x: 0.1, y: -0.1 }]) {
    const p = mover(nada, dir, 0.02, siempre);
    assert.ok(Math.abs(Math.hypot(p.x, p.y) - VELOCIDAD * 0.02) < 1e-9);
  }
  assert.ok(Math.abs(mover(nada, { x: 1, y: 0 }, 5, siempre).x - VELOCIDAD * PASO_MAXIMO) < 1e-9);
  assert.deepEqual(mover(nada, nada, 0.02, siempre), nada);
});

test('contra una pared se desliza y no la cruza', () => {
  let p = { x: 98, y: 0 };
  for (let i = 0; i < 40; i++) p = mover(p, { x: 1, y: 1 }, 0.05, (x) => x < 100);
  assert.ok(p.x < 100 && p.x > 99);
  assert.ok(p.y > 50);
});

test('en el mapa real no atraviesa agua ni paredes', () => {
  let agua = 0;
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    for (const salida of [INICIO, { x: 850, y: 300 }, { x: 470, y: 620 }]) {
      assert.ok(libre(salida.x, salida.y));
      let p = salida;
      for (let i = 0; i < 700; i++) {
        p = mover(p, { x: Math.cos(a), y: Math.sin(a) }, 0.05);
        assert.ok(libre(p.x, p.y), `posición inválida en ${p.x},${p.y}`);
        if (terreno(p.x, p.y) === 'agua') agua++;
      }
    }
  }
  assert.equal(agua, 0);
});

test('cuadro: vista, espejo y ciclo de paso', () => {
  const izq = elegirCuadro(CUADRO_INICIAL, { x: -1, y: 0 }, 0.01);
  assert.deepEqual([izq.vista, izq.espejo, izq.paso], ['costado', true, 1]);
  assert.equal(elegirCuadro(CUADRO_INICIAL, { x: 0, y: -1 }, 0.01).vista, 'espalda');
  assert.equal(elegirCuadro(CUADRO_INICIAL, { x: 0, y: 1 }, 0.01).vista, 'frente');
  const pasos: number[] = [];
  let c = CUADRO_INICIAL;
  for (let i = 0; i < 60; i++) {
    c = elegirCuadro(c, { x: 1, y: 0 }, 0.02);
    if (pasos.at(-1) !== c.paso) pasos.push(c.paso);
  }
  assert.deepEqual(pasos.slice(0, 5), [1, 0, 2, 0, 1]);
  const quieto = elegirCuadro(izq, nada, 0.02);
  assert.deepEqual([quieto.vista, quieto.espejo, quieto.paso], ['costado', true, 0]);
});
