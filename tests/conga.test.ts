import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decideConga } from '../src/sim/conga-rival.ts';
import { aQuienConga, COMODIN_SUELTO, congaNueva, esConga, jugadasDeConga, jugarConga, mejorJuego, reglasConga, TOPE_TURNOS, validarConga, valorDe, type Conga, type ReglasConga } from '../src/sim/conga.ts';
import { COMODINES, esComodin, lugarDe, mezclar, naipe, paloDe, tirar, type Naipe } from '../src/sim/naipes.ts';
import { MESAS } from '../src/sim/parroquia.ts';
import type { JugadaConga, Manera, SucesoConga } from '../src/sim/tipos-juegos.ts';

const [J, K] = COMODINES as [Naipe, Naipe];
const PERMITIDOS = /^[a-zA-ZáéíóúüñÁÉÍÓÚÜÑ0-9 ¿¡!?,.;:()\-—"']*$/;
const maneraDe = (juega: number): Manera => ({ miente: 0.3, quiere: 0.5, juega, gestos: 0.8, trampa: 0 });
const e = (n: number): Naipe => naipe('espada', n);
const o = (n: number): Naipe => naipe('oro', n);
const b = (n: number): Naipe => naipe('basto', n);
const c = (n: number): Naipe => naipe('copa', n);

/** Una mano armada a medida: le toca a la silla 0 tirar, con las 8 que se piden. */
function armada(manos: Naipe[][], puntos?: number[], reglas: Partial<ReglasConga> = {}): Conga {
  const g = congaNueva({ sillas: manos.length as 2, semilla: 7, ...reglas });
  const resto = [...g.mazo, ...g.pozo, ...g.manos.flat()].filter((n) => !manos.flat().includes(n));
  g.manos = manos.map((m) => [...m]);
  g.pozo = resto.splice(0, 1);
  g.mazo = resto;
  g.turno = g.empieza = 0;
  g.fase = 'tirar';
  if (puntos) g.puntos = [...puntos];
  assert.equal(new Set(manos.flat()).size, manos.flat().length);
  return g;
}
const LIGADA = [e(1), e(2), e(3), o(5), b(5), c(5), c(7), c(12)];
const FEA = [e(12), o(11), b(10), c(6), e(7), o(4), b(2)];
const OTRA = [e(11), o(12), b(11), c(4), e(5), o(2), b(7)];

test('mejorJuego: lo básico', () => {
  assert.deepEqual([1, 7, 10, 11, 12].map((n) => valorDe(o(n))), [1, 7, 8, 9, 10]);
  assert.equal(mejorJuego([e(6), e(7), e(10), o(1), b(1), c(1), c(12)]).suma, 10);
  assert.equal(mejorJuego([e(1), e(2), e(3), e(4), o(4), b(4), c(12)]).suma, 10);
  assert.equal(mejorJuego([e(1), o(2), b(3)]).suma, 6);
  assert.equal(mejorJuego([e(12), o(11), b(10)]).suma, 10 + 9 + 8);
  assert.equal(mejorJuego([]).suma, 0);
  assert.equal(esConga([o(4), o(5), o(6), o(7), o(10), o(11), o(12)]), true);
  assert.equal(esConga([o(4), o(5), o(6), o(7), o(10), o(11), b(12)]), false);
});

test('el comodín: uno por juego, tapa cualquier hueco y suelto cuesta caro', () => {
  assert.deepEqual(mejorJuego([e(4), J, e(6)]).juegos, [[e(4), J, e(6)]]);
  assert.deepEqual(mejorJuego([e(11), e(12), J]).juegos, [[J, e(11), e(12)]]);
  assert.deepEqual(mejorJuego([o(5), J, b(5), c(5)]).juegos, [[b(5), o(5), c(5), J]]);
  assert.equal(mejorJuego([o(5), J, K]).suma, 5 + 2 * COMODIN_SUELTO);
  assert.equal(mejorJuego([o(5), b(5), J, K, c(1), c(2)]).suma, 0);
  assert.equal(mejorJuego([J, o(1), b(7)]).suma, COMODIN_SUELTO + 8);
});

test('la conga con comodín no vale ni termina: se corta en cero y se sigue', () => {
  const mano = [o(1), o(2), o(3), J, o(5), o(6), o(7)];
  assert.equal(esConga(mano), false);
  const g = armada([[...mano, c(12)], FEA], [30, 0]);
  const sucesos = jugarConga(g, 0, { tipo: 'cortar', naipe: c(12) });
  assert.deepEqual(sucesos[0], { tipo: 'corta', silla: 0, conga: false });
  assert.deepEqual([g.puntos[0], g.gana, g.fase], [20, -1, 'muestra']);
});

test('cada mesa con lo suyo: meta, corte en cero y comodines', () => {
  const casi = [e(1), e(2), e(3), o(5), b(5), c(5), c(4), c(12)];
  assert.ok(jugadasDeConga(armada([casi, FEA]), 0).some((j) => j.tipo === 'cortar'));
  assert.ok(!jugadasDeConga(armada([casi, FEA], undefined, { corte: 0 }), 0).some((j) => j.tipo === 'cortar'));
  const g = armada([[e(1), e(2), e(3), e(4), o(5), b(5), c(5), c(12)], FEA], [0, 20], { corte: 0, hasta: 50 });
  jugarConga(g, 0, { tipo: 'cortar', naipe: c(12) });
  assert.deepEqual([g.fase, g.pendientes], ['reenganche', [1]]);
  assert.ok(validarConga(g));
  const todas = MESAS.map((q) => reglasConga(q.id));
  assert.deepEqual(reglasConga('pago'), { hasta: 100, corte: 5, comodines: 1 });
  for (const [k, valores] of [['hasta', [50, 100]], ['corte', [0, 5]], ['comodines', [1, 2]]] as const) for (const v of valores) assert.ok(todas.some((r) => r[k] === v), `${k} ${v}`);
});

test('una partida guardada antes de los comodines se termina de jugar', () => {
  const g = congaNueva({ sillas: 3, semilla: 4, comodines: 0 });
  const { corte: _c, comodines: _k, ...vieja } = structuredClone(g);
  assert.deepEqual(validarConga(vieja), g);
});

/** Prueba todas las formas: juegos válidos, disjuntos, y lo demás suelto. */
function bruta(cartas: Naipe[]): number {
  const esJuego = (l: Naipe[]): boolean => {
    if (l.length < 3) return false;
    const con = l.filter(esComodin).length;
    if (con > 1) return false;
    if (con) {
      const van = l.filter((x) => !esComodin(x));
      return Array.from({ length: 40 }, (_, i) => i).some((x) => !van.includes(x) && esJuego([...van, x]));
    }
    if (l.every((x) => lugarDe(x) === lugarDe(l[0]!))) return l.length <= 4;
    const o2 = [...l].sort((x, y) => x - y);
    return o2.every((x, i) => paloDe(x) === paloDe(o2[0]!) && (!i || x === o2[i - 1]! + 1));
  };
  let mejor = 999;
  const probar = (quedan: Naipe[], suma: number): void => {
    if (!quedan.length) { mejor = Math.min(mejor, suma); return; }
    const [primera, ...resto] = quedan;
    probar(resto, suma + valorDe(primera!));
    for (let m = 0; m < 1 << resto.length; m++) {
      const juego = [primera!, ...resto.filter((_, i) => m & (1 << i))];
      if (esJuego(juego)) probar(resto.filter((_, i) => !(m & (1 << i))), suma);
    }
  };
  probar(cartas, 0);
  return mejor;
}

test('mejorJuego contra la fuerza bruta', () => {
  let semilla = 3;
  for (let i = 0; i < 1500; i++) {
    let mazo: Naipe[];
    [mazo, semilla] = mezclar(semilla);
    // La mitad de las veces, cartas de pocos palos y números, para que haya juegos que se pisan.
    if (i % 2) mazo = mazo.filter((n) => paloDe(n) !== 'copa' && lugarDe(n) < 5);
    const cartas = [...COMODINES.slice(0, i % 3), ...mazo].slice(0, 1 + (i % 8));
    const r = mejorJuego(cartas);
    assert.equal(r.suma, bruta(cartas), cartas.join(','));
    assert.equal(r.suma, r.sueltas.reduce((t, n) => t + valorDe(n), 0));
    assert.deepEqual([...r.sueltas, ...r.juegos.flat()].sort((x, y) => x - y), [...cartas].sort((x, y) => x - y));
    for (const j of r.juegos) assert.equal(bruta(j), 0);
  }
});

test('levantar, tirar y no devolver lo que sacaste del pozo', () => {
  const g = congaNueva({ sillas: 3, hasta: 100, semilla: 11 });
  const s = aQuienConga(g);
  assert.deepEqual([g.manos.map((m) => m.length), g.pozo.length, g.mazo.length], [[7, 7, 7], 1, 19]);
  const antes = JSON.stringify(g);
  const arriba = g.pozo[0]!;
  assert.deepEqual(jugarConga(g, (s + 1) % 3, { tipo: 'levantar', de: 'mazo' }), []);
  assert.deepEqual(jugarConga(g, s, { tipo: 'tirar', naipe: g.manos[s]![0]! }), []);
  assert.deepEqual(jugarConga(g, s, { tipo: 'seguir' }), []);
  assert.equal(JSON.stringify(g), antes);
  assert.deepEqual(jugarConga(g, s, { tipo: 'levantar', de: 'pozo' }), [{ tipo: 'levanta', silla: s, de: 'pozo' }]);
  assert.deepEqual(g.levantadas[s], [arriba]);
  assert.deepEqual(jugarConga(g, s, { tipo: 'tirar', naipe: arriba }), []);
  const tirada = g.manos[s]![0]!;
  jugarConga(g, s, { tipo: 'tirar', naipe: tirada });
  assert.deepEqual([g.pozo.at(-1), g.tiradas[s], aQuienConga(g)], [tirada, [tirada], (s + 1) % 3]);
});

test('el mazo se rehace con el pozo menos la de arriba', () => {
  const g = congaNueva({ sillas: 2, hasta: 100, semilla: 5 });
  g.pozo.push(...g.mazo.splice(0));
  const arriba = g.pozo.at(-1)!;
  jugarConga(g, aQuienConga(g), { tipo: 'levantar', de: 'mazo' });
  assert.deepEqual(g.pozo, [arriba]);
  assert.equal(g.mazo.length, 25);
  assert.ok(validarConga(g));
});

test('cortar: con cinco o menos, con todo ligado resta diez y no baja de cero', () => {
  const g = armada([LIGADA, FEA], [4, 0]);
  const cortes = jugadasDeConga(g, 0).flatMap((j) => (j.tipo === 'cortar' ? [j.naipe] : []));
  assert.deepEqual(cortes, []);
  const h = armada([[e(1), e(2), e(3), o(5), b(5), c(5), c(4), c(12)], FEA], [30, 0]);
  assert.deepEqual(jugadasDeConga(h, 0).filter((j) => j.tipo === 'cortar'), [{ tipo: 'cortar', naipe: c(12) }]);
  const sucesos = jugarConga(h, 0, { tipo: 'cortar', naipe: c(12) });
  assert.deepEqual(sucesos.filter((x) => x.tipo === 'suma').map((x) => x.puntos), [4, mejorJuego(FEA).suma]);
  assert.equal(h.puntos[0], 34);
  for (const [antes, despues] of [[30, 20], [4, 0]]) {
    const t = armada([[e(1), e(2), e(3), e(4), o(5), b(5), c(5), c(12)], FEA], [antes!, 0]);
    jugarConga(t, 0, { tipo: 'cortar', naipe: c(12) });
    assert.equal(t.puntos[0], despues);
    assert.equal(t.fase, 'muestra');
    assert.equal(aQuienConga(t), 0);
    assert.deepEqual(jugarConga(t, 0, { tipo: 'seguir' }), [{ tipo: 'reparte', mano: 2 }]);
    assert.equal(t.turno, 1);
  }
});

test('la conga gana en el acto', () => {
  const g = armada([[o(1), o(2), o(3), o(4), o(5), o(6), o(7), c(12)], OTRA.map((n) => (n === o(2) ? b(2) : n === o(12) ? b(12) : n))], [99, 0]);
  const sucesos = jugarConga(g, 0, { tipo: 'cortar', naipe: c(12) });
  assert.deepEqual(sucesos.map((x) => x.tipo), ['corta', 'muestran', 'termino']);
  assert.deepEqual([g.gana, aQuienConga(g), jugadasDeConga(g, 0).length], [0, -1, 0]);
  assert.ok(validarConga(g));
});

const CORTA = [e(1), e(2), e(3), e(4), o(5), b(5), c(5), c(12)];
const cortar = (g: Conga): SucesoConga[] => jugarConga(g, 0, { tipo: 'cortar', naipe: c(12) });

test('a 100: reenganche una sola vez, con el más alto de los que siguen', () => {
  const g = armada([CORTA, FEA, OTRA], [40, 90, 60]);
  cortar(g);
  assert.deepEqual([g.fase, g.pendientes, aQuienConga(g)], ['reenganche', [1, 2], 1]);
  assert.ok(validarConga(g));
  assert.deepEqual(jugarConga(g, 1, { tipo: 'reenganchar', quiere: true }), [{ tipo: 'reengancha', silla: 1, con: 30 }]);
  assert.deepEqual(jugarConga(g, 2, { tipo: 'reenganchar', quiere: false }), [{ tipo: 'afuera', silla: 2 }]);
  assert.equal(g.fase, 'muestra');
  jugarConga(g, 0, { tipo: 'seguir' });
  assert.deepEqual(g.manos.map((m) => m.length), [7, 7, 0]);
  assert.ok(validarConga(g));

  const h = armada([CORTA, FEA], [40, 90]);
  h.enganchado[1] = true;
  assert.deepEqual(cortar(h).slice(-2), [{ tipo: 'afuera', silla: 1 }, { tipo: 'termino', gana: 0 }]);
  const i = armada([CORTA, FEA], [40, 90]);
  cortar(i);
  assert.deepEqual(jugarConga(i, 1, { tipo: 'reenganchar', quiere: false }).at(-1), { tipo: 'termino', gana: 0 });
  // Todos pasados juntos: gana el de menos.
  const j = armada([FEA.concat(c(12)), OTRA], [99, 90]);
  j.turnos = TOPE_TURNOS * 2 - 1;
  const sucesos = jugarConga(j, 0, { tipo: 'tirar', naipe: c(12) });
  assert.equal(sucesos.at(-1)!.tipo, 'termino');
  assert.equal(j.gana, 99 + mejorJuego(FEA).suma <= 90 + mejorJuego(OTRA).suma ? 0 : 1);
});

function invariantes(g: Conga): void {
  const todas = [...g.mazo, ...g.pozo, ...g.manos.flat()];
  assert.equal(todas.length, 40 + g.comodines);
  assert.equal(new Set(todas).size, 40 + g.comodines);
}

test('partidas al azar: terminan, sin repetir cartas, y lo guardado se abre igual', () => {
  let semilla = 99;
  let jugadas = 0;
  let porCorte = 0;
  for (let p = 0; p < 90; p++) {
    const g = congaNueva({ sillas: (2 + (p % 3)) as 2, semilla: p, hasta: p % 2 ? 50 : 100, corte: p % 5 ? 5 : 0, comodines: p % 4 > 1 ? 2 : 1 });
    const copia = structuredClone(g);
    const hechas: [number, JugadaConga][] = [];
    for (let n = 0; aQuienConga(g) >= 0; n++) {
      assert.ok(n < 20000, `no termina ${p}`);
      const s = aQuienConga(g);
      // Con tres de cada cuatro partidas juega el rival, para que se corte; el resto, cualquier cosa.
      let j: JugadaConga;
      if (p % 4) j = decideConga(g, s, maneraDe(0.6)).jugada;
      else {
        const l = jugadasDeConga(g, s);
        let r: number;
        [r, semilla] = tirar(semilla);
        j = l.find((x) => x.tipo === 'cortar') ?? l[Math.floor(r * l.length)]!;
      }
      assert.ok(jugarConga(g, s, j).length, JSON.stringify(j));
      hechas.push([s, j]);
      invariantes(g);
      if (n % 37 === 0 || g.fase !== 'tirar' && g.fase !== 'levantar') assert.deepEqual(validarConga(JSON.parse(JSON.stringify(g))), g);
      if (j.tipo === 'cortar') porCorte++;
    }
    jugadas += hechas.length;
    for (const [s, j] of hechas) jugarConga(copia, s, j);
    assert.deepEqual(copia, g);
  }
  assert.ok(jugadas > 5000 && porCorte > 100, `${jugadas} ${porCorte}`);
});

test('validar no confía en nada', () => {
  const g = congaNueva({ sillas: 4, hasta: 100, semilla: 1 });
  assert.deepEqual(validarConga(g), g);
  for (const basura of [null, undefined, 3, 'conga', [], {}, { sillas: 4 }, JSON.parse('{"__proto__":{"sillas":2}}')]) assert.equal(validarConga(basura), null);
  const malos: unknown[] = [undefined, null, -5, 1.5, 1e12, NaN, 'x', [], {}, [99], [[1, 1]], true];
  for (const k of Object.keys(g)) {
    for (const v of malos) {
      // Sin estas dos se lee como una partida de antes, que tiene menos cartas o el mismo corte.
      if (v === undefined && (k === 'corte' || k === 'comodines')) continue;
      const roto = { ...structuredClone(g), [k]: v };
      const r = validarConga(roto);
      if (r) assert.deepEqual(r, roto, `${k}=${JSON.stringify(v)}`);
    }
  }
  const repetida = structuredClone(g);
  repetida.mazo[0] = repetida.pozo[0]!;
  assert.equal(validarConga(repetida), null);
  const larga = structuredClone(g);
  larga.manos[0]!.push(larga.mazo.pop()!);
  assert.equal(validarConga(larga), null);
  assert.equal(validarConga({ ...g, fase: 'termino' }), null);
  assert.equal(validarConga({ ...g, fase: 'reenganche', pendientes: [0] }), null);
  assert.equal(validarConga({ ...g, tomada: g.manos[0]![0] }), null);
});

test('el rival no mira lo que no puede ver, contesta rápido y habla con la fuente del juego', () => {
  let peor = 0;
  let total = 0;
  let van = 0;
  const frases = new Set<string>();
  for (let p = 0; p < 12; p++) {
    const g = congaNueva({ sillas: (2 + (p % 3)) as 2, semilla: 500 + p, comodines: p % 2 ? 1 : 2 });
    for (let n = 0; aQuienConga(g) >= 0; n++) {
      const s = aQuienConga(g);
      const manera = maneraDe((p % 5) / 4);
      const antes = performance.now();
      const d = decideConga(g, s, manera);
      const tardo = performance.now() - antes;
      peor = Math.max(peor, tardo);
      total += tardo;
      van++;
      // Se barajan las ajenas y el mazo, sin tocar lo que se vio.
      const otra = structuredClone(g);
      const vistas = new Set(otra.levantadas.flat());
      let [ocultas] = mezclar(n + 1, [...otra.mazo, ...otra.manos.flatMap((m, i) => (i === s ? [] : m.filter((x) => !vistas.has(x))))]);
      otra.manos = otra.manos.map((m, i) => (i === s ? m : m.map((x) => (vistas.has(x) ? x : ocultas.pop()!))));
      otra.mazo = ocultas;
      invariantes(otra);
      assert.deepEqual(decideConga(otra, s, manera), d);
      frases.add(d.frase);
      assert.ok(jugarConga(g, s, d.jugada).length);
    }
  }
  for (const f of frases) { assert.match(f, PERMITIDOS); assert.ok(f.length <= 60, f); }
  assert.ok(frases.size > 15, `${frases.size}`);
  // El promedio es el que importa; un pico suelto puede ser la máquina ocupada.
  assert.ok(total / van < 5 && peor < 100, `${total / van} ${peor}`);
});

test('el que juega bien le gana al que juega mal', () => {
  let gano = 0;
  const partidas = 200;
  for (let p = 0; p < partidas; p++) {
    const g = congaNueva({ sillas: 2, semilla: 9000 + p, comodines: p % 4 > 1 ? 2 : 1 });
    const bueno = p % 2;
    while (aQuienConga(g) >= 0) {
      const s = aQuienConga(g);
      jugarConga(g, s, decideConga(g, s, maneraDe(s === bueno ? 0.9 : 0.1)).jugada);
    }
    if (g.gana === bueno) gano++;
  }
  assert.ok(gano / partidas > 0.58, `${gano}/${partidas}`);
});
