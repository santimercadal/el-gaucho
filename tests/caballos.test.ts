/** El caballo: enlazar, domar, montar, cansarse, cargar, seguir, robar y guardar. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { caballoNuevo, montado, nadando, sumarCaballo } from '../src/sim/caballos.ts';
import { cargar, guardar, type Almacen } from '../src/sim/guardado.ts';
import { AGUAS } from '../src/sim/pais.ts';
import { accionPosible, avanzar, heredar, pedir } from '../src/sim/mundo.ts';
import { ASPECTO_INICIAL } from '../src/arte/personaje.ts';
import { CABALLO } from '../src/sim/numeros.ts';
import { terreno } from '../src/sim/terreno.ts';
import { INICIO, type Punto } from '../src/sim/mapa.ts';
import type { Caballo, Mundo, Orden } from '../src/sim/tipos.ts';
import { choque } from '../src/sim/vivo.ts';
import { APRETAR, QUIETO, carteles, correr, despejar, nuevo, poner, tocar } from './util.ts';

const memoria = (): Almacen & { valor: string | null } => ({ valor: null, getItem() { return this.valor; }, setItem(_: string, v: string) { this.valor = v; } });
const bien = (m: Mundo): void => { m.jugador.cuerpo = { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 }; m.clima = 'despejado'; };
/** Un claro ancho del pago. */
function llano(m: Mundo): Punto {
  for (let y = 300; y < 1300; y += 24) for (let x = 200; x < 1800; x += 24) {
    let bien = true;
    for (let dx = -60; dx <= 260 && bien; dx += 6) for (let dy = -30; dy <= 30; dy += 6) if (!choque(m)(x + dx, y + dy)) { bien = false; break; }
    if (bien && Math.hypot(x - INICIO.x, y - INICIO.y) > 200) return { x, y };
  }
  throw new Error('no hay llano');
}
function conCaballo(manso = 100, recado = true): { m: Mundo; c: Caballo } {
  const m = nuevo();
  despejar(m);
  m.vacas = [];
  poner(m, llano(m));
  const c = sumarCaballo(m, { pos: { x: m.jugador.pos.x + 10, y: m.jugador.pos.y }, semilla: 0.4, manso, recado })!;
  return { m, c };
}
const este: Orden = { ...QUIETO, dir: { x: 1, y: 0 } };

test('montar, trotar el doble que a pie, galopar más y bajarse al lado', () => {
  const { m, c } = conCaballo();
  assert.ok(pedir(m, { tipo: 'montar' }));
  assert.equal(montado(m), c);
  c.ligereza = 1;
  const x0 = m.jugador.pos.x;
  correr(m, 0.5, este);
  const trote = m.jugador.pos.x - x0;
  assert.ok(Math.abs(trote - 64) < 4, `trote ${trote}`);
  assert.deepEqual(c.pos, m.jugador.pos);
  const x1 = m.jugador.pos.x;
  correr(m, 0.5, { ...este, agachado: true });
  assert.ok(m.jugador.pos.x - x1 > trote * 1.35 && c.aire < 100 && !m.jugador.agachado);
  assert.ok(pedir(m, { tipo: 'montar' }));
  assert.equal(montado(m), null);
  assert.equal(c.estado, 'queda');
  assert.ok(choque(m)(m.jugador.pos.x, m.jugador.pos.y));
});

test('el galope se queda sin aire y el fondo se gasta; parado y pastando vuelve', () => {
  const { m, c } = conCaballo();
  pedir(m, { tipo: 'montar' });
  c.aire = 3;
  c.fondo = 50;
  for (let i = 0; i < 60; i++) avanzar(m, { ...QUIETO, dir: { x: i % 20 < 10 ? 1 : -1, y: 0 }, agachado: true }, 0.05);
  assert.ok(c.fondo < 50 && c.aire < 20);
  c.fondo = 0;
  const x = m.jugador.pos.x;
  correr(m, 0.5, este);
  assert.ok(m.jugador.pos.x - x < 40, 'reventado va al paso');
  pedir(m, { tipo: 'montar' });
  bien(m);
  correr(m, 30);
  assert.ok(c.fondo > 8 && c.aire === 100);
});

test('enlazar un bagual, aguantar a compás y quedárselo; errar tres veces tira al suelo', () => {
  for (const sabe of [true, false]) {
    const { m } = conCaballo();
    m.caballos = [];
    const p = m.jugador.pos;
    const b = caballoNuevo({ id: -77, pos: { x: p.x + 60, y: p.y }, semilla: 0.2, dueno: 'nadie', manso: 0 });
    m.caballos.push(b);
    m.jugador.agachado = true;
    assert.equal(accionPosible(m)?.tipo, 'enlazarCaballo');
    const agachado = { ...APRETAR, agachado: true };
    for (let i = 0; i < 200; i++) {
      const a = accionPosible(m);
      if (a?.tipo === 'enlazarCaballo' && a.punteria > 0.45 && a.punteria < 0.55) break;
      avanzar(m, agachado, 0.02);
    }
    avanzar(m, { ...QUIETO, agachado: true }, 0.02);
    assert.equal(b.estado, 'enlazado');
    poner(m, { x: b.pos.x - 12, y: b.pos.y });
    for (let i = 0; i < 80 && accionPosible(m)?.tipo !== 'montar'; i++) avanzar(m, { ...APRETAR }, 0.05);
    avanzar(m, QUIETO, 0.05);
    poner(m, { x: b.pos.x - 12, y: b.pos.y });
    assert.equal(accionPosible(m)?.tipo, 'montar');
    tocar(m);
    assert.equal(accionPosible(m)?.tipo, 'jineteada');
    assert.equal(pedir(m, { tipo: 'montar' }), false, 'no se baja del que corcovea');
    for (let i = 0; i < 2000 && accionPosible(m)?.tipo === 'jineteada'; i++) {
      const a = accionPosible(m)!;
      if (a.tipo === 'jineteada' && (a.pulso > 0.45 && a.pulso < 0.55) === sabe) { tocar(m); for (let k = 0; k < 6; k++) avanzar(m, QUIETO, 0.05); } else avanzar(m, QUIETO, 0.02);
    }
    if (sabe) {
      assert.equal(montado(m), b);
      assert.ok(b.dueno === 'mio' && b.id > 0 && b.mansedumbre === CABALLO.domado && m.tomados.some((t) => t.id === -77));
    } else {
      assert.equal(montado(m), null);
      assert.ok(m.jugador.cuerpo.salud < 95 && b.dueno === 'nadie' && b.id === -77);
    }
  }
});

test('silbar trae al tuyo, te sigue, y el que queda lejos se pierde de vista', () => {
  const { m, c } = conCaballo();
  poner(m, { x: c.pos.x + 200, y: c.pos.y });
  assert.ok(pedir(m, { tipo: 'montar' }));
  assert.equal(c.estado, 'sigue');
  correr(m, 3);
  assert.ok(Math.hypot(c.pos.x - m.jugador.pos.x, c.pos.y - m.jugador.pos.y) < 70);
  poner(m, { x: c.pos.x + 1200, y: c.pos.y });
  assert.match(carteles(correr(m, 0.1)), /quedó atrás/);
  assert.equal(c.estado, 'queda');
});

test('la carga pide recado y no pasa de los kilos', () => {
  const { m, c } = conCaballo(100, false);
  m.jugador.bolsa = [{ articulo: 'cuero', cantidad: 5, nacio: 0, calidad: 1 }, { articulo: 'recado', cantidad: 1, nacio: 0, calidad: 1 }];
  assert.equal(pedir(m, { tipo: 'cargar', caballo: c.id, bulto: 0 }), false);
  assert.ok(pedir(m, { tipo: 'caballo', caballo: c.id, que: 'ensillar' }));
  assert.ok(pedir(m, { tipo: 'cargar', caballo: c.id, bulto: 0 }));
  assert.equal(c.carga[0]!.cantidad, 3);
  assert.equal(m.jugador.bolsa[0]!.cantidad, 2);
  assert.equal(pedir(m, { tipo: 'caballo', caballo: c.id, que: 'soltar' }), false);
  assert.equal(pedir(m, { tipo: 'caballo', caballo: c.id, que: 'desensillar' }), false);
  assert.ok(pedir(m, { tipo: 'descargar', caballo: c.id, bulto: 0 }));
  assert.equal(c.carga.length, 0);
});

test('el ajeno no se monta sin querer; robado delante de gente trae problemas', () => {
  const { m } = conCaballo();
  m.caballos = [caballoNuevo({ id: -9, pos: { x: m.jugador.pos.x + 8, y: m.jugador.pos.y }, semilla: 0.7, dueno: 'ajeno', manso: 100 })];
  assert.equal(pedir(m, { tipo: 'montar' }), false);
  assert.notEqual(accionPosible(m)?.tipo, 'montar');
  m.jugador.agachado = true;
  assert.equal(accionPosible(m)?.tipo, 'montar');
  m.gente.push({ quien: 'x:0', sitio: 'x', oficio: 'vecino', nombre: 'Ana', aspecto: ASPECTO_INICIAL, pos: { x: m.jugador.pos.x + 60, y: m.jugador.pos.y }, mirada: m.jugador.mirada });
  assert.ok(pedir(m, { tipo: 'tomarCaballo', caballo: -9 }));
  assert.ok(montado(m)?.robado && m.buscado === CABALLO.robado.buscado && m.fama < 0);
});

test('un arroyo se cruza a nado y se moja todo; un río grande, no', () => {
  const { m, c } = conCaballo();
  const cruce = (min: number, max: number): { a: Punto; dir: Punto; ancho: number } => {
    for (const r of AGUAS) {
      if (r.baja || r.ancho < min || r.ancho > max) continue;
      for (let i = 1; i < r.l.length; i++) {
        const [p, q] = [r.l[i - 1]!, r.l[i]!];
        const largo = Math.hypot(q.x - p.x, q.y - p.y);
        if (largo < 40) continue;
        const dir = { x: -(q.y - p.y) / largo, y: (q.x - p.x) / largo };
        const medio = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
        const en = (d: number): Punto => ({ x: medio.x + dir.x * d, y: medio.y + dir.y * d });
        let bien = nadando(medio);
        for (let d = r.ancho + 20; d < r.ancho + 60 && bien; d += 4) bien = choque(m)(en(d).x, en(d).y) && choque(m)(en(-d).x, en(-d).y);
        if (bien) return { a: en(-r.ancho - 30), dir, ancho: r.ancho };
      }
    }
    throw new Error('sin cruce');
  };
  const probar = (min: number, max: number): boolean => {
    const { a, dir, ancho } = cruce(min, max);
    poner(m, a);
    c.pos = { ...a };
    bien(m);
    c.fondo = 100;
    if (!montado(m)) assert.ok(pedir(m, { tipo: 'montar' }));
    m.gente = [];
    correr(m, (ancho * 2 + 60) / 60, { ...QUIETO, dir }, () => { m.clima = 'despejado'; });
    return (m.jugador.pos.x - a.x) * dir.x + (m.jugador.pos.y - a.y) * dir.y > ancho * 2 + 25;
  };
  assert.ok(probar(12, 24), 'cruza el arroyo');
  assert.ok(m.jugador.ropa.torso.agua > 30 && m.jugador.ropa.sombrero.agua < 10);
  assert.equal(probar(45, 200), false, 'el río ancho no');
});

test('guardar y abrir montado, aun en medio del agua; quien hereda encuentra solo los del rancho', () => {
  const { m, c } = conCaballo(60);
  c.nombre = 'Lucero';
  for (let i = 0; i < 20 && !montado(m); i++) pedir(m, { tipo: 'montar' });
  c.carga = [{ articulo: 'cuero', cantidad: 2, nacio: 0, calidad: 1 }];
  const a = memoria();
  assert.ok(guardar(m, a));
  const otro = cargar(a)!;
  assert.equal(montado(otro)?.nombre, 'Lucero');
  assert.deepEqual(otro.jugador.pos, m.jugador.pos);
  assert.deepEqual(montado(otro)!.carga, c.carga);
  const r = AGUAS.find((q) => !q.baja && q.ancho > 10 && q.ancho < 20)!;
  const p = r.l.find((q) => terreno(q.x, q.y) === 'agua')!;
  otro.jugador.pos = { ...p };
  assert.ok(guardar(otro, a));
  const tercero = cargar(a)!;
  assert.ok(Math.hypot(tercero.jugador.pos.x - p.x, tercero.jugador.pos.y - p.y) < 160 && terreno(tercero.jugador.pos.x, tercero.jugador.pos.y) !== 'agua');
  m.muerte = { causa: 'sed', minuto: m.minuto };
  heredar(m, 'Ana', ASPECTO_INICIAL);
  assert.deepEqual(m.caballos, []);
});
