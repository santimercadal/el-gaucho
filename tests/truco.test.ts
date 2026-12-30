import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mezclar, naipe, nombreNaipe, numeroDe, paloDe, tirar, type Naipe, type Palo } from '../src/sim/naipes.ts';
import type { CantoEnvido, JugadaTruco, Manera, SucesoTruco } from '../src/sim/tipos-juegos.ts';
import { FRASES, decideTruco } from '../src/sim/truco-rival.ts';
import { SITUACIONES, aQuien, equipoDe, jugadasDe, jugarTruco, situacion, trucoNuevo, validarTruco, vistaDe, type Truco } from '../src/sim/truco.ts';
import { SENAS, florDe, fuerzaDe, opcionesDeTantos, pruebaDe, senaDe, tantosDe } from '../src/sim/truco-tantos.ts';

const PALO: Record<string, Palo> = { e: 'espada', b: 'basto', o: 'oro', c: 'copa' };
/** '12o 4c' son el 12 de oro y el 4 de copa. */
const n = (s: string): Naipe => naipe(PALO[s.at(-1)!]!, Number(s.slice(0, -1)));
const mano = (s: string): Naipe[] => s.split(' ').map(n);

/** Una mesa con las cartas puestas a dedo; la silla 0 es mano si no se dice otra cosa. */
function armar(muestra: string, manos: string[], o: { puntos?: [number, number]; esMano?: number; hasta?: 30 | 40 } = {}): Truco {
  const t = trucoNuevo({ sillas: manos.length as 2 | 4 | 6, hasta: o.hasta ?? 40, semilla: 7, cara: 0.5 });
  Object.assign(t, { muestra: n(muestra), cartas: manos.map(mano), mano: o.esMano ?? 0, abre: o.esMano ?? 0, turno: o.esMano ?? 0, puntos: o.puntos ?? [0, 0] });
  return t;
}
const canto = (que: Extract<JugadaTruco, { tipo: 'canto' }>['que']): JugadaTruco => ({ tipo: 'canto', que });
const QUIERO: JugadaTruco = { tipo: 'responder', quiere: true };
const NO: JugadaTruco = { tipo: 'responder', quiere: false };
const BUENAS: JugadaTruco = { tipo: 'sonBuenas' };
const MAZO: JugadaTruco = { tipo: 'mazo' };
const RECLAMO: JugadaTruco = { tipo: 'reclamar' };
const SIGUE: JugadaTruco = { tipo: 'seguir' };
const carta = (s: string): JugadaTruco => ({ tipo: 'carta', naipe: n(s) });
/** Juega con quien le toque y exige que se pueda. */
function hacer(t: Truco, ...js: JugadaTruco[]): SucesoTruco[] {
  return js.flatMap((j) => {
    const s = aQuien(t), r = jugarTruco(t, s, j);
    assert.ok(r.length, `silla ${s} no pudo ${JSON.stringify(j)}`);
    return r;
  });
}
const tiene = (t: Truco, j: JugadaTruco, s = aQuien(t)): boolean => jugadasDe(t, s).some((q) => JSON.stringify(q) === JSON.stringify(j));
/** Dice lo que tiene, o lo que se le pida entre los cuatro que se le ofrecen. */
function dice(t: Truco, elige: 'bien' | 'demas' = 'bien'): SucesoTruco[] {
  const s = aQuien(t), real = t.tantos!.por === 'flor' ? florDe(t.cartas[s]!, t.muestra) : tantosDe(t.cartas[s]!, t.muestra);
  const van = jugadasDe(t, s).flatMap((j) => (j.tipo === 'tantos' ? [j.dice] : []));
  const cual = elige === 'bien' ? real! : van.findLast((v) => v !== real)!;
  return hacer(t, { tipo: 'tantos', dice: cual });
}

test('el orden de las cartas', () => {
  const orden = '2c 4c 5c 11c 10c 1e 1b 7e 7o 3e 2e 1o 12e 11e 10e 7b 6e 5e 4e'.split(' ');
  for (let i = 1; i < orden.length; i++) assert.ok(fuerzaDe(n(orden[i - 1]!), n('6c')) > fuerzaDe(n(orden[i]!), n('6c')), `${orden[i - 1]} mata a ${orden[i]}`);
  for (const [a, b] of [['3e', '3o'], ['1c', '1o'], ['7c', '7b'], ['12b', '12e']]) assert.equal(fuerzaDe(n(a!), n('6e')), fuerzaDe(n(b!), n('6e')));
});
test('el 12 ocupa el lugar de la pieza que salió de muestra, para todo', () => {
  assert.equal(fuerzaDe(n('12o'), n('2o')), 19);
  assert.equal(fuerzaDe(n('12o'), n('6o')), fuerzaDe(n('12c'), n('6o')));
  assert.equal(fuerzaDe(n('12c'), n('2o')), 7);
  assert.equal(tantosDe(mano('12o 7e 3b'), n('4o')), 36);
  assert.equal(florDe(mano('12o 4o 5o'), n('2o')), 47);
  assert.equal(senaDe(mano('12o 7e 3b'), n('4o')), 'cuatro');
});
test('los tantos del envido', () => {
  for (const [cartas, muestra, v] of [
    ['2o 7e 3b', '6o', 37], ['4o 6e 6b', '6o', 35], ['5o 1e 11b', '6o', 29], ['11o 12e 10b', '6o', 27], ['10o 7e 3b', '6o', 34],
    ['7e 6e 1b', '6o', 33], ['12e 11e 7b', '6o', 20], ['5e 10e 7b', '6o', 25], ['7e 6b 5c', '6o', 7], ['12e 11b 10c', '6o', 0], ['1e 12b 10c', '6o', 1],
  ] as const) assert.equal(tantosDe(mano(cartas), n(muestra)), v, cartas);
  assert.equal(pruebaDe(mano('5e 10e 7b'), n('6o')).length, 2);
});
test('los tantos de la flor', () => {
  for (const [cartas, muestra, v] of [
    ['2o 4o 5o', '6o', 47], ['10o 11o 12o', '6e', 20], ['10o 11o 1o', '6e', 21], ['7e 6e 5e', '6o', 38], ['2o 7e 6e', '6o', 43], ['11o 10o 7e', '6o', 41],
    ['4o 11o 3b', '6o', 39], ['2o 6o 3o', '7o', 39], ['2o 7e 6b', '6o', null], ['7e 6e 5b', '6o', null],
  ] as const) assert.equal(florDe(mano(cartas), n(muestra)), v, cartas);
});
test('todas las manos posibles dan tantos que existen, y entre los cuatro siempre está el bueno', () => {
  for (const muestra of ['2o', '6o', '12o', '1e'].map(n)) {
    const mazo = Array.from({ length: 40 }, (_, i) => i).filter((c) => c !== muestra);
    let maximo = 0, mayor = 0;
    const lugar = [0, 0, 0, 0];
    for (let a = 0; a < 39; a++) for (let b = a + 1; b < 39; b++) for (let c = b + 1; c < 39; c++) {
      const m = [mazo[a]!, mazo[b]!, mazo[c]!], e = tantosDe(m, muestra), f = florDe(m, muestra);
      assert.ok(e < 8 || (e >= 20 && e <= 37), m.map(nombreNaipe).join());
      if (f !== null) assert.ok(f >= 20 && f <= 47);
      [maximo, mayor] = [Math.max(maximo, e), Math.max(mayor, f ?? 0)];
      if ((a + b + c) % 5) continue;
      const van = opcionesDeTantos(m, muestra, f === null ? 'envido' : 'flor', a);
      assert.equal(new Set(van).size, 4);
      assert.ok(van.includes(f ?? e));
      if (f === null && e > 21 && e < 35) lugar[van.indexOf(e)]!++;
    }
    assert.deepEqual([maximo, mayor], [37, 47]);
    for (const l of lugar) assert.ok(l > lugar.reduce((x, y) => x + y) * 0.1, `se adivina por el lugar: ${lugar}`);
  }
});

test('el truco: lo que vale cada canto, querido y no querido', () => {
  const nueva = (): Truco => armar('6o', ['1e 1b 4c', '4e 4b 5c']);
  const fin = [carta('1e'), carta('4e'), carta('1b'), carta('4b')];
  for (const [js, puntos] of [
    [fin, 1], [[canto('truco'), NO], 1], [[canto('truco'), QUIERO, ...fin], 2],
    [[canto('truco'), canto('retruco'), QUIERO, ...fin], 3], [[canto('truco'), canto('retruco'), canto('valeCuatro'), QUIERO, ...fin], 4],
    [[canto('truco'), canto('retruco'), canto('valeCuatro'), NO], 3],
  ] as const) {
    const t = nueva();
    hacer(t, ...js);
    assert.deepEqual([t.fase, ...t.puntos], ['cuentas', puntos, 0], JSON.stringify(js));
  }
  const t = nueva();
  hacer(t, canto('truco'), canto('retruco'), NO);
  assert.deepEqual(t.puntos, [0, 2]);
});
test('solo sube el truco el equipo que aceptó', () => {
  const t = armar('6o', ['1e 1b 4c', '4e 4b 5c']);
  hacer(t, canto('truco'), QUIERO);
  assert.equal(aQuien(t), 0);
  assert.ok(!tiene(t, canto('retruco')));
  hacer(t, carta('1e'));
  assert.ok(tiene(t, canto('retruco')) && !tiene(t, canto('valeCuatro')));
  hacer(t, canto('retruco'), QUIERO);
  assert.ok(!tiene(t, canto('valeCuatro')));
  hacer(t, carta('4e'), canto('valeCuatro'), NO);
  assert.deepEqual(t.puntos, [3, 0]);
});

test('el envido: cada suma, querida y no querida', () => {
  const E: CantoEnvido = 'envido', R: CantoEnvido = 'realEnvido', F: CantoEnvido = 'faltaEnvido';
  for (const [cantos, si, no] of [
    [[E], 2, 1], [[E, E], 4, 2], [[R], 3, 1], [[E, R], 5, 2], [[E, E, R], 7, 4], [[F], 28, 1], [[E, F], 28, 2], [[E, E, F], 28, 4], [[R, F], 28, 3], [[E, R, F], 28, 5], [[E, E, R, F], 28, 7],
  ] as const) {
    // La silla 0 tiene 33 y la 1 tiene 7. Van 10 a 12, a 40.
    const nueva = (): Truco => armar('6o', ['7e 6e 4c', '7b 6c 5e'], { puntos: [10, 12] });
    const t = nueva();
    hacer(t, ...cantos.map(canto), QUIERO);
    dice(t);
    hacer(t, BUENAS);
    assert.deepEqual(t.puntos, [10 + si, 12], cantos.join());
    assert.equal(t.fase, 'juega');
    const u = nueva();
    hacer(u, ...cantos.map(canto), NO);
    assert.deepEqual(u.puntos, cantos.length % 2 ? [10 + no, 12] : [10, 12 + no], cantos.join());
  }
});
test('no se puede volver para atrás en el envido', () => {
  const t = armar('6o', ['7e 6e 4c', '7b 6c 5e']);
  hacer(t, canto('envido'), canto('envido'));
  assert.ok(!tiene(t, canto('envido')) && tiene(t, canto('realEnvido')));
  hacer(t, canto('realEnvido'));
  assert.ok(!tiene(t, canto('realEnvido')) && tiene(t, canto('faltaEnvido')));
  hacer(t, canto('faltaEnvido'));
  assert.deepEqual(jugadasDe(t, aQuien(t)).filter((j) => j.tipo === 'canto'), [canto('flor')]);
});
test('empatados en el envido gana el mano', () => {
  for (const esMano of [0, 1]) {
    const t = armar('6o', ['7e 6e 4c', '7b 6b 5e'], { esMano });
    hacer(t, canto('envido'), QUIERO);
    dice(t); dice(t);
    assert.deepEqual(t.puntos, esMano ? [0, 2] : [2, 0]);
  }
});
test('la falta es lo que le falta al que va ganando, y corta la mano si alcanza', () => {
  const t = armar('6o', ['7e 6e 4c', '7b 6c 5e'], { puntos: [35, 12] });
  hacer(t, canto('faltaEnvido'), QUIERO);
  dice(t);
  const r = hacer(t, BUENAS);
  assert.deepEqual(t.puntos, [40, 12]);
  assert.equal(t.fase, 'cuentas');
  // Se ven solo las dos que prueban los 33.
  assert.deepEqual(r.find((q) => q.tipo === 'muestran'), { tipo: 'muestran', cartas: [mano('7e 6e'), []] });
  assert.deepEqual(hacer(t, SIGUE, SIGUE).at(-1), { tipo: 'termino', gana: 0 });
  assert.deepEqual([aQuien(t), t.gana, jugadasDe(t, 0).length], [-1, 0, 0]);
});
test('el envido está primero', () => {
  const t = armar('6o', ['7e 6e 4c', '7b 6c 5e']);
  hacer(t, canto('truco'));
  assert.ok(tiene(t, canto('envido')) && tiene(t, canto('flor')));
  hacer(t, canto('envido'), NO);
  assert.deepEqual([t.puntos, aQuien(t)], [[0, 1], 1]);
  assert.ok(!tiene(t, canto('envido')));
  hacer(t, QUIERO, carta('4c'));
  assert.ok(!tiene(t, canto('envido')), 'querido el truco no hay más envido');
  // Con una carta jugada, tampoco; el retruco no se contesta con envido.
  const u = armar('6o', ['7e 6e 4c', '7b 6c 5e']);
  hacer(u, carta('4c'));
  assert.ok(tiene(u, canto('envido')));
  hacer(u, carta('5e'));
  assert.ok(!tiene(u, canto('envido')) && !tiene(u, canto('flor')));
  const x = armar('6o', ['7e 6e 4c', '7b 6c 5e']);
  hacer(x, canto('truco'), canto('retruco'));
  assert.ok(!tiene(x, canto('envido')));
});

const CON_FLOR = ['7e 6e 4e', '7b 6b 5b']; // 37 contra 38
test('la flor: cada fila de la tabla', () => {
  const sola = armar('6o', ['7e 6e 4e', '7b 6b 5c']);
  hacer(sola, canto('flor'), NO);
  assert.deepEqual(sola.puntos, [3, 0]);
  for (const [js, vale] of [[[canto('flor')], 3], [[canto('conFlorEnvido'), QUIERO], 5], [[canto('conFlorRealEnvido'), QUIERO], 6], [[canto('conFlorEnvido'), canto('conFlorRealEnvido'), QUIERO], 6]] as const) {
    const t = armar('6o', CON_FLOR, { puntos: [10, 12] });
    hacer(t, canto('flor'), ...js);
    dice(t); dice(t);
    assert.deepEqual(t.puntos, [10, 12 + vale], JSON.stringify(js));
  }
  // Si no quiere, paga lo que ya estaba en juego.
  for (const [js, puntos] of [
    [[canto('conFlorEnvido'), NO], [10, 15]], [[canto('contraflorAlResto'), NO], [10, 15]], [[canto('conFlorEnvido'), canto('contraflorAlResto'), NO], [15, 12]],
    [[canto('conFlorEnvido'), canto('conFlorRealEnvido'), canto('contraflorAlResto'), NO], [10, 18]],
  ] as const) {
    const t = armar('6o', CON_FLOR, { puntos: [10, 12] });
    hacer(t, canto('flor'), ...js);
    assert.deepEqual(t.puntos, puntos, JSON.stringify(js));
  }
});
test('contraflor al resto: el partido entero', () => {
  const t = armar('6o', CON_FLOR, { puntos: [39, 0] });
  hacer(t, canto('flor'), canto('contraflorAlResto'), QUIERO);
  dice(t);
  const r = dice(t);
  assert.deepEqual(t.puntos, [39, 40]);
  assert.deepEqual(r.find((q) => q.tipo === 'puntos'), { tipo: 'puntos', equipo: 1, cuantos: 40, por: 'flor' });
  assert.deepEqual(hacer(t, SIGUE, SIGUE).at(-1), { tipo: 'termino', gana: 1 });
});
test('con flor no se juega el envido', () => {
  const t = armar('6o', ['7e 6e 4c', '7b 6b 5b']);
  hacer(t, canto('envido'), canto('flor'), NO);
  assert.deepEqual([t.puntos, aQuien(t)], [[0, 3], 0]);
  assert.ok(!tiene(t, canto('envido')));
  // De a cuatro, el que no había podido hablar la canta cuando se cuentan los tantos.
  const u = armar('6o', ['7e 6c 4b', '3b 6b 5e', '1o 2o 3o', '4e 10c 11e']);
  hacer(u, canto('envido'), QUIERO);
  dice(u); dice(u);
  assert.equal(aQuien(u), 2);
  hacer(u, canto('flor'), NO, NO);
  assert.deepEqual([u.puntos, aQuien(u), u.envido.estado], [[3, 0], 0, 'listo']);
});
test('la flor se ofrece igual, la tenga o no: el juego no avisa', () => {
  const ofrece = (cartas: string): string[] => jugadasDe(armar('6o', [cartas, '4e 4b 5c']), 0).filter((j) => j.tipo !== 'carta').map((j) => JSON.stringify(j));
  assert.deepEqual(ofrece('7e 6e 5e'), ofrece('7e 6b 5c'));
  assert.ok(ofrece('7e 6b 5c').includes(JSON.stringify(canto('flor'))));
});
test('la flor callada se paga si se ven las cartas', () => {
  const t = armar('6o', ['1e 7e 4e', '4c 4b 5c']);
  hacer(t, canto('truco'), QUIERO, carta('4e'), carta('5c'), carta('4b'), carta('7e'), carta('1e'));
  const r = hacer(t, carta('4c'));
  // Había ganado la mano, y la pierde: 3 más el truco.
  assert.deepEqual(t.puntos, [0, 5]);
  assert.deepEqual(r.flatMap((q) => (q.tipo === 'puntos' ? [[q.equipo, q.cuantos, q.por]] : [])), [[1, 3, 'florCallada'], [1, 2, 'truco']]);
  // Con dos vueltas no se le vio la tercera.
  const u = armar('6o', ['1e 7e 4e', '4c 4b 5c']);
  hacer(u, carta('1e'), carta('4c'), carta('7e'), carta('4b'));
  assert.deepEqual(u.puntos, [1, 0]);
  // Pero dos piezas a la vista son flor segura.
  const x = armar('6o', ['2o 4o 4e', '4c 4b 5c']);
  hacer(x, carta('2o'), carta('4c'), carta('4o'), carta('4b'));
  assert.deepEqual(x.puntos, [0, 4]);
});

test('contar mal cuesta los tantos y la mano, si se reclama', () => {
  const jugar = (): Truco => {
    const t = armar('6o', ['1e 1b 4c', '7c 6c 5e']);
    hacer(t, canto('envido'), QUIERO);
    // Tiene 4 y dice de más: gana porque el otro le cree.
    t.cartas[1] = mano('3c 4b 5e');
    dice(t, 'demas');
    hacer(t, BUENAS, carta('1e'), carta('3c'), carta('1b'), carta('4b'));
    return t;
  };
  const t = jugar();
  assert.deepEqual([t.puntos, t.vistas[0]!.length, aQuien(t), t.pescados], [[3, 0], 3, 1, []], 'el juego no avisa que contó mal');
  const r = hacer(t, RECLAMO);
  assert.deepEqual(t.puntos, [0, 3]);
  assert.deepEqual(r.slice(0, 2), [{ tipo: 'reclama', silla: 1, bien: true }, { tipo: 'pescado', silla: 0, que: 'mentira' }]);
  assert.ok(t.fama[0]! > 0);
  // Si nadie dice nada, se la llevó.
  const u = jugar();
  hacer(u, SIGUE, SIGUE);
  assert.deepEqual(u.puntos, [3, 0]);
});
test('un reclamo sin razón no cambia nada, y se hace una sola vez', () => {
  const t = armar('6o', ['1e 1b 4c', '7c 6b 5e'], { esMano: 1 });
  hacer(t, canto('envido'), QUIERO);
  dice(t);
  hacer(t, BUENAS, carta('7c'), carta('1e'), carta('1b'), carta('6b'), SIGUE);
  assert.equal(aQuien(t), 0);
  assert.deepEqual(hacer(t, RECLAMO), [{ tipo: 'reclama', silla: 0, bien: false }]);
  assert.deepEqual([t.puntos, jugadasDe(t, 0)], [[1, 2], [SIGUE]]);
});
test('una falta mentida que terminaba el partido se da vuelta', () => {
  const t = armar('6o', ['1e 1b 4c', '7c 6b 5e'], { puntos: [38, 20] });
  hacer(t, canto('faltaEnvido'), QUIERO);
  dice(t, 'demas');
  hacer(t, BUENAS);
  assert.deepEqual([t.fase, t.puntos], ['cuentas', [40, 20]]);
  hacer(t, RECLAMO);
  assert.deepEqual(t.puntos, [38, 23]);
  assert.equal(hacer(t, SIGUE, SIGUE).at(-1)!.tipo, 'reparte');
});
test('cantar flor sin tenerla: se muestra, y si reclaman se paga', () => {
  const t = armar('6o', ['7e 6b 4c', '7b 6c 5e']);
  hacer(t, canto('flor'), NO, MAZO, SIGUE);
  assert.deepEqual([t.puntos, tiene(t, RECLAMO)], [[3, 1], false], 'cierra quien juega, y no se reclama a sí mismo');
  const u = armar('6o', ['7e 6b 4c', '7b 6c 5e']);
  hacer(u, canto('flor'), NO, MAZO, RECLAMO);
  assert.deepEqual(u.puntos, [0, 4]);
});

test('las pardas', () => {
  // Fuerza de cada carta: el 3 gana, el 4 pierde.
  for (const [yo, otro, gana, esMano] of [
    ['3e 4e 4c', '3b 6e 6c', 1, 0], ['3e 4e 6c', '3b 4b 5c', 0, 0], ['3e 4e 5c', '3b 4b 6c', 1, 0], ['3e 2e 12c', '3b 2b 12o', 0, 0], ['3e 2e 12c', '3b 2b 12o', 1, 1],
    ['3e 4e 6c', '2b 4b 5c', 0, 0], ['3e 4e 12c', '2b 6b 12o', 0, 0], ['4e 6b 12c', '2b 5c 12o', 1, 0], ['4e 6b 3c', '2b 5c 12o', 0, 0],
  ] as const) {
    const t = armar('6o', [yo, otro], { esMano });
    // Cada uno las tira en el orden en que están escritas.
    while (t.fase === 'juega') { const s = aQuien(t); hacer(t, { tipo: 'carta', naipe: t.cartas[s]![t.mesa[s]!.length]! }); }
    assert.equal(t.gano, gana, `${yo} contra ${otro}`);
    assert.equal(t.puntos[gana], 1);
  }
});
test('de a cuatro: la parda es entre equipos, y el que gana sale', () => {
  const t = armar('6o', ['3e 4e 4c', '6b 6c 5c', '3b 5e 4b', '12c 12b 1c']);
  hacer(t, carta('3e'), carta('6b'), carta('3b'), carta('12c'));
  assert.deepEqual([t.ganadas, aQuien(t)], [[0], 0]);
  hacer(t, carta('4e'), carta('6c'), carta('5e'), carta('12b'));
  assert.deepEqual([t.ganadas, aQuien(t)], [[0, 3], 3]);
});
test('irse al mazo', () => {
  const t = armar('6o', ['3e 4e 4c', '6b 6c 5c']);
  hacer(t, canto('truco'), QUIERO, MAZO);
  assert.deepEqual([t.puntos, t.vistas], [[0, 2], [[], []]]);
  // De a cuatro el compañero sigue solo.
  const u = armar('6o', ['3e 4e 4c', '6b 6c 5c', '1e 1b 7e', '12c 12b 1c']);
  hacer(u, MAZO, carta('6b'), carta('1e'), carta('12c'));
  assert.deepEqual([u.ganadas, aQuien(u), u.fase], [[2], 2, 'juega']);
  hacer(u, canto('truco'));
  assert.equal(aQuien(u), 3);
  hacer(u, QUIERO, MAZO);
  assert.deepEqual(u.puntos, [0, 2]);
});

test('las señas: cada una con su carta, una por mano, y las del rival no se cuentan', () => {
  for (const [cartas, que] of [
    ['2o 1e 3c', 'dos'], ['4o 1e 3c', 'cuatro'], ['5o 1e 3c', 'cinco'], ['11o 1e 3c', 'once'], ['10o 1e 3c', 'diez'], ['1b 7e 3c', 'as'], ['7o 3e 2c', 'siete'], ['3e 2c 1c', 'tres'], ['2c 1c 4e', 'dosComun'], ['1c 7c 12o', 'nada'],
  ] as const) assert.equal(senaDe(mano(cartas), n('6o')), que, cartas);
  assert.equal(jugadasDe(armar('6o', CON_FLOR), 0).filter((j) => j.tipo === 'sena').length, 0);
  let tapadas = 0, pescadas = 0;
  for (let semilla = 0; semilla < 200; semilla++) {
    const t = trucoNuevo({ sillas: 4, hasta: 30, semilla, cara: 0.5 });
    const s = aQuien(t);
    for (const q of [0, 1, 2, 3]) {
      assert.equal(jugadasDe(t, q).filter((j) => j.tipo === 'sena').length, SENAS.length);
      const r = jugarTruco(t, q, { tipo: 'sena', que: 'tres' });
      assert.equal(aQuien(t), s, 'la seña no gasta el turno');
      assert.deepEqual(jugarTruco(t, q, { tipo: 'sena', que: 'as' }), []);
      const tapada = r.length === 1 && equipoDe(q) === 1;
      if (tapada) { tapadas++; assert.deepEqual(r, [{ tipo: 'sena', silla: q, que: 'nada', tapada: true }]); }
      else assert.deepEqual(r[0], { tipo: 'sena', silla: q, que: 'tres' });
      if (r.length > 1) pescadas++;
      assert.equal(vistaDe(t, 0).senas.some((x) => x.silla === q), !tapada);
    }
  }
  assert.ok(tapadas > 150 && pescadas > 100, `${tapadas} ${pescadas}`);
});

const M: Manera = { miente: 0.3, quiere: 0.5, juega: 0.5, gestos: 0.3, trampa: 0 };
type Paso = { t: Truco; silla: number; d: ReturnType<typeof decideTruco>; van: SucesoTruco[] };
/** Un partido entero entre rivales. Los pares juegan como a, los impares como b. */
function partido(semilla: number, a: Manera, b: Manera, o: { sillas?: 2 | 4 | 6; hasta?: 30 | 40; antes?: (t: Truco, s: number) => void; mira?: (p: Paso) => void } = {}): Truco {
  const t = trucoNuevo({ sillas: o.sillas ?? 2, hasta: o.hasta ?? 30, semilla, cara: 0.5 });
  for (let k = 0; ; k++) {
    const silla = aQuien(t);
    if (silla < 0) return t;
    assert.ok(k < 5000, 'el partido no termina');
    o.antes?.(t, silla);
    const d = decideTruco(t, silla, silla % 2 ? b : a);
    const van = jugarTruco(t, silla, d.jugada);
    assert.ok(van.length, `jugada ilegal: ${JSON.stringify(d.jugada)}`);
    o.mira?.({ t, silla, d, van });
  }
}

test('partidas al azar: terminan, los puntos cierran y las cartas no se repiten', () => {
  let s = 99, jugadas = 0;
  const azar = (k: number): number => { let r: number; [r, s] = tirar(s); return Math.floor(r * k); };
  for (let p = 0; p < 240; p++) {
    const sillas = ([2, 4, 6] as const)[p % 3]!, hasta = p % 2 ? 30 : 40;
    const t = trucoNuevo({ sillas, hasta, semilla: p, cara: 0.4 });
    const suma: [number, number] = [0, 0];
    for (;;) {
      const q = aQuien(t);
      if (q < 0) break;
      const todas = [...t.cartas.flat(), t.muestra];
      assert.equal(new Set(todas).size, sillas * 3 + 1);
      for (let i = 0; i < sillas; i++) assert.ok(t.mesa[i]!.every((c) => t.cartas[i]!.includes(c)));
      const van = jugadasDe(t, q);
      assert.ok(van.length && new Set(van.map((j) => JSON.stringify(j))).size === van.length);
      if (jugadas % 7 === 0) {
        const antes = JSON.stringify(t);
        for (const j of [{ tipo: 'carta', naipe: t.muestra }, { tipo: 'canto', que: 'quierovale' }, { tipo: 'tantos', dice: 50 }, null, {}, { tipo: 'seguir', x: 1 }]) {
          if (t.fase === 'cuentas' && j && 'x' in j) continue;
          assert.deepEqual(jugarTruco(t, q, j as unknown as JugadaTruco), []);
        }
        assert.deepEqual(jugarTruco(t, (q + 1) % sillas, van.find((j) => j.tipo !== 'sena')!), []);
        assert.deepEqual(jugarTruco(t, -1, van[0]!), []);
        assert.equal(JSON.stringify(t), antes);
        assert.deepEqual(validarTruco(JSON.parse(antes)), t);
        assert.deepEqual(JSON.parse(antes), t, 'hay algo que no es JSON plano');
      }
      const r = jugarTruco(t, q, van[azar(van.length)]!);
      assert.ok(r.length);
      for (const x of r) if (x.tipo === 'puntos') { assert.ok(x.cuantos !== 0); suma[x.equipo] += x.cuantos; }
      assert.deepEqual(suma, t.puntos);
      assert.ok(Math.min(...t.puntos) >= 0 && Math.max(...t.puntos) <= hasta && Math.min(...t.puntos) < hasta);
      jugadas++;
    }
    assert.equal(t.puntos[t.gana!], hasta);
    assert.deepEqual(validarTruco(JSON.parse(JSON.stringify(t))), t);
  }
  assert.ok(jugadas > 10_000, `${jugadas}`);
});
test('misma semilla y mismas jugadas, misma partida', () => {
  const correr = (semilla: number): string[] => { const r: string[] = []; partido(semilla, M, M, { sillas: 4, mira: ({ d, van }) => r.push(JSON.stringify([d, van])) }); return r; };
  assert.deepEqual(correr(5), correr(5));
  assert.notDeepEqual(correr(5), correr(6));
});
test('lo guardado: con basura da null, y lo tocado no se cree', () => {
  for (const x of [null, undefined, 3, 'truco', [], {}, { sillas: 2 }, { sillas: 3, hasta: 30 }, JSON.parse('{"__proto__":{"sillas":2}}')]) assert.equal(validarTruco(x), null);
  const t = trucoNuevo({ sillas: 4, hasta: 40, semilla: 3, cara: 0.7 });
  for (let i = 0; i < 9; i++) jugarTruco(t, aQuien(t), decideTruco(t, aQuien(t), M).jugada);
  // La cara cambia en medio de la mano (los tragos): igual vuelve idéntica.
  t.cara = 0.1;
  for (let i = 0; i < 3; i++) jugarTruco(t, aQuien(t), decideTruco(t, aQuien(t), M).jugada);
  const sana = JSON.stringify(t);
  assert.deepEqual(validarTruco(JSON.parse(sana)), t);
  // Cambiar cualquier cosa a mano: o no se abre, o abre una mesa sana.
  const basura: unknown[] = [null, -1, 1e99, 'x', [], {}, [[]], true, 0.5];
  let vivas = 0;
  const tocar = (o: Record<string, unknown>, hondo: number): void => {
    for (const k of Object.keys(o)) {
      const era = o[k];
      for (const b of basura) {
        o[k] = b;
        const v = validarTruco(copia);
        if (v) { vivas++; assert.deepEqual(validarTruco(JSON.parse(JSON.stringify(v))), v); assert.ok(aQuien(v) < 0 || jugadasDe(v, aQuien(v)).length); }
      }
      o[k] = era;
      if (hondo && era && typeof era === 'object') tocar(era as Record<string, unknown>, hondo - 1);
    }
  };
  const copia = JSON.parse(sana) as Record<string, unknown>;
  tocar(copia, 2);
  assert.ok(vivas > 0);
  // Las cartas cambiadas no entran.
  const trampa = JSON.parse(sana) as Truco;
  trampa.cartas[0] = mano('2o 4o 5o');
  trampa.puntos = [39, 0];
  assert.deepEqual(validarTruco(trampa), t);
  assert.equal(validarTruco({ ...t, log: Array.from({ length: 5000 }, () => t.log[0]) }), null);
});

/** Cambia por otras todas las cartas que esa silla no ve. */
function trocar(t: Truco, silla: number, semilla: number): Truco {
  const r = structuredClone(t);
  const fijas = new Set([t.muestra, ...t.cartas[silla]!, ...t.mesa.flat()]);
  const [mazo] = mezclar(semilla, Array.from({ length: 40 }, (_, i) => i).filter((c) => !fijas.has(c)));
  r.cartas = t.cartas.map((c, s) => (s === silla ? c : c.map((q) => (t.mesa[s]!.includes(q) ? q : mazo.pop()!))));
  return r;
}
test('decide igual aunque cambien las cartas que no ve', () => {
  let van = 0, distintas = 0;
  for (const sillas of [2, 4, 6] as const) for (let p = 0; p < 12; p++) {
    partido(p + 40, { ...M, miente: 0.6 }, { ...M, juega: 0.9, trampa: 0.5 }, { sillas, antes: (t, s) => {
      const m = s % 2 ? M : { ...M, juega: 0.9 };
      const u = trocar(t, s, van++);
      if (JSON.stringify(u.cartas) !== JSON.stringify(t.cartas)) distintas++;
      u.inicio.semilla = van;
      assert.deepEqual(decideTruco(u, s, m), decideTruco(t, s, m));
      assert.deepEqual(vistaDe(u, s), vistaDe(t, s));
    } });
  }
  assert.ok(distintas > 1000, `${distintas}`);
});
test('nadie toca la mesa al pensar, y el que no tiene el turno solo hace señas', () => {
  const t = trucoNuevo({ sillas: 4, hasta: 30, semilla: 8, cara: 0.5 });
  const antes = JSON.stringify(t);
  for (const s of [0, 1, 2, 3]) decideTruco(t, s, M);
  assert.equal(JSON.stringify(t), antes);
  const companero = (aQuien(t) + 2) % 4;
  assert.equal(decideTruco(t, companero, M).jugada.tipo, 'sena');
  assert.ok(jugarTruco(t, companero, decideTruco(t, companero, M).jugada).length);
  assert.deepEqual(jugarTruco(t, companero, decideTruco(t, companero, M).jugada), []);
});

/** Porcentaje de partidos que gana a. Se turnan las sillas. */
function fuerza(a: Manera, b: Manera, cuantos: number, sillas: 2 | 4 | 6 = 2): number {
  let gana = 0;
  for (let p = 0; p < cuantos; p++) {
    const alla = p % 2 === 1;
    const t = partido(p * 7919 + 1, alla ? b : a, alla ? a : b, { sillas });
    if (t.gana === (alla ? 1 : 0)) gana++;
  }
  return (gana / cuantos) * 100;
}
test('el que sabe le gana al nuevo, y entre iguales es parejo', () => {
  const sabe = { ...M, juega: 0.9 }, nuevo = { ...M, juega: 0.1 };
  const f = fuerza(sabe, nuevo, 300), g = fuerza(sabe, sabe, 400), h = fuerza(M, M, 400), k = fuerza(sabe, nuevo, 80, 4);
  assert.ok(f > 58, `experto contra nuevo: ${f} %`);
  assert.ok(k > 55, `de a cuatro: ${k} %`);
  for (const x of [g, h]) assert.ok(x > 40 && x < 60, `iguales: ${x} %`);
});
test('piensa en menos de 5 ms', () => {
  const tardo: number[] = [];
  const m = { ...M, juega: 1 };
  for (const sillas of [2, 6] as const) for (let p = 0; p < 8; p++) {
    let t0 = 0;
    partido(p + 900, m, m, { sillas, antes: () => { t0 = performance.now(); }, mira: () => { tardo.push(performance.now() - t0); } });
  }
  tardo.sort((a, b) => a - b);
  const casi = tardo[Math.floor(tardo.length * 0.99)]!;
  assert.ok(casi < 5, `${casi.toFixed(2)} ms`);
});

test('cada manera se nota: el que miente canta sin nada, el que quiere acepta de más', () => {
  const canta = (m: Manera): number => { let k = 0; for (let s = 0; s < 400; s++) { const t = armar('6o', ['4c 5b 6e', '4e 4b 5c']); t.semilla = s; if (decideTruco(t, 0, m).jugada.tipo === 'canto') k++; } return k; };
  const honesto = canta({ ...M, juega: 0.9, miente: 0 }), mentiroso = canta({ ...M, juega: 0.9, miente: 0.9 });
  assert.ok(honesto < 10 && mentiroso > 100, `${honesto} ${mentiroso}`);
  /** Le cantan truco con una mano dudosa: con una buena o una perdida no hay nada que pensar. */
  const quiere = (m: Manera, cambia: (t: Truco) => void = () => {}): number => {
    let k = 0;
    for (let s = 0; s < 400; s++) {
      const t = armar('6o', ['4c 5b 6e', '12e 11b 5c']);
      hacer(t, canto('truco'));
      t.envido.estado = 'listo'; t.tufo = false; t.semilla = s; cambia(t);
      const d = decideTruco(t, 1, m).jugada;
      if (d.tipo === 'canto' || (d.tipo === 'responder' && d.quiere)) k++;
    }
    return k;
  };
  const m = { ...M, juega: 0.8, miente: 0 };
  assert.ok(quiere({ ...m, quiere: 0.95 }) > quiere({ ...m, quiere: 0.05 }) + 60, 'quiere');
  assert.ok(quiere(m, (t) => { t.fama[0] = 3; }) > quiere(m) + 20, 'se acuerda del que mintió');
  assert.ok(quiere(m, (t) => { t.tufo = true; }) > quiere(m) + 20, 'huele la mentira');
});
test('al que miente con cara de nuevo se le nota más, y nunca es seguro', () => {
  const nota = (cartas: string, cara: number): number => {
    let k = 0;
    for (let s = 0; s < 500; s++) { const t = armar('6o', [cartas, '4e 4b 5c']); t.cara = cara; t.semilla = s * 31; hacer(t, canto('truco')); if (t.tufo) k++; }
    return k / 500;
  };
  const [nuevo, duro, verdad] = [nota('4c 5b 6e', 0), nota('4c 5b 6e', 1), nota('1e 1b 3c', 0)];
  assert.ok(nuevo > 0.7 && nuevo < 0.9 && duro < 0.2 && duro > 0.05 && verdad > 0.02 && verdad < 0.15, `${nuevo} ${duro} ${verdad}`);
});
test('los gestos delatan a veces, según la manera, y engañan', () => {
  const van = (cartas: string, gestos: number): Record<string, number> => {
    const r: Record<string, number> = {};
    for (let s = 0; s < 600; s++) {
      const t = armar('6o', ['4c 5b 6e', cartas]);
      hacer(t, canto('truco'));
      t.semilla = s;
      const g = decideTruco(t, 1, { ...M, juega: 0.9, gestos }).gesto ?? 'nada';
      r[g] = (r[g] ?? 0) + 1;
    }
    return r;
  };
  const bien = van('2o 1e 1b', 0.9), mal = van('4e 4b 5c', 0.9), duro = van('2o 1e 1b', 0);
  assert.ok(bien.sonrie! > 3 * (bien.traga ?? 0) && mal.traga! > 3 * (mal.sonrie ?? 0));
  assert.ok(bien.traga! > 0 && mal.sonrie! > 0, 'nunca es seguro');
  assert.ok(duro.nada! > 480 && bien.nada! < 240, `${duro.nada} ${bien.nada}`);
});

test('las frases: letras de la fuente, cortas, y sin repetir seguido', () => {
  const PERMITIDOS = /^[a-zA-ZáéíóúüñÁÉÍÓÚÜÑ0-9 ¿¡!?,.;:()\-—"']+$/;
  for (const s of SITUACIONES) {
    const l = FRASES[s];
    assert.ok(l.length >= 5 && 840 % l.length === 0 && new Set(l).size === l.length, s);
    for (const f of l) { assert.match(f.replace('{n}', '33'), PERMITIDOS, f); assert.ok(f.length <= 70, f); }
  }
  const ultima: Record<string, string> = {}, dichas = new Set<string>();
  for (let p = 0; p < 12; p++) {
    for (const k of Object.keys(ultima)) delete ultima[k];
    partido(p, { ...M, juega: 0.8 }, { ...M, miente: 0.8 }, { sillas: p % 2 ? 2 : 4, antes: (t, s) => {
      const d = decideTruco(t, s, s % 2 ? { ...M, miente: 0.8 } : { ...M, juega: 0.8 }), cual = situacion(t, s, d.jugada);
      assert.equal(d.frase === '', cual === null);
      if (!cual) return;
      assert.match(d.frase, PERMITIDOS);
      if (cual !== 'tantos') assert.notEqual(d.frase, ultima[`${s}/${cual}`], 'repitió');
      ultima[`${s}/${cual}`] = d.frase;
      dichas.add(cual);
    } });
  }
  for (const s of ['truco', 'envido', 'flor', 'quiero', 'noQuiero', 'gana', 'pierde', 'pesca', 'tantos', 'sonBuenas']) assert.ok(dichas.has(s), s);
});
test('la mentira pescada se recuerda unas manos y se olvida', () => {
  const t = armar('6o', ['4c 5b 6e', '1e 4b 5c']);
  const r = hacer(t, canto('truco'), QUIERO, carta('6e'), carta('5c'), carta('5b'), carta('4b'), SIGUE).concat();
  assert.ok(!r.some((q) => q.tipo === 'pescado'), 'ganó en dos: la tercera no se vio');
  const u = armar('6o', ['4c 5b 6e', '1e 4b 5e']);
  const x = hacer(u, canto('truco'), QUIERO, carta('5b'), carta('5e'), carta('4c'), carta('1e'));
  assert.ok(u.fase === 'cuentas' && !x.some((q) => q.tipo === 'pescado'));
  const w = armar('6o', ['4c 5b 6e', '1e 4b 5c']);
  const y = hacer(w, canto('truco'), QUIERO, carta('6e'), carta('4b'), carta('4c'), carta('1e'), carta('5c'), carta('5b'));
  assert.deepEqual(y.filter((q) => q.tipo === 'pescado'), [{ tipo: 'pescado', silla: 0, que: 'mentira' }]);
  const fama = w.fama[0]!;
  assert.ok(fama >= 3);
  for (let i = 0; i < fama; i++) hacer(w, SIGUE, SIGUE, MAZO);
  assert.equal(w.fama[0], 0);
});
test('palos y números de la baraja', () => {
  assert.deepEqual([paloDe(n('12c')), numeroDe(n('12c')), n('4o')], ['copa', 12, 23]);
});
