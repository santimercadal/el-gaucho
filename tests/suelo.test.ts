import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { dibujarSuelo } from '../src/arte/suelo.ts';
import { P } from '../src/arte/paleta.ts';
import type { Lienzo } from '../src/arte/lienzo.ts';
import { AGUAS, COSTA, PASOS_RIO, enMapa, type Punto } from '../src/sim/pais.ts';
import { SITIOS } from '../src/sim/sitios.ts';
import { enPantalla } from '../src/escenas/iso.ts';

const sitio = (id: string): Punto => SITIOS.find((s) => s.id === id)!.pos;
/** En pantalla, que es como se pide el suelo. */
const lugares: [string, Punto][] = ([
  ['borde del pago', { x: 2048, y: 1536 }],
  ['esquina de arriba del pago', { x: 0, y: 0 }],
  ['Montevideo', sitio('montevideo')],
  ['un pueblo de la sierra', sitio('minas')],
  ['unos toldos, en negativo', sitio('toldos-0')],
  ['una estancia', sitio('estancia-4')],
  ['un paso de camino del Río Negro', PASOS_RIO.find((p) => p.camino && p.rio > 55)!.pos],
  ['un paso de baqueano', PASOS_RIO.find((p) => !p.camino)!.pos],
  ['una cañada', AGUAS.filter((a) => a.baja)[7]!.l[1]!],
  ['la costa', COSTA[60]!],
  ['el Uruguay', enMapa(-58.08, -32.5)],
  ['bañado', enMapa(-53.75, -33.6)],
  ['palmar', enMapa(-53.9, -34.2)],
  ['sierra', enMapa(-55.0, -34.0)],
] as [string, Punto][]).map(([n, p]) => [n, enPantalla(p)]);

/** El pedazo (x, y, an, al) de un lienzo. */
function recorte(l: Lienzo, x: number, y: number, an: number, al: number): Uint32Array {
  const r = new Uint32Array(an * al);
  for (let j = 0; j < al; j++) r.set(l.px.subarray((y + j) * l.an + x, (y + j) * l.an + x + an), j * an);
  return r;
}
const distintos = (a: Uint32Array, b: Uint32Array): number => a.reduce((n, q, i) => n + (q === b[i] ? 0 : 1), 0);

// Si un trozo es igual al recorte de una ventana más grande, no hay nada que dependa del borde: no puede haber costura.
test('trozos vecinos calzan: cada uno es el recorte de una ventana que los contiene', () => {
  for (const [nombre, p] of lugares) {
    // Desalineado a propósito: ni con las celdas de las matas ni con los bloques.
    const x0 = Math.round(p.x) - 197;
    const y0 = Math.round(p.y) - 163;
    const grande = dibujarSuelo(x0, y0, 384, 320);
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
      const trozo = dibujarSuelo(x0 + i * 192, y0 + j * 160, 192, 160);
      assert.equal(distintos(trozo.px, recorte(grande, i * 192, j * 160, 192, 160)), 0, `${nombre}, trozo ${i},${j}`);
    }
  }
});

test('todo sale opaco, con la paleta y siempre igual', () => {
  const paleta = new Set<number>(Object.values(P));
  for (const [nombre, p] of lugares) {
    const x = Math.round(p.x) - 128;
    const y = Math.round(p.y) - 128;
    const a = dibujarSuelo(x, y, 256, 256);
    assert.ok(a.px.every((q) => paleta.has(q)), nombre);
    assert.equal(distintos(a.px, dibujarSuelo(x, y, 256, 256).px), 0, nombre);
  }
});

test('el pago es el de siempre', () => {
  const huella = createHash('sha256').update(new Uint8Array(dibujarSuelo(512, 512, 512, 512).px.buffer)).digest('hex');
  assert.equal(huella, '328d4aa27476bdd47c639082f74e6431fda3d0c230ba260741f7864472250d28');
});

test('un pueblo sin fundar no deja marca', () => {
  const belen = enPantalla(sitio('belen'));
  const [antes, despues] = [1797, 1805].map((anio) => dibujarSuelo(belen.x - 200, belen.y - 150, 400, 300, anio)) as [Lienzo, Lienzo];
  assert.ok(distintos(antes.px, despues.px) > 4000);
});

test('un trozo de 512 se dibuja en un tiempo razonable', () => {
  const zonas = lugares.map(([, p]) => [Math.floor(p.x / 512) * 512, Math.floor(p.y / 512) * 512] as const);
  dibujarSuelo(zonas[0]![0], zonas[0]![1], 512, 512);
  const cada = zonas.map(([x, y]) => { const t0 = performance.now(); dibujarSuelo(x, y, 512, 512); return performance.now() - t0; }).sort((a, b) => a - b);
  // La del medio: con todas las pruebas corriendo a la vez, alguna siempre se demora. El objetivo es menos de 150 ms.
  const medio = cada[cada.length >> 1]!;
  assert.ok(medio < 300, `${medio.toFixed(0)} ms`);
});
