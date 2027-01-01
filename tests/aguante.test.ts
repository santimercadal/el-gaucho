/** Correr a pie: rinde, cansa, se repone, y se cansa antes el que anda mal o cargado. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { figuraDe } from '../src/escenas/mundo-vista.ts';
import { dar } from '../src/sim/bolsa.ts';
import { sumarCaballo } from '../src/sim/caballos.ts';
import { fuelleTuyo } from '../src/sim/aguante.ts';
import { aTexto, deTexto } from '../src/sim/guardado.ts';
import { avanzar, heredar, pedir, peso } from '../src/sim/mundo.ts';
import { AGUANTE } from '../src/sim/numeros.ts';
import type { Mundo, Orden } from '../src/sim/tipos.ts';
import { QUIETO, correr, despejar, nuevo } from './util.ts';

/** Ida y vuelta, para no irse del claro. */
const ida: Orden = { ...QUIETO, dir: { x: 1, y: 0 } };
function trote(m: Mundo, segundos: number, corre: boolean): number {
  let anduvo = 0;
  for (let i = 0; i < Math.round(segundos / 0.05); i++) {
    const x = m.jugador.pos.x;
    avanzar(m, { ...ida, dir: { x: i % 40 < 20 ? 1 : -1, y: 0 }, corre }, 0.05);
    anduvo += Math.abs(m.jugador.pos.x - x);
  }
  return anduvo;
}
function campo(): Mundo {
  const m = nuevo(1);
  despejar(m);
  m.jugador.pos = { x: 6000, y: 3000 };
  avanzar(m, QUIETO, 0.05);
  Object.assign(m, { vacas: [], caballos: [], gente: [], cruce: null, viboras: [], bichos: [], clima: 'despejado' });
  return m;
}
/** Segundos hasta quedarse sin aire. */
function dura(m: Mundo): number {
  for (let i = 0; i < 1200; i++) { avanzar(m, { ...ida, dir: { x: i % 40 < 20 ? 1 : -1, y: 0 }, corre: true }, 0.05); if (m.jugador.aire === 0) return i * 0.05; }
  return 60;
}

test('corriendo se anda bastante más, y gasta el aire; caminando no', () => {
  const a = campo(), b = campo();
  const rapido = trote(a, 4, true), lento = trote(b, 4, false);
  assert.ok(rapido > lento * 1.45, `${rapido} ${lento}`);
  assert.ok(a.jugador.aire < 85 && a.jugador.aire > 75, `${a.jugador.aire}`);
  assert.equal(b.jugador.aire, 100);
  assert.ok(a.jugador.cuerpo.agua < b.jugador.cuerpo.agua, 'correr da sed');
  assert.ok(a.jugador.corre && figuraDe(a).corre);
  avanzar(a, QUIETO, 0.05);
  assert.ok(!a.jugador.corre && !figuraDe(a).corre);
});

test('sin aire se camina, y hay que juntar un poco para arrancar de nuevo', () => {
  const m = campo();
  const t = dura(m);
  assert.ok(t > 20 && t < 24, `correr tiene que servir: ${t}`);
  avanzar(m, { ...ida, corre: true }, 0.05);
  assert.ok(!m.jugador.corre);
  correr(m, AGUANTE.para * 0.1, QUIETO);
  avanzar(m, { ...ida, corre: true }, 0.05);
  assert.ok(!m.jugador.corre, 'con un poquito no alcanza');
  correr(m, AGUANTE.para * 0.2, QUIETO);
  avanzar(m, { ...ida, corre: true }, 0.05);
  assert.ok(m.jugador.corre);
});

test('parado se repone antes que caminando', () => {
  const a = campo(), b = campo();
  a.jugador.aire = b.jugador.aire = 0;
  correr(a, 5, QUIETO);
  trote(b, 5, false);
  assert.ok(a.jugador.aire > b.jugador.aire * 1.5 && b.jugador.aire > 10, `${a.jugador.aire} ${b.jugador.aire}`);
});

test('con hambre, sed, sueño, enfermo o cargado, el aire dura menos', () => {
  const sano = dura(campo());
  for (const mal of ['comida', 'agua', 'sueno'] as const) {
    const m = campo();
    m.jugador.cuerpo[mal] = 10;
    assert.ok(dura(m) < sano * 0.85, mal);
  }
  const enfermo = campo();
  enfermo.jugador.males = { enfriado: 50 };
  assert.ok(dura(enfermo) < sano * 0.9);
  const cargado = campo();
  dar(cargado, 'piedra', 40);
  assert.ok(peso(cargado) > 15 && dura(cargado) < sano * 0.9, `${peso(cargado)}`);
  Object.assign(cargado.jugador.cuerpo, { comida: 5, agua: 5, sueno: 5 });
  assert.equal(fuelleTuyo(cargado), AGUANTE.peor);
});

test('agachado o con un animal en el lazo no se corre', () => {
  const m = campo();
  avanzar(m, { ...ida, corre: true, agachado: true }, 0.05);
  assert.ok(m.jugador.agachado && !m.jugador.corre);
  const c = sumarCaballo(m, { pos: { x: 6030, y: 3000 }, semilla: 0.4, manso: 100, recado: true })!;
  c.estado = 'enlazado';
  avanzar(m, { ...ida, corre: true }, 0.05);
  assert.ok(!m.jugador.corre);
});

test('montado, la misma tecla hace galopar al caballo y vos te reponés', () => {
  const m = campo();
  sumarCaballo(m, { pos: { x: m.jugador.pos.x + 10, y: m.jugador.pos.y }, semilla: 0.4, manso: 100, recado: true });
  assert.ok(pedir(m, { tipo: 'montar' }));
  m.jugador.aire = 30;
  trote(m, 3, true);
  assert.ok(m.caballos[0]!.aire < 95 && m.jugador.aire > 35 && !m.jugador.corre);
});

test('el aire se guarda, lo roto se arregla, y el que sigue arranca descansado', () => {
  const m = campo();
  trote(m, 3, true);
  const aire = m.jugador.aire;
  assert.equal(deTexto(aTexto(m)!)!.jugador.aire, aire);
  const crudo = JSON.parse(aTexto(m)!);
  for (const [malo, queda] of [[undefined, 100], ['mucho', 100], [-5, 100], [900, 100]] as const)
    assert.equal(deTexto(JSON.stringify({ ...crudo, jugador: { ...crudo.jugador, aire: malo } }))!.jugador.aire, queda, String(malo));
  m.muerte = { causa: 'sed', minuto: m.minuto };
  heredar(m, 'Otra', m.aspecto);
  assert.ok(m.jugador.aire === 100 && !m.jugador.corre);
});
