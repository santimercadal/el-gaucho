import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { disponer } from '../src/escenas/logica.ts';
import { EN_PAUSA, comoSeJuega, elegir, panelDePausa, ponerTecla, volver, type Contexto, type Vista } from '../src/escenas/paneles-pausa.ts';
import { ponerAjustes, porDefecto } from '../src/plataforma/ajustes.ts';
import { Enganche } from '../src/plataforma/entrada.ts';
import { calcularPantalla, tamanosPosibles } from '../src/plataforma/pantalla.ts';
import { entra } from './paneles-util.ts';
import { nuevo } from './util.ts';

// El motor pide un navegador: para probar la escena alcanza con una clase vacía.
registerHooks({
  resolve: (s, c, next) => (s === 'motor-phaser' ? { url: 'data:text/javascript,export default { Scene: class {} }', shortCircuit: true } : next(s, c)),
});
const { Campo } = await import('../src/escenas/Campo.ts');

const c = (dedo = false, ajustes = porDefecto()): Contexto => ({ dedo, ajustes, tamanos: ['chico', 'normal', 'grande'] });
const VISTAS: Vista[] = [
  { v: 'pausa', mensaje: '' }, { v: 'pausa', mensaje: 'Se bajó un archivo con tu partida.' }, { v: 'ajustes' },
  { v: 'seccion', seccion: 'juego' }, { v: 'seccion', seccion: 'acceso' }, { v: 'seccion', seccion: 'sonido' }, { v: 'teclas', esperando: null }, { v: 'teclas', esperando: 'bolsa' }, { v: 'ayuda' },
];

test('en pausa el mundo no avanza', () => {
  const mundo = nuevo();
  const antes = structuredClone(mundo);
  let dibujos = 0;
  const escena = { menu: null as object | null, enPausa: false, desdeGuardado: 0, mundo, mapa: { actualizar: () => { dibujos++; } } };
  const paso = (): void => Campo.prototype.update.call(escena as never, 0, 5000);
  for (const quieta of [{ menu: {} }, { menu: null, enPausa: true }]) {
    Object.assign(escena, quieta);
    for (let i = 0; i < 100; i++) paso();
  }
  assert.deepEqual([escena.desdeGuardado, dibujos], [0, 0]);
  assert.deepEqual(mundo, antes);
  // Sin pausa, la misma escena sí avanza.
  Object.assign(escena, { menu: null, enPausa: false });
  paso();
  assert.deepEqual([escena.desdeGuardado, dibujos], [50, 1]);
});

test('todos los paneles entran en pantalla, con la letra normal y la grande', () => {
  for (const letra of ['normal', 'grande'] as const) {
    const a = { ...porDefecto(), letra };
    ponerAjustes(a);
    for (const vista of VISTAS) {
      entra(panelDePausa(vista, 'pausa', c(false, a)));
      if (vista.v !== 'teclas') entra(panelDePausa(vista, 'pausa', c(true, a)));
    }
  }
  ponerAjustes(porDefecto());
});

test('con teclado no aparece nada táctil y con el dedo no se ofrecen teclas', () => {
  const ids = (dedo: boolean): string[] => VISTAS.flatMap((v) => panelDePausa(v, 'pausa', c(dedo)).lista.map((o) => o.id));
  assert.ok(!ids(false).some((id) => id === 'op:lado' || id === 'op:botones'));
  assert.ok(ids(true).includes('op:lado') && ids(true).includes('op:botones'));
  assert.ok(!panelDePausa({ v: 'ajustes' }, 'pausa', c(true)).lista.some((o) => o.id === 'teclas'));
  // La velocidad del texto la usa la charla, y se ofrece con teclado y con el dedo.
  assert.ok(ids(false).includes('op:texto') && ids(true).includes('op:texto'));
  assert.ok(!comoSeJuega(c(false)).join(' ').includes('pulgar'));
  assert.doesNotMatch(comoSeJuega(c(true)).join(' '), /Shift|Escape|\bQ\b/);
});

test('se entra, se cambia algo y se vuelve escalón por escalón', () => {
  assert.deepEqual(EN_PAUSA.map((o) => o.id), ['seguir', 'ajustes', 'ayuda', 'copiar', 'portada']);
  const pausa: Vista = { v: 'pausa', mensaje: '' };
  for (const id of ['seguir', 'copiar', 'portada']) assert.equal(elegir(pausa, 'pausa', id, c()).hacer, id);
  const acceso: Vista = { v: 'seccion', seccion: 'acceso' };
  assert.equal(elegir(acceso, 'pausa', 'op:contraste', c()).ajustes!.contraste, 'alto');
  assert.equal(elegir(acceso, 'pausa', 'op:movimiento', c(), -1).ajustes!.movimiento, 'menos');
  assert.deepEqual(volver(acceso, 'pausa').vista, { v: 'ajustes' });
  assert.deepEqual(volver({ v: 'ajustes' }, 'pausa').vista, pausa);
  assert.equal(volver({ v: 'ajustes' }, 'ajustes').hacer, 'seguir');
  assert.equal(volver(pausa, 'pausa').hacer, 'seguir');
  assert.deepEqual(volver({ v: 'teclas', esperando: 'mapa' }, 'pausa').vista, { v: 'teclas', esperando: null });
});

test('se cambia una tecla, se avisa el choque y vuelven las de siempre', () => {
  const a = ponerTecla(porDefecto(), 'mapa', 'KeyB');
  const panel = panelDePausa({ v: 'teclas', esperando: null }, 'pausa', c(false, a));
  assert.match(panel.parrafos[0]!.texto, /B está en dos/);
  assert.deepEqual(panel.lista.filter((o) => o.destacado).map((o) => o.id), ['tecla:bolsa', 'tecla:mapa']);
  assert.deepEqual(elegir({ v: 'teclas', esperando: null }, 'pausa', 'de-siempre', c(false, a)).ajustes!.teclas, {});
  assert.deepEqual(ponerTecla(a, 'mapa', 'KeyM').teclas, {});
});

test('con un toque la acción larga sigue sola, y otro toque o caminar la cortan', () => {
  const e = new Enganche();
  assert.equal(e.paso(true, true, 'beber', false), true);
  assert.equal(e.paso(false, false, 'beber', false), true);
  assert.equal(e.paso(true, true, 'beber', false), false);
  assert.equal(e.paso(false, true, 'beber', false), false, 'el mismo apretón no la vuelve a empezar');
  assert.equal(e.paso(false, false, 'beber', false), false);
  e.paso(true, true, 'beber', false);
  assert.equal(e.paso(false, false, 'beber', true), false);
  e.paso(true, true, 'enlazar-caballo', false);
  assert.equal(e.paso(false, false, 'enlazar-caballo', true), true, 'enlazando se camina');
  assert.equal(e.paso(false, false, null, false), false);
  assert.equal(e.paso(true, true, null, false), true, 'lo que no es largo, como siempre');
  assert.equal(e.activo, false);
});

test('la palanca de lado y los botones grandes no se enciman', () => {
  for (const [an, al, dpr] of [[375, 812, 3], [360, 640, 3], [412, 915, 2.625], [812, 375, 3], [915, 412, 2.625], [640, 360, 3], [667, 375, 2]] as const) {
    for (const izquierda of [false, true]) for (const grandes of [false, true]) {
      const p = calcularPantalla(an, al, dpr);
      const css = p.zoom / dpr;
      const d = disponer(p.an, p.al, css, true, { izquierda, grandes });
      const donde = `${an}×${al} ${izquierda ? 'izquierda' : 'derecha'} ${grandes ? 'grandes' : 'normales'}`;
      const cajas = [...Object.values(d.botones), d.pausa, d.barras, d.reloj];
      for (const [i, q] of cajas.entries()) {
        assert.ok(q.x >= 0 && q.y >= 0 && q.x + q.an <= p.an && q.y + q.al <= p.al, `${donde}: afuera`);
        for (const r of cajas.slice(i + 1)) assert.ok(q.x + q.an <= r.x || r.x + r.an <= q.x || q.y + q.al <= r.y || r.y + r.al <= q.y, `${donde}: encimados ${JSON.stringify([q, r])}`);
      }
      assert.ok(d.boton * css >= 44 && d.pausa.an * css >= 44, donde);
    }
  }
});

test('el tamaño solo ofrece lo que la pantalla aguanta, siempre en pasos enteros', () => {
  for (const [an, al, dpr] of [[1280, 720, 1], [1920, 1080, 1], [375, 812, 3], [320, 480, 1]] as const) {
    const normal = calcularPantalla(an, al, dpr).zoom;
    const hay = tamanosPosibles(an, al, dpr);
    for (const tamano of ['chico', 'normal', 'grande'] as const) {
      const { zoom } = calcularPantalla(an, al, dpr, tamano);
      assert.ok(Number.isInteger(zoom));
      assert.equal(zoom !== normal, tamano !== 'normal' && hay.includes(tamano), `${an}×${al} ${tamano}`);
    }
  }
});
