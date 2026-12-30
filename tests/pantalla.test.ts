import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AL_MINIMO, AN_MINIMO, calcularPantalla } from '../src/plataforma/pantalla.ts';

const TAMANOS = [[300, 190], [375, 812], [812, 375], [390, 844], [412, 915], [768, 1024], [1024, 768], [1280, 720], [1366, 768], [1920, 1080], [2560, 1440], [3840, 2160], [1919, 947], [801, 601], [200, 150]] as const;

test('zoom entero, sin huecos y sin recortar un píxel entero', () => {
  for (const [an, al] of TAMANOS)
    for (const dpr of [1, 1.25, 1.5, 2, 2.625, 3]) {
      const p = calcularPantalla(an, al, dpr);
      const donde = `${an}×${al} @${dpr} → ${JSON.stringify(p)}`;
      assert.ok(Number.isInteger(p.zoom) && p.zoom >= 1, donde);
      assert.ok(Number.isInteger(p.an) && Number.isInteger(p.al), donde);
      for (const [logico, css] of [[p.an, an], [p.al, al]] as const) {
        const fisico = Math.floor(css * dpr + 1e-6);
        assert.ok(logico * p.zoom >= fisico, donde);
        assert.ok(logico * p.zoom - fisico < p.zoom, donde);
      }
      if (an * dpr >= AN_MINIMO && al * dpr >= AL_MINIMO) assert.ok(p.an >= AN_MINIMO && p.al >= AL_MINIMO, donde);
    }
});

test('casos conocidos', () => {
  assert.deepEqual(calcularPantalla(1920, 1080, 1), { an: 384, al: 216, zoom: 5 });
  assert.deepEqual(calcularPantalla(375, 812, 3), { an: 282, al: 609, zoom: 4 });
  assert.deepEqual(calcularPantalla(360, 780, 3), { an: 270, al: 585, zoom: 4 });
});
