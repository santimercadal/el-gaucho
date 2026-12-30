import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MINUTOS_DIA, azar, fechaDe } from '../src/sim/tiempo.ts';

test('el almanaque arranca en marzo de 1797 y cada día vale un mes', () => {
  const f = fechaDe(7 * 60 + 5);
  assert.deepEqual([f.dia, f.mes, f.anio, f.hora, f.minuto, f.estacion], [1, 2, 1797, 7, 5, 'otoño']);
  const enero = fechaDe(MINUTOS_DIA * 10);
  assert.deepEqual([enero.mes, enero.anio, enero.estacion], [0, 1798, 'verano']);
});

test('de noche no hay luz, al mediodía es plena, y en verano el día es más largo', () => {
  const horasDeLuz = (dia: number): number => Array.from({ length: 24 }, (_, h) => fechaDe(dia * MINUTOS_DIA + h * 60).luz).filter((l) => l > 0.5).length;
  assert.equal(fechaDe(0).luz, 0);
  assert.equal(fechaDe(720).luz, 1);
  assert.ok(horasDeLuz(9) > horasDeLuz(3) + 3);
});

test('el azar se repite con la misma semilla y queda entre 0 y 1', () => {
  const [a, b] = [{ semilla: 7 }, { semilla: 7 }];
  const tirada = (m: { semilla: number }): number[] => Array.from({ length: 500 }, () => azar(m));
  const x = tirada(a);
  assert.deepEqual(x, tirada(b));
  assert.ok(x.every((v) => v >= 0 && v < 1) && Math.abs(x.reduce((s, v) => s + v) / 500 - 0.5) < 0.05);
});
