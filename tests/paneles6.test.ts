import assert from 'node:assert/strict';
import { test } from 'node:test';
import { responder, type Respuesta } from '../src/escenas/elegir.ts';
import { seTocan } from '../src/escenas/logica.ts';
import { armar, type Estado, type Panel } from '../src/escenas/paneles.ts';
import { REGLAS } from '../src/escenas/paneles-etapa6.ts';
import { mesaNueva } from '../src/escenas/elegir-etapa6.ts';
import { enfocables, medirPanel } from '../src/escenas/ventana-medidas.ts';
import { MESA_PAGO } from '../src/sim/mapa.ts';
import { pedir } from '../src/sim/mundo.ts';
import { empezarPinas } from '../src/sim/pinas.ts';
import { presentes } from '../src/sim/parroquia.ts';
import type { Mundo } from '../src/sim/tipos.ts';
import { contesta, entra } from './paneles-util.ts';
import { nuevo } from './util.ts';

const medir = (s: string): number => s.length * 6 - 1;
const CHICAS = [[320, 200], [342, 192], [384, 216], [427, 240]] as const;

/** Entra en las pantallas lógicas más chicas, y además en las de siempre. */
function cabe(p: Panel): void {
  entra(p);
  for (const [an, al] of CHICAS) {
    let paginas = 1;
    const vistas = new Set<string>();
    for (let hoja = 0; hoja < paginas; hoja++) {
      const q = medirPanel(p, an, al, 20, medir, hoja);
      paginas = q.paginas;
      const donde = `${p.titulo} en ${an}×${al}, hoja ${hoja}`;
      const cosas = [...q.lista, ...(q.paginador ? [q.paginador.antes, q.paginador.despues] : []), ...q.pie, ...(q.cerrar ? [q.cerrar] : [])];
      for (const c of cosas) {
        vistas.add(c.id);
        assert.ok(c.x >= 0 && c.y >= q.caja.y && c.x + c.an <= an && c.y + c.al <= q.caja.y + q.caja.al, `${donde}: ${c.id} se sale`);
      }
      for (let i = 0; i < cosas.length; i++) for (let j = i + 1; j < cosas.length; j++) assert.ok(!seTocan(cosas[i]!, cosas[j]!), `${donde}: ${cosas[i]!.id} pisa ${cosas[j]!.id}`);
      for (const r of q.renglones) assert.ok(r.y + 10 <= q.caja.y + q.caja.al, `${donde}: texto afuera`);
      assert.ok(q.caja.y >= 0 && q.caja.y + q.caja.al <= al, donde);
      assert.ok(enfocables(q).length > 0, donde);
    }
    for (const o of p.lista) assert.ok(vistas.has(o.id), `${p.titulo}: falta ${o.id}`);
  }
}
const revisar = (m: Mundo, ...estados: Estado[]): void => {
  for (const e of estados) { cabe(armar(m, e)); contesta(m, e); }
};

/** Parado al lado de la mesa del pago, de tarde, con el pulpero a mano. */
function enLaPulperia(): Mundo {
  const m = nuevo();
  m.minuto = 18 * 60;
  m.clima = 'despejado';
  m.jugador.pos = { ...MESA_PAGO };
  const pulpero = m.vecinos.find((v) => v.quien === 'pulpero')!;
  pulpero.presente = true;
  pulpero.pos = { ...MESA_PAGO };
  m.jugador.plata = 100;
  return m;
}
const estan = (m: Mundo): string[] => presentes(m, 'pago').map((q) => q.quien.id);
const conDeTodo = (): Mundo => {
  const m = enLaPulperia();
  for (const articulo of ['cuero', 'cueroSeco', 'damajuana', 'alhaja', 'lana', 'queso', 'charque', 'suela', 'galleta'] as const) m.jugador.bolsa.push({ articulo, cantidad: 3, nacio: 0, calidad: 0.75 });
  m.deudas = [{ con: 'pulpero', cuanto: 30, clase: 'fiado', desde: 0, plazo: 0, faltas: 0 }, { con: estan(m)[0]!, cuanto: 9999, clase: 'juego', desde: 0, plazo: 0, faltas: 3 }, { con: 'montevideo:0', cuanto: 5, clase: 'fiado', desde: 0, plazo: 0, faltas: 0 }];
  m.deben = [{ quien: estan(m).at(-1)!, cuanto: 9999, desde: 0 }];
  return m;
};

/** Aprieta un botón y, si es un pedido, se lo pasa a la simulación de verdad. */
function apretar(m: Mundo, e: Estado, id: string): Respuesta {
  const p = armar(m, e);
  assert.ok(id === 'cerrar' || [...p.lista, ...p.pie].some((o) => o.id === id && o.activo !== false), `${p.titulo}: no ofrece ${id}`);
  const r = responder(m, e, id);
  assert.ok(r, id);
  return r.a === 'pedir' ? r.luego(pedir(m, r.pedido), '') : r;
}
const estadoDe = (r: Respuesta): Estado => { assert.ok(r.a === 'panel', r.a); return r.estado; };

test('la mesa: todos los pasos entran y contestan', () => {
  for (const m of [enLaPulperia(), conDeTodo()]) {
    const hay = estan(m);
    assert.ok(hay.length > 0);
    const base = mesaNueva('pago');
    revisar(m, base, { ...base, paso: 'reglas' });
    for (const juego of ['truco', 'conga', 'taba'] as const) {
      const con = hay.slice(0, 1);
      revisar(m, { ...base, paso: 'con', juego }, { ...base, paso: 'con', juego, con: hay.slice(0, 3) }, { ...base, paso: 'apuesta', juego, con });
      for (let pagina = 0; pagina < REGLAS[juego].length; pagina++) revisar(m, { ...base, paso: 'reglas', juego, pagina });
    }
    for (const quien of hay) revisar(m, { ...base, paso: 'quien', quien }, { ...base, paso: 'quien', quien, confirma: true });
  }
  // Cerrada la pulpería no hay nadie, y se dice.
  const m = enLaPulperia();
  m.minuto = 3 * 60;
  revisar(m, mesaNueva('pago'));
});

test('de la mesa a la apuesta: el pedido de sentarse lo acepta la simulación', () => {
  for (const juego of ['truco', 'conga', 'taba'] as const) {
    const m = enLaPulperia();
    let e = estadoDe(apretar(m, mesaNueva('pago'), `j:${juego}`));
    e = estadoDe(apretar(m, e, `c:${estan(m)[0]}`));
    assert.equal(armar(m, e).lista[0]!.detalle, juego === 'truco' ? 'en contra' : 'juega');
    e = estadoDe(apretar(m, e, 'apostar'));
    if (juego === 'truco') e = estadoDe(apretar(m, e, 'hasta'));
    if (juego !== 'taba') e = estadoDe(apretar(m, e, 'ap:plata:2'));
    const r = apretar(m, e, juego === 'taba' ? 'ap:plata:1' : 'jugar');
    assert.deepEqual(r, { a: 'cerrar' }, juego);
    assert.equal(m.mesa?.juego, juego);
    if (m.mesa?.juego === 'truco') assert.equal(m.mesa.partida.hasta, 40);
  }
});

test('quien no quiere, lo dice; y sin nada que apostar, se avisa', () => {
  const m = enLaPulperia();
  const id = estan(m)[0]!;
  m.parroquia[id] = { jugadas: 0, ganadas: 0, pesco: 0, aprecio: -90, plata: 10, dia: 0 };
  const e: Estado = { ...mesaNueva('pago'), paso: 'con', juego: 'truco' };
  assert.equal(armar(m, e).lista[0]!.tenue, true);
  const r = estadoDe(apretar(m, e, `c:${id}`));
  assert.ok(r.tipo === 'mesa' && r.mensaje.includes('no quiere') && !r.con.length);
  m.jugador.plata = 0;
  m.caballos = [];
  m.jugador.bolsa = [];
  const vacio = armar(m, { ...mesaNueva('pago'), paso: 'apuesta', juego: 'taba', con: [id] });
  assert.equal(vacio.lista.length, 0);
  assert.match(vacio.parrafos[0]!.texto, /No tenés nada/);
});

test('el mostrador: tragos, libreta y fiado', () => {
  const m = enLaPulperia();
  const charla: Estado = { tipo: 'charla', quien: 'pulpero', paginas: null, pagina: 0, mensaje: '' };
  for (const id of ['tragos', 'libreta']) assert.ok(armar(m, charla).pie.some((o) => o.id === id), id);
  revisar(m, charla);
  let e = estadoDe(apretar(m, charla, 'tragos'));
  revisar(m, e, { tipo: 'tragos', con: 'pulpero', fiado: true, mensaje: '' });
  e = estadoDe(apretar(m, e, 'fiado'));
  apretar(m, e, 'tr:cana');
  assert.equal(m.deudas[0]!.cuanto, 1);
  const trato: Estado = { tipo: 'trato', modo: 'comprar', elegido: 0, mensaje: '', fiado: true };
  revisar(m, trato);
  apretar(m, trato, 'c:galleta');
  assert.equal(m.deudas[0]!.cuanto, 2);
  assert.ok(armar(m, { tipo: 'bolsa', elegido: 0, tirando: false, mensaje: '' }).parrafos.some((p) => p.texto === 'Debés 2 reales.'));
});

test('la gente de un pueblo: el pulpero ofrece lo mismo', () => {
  const m = enLaPulperia();
  m.vecinos = [];
  m.gente = [{ ...structuredClone(m.gente[0] ?? {}), quien: 'montevideo:0', sitio: 'montevideo', oficio: 'pulpero', nombre: 'Ramírez', pos: { ...MESA_PAGO } } as Mundo['gente'][number]];
  const e: Estado = { tipo: 'gente', quien: 'montevideo:0', vista: 'charla', paginas: null, pagina: 0, mensaje: '' };
  for (const id of ['tragos', 'libreta']) assert.ok(armar(m, e).pie.some((o) => o.id === id), id);
  const comprar: Estado = { ...e, vista: 'comprar', fiado: true };
  cabe(armar(m, comprar));
  assert.ok(armar(m, comprar).pie.some((o) => o.id === 'fiado'));
});

test('la libreta: se paga solo a quien está a mano', () => {
  const m = conDeTodo();
  const lista: Estado = { tipo: 'libreta', mensaje: '' };
  revisar(m, lista, ...m.deudas.flatMap((d): Estado[] => [{ tipo: 'libreta', con: d.con, mensaje: '' }, { tipo: 'libreta', con: d.con, pagando: true, mensaje: '' }]));
  const lejos = armar(m, { tipo: 'libreta', con: 'montevideo:0', mensaje: '' });
  assert.deepEqual(lejos.pie.map((o) => o.id), ['volver']);
  assert.equal(pedir(m, { tipo: 'pagarDeuda', con: 'montevideo:0', que: 'plata' }), false);
  const parroquiano = armar(m, { tipo: 'libreta', con: m.deudas[1]!.con, mensaje: '' });
  assert.ok(!parroquiano.pie.some((o) => o.id === 'trabajo'));
  apretar(m, { tipo: 'libreta', con: 'pulpero', mensaje: '' }, 'plata');
  assert.ok(!m.deudas.some((d) => d.con === 'pulpero'));
});

test('quien viene a cobrar', () => {
  const m = conDeTodo();
  const venir = (con: string, cuantos = 1): void => { m.cobrador = { con, pos: { ...m.jugador.pos }, mirada: { vista: 'frente', espejo: false, paso: 0 }, estado: 'espera', cuantos, hasta: m.minuto + 60 }; };
  const habla: Estado = { tipo: 'cobrador', vista: 'habla', mensaje: '' };
  for (const [con, n] of [['pulpero', 1], [m.deudas[1]!.con, 3]] as const) {
    venir(con, n);
    revisar(m, habla, { ...habla, vista: 'cosas' });
  }
  // Lejos, no hay nada que ofrecer.
  venir('pulpero');
  m.cobrador!.pos = { x: m.jugador.pos.x + 600, y: m.jugador.pos.y };
  m.vecinos = [];
  assert.equal(armar(m, habla).lista.length, 0);
  assert.equal(pedir(m, { tipo: 'cobrador', que: 'plazo' }), false);
  venir('pulpero');
  assert.deepEqual(apretar(m, habla, 'pelear'), { a: 'cerrar' });
  assert.ok(m.pinas);
  m.cobrador = null;
  const ido = armar(m, { ...habla, mensaje: '«Dos días.»' });
  assert.equal(ido.parrafos[0]!.texto, '«Dos días.»');
  revisar(m, habla);
});

test('las piñas, de principio a fin', () => {
  for (const [n, golpe] of [[1, 'pegar'], [3, 'cubrirse'], [1, 'correr']] as const) {
    const m = conDeTodo();
    empezarPinas(m, 'pulpero', 'deuda', n);
    let e: Estado = { tipo: 'pinas', mensaje: '' };
    revisar(m, e);
    assert.equal(armar(m, e).cerrar, false);
    for (let i = 0; m.pinas && i < 200; i++) e = estadoDe(apretar(m, e, `g:${golpe}`));
    assert.equal(m.pinas, null);
    revisar(m, e);
    assert.deepEqual(apretar(m, e, 'cerrar'), { a: 'cerrar' });
  }
});
