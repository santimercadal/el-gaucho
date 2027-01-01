/** Etapa 13: apostar lo que se lleva, deber con plata en la mano y decidir si se paga. */
import { acomodar } from '../src/sim/bolsa.ts';
import { TOPES } from '../src/sim/numeros.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { responder, type Respuesta } from '../src/escenas/elegir.ts';
import { mesaNueva } from '../src/escenas/elegir-etapa6.ts';
import { armar, type Estado } from '../src/escenas/paneles.ts';
import { apuestaDe } from '../src/escenas/paneles-etapa6.ts';
import { sumarCaballo } from '../src/sim/caballos.ts';
import { apuro, credito, debeEnTotal, deber } from '../src/sim/deudas.ts';
import { validarMundo } from '../src/sim/guardado.ts';
import { MESA_PAGO } from '../src/sim/mapa.ts';
import { ponchoPuesto, seNiega, valeEnMesa } from '../src/sim/mesa.ts';
import { pedir } from '../src/sim/mundo.ts';
import { FIADO, MESA } from '../src/sim/numeros-pulperia.ts';
import { conocido, presentes } from '../src/sim/parroquia.ts';
import type { Apuesta, Mundo } from '../src/sim/tipos.ts';
import { decideTruco } from '../src/sim/truco-rival.ts';
import { contesta, entra } from './paneles-util.ts';
import { nuevo } from './util.ts';

type Lote = Extract<Apuesta, { clase: 'lote' }>;
/** Al lado de la mesa del pago, a las seis de la tarde, con algo de todo. */
function enLaMesa(): { m: Mundo; ids: string[]; caballo: number } {
  for (let dia = 0; dia < 200; dia++) {
    const m = nuevo();
    m.minuto = dia * 1440 + 18 * 60;
    m.clima = 'despejado';
    m.jugador.pos = { x: MESA_PAGO.x, y: MESA_PAGO.y + 26 };
    const ids = presentes(m, 'pago').map((q) => q.quien.id);
    if (ids.length < 3) continue;
    m.jugador.plata = 50;
    m.fama = 0;
    m.jugador.bolsa = [{ articulo: 'facon', cantidad: 1, nacio: 0, calidad: 1 }, { articulo: 'cuero', cantidad: 5, nacio: 3, calidad: 0.5 }, { articulo: 'cuero', cantidad: 2, nacio: 9, calidad: 1 }];
    m.aspecto.prenda = 0;
    m.jugador.ropa.torso = { donde: 'puesta', agua: 0, lugar: null };
    const c = sumarCaballo(m, { pos: { x: 1656, y: 1284 }, semilla: 4 })!;
    for (const id of ids) conocido(m, id).plata = 500;
    return { m, ids, caballo: c.id };
  }
  throw new Error('nunca hay tres');
}
const lote = (a: Partial<Lote>): Lote => ({ clase: 'lote', plata: 0, palabra: 0, cosas: [], poncho: false, caballo: 0, cuanto: 0, ...a });
const sentarse = (m: Mundo, con: string[], apuesta: Apuesta): boolean => pedir(m, { tipo: 'sentarse', juego: 'truco', con, apuesta });
const DE_TODO = (m: Mundo, caballo: number): Lote => lote({ plata: 20, palabra: 5, cosas: [{ ...m.jugador.bolsa[0]! }, { ...m.jugador.bolsa[1]!, cantidad: 3 }], poncho: true, caballo });

test('se apuesta un poco de cada cosa: ganar devuelve todo igual, perder lo entrega y deja la palabra debiendo', () => {
  for (const gano of [true, false]) {
    const { m, ids, caballo } = enLaMesa();
    const id = ids[0]!;
    // Cada cosa en su casillero: lo que vuelve de la mesa vuelve al mismo.
    acomodar(m.jugador.bolsa, TOPES.bultos);
    const antes = structuredClone(m.jugador);
    assert.ok(sentarse(m, [id], DE_TODO(m, caballo)));
    const vale = 20 + 5 + 5 + 3 * 4 + MESA.poncho + FIADO.caballo;
    assert.equal(m.mesa!.vale, vale);
    // La plata y las cosas quedan arriba de la mesa; el poncho y el caballo, hasta el final.
    assert.equal(m.jugador.plata, 30);
    assert.deepEqual(m.jugador.bolsa.map((b) => [b.articulo, b.cantidad]), [['cuero', 2], ['cuero', 2]]);
    assert.ok(ponchoPuesto(m));
    const q = m.mesa!;
    assert.ok(q.juego === 'truco');
    if (gano) {
      // Se deja al otro a un paso de perder y se juega hasta que se termine a favor.
      q.partida.puntos = [29, 0];
      for (let i = 0; i < 3000 && !m.mesa!.fin; i++) {
        q.partida.puntos[1] = 0;
        if (!pedir(m, { tipo: 'turno' })) jugarAlgo(m);
      }
      assert.equal(m.mesa!.fin, 'gano');
      assert.equal(m.jugador.plata, antes.plata + vale);
      const orden = (a: { nacio: number }, b: { nacio: number }): number => a.nacio - b.nacio;
      assert.deepEqual([...m.jugador.bolsa].sort(orden), [...antes.bolsa].sort(orden));
      assert.ok(ponchoPuesto(m) && m.caballos.some((c) => c.id === caballo));
      assert.equal(m.deudas.length, 0);
    } else {
      const tenia = conocido(m, id).plata;
      assert.ok(pedir(m, { tipo: 'levantarse' }));
      assert.equal(m.jugador.plata, 30);
      assert.equal(m.jugador.ropa.torso.donde, 'perdida');
      assert.ok(!m.caballos.some((c) => c.id === caballo));
      assert.deepEqual(m.deudas.map((d) => [d.con, d.cuanto, d.clase]), [[id, 5, 'juego']]);
      assert.equal(conocido(m, id).plata, tenia + 20 + 5 + 12);
    }
  }
});
/** Lo primero que se acepte: una carta, o contestar lo que cantaron. */
function jugarAlgo(m: Mundo): void {
  const q = m.mesa!;
  assert.ok(q.juego === 'truco');
  const j = decideTruco(q.partida, 0, { miente: 0, quiere: 1, juega: 1, gestos: 0, trampa: 0 });
  assert.ok(pedir(m, { tipo: 'jugada', jugada: j.jugada }), JSON.stringify(j));
}

test('no se apuesta lo que no se tiene, ni de menos, ni dos veces lo mismo', () => {
  const { m, ids, caballo } = enLaMesa();
  const [facon, cueros] = m.jugador.bolsa;
  const antes = JSON.stringify([m.jugador, m.caballos]);
  const malas: unknown[] = [
    lote({}), lote({ plata: 51 }), lote({ plata: -5, palabra: 10 }), lote({ plata: 1.5 }), lote({ palabra: 500 }), lote({ caballo: 987654 }),
    lote({ cosas: [{ ...cueros!, cantidad: 6 }] }), lote({ cosas: [{ ...cueros!, cantidad: -1 }], plata: 20 }), lote({ cosas: [{ ...cueros!, cantidad: 0.5 }] }),
    lote({ cosas: [{ ...facon! }, { ...facon! }] }), lote({ cosas: [{ ...cueros!, calidad: 1 }] }), lote({ cosas: [{ articulo: 'galleta', cantidad: 1, nacio: 0, calidad: 1 }] }),
    { ...lote({ plata: 5 }), cosas: null },
  ];
  for (const a of malas) assert.equal(sentarse(m, [ids[0]!], a as Apuesta), false, JSON.stringify(a));
  m.jugador.ropa.torso.donde = 'guardada';
  assert.equal(sentarse(m, [ids[0]!], lote({ poncho: true })), false);
  m.jugador.ropa.torso.donde = 'puesta';
  const c = m.caballos.find((x) => x.id === caballo)!;
  const { robado } = c;
  c.robado = true;
  assert.equal(sentarse(m, [ids[0]!], lote({ caballo })), false);
  c.robado = robado;
  assert.equal(JSON.stringify([m.jugador, m.caballos]), antes);
  assert.equal(m.mesa, null);
  assert.equal(valeEnMesa({ articulo: 'galleta', calidad: 1 }), 0);
  assert.equal(valeEnMesa({ articulo: 'facon', calidad: 1 }), 5);
});

test('se debe y se tiene plata a la vez: pagar todo, la mitad o decir que no', () => {
  const debiendo = (): { m: Mundo; id: string; otro: string } => {
    const { m, ids } = enLaMesa();
    assert.ok(sentarse(m, [ids[0]!], { clase: 'palabra', cuanto: 10 }));
    assert.ok(pedir(m, { tipo: 'levantarse' }));
    // Perder de palabra no toca la plata que se lleva encima.
    assert.deepEqual([m.jugador.plata, debeEnTotal(m)], [50, 10]);
    return { m, id: ids[0]!, otro: ids[1]! };
  };
  const a = debiendo();
  assert.ok(pedir(a.m, { tipo: 'pagarDeuda', con: a.id, que: 'mitad' }));
  assert.deepEqual([a.m.jugador.plata, debeEnTotal(a.m)], [45, 5]);
  assert.ok(pedir(a.m, { tipo: 'pagarDeuda', con: a.id, que: 'plata' }));
  assert.deepEqual([a.m.jugador.plata, debeEnTotal(a.m)], [40, 0]);

  const { m, id, otro } = debiendo();
  // La deuda fresca no cierra la mesa, pero el que la cobra no juega más y la palabra alcanza para menos.
  assert.match(seNiega(m, id, 2)!, /Primero/);
  assert.equal(seNiega(m, otro, 2), null);
  assert.ok(credito(m, otro) < 10);
  const { fama } = m;
  const { aprecio } = conocido(m, id);
  assert.ok(pedir(m, { tipo: 'pagarDeuda', con: id, que: 'nada' }));
  assert.deepEqual([m.jugador.plata, debeEnTotal(m)], [50, 10]);
  assert.ok(m.fama < fama && conocido(m, id).aprecio < aprecio);
  assert.equal(apuro(m, m.deudas[0]!), 2);
  assert.equal(credito(m, 'pulpero'), 0);
  assert.match(seNiega(m, otro, 2)!, /no se sienta nadie/);
  assert.equal(pedir(m, { tipo: 'pagarDeuda', con: id, que: 'nada' }), false, 'una vez alcanza');
  // Poner algo lo arregla: deja de ser un amarrete.
  assert.ok(pedir(m, { tipo: 'pagarDeuda', con: id, que: 'mitad' }));
  assert.equal(m.deudas[0]!.niega, undefined);
  assert.ok(apuro(m, m.deudas[0]!) < 2);
  // De lejos no se le dice nada a nadie.
  m.jugador.pos = { x: 1656, y: 1284 };
  assert.equal(pedir(m, { tipo: 'pagarDeuda', con: id, que: 'nada' }), false);
});

test('la taba sigue aunque se deba de antes a otro', () => {
  const { m, ids } = enLaMesa();
  deber(m, ids[1]!, 5, 'juego');
  assert.ok(pedir(m, { tipo: 'sentarse', juego: 'taba', con: [ids[0]!], apuesta: { clase: 'plata', cuanto: 1 } }));
  for (let i = 0; i < 6; i++) if (!pedir(m, { tipo: 'turno' })) assert.ok(pedir(m, { tipo: 'jugada', jugada: { tipo: 'tirar', pulso: 1 } }));
  assert.equal(m.mesa!.fin, null);
});

test('se guarda y se lee igual; lo tocado se descarta', () => {
  const { m, ids, caballo } = enLaMesa();
  assert.ok(sentarse(m, [ids[0]!], DE_TODO(m, caballo)));
  deber(m, ids[1]!, 7, 'juego');
  m.deudas[0]!.niega = true;
  const leer = (tocar: (d: { mesa: { apuesta: Lote; vale: number }; deudas: { niega?: unknown }[] }) => void = () => {}): Mundo => {
    const d = JSON.parse(JSON.stringify({ version: 6, ...m }));
    tocar(d);
    return validarMundo(d)!;
  };
  assert.deepEqual(leer().mesa!.apuesta, m.mesa!.apuesta);
  assert.equal(leer().deudas[0]!.niega, true);
  assert.equal(leer((d) => { d.deudas[0]!.niega = 'sí'; }).deudas[0]!.niega, undefined);
  assert.equal(leer((d) => { d.mesa.apuesta.cosas[1]!.cantidad = 90; }).mesa, null);
  assert.equal(leer((d) => { d.mesa.apuesta.plata = 9000; }).mesa, null);
  assert.equal(leer((d) => { d.mesa.apuesta.cuanto = d.mesa.vale = 9000; }).mesa, null);
});

/** Aprieta un botón y, si es un pedido, se lo pasa a la simulación. */
function apretar(m: Mundo, e: Estado, id: string): Respuesta {
  const p = armar(m, e);
  assert.ok([...p.lista, ...p.pie].some((o) => o.id === id && o.activo !== false), `${p.titulo}: no ofrece ${id}`);
  const r = responder(m, e, id)!;
  return r.a === 'pedir' ? r.luego(pedir(m, r.pedido), '') : r;
}
const estado = (r: Respuesta): Estado => { assert.ok(r.a === 'panel', r.a); return r.estado; };

test('el montón se arma tocando: suma, saca, y dice por cuánto se juega', () => {
  const { m, ids, caballo } = enLaMesa();
  let e: Estado = { ...mesaNueva('pago'), paso: 'apuesta', juego: 'conga', con: [ids[0]!], pone: [] };
  const toca = (...que: string[]): void => { for (const id of que) e = estado(apretar(m, e, id)); };
  const jugar = (): { rotulo: string; activo?: boolean } => armar(m, e).pie.find((o) => o.id === 'jugar')!;
  assert.equal(jugar().activo, false);
  toca('ap:plata:5', 'ap:plata:10');
  assert.equal(jugar().rotulo, 'Jugar por 10', 'la plata se cambia, no se suma');
  toca('ap:plata:10');
  assert.equal(jugar().activo, false);
  toca('ap:cosa:2', 'ap:cosa:2');
  assert.equal(jugar().rotulo, 'Jugar por 16');
  toca('ap:cosa:2');
  assert.equal(jugar().activo, false, 'pasado el tope, vuelve todo');
  toca('ap:cosa:0', 'ap:palabra:5', 'ap:plata:50', 'ap:poncho:1', `ap:caballo:${caballo}`);
  assert.equal(jugar().rotulo, `Jugar por ${5 + 5 + 50 + MESA.poncho + FIADO.caballo}`);
  entra(armar(m, e));
  contesta(m, e);
  conocido(m, ids[0]!).plata = 10;
  assert.equal(jugar().activo, false, 'es mucho para él');
  entra(armar(m, e));
  conocido(m, ids[0]!).plata = 500;
  assert.deepEqual(apretar(m, e, 'jugar'), { a: 'cerrar' });
  assert.equal(m.mesa!.apuesta.clase, 'lote');
  assert.equal(apuestaDe(m, ['ap:cosa:77'], [ids[0]!]), null);
});

test('al levantarse debiendo se decide, y la deuda se ve en negativo al lado de la plata', () => {
  const { m, ids } = enLaMesa();
  const id = ids[0]!;
  deber(m, id, 60, 'juego');
  const e: Estado = { tipo: 'libreta', con: id, mensaje: '', trasMesa: 'pago' };
  const p = armar(m, e);
  assert.ok(p.parrafos.some((q) => q.texto === 'Tenés 50 reales. Deudas: -60.'), JSON.stringify(p.parrafos));
  assert.deepEqual(p.lista.map((o) => o.id), ['plata', 'mitad', 'cosas']);
  assert.deepEqual(p.pie.map((o) => o.id), ['volver', 'nada']);
  assert.equal(p.lista[0]!.rotulo, 'Pagar lo que tenés');
  entra(p);
  contesta(m, e);
  const seguro = estado(apretar(m, e, 'nada'));
  assert.equal(m.deudas[0]!.niega, undefined, 'primero pregunta');
  entra(armar(m, seguro));
  contesta(m, seguro);
  const dicho = estado(apretar(m, seguro, 'negarse'));
  assert.equal(m.deudas[0]!.niega, true);
  entra(armar(m, dicho));
  assert.ok(!armar(m, dicho).pie.some((o) => o.id === 'nada'));
  // Quedar debiendo vuelve a la mesa, o al campo si se iba.
  assert.equal(estado(apretar(m, e, 'volver')).tipo, 'mesa');
  assert.deepEqual(apretar(m, { ...e, trasMesa: '' }, 'volver'), { a: 'cerrar' });
  const bolsa: Estado = { tipo: 'bolsa', elegido: 0, tirando: false, mensaje: '' };
  assert.equal(armar(m, bolsa).pie.find((o) => o.id === 'deudas')?.rotulo, 'Debés 60 reales');
  assert.equal(estado(apretar(m, bolsa, 'deudas')).tipo, 'libreta');
  m.jugador.plata = 100;
  const listo = estado(apretar(m, e, 'plata'));
  assert.equal(m.deudas.length, 0);
  assert.equal(estado(apretar(m, listo, 'volver')).tipo, 'mesa');
});
