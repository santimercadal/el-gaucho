import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aQuienTaba, chancesTaba, decideTaba, jugadasDeTaba, jugarTaba, tabaNueva, validarTaba, type Taba } from '../src/sim/taba.ts';
import { tirar } from '../src/sim/naipes.ts';
import type { CaraTaba, JugadaTaba, Manera } from '../src/sim/tipos-juegos.ts';

const PERMITIDOS = /^[a-zA-ZáéíóúüñÁÉÍÓÚÜÑ0-9 ¿¡!?,.;:()\-—"']*$/;
const manera: Manera = { miente: 0.5, quiere: 0.5, juega: 0.8, gestos: 0.8, trampa: 0.7 };

function frecuencias(pulso: number, silla: number, cargada: boolean): Record<CaraTaba, number> {
  const van = { suerte: 0, culo: 0, costado: 0, pinino: 0 };
  const t = tabaNueva({ sillas: 2, semilla: 4, cargada, duena: 0 });
  const veces = 40000;
  for (let i = 0; i < veces; i++) {
    t.turno = silla;
    const s = jugarTaba(t, silla, { tipo: 'tirar', pulso })[0]!;
    assert.ok(s.tipo === 'cae');
    van[s.cara] += 1 / veces;
  }
  return van;
}

test('las frecuencias, limpia y cargada', () => {
  const casos: [number, number, boolean, number[]][] = [
    [1, 0, false, [48, 4, 26, 22]], [0, 0, false, [24, 1, 48, 27]], [1, 0, true, [63, 4, 11, 22]],
    [1, 1, true, [36, 4, 38, 22]], [0, 1, true, [12, 1, 60, 27]],
  ];
  for (const [pulso, silla, cargada, [suerte, pinino, culo, costado]] of casos) {
    const f = frecuencias(pulso, silla, cargada);
    for (const [k, v] of Object.entries({ suerte, pinino, culo, costado }))
      assert.ok(Math.abs(f[k as CaraTaba] * 100 - v!) < 1.2, `${pulso} ${silla} ${cargada} ${k}: ${f[k as CaraTaba]}`);
  }
  for (const carga of [-1, 0, 1] as const) for (const p of [0, 0.3, 1])
    assert.ok(Math.abs(Object.values(chancesTaba(p, carga)).reduce((a, b) => a + b) - 1) < 1e-9);
});

test('quién cobra, quién paga y quién sigue', () => {
  const t = tabaNueva({ sillas: 3, semilla: 8, cargada: false, duena: -1 });
  const vistas = new Set<CaraTaba>();
  for (let i = 0; i < 600; i++) {
    const s = aQuienTaba(t);
    const racha = t.racha;
    const [primero, ...gana] = jugarTaba(t, s, { tipo: 'tirar', pulso: 0.5 });
    const cae = primero!;
    assert.ok(cae.tipo === 'cae');
    vistas.add(cae.cara);
    if (cae.cara === 'costado') assert.deepEqual([gana, aQuienTaba(t), t.racha], [[], s, racha]);
    else if (cae.cara === 'culo') {
      assert.deepEqual(gana, [1, 2].map((k) => ({ tipo: 'gana', silla: (s + k) % 3, veces: 1, paga: s })));
      assert.deepEqual([aQuienTaba(t), t.racha], [(s + 1) % 3, 0]);
    } else {
      assert.deepEqual(gana, [{ tipo: 'gana', silla: s, veces: cae.cara === 'pinino' ? 2 : 1 }]);
      assert.deepEqual([aQuienTaba(t), t.racha], [s, racha + 1]);
    }
  }
  assert.equal(vistas.size, 4);
});

test('jugadas ilegales no cambian nada', () => {
  const t = tabaNueva({ sillas: 2, semilla: 2, cargada: true, duena: 1 });
  const antes = JSON.stringify(t);
  const malas: [number, JugadaTaba][] = [
    [1, { tipo: 'tirar', pulso: 1 }], [0, { tipo: 'tirar', pulso: 2 }], [0, { tipo: 'tirar', pulso: NaN }], [0, { tipo: 'cambiarTaba' }],
    [1, { tipo: 'cambiarTaba' }], [1, { tipo: 'revisar' }], [5, { tipo: 'revisar' }], [-1, { tipo: 'revisar' }],
  ];
  for (const [s, j] of malas) assert.deepEqual(jugarTaba(t, s, j), [], JSON.stringify(j));
  assert.equal(JSON.stringify(t), antes);
  assert.equal(tabaNueva({ sillas: 2, semilla: 2, cargada: true, duena: -1 }).cargada, false);
});

test('revisar pesca la carga siete de cada diez, una vez mientras tira el mismo', () => {
  let pescadas = 0;
  for (let i = 0; i < 4000; i++) {
    const t = tabaNueva({ sillas: 2, semilla: i * 7919, cargada: true, duena: 1 });
    const s = jugarTaba(t, 0, { tipo: 'revisar' });
    assert.deepEqual(jugarTaba(t, 0, { tipo: 'revisar' }), []);
    const r = s[0]!;
    assert.ok(r.tipo === 'revisada');
    if (r.cargada) { pescadas++; assert.deepEqual([t.cargada, t.puesta, s[1]], [false, false, { tipo: 'cambia' }]); }
    else assert.equal(t.puesta, true);
  }
  assert.ok(Math.abs(pescadas / 4000 - 0.7) < 0.03, `${pescadas}`);
  // Guardada en el bolsillo no se pesca.
  const t = tabaNueva({ sillas: 2, semilla: 1, cargada: true, duena: 0 });
  assert.deepEqual(jugarTaba(t, 0, { tipo: 'cambiarTaba' }), [{ tipo: 'cambia' }]);
  assert.deepEqual(jugarTaba(t, 1, { tipo: 'revisar' }), [{ tipo: 'revisada', cargada: false }]);
});

test('partidas al azar: determinismo y guardado', () => {
  let semilla = 5;
  const azar = (): number => { let r: number; [r, semilla] = tirar(semilla); return r; };
  for (let p = 0; p < 60; p++) {
    const o = { sillas: (2 + (p % 3)) as 2, semilla: p, cargada: p % 2 === 0, duena: p % 2 };
    const t = tabaNueva(o);
    const otra = tabaNueva(o);
    for (let i = 0; i < 200; i++) {
      const s = Math.floor(azar() * o.sillas);
      const l = jugadasDeTaba(t, s);
      if (!l.length) continue;
      let j = l[Math.floor(azar() * l.length)]!;
      if (j.tipo === 'tirar') j = { tipo: 'tirar', pulso: azar() };
      const sucesos = jugarTaba(t, s, j);
      assert.ok(sucesos.length);
      assert.deepEqual(jugarTaba(otra, s, j), sucesos);
      assert.deepEqual(validarTaba(JSON.parse(JSON.stringify(t))), t);
    }
  }
});

test('validar no confía en nada', () => {
  const t = tabaNueva({ sillas: 3, semilla: 9, cargada: true, duena: 2 });
  assert.deepEqual(validarTaba(t), t);
  for (const basura of [null, undefined, 1, 'taba', [], {}]) assert.equal(validarTaba(basura), null);
  const malos: unknown[] = [undefined, null, -5, 1.5, 1e12, NaN, 'x', [], {}, [-1, 0, 0]];
  for (const k of Object.keys(t)) for (const v of malos) {
    const roto = { ...structuredClone(t), [k]: v };
    const r = validarTaba(roto);
    if (r) assert.deepEqual(r, roto, `${k}=${JSON.stringify(v)}`);
  }
  assert.equal(validarTaba({ ...t, cargada: false }), null);
  assert.equal(validarTaba({ ...t, suertes: [1, 0, 0] }), null);
});

test('el rival juega legal, no sabe de la carga ajena y habla con la fuente del juego', () => {
  const frases = new Set<string>();
  const hizo = new Set<string>();
  for (let p = 0; p < 300; p++) {
    const t: Taba = tabaNueva({ sillas: 2, semilla: p, cargada: true, duena: 0 });
    for (let i = 0; i < 60; i++) {
      const s = aQuienTaba(t);
      const d = decideTaba(t, s, manera);
      if (s !== t.duena) assert.deepEqual(decideTaba({ ...t, cargada: false, puesta: false }, s, manera), d);
      frases.add(d.frase);
      hizo.add(d.jugada.tipo);
      assert.ok(jugarTaba(t, s, d.jugada).length, JSON.stringify(d.jugada));
    }
  }
  assert.equal(hizo.size, 3);
  assert.ok(frases.size > 12, `${frases.size}`);
  for (const f of frases) { assert.match(f, PERMITIDOS); assert.ok(f.length <= 60, f); }
});
