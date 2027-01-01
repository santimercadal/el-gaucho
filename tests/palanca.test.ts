import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Palanca, RADIO_PALANCA, RADIO_PASEO } from '../src/plataforma/entrada.ts';

test('la palanca: quieta en el medio, al paso en el circulito y corriendo más allá', () => {
  const p = new Palanca();
  p.apoyar(1, 60, 100, 270);
  assert.ok(p.activa && !p.corre);
  assert.deepEqual(p.direccion(), { x: 0, y: 0 });
  p.arrastrar(1, 60 + RADIO_PASEO - 2, 100);
  assert.ok(p.direccion().x > 0 && !p.corre, 'poquito: camina');
  p.arrastrar(1, 60 + RADIO_PASEO + 3, 100);
  assert.ok(p.corre, 'pasando el circulito: corre');
  p.arrastrar(1, 400, 100);
  assert.equal(p.punta.x, 60 + RADIO_PALANCA, 'no se va del aro');
  assert.ok(p.corre);
  p.arrastrar(1, 63, 100);
  assert.ok(!p.corre, 'si se afloja, vuelve al paso');
  p.levantar(1);
  assert.ok(!p.activa && !p.corre);
});

test('la palanca sigue a un solo dedo y nace a la izquierda', () => {
  const p = new Palanca();
  p.apoyar(1, 200, 100, 270);
  assert.ok(!p.activa);
  p.apoyar(1, 50, 100, 270);
  p.apoyar(2, 90, 100, 270);
  p.arrastrar(2, 130, 100);
  assert.ok(!p.corre);
  p.levantar(2);
  assert.ok(p.activa);
});
