import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gesto, ordenar, pagina, paginas, quienSaluda, recortados, saludosNuevos, SALUDO, tiempos, vinculo, visibles } from '../src/sim/charla-caja.ts';
import { RENOMBRE, TRATO } from '../src/sim/numeros.ts';
import { nuevo } from './util.ts';

const pulpero = { tipo: 'vecino', id: 'pulpero' } as const;

test('lo que no se preguntó va primero y lo ya preguntado al final, sin mezclar cada grupo', () => {
  const l = [{ id: 'a', tenue: true }, { id: 'b' }, { id: 'c', tenue: true }, { id: 'd', tenue: false }];
  assert.deepEqual(ordenar(l).map((q) => q.id), ['b', 'd', 'a', 'c']);
  assert.deepEqual(l.map((q) => q.id), ['a', 'b', 'c', 'd'], 'no toca la lista original');
});

test('de a cuatro respuestas, y pasando de la última se vuelve a la primera', () => {
  const l = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  assert.equal(paginas(l.length), 3);
  assert.deepEqual(pagina(l, 0), [1, 2, 3, 4]);
  assert.deepEqual(pagina(l, 2), [9]);
  assert.deepEqual(pagina(l, 3), [1, 2, 3, 4]);
  assert.deepEqual(pagina(l, -1), [9]);
  assert.equal(paginas(0), 1);
  assert.deepEqual(pagina([], 0), []);
});

test('el gesto sale del trato: de enemigo enojado, de amigo contento, y lo triste se dice triste', () => {
  const m = nuevo();
  assert.equal(gesto(m, pulpero, 'Buen día. Qué va a llevar.'), 'tranquilo');
  assert.equal(vinculo(m, pulpero), 'nuevo');
  m.trato.pulpero = TRATO.amigo;
  assert.equal(vinculo(m, pulpero), 'amigo');
  assert.equal(gesto(m, pulpero, 'Buen día. Qué va a llevar.'), 'contento');
  assert.equal(gesto(m, pulpero, 'Al finado lo enterramos ayer.'), 'apenado');
  m.trato.pulpero = TRATO.putea;
  assert.equal(vinculo(m, pulpero), 'entreOjos');
  assert.equal(gesto(m, pulpero, 'Buen día.'), 'enojado');
  m.trato.pulpero = 0;
  assert.equal(gesto(m, pulpero, 'Mandate mudar.'), 'enojado');
});

test('las deudas se ven en cómo te tiene, de los dos lados', () => {
  const m = nuevo();
  m.deudas.push({ con: 'pulpero', cuanto: 10, clase: 'fiado', desde: m.minuto, plazo: m.minuto + 100, faltas: 0 });
  assert.equal(vinculo(m, pulpero), 'leDebes');
  m.deudas = [];
  m.deben.push({ quien: 'pulpero', cuanto: 5, desde: m.minuto });
  assert.equal(vinculo(m, pulpero), 'teDebe');
  // El enojo tapa las cuentas.
  m.trato.pulpero = TRATO.niega;
  assert.equal(vinculo(m, pulpero), 'entreOjos');
});

test('con la gente de un sitio cuenta lo que piensa el sitio', () => {
  const m = nuevo(), quien = { tipo: 'sitio', id: 'montevideo:0' } as const;
  assert.equal(vinculo(m, quien), 'nuevo');
  m.renombre.montevideo = RENOMBRE.frio;
  assert.equal(vinculo(m, quien), 'entreOjos');
  m.renombre.montevideo = RENOMBRE.amigo;
  assert.equal(vinculo(m, quien), 'amigo');
});

test('el texto aparece de a poco, frena en comas y puntos y no frena adentro de un número', () => {
  const t = tiempos('Sí, son 1.500. Andá', 10);
  assert.equal(visibles(t, -1), 0);
  assert.equal(visibles(t, 0), 1);
  assert.equal(t[2]! - t[1]!, 10);
  assert.equal(t[3]! - t[2]!, 60, 'después de la coma');
  const punto = 'Sí, son 1.500. Andá'.indexOf('.500');
  assert.equal(t[punto + 1]! - t[punto]!, 10, 'el punto de los miles no frena');
  assert.equal(t[punto + 5]! - t[punto + 4]!, 120, 'el punto final sí');
  assert.equal(visibles(t, 1e9), t.length);
  assert.equal(visibles(tiempos('Entero de una.', 0), 0), 'Entero de una.'.length);
});

test('los renglones se cortan antes de aparecer y no se reacomodan', () => {
  const r = ['Buenas y', 'santas.'];
  assert.deepEqual(recortados(r, 0), ['', '']);
  assert.deepEqual(recortados(r, 5), ['Buena', '']);
  assert.deepEqual(recortados(r, 11), ['Buenas y', 'sa']);
  assert.deepEqual(recortados(r, 99), r);
});

test('se saluda al llegar, no quedándose, ni seguido, ni de a dos', () => {
  const s = saludosNuevos(), cerca = { clave: 'a', dist: 20 }, otro = { clave: 'b', dist: 30 };
  assert.equal(quienSaluda(s, [{ clave: 'a', dist: SALUDO.cerca + 1 }], 0), null);
  assert.equal(quienSaluda(s, [cerca], 100), 'a');
  assert.equal(quienSaluda(s, [cerca], 200), null, 'sigue ahí');
  assert.equal(quienSaluda(s, [cerca, otro], 300), null, 'recién saludó otro');
  assert.equal(quienSaluda(s, [], 20_000), null);
  assert.equal(quienSaluda(s, [cerca], 21_000), null, 'la misma persona, hace poco');
  assert.equal(quienSaluda(s, [otro], 22_000), 'b');
  assert.equal(quienSaluda(s, [], 200_000), null);
  assert.equal(quienSaluda(s, [cerca], 200_001), 'a');
});
