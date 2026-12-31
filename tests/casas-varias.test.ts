import assert from 'node:assert/strict';
import { test } from 'node:test';
import { responder } from '../src/escenas/elegir.ts';
import { piezasObra } from '../src/escenas/mundo-vista.ts';
import { armar } from '../src/escenas/paneles.ts';
import { avisosDe } from '../src/sim/avisos.ts';
import { anotaciones } from '../src/sim/carta.ts';
import { avisarFalta, ladrones, rancho } from '../src/sim/casas.ts';
import { aTexto, deTexto } from '../src/sim/guardado.ts';
import type { Punto } from '../src/sim/mapa.ts';
import { heredar, pedir } from '../src/sim/mundo.ts';
import { DESGASTE, MANERAS, MUDANZA, OBRAS, TOPES } from '../src/sim/numeros.ts';
import { correrObras, daLaZona, falta, puedePlantar, terminar } from '../src/sim/obras.ts';
import type { ClaseObra, Manera, Mundo, Obra } from '../src/sim/tipos.ts';
import { ASPECTO_INICIAL } from '../src/arte/personaje.ts';
import { contesta, entra } from './paneles-util.ts';
import { despejar, nuevo } from './util.ts';

/** El primer lugar libre desde ahí donde se puede hacer de eso. */
function lugar(m: Mundo, desde: Punto, manera: Manera = 'quincha'): Punto {
  for (let d = 0; d < 9000; d += 60) for (let a = 0; a < 6.28; a += 0.4) {
    const p = { x: Math.round(desde.x + Math.cos(a) * d), y: Math.round(desde.y + Math.sin(a) * d) };
    if (daLaZona(manera, p) && !puedePlantar(m, 'rancho', p, manera).motivo) return p;
  }
  return assert.fail(`no hay lugar para ${manera}`);
}
function alzar(m: Mundo, clase: ClaseObra, pos: Punto, manera?: Manera): Obra {
  assert.ok(pedir(m, { tipo: 'plantar', obra: clase, pos, ...(manera ? { manera } : {}) }));
  const o = m.obras.at(-1)!;
  terminar(m, o);
  return o;
}
const enPuerta = (m: Mundo, o: Obra): void => { m.jugador.pos = { x: o.pos.x, y: o.pos.y + 10 }; };
const dicho = (m: Mundo): string => avisosDe(m).map((q) => (q.tipo === 'cartel' ? q.texto : '')).join(' | ');
const LEJOS = { x: 9000, y: -9000 }, SIERRA = { x: 32131, y: 10029 };
function conDos(): { m: Mundo; uno: Obra; otro: Obra } {
  const m = nuevo(5);
  despejar(m);
  const uno = alzar(m, 'rancho', lugar(m, { x: 1000, y: 700 }));
  const otro = alzar(m, 'rancho', lugar(m, LEJOS));
  return { m, uno, otro };
}

test('se tienen varios ranchos y se vive en uno, el que se elige', () => {
  const { m, uno, otro } = conDos();
  assert.match(dicho(m), /mudate desde la puerta/);
  assert.equal(rancho(m), uno);
  assert.ok(!pedir(m, { tipo: 'mudarse', obra: otro.id }), 'de lejos no');
  enPuerta(m, otro);
  const antes = m.minuto;
  assert.ok(pedir(m, { tipo: 'mudarse', obra: otro.id }));
  assert.ok(m.minuto - antes >= MUDANZA.minutos - 0.01);
  assert.equal(rancho(m), otro);
  assert.ok(!pedir(m, { tipo: 'mudarse', obra: otro.id }), 'ya vive ahí');
  assert.deepEqual(anotaciones(m).slice(0, 2).map((q) => q.signo), ['rancho', 'hogar']);
  // Se guarda, y al desarmarlo se vuelve al que queda.
  assert.equal(rancho(deTexto(aTexto(m)!)!)!.id, otro.id);
  assert.equal(deTexto(JSON.stringify({ ...JSON.parse(aTexto(m)!), hogar: 'x' }))!.hogar, 0);
  enPuerta(m, otro);
  assert.ok(pedir(m, { tipo: 'desarmar', obra: otro.id }));
  assert.equal(rancho(m), uno);
});

test('la gente de la casa se muda; con un baile, no', () => {
  const { m, otro } = conDos();
  const p = m.personas[0] ?? (pedir(m, { tipo: 'pasarEstacion' }), m.personas[0]);
  if (p) { p.casa = 'rancho'; p.pos = { x: 1, y: 1 }; }
  enPuerta(m, otro);
  m.baile = { obra: 1, hasta: m.minuto + 60, invitados: [], pelea: 'no' };
  assert.ok(!pedir(m, { tipo: 'mudarse', obra: otro.id }));
  m.baile = null;
  assert.ok(pedir(m, { tipo: 'mudarse', obra: otro.id }));
  if (p) assert.ok(!p.pos || p.pos.x !== 1);
});

test('hay un tope de ranchos y quien hereda sigue en la misma casa', () => {
  const { m, otro } = conDos();
  enPuerta(m, otro);
  pedir(m, { tipo: 'mudarse', obra: otro.id });
  while (m.obras.length < TOPES.ranchos) alzar(m, 'rancho', lugar(m, { x: 1000 + m.obras.length * 900, y: 3000 }));
  assert.match(puedePlantar(m, 'rancho', { x: 1000, y: 700 }).motivo!, /no das abasto/);
  m.muerte = { causa: 'hambre', minuto: m.minuto } as unknown as Mundo['muerte'];
  heredar(m, 'Juan', ASPECTO_INICIAL);
  assert.equal(rancho(m)!.id, otro.id);
});

test('cada zona da su manera: la piedra en la sierra, el terrón en el campo limpio', () => {
  const m = nuevo(5);
  const alto = lugar(m, SIERRA, 'piedra'), llano = lugar(m, { x: 1000, y: 700 }, 'terron');
  assert.match(puedePlantar(m, 'rancho', llano, 'piedra').motivo!, /sierra/);
  assert.match(puedePlantar(m, 'rancho', alto, 'terron').motivo!, /terrones/);
  assert.ok(!pedir(m, { tipo: 'plantar', obra: 'rancho', pos: llano, manera: 'mármol' as never }));
  assert.ok(pedir(m, { tipo: 'plantar', obra: 'rancho', pos: alto, manera: 'piedra' }));
  const o = m.obras[0]!;
  assert.deepEqual(falta(o), { ...MANERAS.piedra.cuesta });
  assert.ok(MANERAS.piedra.cuesta.palo < MANERAS.terron.cuesta.palo && MANERAS.terron.cuesta.palo < OBRAS.rancho.cuesta.palo);
  terminar(m, o);
  // Dura más que uno de barro.
  const barro = alzar(m, 'rancho', llano), terron = alzar(m, 'rancho', lugar(m, { x: 1600, y: 700 }, 'terron'), 'terron');
  const antes = m.minuto;
  m.minuto += 20 * 1440;
  m.clima = 'despejado';
  correrObras(m, antes);
  assert.ok(o.estado > barro.estado && barro.estado > terron.estado && terron.estado > DESGASTE.minimo);
  // Va y vuelve del guardado, y una piedra donde no hay se lee de barro.
  const datos = JSON.parse(aTexto(m)!);
  assert.deepEqual(deTexto(JSON.stringify(datos))!.obras.map((q) => q.manera), ['piedra', undefined, 'terron']);
  datos.obras[1].manera = 'piedra';
  assert.equal(deTexto(JSON.stringify(datos))!.obras[1]!.manera, undefined);
  assert.deepEqual(piezasObra(m, o, false, false).map((q) => q.cuadro), ['casa-fondo-piedra', 'casa-frente-piedra', 'casa-techo']);
  assert.deepEqual(piezasObra(m, { ...terron, avance: 0.9 }, false, false).map((q) => q.cuadro), ['rancho-obra-3-terron']);
});

test('entran a robar en cualquiera que quede solo, y se cuenta al volver a ese', () => {
  const { m, uno, otro } = conDos();
  m.montones.push({ id: m.serie++, clase: 'suelo', pos: { x: uno.pos.x + 20, y: uno.pos.y - 30 }, bolsa: [{ articulo: 'galleta', cantidad: 30, nacio: 0, calidad: 1 }], plata: 0, obra: null, casa: null, desde: 0 });
  enPuerta(m, otro);
  pedir(m, { tipo: 'mudarse', obra: otro.id });
  for (let i = 0; i < 200 && !m.falta.galleta; i++) { const antes = m.minuto; m.minuto += 1440; ladrones(m, antes); }
  assert.ok(m.falta.galleta);
  assert.equal(m.robado, uno.id);
  avisosDe(m).length = 0;
  avisarFalta(m);
  assert.equal(dicho(m), '');
  enPuerta(m, uno);
  avisarFalta(m);
  assert.match(dicho(m), /Te robaron/);
});

test('los paneles: tres ranchos para elegir y el botón de vivir acá', () => {
  const { m, uno, otro } = conDos();
  const construir = armar(m, { tipo: 'construir', elegida: 'rancho', manera: 'terron' });
  assert.deepEqual(construir.lista.filter((q) => /Rancho/.test(q.rotulo)).map((q) => q.id), ['o:rancho', 'r:terron', 'r:piedra']);
  assert.equal(construir.elegida, 'r:terron');
  assert.deepEqual(responder(m, { tipo: 'construir', elegida: 'rancho', manera: 'terron' }, 'colocar'), { a: 'colocar', obra: 'rancho', manera: 'terron' });
  entra(construir);
  contesta(m, { tipo: 'construir', elegida: 'rancho', manera: 'piedra' });
  enPuerta(m, otro);
  const pie = (o: Obra): string[] => armar(m, { tipo: 'obra', obra: o.id, vista: 'obra', mensaje: '' }).pie.map((q) => q.id);
  assert.deepEqual(pie(otro), ['mudarse', 'fabricar', 'desarmar']);
  assert.deepEqual(pie(uno), ['baile', 'fabricar', 'desarmar']);
  entra(armar(m, { tipo: 'obra', obra: otro.id, vista: 'obra', mensaje: '' }));
  contesta(m, { tipo: 'obra', obra: otro.id, vista: 'obra', mensaje: '' });
});
