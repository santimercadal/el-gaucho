import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crearMundo } from '../src/sim/mundo.ts';
import { paseantes } from '../src/sim/paseantes.ts';
import { MINUTOS_DIA } from '../src/sim/tiempo.ts';
import { ASPECTO_INICIAL } from '../src/arte/personaje.ts';
import { CENTRO_CIUDAD } from '../src/sim/traza.ts';
import { choque } from '../src/sim/vivo.ts';
import type { Mundo } from '../src/sim/tipos.ts';

const enLaCiudad = (hora: number, dia = 1): Mundo => {
  const m = crearMundo(5, 'Prueba', ASPECTO_INICIAL);
  m.jugador.pos = { ...CENTRO_CIUDAD };
  m.clima = 'despejado';
  m.minuto = dia * MINUTOS_DIA + hora * 60;
  return m;
};
const andan = (m: Mundo): number => paseantes(m).filter((p) => p.anda).length;

test('de día hay gente en la calle; de noche queda la ronda; lejos, nadie', () => {
  assert.ok(andan(enLaCiudad(12)) >= 14);
  assert.equal(andan(enLaCiudad(2)), 2);
  const m = enLaCiudad(12);
  m.clima = 'tormenta';
  assert.ok(andan(m) < andan(enLaCiudad(12)));
  m.jugador.pos = { x: 232, y: 296 };
  assert.deepEqual(paseantes(m), []);
});

test('caminan por la calle: ni atraviesan paredes ni pegan saltos', () => {
  const m = enLaCiudad(12);
  let mal = 0;
  let vistos = 0;
  let antes = paseantes(m);
  for (let k = 0; k < 400; k++) {
    m.minuto += 0.5;
    const ahora = paseantes(m);
    ahora.forEach((p, i) => {
      const q = antes[i]!;
      assert.ok(Math.abs(p.pos.x - q.pos.x) + Math.abs(p.pos.y - q.pos.y) < 12, `${p.id} saltó`);
      vistos++;
      if (!choque(m)(p.pos.x, p.pos.y)) mal++;
    });
    antes = ahora;
  }
  assert.ok(vistos > 5000);
  assert.ok(mal / vistos < 0.02, `${mal} de ${vistos} adentro de algo`);
});

test('mirarlos no gasta azar ni cambia nada', () => {
  const m = enLaCiudad(9);
  const antes = JSON.stringify(m);
  paseantes(m);
  assert.equal(JSON.stringify(m), antes);
});
