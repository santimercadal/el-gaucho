import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Hondura, Rumbos, andarDe, enMundo, enPantalla, rumboHacia, type Cajon } from '../src/escenas/iso.ts';

const caja = (x0: number, y0: number, x1: number, y1: number, clase: Cajon['clase'] = 'cuerpo'): Cajon & { d: number } => {
  const c = { x0, y0, x1, y1, clase, d: 0, poner: (d: number) => { c.d = d; } };
  return c;
};

test('de ida y vuelta, y las teclas van con la pantalla', () => {
  for (const [x, y] of [[0, 0], [120, 37], [-513, 9000]] as const) {
    const m = enMundo({ x: x - y, y: (x + y) / 2 });
    assert.ok(Math.hypot(m.x - x, m.y - y) < 1e-9);
  }
  for (const [tecla, signo] of [[{ x: 0, y: -1 }, [0, -1]], [{ x: 1, y: 0 }, [1, 0]], [{ x: -1, y: 1 }, [-1, 1]]] as const) {
    const w = andarDe(tecla), p = enPantalla({ x: w.x * 100, y: w.y * 100 });
    assert.deepEqual([Math.sign(p.x), Math.sign(p.y)], signo);
  }
});

test('el rumbo sale de lo que anduvo, y quieto no se da vuelta solo', () => {
  const r = new Rumbos(), costado = { vista: 'costado', espejo: false } as const;
  assert.equal(r.seguir('a', { x: 0, y: 0 }, costado), 0);
  assert.equal(r.seguir('a', { x: 2, y: 2 }, costado), 1);
  assert.equal(r.seguir('a', { x: 2, y: 2 }, costado), 1);
  assert.equal(r.seguir('a', { x: 2, y: 2 }, { vista: 'espalda', espejo: false }), 6);
  assert.equal(rumboHacia(-1, 0), 4);
});

test('alrededor de una casa ancha, cada uno queda del lado que le toca', () => {
  const h = new Hondura(), casa = caja(0, 0, 112, 62);
  h.registrar('casa', casa);
  h.ordenar();
  // Contra el frente y contra el costado del este, de punta a punta: adelante. Contra los otros dos: atrás.
  for (let t = 0; t <= 1; t += 0.1) {
    assert.ok(h.en({ x: 112 * t, y: 67 }) > casa.d, `frente ${t}`);
    assert.ok(h.en({ x: 117, y: 62 * t }) > casa.d, `este ${t}`);
    assert.ok(h.en({ x: 112 * t - 6, y: -4 }) < casa.d, `norte ${t}`);
    assert.ok(h.en({ x: -5, y: 62 * t }) < casa.d, `oeste ${t}`);
  }
});

test('adentro de una casa se está entre las paredes de atrás y las de adelante', () => {
  const h = new Hondura(), fondo = caja(0, 0, 112, 62, 'fondo'), frente = caja(0, 0, 112, 62);
  h.registrar('fondo', fondo);
  h.registrar('frente', frente);
  h.ordenar();
  for (const [x, y] of [[10, 14], [100, 14], [56, 30], [12, 56], [100, 56]] as const) {
    const d = h.en({ x, y });
    assert.ok(d > fondo.d && d < frente.d, `${x},${y}`);
  }
  assert.ok(h.en({ x: 50, y: -4 }) < fondo.d);
  assert.ok(h.en({ x: 3, y: 70 }) > frente.d);
});

test('dos casas vecinas se ordenan por la que está más adelante, aunque la otra esté más a la derecha', () => {
  const h = new Hondura(), sur = caja(0, 0, 100, 60), norte = caja(90, -80, 290, -20);
  h.registrar('sur', sur);
  h.registrar('norte', norte);
  h.ordenar();
  assert.ok(sur.d > norte.d);
  // Entre las dos.
  const d = h.en({ x: 95, y: -10 });
  assert.ok(d > norte.d && d < sur.d);
});

test('bajo la enramada se está adelante', () => {
  const h = new Hondura(), e = caja(0, 0, 80, 50, 'abierto');
  h.registrar('e', e);
  h.ordenar();
  assert.ok(h.en({ x: 10, y: 10 }) > e.d);
  assert.ok(h.en({ x: 10, y: -5 }) < e.d);
});
