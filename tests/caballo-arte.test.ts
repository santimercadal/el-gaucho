import assert from 'node:assert/strict';
import { test } from 'node:test';
import { APOYO, ASIENTO, CABALLO_AL, CABALLO_AN, CUADROS, MARCHAS, cuadroCaballo, delante, dibujarCaballo, hojaCaballo, hojaDelante, medidasHoja, type Montura } from '../src/arte/caballo.ts';
import type { Lienzo } from '../src/arte/lienzo.ts';
import { ASPECTO_INICIAL, CUADRO_AL, CUADRO_AN, MONTADO, PIES, VISTAS, dibujarPersonaje, type Figura } from '../src/arte/personaje.ts';
import { PELAJES } from '../src/sim/tipos.ts';

const MONTURAS: Montura[] = ['pelo', 'recado', 'cargado'];
const PELOS = PELAJES.map((_, i) => i);
const opaco = (l: Lienzo, x: number, y: number): boolean => l.leer(x, y) >>> 24 === 255;
const filas = (l: Lienzo): number[] => [...Array(l.al).keys()].filter((y) => [...Array(l.an).keys()].some((x) => opaco(l, x, y)));
const igual = (a: Lienzo, b: Lienzo): boolean => a.px.every((q, i) => q === b.px[i]);

test('caballo: hay un cuadro por vista y marcha, con su nombre', () => {
  assert.equal(CUADROS.length, VISTAS.length * MARCHAS.length);
  assert.equal(new Set(CUADROS.map((c) => cuadroCaballo(c.vista, c.marcha))).size, CUADROS.length);
});

test('caballo: todo cuadro mide lo suyo, tiene dibujo, no está cortado y lo de adelante es parte de él', () => {
  for (const p of PELOS)
    for (const montura of MONTURAS)
      for (const { vista, marcha } of CUADROS) {
        const donde = `${PELAJES[p]} ${vista} ${marcha} ${montura}`;
        const l = dibujarCaballo(p, vista, marcha, montura);
        const d = delante(p, vista, marcha, montura);
        assert.deepEqual([l.an, l.al, d.an, d.al], [CABALLO_AN, CABALLO_AL, CABALLO_AN, CABALLO_AL]);
        assert.ok(l.px.filter((q) => q >>> 24 === 255).length > 250, `vacío: ${donde}`);
        for (let y = 0; y < CABALLO_AL; y++)
          for (let x = 0; x < CABALLO_AN; x++) {
            const q = l.leer(x, y);
            assert.ok(q >>> 24 === 0 || q >>> 24 === 255, `alfa parcial: ${donde}`);
            // Los colores de trabajo no pueden quedar sin pintar.
            assert.ok(q === 0 || (q & 0xffffff) > 12, `sin pintar en ${x},${y}: ${donde}`);
            if (d.leer(x, y)) assert.equal(d.leer(x, y), q, `adelante distinto en ${x},${y}: ${donde}`);
            if (x === 0 || y === 0 || x === CABALLO_AN - 1 || y === CABALLO_AL - 1) assert.ok(q === 0 || q === 0xff2b2130, `cortado en ${x},${y}: ${donde}`);
          }
        assert.equal(filas(d).length > 0, vista !== 'costado', `adelante: ${donde}`);
      }
});

test('caballo: quieto, los cascos apoyan en la fila del suelo', () => {
  for (const p of PELOS)
    for (const montura of MONTURAS)
      for (const vista of VISTAS) assert.equal(filas(dibujarCaballo(p, vista, 'quieto', montura)).at(-1), APOYO - 1, `${PELAJES[p]} ${vista} ${montura}`);
});

test('caballo: los pelajes, las monturas y las marchas se distinguen', () => {
  for (const vista of VISTAS) {
    assert.equal(new Set(PELOS.map((p) => dibujarCaballo(p, vista, 'quieto', 'pelo').px.join())).size, PELAJES.length, vista);
    assert.equal(new Set(MONTURAS.map((m) => dibujarCaballo(0, vista, 'quieto', m).px.join())).size, MONTURAS.length, vista);
  }
  assert.equal(new Set(MARCHAS.map((m) => dibujarCaballo(0, 'costado', m, 'pelo').px.join())).size, MARCHAS.length);
});

test('caballo: el asiento cae sobre el lomo', () => {
  for (const { vista, marcha } of CUADROS) {
    const { x, y } = ASIENTO[vista][marcha];
    assert.ok(Number.isInteger(x) && Number.isInteger(y));
    const l = dibujarCaballo(0, vista, marcha, 'pelo');
    // De costado el lomo está justo ahí; de frente y de espalda el cuello y la cabeza pueden quedar más arriba.
    if (vista === 'costado') {
      const lomo = [...Array(CABALLO_AL).keys()].find((j) => opaco(l, x, j))!;
      assert.ok(Math.abs(lomo - y) <= 3, `${marcha}: lomo en ${lomo}, asiento en ${y}`);
    }
    assert.ok([-2, -1, 0, 1, 2, 3].some((d) => opaco(l, x, y + d)), `${vista} ${marcha}`);
  }
});

test('caballo: la hoja se corta en los cuadros que dice medidasHoja', () => {
  const m = medidasHoja();
  assert.deepEqual(m, { columnas: MARCHAS.length, filas: VISTAS.length, an: CABALLO_AN, al: CABALLO_AL });
  for (const [hoja, uno] of [[hojaCaballo, dibujarCaballo], [hojaDelante, delante]] as const) {
    const h = hoja(9, 'cargado');
    assert.deepEqual([h.an, h.al], [m.columnas * m.an, m.filas * m.al]);
    VISTAS.forEach((v, j) => MARCHAS.forEach((marcha, i) => {
      const l = uno(9, v, marcha, 'cargado');
      for (let y = 0; y < m.al; y++) for (let x = 0; x < m.an; x++) assert.equal(h.leer(i * m.an + x, j * m.al + y), l.leer(x, y), `${v} ${marcha}`);
    }));
  }
});

test('jinete: montado entra en el cuadro de siempre, se ve distinto y apoya en MONTADO', () => {
  const PUESTA = { sombrero: true, torso: true, panuelo: true, chiripa: true, botas: true };
  const montado: Figura = { puesta: PUESTA, mojado: 0, postura: 'montado', arma: 'nada' };
  assert.ok(MONTADO.x > 0 && MONTADO.x < CUADRO_AN && MONTADO.y > 0 && MONTADO.y < PIES);
  for (let prenda = 0; prenda < 4; prenda++)
    for (const vista of VISTAS)
      for (const paso of [0, 1, 2] as const) {
        const a = { ...ASPECTO_INICIAL, prenda };
        const l = dibujarPersonaje(a, vista, paso, montado);
        assert.deepEqual([l.an, l.al], [CUADRO_AN, CUADRO_AL]);
        assert.ok(opaco(l, MONTADO.x, MONTADO.y), `sin asiento: ${vista} ${prenda}`);
        for (let y = 0; y < CUADRO_AL; y++) assert.ok(!opaco(l, 0, y) && !opaco(l, CUADRO_AN - 1, y), `toca el costado: ${vista} ${prenda}`);
        for (let x = 0; x < CUADRO_AN; x++) assert.ok(!opaco(l, x, CUADRO_AL - 1), `toca abajo: ${vista} ${prenda}`);
        assert.ok(!igual(l, dibujarPersonaje(a, vista, paso)));
        for (const k of Object.keys(PUESTA)) if (k === 'botas' || k === 'sombrero') assert.ok(!igual(l, dibujarPersonaje(a, vista, paso, { ...montado, puesta: { ...PUESTA, [k]: false } })), `${k} ${vista}`);
        for (const arma of ['facon', 'trabuco'] as const) assert.ok(!igual(l, dibujarPersonaje(a, vista, paso, { ...montado, arma })), `${arma} ${vista}`);
      }
});
