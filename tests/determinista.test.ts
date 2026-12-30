import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alAzar } from './larga.ts';

test('determinista: la misma semilla y las mismas órdenes dan el mismo mundo', () => {
  const a = alAzar(9, 5, false);
  const b = alAzar(9, 5, false);
  assert.deepEqual(a.m, b.m);
  assert.notDeepEqual(alAzar(10, 5, false).m, a.m);
});
