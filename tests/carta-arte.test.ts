import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ESCALA_CARTA, dibujarCarta, marcoDeCarta, rosaDeLosVientos, type PedidoCarta } from '../src/arte/carta.ts';
import { P } from '../src/arte/paleta.ts';
import type { Lienzo } from '../src/arte/lienzo.ts';
import { PAIS } from '../src/sim/pais.ts';
import { SITIOS } from '../src/sim/sitios.ts';

const PALETA = new Set<number>(Object.values(P));
const todo = new Set(SITIOS.map((s) => s.id));
const general = (cambios: Partial<PedidoCarta> = {}): PedidoCarta => ({
  escala: ESCALA_CARTA, x0: PAIS.x0, y0: PAIS.y0,
  an: Math.ceil((PAIS.x1 - PAIS.x0) / ESCALA_CARTA), al: Math.ceil((PAIS.y1 - PAIS.y0) / ESCALA_CARTA),
  visto: () => true, sabe: todo, anio: 1810, ...cambios,
});
const distintos = (a: Lienzo, b: Lienzo): number => a.px.reduce((n, q, i) => n + (q === b.px[i] ? 0 : 1), 0);
const cuantos = (l: Lienzo, color: number): number => l.px.reduce((n, q) => n + (q === color ? 1 : 0), 0);

test('el país entero entra en una hoja de unos 300×356, opaca y con la paleta', () => {
  const l = dibujarCarta(general());
  assert.ok(l.an > 260 && l.an < 340 && l.al > 320 && l.al < 400, `${l.an}×${l.al}`);
  assert.ok(l.px.every((q) => PALETA.has(q)));
  assert.equal(distintos(l, dibujarCarta(general())), 0);
});

test('lo no visto queda en blanco, con la costa y los ríos apenas', () => {
  const blanco = dibujarCarta(general({ visto: () => false, sabe: new Set() }));
  const lleno = dibujarCarta(general());
  assert.equal(cuantos(blanco, P.tintaAzul), 0);
  assert.equal(cuantos(blanco, P.papelMar), 0);
  assert.ok(cuantos(blanco, P.tinta) < 60, 'solo el pago lleva tinta plena');
  assert.ok(cuantos(blanco, P.tintaSuave) > 300, 'los caminos se ven aunque no se hayan andado');
  assert.ok(cuantos(blanco, P.tintaAzulSuave) > 200, 'los ríos grandes se insinúan');
  assert.ok(cuantos(lleno, P.tintaAzul) > 800 && cuantos(lleno, P.tinta) > 1500);
});

test('solo se dibujan los sitios que se conocen y ya existen', () => {
  const sin = dibujarCarta(general({ sabe: new Set(), anio: 1797 }));
  const belen = new Set(['belen']);
  assert.equal(distintos(sin, dibujarCarta(general({ sabe: belen, anio: 1797 }))), 0);
  assert.ok(distintos(sin, dibujarCarta(general({ sabe: belen, anio: 1805 }))) > 20);
});

test('al correr la vista el dibujo se corre sin cambiar', () => {
  for (const escala of [ESCALA_CARTA, 120]) {
    const o = general({ escala, x0: 0, y0: 0, an: 160, al: 140, visto: (x, y) => Math.hypot(x, y - 20000) < 30000 });
    const a = dibujarCarta(o);
    const b = dibujarCarta({ ...o, x0: 17 * escala, y0: 9 * escala });
    let n = 0;
    // El margen queda afuera: los signos y el rayado pueden entrar por el borde.
    for (let y = 30; y < 110; y++) for (let x = 40; x < 130; x++) if (a.leer(x, y) !== b.leer(x - 17, y - 9)) n++;
    assert.equal(n, 0, `escala ${escala}`);
  }
});

test('la vista general se dibuja rápido', () => {
  dibujarCarta(general());
  const t0 = performance.now();
  for (let i = 0; i < 5; i++) dibujarCarta(general());
  const promedio = (performance.now() - t0) / 5;
  assert.ok(promedio < 120, `${promedio.toFixed(0)} ms`);
});

test('la rosa y el marco', () => {
  for (const l of [rosaDeLosVientos(), marcoDeCarta(300, 200)]) assert.ok(l.px.every((q) => q === 0 || PALETA.has(q)));
  const marco = marcoDeCarta(300, 200);
  assert.equal(marco.an, 300);
  assert.equal(marco.leer(150, 100), 0, 'el centro queda libre');
});
