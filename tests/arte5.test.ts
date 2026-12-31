/** Los dibujos planos de la etapa 5: que estén, midan lo suyo, no salgan vacíos ni cortados y usen la paleta. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Lienzo, SOMBRA } from '../src/arte/lienzo.ts';
import { P } from '../src/arte/paleta.ts';
import { ETAPA5, ITEMS5 } from '../tools/arte/etapa5.ts';
import { EXTRAS } from '../tools/arte/extras.ts';
import { dibujarObjeto } from '../tools/arte/objetos.ts';

const lista = (nombres: string[], an: number, al: number): [string[], number, number] => [nombres, an, al];
const CUADROS: [string[], number, number][] = [
  lista(['charque', 'pan', 'leche', 'queso', 'lana', 'marcela', 'guaco'].map((n) => `item-${n}`), 16, 16),
  lista(['marcela-0', 'marcela-1'], 16, 16),
  lista(['guaco-0', 'guaco-1'], 24, 24),
  lista(['infeccion', 'descompostura', 'pulmonia', 'viruela', 'coral'].map((n) => `icono-${n}`), 9, 9),
  lista(['icono-almanaque', 'icono-familia'], 16, 16),
];
/** Los yuyos son tipos del mapa: el generador los saca de dibujarObjeto, no de EXTRAS. */
const YUYOS = (['marcela', 'guaco'] as const).flatMap((t) => [0, 1].map((v) => ({ nombre: `${t}-${v}`, dibujar: () => dibujarObjeto(t, v) })));
const dibujo = (nombre: string): Lienzo => {
  const e = [...EXTRAS, ...YUYOS].filter((q) => q.nombre === nombre);
  assert.equal(e.length, 1, `${nombre}: tiene que estar una sola vez`);
  return e[0]!.dibujar();
};
const opaco = (q: number): boolean => q >>> 24 === 255;
const PALETA = new Set<number>([0, SOMBRA, ...Object.values(P)]);

test('los cuadros de la etapa 5 están, miden lo suyo, no están vacíos ni cortados y usan la paleta', () => {
  // En el borde solo puede haber contorno o sombra.
  const orilla = new Set<number>([0, SOMBRA, P.linea, P.maderaHonda, P.pajaHonda, P.hojaHonda]);
  for (const [nombres, an, al] of CUADROS)
    for (const nombre of nombres) {
      const l = dibujo(nombre);
      assert.deepEqual([l.an, l.al], [an, al], nombre);
      assert.ok(l.px.filter(opaco).length >= 20, `${nombre} vacío`);
      assert.deepEqual([...l.px].filter((q) => !PALETA.has(q)), [], `${nombre} fuera de la paleta`);
      for (let y = 0; y < al; y++)
        for (let x = 0; x < an; x++)
          if (x === 0 || y === 0 || x === an - 1 || y === al - 1)
            assert.ok(orilla.has(l.leer(x, y)) || nombre.startsWith('icono-'), `${nombre} cortado en ${x},${y}`);
    }
});

test('no queda ningún cuadro de la etapa 5 sin revisar', () => {
  const revisados = new Set(CUADROS.flatMap(([n]) => n));
  const hechos = [...ETAPA5.map((e) => e.nombre), ...Object.keys(ITEMS5).map((a) => `item-${a}`)];
  assert.deepEqual(hechos.filter((n) => !revisados.has(n)), []);
});

