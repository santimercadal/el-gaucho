/** Etapa 14: la deuda vencida se va sabiendo, te la dicen, y se apaga al pagar. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { saludo, respuesta } from '../src/sim/charla.ts';
import { respuestaDe, saludoDe } from '../src/sim/charla-pais.ts';
import { apuro, credito, deber } from '../src/sim/deudas.ts';
import { hacerCruce } from '../src/sim/cruces.ts';
import { aTexto } from '../src/sim/guardado.ts';
import { MESA_PAGO, PUESTOS } from '../src/sim/mapa.ts';
import { noPagaElJuego } from '../src/sim/mesa.ts';
import { avanzar, pedir } from '../src/sim/mundo.ts';
import { FIADO, VOZ } from '../src/sim/numeros-pulperia.ts';
import { SITIOS, elSitio } from '../src/sim/sitios.ts';
import { MINUTOS_DIA } from '../src/sim/tiempo.ts';
import type { Mundo } from '../src/sim/tipos.ts';
import { alcance, aQuien, deudaSabida, gritoCruce, seSabe, vence } from '../src/sim/voces.ts';
import { QUIETO, despejar, nuevo, poner } from './util.ts';

const TRINIDAD = elSitio('trinidad')!;
const COLONIA = elSitio('colonia')!;
const TOLDOS = SITIOS.find((s) => s.clase === 'toldos')!;
/** Le debe 20 al pulpero del pago y ya se atrasó; hace "dias" que corre la voz. Son las diez de la mañana. */
function debiendo(dias: number, cuanto = 20, clase: 'fiado' | 'juego' = 'fiado', con = 'pulpero'): Mundo {
  const m = nuevo();
  despejar(m);
  m.clima = 'despejado';
  m.minuto = 10 * 60;
  deber(m, con, cuanto, clase);
  m.minuto = vence(m.deudas[0]!) + dias * MINUTOS_DIA;
  return m;
}
/** Corre unos segundos y junta lo que gritan. Quieto y sin necesidades. */
function gritos(m: Mundo, segundos = 3): string[] {
  const salen: string[] = [];
  for (let i = 0; i < segundos * 20; i++) {
    Object.assign(m.jugador.cuerpo, { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 });
    m.cobrador = null;
    for (const a of avanzar(m, QUIETO, 0.05)) if (a.tipo === 'grito') salen.push(a.texto);
  }
  return salen;
}

test('la voz sale justo cuando la deuda se atrasa, también con plazo y en el juego', () => {
  for (const clase of ['fiado', 'juego'] as const) for (const plazo of [0, 700, 5000]) {
    const m = nuevo();
    m.minuto = 500;
    deber(m, 'pulpero', 10, clase);
    const d = m.deudas[0]!;
    d.plazo = plazo;
    for (m.minuto = 500; m.minuto < 9000; m.minuto += 10) assert.equal(alcance(m, d) > 0, apuro(m, d) > 0, `${clase} ${plazo} ${m.minuto}`);
  }
});

test('corre de a poco, más lejos cuanto más se debe, y más rápido si dijiste que no', () => {
  const m = debiendo(0);
  const d = m.deudas[0]!;
  assert.ok(seSabe(m, d, PUESTOS.chacarera), 'en el pago, enseguida');
  assert.ok(!seSabe(m, d, TRINIDAD.pos), 'en Trinidad, todavía no');
  m.minuto += MINUTOS_DIA;
  const lento = alcance(m, d);
  assert.ok(seSabe(m, d, TRINIDAD.pos), 'al otro día, sí');
  d.niega = true;
  assert.ok(alcance(m, d) > lento);
  delete d.niega;
  m.minuto += 300 * MINUTOS_DIA;
  assert.equal(alcance(m, d), VOZ.pago + 20 * VOZ.porReal);
  assert.ok(!seSabe(m, d, elSitio('maldonado')!.pos), 'veinte reales no llegan a Maldonado');
  d.cuanto = 100;
  assert.ok(seSabe(m, d, elSitio('maldonado')!.pos), 'cien, sí');
  // Quien anda de pueblo en pueblo la lleva a donde va.
  const q = debiendo(0, 5, 'juego', 'rosario');
  assert.ok(seSabe(q, q.deudas[0]!, elSitio('maldonado')!.pos));
});

test('donde se sabe no te fían ni se sientan; adonde no llegó, sí; al que le debés, en ningún lado', () => {
  const m = debiendo(0, 20, 'juego', 'cosme');
  poner(m, MESA_PAGO);
  assert.equal(credito(m, 'zurdo'), 0);
  assert.ok(noPagaElJuego(m));
  poner(m, TRINIDAD.pos);
  assert.ok(credito(m, 'trinidad:0') >= 0);
  assert.equal(noPagaElJuego(m), false);
  const pulpero = `trinidad:${TRINIDAD.gente.findIndex((g) => g.oficio === 'pulpero')}`;
  assert.ok(credito(m, pulpero) > 0);
  assert.equal(credito(m, 'cosme'), 0);
  m.minuto += 2 * MINUTOS_DIA;
  assert.equal(credito(m, pulpero), 0);
});

test('en el pago te lo gritan al pasar: cada cual una vez por día, y se callan al pagar', () => {
  let oidos = 0;
  const frases = new Set<string>();
  for (let dia = 1; dia <= 30; dia++) {
    const m = debiendo(dia);
    poner(m, { x: PUESTOS.paisano.x - 30, y: PUESTOS.paisano.y + 20 });
    const g = gritos(m);
    assert.ok(g.length <= 1, 'uno por vez');
    oidos += g.length;
    g.forEach((t) => frases.add(t));
    // Con la cuenta saldada, nadie dice nada.
    const n = debiendo(dia);
    poner(n, { x: PUESTOS.paisano.x - 30, y: PUESTOS.paisano.y + 20 });
    n.jugador.plata = 20;
    assert.ok(pedir(n, { tipo: 'pagarDeuda', con: 'pulpero', que: 'plata' }));
    assert.deepEqual(n.deudas, []);
    assert.deepEqual(gritos(n), []);
  }
  assert.ok(oidos >= 10 && oidos <= 29, `se oyó ${oidos} días de 30`);
  assert.ok(frases.size >= 3);
  for (const f of frases) assert.doesNotMatch(f, /[{}]/);
  // Quieto todo el día al lado de los mismos: nadie lo repite.
  const m = debiendo(3);
  poner(m, { x: PUESTOS.paisano.x - 30, y: PUESTOS.paisano.y + 20 });
  assert.ok(gritos(m, 200).length <= 9);
});

test('durmiendo o sin atrasarse no te grita nadie', () => {
  for (let dia = 1; dia <= 12; dia++) {
    const m = debiendo(dia);
    poner(m, { x: PUESTOS.paisano.x - 30, y: PUESTOS.paisano.y + 20 });
    m.deudas[0]!.desde = m.minuto - FIADO.atrasa + 200;
    assert.deepEqual(gritos(m), []);
    const n = debiendo(dia);
    poner(n, { x: PUESTOS.paisano.x - 30, y: PUESTOS.paisano.y + 20 });
    n.jugador.durmiendo = true;
    n.jugador.cuerpo.sueno = 10;
    const salen: string[] = [];
    for (let i = 0; i < 10; i++) for (const a of avanzar(n, QUIETO, 0.05)) if (a.tipo === 'grito') salen.push(a.texto);
    assert.deepEqual(salen, []);
  }
});

test('en el pueblo lo gritan y lo dicen; el soldado y los toldos, no', () => {
  let gritan = 0, dicen = 0, charlas = 0;
  for (let dia = 40; dia < 60; dia++) {
    const m = debiendo(dia, 200);
    poner(m, { x: COLONIA.pos.x, y: COLONIA.pos.y + 30 });
    avanzar(m, QUIETO, 0.05);
    assert.deepEqual(['cura', 'soldado', 'vecina'].filter((o) => !m.gente.some((g) => g.oficio === o)), []);
    for (const g of m.gente.filter((q) => q.sitio === 'colonia')) {
      const s = saludoDe(m, g.quien);
      assert.doesNotMatch(s, /[{}]/);
      const habla = /deb[eé]|deuda|Padrenuestro/.test(s);
      const cuenta = respuestaDe(m, g.quien, 'noticias').join(' ');
      if (g.oficio === 'soldado') { assert.ok(!habla); continue; }
      charlas++;
      if (habla) dicen++;
      assert.match(cuenta, /le debés 200 reales a Mosquera/);
      const sin = { ...m, deudas: [] };
      assert.doesNotMatch(respuestaDe(sin, g.quien, 'noticias').join(' ') + saludoDe(sin, g.quien), /le debés|deuda/);
      // Uno por uno, sin nadie más alrededor.
      const n = debiendo(dia, 200);
      poner(n, { x: g.pos.x, y: g.pos.y + 24 });
      avanzar(n, QUIETO, 0);
      const salen = gritos(n);
      assert.ok(salen.length <= 1);
      gritan += salen.length;
    }
  }
  assert.ok(gritan >= charlas * 0.2, `gritos: ${gritan} de ${charlas}`);
  assert.ok(dicen >= charlas * 0.25 && dicen <= charlas * 0.6, `dichos: ${dicen} de ${charlas}`);
  // Los toldos quedan fuera de la libreta, por más que la voz llegue.
  const m = debiendo(400, 900);
  const g = { quien: 'x:0', sitio: TOLDOS.id, oficio: 'cacique' as const, nombre: 'X', aspecto: m.aspecto, pos: { ...TRINIDAD.pos }, mirada: m.jugador.mirada };
  m.gente = [g];
  assert.ok(deudaSabida(m, g.pos));
  assert.doesNotMatch(saludoDe(m, 'x:0'), /deb/);
});

test('el paisano lo cuenta, los vecinos lo nombran, y quien te quiere te avisa de otra manera', () => {
  const m = debiendo(2, 7, 'juego', 'zurdo');
  assert.match(respuesta(m, 'paisano', 'paisano-rumores').join(' '), /le debés 7 reales al Zurdo Funes/);
  m.deudas[0]!.niega = true;
  assert.match(respuesta(m, 'paisano', 'paisano-rumores').join(' '), /dijiste que no pagabas/);
  assert.equal(aQuien('gervasia'), 'a Ña Gervasia');
  let nombran = 0, amigo = 0;
  for (let dia = 1; dia <= 30; dia++) {
    const q = debiendo(dia);
    if (/debés|deuda/.test(saludo(q, 'chacarera'))) nombran++;
    q.trato.chacarera = 60;
    if (/No me hagas quedar mal|se metieran en lo suyo/.test(saludo(q, 'chacarera'))) amigo++;
    // Mosquera es a quien se le debe: a esta altura no habla de otra cosa.
    assert.match(saludo(q, 'pulpero'), /20 reales|Traés lo mío|hablar de la deuda/);
  }
  assert.ok(nombran >= 6 && nombran <= 20 && amigo === nombran, `${nombran} ${amigo}`);
});

test('en el camino también: troperos, chasques y mercachifles; las partidas van a lo suyo', () => {
  let gritan = 0;
  for (let dia = 2; dia < 32; dia++) {
    const m = debiendo(dia);
    poner(m, { x: MESA_PAGO.x + 5000, y: MESA_PAGO.y });
    m.cruce = null;
    const c = hacerCruce(m, 'tropero', { x: m.jugador.pos.x + 40, y: m.jugador.pos.y })!;
    const dice = gritoCruce(m, c);
    if (dice) { gritan++; assert.doesNotMatch(dice, /[{}]/); }
    assert.equal(gritos(m).includes(dice ?? ''), !!dice, 'sale una vez, al llegar');
    c.clase = 'partida';
    assert.equal(gritoCruce(m, c), null);
    c.clase = 'tropero';
    m.deudas = [];
    assert.equal(gritoCruce(m, c), null);
  }
  assert.ok(gritan >= 10 && gritan < 30, String(gritan));
});

test('no gasta azar ni se guarda: la partida sigue igual, con voces o sin ellas', () => {
  const m = debiendo(3);
  poner(m, { x: PUESTOS.paisano.x - 30, y: PUESTOS.paisano.y + 20 });
  const n = debiendo(3);
  poner(n, m.jugador.pos);
  const grita = VOZ.grita;
  try {
    VOZ.grita = 1;
    assert.ok(gritos(m, 10).length > 0);
    VOZ.grita = 0;
    assert.equal(gritos(n, 10).length, 0);
  } finally { VOZ.grita = grita; }
  assert.equal(aTexto(m), aTexto(n));
});
