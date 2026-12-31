/** Los dibujos de la etapa 6: la baraja y las cosas de la pulpería. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Lienzo, SOMBRA } from '../src/arte/lienzo.ts';
import { MEDIDAS, cuadroNaipe, dibujarDorso, dibujarNaipe, hojaDeNaipes, type Talle } from '../src/arte/naipes.ts';
import { P, PELOS, PIELES } from '../src/arte/paleta.ts';
import { ETAPA6, ITEMS6 } from '../tools/arte/etapa6.ts';
import { EXTRAS } from '../tools/arte/extras.ts';

const PALETA = new Set<number>([0, SOMBRA, ...Object.values(P), ...[...PIELES, ...PELOS].flatMap((q) => [q.base, q.sombra, q.luz])]);
const fueraDePaleta = (l: Lienzo): number[] => [...l.px].filter((q) => !PALETA.has(q));
const TALLES: Talle[] = ['grande', 'chica'];
const TODOS = Array.from({ length: 40 }, (_, i) => i);
const COMODIN = 41;
const clave = (l: Lienzo): string => l.px.join();

test('los naipes miden lo suyo, usan la paleta, llenan el cartón y son todos distintos', () => {
  assert.deepEqual(MEDIDAS, { grande: { an: 40, al: 60 }, chica: { an: 20, al: 30 } });
  for (const talle of TALLES) {
    const { an, al } = MEDIDAS[talle];
    const cartas = [...TODOS.map((n) => dibujarNaipe(n, talle)), dibujarDorso(talle), dibujarNaipe(COMODIN, talle)];
    for (const l of cartas) {
      assert.deepEqual([l.an, l.al], [an, al]);
      assert.deepEqual(fueraDePaleta(l), []);
      // Cartón entero, con las cuatro esquinas redondeadas y el canto alrededor.
      for (let y = 0; y < al; y++)
        for (let x = 0; x < an; x++) {
          const esquina = (x === 0 || x === an - 1) && (y === 0 || y === al - 1);
          if (esquina) assert.equal(l.leer(x, y), 0);
          else if (x === 0 || y === 0 || x === an - 1 || y === al - 1) assert.equal(l.leer(x, y), P.linea);
          else assert.notEqual(l.leer(x, y), 0);
        }
    }
    assert.equal(new Set(cartas.map(clave)).size, 42);
  }
});

test('la hoja trae los 40, el dorso y los comodines, cada uno en su casillero y sin pisarse', () => {
  for (const talle of TALLES) {
    const h = hojaDeNaipes(talle);
    const { an, al } = MEDIDAS[talle];
    assert.deepEqual([h.an, h.al], [an * 10, al * 5]);
    for (const n of [...TODOS, 'dorso' as const, COMODIN, 42]) {
      const q = cuadroNaipe(n, talle);
      const sola = n === 'dorso' ? dibujarDorso(talle) : dibujarNaipe(n, talle);
      const recorte = new Lienzo(q.an, q.al);
      for (let y = 0; y < q.al; y++) for (let x = 0; x < q.an; x++) recorte.punto(x, y, h.leer(q.x + x, q.y + y));
      assert.equal(clave(recorte), clave(sola), `${talle} ${n}`);
    }
    assert.deepEqual(cuadroNaipe('dorso', talle), { x: 0, y: al * 4, an, al });
  }
});

const CUADROS: [string[], number, number][] = [
  [['suerte', 'culo', 'costado', 'pinino', 'gira-0', 'gira-1', 'gira-2'].map((k) => `taba-${k}`), 24, 24],
  [['mesa-tablas', 'mesa-pasto'], 64, 64],
  [['vaso'], 20, 25],
  [['vela'], 22, 35],
  [['poroto'], 9, 7],
  [['porotos-5'], 28, 21],
  [['moneda'], 15, 15],
  [['monedas'], 31, 25],
  [['cancha-taba'], 96, 32],
  [['barril-vasos'], 26, 34],
  [['item-cana', 'item-naipes'], 16, 16],
];
const dibujo = (nombre: string): Lienzo => ETAPA6.find((e) => e.nombre === nombre)!.dibujar();

test('los cuadros de la pulpería están, miden lo suyo, usan la paleta y no salen cortados', () => {
  assert.deepEqual(ETAPA6.map((e) => e.nombre).sort(), CUADROS.flatMap(([n]) => n).sort());
  // En el borde solo puede haber contorno o sombra.
  const orilla = new Set<number>([0, SOMBRA, P.linea]);
  for (const [nombres, an, al] of CUADROS)
    for (const nombre of nombres) {
      const l = dibujo(nombre);
      assert.deepEqual([l.an, l.al], [an, al], nombre);
      assert.ok(l.px.filter((q) => q >>> 24 === 255).length >= 20, `${nombre} vacío`);
      assert.deepEqual(fueraDePaleta(l), [], `${nombre} fuera de la paleta`);
      if (nombre.startsWith('mesa-')) continue;
      for (let y = 0; y < al; y++)
        for (let x = 0; x < an; x++)
          if (x === 0 || y === 0 || x === an - 1 || y === al - 1) assert.ok(orilla.has(l.leer(x, y)), `${nombre} cortado en ${x},${y}`);
    }
});

test('los cuadros nuevos no pisan nombres que ya estaban en el atlas, salvo los íconos que la bolsa tome de acá', () => {
  const viejos = new Set(EXTRAS.map((e) => e.nombre));
  const propios = new Set(ITEMS6.map((e) => e.nombre));
  assert.deepEqual(ETAPA6.filter((e) => viejos.has(e.nombre) && !propios.has(e.nombre)).map((e) => e.nombre), []);
});

test('el pasto de la taba calza consigo mismo por los cuatro lados', () => {
  const t = dibujo('mesa-pasto');
  assert.ok([...t.px].every((q) => q >>> 24 === 255), 'la baldosa tiene huecos');
  const N = Array.from({ length: 64 }, (_, i) => i);
  const columnas = (a: number, b: number): number => N.filter((y) => t.leer(a, y) !== t.leer(b, y)).length;
  const filas = (a: number, b: number): number => N.filter((x) => t.leer(x, a) !== t.leer(x, b)).length;
  for (const salto of [columnas, filas]) assert.ok(salto(63, 0) <= Math.max(...N.slice(1).map((i) => salto(i - 1, i))), 'se ve la costura');
});

test('las tablas de la mesa calzan consigo mismas por los cuatro lados', () => {
  const t = dibujo('mesa-tablas');
  assert.ok([...t.px].every((q) => q >>> 24 === 255), 'la baldosa tiene huecos');
  // Las tablas miden 16 y la junta oscura cae en la primera y la última fila de cada una: la de 63 sigue en la 0.
  for (let x = 0; x < 64; x++) {
    assert.equal(t.leer(x, 0), P.maderaHonda);
    assert.equal(t.leer(x, 63), P.maderaHonda);
  }
  // De costado, el salto entre la última columna y la primera no es más brusco que entre dos columnas cualesquiera.
  const salto = (a: number, b: number): number => Array.from({ length: 64 }, (_, y) => Number(t.leer(a, y) !== t.leer(b, y))).reduce((s, n) => s + n, 0);
  const adentro = Math.max(...Array.from({ length: 63 }, (_, x) => salto(x, x + 1)));
  assert.ok(salto(63, 0) <= adentro, `la costura salta ${salto(63, 0)} y adentro ${adentro}`);
});
