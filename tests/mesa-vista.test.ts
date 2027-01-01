/** La pantalla de juego: nada se pisa en ninguna medida, toda jugada se puede elegir y todo lo que pasa se cuenta con letras que hay. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { envolver, seTocan, type Rect } from '../src/escenas/logica.ts';
import { CARTA, CHICA, anBotones, apilar, medirMesa, repartirMano } from '../src/escenas/mesa-medidas.ts';
import { botones, contar, jugadaDeCarta, manoDe, queDecidir, type Modo } from '../src/escenas/mesa-textos.ts';
import { jugadasDeConga } from '../src/sim/conga.ts';
import { MESA_PAGO } from '../src/sim/mapa.ts';
import { sucesosMesa, turnoDe } from '../src/sim/mesa.ts';
import { pedir } from '../src/sim/mundo.ts';
import { conocido, presentes } from '../src/sim/parroquia.ts';
import { jugadasDeTaba } from '../src/sim/taba.ts';
import { jugadasDe } from '../src/sim/truco.ts';
import type { Mesa, Mundo } from '../src/sim/tipos.ts';
import type { JugadaConga, JugadaTaba, JugadaTruco } from '../src/sim/tipos-juegos.ts';
import { nuevo, poner } from './util.ts';

type Jugada = JugadaTruco | JugadaConga | JugadaTaba;
const medirTexto = (s: string): number => s.length * 6 - 1;
const PANTALLAS = [[320, 200], [342, 192], [384, 216], [427, 240], [480, 270], [270, 480], [271, 601]] as const;
const MESAS = [['truco', 2], ['truco', 4], ['truco', 6], ['conga', 2], ['conga', 3], ['conga', 4], ['taba', 2], ['taba', 3], ['taba', 4]] as const;

test('en ninguna pantalla se pisa nada, y todo queda adentro', () => {
  for (const [an, al] of PANTALLAS) for (const [juego, sillas] of MESAS) {
    const k = medirMesa(an, al, juego, sillas);
    const donde = `${juego} de ${sillas} en ${an}x${al}`;
    const fila = (f: { x: number; y: number; paso: number }, n: number): Rect => ({ x: f.x, y: f.y, an: f.paso * (n - 1) + CHICA.an, al: CHICA.al });
    const cosas: [string, Rect][] = [['nota', { ...k.nota, al: 22 }]];
    for (const a of k.asientos) {
      cosas.push([`retrato ${a.silla}`, a.retrato], [`nombre ${a.silla}`, { ...a.nombre, y: a.nombre.y + 2, al: 9 }]);
      if (juego !== 'taba') cosas.push([`jugadas ${a.silla}`, fila(a.jugadas, juego === 'conga' ? 7 : 3)]);
    }
    if (juego === 'taba') cosas.push(['cancha', k.cancha], ['pulso', k.pulso]);
    else cosas.push(['mazo', k.mazo], ['pozo', k.pozo], ['mano', k.mano]);
    if (juego === 'truco') cosas.push(['tantos', k.tantos], ['mías', fila(k.mias, 3)]);
    for (const [n, r] of cosas) assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.an <= k.pano.an && r.y + r.al <= k.pano.al, `${n} se sale: ${donde}`);
    cosas.forEach(([n, a], i) => { for (const [o, b] of cosas.slice(i + 1)) assert.ok(!seTocan(a, b), `${n} pisa ${o}: ${donde}`); });
    assert.ok(k.globo.al >= 20, `sin lugar para hablar: ${donde}`);
    for (const n of juego === 'conga' ? [7, 8] : [1, 2, 3]) {
      const rs = repartirMano(k.mano, n);
      assert.ok(rs[0]!.x >= k.mano.x && rs.at(-1)!.x + CARTA.an <= k.mano.x + k.mano.an, `mano de ${n}: ${donde}`);
      assert.ok(n === 1 || rs[1]!.x - rs[0]!.x >= 12, `mano de ${n} muy encimada: ${donde}`);
    }
  }
});

/** Un mundo con esa mesa armada, el primer día en que haya bastante gente. */
function sentada(semilla: number, juego: (typeof MESAS)[number][0], sillas: number): Mundo | null {
  for (let dia = 0; dia < 60; dia++) {
    const q = nuevo(semilla);
    q.minuto = dia * 1440 + 18 * 60;
    q.clima = 'despejado';
    q.jugador.plata = 400;
    poner(q, { x: MESA_PAGO.x, y: MESA_PAGO.y + 20 });
    const ids = presentes(q, 'pago').map((x) => x.quien.id);
    for (const id of ids) conocido(q, id).plata = 200;
    if (ids.length >= sillas - 1 && pedir(q, { tipo: 'sentarse', juego, con: ids.slice(0, sillas - 1), apuesta: { clase: 'plata', cuanto: 5 } })) return q;
  }
  return null;
}
test('partidas enteras: toda jugada tiene su botón o su carta, y todo entra', () => {
  const LETRAS = /^[\p{L}\p{N} .,;:¡!¿?«»…'+\-·()]*$/u;
  let azar = 11;
  const elige = (n: number): number => { azar = (Math.imul(azar, 1103515245) + 12345) >>> 0; return (azar >>> 8) % n; };
  const vistos = new Set<string>();
  const revisar = (m: Mundo, modo: Modo): void => {
    const bs = botones(m, modo);
    assert.equal(new Set(bs.map((b) => b.id)).size, bs.length, 'botones repetidos');
    for (const b of bs) assert.ok(LETRAS.test(b.rotulo) && medirTexto(b.rotulo) <= anBotones(320) - 8, `no entra: ${b.rotulo}`);
    for (const [an, al] of PANTALLAS) assert.ok(apilar(an, al, bs.length, 18).every((r) => r.y >= 0 && r.al >= 13), `${bs.length} botones en ${an}x${al}`);
    const { nota } = medirMesa(320, 200, m.mesa!.juego, m.mesa!.sillas.length);
    const dicho = queDecidir(m.mesa!, modo);
    assert.ok(LETRAS.test(dicho), dicho);
    vistos.add(`${m.mesa!.juego}|${dicho.replace(/\d+/g, 'N')}`);
    assert.ok(nota.an > 60);
  };
  for (const [juego, sillas] of MESAS) for (let vez = 0; vez < 3; vez++) {
    const m = sentada(vez + 1, juego, sillas);
    assert.ok(m, `nadie para ${juego} de ${sillas}`);
    for (let paso = 0; paso < 260 && m.mesa && !m.mesa.fin; paso++) {
      const q: Mesa = m.mesa;
      for (const s of sucesosMesa(m).splice(0)) {
        const e = contar(q, s, -1);
        for (const t of [e.globo?.texto, e.gesto?.texto, e.nota]) if (t !== undefined) assert.ok(LETRAS.test(t) && !/undefined|NaN/.test(t), `${JSON.stringify(s)}: ${t}`);
        assert.ok(e.ms >= 0 && (!e.globo || envolver(e.globo.texto, 158, medirTexto).length <= 3), e.globo?.texto);
      }
      if (turnoDe(q) !== 0) { assert.ok(pedir(m, { tipo: 'turno' }), `se trabó ${juego} de ${sillas}`); continue; }
      const js: Jugada[] = q.juego === 'truco' ? jugadasDe(q.partida, 0) : q.juego === 'conga' ? jugadasDeConga(q.partida, 0) : jugadasDeTaba(q.partida, 0);
      assert.ok(js.length, 'le toca y no puede nada');
      const ofrece: string[] = (['juego', 'senas', 'cortar'] as const).flatMap((modo) => [...botones(m, modo).map((b) => b.jugada), ...manoDe(q).map((n) => jugadaDeCarta(q, n, modo))]).map((j) => JSON.stringify(j));
      for (const j of js) assert.ok(j.tipo === 'tirar' && !('naipe' in j) ? botones(m, 'juego').some((b) => b.id === 'tirar') : ofrece.includes(JSON.stringify(j)), `sin botón: ${JSON.stringify(j)}`);
      for (const modo of ['juego', 'senas', 'irse', 'cortar'] as const) revisar(m, modo);
      assert.ok(pedir(m, { tipo: 'jugada', jugada: js[elige(js.length)]! }) || q.juego === 'taba');
    }
    if (m.mesa?.fin) assert.deepEqual(botones(m, 'juego').map((b) => b.id), ['otra', 'irse']);
  }
  assert.ok(vistos.size > 20, `${vistos.size} situaciones`);
});
