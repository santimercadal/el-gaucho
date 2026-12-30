/** Los dibujos de la etapa 5: que estén, midan lo suyo, no salgan vacíos ni cortados y usen la paleta. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BRAZOS_AL, BRAZOS_AN, dibujarBrazos, dibujarGuri, type Talle } from '../src/arte/guri.ts';
import { Lienzo, SOMBRA } from '../src/arte/lienzo.ts';
import { P, PELOS, PIELES, TELAS } from '../src/arte/paleta.ts';
import { ASPECTO_INICIAL, CUADRO_AL, CUADRO_AN, LIMITES, PIES, VISTAS, dibujarPersonaje, type Aspecto } from '../src/arte/personaje.ts';
import { ETAPA5, ITEMS5 } from '../tools/arte/etapa5.ts';
import { EXTRAS } from '../tools/arte/extras.ts';
import { dibujarObjeto } from '../tools/arte/objetos.ts';

const lista = (nombres: string[], an: number, al: number): [string[], number, number] => [nombres, an, al];
const tres = (b: string) => [0, 1, 2].map((p) => `${b}-${p}`);
const CUADROS: [string[], number, number][] = [
  lista(['charque', 'pan', 'leche', 'queso', 'lana', 'marcela', 'guaco'].map((n) => `item-${n}`), 16, 16),
  lista(['marcela-0', 'marcela-1'], 16, 16),
  lista(['guaco-0', 'guaco-1'], 24, 24),
  lista(['infeccion', 'descompostura', 'pulmonia', 'viruela', 'coral'].map((n) => `icono-${n}`), 9, 9),
  lista(['icono-almanaque', 'icono-familia'], 16, 16),
  lista(['quieta', 'alerta', 'ataca', 'muerta', 'anda-1', 'anda-2'].map((n) => `coral-${n}`), 28, 16),
  lista([...tres('ternero'), 'ternero-atado'], 32, 24),
  lista([...tres('oveja'), ...tres('oveja-esquilada'), 'oveja-maneada'], 28, 22),
  lista(['trigal-0'], 16, 26),
  lista(['trigal-1'], 16, 16),
  lista(['era'], 96, 64),
  lista(['parva'], 48, 40),
  lista(['gavilla'], 16, 20),
  lista(['brasero-yerra'], 32, 28),
  lista(['cerco'], 16, 22),
  lista(['vellon'], 22, 15),
  lista(['balde'], 14, 16),
  lista(['cuna'], 30, 22),
];
/** Se repiten al lado de otros iguales: llegan hasta el borde a propósito. */
const BALDOSAS = new Set(['trigal-0', 'trigal-1', 'cerco']);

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
      if (BALDOSAS.has(nombre)) continue;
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

test('el trigo tapa toda la baldosa, así se junta sin huecos', () => {
  // El trigo en pie sobresale por arriba: se juntan las 16 filas de abajo.
  for (const n of ['trigal-0', 'trigal-1']) assert.ok([...dibujo(n).px].slice(-16 * 16).every(opaco), n);
  const cerco = dibujo('cerco');
  for (let y = 0; y < cerco.al; y++) if (opaco(cerco.leer(0, y))) assert.ok(opaco(cerco.leer(15, y)), `el cerco se corta en la fila ${y}`);
});

/** Varios aspectos que entre todos pasan por cada peinado, prenda, diseño y color. */
const ASPECTOS: Aspecto[] = Array.from({ length: 8 }, (_, i) => {
  const a = { ...ASPECTO_INICIAL };
  for (const k of Object.keys(LIMITES) as (keyof Aspecto)[]) a[k] = i % LIMITES[k];
  return a;
});
const TALLES: Talle[] = ['guri', 'grande'];
const DE_PERSONA = new Set<number>([...PALETA, ...[...PIELES, ...PELOS, ...TELAS].flatMap((q) => [q.base, q.sombra, q.luz])]);
const filas = (l: Lienzo): number[] => Array.from({ length: l.al }, (_, y) => y).filter((y) => Array.from({ length: l.an }, (_, x) => l.leer(x, y)).some(opaco));

test('los chicos apoyan los pies donde un adulto, en todas las vistas, pasos y talles', () => {
  assert.equal(Math.max(...filas(dibujarPersonaje(ASPECTO_INICIAL, 'frente', 0))), PIES - 1);
  for (const a of ASPECTOS)
    for (const talle of TALLES)
      for (const vista of VISTAS)
        for (const paso of [0, 1, 2] as const) {
          const l = dibujarGuri(a, vista, paso, talle);
          const caso = `${talle} ${vista} ${paso} peinado ${a.peinado} prenda ${a.prenda}`;
          assert.deepEqual([l.an, l.al], [CUADRO_AN, CUADRO_AL]);
          const f = filas(l);
          assert.equal(Math.max(...f), PIES - 1, caso);
          // Sin huecos de la coronilla a los pies.
          assert.equal(f.length, Math.max(...f) - Math.min(...f) + 1, `${caso}: cortado al medio`);
          assert.deepEqual([...l.px].filter((q) => !DE_PERSONA.has(q)), [], caso);
        }
});

test('el gurí mide unas tres cuartas partes de un adulto y el casi grande queda en el medio', () => {
  const alto = (l: Lienzo) => filas(l).length;
  const a = { ...ASPECTO_INICIAL, sombrero: 0 };
  const adulto = alto(dibujarPersonaje(a, 'frente', 0));
  const guri = alto(dibujarGuri(a, 'frente', 0, 'guri'));
  const grande = alto(dibujarGuri(a, 'frente', 0, 'grande'));
  assert.ok(guri / adulto > 0.68 && guri / adulto < 0.8, `gurí ${guri} de ${adulto}`);
  assert.ok(grande > guri && grande < adulto, `grande ${grande}`);
});

test('la criatura en brazos es chica, tiene contorno y no sale cortada', () => {
  for (const a of ASPECTOS) {
    const l = dibujarBrazos(a);
    assert.deepEqual([l.an, l.al], [BRAZOS_AN, BRAZOS_AL]);
    assert.ok(l.px.filter(opaco).length > 30);
    assert.deepEqual([...l.px].filter((q) => !DE_PERSONA.has(q)), []);
    for (let x = 0; x < l.an; x++) for (const y of [0, l.al - 1]) assert.ok([0, P.linea].includes(l.leer(x, y)));
    for (let y = 0; y < l.al; y++) for (const x of [0, l.an - 1]) assert.ok([0, P.linea].includes(l.leer(x, y)));
  }
});
