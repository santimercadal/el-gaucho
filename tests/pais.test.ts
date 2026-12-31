/** El país: zonas siempre iguales, sitios en tierra firme, caminos que cruzan el agua por los pasos. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conocido, descubrir, destino, leguas, lugares } from '../src/sim/carta.ts';
import { enLeguas, enRumbo } from '../src/escenas/logica.ts';
import { cargar, guardar, validarMundo, type Almacen } from '../src/sim/guardado.ts';
import { objeto, objetosDeZona, limpiarZonas, anioDelMapa } from '../src/sim/zonas.ts';
import { CAMINOS_REALES, PAIS, enTierra } from '../src/sim/pais.ts';
import { SITIOS, abierto, autoridad } from '../src/sim/sitios.ts';
import { nadable, orillaHonda, pasoEn, terreno } from '../src/sim/terreno.ts';
import { avanzar, crearMundo, pedir } from '../src/sim/mundo.ts';
import { cerrado, correrRios } from '../src/sim/rios.ts';
import { PASOS_RIO } from '../src/sim/pais.ts';
import { choque } from '../src/sim/vivo.ts';
import { ASPECTO_INICIAL } from '../src/arte/personaje.ts';
import { QUIETO, correr, despejar, nuevo, poner } from './util.ts';

const memoria = (): Almacen & { valor: string | null } => ({ valor: null, getItem() { return this.valor; }, setItem(_: string, v: string) { this.valor = v; } });

test('las zonas salen siempre iguales, sin importar el orden, y cada objeto se encuentra por su id', () => {
  anioDelMapa(1797);
  const lugares = [[-20, -60], [0, 0], [30, -100], [-70, -40], [90, 20], [-3, 2]] as const;
  const leer = (): string => JSON.stringify(lugares.map(([x, y]) => objetosDeZona(x, y)));
  const una = leer();
  limpiarZonas();
  [...lugares].reverse().forEach(([x, y]) => objetosDeZona(x, y));
  assert.equal(leer(), una);
  for (const [x, y] of lugares) for (const o of objetosDeZona(x, y)) assert.deepEqual(objeto(o.id), o);
});

test('los sitios están en seco, con la gente en lugares donde se puede estar', () => {
  const m = nuevo();
  for (const s of SITIOS) {
    if (!abierto(s, 1797)) continue;
    assert.ok(orillaHonda(s.pos.x, s.pos.y) > 0 && enTierra(s.pos.x, s.pos.y), s.nombre);
    for (const g of s.gente) assert.ok(choque(m)(s.pos.x + g.dx, s.pos.y + g.dy), `${s.nombre}: ${g.oficio}`);
  }
});

test('los caminos reales cruzan el agua por un paso', () => {
  const mal: string[] = [];
  for (const camino of CAMINOS_REALES)
    for (let i = 1; i < camino.length; i++) {
      const a = camino[i - 1]!;
      const b = camino[i]!;
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 12);
      for (let k = 0; k <= n; k++) {
        const x = a.x + ((b.x - a.x) * k) / n;
        const y = a.y + ((b.y - a.y) * k) / n;
        if (terreno(x, y) === 'agua') mal.push(`${Math.round(x)},${Math.round(y)}`);
      }
    }
  assert.deepEqual(mal.slice(0, 5), []);
});

test('la autoridad se apaga lejos de los pueblos', () => {
  const mvd = SITIOS.find((s) => s.id === 'montevideo')!.pos;
  assert.ok(autoridad(mvd, 1797) > 0.9);
  assert.ok(autoridad({ x: mvd.x, y: mvd.y - 90_000 }, 1797) < 0.4);
});

test('la carta se descubre andando y se guarda', () => {
  const m = nuevo();
  correr(m, 0.2);
  assert.ok(conocido(m, m.jugador.pos.x, m.jugador.pos.y));
  assert.equal(conocido(m, 40_000, -60_000), false);
  descubrir(m, { x: 40_000, y: -60_000 });
  const a = memoria();
  assert.ok(guardar(m, a));
  const otro = cargar(a)!;
  assert.ok(conocido(otro, 40_000, -60_000));
  assert.deepEqual(otro.visto, m.visto);
});

test('la lluvia cierra los pasos, primero los chicos, y después bajan', () => {
  const m = nuevo();
  const chico = PASOS_RIO.find((p) => p.rio < 27)!;
  const grande = PASOS_RIO.find((p) => p.rio >= 27)!;
  m.clima = 'tormenta';
  const llover = (min: number): void => { const antes = m.minuto; m.minuto += min; correrRios(m, antes); };
  llover(120);
  assert.ok(cerrado(m, chico) && !cerrado(m, grande));
  llover(400);
  assert.ok(cerrado(m, grande));
  m.clima = 'despejado';
  llover(700);
  assert.ok(!cerrado(m, chico) && cerrado(m, grande));
  llover(5000);
  assert.ok(!cerrado(m, grande));
});

test('a pie: con el paso crecido no se entra, y el que quedó adentro sale', () => {
  const m = nuevo();
  despejar(m);
  // Un paso de arroyo con la orilla despejada.
  const p = PASOS_RIO.find((q) => q.rio < 27 && Math.hypot(q.pos.x, q.pos.y) > 6000 && [-1, 1].every((l) => { for (let d = 0; d < q.largo + 30; d += 4) if (!choque(m)(q.pos.x + q.ux * d * l, q.pos.y + q.uy * d * l)) return false; return true; }))!;
  const fuera = (): number => orillaHonda(m.jugador.pos.x, m.jugador.pos.y);
  let d = 0;
  while (orillaHonda(p.pos.x - p.ux * d, p.pos.y - p.uy * d) < 8) d += 2;
  const borde = { x: p.pos.x - p.ux * d, y: p.pos.y - p.uy * d };
  const cruzar = { ...QUIETO, dir: { x: p.ux, y: p.uy } };
  poner(m, borde);
  m.crecida.chica = 100;
  correr(m, 1.5, cruzar);
  assert.ok(fuera() > -1, 'no entra');
  m.crecida.chica = 0;
  poner(m, borde);
  correr(m, (d * 2) / 64 + 1, cruzar);
  assert.ok((m.jugador.pos.x - p.pos.x) * p.ux + (m.jugador.pos.y - p.pos.y) * p.uy > 0, 'cruza');
  poner(m, p.pos);
  m.crecida.chica = 100;
  const salud = m.jugador.cuerpo.salud;
  correr(m, (d * 2) / 64 + 1, cruzar);
  assert.ok(fuera() > 0 && m.jugador.cuerpo.salud < salud, 'sale golpeado');
  assert.ok(pasoEn(p.pos.x, p.pos.y) && nadable(p.pos.x, p.pos.y));
});

test('caminar el país entero de a saltos: nada se rompe, todo queda acotado y se puede guardar', () => {
  const m = crearMundo(9, 'Cruz', ASPECTO_INICIAL);
  for (const s of SITIOS.filter((_, i) => i % 6 === 0)) {
    poner(m, { x: s.pos.x + 20, y: s.pos.y + 200 });
    m.jugador.cuerpo = { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 };
    m.jugador.males = {};
    for (let i = 0; i < 40; i++) avanzar(m, { ...QUIETO, dir: { x: i % 3 - 1, y: 1 } }, 0.05);
    assert.ok(m.vacas.length <= 40 && m.caballos.length < 60 && m.bichos.length < 40, s.nombre);
    assert.ok(Number.isFinite(m.jugador.pos.x) && m.jugador.pos.x >= PAIS.x0);
  }
  const otro = validarMundo(JSON.parse(JSON.stringify({ version: 4, ...m })))!;
  assert.ok(otro.sabe.length > 0);
  assert.deepEqual(otro.sabe, m.sabe);
});

test('una partida de la etapa 3 se abre con todo lo suyo', () => {
  const m = nuevo(5);
  const viejo = JSON.parse(JSON.stringify({ version: 3, ...m })) as Record<string, unknown>;
  for (const k of ['caballos', 'bichos', 'gente', 'cruce', 'tomados', 'crecida', 'visto', 'sabe', 'renombre']) delete viejo[k];
  const otro = validarMundo(viejo)!;
  assert.deepEqual(otro.jugador, m.jugador);
  assert.deepEqual(otro.caballos, []);
  correr(otro, 1);
});

test('el mapa sabe desde el principio dónde queda cada pueblo, y se elige para cuál ir', () => {
  const m = nuevo(5);
  const l = lugares(m);
  assert.ok(l.filter((s) => s.clase === 'pueblo').length >= 10 && l.every((s) => s.clase !== 'ciudad'));
  for (let i = 1; i < l.length; i++) assert.ok(leguas(l[i]!.pos, m.jugador.pos) >= leguas(l[i - 1]!.pos, m.jugador.pos), 'del más cercano al más lejano');
  assert.equal(destino(m), null);
  assert.equal(pedir(m, { tipo: 'rumbo', sitio: 'no-existe' }), false);
  // Uno que todavía no se fundó no se puede elegir.
  const futuro = SITIOS.find((s) => s.desde > 1800)!;
  assert.equal(pedir(m, { tipo: 'rumbo', sitio: futuro.id }), false);
  const s = l[3]!;
  assert.ok(pedir(m, { tipo: 'rumbo', sitio: s.id }));
  assert.equal(destino(m)!.pos, s.pos);
  const crudo = JSON.parse(JSON.stringify({ version: 4, ...m })) as Record<string, unknown>;
  assert.equal(validarMundo(crudo)!.rumbo, s.id);
  assert.equal(validarMundo({ ...crudo, rumbo: 'cualquiera' })!.rumbo, null);
  // Al llegar, se deja de marcar.
  poner(m, { x: s.pos.x, y: s.pos.y + 60 });
  correr(m, 0.2);
  assert.equal(m.rumbo, null);
  assert.ok(pedir(m, { tipo: 'rumbo', sitio: null }));
});

test('las distancias y los rumbos se dicen con palabras', () => {
  assert.deepEqual([0.2, 0.6, 1.1, 1.5, 2.4, 9.7].map(enLeguas), ['menos de media legua', 'media legua', 'una legua', 'legua y media', '2 leguas y media', '10 leguas']);
  assert.deepEqual([[1, 0], [0, 1], [-1, 0], [0, -1], [1, -1]].map(([x, y]) => enRumbo(x!, y!)), ['este', 'sur', 'oeste', 'norte', 'noreste']);
});
