/** Se puede vivir sin robar; sin hacer nada, se muere. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { avanzar } from '../src/sim/mundo.ts';
import { MINUTOS_DIA } from '../src/sim/tiempo.ts';
import type { Mundo, Orden } from '../src/sim/tipos.ts';
import { nuevo, QUIETO } from './util.ts';
import { prudente } from './bot.ts';

function vivir(semilla: number, jugar: ((m: Mundo) => Orden) | null, dias: number): { dias: number; causa: string } {
  const m = nuevo(semilla);
  const fin = m.minuto + dias * MINUTOS_DIA;
  while (!m.muerte && m.minuto < fin) avanzar(m, jugar ? jugar(m) : QUIETO, 0.05);
  const c = m.jugador.cuerpo;
  return { dias: (m.minuto - 420) / MINUTOS_DIA, causa: m.muerte ? `${m.muerte.causa} [comida ${c.comida.toFixed(0)} agua ${c.agua.toFixed(0)}]` : 'vive' };
}

test('el jugador prudente sobrevive 10 días en al menos 9 de 10 semillas', (t) => {
  const r = Array.from({ length: 10 }, (_, i) => vivir(1000 + i, prudente, 10));
  t.diagnostic(r.map((q) => `${q.dias.toFixed(1)} ${q.causa}`).join(' · '));
  assert.ok(r.filter((q) => q.causa === 'vive').length >= 9);
});

test('quien no hace nada se muere', (t) => {
  for (let s = 0; s < 3; s++) {
    const r = vivir(s, null, 10);
    t.diagnostic(`${r.dias.toFixed(1)} ${r.causa}`);
    assert.notEqual(r.causa, 'vive');
  }
});
