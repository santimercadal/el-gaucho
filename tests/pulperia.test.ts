/** La pulpería: la parroquia, los tragos, la libreta, las piñas, la mesa, el guardado y la herencia. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sumarCaballo, montado } from '../src/sim/caballos.ts';
import { decideConga } from '../src/sim/conga-rival.ts';
import { anotarQueDebe, apuro, credito, deber } from '../src/sim/deudas.ts';
import { validarMundo } from '../src/sim/guardado.ts';
import { EMBARAZO } from '../src/sim/numeros-familia.ts';
import { INICIO, MESA_PAGO, type Punto } from '../src/sim/mapa.ts';
import { turnoDe } from '../src/sim/mesa.ts';
import { accionPosible, avanzar, heredar, pasarMinutos, pedir } from '../src/sim/mundo.ts';
import { FIADO, MESA, MONA, PINAS, TRAGO } from '../src/sim/numeros-pulperia.ts';
import { MESAS, PARROQUIANOS, conocido, elParroquiano, presentes } from '../src/sim/parroquia.ts';
import { empezarPinas, golpear, volteado } from '../src/sim/pinas.ts';
import { SITIOS, abierto, elSitio } from '../src/sim/sitios.ts';
import { decideTaba } from '../src/sim/taba.ts';
import { MINUTOS_DIA, fechaDe } from '../src/sim/tiempo.ts';
import type { Manera } from '../src/sim/tipos-juegos.ts';
import { GOLPES, type Apuesta, type Golpe, type Mesa, type Mundo } from '../src/sim/tipos.ts';
import { decideTruco } from '../src/sim/truco-rival.ts';
import { choque, lugarLibre } from '../src/sim/vivo.ts';
import { anioDelMapa } from '../src/sim/zonas.ts';
import { QUIETO, despejar, nuevo, poner } from './util.ts';

const A_LA_MESA: Punto = { x: MESA_PAGO.x, y: MESA_PAGO.y + 26 };
const CAMPO: Punto = { x: 1656, y: 1284 };
const JUGADOR: Manera = { miente: 0.3, quiere: 0.5, juega: 0.8, gestos: 0, trampa: 0 };

const mundo = (semilla = 1): Mundo => {
  const m = nuevo(semilla);
  despejar(m);
  m.vacas = [];
  return m;
};
const hora = (m: Mundo, dia: number, h: number): void => { m.minuto = dia * MINUTOS_DIA + h * 60; };
const bien = (m: Mundo): void => { m.jugador.cuerpo = { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 }; };
const paso = (m: Mundo): void => { avanzar(m, QUIETO, 0.05); };
/** En lo de Mosquera, al lado de la mesa, a las seis de la tarde. */
function enLaMesa(semilla = 1, dia = 0): Mundo {
  const m = mundo(semilla);
  hora(m, dia, 18);
  poner(m, A_LA_MESA);
  paso(m);
  return m;
}
/** Un día en que haya por lo menos tantos sentados. */
function conGente(semilla: number, cuantos: number, h = 18): { m: Mundo; ids: string[] } {
  for (let dia = 0; dia < 200; dia++) {
    const m = mundo(semilla);
    hora(m, dia, h);
    poner(m, A_LA_MESA);
    paso(m);
    const ids = presentes(m, 'pago').map((q) => q.quien.id);
    if (ids.length >= cuantos) return { m, ids: ids.slice(0, cuantos) };
  }
  throw new Error(`nunca hay ${cuantos}`);
}
type Opc = { juego?: Mesa['juego']; rivales?: number; apuesta?: Apuesta; semilla?: number; plata?: number };
function sentado(o: Opc = {}): Mundo {
  const { m, ids } = conGente(o.semilla ?? 1, o.rivales ?? 1);
  m.jugador.plata = o.plata ?? 200;
  for (const id of ids) conocido(m, id).plata = 100;
  assert.ok(pedir(m, { tipo: 'sentarse', juego: o.juego ?? 'truco', con: ids, apuesta: o.apuesta ?? { clase: 'plata', cuanto: 5 } }), 'no se pudo sentar');
  return m;
}
/** Toda la plata que anda dando vueltas: la tuya, la de ellos y la que está arriba de la mesa. */
function total(m: Mundo): number {
  const q = m.mesa;
  const arriba = q && !q.fin ? q.pozo + (q.juego !== 'taba' && q.apuesta.clase === 'plata' ? q.vale : 0) : 0;
  return m.jugador.plata + PARROQUIANOS.reduce((s, p) => s + conocido(m, p.id).plata, 0) + arriba;
}
/** Juega quien sigue; la silla 0 la mueve un rival automático. */
function unPaso(m: Mundo): void {
  const q = m.mesa!;
  if (turnoDe(q) !== 0) { assert.ok(pedir(m, { tipo: 'turno' }), 'el rival no jugó'); return; }
  const d = q.juego === 'truco' ? decideTruco(q.partida, 0, JUGADOR) : q.juego === 'conga' ? decideConga(q.partida, 0, JUGADOR) : decideTaba(q.partida, 0, JUGADOR);
  if (pedir(m, { tipo: 'jugada', jugada: d.jugada })) return;
  assert.equal(d.jugada.tipo, 'reenganchar', `jugada rechazada ${JSON.stringify(d.jugada)}`);
  assert.ok(pedir(m, { tipo: 'jugada', jugada: { tipo: 'reenganchar', quiere: false } }));
}
/** Juega hasta el final, con el reloj quieto para que el día no reparta plata nueva. */
function jugarTodo(m: Mundo, cada?: () => void, tope = 6000): void {
  const t = m.minuto;
  for (let i = 0; i < tope && m.mesa && !m.mesa.fin; i++) {
    unPaso(m);
    m.minuto = t;
    bien(m);
    m.jugador.durmiendo = false;
    cada?.();
  }
}

// ---------- Parroquia ----------
const PUEBLOS = MESAS.filter((q) => q.id !== 'pago');

test('parroquia: de 10 a 22 hay gente en el pago; de noche y con tormenta, nadie', () => {
  const m = mundo();
  for (let dia = 0; dia < 400; dia++) {
    for (let h = 0; h < 24; h++) {
      hora(m, dia, h);
      const n = presentes(m, 'pago').length;
      if (h >= 10 && h < 22) assert.ok(n >= 1, `día ${dia} hora ${h}`);
      else assert.equal(n, 0, `día ${dia} hora ${h}`);
    }
    hora(m, dia, 15);
    m.clima = 'tormenta';
    for (const q of MESAS) assert.equal(presentes(m, q.id).length, 0);
    m.clima = 'despejado';
  }
});

test('parroquia: nadie está en dos lugares el mismo día, esté quien juega donde esté', () => {
  const m = mundo();
  for (let dia = 0; dia < 240; dia++) {
    for (const donde of [A_LA_MESA, PUEBLOS[dia % PUEBLOS.length]!.pos]) {
      poner(m, donde);
      const visto = new Map<string, string>();
      for (const h of [10, 16, 17, 21]) {
        hora(m, dia, h);
        for (const q of MESAS) for (const s of presentes(m, q.id)) {
          assert.equal(visto.get(s.quien.id) ?? q.id, q.id, `día ${dia}: ${s.quien.id} en ${visto.get(s.quien.id)} y en ${q.id}`);
          visto.set(s.quien.id, q.id);
        }
      }
    }
  }
});

test('parroquia: en el pueblo donde andás suele haber con quién jugar', () => {
  const m = mundo();
  const s = PUEBLOS.find((q) => q.id === 'canelones')!;
  poner(m, s.pos);
  let hay = 0;
  for (let dia = 0; dia < 200; dia++) { hora(m, dia, 18); if (presentes(m, s.id).length) hay++; }
  assert.ok(hay > 150, `${hay} de 200`);
});

/** ¿Se llega caminando? Búsqueda por cuadrícula sobre lo que se puede pisar. */
function llega(m: Mundo, desde: Punto, hasta: Punto, radio: number): boolean {
  const libre = choque(m);
  const P = 6, LADO = 160;
  const ini = lugarLibre(desde, libre);
  const vistos = new Set<number>([0]);
  const cola: [number, number][] = [[0, 0]];
  const meta = (x: number, y: number): number => Math.hypot(ini.x + x * P - hasta.x, ini.y + y * P - hasta.y);
  while (cola.length) {
    // La más prometedora primero, sin ordenar toda la cola.
    let k = cola.length - 1;
    for (let i = Math.max(0, cola.length - 24); i < cola.length; i++) if (meta(...cola[i]!) < meta(...cola[k]!)) k = i;
    const [x, y] = cola.splice(k, 1)[0]!;
    if (meta(x, y) <= radio) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const a = x + dx, b = y + dy, id = a * 1000 + b;
      if (Math.abs(a) > LADO || Math.abs(b) > LADO || vistos.has(id)) continue;
      vistos.add(id);
      if (libre(ini.x + a * P, ini.y + b * P)) cola.push([a, b]);
    }
  }
  return false;
}

test('parroquia: los lugares alrededor de cada mesa se pisan y a la mesa se llega caminando', () => {
  const m = mundo();
  // Con todos los pueblos que alguna vez hubo, cada uno en un año en que esté abierto.
  for (const q of MESAS) {
    const s = q.id === 'pago' ? null : elSitio(q.id)!;
    const anio = s ? Math.max(s.desde, 1797) : 1797;
    hora(m, (anio - 1797) * 12 + 2, 18);
    assert.ok(!s || abierto(s, fechaDe(m.minuto).anio), q.id);
    anioDelMapa(fechaDe(m.minuto).anio);
    poner(m, q.pos);
    let sillas = 0;
    for (let d = 0; d < 40 && sillas < 6; d++, m.minuto += MINUTOS_DIA) {
      const van = presentes(m, q.id);
      sillas = Math.max(sillas, van.length);
      for (const p of van) assert.ok(choque(m)(p.pos.x, p.pos.y), `${q.id}: ${p.quien.id} metido adentro de algo (${p.pos.x - q.pos.x}, ${p.pos.y - q.pos.y})`);
    }
    assert.ok(llega(m, s ? s.pos : INICIO, q.pos, MESA.radio), `no se llega a la mesa de ${q.id}`);
  }
  anioDelMapa(1797);
});

test('parroquia: todo pueblo tiene su pulpería y su mesa, a mano una de la otra', () => {
  for (const s of SITIOS) {
    if (s.clase !== 'pueblo') continue;
    const mesa = MESAS.find((q) => q.id === s.id), casa = s.objetos.find((o) => o.tipo === 'pulperia');
    assert.ok(mesa && casa, s.id);
    const lejos = Math.hypot(mesa.pos.x - casa.x, mesa.pos.y - casa.y);
    assert.ok(lejos > 80 && lejos < 260, `${s.id} ${Math.round(lejos)}`);
    const pulpero = s.gente.find((g) => g.oficio === 'pulpero')!;
    assert.ok(Math.hypot(s.pos.x + pulpero.dx - casa.x, s.pos.y + pulpero.dy - casa.y) < 20, s.id);
  }
});

// ---------- Tragos ----------
test('tragos: precio, fiado, lo que se sirve cada año y en cada lugar, y dormido no se toma', () => {
  const m = enLaMesa();
  assert.equal(pedir(m, { tipo: 'trago', que: 'cana', fiado: false }), false, 'sin un real');
  m.jugador.plata = 10;
  assert.ok(pedir(m, { tipo: 'trago', que: 'cana', fiado: false }));
  assert.equal(m.jugador.plata, 10 - TRAGO.cana.precio);
  assert.equal(m.jugador.males.borracho! > 0, true);
  assert.equal(pedir(m, { tipo: 'trago', que: 'ginebra', fiado: false }), false, 'en 1797 no hay');
  assert.equal(pedir(m, { tipo: 'trago', que: 'cerveza', fiado: false }), false);
  assert.ok(pedir(m, { tipo: 'trago', que: 'vino', fiado: true }));
  assert.deepEqual(m.deudas.map((d) => [d.con, d.cuanto, d.clase]), [['pulpero', TRAGO.vino.precio, 'fiado']]);
  hora(m, 12 * 10, 18);
  paso(m);
  assert.equal(pedir(m, { tipo: 'trago', que: 'cerveza', fiado: false }), false, 'cerveza, solo en Montevideo');
  assert.ok(pedir(m, { tipo: 'trago', que: 'ginebra', fiado: false }));
  m.jugador.durmiendo = true;
  const plata = m.jugador.plata;
  assert.equal(pedir(m, { tipo: 'trago', que: 'cana', fiado: false }), false, 'dormido');
  assert.equal(pedir(m, { tipo: 'convidar' }), false, 'dormido');
  assert.equal(m.jugador.plata, plata);
});

test('tragos: convidar una vez por día', () => {
  const m = enLaMesa();
  m.jugador.plata = 100;
  const n = presentes(m, 'pago').length;
  assert.ok(pedir(m, { tipo: 'convidar' }));
  assert.equal(m.jugador.plata, 100 - (n + 1));
  assert.equal(pedir(m, { tipo: 'convidar' }), false);
  m.minuto += MINUTOS_DIA;
  paso(m);
  assert.ok(pedir(m, { tipo: 'convidar' }));
});

test('tragos: la mona pasa el tiempo, no mata, puede costar el caballo o la plata, y deja resaca', () => {
  let sinCaballo = 0, sinPlata = 0;
  for (let semilla = 1; semilla <= 30; semilla++) {
    const m = enLaMesa(semilla);
    const c = sumarCaballo(m, { pos: { x: A_LA_MESA.x + 40, y: A_LA_MESA.y + 20 }, semilla: 5 })!;
    const antes = { ...c.pos };
    m.jugador.plata = 100;
    m.jugador.males.borracho = MONA.tumba - 1;
    // En las peores: con hambre, sed y frío, y casi sin salud.
    m.jugador.cuerpo = { salud: 4, comida: 0, agua: 0, sueno: 30, calor: 0 };
    const t = m.minuto;
    assert.ok(pedir(m, { tipo: 'trago', que: 'cana', fiado: false }));
    assert.equal(m.muerte, null, `semilla ${semilla}: la mona no mata`);
    assert.ok(m.minuto - t >= MONA.minutos);
    assert.equal(m.jugador.durmiendo, false);
    assert.ok(m.jugador.cuerpo.salud >= 1 && m.jugador.plata >= 0);
    if (Math.hypot(c.pos.x - antes.x, c.pos.y - antes.y) > 200) sinCaballo++;
    if (m.jugador.plata < 99) sinPlata++;
    bien(m);
    for (let i = 0; i < 200 && m.jugador.males.borracho !== undefined; i++) { pasarMinutos(m, 30); bien(m); }
    pasarMinutos(m, 1);
    assert.ok(m.tragos.resaca > m.minuto, 'al otro día, resaca');
  }
  assert.ok(sinCaballo > 3 && sinCaballo < 27, `${sinCaballo}`);
  assert.ok(sinPlata > 0 && sinPlata < 20, `${sinPlata}`);
});

test('tragos: caerse borracho de arriba del caballo lo deja parado, no montado', () => {
  const m = enLaMesa();
  const c = sumarCaballo(m, { pos: { x: A_LA_MESA.x + 30, y: A_LA_MESA.y + 10 }, semilla: 5 })!;
  c.estado = 'montado';
  c.pos = { ...m.jugador.pos };
  m.jugador.plata = 10;
  m.jugador.males.borracho = MONA.tumba - 1;
  assert.ok(pedir(m, { tipo: 'trago', que: 'cana', fiado: false }));
  assert.equal(montado(m), null);
});

test('tragos: dormirse en la mesa pierde lo apostado, no lo hace desaparecer', () => {
  const m = sentado({ apuesta: { clase: 'plata', cuanto: 20 } });
  const antes = total(m);
  m.jugador.males.borracho = MONA.tumba - 1;
  // Sin azar de por medio: que no le roben, adentro de la cuenta.
  const t = m.minuto;
  assert.ok(pedir(m, { tipo: 'trago', que: 'cana', fiado: true }));
  m.minuto = t;
  assert.equal(m.mesa, null);
  const robado = 180 - m.jugador.plata;
  assert.ok(robado >= 0);
  assert.equal(total(m), antes - robado);
});

// ---------- Deudas ----------
test('deudas: el crédito sigue al trato y la fama, y a quien está atrasado no le fía nadie', () => {
  const m = enLaMesa();
  const base = credito(m, 'pulpero');
  m.trato.pulpero = 40;
  m.fama = 30;
  assert.ok(credito(m, 'pulpero') > base);
  assert.ok(credito(m, 'zurdo') > 0);
  deber(m, 'pulpero', 4, 'fiado');
  const d = m.deudas[0]!;
  assert.equal(apuro(m, d), 0);
  m.minuto += FIADO.atrasa;
  assert.equal(apuro(m, d), 1);
  assert.equal(credito(m, 'pulpero'), 0);
  assert.equal(credito(m, 'zurdo'), 0, 'se cuentan todo');
  m.minuto += FIADO.mucha - FIADO.atrasa;
  assert.equal(apuro(m, d), 2);
});

test('deudas: pagar una parte nunca apura más, ni gasta el plazo', () => {
  const m = enLaMesa();
  deber(m, 'pulpero', 10, 'fiado');
  m.jugador.plata = 1;
  assert.ok(pedir(m, { tipo: 'pagarDeuda', con: 'pulpero', que: 'plata' }));
  const d = m.deudas[0]!;
  assert.equal(d.cuanto, 9);
  assert.equal(d.plazo, 0, 'el plazo se sigue pudiendo pedir');
  m.minuto += FIADO.atrasa - 1;
  assert.equal(apuro(m, d), 0);
  // Ya al borde de que lo manden a cobrar, pagar algo da aire.
  m.minuto += FIADO.mucha;
  hora(m, fechaDe(m.minuto).dia + 30, 18);
  paso(m);
  m.jugador.plata = 1;
  assert.ok(pedir(m, { tipo: 'pagarDeuda', con: 'pulpero', que: 'plata' }));
  assert.ok(apuro(m, m.deudas[0]!) < 2);
});

test('deudas: pagar con plata, con cosas y con trabajo; la plata va a parar a alguien', () => {
  const m = enLaMesa();
  const id = presentes(m, 'pago')[0]!.quien.id;
  deber(m, id, 6, 'juego');
  m.jugador.plata = 6;
  const antes = total(m);
  assert.ok(pedir(m, { tipo: 'pagarDeuda', con: id, que: 'plata' }));
  assert.equal(m.deudas.length, 0);
  assert.equal(total(m), antes, 'lo que pagaste lo tiene él');

  deber(m, 'pulpero', 25, 'fiado');
  m.jugador.bolsa.push({ articulo: 'cuero', cantidad: 1, nacio: 0, calidad: 1 });
  assert.ok(pedir(m, { tipo: 'pagarDeuda', con: 'pulpero', que: m.jugador.bolsa.length - 1 }));
  assert.equal(m.deudas[0]!.cuanto, 17);
  assert.equal(pedir(m, { tipo: 'pagarDeuda', con: 'pulpero', que: 0 }), false, 'el facón no');
  const t = m.minuto;
  bien(m);
  assert.ok(pedir(m, { tipo: 'pagarDeuda', con: 'pulpero', que: 'trabajo' }));
  assert.ok(m.minuto - t >= FIADO.minutos);
  assert.equal(m.deudas[0]!.cuanto, 17 - FIADO.trabajo);
  m.jugador.durmiendo = true;
  assert.equal(pedir(m, { tipo: 'pagarDeuda', con: 'pulpero', que: 'trabajo' }), false, 'dormido no se trabaja');
});

/** Parado en el campo, con una deuda vencida, hasta que sale el cobrador. */
function conCobrador(semilla = 1, con = 'pulpero', cuanto = 10, faltas = 0): Mundo {
  const m = mundo(semilla);
  poner(m, CAMPO);
  deber(m, con, cuanto, 'fiado');
  m.deudas[0]!.faltas = faltas;
  hora(m, 8, 8);
  for (let i = 0; i < 80 && !m.cobrador; i++) {
    bien(m);
    pasarMinutos(m, 60);
    if (fechaDe(m.minuto).hora >= 18) hora(m, fechaDe(m.minuto).dia + 1, 8);
  }
  bien(m);
  assert.ok(m.cobrador, 'no vino nadie');
  return m;
}
function alLado(m: Mundo): void {
  for (let i = 0; i < 600 && m.cobrador?.estado !== 'espera'; i++) { bien(m); paso(m); }
  assert.equal(m.cobrador?.estado, 'espera');
}

test('deudas: el cobrador aparece, camina, llega, espera, cobra y se va', () => {
  const m = conCobrador();
  const de = { ...m.cobrador!.pos };
  assert.equal(m.cobrador!.estado, 'viene');
  alLado(m);
  assert.notDeepEqual(m.cobrador!.pos, de);
  assert.deepEqual(accionPosible(m), { tipo: 'verCobrador' });
  m.jugador.plata = 30;
  assert.ok(pedir(m, { tipo: 'pagarDeuda', con: 'pulpero', que: 'plata' }));
  assert.equal(m.jugador.plata, 20);
  assert.equal(m.cobrador!.estado, 'seVa');
  for (let i = 0; i < 2400 && m.cobrador; i++) { bien(m); paso(m); }
  assert.equal(m.cobrador, null);
});

test('deudas: a caballo o dormido no se le discute; el plazo se pide una sola vez', () => {
  let visto = false;
  for (let semilla = 1; semilla <= 20 && !visto; semilla++) {
    const m = conCobrador(semilla);
    alLado(m);
    m.jugador.durmiendo = true;
    assert.equal(pedir(m, { tipo: 'cobrador', que: 'pelear' }), false);
    m.jugador.durmiendo = false;
    const c = sumarCaballo(m, { pos: m.jugador.pos, semilla: 3 })!;
    c.estado = 'montado';
    assert.equal(pedir(m, { tipo: 'cobrador', que: 'pelear' }), false, 'desde arriba no');
    c.estado = 'queda';
    m.yo.sabe.palabra = 100;
    m.fama = 100;
    assert.ok(pedir(m, { tipo: 'cobrador', que: 'plazo' }));
    if (m.pinas) continue;
    visto = true;
    assert.equal(apuro(m, m.deudas[0]!), 0);
    assert.equal(m.cobrador!.estado, 'seVa');
    m.cobrador!.estado = 'espera';
    assert.ok(pedir(m, { tipo: 'cobrador', que: 'plazo' }));
    assert.ok(m.pinas, 'segundo plazo no hay');
  }
  assert.ok(visto);
});

test('deudas: mentir puede salir; si sale mal, a las piñas', () => {
  let bienSalio = 0, mal = 0;
  for (let semilla = 1; semilla <= 16; semilla++) {
    const m = conCobrador(semilla);
    alLado(m);
    assert.ok(pedir(m, { tipo: 'cobrador', que: 'mentir' }));
    if (m.pinas) { mal++; assert.equal(m.deudas[0]!.faltas, 1); } else {
      bienSalio++;
      assert.equal(m.cobrador!.estado, 'seVa');
      assert.equal(apuro(m, m.deudas[0]!), 0);
    }
  }
  assert.ok(bienSalio > 0 && mal > 0, `${bienSalio} ${mal}`);
});

test('deudas: sacarle el cuerpo suma una falta, vuelven más, y a la cuarta se llevan un animal', () => {
  const m = conCobrador();
  poner(m, { x: CAMPO.x - FIADO.pierde - 60, y: CAMPO.y });
  paso(m);
  assert.equal(m.cobrador, null);
  assert.equal(m.deudas[0]!.faltas, 1);
  const otro = conCobrador(2, 'pulpero', 60, FIADO.patota);
  assert.ok(otro.cobrador!.cuantos >= 2);

  const n = mundo();
  poner(n, CAMPO);
  deber(n, 'pulpero', 100, 'fiado');
  n.deudas[0]!.faltas = FIADO.animal;
  const c = sumarCaballo(n, { pos: { x: CAMPO.x + 60, y: CAMPO.y }, semilla: 9 })!;
  c.carga = [{ articulo: 'cuero', cantidad: 2, nacio: 0, calidad: 1 }];
  hora(n, 9, 1);
  bien(n);
  pasarMinutos(n, 61);
  assert.equal(n.caballos.includes(c), false, 'se lo llevaron');
  assert.equal(n.deudas[0]!.cuanto, 100 - FIADO.caballo);
});

test('deudas: con una partida ya terminada en la mesa, igual te encuentran', () => {
  const m = sentado();
  jugarTodo(m);
  assert.ok(m.mesa!.fin);
  poner(m, A_LA_MESA);
  m.deudas = [];
  deber(m, 'pulpero', 10, 'fiado');
  hora(m, fechaDe(m.minuto).dia + 8, 8);
  for (let i = 0; i < 80 && !m.cobrador; i++) {
    bien(m);
    pasarMinutos(m, 60);
    if (fechaDe(m.minuto).hora >= 18) hora(m, fechaDe(m.minuto).dia + 1, 8);
  }
  assert.ok(m.cobrador);
});

test('deudas: quien viene a cobrar no está a la vez sentado en la mesa, y sigue habiendo alguien', () => {
  const m = mundo();
  for (let dia = 0; dia < 100; dia++) {
    hora(m, dia, 18);
    for (const p of PARROQUIANOS) {
      m.cobrador = { con: p.id, pos: { ...CAMPO }, mirada: m.jugador.mirada, estado: 'viene', cuantos: 1, hasta: m.minuto + 90 };
      const van = presentes(m, 'pago').map((s) => s.quien.id);
      assert.ok(van.length && !van.includes(p.id), `día ${dia} ${p.id}: ${van}`);
    }
  }
});

test('deudas: con deuda de juego no se sienta nadie', () => {
  const { m, ids } = conGente(1, 1);
  m.jugador.plata = 50;
  deber(m, 'cosme', 3, 'juego');
  assert.equal(pedir(m, { tipo: 'sentarse', juego: 'truco', con: ids, apuesta: { clase: 'plata', cuanto: 2 } }), false);
});

test('lo que te deben: cobrar, perdonar y pelear; y una deuda vieja no se come la ganancia nueva', () => {
  const m = enLaMesa();
  const id = presentes(m, 'pago')[0]!.quien.id;
  assert.equal(pedir(m, { tipo: 'deudor', quien: id, que: 'cobrar' }), false, 'no te debe nada');
  anotarQueDebe(m, id, 5);
  conocido(m, id).plata = 3;
  const antes = total(m);
  assert.ok(pedir(m, { tipo: 'deudor', quien: id, que: 'cobrar' }));
  assert.equal(m.deben[0]!.cuanto, 2);
  assert.equal(total(m), antes);
  assert.ok(pedir(m, { tipo: 'deudor', quien: id, que: 'perdonar' }));
  assert.equal(m.deben.length, 0);
  anotarQueDebe(m, id, 4);
  assert.ok(pedir(m, { tipo: 'deudor', quien: id, que: 'pelear' }));
  assert.equal(m.pinas?.motivo, 'cobro');

  // Ganarle a quien ya te debe: se suma, no se pierde nada.
  const n = sentado({ juego: 'taba' });
  const rival = n.mesa!.sillas[1]!;
  anotarQueDebe(n, rival, 1);
  conocido(n, rival).plata = 100;
  for (let i = 0; i < 200; i++) {
    const plata = n.jugador.plata, debe = n.deben.find((q) => q.quien === rival)?.cuanto ?? 0;
    unPaso(n);
    n.mesa!.fin = null;
    if (n.jugador.plata > plata) { assert.equal(n.deben.find((q) => q.quien === rival)?.cuanto ?? 0, debe, 'lo viejo sigue debiéndose'); return; }
  }
  assert.fail('nunca ganó un tiro');
});

// ---------- Piñas ----------
const LE_GANA: Record<Golpe, Golpe> = { agarrar: 'pegar', cubrirse: 'agarrar', pegar: 'cubrirse' };
/** Peleas enteras; devuelve la parte que se ganó. */
function peleas(elegir: (m: Mundo, i: number) => Golpe, n = 400, sabe = 0): number {
  const m = mundo();
  let ganadas = 0;
  for (let i = 0; i < n; i++) {
    bien(m);
    // Pelear enseña: acá se mide siempre a la misma persona.
    m.yo.sabe.pelea = sabe;
    empezarPinas(m, 'zurdo', 'cobro', 1);
    for (let k = 0; m.pinas && k < 100; k++) assert.ok(golpear(m, elegir(m, i * 31 + k * 7)));
    assert.equal(m.pinas, null, 'la pelea termina');
    if (!volteado(m)) ganadas++;
  }
  return ganadas / n;
}

test('piñas: leer el amague gana mucho más que el azar', () => {
  let s = 12345;
  const dado = (): Golpe => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return GOLPES[Math.floor((s / 4294967296) * 3)]!; };
  const alAzar = peleas(dado);
  const maestro = peleas(dado, 400, 100);
  const leyendo = peleas((m) => LE_GANA[m.pinas!.amaga]);
  console.log(`piñas: leyendo el amague ${(leyendo * 100).toFixed(0)} %, al azar ${(alAzar * 100).toFixed(0)} %`);
  assert.ok(leyendo > 0.85, `${leyendo}`);
  assert.ok(alAzar < 0.6, `${alAzar}`);
  assert.ok(leyendo - alAzar > 0.35);
  assert.ok(maestro > alAzar + 0.1 && maestro < 0.85, `saber ayuda, pero no pelea por vos: ${maestro}`);
});

test('piñas: no matan, se puede correr, el rato en el suelo pasa y mientras tanto no se hace otra cosa', () => {
  let corrio = false, cayo = false;
  for (let semilla = 1; semilla <= 30; semilla++) {
    const m = enLaMesa(semilla);
    anotarQueDebe(m, 'cosme', 2);
    m.jugador.cuerpo = { salud: 3, comida: 0, agua: 0, sueno: 40, calor: 0 };
    empezarPinas(m, 'cosme', 'cobro', 1);
    assert.equal(pedir(m, { tipo: 'trago', que: 'cana', fiado: true }), false);
    assert.equal(pedir(m, { tipo: 'sentarse', juego: 'truco', con: ['cosme'], apuesta: { clase: 'plata', cuanto: 1 } }), false);
    if (semilla % 2) {
      for (let k = 0; m.pinas && k < 50; k++) pedir(m, { tipo: 'pina', que: 'correr' });
      corrio = true;
    } else {
      const t = m.minuto;
      for (let k = 0; m.pinas && k < 50; k++) pedir(m, { tipo: 'pina', que: LE_GANA[m.pinas.viene] === 'pegar' ? 'cubrirse' : 'pegar' });
      if (m.minuto - t >= PINAS.minutos) cayo = true;
    }
    assert.equal(m.muerte, null, `semilla ${semilla}`);
    assert.ok(m.jugador.cuerpo.salud > 0);
    assert.equal(m.pinas, null);
    assert.equal(pedir(m, { tipo: 'pina', que: 'pegar' }), false);
  }
  assert.ok(corrio && cayo);
});

test('piñas: perder con quien cobraba salda la cuenta, y empezarlas en la mesa pierde la apuesta', () => {
  const m = sentado({ apuesta: { clase: 'plata', cuanto: 10 } });
  anotarQueDebe(m, m.mesa!.sillas[1]!, 3);
  const antes = total(m);
  assert.ok(pedir(m, { tipo: 'deudor', quien: m.mesa!.sillas[1]!, que: 'pelear' }));
  assert.equal(m.mesa, null);
  assert.equal(total(m), antes);

  const n = conCobrador(1, 'pulpero', 10);
  alLado(n);
  n.jugador.plata = 4;
  assert.ok(pedir(n, { tipo: 'cobrador', que: 'pelear' }));
  for (let k = 0; n.pinas && k < 60; k++) { bien(n); pedir(n, { tipo: 'pina', que: LE_GANA[LE_GANA[n.pinas.viene]] }); }
  assert.equal(n.deudas.length, 0);
  assert.equal(n.jugador.plata, 0);
  assert.equal(n.cobrador, null);
});

test('piñas: mientras dura la pelea, el cobrador no se cansa de esperar', () => {
  const m = conCobrador();
  alLado(m);
  assert.ok(pedir(m, { tipo: 'cobrador', que: 'pelear' }));
  bien(m);
  pasarMinutos(m, FIADO.espera + 30);
  assert.ok(m.cobrador);
  assert.equal(m.deudas[0]!.faltas, 0);
});

test('piñas: con la panza adelante no se pelea', () => {
  const panza = (m: Mundo): void => {
    m.pareja = { persona: 1, desde: 0, casados: false, visto: m.minuto, hace: 'fuego', embarazo: { desde: m.minuto - EMBARAZO.avanzado, lleva: 'vos', partera: false } };
  };
  const m = conCobrador();
  alLado(m);
  panza(m);
  assert.ok(pedir(m, { tipo: 'cobrador', que: 'pelear' }));
  assert.equal(m.pinas, null);
  assert.equal(m.deudas.length, 0);
  const n = enLaMesa();
  panza(n);
  anotarQueDebe(n, presentes(n, 'pago')[0]!.quien.id, 5);
  assert.equal(pedir(n, { tipo: 'deudor', quien: n.deben[0]!.quien, que: 'pelear' }), false);
  assert.equal(n.pinas, null);
});

// ---------- Mesa ----------
test('mesa: en partidas enteras de truco la plata no aparece ni desaparece', () => {
  let ganadas = 0, perdidas = 0;
  for (let k = 0; k < 12; k++) {
    const m = sentado({ semilla: k + 1, rivales: [1, 1, 3, 5][k % 4]!, plata: 20, apuesta: k % 3 ? { clase: 'plata', cuanto: 20 } : { clase: 'palabra', cuanto: 5 } });
    // Alguno que no tiene todo: la diferencia queda anotada.
    conocido(m, m.mesa!.sillas[1]!).plata = k % 2 ? 100 : 7;
    const antes = total(m);
    jugarTodo(m, () => { assert.equal(total(m), antes, `partida ${k}`); assert.ok(m.jugador.plata >= 0 && Number.isInteger(m.jugador.plata)); });
    assert.ok(m.mesa!.fin, `partida ${k} no terminó`);
    if (m.mesa!.fin === 'gano') ganadas++; else perdidas++;
  }
  assert.ok(ganadas && perdidas, `${ganadas} ${perdidas}`);
});

test('mesa: en la taba tampoco, ni quedando seco', () => {
  let seco = 0, pescada = 0;
  for (let k = 0; k < 40; k++) {
    const m = sentado({ juego: 'taba', semilla: k + 1, rivales: 1 + (k % 3), plata: k % 2 ? 6 : 60, apuesta: { clase: 'plata', cuanto: 2 } });
    const antes = total(m);
    const t = m.minuto;
    for (let i = 0; i < 80 && !m.mesa!.fin; i++) {
      if (turnoDe(m.mesa!) === 0 && m.jugador.plata < 2 * (m.mesa!.sillas.length - 1)) break;
      unPaso(m);
      m.minuto = t;
      bien(m);
      assert.equal(total(m), antes, `partida ${k} tiro ${i}`);
      assert.ok(m.jugador.plata >= 0);
    }
    if (m.deudas.length) { seco++; assert.equal(m.mesa!.fin, 'perdio'); }
    if (m.mesa!.juego === 'taba' && m.mesa!.partida.duena > 0 && !m.mesa!.partida.cargada) pescada++;
    assert.ok(pedir(m, { tipo: 'levantarse' }));
    assert.equal(total(m), antes);
  }
  assert.ok(seco > 0, `${seco} ${pescada}`);
});

test('mesa: en la conga con reenganche el pozo se lo lleva quien gana', () => {
  let conPozo = 0, ganoOtro = 0, gane = 0, reenganche = 0;
  for (let k = 0; k < 40 && !(conPozo > 8 && gane && ganoOtro && reenganche); k++) {
    const m = sentado({ juego: 'conga', semilla: k + 1, rivales: 1 + (k % 3), plata: 100, apuesta: { clase: 'plata', cuanto: 5 } });
    for (const id of m.mesa!.sillas.slice(1)) conocido(m, id).plata = 100;
    const antes = total(m);
    jugarTodo(m, () => assert.equal(total(m), antes, `partida ${k}, pozo ${m.mesa!.pozo}`));
    const q = m.mesa!;
    assert.ok(q.fin && q.juego === 'conga', `partida ${k} no terminó`);
    if (!q.pozo) continue;
    conPozo++;
    if (q.partida.enganchado[0]) reenganche++;
    if (q.fin === 'gano') { gane++; assert.equal(m.jugador.plata, 95 + 5 + (q.sillas.length - 1) * 5 + q.pozo - (q.partida.enganchado[0] ? 5 : 0)); }
    else { ganoOtro++; assert.equal(conocido(m, q.sillas[q.partida.gana]!).plata, 100 + 5 + q.pozo - (q.partida.enganchado[q.partida.gana] ? 5 : 0)); }
  }
  assert.ok(conPozo && gane && ganoOtro && reenganche, `${conPozo} ${gane} ${ganoOtro} ${reenganche}`);
});

test('mesa: sin plata no hay reenganche, ni propio ni ajeno', () => {
  let vistos = 0;
  for (let k = 0; k < 40 && vistos < 3; k++) {
    const m = sentado({ juego: 'conga', semilla: k + 1, plata: 5, apuesta: { clase: 'plata', cuanto: 5 } });
    conocido(m, m.mesa!.sillas[1]!).plata = 0;
    const t = m.minuto;
    jugarTodo(m, () => { assert.equal(m.mesa!.pozo, 0); assert.equal(m.deudas.length, 0); if (m.mesa!.juego === 'conga' && m.mesa!.partida.fase === 'reenganche') vistos++; });
    m.minuto = t;
  }
  assert.ok(vistos, 'nunca se pasó nadie');
});

test('mesa: ganar devuelve la cosa; perder el caballo lo saca; levantarse o irse pierde lo apostado', () => {
  let gano = false, perdio = false;
  for (let k = 0; k < 30 && !(gano && perdio); k++) {
    const { m, ids } = conGente(k + 1, 1);
    conocido(m, ids[0]!).plata = 200;
    m.jugador.bolsa.push({ articulo: 'damajuana', cantidad: 2, nacio: 0, calidad: 0.5 });
    const cueros = m.jugador.bolsa.length - 1;
    assert.ok(pedir(m, { tipo: 'sentarse', juego: 'truco', con: ids, apuesta: { clase: 'bulto', articulo: 'damajuana', cantidad: 2, cuanto: 0 } }));
    assert.equal(m.jugador.bolsa.length, cueros);
    jugarTodo(m);
    const b = m.jugador.bolsa.find((q) => q.articulo === 'damajuana');
    if (m.mesa!.fin === 'gano') { gano = true; assert.equal(b?.cantidad, 2); assert.equal(b?.calidad, 0.5); } else { perdio = true; assert.equal(b, undefined); }
  }
  assert.ok(gano && perdio);

  const { m, ids } = conGente(1, 1);
  const c = sumarCaballo(m, { pos: CAMPO, semilla: 4 })!;
  conocido(m, ids[0]!).plata = 100;
  assert.ok(pedir(m, { tipo: 'sentarse', juego: 'conga', con: ids, apuesta: { clase: 'caballo', caballo: c.id, cuanto: 0 } }));
  assert.ok(pedir(m, { tipo: 'levantarse' }));
  assert.equal(m.caballos.includes(c), false);
  assert.equal(m.mesa, null);

  const n = sentado({ apuesta: { clase: 'plata', cuanto: 10 } });
  const antes = total(n);
  poner(n, { x: MESA_PAGO.x + MESA.deja + 40, y: MESA_PAGO.y + 40 });
  paso(n);
  assert.equal(n.mesa, null);
  assert.equal(n.jugador.plata, 190);
  assert.equal(total(n), antes);
});

test('mesa: el reloj corre por cada mano, también la primera; dormido no se juega; de a caballo no se sienta', () => {
  for (const [juego, minutos] of [['truco', MESA.minutos.truco], ['conga', MESA.minutos.conga]] as const) {
    const { m, ids } = conGente(3, 1);
    m.jugador.plata = 50;
    const t = m.minuto;
    assert.ok(pedir(m, { tipo: 'sentarse', juego, con: ids, apuesta: { clase: 'plata', cuanto: 2 } }));
    assert.ok(Math.abs(m.minuto - t - minutos) < 0.01, `${juego} ${m.minuto - t}`);
    m.jugador.durmiendo = true;
    assert.equal(pedir(m, { tipo: 'turno' }), false);
    assert.equal(pedir(m, { tipo: 'jugada', jugada: { tipo: 'mazo' } }), false);
    assert.ok(pedir(m, { tipo: 'levantarse' }));
    assert.equal(pedir(m, { tipo: 'sentarse', juego, con: ids, apuesta: { clase: 'plata', cuanto: 2 } }), false, 'dormido');
    m.jugador.durmiendo = false;
    const c = sumarCaballo(m, { pos: m.jugador.pos, semilla: 1 })!;
    c.estado = 'montado';
    assert.equal(pedir(m, { tipo: 'sentarse', juego, con: ids, apuesta: { clase: 'plata', cuanto: 2 } }), false, 'montado');
  }
});

test('mesa: terminada la partida, a la noche o con tormenta no queda nadie; en curso, solo los de la mesa', () => {
  const m = sentado();
  const rival = m.mesa!.sillas[1]!;
  hora(m, fechaDe(m.minuto).dia, 23);
  assert.deepEqual(presentes(m, 'pago').map((q) => q.quien.id), [rival]);
  // Al otro día sigue ahí, y en ningún otro lado.
  hora(m, fechaDe(m.minuto).dia + 1, 12);
  assert.ok(presentes(m, 'pago').some((q) => q.quien.id === rival));
  for (const q of PUEBLOS) assert.ok(presentes(m, q.id).every((s) => s.quien.id !== rival));
  m.mesa!.fin = 'gano';
  m.clima = 'tormenta';
  assert.equal(presentes(m, 'pago').length, 0);
});

// ---------- Guardado y herencia ----------
const ida = (m: Mundo): Mundo => validarMundo(JSON.parse(JSON.stringify({ version: 6, ...m })))!;
const PARTES = ['mesa', 'deudas', 'deben', 'parroquia', 'cobrador', 'pinas', 'tragos'] as const;

test('guardar y cargar a mitad de cada juego sigue igual', () => {
  for (const juego of ['truco', 'conga', 'taba'] as const) {
    const m = sentado({ juego, rivales: juego === 'truco' ? 3 : 2 });
    for (let i = 0; i < 25 && !m.mesa!.fin; i++) unPaso(m);
    anotarQueDebe(m, 'pancho', 3);
    deber(m, 'pulpero', 4, 'fiado');
    const n = ida(m);
    for (const k of PARTES) assert.deepEqual(n[k], m[k], `${juego}: ${k}`);
    for (let i = 0; i < 12 && !m.mesa!.fin; i++) { unPaso(m); unPaso(n); assert.deepEqual(n.mesa, m.mesa, `${juego} después de cargar`); }
  }
  const p = conCobrador();
  alLado(p);
  assert.deepEqual(ida(p).cobrador, p.cobrador);
  assert.ok(pedir(p, { tipo: 'cobrador', que: 'pelear' }));
  assert.deepEqual(ida(p).pinas, p.pinas);
});

test('guardado: basura en cualquier campo no rompe ni deja estados imposibles', () => {
  const bases: Mundo[] = [];
  for (const juego of ['truco', 'conga', 'taba'] as const) {
    const m = sentado({ juego });
    for (let i = 0; i < 6; i++) unPaso(m);
    bases.push(m);
  }
  const p = conCobrador();
  anotarQueDebe(p, 'pancho', 3);
  conocido(p, 'pancho');
  alLado(p);
  p.pinas = { contra: 'pancho', motivo: 'cobro', vos: 50, otro: 50, ronda: 1, cuantos: 1, viene: 'pegar', amaga: 'pegar' };
  bases.push(p);
  const malos: unknown[] = [null, 'x', -1, 1e300, 1.5, {}, [], '__proto__', 7];
  let probados = 0;
  for (const [n, base] of bases.entries()) {
    const bueno = JSON.parse(JSON.stringify({ version: 6, ...nuevoLiviano(base) })) as Record<string, unknown>;
    const caminos: string[][] = [];
    const andar = (o: unknown, camino: string[]): void => {
      caminos.push(camino);
      if (typeof o === 'object' && o && camino.length < 4) for (const k of Object.keys(o).slice(0, 4)) andar((o as Record<string, unknown>)[k], [...camino, k]);
    };
    for (const k of PARTES) andar(bueno[k], [k]);
    // Todos los campos sueltos de la mesa, que son los que más importan.
    for (const a of ['mesa', 'partida', 'apuesta']) {
      const o = a === 'mesa' ? bueno.mesa : (bueno.mesa as Record<string, unknown> | null)?.[a];
      if (o) for (const k of Object.keys(o)) caminos.push(a === 'mesa' ? ['mesa', k] : ['mesa', a, k]);
    }
    for (const [i, camino] of caminos.entries()) {
      const malo = malos[(i + n) % malos.length];
      for (const v of [malo, malos[(i + n + 4) % malos.length]]) {
        const copia = structuredClone(bueno);
        let o = copia as Record<string, any>;
        for (const k of camino.slice(0, -1)) o = o[k];
        o[camino.at(-1)!] = v;
        const m = validarMundo(copia);
        assert.ok(m, `${camino.join('.')} tiró la partida`);
        probados++;
        sano(m, `${n} ${camino.join('.')} = ${JSON.stringify(v)}`);
      }
    }
  }
  assert.ok(probados > 300, `${probados}`);
  // Estados que se contradicen.
  const base = JSON.parse(JSON.stringify({ version: 6, ...sentado() }));
  const con = (cambio: (d: any) => void): Mundo => { const d = structuredClone(base); cambio(d); return validarMundo(d)!; };
  assert.equal(con((d) => { d.mesa.fin = 'gano'; }).mesa, null, 'terminada sin terminar');
  assert.equal(con((d) => { d.mesa.vale = 9999; }).mesa, null, 'vale más de lo apostado');
  assert.equal(con((d) => { d.mesa.pozo = 500; }).mesa!.pozo, 0, 'el pozo es solo de la conga');
  assert.equal(con((d) => { d.pinas = { contra: 'pancho', motivo: 'cobro' }; }).pinas, null, 'pelea por cobrar lo que nadie debe');
});

/** Sin lo que no se prueba acá, para que la basura vaya rápido. */
const nuevoLiviano = (m: Mundo): Mundo => ({ ...m, caballos: [], gente: [], bichos: [] });
function sano(m: Mundo, donde: string): void {
  assert.ok(m.jugador.plata >= 0, donde);
  if (m.mesa) {
    assert.equal(m.mesa.sillas.length, m.mesa.partida.sillas, donde);
    assert.ok(m.mesa.vale > 0 && m.mesa.pozo >= 0, donde);
    if (!m.mesa.fin) assert.ok(turnoDe(m.mesa) >= 0, donde);
  }
  assert.ok(!(m.mesa && m.pinas), donde);
  for (const d of m.deudas) assert.ok(d.cuanto > 0 && d.desde <= m.minuto, donde);
  for (const d of m.deben) assert.ok(d.cuanto > 0 && elParroquiano(d.quien), donde);
  if (m.cobrador) assert.ok(m.deudas.some((d) => d.con === m.cobrador!.con), donde);
  avanzar(m, QUIETO, 0.05);
  pedir(m, { tipo: 'turno' });
  pedir(m, { tipo: 'pina', que: 'pegar' });
  pedir(m, { tipo: 'levantarse' });
}

test('guardado: las partidas viejas cargan con la pulpería vacía', () => {
  const m = nuevo(2);
  for (const version of [1, 2, 3, 4, 5]) {
    const viejo = JSON.parse(JSON.stringify({ ...m, version })) as Record<string, unknown>;
    for (const k of PARTES) delete viejo[k];
    const n = validarMundo(viejo)!;
    assert.deepEqual([n.mesa, n.deudas, n.deben, n.parroquia, n.cobrador, n.pinas, n.tragos], [null, [], [], {}, null, null, { pico: 0, resaca: 0, convido: -1, rumor: -1 }]);
  }
});

test('herencia: la familia se queda con la libreta; un desconocido, no', () => {
  for (const familia of [false, true]) {
    const m = mundo();
    deber(m, 'pulpero', 12, 'fiado');
    m.deudas[0]!.faltas = 3;
    anotarQueDebe(m, 'zurdo', 4);
    m.tragos.resaca = m.minuto + 500;
    if (familia) m.hijos.push({ id: 7, nombre: 'Juana', genero: 'ella', aspecto: m.aspecto, nacio: -12 * MINUTOS_DIA * 20, origen: 'sangre', padres: [m.yo.id], sabe: { ...m.yo.sabe }, carino: 80, estado: 'casa', rumbo: '', murio: 0, pos: null, mirada: m.jugador.mirada });
    m.muerte = { causa: 'sed', minuto: m.minuto };
    heredar(m, 'Otra', m.aspecto, familia ? 7 : 'nadie');
    assert.deepEqual(m.deudas.map((d) => [d.con, d.cuanto, d.faltas, d.plazo, d.desde]), familia ? [['pulpero', 12, 0, 0, m.minuto]] : []);
    assert.deepEqual([m.deben, m.mesa, m.cobrador, m.pinas, m.tragos.resaca], [[], null, null, null, 0]);
  }
});
