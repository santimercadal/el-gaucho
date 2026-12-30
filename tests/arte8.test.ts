/** Los dibujos de la etapa 8: Montevideo adentro de los muros. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Lienzo, SOMBRA } from '../src/arte/lienzo.ts';
import { P } from '../src/arte/paleta.ts';
import { TIPOS, type Tipo } from '../src/sim/cosas.ts';
import * as CIUDAD from '../tools/arte/ciudad.ts';
import { VARIANTES, dibujarObjeto } from '../tools/arte/objetos.ts';

const PALETA = new Set<number>([0, SOMBRA, ...Object.values(P)]);
const DE_LA_CIUDAD = Object.keys(CIUDAD) as Tipo[];
const clave = (l: Lienzo): string => l.px.join();
const opaco = (q: number): boolean => q >>> 24 === 255;

test('están los quince dibujos de la ciudad, con sus variantes', () => {
  assert.deepEqual([...DE_LA_CIUDAD].sort(), ['alto', 'barco', 'barraca', 'bote', 'cabildo', 'casona', 'comedias', 'fardos', 'farol', 'fuerte', 'mastil', 'matriz', 'muro', 'puerta', 'tendal']);
  assert.equal(VARIANTES('mastil'), 6);
});

test('cada variante mide lo suyo, no está vacía, usa la paleta, es distinta y apoya abajo', () => {
  for (const tipo of DE_LA_CIUDAD) {
    const { an, al } = TIPOS[tipo];
    const vistas = new Set<string>();
    for (let v = 0; v < VARIANTES(tipo); v++) {
      const l = dibujarObjeto(tipo, v);
      const quien = `${tipo} ${v}`;
      assert.deepEqual([l.an, l.al], [an, al], quien);
      assert.ok(l.px.filter(opaco).length > an * al * 0.08, `${quien} vacío`);
      assert.deepEqual([...l.px].filter((q) => !PALETA.has(q)), [], `${quien} fuera de la paleta`);
      // Lo más bajo que se pinta queda pegado al pie, que está a 2 px del borde.
      let abajo = 0;
      for (let y = 0; y < al; y++) for (let x = 0; x < an; x++) if (opaco(l.leer(x, y))) abajo = y;
      assert.ok(abajo >= al - 6 && abajo <= al - 1, `${quien} apoya en ${abajo} de ${al}`);
      vistas.add(clave(l));
    }
    assert.equal(vistas.size, VARIANTES(tipo), `${tipo} repite variantes`);
  }
});

test('el muro empalma consigo mismo cada 32 sin junta', () => {
  const t = dibujarObjeto('muro', 0);
  // Dos tramos seguidos: el de abajo tapa la cara del de arriba y el adarve sigue derecho.
  const dos = new Lienzo(t.an, t.al + 32).pegar(t, 0, 0).pegar(t, 0, 32);
  const salto = (a: number): number => Array.from({ length: t.an }, (_, x) => Number(dos.leer(x, a) !== dos.leer(x, a + 1))).reduce((s, n) => s + n, 0);
  const adentro = Math.max(...Array.from({ length: 31 }, (_, y) => salto(y)));
  assert.ok(salto(31) <= adentro, `la junta salta ${salto(31)} y adentro ${adentro}`);
  for (let y = 0; y < 32; y++) for (let x = 4; x < 29; x++) assert.ok(opaco(t.leer(x, y)), `hueco en el adarve en ${x},${y}`);
});

test('el portón abierto deja ver por el medio y el cerrado tapa el paso', () => {
  const [abierto, cerrado] = [dibujarObjeto('puerta', 0), dibujarObjeto('puerta', 1)];
  // El hueco son las 72 filas de abajo.
  const tapado = (l: Lienzo): number => {
    let n = 0;
    for (let y = 44; y < 68; y++) for (let x = 10; x < 22; x++) if (opaco(l.leer(x, y))) n++;
    return n / (24 * 12);
  };
  assert.ok(tapado(abierto) < 0.5);
  assert.equal(tapado(cerrado), 1);
});
