import assert from 'node:assert/strict';
import { test } from 'node:test';
import { armar } from '../src/escenas/paneles.ts';
import { abrirMate, rotuloMate } from '../src/escenas/paneles-mate.ts';
import { responder } from '../src/escenas/elegir.ts';
import { contarMonedas, enMonedas } from '../src/sim/avisos.ts';
import { aTexto, deTexto } from '../src/sim/guardado.ts';
import { FOGONES } from '../src/sim/lugares.ts';
import { calderaCerca, comoEsta, rueda, sePuedeMatear, utileriaMate } from '../src/sim/mate.ts';
import { MATE, PRECIOS, TRATO } from '../src/sim/numeros.ts';
import { avanzar, pasarMinutos, pedir } from '../src/sim/mundo.ts';
import { dar, tiene } from '../src/sim/bolsa.ts';
import type { Mundo } from '../src/sim/tipos.ts';
import { QUIETO, nuevo } from './util.ts';

const FUEGO = FOGONES[0]!;
/** Al lado de un fogón del pago, solo, con todo encima. */
function alFuego(yerba = 3): Mundo {
  const m = nuevo(4);
  m.jugador.pos = { x: FUEGO.x, y: FUEGO.y + 26 };
  dar(m, 'mate', 1); dar(m, 'caldera', 1);
  if (yerba) dar(m, 'yerba', yerba);
  for (const v of m.vecinos) v.presente = false;
  return m;
}
const poner = (m: Mundo): boolean => pedir(m, { tipo: 'mate', que: 'poner' });
const cebar = (m: Mundo): boolean => pedir(m, { tipo: 'mate', que: 'cebar' });

test('el agua se calienta, llega a su punto y hierve; sin fuego o sin agua no hay mate', () => {
  const m = alFuego();
  assert.ok(sePuedeMatear(m));
  const tragos = m.jugador.chifle;
  assert.ok(poner(m));
  assert.equal(m.jugador.chifle, tragos - 1);
  assert.ok(!tiene(m, 'caldera') && calderaCerca(m));
  assert.equal(comoEsta(m), 'calienta');
  assert.ok(!cebar(m), 'fría no se ceba');
  m.minuto += MATE.lista;
  assert.equal(comoEsta(m), 'lista');
  m.minuto += MATE.hierve;
  assert.equal(comoEsta(m), 'hervida');
  assert.ok(pedir(m, { tipo: 'mate', que: 'enfriar' }));
  assert.equal(comoEsta(m), 'lista');
  assert.ok(pedir(m, { tipo: 'mate', que: 'sacar' }));
  assert.ok(tiene(m, 'caldera') && !m.mate.caldera);

  m.jugador.chifle = 0;
  assert.ok(!poner(m), 'sin agua');
  m.jugador.chifle = 2;
  m.jugador.pos = { x: FUEGO.x + 400, y: FUEGO.y + 26 };
  assert.ok(!sePuedeMatear(m) && !poner(m), 'lejos del fuego');
});

test('cebar gasta una yerba, da calor y agua, y lleva su rato; hervido rinde la mitad', () => {
  const toma = (tarde: number): Mundo => {
    const m = alFuego(2);
    Object.assign(m.jugador.cuerpo, { agua: 40, calor: 40, sueno: 40, comida: 40 });
    poner(m);
    m.minuto += MATE.lista + tarde;
    const antes = m.minuto;
    assert.ok(cebar(m));
    assert.ok(m.minuto - antes >= MATE.minutos - 0.01);
    assert.equal(m.jugador.bolsa.find((b) => b.articulo === 'yerba')?.cantidad, 1);
    assert.ok(tiene(m, 'caldera') && tiene(m, 'mate') && !m.mate.caldera);
    return m;
  };
  const bien = toma(0), tarde = toma(MATE.hierve);
  assert.ok(bien.jugador.cuerpo.agua > 60);
  assert.ok(bien.jugador.cuerpo.agua - tarde.jugador.cuerpo.agua > 8);
  const sin = alFuego(0);
  poner(sin);
  sin.minuto += MATE.lista;
  assert.ok(!cebar(sin), 'sin yerba');
});

test('se convida a los que están: te quieren más, una vez por día, y quien te detesta no lo toma', () => {
  const m = alFuego(9);
  const [a, b] = m.vecinos;
  for (const v of [a!, b!]) { v.presente = true; v.pos = { x: FUEGO.x + 20, y: FUEGO.y + 20 }; }
  m.trato[a!.quien] = 0;
  m.trato[b!.quien] = TRATO.niega - 5;
  const vuelta = (): void => { poner(m); m.minuto += MATE.lista; assert.equal(rueda(m).length, 2); assert.ok(cebar(m)); m.jugador.chifle = 3; for (const v of [a!, b!]) { v.presente = true; v.pos = { x: FUEGO.x + 20, y: FUEGO.y + 20 }; } };
  vuelta();
  assert.equal(m.trato[a!.quien], MATE.quiere);
  assert.equal(m.trato[b!.quien], TRATO.niega - 5);
  vuelta();
  assert.equal(m.trato[a!.quien], MATE.quiere, 'dos veces el mismo día no suma');
  m.minuto += 1440;
  vuelta();
  assert.equal(m.trato[a!.quien], MATE.quiere * 2);
});

test('la caldera olvidada sigue ahí, se guarda con la partida y se ve en el fuego', () => {
  const m = alFuego();
  poner(m);
  const otra = deTexto(aTexto(m)!)!;
  assert.deepEqual(otra.mate, m.mate);
  assert.equal(utileriaMate(otra)[0]?.cuadro, 'caldera');
  pasarMinutos(otra, MATE.lista + 1);
  assert.deepEqual([utileriaMate(otra)[0]?.cuadro, utileriaMate(otra)[0]?.cuadros], ['caldera-canta', 3]);
  assert.ok(avanzar(otra, QUIETO, 0.02).every((q) => q.tipo !== 'cartel' || !/hirvió/i.test(q.texto)));
  // Datos rotos no pasan.
  for (const mal of [{ caldera: { pos: { x: 'a', y: 1 }, desde: 0 } }, 7, { caldera: 1, dia: -4, tomaron: [1, {}, 'x'.repeat(99)] }]) {
    const t = deTexto(JSON.stringify({ ...JSON.parse(aTexto(m)!), mate: mal }))!;
    assert.deepEqual(t.mate, { caldera: null, dia: 0, tomaron: [] });
  }
});

test('el panel ofrece lo que se puede hacer y todos sus botones responden', () => {
  const m = alFuego();
  const botones = (): string[] => armar(m, abrirMate()).pie.map((q) => q.id);
  assert.equal(rotuloMate(m), 'Hacer mate');
  assert.deepEqual(botones(), ['poner']);
  const toca = (id: string): void => { const r = responder(m, abrirMate(), id); assert.ok(r, id); if ('pedido' in r) (r as unknown as { luego: (ok: boolean, dicho: string) => unknown }).luego(pedir(m, (r as unknown as { pedido: Parameters<typeof pedir>[1] }).pedido), ''); };
  toca('poner');
  assert.equal(rotuloMate(m), 'Ver la caldera');
  assert.deepEqual(botones(), ['sacar']);
  m.minuto += MATE.lista;
  assert.equal(rotuloMate(m), 'Cebar mate');
  assert.deepEqual(botones(), ['cebar', 'sacar']);
  m.minuto += MATE.hierve;
  assert.deepEqual(botones(), ['enfriar', 'cebar', 'sacar']);
});

test('la plata se cuenta en onzas, pesos y reales', () => {
  assert.deepEqual(enMonedas(128 + 24 + 5), { onzas: 1, pesos: 3, reales: 5 });
  assert.equal(contarMonedas(157), '1 onza de oro, 3 pesos fuertes y 5 reales');
  assert.equal(contarMonedas(8), '1 peso fuerte');
  assert.equal(contarMonedas(0), 'nada');
  for (const a of ['yerba', 'mate', 'caldera'] as const) assert.ok(PRECIOS.venta[a] > 0);
});
