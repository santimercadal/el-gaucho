import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CLAVE_AJUSTES, FILAS, ajustes, alCambiarAjustes, cambiarAjuste, choques, conTeclas, duraAviso, leerAjustes, mapaDeTeclas,
  msPorLetra, olvidarAjustes, ponerAjustes, porDefecto, renglon, validarAjustes,
} from '../src/plataforma/ajustes.ts';

test('los ajustes de fábrica pasan la revisión sin cambiar', () => {
  assert.deepEqual(validarAjustes(porDefecto()), porDefecto());
});

test('lo raro vuelve a como estaba de fábrica y lo bueno queda', () => {
  for (const malo of [null, 7, 'hola', [], true]) assert.deepEqual(validarAjustes(malo), porDefecto());
  for (const texto of [null, '', '{', 'null', '[1]', '"x"', `{"letra":"grande","x":"${'a'.repeat(5000)}"}`]) assert.deepEqual(leerAjustes(texto), porDefecto());
  const r = validarAjustes({ letra: 'grande', contraste: 'fosforescente', tamano: 3, sostener: null, colado: 1 });
  assert.equal(r.letra, 'grande');
  assert.deepEqual({ ...r, letra: 'normal' }, porDefecto());
  assert.equal('colado' in r, false);
  assert.deepEqual(leerAjustes('{"__proto__":{"letra":"grande"},"constructor":1}'), porDefecto());
});

test('las teclas guardadas se revisan una por una', () => {
  const r = validarAjustes({ teclas: { bolsa: 'KeyI', mapa: 'Escape', montar: 'F5', arma: 12, volver: 'KeyZ', colado: 'KeyP', correr: 'ShiftLeft', obra: 'x'.repeat(30) } });
  assert.deepEqual(r.teclas, { bolsa: 'KeyI' });
  assert.deepEqual(validarAjustes({ teclas: ['KeyI'] }).teclas, {});
});

test('cada fila tiene su valor de fábrica y no repite valores', () => {
  for (const f of FILAS) assert.equal(new Set(f.valores.map((q) => q.v)).size, f.valores.length, f.clave);
});

test('dos acciones en la misma tecla se avisan, también contra las flechas y el espacio', () => {
  assert.deepEqual(choques(porDefecto()), []);
  assert.deepEqual(choques({ ...porDefecto(), teclas: { arriba: 'KeyB' } }), [{ tecla: 'KeyB', acciones: ['arriba', 'bolsa'] }]);
  assert.deepEqual(choques({ ...porDefecto(), teclas: { bolsa: 'Space' } }), [{ tecla: 'Space', acciones: ['confirmar', 'bolsa'] }]);
  // Cambiar dos entre sí no choca.
  assert.deepEqual(choques({ ...porDefecto(), teclas: { bolsa: 'KeyM', mapa: 'KeyB' } }), []);
});

test('la tecla nueva hace la acción, la vieja deja de hacerla y Escape no se toca', () => {
  const m = mapaDeTeclas({ ...porDefecto(), teclas: { bolsa: 'KeyI' } });
  assert.equal(m.KeyI, 'bolsa');
  assert.equal(m.KeyB, undefined);
  assert.equal(m.ArrowUp, 'arriba');
  assert.equal(m.Escape, 'volver');
  assert.equal(conTeclas('Bolsa (B)', { ...porDefecto(), teclas: { bolsa: 'KeyI' } }), 'Bolsa (I)');
});

test('lo puesto se guarda aparte, avisa y se lee al volver', () => {
  const guardado = new Map<string, string>();
  const antes = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => void guardado.set(k, v) } });
  try {
    olvidarAjustes();
    let avisos = 0;
    const dejar = alCambiarAjustes(() => { avisos++; });
    cambiarAjuste('texto', 'ya');
    cambiarAjuste('avisos', 'largos');
    cambiarAjuste('letra', 'grande');
    dejar();
    cambiarAjuste('ayudas', 'no');
    assert.equal(avisos, 3);
    assert.deepEqual([...guardado.keys()], [CLAVE_AJUSTES]);
    olvidarAjustes();
    assert.equal(ajustes().ayudas, 'no');
    assert.deepEqual([msPorLetra(), duraAviso(), renglon()], [0, 2, 13]);
  } finally {
    ponerAjustes(porDefecto());
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: antes });
    olvidarAjustes();
  }
});
