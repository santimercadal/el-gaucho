/** Las cuatro faenas jugadas enteras, bien y mal, con sus horarios, cortes y guardado. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { avisosDe } from '../src/sim/avisos.ts';
import { trozo } from '../src/sim/faena-trigo.ts';
import { accionFaena, ofertas, puestosDe } from '../src/sim/faenas.ts';
import { aTexto, deTexto, validarMundo } from '../src/sim/guardado.ts';
import type { Punto } from '../src/sim/mapa.ts';
import { avanzar, pedir } from '../src/sim/mundo.ts';
import { CALENDARIO, TRIGO } from '../src/sim/numeros-faenas.ts';
import { SITIOS } from '../src/sim/sitios.ts';
import { choque, lugarLibre } from '../src/sim/vivo.ts';
import { MINUTOS_DIA } from '../src/sim/tiempo.ts';
import type { ClaseFaena, Faena, Mundo, Orden, QuienVecino } from '../src/sim/tipos.ts';
import { despejar, nuevo, poner, QUIETO } from './util.ts';

const DT = 0.05;
/** El día 0 es marzo. */
const dia = (mes: number): number => (mes + 10) % 12;
const DIAS: Record<ClaseFaena, { mes: number; hora: number; quien: QuienVecino }> = {
  yerra: { mes: 3, hora: 7, quien: 'puestero' }, trigo: { mes: 11, hora: 7, quien: 'chacarera' },
  esquila: { mes: 9, hora: 7, quien: 'puestero' }, tambo: { mes: 5, hora: 4, quien: 'chacarera' },
};
const reloj = (m: Mundo, mes: number, hora: number, anios = 0): void => { m.minuto = (dia(mes) + anios * 12) * MINUTOS_DIA + hora * 60; };
function sano(m: Mundo): void { Object.assign(m.jugador.cuerpo, { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 }); despejar(m); m.cruce = null; }

/** Al lado de donde anda a esa hora. */
function arrimarse(m: Mundo, quien: QuienVecino): void {
  sano(m);
  avanzar(m, QUIETO, DT);
  const v = m.vecinos.find((q) => q.quien === quien)!;
  poner(m, lugarLibre({ x: v.pos.x, y: v.pos.y + 20 }, choque(m)));
}
function preparar(clase: ClaseFaena, semilla = 1): { m: Mundo; quien: string } {
  const m = nuevo(semilla);
  const d = DIAS[clase];
  reloj(m, d.mes, d.hora);
  arrimarse(m, d.quien);
  return { m, quien: d.quien };
}
function sumarse(m: Mundo, clase: ClaseFaena, quien: string): void {
  assert.deepEqual(ofertas(m, quien).find((o) => o.clase === clase), { clase, motivo: '' });
  assert.ok(pedir(m, { tipo: 'sumarseFaena', clase, quien }));
}

const hacia = (m: Mundo, p: Punto, cerca = 3): Punto => {
  const dx = p.x - m.jugador.pos.x;
  const dy = p.y - m.jugador.pos.y;
  const d = Math.hypot(dx, dy);
  return d > cerca ? { x: dx / d, y: dy / d } : { x: 0, y: 0 };
};

/** Un jugador de faenas. bien: mira lo que pasa; si no, le pega a lo loco. */
function jugador(bien: boolean): (m: Mundo) => Orden {
  let t = 0;
  let apretaba = false;
  let mano = 1;
  let cambio = 0;
  return (m) => {
    t += DT;
    const f = m.faena!;
    const a = accionFaena(m);
    const yo = m.jugador.pos;
    const g = a?.tipo === 'faena' ? a : null;
    const lejos = (p: Punto): number => Math.hypot(p.x - yo.x, p.y - yo.y);
    let dir = { x: 0, y: 0 };
    let accion = false;
    // Primero hay que llegar.
    if (lejos(f.pos) > 150 && f.paso !== 'ordeñar') return { dir: hacia(m, f.pos), accion: false, agachado: false };
    /** Un golpe de botón, nunca dos cuadros seguidos. */
    const golpe = (): boolean => !apretaba;
    if (f.clase === 'yerra') {
      const animal = f.bestias[f.hechos]!;
      if (f.paso === 'enlazar') {
        if (lejos(animal.pos) > 40) dir = hacia(m, animal.pos);
        if (g?.pulso === null) accion = lejos(animal.pos) < 66 && golpe();
        else accion = bien ? !(lejos(animal.pos) < 66 && g!.pulso! > 0.42 && g!.pulso! < 0.58) : (cambio += DT) < 0.25 + ((t * 0.37) % 1.1);
        if (!accion) cambio = 0;
      } else {
        if (lejos(animal.pos) > 30) dir = hacia(m, animal.pos);
        else if (f.paso === 'voltear') accion = bien ? f.fuerza < 0.5 : true;
        else accion = f.fuerza === 0 ? golpe() : f.fuerza < (bien ? 0.6 : 0.95);
      }
    } else if (f.clase === 'trigo') {
      const centro = { x: f.pos.x + TRIGO.era.x, y: f.pos.y + TRIGO.era.y };
      if (f.paso === 'segar') {
        const k = Math.round(f.avance * 50);
        dir = hacia(m, trozo(f, Math.min(49, k + 1)));
        if (!dir.x && !dir.y) dir = { x: Math.floor(t / 0.2) % 2 ? 1 : -1, y: 0 };
        accion = bien ? golpe() && (g?.pulso ?? 0) > 0.35 && (g?.pulso ?? 0) < 0.65 : golpe() && Math.floor(t / 0.35) % 2 === 0;
      } else if (f.paso === 'trillar') {
        const va = Math.atan2(yo.y - centro.y, yo.x - centro.x) + 0.4;
        const r = bien || Math.floor(t / 2.5) % 2 ? 70 : 22;
        dir = hacia(m, { x: centro.x + Math.cos(va) * r, y: centro.y + Math.sin(va) * r }, 1);
      } else {
        if (lejos(centro) > 55) dir = hacia(m, centro);
        else accion = golpe() && (!bien || f.fuerza > 0.7);
      }
    } else if (f.clase === 'esquila') {
      const o = f.bestias[f.hechos]!;
      if (f.paso === 'arrinconar') {
        if (g?.rotulo === 'Apretá: agarrarla') accion = golpe();
        else {
          if (!bien && lejos(o.pos) < 26) accion = golpe() && Math.floor(t) % 9 === 0;
          const dx = f.pos.x - o.pos.x;
          const dy = f.pos.y - o.pos.y;
          const d = Math.hypot(dx, dy);
          const meta = d > 8 ? { x: o.pos.x + (dx / d) * 18, y: o.pos.y + (dy / d) * 18 } : o.pos;
          if (f.fuerza < (bien ? 0.6 : 0.85)) cambio = 0;
          else cambio = 1;
          if (!cambio) dir = hacia(m, meta);
        }
      } else if (lejos(o.pos) > 22) dir = hacia(m, o.pos);
      else accion = f.paso === 'maniar' || !bien || f.fuerza < 0.25;
    } else {
      const v = f.bestias[f.hechos]!;
      const ternero = f.bestias[3 + f.hechos]!;
      if (f.paso === 'arrimar') {
        if (lejos(ternero.pos) > (g?.rotulo === 'Llevalo con la madre' ? 60 : 24)) dir = hacia(m, ternero.pos);
        else {
          const d = Math.hypot(v.pos.x - ternero.pos.x, v.pos.y - ternero.pos.y) || 1;
          dir = hacia(m, { x: v.pos.x + ((v.pos.x - ternero.pos.x) / d) * 14, y: v.pos.y + ((v.pos.y - ternero.pos.y) / d) * 14 });
        }
      } else if (g?.rotulo === 'Izquierda y derecha, parejo') {
        cambio += DT;
        if (cambio >= (bien ? 0.45 : Math.floor(t / 3) % 2 ? 0.75 : 0.12)) { mano = -mano; cambio = 0; }
        dir = { x: mano, y: 0 };
      } else if (lejos(v.pos) > 20) dir = hacia(m, v.pos);
      else accion = golpe();
    }
    apretaba = accion;
    return { dir, accion, agachado: false };
  };
}

/** Nadie se sale de lo suyo. */
function enSuLugar(f: Faena): void {
  for (const b of f.bestias) assert.ok(Math.abs(b.pos.x - f.pos.x) <= 100 && Math.abs(b.pos.y - f.pos.y) <= 100, `${b.clase} escapado en ${f.paso}`);
}

type Parte = { m: Mundo; segundos: number; aciertos: number; plata: number; cosas: Record<string, number>; pasos: string[]; carteles: string[] };
function jugar(m: Mundo, clase: ClaseFaena, quien: string, bien: boolean, guardando = false): Parte {
  const antes = { plata: m.jugador.plata, cosas: cuenta(m) };
  sumarse(m, clase, quien);
  const bot = jugador(bien);
  let segundos = 0;
  let aciertos = 0;
  const pasos: string[] = [];
  const carteles: string[] = [];
  let atascada = 0;
  let donde = '';
  while (m.faena && segundos < 300) {
    const f: Faena = m.faena;
    const paso = `${f.hechos}:${f.paso}`;
    if (pasos.at(-1) !== paso) {
      pasos.push(paso);
      if (guardando) {
        const texto = aTexto(m)!;
        assert.ok(texto);
        const otro = deTexto(texto)!;
        assert.deepEqual(otro.faena, m.faena, `guardado en ${paso}`);
        assert.deepEqual(otro.faenas, m.faenas);
        m = otro;
        despejar(m);
      }
    }
    sano(m);
    for (const q of avanzar(m, bot(m), DT)) if (q.tipo === 'cartel') carteles.push(q.texto);
    segundos += DT;
    if (!m.faena) break;
    aciertos = m.faena.aciertos;
    enSuLugar(m.faena);
    // El que corre no se queda pegado a ningún lado.
    if (clase === 'yerra' && m.faena.paso === 'enlazar') {
      const p = m.faena.bestias[m.faena.hechos]!.pos;
      const ahora = `${Math.round(p.x / 4)},${Math.round(p.y / 4)}`;
      atascada = ahora === donde ? atascada + DT : 0;
      donde = ahora;
      assert.ok(atascada < 1, 'ternero trabado');
    }
  }
  assert.equal(m.faena, null, `${clase} no terminó: ${pasos.at(-1)}`);
  avisosDe(m).length = 0;
  const cosas: Record<string, number> = {};
  for (const [k, v] of Object.entries(cuenta(m))) if (v !== (antes.cosas[k] ?? 0)) cosas[k] = v - (antes.cosas[k] ?? 0);
  return { m, segundos, aciertos, plata: m.jugador.plata - antes.plata, cosas, pasos, carteles };
}
function cuenta(m: Mundo): Record<string, number> {
  const r: Record<string, number> = {};
  for (const b of [...m.jugador.bolsa, ...m.montones.filter((q) => q.casa === null).flatMap((q) => q.bolsa)]) r[b.articulo] = (r[b.articulo] ?? 0) + b.cantidad;
  return r;
}
const valor = (p: Parte): number => p.plata + Object.values(p.cosas).reduce((a, b) => a + b, 0);

for (const clase of ['yerra', 'trigo', 'esquila', 'tambo'] as const) {
  test(`${clase}: entera, bien y mal`, (t) => {
    for (const semilla of [1, 2, 3]) {
      const a = preparar(clase, semilla);
      const bueno = jugar(a.m, clase, a.quien, true, true);
      const b = preparar(clase, semilla);
      const malo = jugar(b.m, clase, b.quien, false);
      t.diagnostic(`semilla ${semilla}: bien ${bueno.segundos.toFixed(0)} s, ${bueno.aciertos.toFixed(2)}, ${bueno.plata} r ${JSON.stringify(bueno.cosas)} | mal ${malo.segundos.toFixed(0)} s, ${malo.aciertos.toFixed(2)}, ${malo.plata} r ${JSON.stringify(malo.cosas)}`);
      assert.ok(bueno.segundos >= 60 && bueno.segundos <= 180, `duró ${bueno.segundos}`);
      assert.ok(bueno.aciertos >= 0.8, `aciertos ${bueno.aciertos}`);
      assert.ok(valor(malo) < valor(bueno), `mal ${valor(malo)} bien ${valor(bueno)}`);
      assert.ok(bueno.m.apuntes.length > 0);
      assert.ok((bueno.m.trato[a.quien as QuienVecino] ?? 0) > 0);
    }
  });
}

test('trillar montado rinde más rápido y deja a pie para aventar', (t) => {
  const tiempos: number[] = [];
  for (const conCaballo of [false, true]) {
    const { m, quien } = preparar('trigo');
    sumarse(m, 'trigo', quien);
    m.faena!.paso = 'trillar';
    m.faena!.hechos = 1;
    poner(m, { x: m.faena!.pos.x + 70, y: m.faena!.pos.y + TRIGO.era.y });
    if (conCaballo) m.caballos.push({ id: 9000, pelaje: 0, nombre: '', pos: { ...m.jugador.pos }, mirada: { vista: 'frente', espejo: false, paso: 0 }, estado: 'queda', dueno: 'mio', robado: false, mansedumbre: 100, aire: 100, fondo: 100, ligereza: 1, recado: true, alforjas: false, carga: [], casa: { ...m.jugador.pos } });
    const bot = jugador(true);
    let s = 0;
    if (conCaballo) {
      avanzar(m, { ...QUIETO, accion: true }, DT);
      assert.ok(m.caballos.some((c) => c.estado === 'montado'), 'no montó');
    }
    while (m.faena?.paso === 'trillar' && s < 200) { sano(m); avanzar(m, bot(m), DT); s += DT; }
    assert.equal(m.faena!.paso, 'aventar');
    assert.ok(!m.caballos.some((c) => c.estado === 'montado'));
    tiempos.push(s);
  }
  t.diagnostic(`a pie ${tiempos[0]!.toFixed(0)} s, montado ${tiempos[1]!.toFixed(0)} s`);
  assert.ok(tiempos[1]! < tiempos[0]!);
});

test('meses y horas', () => {
  for (const clase of ['yerra', 'trigo', 'esquila', 'tambo'] as const) {
    const { m, quien } = preparar(clase);
    const c = CALENDARIO[clase];
    const motivo = (mes: number, hora: number): string => {
      reloj(m, mes, hora, 1);
      arrimarse(m, quien as QuienVecino);
      return ofertas(m, quien).find((o) => o.clase === clase)!.motivo;
    };
    for (let mes = 0; mes < 12; mes++) assert.equal(motivo(mes, c.desde) === '', c.meses.includes(mes), `${clase} mes ${mes}`);
    for (let h = 0; h < 24; h++) assert.equal(motivo(c.meses[0]!, h) === '', h >= c.desde && h < c.hasta, `${clase} hora ${h}`);
    reloj(m, c.meses[0]!, c.hasta, 1);
    assert.equal(pedir(m, { tipo: 'sumarseFaena', clase, quien }), false);
    assert.equal(m.faena, null);
  }
});

test('quién ofrece qué, y a quién no', () => {
  const { m } = preparar('yerra');
  assert.deepEqual(ofertas(m, 'puestero').map((o) => o.clase), ['yerra', 'esquila']);
  assert.deepEqual(ofertas(m, 'chacarero').map((o) => o.clase), ['trigo', 'tambo']);
  assert.deepEqual(ofertas(m, 'pulpero'), []);
  assert.deepEqual(ofertas(m, 'nadie:9'), []);
  assert.notEqual(ofertas(m, 'chacarero')[0]!.motivo, '', 'está lejos');
  m.trato.puestero = -100;
  assert.match(ofertas(m, 'puestero')[0]!.motivo, /Con vos no/);
  m.trato.puestero = 0;
  m.jugador.bolsa = m.jugador.bolsa.filter((b) => b.articulo !== 'lazo');
  assert.match(ofertas(m, 'puestero')[0]!.motivo, /enlazar/);
  assert.equal(pedir(m, { tipo: 'dejarFaena' }), false);
});

test('una vez por temporada; el tambo, una por día', () => {
  for (const [clase, otraVez] of [['yerra', 8], ['trigo', 0], ['esquila', 10], ['tambo', 5]] as const) {
    const { m, quien } = preparar(clase);
    sumarse(m, clase, quien);
    assert.match(ofertas(m, quien).find((o) => o.clase === clase)!.motivo, /Ya estás/);
    assert.ok(pedir(m, { tipo: 'dejarFaena' }));
    const motivo = (): string => { arrimarse(m, quien as QuienVecino); return ofertas(m, quien).find((o) => o.clase === clase)!.motivo; };
    assert.match(motivo(), /ya/i);
    if (clase === 'trigo') { reloj(m, 0, 7); assert.match(motivo(), /ya/i, 'enero es la misma cosecha'); reloj(m, 11, 7, 1); }
    else if (clase === 'tambo') m.minuto += MINUTOS_DIA;
    else if (clase === 'yerra') reloj(m, otraVez, 7);
    else reloj(m, otraVez, 7, 1);
    assert.equal(motivo(), '', clase);
  }
});

test('cortes: a mano, por irse y por la hora, pagando lo hecho', () => {
  for (const corte of ['mano', 'lejos', 'hora'] as const) {
    const { m, quien } = preparar('esquila');
    sumarse(m, 'esquila', quien);
    Object.assign(m.faena!, { hechos: 2, aciertos: 1, golpes: 4 });
    if (corte === 'mano') pedir(m, { tipo: 'dejarFaena' });
    else if (corte === 'lejos') { poner(m, { x: m.faena!.pos.x + 520, y: m.faena!.pos.y }); sano(m); avanzar(m, QUIETO, DT); }
    else { reloj(m, 9, 16); sano(m); avanzar(m, QUIETO, DT); }
    assert.equal(m.faena, null, corte);
    assert.equal(m.jugador.plata, 4, corte);
    assert.ok(m.jugador.bolsa.some((b) => b.articulo === 'lana' && b.cantidad === 2), corte);
    assert.ok(m.jugador.cuerpo.sueno < 100);
    assert.deepEqual(puestosDe(m), []);
  }
});

test('sin lugar en la bolsa, queda en el suelo', () => {
  const { m, quien } = preparar('trigo');
  sumarse(m, 'trigo', quien);
  m.jugador.bolsa = [{ articulo: 'damajuana', cantidad: 3, nacio: 0, calidad: 1 }];
  Object.assign(m.faena!, { hechos: 2, avance: 1, aciertos: 1, golpes: 4 });
  pedir(m, { tipo: 'dejarFaena' });
  assert.ok(m.montones.some((q) => q.bolsa.some((b) => b.articulo === 'pan')));
});

test('en una estancia del país suma renombre', () => {
  const s = SITIOS.find((q) => q.clase === 'estancia')!;
  const m = nuevo();
  reloj(m, 3, 7);
  const g0 = s.gente[1]!;
  poner(m, { x: s.pos.x + g0.dx, y: s.pos.y + g0.dy + 20 });
  sano(m);
  avanzar(m, QUIETO, DT);
  const g = m.gente.find((q) => q.quien === `${s.id}:1`)!;
  poner(m, { x: g.pos.x, y: g.pos.y + 20 });
  assert.deepEqual(ofertas(m, g.quien).map((o) => o.clase), ['yerra', 'esquila']);
  const r = jugar(m, 'yerra', g.quien, true, true);
  assert.ok(r.m.renombre[s.id]! > 5);
  m.renombre[s.id] = -90;
});

test('guardado: la basura se descarta entera y las anotaciones están acotadas', () => {
  const { m, quien } = preparar('yerra');
  sumarse(m, 'yerra', quien);
  const bueno = JSON.parse(aTexto(m)!) as { faena: Record<string, unknown>; faenas: unknown };
  assert.ok(validarMundo(bueno)!.faena);
  const roto = (campo: string, valor: unknown): void => {
    const d = structuredClone(bueno);
    d.faena[campo] = valor;
    assert.equal(validarMundo(d)!.faena, null, `${campo}=${JSON.stringify(valor)}`);
  };
  for (const campo of Object.keys(bueno.faena)) for (const v of [null, -1, 'x', 1e12, {}, []]) roto(campo, v);
  roto('hechos', 4);
  roto('hechos', 1.5);
  roto('clase', 'trigo');
  roto('lugar', 'chacra');
  const bestias = bueno.faena['bestias'] as Record<string, unknown>[];
  for (const [k, v] of [['pos', { x: 0, y: 0 }], ['clase', 'oveja'], ['paso', 7], ['estado', 'volando'], ['espejo', 1]] as const) roto('bestias', [{ ...bestias[0]!, [k]: v }, ...bestias.slice(1)]);
  for (const faenas of [null, 3, 'x', []]) assert.deepEqual(validarMundo({ ...bueno, faenas })!.faenas, {});
  const muchas: Record<string, unknown> = { 'x/yerra': 1, 'chacra/yerra': 1, 'puesto/yerra/z': 1, 'puesto/yerra': -4, ['a'.repeat(100)]: 1, __proto__: 1 };
  for (const s of SITIOS.filter((q) => q.clase === 'estancia')) { muchas[`${s.id}/yerra`] = 1; muchas[`${s.id}/esquila`] = 1; }
  const n = Object.keys(validarMundo({ ...bueno, faenas: muchas })!.faenas);
  assert.ok(n.length <= 60 && n.every((k) => k.length <= 40 && k.startsWith('estancia-')));
});

test('lo que hay que dibujar, con sus nombres', () => {
  const vistos = new Set<string>();
  for (const clase of ['yerra', 'trigo', 'esquila', 'tambo'] as const) {
    const { m, quien } = preparar(clase);
    sumarse(m, clase, quien);
    for (const paso of [0, 1, 2]) {
      Object.assign(m.faena!, { hechos: paso, paso: clase === 'trigo' ? ['segar', 'trillar', 'aventar'][paso] : m.faena!.paso, avance: 0.5 });
      for (const p of puestosDe(m)) {
        assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
        vistos.add(p.cuadro);
      }
    }
  }
  assert.deepEqual([...vistos].sort(), ['balde', 'brasero-yerra', 'cerco', 'cerco-v', 'era', 'gavilla', 'parva', 'trigal-0', 'trigal-1', 'vellon']);
});
