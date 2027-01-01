import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estacionDeMes, rafaga, viento } from '../src/sim/viento.ts';

test('el viento sale solo del minuto y del cielo, y arrecia con el mal tiempo', () => {
  assert.deepEqual(viento(5000, 'despejado'), viento(5000, 'despejado'));
  for (let minuto = 0; minuto < 20000; minuto += 97) {
    const fuerzas = (['despejado', 'nublado', 'lluvia', 'tormenta'] as const).map((c) => viento(minuto, c).fuerza);
    assert.ok(fuerzas.every((f) => f >= 0 && f <= 1));
    assert.ok(fuerzas[0]! < fuerzas[3]!);
    const v = viento(minuto, 'nublado');
    assert.ok(Math.abs(Math.hypot(v.x, v.y) - 1) < 1e-9);
  }
});

test('las ráfagas cruzan el campo: no soplan en todos lados a la vez', () => {
  const muestras = Array.from({ length: 400 }, (_, i) => rafaga((i % 20) * 60, Math.floor(i / 20) * 60, { x: 0, y: 0 }));
  assert.ok(muestras.every((g) => g >= 0 && g <= 1));
  assert.ok(muestras.some((g) => g === 0) && muestras.some((g) => g > 0.4));
});

test('las estaciones del hemisferio sur', () => {
  assert.deepEqual([0, 2, 5, 8, 11, 12].map(estacionDeMes), [0, 1, 2, 3, 0, 0]);
});
