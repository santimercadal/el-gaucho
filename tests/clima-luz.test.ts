import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DESTELLO, DESTELLO_SUAVE, NOCHE, aNumero, charcosDe, claridad, destello, helada, intensidad, luzDeCielo, luzDelDia, mojadoDe, neblina, solDe } from '../src/escenas/cielo.ts';
import { AGUA_S, INCLINA, PASTO_S, cuadrosDeLluvia, escarcha, escalon, luz } from '../src/escenas/clima-arte.ts';
import { viento } from '../src/escenas/viento.ts';
import { CLIMAS } from '../src/sim/clima.ts';
import { MINUTOS_DIA } from '../src/sim/tiempo.ts';

const HORA = 60;

test('el viento queda entre -1 y 1, es el mismo para lo mismo y sopla más con tormenta', () => {
  let calmo = 0, bravo = 0, rafagas = 0;
  for (let i = 0; i < 600; i++) {
    const x = (i * 137) % 2000 - 900, y = (i * 61) % 1200 - 500, min = i * 7;
    for (const c of CLIMAS) {
      const v = viento(x, y, min, c);
      assert.ok(v.fuerza >= -1 && v.fuerza <= 1 && v.rafaga >= 0 && v.rafaga <= 1);
      assert.deepEqual(viento(x, y, min, c), v);
    }
    calmo += Math.abs(viento(x, y, min, 'despejado').fuerza);
    bravo += Math.abs(viento(x, y, min, 'tormenta').fuerza);
    rafagas += viento(x, y, min, 'tormenta').rafaga > 0 ? 1 : 0;
  }
  assert.ok(bravo > calmo * 3, 'la tormenta empuja mucho más');
  assert.ok(rafagas > 60 && rafagas < 540, 'las ráfagas van y vienen');
});

test('el viento no salta: de un píxel o un minuto al siguiente casi no cambia', () => {
  for (let i = 0; i < 400; i++) {
    const a = viento(i, 100, 500, 'tormenta').fuerza;
    assert.ok(Math.abs(viento(i + 1, 100, 500, 'tormenta').fuerza - a) < 0.08);
    assert.ok(Math.abs(viento(i, 100, 500.04, 'tormenta').fuerza - a) < 0.08);
  }
});

test('garúa, lluvia y tormenta: sin agua no cae nada y la mansa afloja y arrecia', () => {
  assert.equal(intensidad('despejado', 100), 0);
  assert.equal(intensidad('nublado', 100), 0);
  const mansa = Array.from({ length: 400 }, (_, i) => intensidad('lluvia', i * 9));
  assert.ok(Math.min(...mansa) < 0.35 && Math.max(...mansa) > 0.5, 'va de garúa a lluvia');
  for (let i = 0; i < 100; i++) assert.ok(intensidad('tormenta', i * 13) > Math.max(...mansa));
});

test('el suelo se moja con la crecida, los charcos tardan más en salir y se secan', () => {
  assert.equal(mojadoDe(0), 0);
  assert.equal(charcosDe(5), 0);
  assert.ok(mojadoDe(9) > 0 && charcosDe(9) < mojadoDe(9));
  assert.equal(mojadoDe(100), 1);
  assert.equal(charcosDe(100), 1);
});

test('la luz: mediodía limpio, tarde dorada, anochecer violeta y noche azul, sin saltos', () => {
  const dia = luzDelDia(12 * HORA);
  assert.deepEqual(dia, [255, 255, 255]);
  const { sale, pone } = solDe(12 * HORA);
  assert.equal(sale, 6 * HORA);
  assert.equal(pone, 18 * HORA);
  const tarde = luzDelDia(pone - 30), ocaso = luzDelDia(pone + 35), alba = luzDelDia(sale);
  assert.ok(tarde[0] > tarde[1] && tarde[1] > tarde[2], 'dorada');
  assert.ok(ocaso[2] > ocaso[0] && ocaso[0] > ocaso[1], 'violeta');
  assert.ok(alba[2] > alba[0] && alba[0] > alba[1], 'alba fría');
  assert.deepEqual(luzDelDia(2 * HORA), NOCHE);
  assert.ok(NOCHE[2] > NOCHE[0] * 1.5);
  for (let t = 0; t < MINUTOS_DIA; t++) {
    const a = luzDelDia(t), b = luzDelDia(t + 1);
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(a[i]! - b[i]!) < 6, `salto a las ${t}`);
  }
});

test('ni la peor noche deja a oscuras, y las nubes apagan el día', () => {
  for (const c of CLIMAS) for (let t = 0; t < MINUTOS_DIA; t += 20) for (const dia of [0, 3, 6, 9]) {
    const l = luzDeCielo(dia * MINUTOS_DIA + t, c);
    assert.ok(claridad(l) > 100, `${c} ${t}`);
    assert.ok(aNumero(l) > 0 && aNumero(l) <= 0xffffff);
  }
  assert.ok(claridad(luzDeCielo(720, 'tormenta')) < claridad(luzDeCielo(720, 'lluvia')));
  assert.ok(claridad(luzDeCielo(720, 'lluvia')) < claridad(luzDeCielo(720, 'despejado')));
});

test('la neblina es de algunas mañanas y la helada, del invierno despejado', () => {
  const dias = Array.from({ length: 120 }, (_, d) => neblina(d * MINUTOS_DIA + 7 * HORA, 'despejado'));
  assert.ok(dias.some((n) => n > 0.5) && dias.some((n) => n === 0));
  for (let d = 0; d < 24; d++) {
    assert.equal(neblina(d * MINUTOS_DIA + 14 * HORA, 'despejado'), 0);
    assert.equal(neblina(d * MINUTOS_DIA + 7 * HORA, 'lluvia'), 0);
  }
  // El día 3 es junio; el 0, marzo.
  assert.ok(helada(3 * MINUTOS_DIA + 7 * HORA, 'despejado') > 0.9);
  assert.equal(helada(3 * MINUTOS_DIA + 13 * HORA, 'despejado'), 0);
  assert.equal(helada(3 * MINUTOS_DIA + 7 * HORA, 'nublado'), 0);
  assert.equal(helada(7 * HORA, 'despejado'), 0);
});

test('el relámpago destella y se va; con menos movimiento solo aclara de a poco', () => {
  assert.equal(destello(0, false), 1);
  assert.equal(destello(DESTELLO, false), 0);
  assert.equal(destello(DESTELLO_SUAVE, true), 0);
  let antes = 0;
  for (let t = 0; t <= DESTELLO_SUAVE; t += 16) {
    const v = destello(t, true);
    assert.ok(v <= 0.33 && Math.abs(v - antes) < 0.02, 'sin golpes de luz');
    antes = v;
  }
});

test('los dibujos del tiempo: hay un cuadro para cada inclinación y la luz va en escalones', () => {
  const nombres = new Set(cuadrosDeLluvia().map((c) => c.nombre));
  for (let k = -INCLINA; k <= INCLINA; k++) assert.ok(nombres.has(`gota${k}`) && nombres.has(`fina${k}`));
  for (const que of ['aro0', 'aro1', 'aro2', 'piedra2', 'barro2', 'pasto1', 'techo1', 'goteo']) assert.ok(nombres.has(que), que);
  assert.equal(escalon(1, 6, 0, 0), 1);
  assert.equal(escalon(0, 6, 0, 0), 0);
  const l = luz(40, 26, 0xffbe74, 1);
  assert.equal(l.leer(0, 0), 0);
  assert.equal(l.leer(40, 26) >>> 16 & 255, 255);
  assert.ok(new Set(l.px).size < 40, 'pocos tonos: trama, no degradado');
});

test('la escarcha blanquea el pasto y no el agua', () => {
  const pasto = escarcha(new Uint8Array(64 * 64).fill(PASTO_S), 64, 0, 0), agua = escarcha(new Uint8Array(64 * 64).fill(AGUA_S), 64, 0, 0);
  assert.ok(pasto.px.filter((q) => q).length > 200);
  assert.equal(agua.px.filter((q) => q).length, 0);
});
