/** El robo entero: enlazar, llevar, carnear y vender. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { andarHacia, cupo, libreVaca, rutaVacia } from '../src/sim/camino.ts';
import { PUESTOS, libre } from '../src/sim/mapa.ts';
import { accionPosible, avanzar, pedir } from '../src/sim/mundo.ts';
import { MINUTOS_DIA } from '../src/sim/tiempo.ts';
import type { Mundo, Vaca } from '../src/sim/tipos.ts';
import { APRETAR, QUIETO, carteles, correr, despejar, hay, nuevo, poner, tocar } from './util.ts';
import { ir } from './bot.ts';

const bien = (m: Mundo): void => { m.jugador.cuerpo = { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 }; };

/** Se para al lado de la vaca y le tira el lazo después de apuntar un rato. */
function lazo(m: Mundo, v: Vaca, segundos: number): void {
  poner(m, { x: v.pos.x - 30, y: v.pos.y });
  assert.equal(accionPosible(m)?.tipo, 'enlazar');
  avanzar(m, APRETAR, 0.05);
  correr(m, segundos, APRETAR);
  avanzar(m, QUIETO, 0.05);
}

test('el lazo: en la franja engancha; afuera la vaca dispara', () => {
  const m = nuevo();
  despejar(m);
  const v = m.vacas[0]!;
  poner(m, { x: v.pos.x - 30, y: v.pos.y });
  avanzar(m, APRETAR, 0.05);
  const punterias: number[] = [];
  for (let i = 0; i < 60; i++) {
    avanzar(m, APRETAR, 0.05);
    const a = accionPosible(m);
    assert.ok(a?.tipo === 'enlazar');
    punterias.push(a.punteria);
  }
  assert.ok(Math.min(...punterias) < 0.1 && Math.max(...punterias) > 0.9);

  const erra = nuevo();
  despejar(erra);
  const q = erra.vacas[0]!;
  lazo(erra, q, 0.1);
  assert.equal(q.estado, 'asustada');
  const d = Math.hypot(q.pos.x - erra.jugador.pos.x, q.pos.y - erra.jugador.pos.y);
  correr(erra, 4);
  assert.ok(Math.hypot(q.pos.x - erra.jugador.pos.x, q.pos.y - erra.jugador.pos.y) > d + 40);
  assert.equal(q.estado, 'suelta');

  const bueno = nuevo();
  despejar(bueno);
  lazo(bueno, bueno.vacas[0]!, 0.75);
  assert.equal(bueno.vacas[0]!.estado, 'enlazada');
});

test('enlazada sigue más lento, a veces tira, y el lazo se corta si te alejás de golpe', () => {
  const m = nuevo(5);
  despejar(m);
  const v = m.vacas[0]!;
  lazo(m, v, 0.75);
  poner(m, { x: v.pos.x - 90, y: v.pos.y });
  const x = v.pos.x;
  correr(m, 0.5);
  assert.ok(x - v.pos.x > 15 && x - v.pos.x < 25, `${x - v.pos.x}`);
  let tiro = false;
  const a = correr(m, 25, QUIETO, () => { if (accionPosible(m)?.tipo === 'sujetar') tiro = true; });
  assert.ok(tiro && carteles(a).includes('tira'));
  assert.equal(v.estado, 'enlazada');
  poner(m, { x: v.pos.x - 200, y: v.pos.y });
  correr(m, 0.1);
  assert.notEqual(v.estado, 'enlazada');
});

test('robo completo: enlazar, llevar, carnear y vender', () => {
  const m = nuevo(2);
  despejar(m);
  m.minuto = 10 * 60;
  const v = m.vacas[0]!;
  lazo(m, v, 0.75);
  assert.equal(v.estado, 'enlazada');
  const destino = { x: 900, y: 720 };
  for (let i = 0; i < 1500 && Math.hypot(m.jugador.pos.x - destino.x, m.jugador.pos.y - destino.y) > 4; i++) {
    bien(m);
    // Espera si la vaca se queda.
    const d = Math.hypot(v.pos.x - m.jugador.pos.x, v.pos.y - m.jugador.pos.y);
    avanzar(m, d > 70 ? QUIETO : ir(m, destino), 0.05);
    assert.ok(libreVaca(v.pos.x, v.pos.y));
  }
  correr(m, 5);
  assert.equal(v.estado, 'enlazada');
  assert.ok(Math.hypot(v.pos.x - destino.x, v.pos.y - destino.y) < 80);
  // Se arrima y carnea en tres veces: cortar dos veces arruina el cuero.
  for (let i = 0; i < 200 && accionPosible(m)?.tipo !== 'carnear'; i++) avanzar(m, ir(m, v.pos), 0.05);
  assert.equal(accionPosible(m)?.tipo, 'carnear');
  correr(m, 4, APRETAR);
  assert.equal(v.estado, 'muerta');
  const faena = v.faena;
  correr(m, 1);
  assert.equal(v.faena, faena);
  assert.equal(v.cortes, 1);
  correr(m, 4, APRETAR);
  correr(m, 1);
  const a = correr(m, 6, APRETAR);
  hay(a, 'consiguio');
  assert.equal(v.estado, 'osamenta');
  assert.deepEqual(m.jugador.bolsa.filter((b) => b.articulo === 'carneCruda').map((b) => b.cantidad), [6]);
  const cuero = m.jugador.bolsa.find((b) => b.articulo === 'cueroMarcado')!;
  assert.equal(cuero.calidad, 0.75);
  assert.deepEqual([m.vida.vacas, m.vida.cueros], [1, 1]);

  poner(m, PUESTOS.pulpero);
  avanzar(m, QUIETO, 0.05);
  assert.ok(pedir(m, { tipo: 'vender', bulto: m.jugador.bolsa.indexOf(cuero) }));
  assert.equal(m.jugador.plata, 3);
  assert.ok(m.buscado > 0);
});

test('a la cimarrona se le saca cuero sin marca, y la osamenta deja lugar a otra vaca', () => {
  const m = nuevo(3);
  despejar(m);
  const v = m.vacas.find((q) => !q.conDueno)!;
  lazo(m, v, 0.75);
  poner(m, { x: v.pos.x - 28, y: v.pos.y });
  correr(m, 13, APRETAR);
  assert.ok(m.jugador.bolsa.some((b) => b.articulo === 'cuero' && b.calidad === 1));
  assert.equal(v.estado, 'osamenta');
  m.minuto += MINUTOS_DIA * 3 + 1;
  poner(m, { x: 100, y: 100 });
  avanzar(m, QUIETO, 0.05);
  assert.equal(v.estado, 'suelta');
});

test('soltar la vaca', () => {
  const m = nuevo(4);
  despejar(m);
  const v = m.vacas[0]!;
  lazo(m, v, 0.75);
  poner(m, { x: v.pos.x - 60, y: v.pos.y });
  assert.equal(accionPosible(m)?.tipo, 'soltar');
  tocar(m);
  assert.equal(v.estado, 'suelta');
});

test('te ven con la vaca de la estancia y gritan', () => {
  const m = nuevo(6);
  m.viboras = [];
  m.minuto = 12 * 60;
  const v = m.vacas[0]!;
  lazo(m, v, 0.75);
  const peon = m.peones[0]!;
  m.peones = [peon];
  peon.pos = { x: m.jugador.pos.x - 90, y: m.jugador.pos.y };
  assert.ok(libre(peon.pos.x, peon.pos.y));
  peon.mirada = { vista: 'costado', espejo: false, paso: 0 };
  hay(correr(m, 2), 'grito');
  assert.equal(m.fama, -3);
});

test('el camino rodea el corral, el arroyo y la pulpería: se llega de verdad', () => {
  for (const [desde, hasta] of [
    [{ x: 1180, y: 320 }, { x: 1180, y: 232 }], [{ x: 1180, y: 320 }, { x: 330, y: 330 }], [{ x: 470, y: 550 }, { x: 470, y: 620 }], [{ x: 200, y: 900 }, { x: 1300, y: 460 }],
  ] as const) {
    const pos = { ...desde };
    const ruta = rutaVacia();
    let i = 0;
    for (; i < 2000 && Math.hypot(pos.x - hasta.x, pos.y - hasta.y) > 4; i++) {
      cupo.busquedas = 1;
      andarHacia(pos, hasta, 56, 0.05, ruta);
      assert.ok(libre(pos.x, pos.y));
    }
    assert.ok(i < 2000, `no llegó a ${hasta.x},${hasta.y}: quedó en ${Math.round(pos.x)},${Math.round(pos.y)}`);
  }
});

test('el peón persigue hasta alcanzar y vuelve solo a su ronda', () => {
  const m = nuevo(7);
  m.viboras = [];
  m.minuto = 12 * 60;
  m.peones = [m.peones[0]!];
  const p = m.peones[0]!;
  poner(m, { x: 900, y: 620 });
  p.pos = { x: 1000, y: 620 };
  p.mirada = { vista: 'costado', espejo: true, paso: 0 };
  p.estado = 'persigue';
  correr(m, 1.5);
  assert.ok(['apunta', 'recarga'].includes(p.estado), p.estado);
  poner(m, { x: 100, y: 100 });
  correr(m, 120, QUIETO, () => bien(m));
  assert.equal(p.estado, 'ronda');
});
