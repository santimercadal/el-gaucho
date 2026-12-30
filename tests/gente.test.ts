/** La gente de los sitios y la del camino: quién está, qué se le puede pedir y cómo termina cada cruce. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ASPECTO_INICIAL, LIMITES, type Aspecto } from '../src/arte/personaje.ts';
import { sumarCaballo, montado } from '../src/sim/caballos.ts';
import { DATO, cargos, habitante, multa, noticia, nombreOficio, respuestaDe, saludoDe, temasDe, tratosDe, vistaCruce } from '../src/sim/charla-pais.ts';
import { accionCruce, correrCruces, hacerCruce, moverCruce, pedidoCruce } from '../src/sim/cruces.ts';
import { accionGente, correrGente, moverGente, pedidoGente, validarGente } from '../src/sim/gente.ts';
import { validarMundo } from '../src/sim/guardado.ts';
import { avanzar, pedir } from '../src/sim/mundo.ts';
import { CRUCE, PAISANOS, RENOMBRE, TOPES } from '../src/sim/numeros.ts';
import { OFICIOS, SITIOS, abierto, type OficioSitio, type Sitio } from '../src/sim/sitios.ts';
import { orillaCamino, orillaHonda } from '../src/sim/terreno.ts';
import { MINUTOS_DIA, MINUTOS_POR_SEGUNDO, fechaDe } from '../src/sim/tiempo.ts';
import type { ClaseCruce, Forastero, Mundo, Pedido } from '../src/sim/tipos.ts';
import { choque, lugarLibre } from '../src/sim/vivo.ts';
import { QUIETO, despejar, nuevo, poner } from './util.ts';

const LETRAS = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ0-9¿¡!?,.;:()\-—"' «»]+$/;
const sitio = (clase: Sitio['clase'], oficio?: OficioSitio): Sitio => SITIOS.find((s) => s.clase === clase && s.id !== 'montevideo' && abierto(s, 1797) && (!oficio || s.gente.some((g) => g.oficio === oficio)))!;
const de = (dia: number, hora: number): number => dia * MINUTOS_DIA + hora * 60;

/** Parado al lado de la persona de ese oficio, de día. */
function junto(oficio: OficioSitio, clase: Sitio['clase'], semilla = 1): { m: Mundo; g: Forastero; s: Sitio } {
  const m = nuevo(semilla);
  despejar(m);
  m.minuto = de(0, 10);
  const s = sitio(clase, oficio);
  poner(m, { x: s.pos.x, y: s.pos.y + 200 });
  moverGente(m, 0.05);
  const g = m.gente.find((q) => q.sitio === s.id && q.oficio === oficio)!;
  assert.ok(g, `${oficio} en ${s.id}`);
  poner(m, lugarLibre({ x: g.pos.x, y: g.pos.y + 20 }, choque(m)));
  moverGente(m, 0.05);
  return { m, g: m.gente.find((q) => q.quien === g.quien)!, s };
}

test('la gente aparece cerca, siempre igual, y se va de lejos', () => {
  const s = sitio('pueblo');
  const ver = (semilla: number): Forastero[] => {
    const m = nuevo(semilla);
    m.minuto = de(0, 10);
    poner(m, { x: s.pos.x, y: s.pos.y + 100 });
    moverGente(m, 0.05);
    return m.gente.filter((g) => g.sitio === s.id);
  };
  const a = ver(1);
  assert.ok(a.length >= 5);
  const quienes = (l: Forastero[]): string => JSON.stringify(l.map((g) => [g.quien, g.nombre, g.aspecto, g.pos]));
  assert.equal(quienes(ver(99)), quienes(a));
  const m = nuevo();
  m.minuto = de(0, 10);
  poner(m, { x: s.pos.x + 3000, y: s.pos.y });
  moverGente(m, 0.05);
  assert.ok(!m.gente.some((g) => g.sitio === s.id));
  poner(m, { x: s.pos.x, y: s.pos.y });
  moverGente(m, 0.05);
  // Entre aparecer y desaparecer hay un margen: el que ya estaba se queda.
  poner(m, { x: s.pos.x + PAISANOS.aparece + 150, y: s.pos.y });
  moverGente(m, 0.05);
  assert.ok(m.gente.some((g) => g.sitio === s.id));
  poner(m, { x: s.pos.x + PAISANOS.seVa + 700, y: s.pos.y });
  moverGente(m, 0.05);
  assert.ok(!m.gente.some((g) => g.sitio === s.id));
  for (const q of SITIOS) q.gente.forEach((_, n) => {
    const h = habitante(q, n);
    for (const [k, v] of Object.entries(h.aspecto)) assert.ok(v >= 0 && v < LIMITES[k as keyof Aspecto] && Number.isInteger(v), `${q.id} ${k}=${v}`);
  });
});

test('de noche casi todos están adentro; el soldado, la posta y los toldos no', () => {
  const quien = (s: Sitio, hora: number): string[] => {
    const m = nuevo();
    m.minuto = de(0, hora);
    poner(m, { x: s.pos.x, y: s.pos.y + 100 });
    moverGente(m, 0.05);
    return m.gente.filter((g) => g.sitio === s.id).map((g) => g.oficio);
  };
  assert.deepEqual(quien(sitio('pueblo', 'soldado'), 2), ['soldado']);
  assert.deepEqual(quien(sitio('posta'), 2), ['posta']);
  const t = sitio('toldos');
  assert.equal(quien(t, 2).length, t.gente.length);
});

test('el botón es para el más cercano, a pie, y miran al que llega', () => {
  const { m, g } = junto('pulpero', 'pueblo');
  assert.deepEqual(accionGente(m), { tipo: 'hablarCon', quien: g.quien });
  assert.equal(g.mirada.vista, 'frente');
  sumarCaballo(m, { pos: m.jugador.pos, semilla: 0.3 })!.estado = 'montado';
  assert.equal(accionGente(m), null);
  assert.equal(pedidoGente(m, { tipo: 'preguntarA', quien: g.quien, tema: 'noticias' }), false);
  assert.equal(pedidoGente(m, { tipo: 'comer', bulto: 0 }), null);
});

test('preguntar rumbos descubre la carta y nombra lugares; lejos o sin persona, no', () => {
  const { m, g } = junto('posta', 'posta');
  const antes = m.sabe.length;
  assert.match(respuestaDe(m, g.quien, 'rumbos').join(' '), /para el (norte|sur|este|oeste|nordeste|noroeste|sudeste|sudoeste)/);
  assert.equal(m.sabe.length, antes, 'la respuesta no cambia nada');
  assert.ok(pedir(m, { tipo: 'preguntarA', quien: g.quien, tema: 'rumbos' }));
  assert.ok(m.sabe.length > antes);
  assert.equal(pedir(m, { tipo: 'preguntarA', quien: g.quien, tema: 'inventado' }), false);
  assert.equal(pedir(m, { tipo: 'preguntarA', quien: 'nadie:0', tema: 'rumbos' }), false);
  poner(m, { x: g.pos.x + 90, y: g.pos.y });
  assert.equal(pedir(m, { tipo: 'preguntarA', quien: g.quien, tema: 'rumbos' }), false);
});

test('el pulpero compra cueros y vende, con sus rechazos', () => {
  const { m, g } = junto('pulpero', 'pueblo');
  m.jugador.bolsa = [{ articulo: 'cuero', cantidad: 1, nacio: 0, calidad: 1 }, { articulo: 'cueroMarcado', cantidad: 1, nacio: 0, calidad: 1 }, { articulo: 'palo', cantidad: 1, nacio: 0, calidad: 1 }];
  const t = tratosDe(m, g.quien);
  assert.deepEqual(t.compra.map((o) => o.bulto), [0, 1]);
  assert.ok(t.compra[0]!.precio > t.compra[1]!.precio && t.cambio === null && t.caballo === null);
  assert.equal(pedir(m, { tipo: 'venderA', quien: g.quien, bulto: 2 }), false);
  assert.ok(pedir(m, { tipo: 'venderA', quien: g.quien, bulto: 1 }));
  assert.ok(m.buscado > 0);
  assert.ok(pedir(m, { tipo: 'venderA', quien: g.quien, bulto: 0 }));
  const precio = tratosDe(m, g.quien).venta.find((v) => v.articulo === 'hacha')!.precio;
  m.jugador.plata = precio - 1;
  assert.equal(pedir(m, { tipo: 'comprarA', quien: g.quien, articulo: 'hacha' }), false);
  assert.equal(pedir(m, { tipo: 'comprarA', quien: g.quien, articulo: 'cuero' }), false);
  m.jugador.plata = precio;
  assert.ok(pedir(m, { tipo: 'comprarA', quien: g.quien, articulo: 'hacha' }));
  assert.equal(m.jugador.plata, 0);
  m.jugador.plata = 999;
  m.jugador.bolsa = Array.from({ length: TOPES.bultos }, () => ({ articulo: 'palo' as const, cantidad: 99, nacio: 0, calidad: 1 }));
  assert.equal(pedir(m, { tipo: 'comprarA', quien: g.quien, articulo: 'hacha' }), false);
  assert.equal(m.jugador.plata, 999);
});

test('nadie gana comprando y revendiendo, en ningún sitio ni con ningún renombre', () => {
  const m = nuevo();
  const compra = new Map<string, number>();
  const venta = new Map<string, number>();
  let caballoBarato = 99;
  let caballoCaro = 0;
  for (const s of SITIOS) for (const g of s.gente) {
    if (!abierto(s, 1797)) continue;
    for (const ren of [-59, 0, 100]) {
      m.renombre = { [s.id]: ren };
      m.gente = [{ quien: 'q', sitio: s.id, oficio: g.oficio, nombre: 'x', aspecto: ASPECTO_INICIAL, pos: s.pos, mirada: { vista: 'frente', espejo: false, paso: 0 } }];
      m.caballos = [];
      sumarCaballo(m, { pos: s.pos, semilla: 0.5 });
      m.jugador.bolsa = (['lazo', 'facon', 'hacha', 'yuyos', 'galleta', 'recado'] as const).map((articulo) => ({ articulo, cantidad: 1, nacio: 0, calidad: 1 }));
      const t = tratosDe(m, 'q');
      for (const o of t.compra) { const a = m.jugador.bolsa[o.bulto]!.articulo; compra.set(a, Math.max(compra.get(a) ?? 0, o.precio)); }
      for (const o of t.venta) venta.set(o.articulo, Math.min(venta.get(o.articulo) ?? 999, o.precio));
      if (t.caballo) caballoBarato = Math.min(caballoBarato, t.caballo.precio);
      for (const o of t.compraCaballos) caballoCaro = Math.max(caballoCaro, o.precio);
    }
  }
  for (const [a, p] of compra) assert.ok(p <= (venta.get(a) ?? 999), `${a}: ${p} contra ${venta.get(a)}`);
  assert.ok(caballoCaro < caballoBarato);
});

test('en la posta se compra, se cambia y se vende el caballo', () => {
  const { m, g } = junto('posta', 'posta');
  assert.equal(pedir(m, { tipo: 'cambiarCaballo', quien: g.quien }), false, 'sin caballo');
  const t = tratosDe(m, g.quien);
  m.jugador.plata = t.caballo!.precio - 1;
  assert.equal(pedir(m, { tipo: 'comprarCaballo', quien: g.quien }), false);
  m.jugador.plata = 100;
  assert.ok(pedir(m, { tipo: 'comprarCaballo', quien: g.quien }));
  const c = m.caballos[0]!;
  assert.equal(c.pelaje, t.caballo!.pelaje);
  assert.equal(pedir(m, { tipo: 'cambiarCaballo', quien: g.quien }), false, 'está entero');
  c.fondo = 20;
  c.recado = true;
  c.carga = [{ articulo: 'cuero', cantidad: 2, nacio: 0, calidad: 1 }];
  m.jugador.plata = 3;
  assert.equal(pedir(m, { tipo: 'cambiarCaballo', quien: g.quien }), false, 'sin plata');
  m.jugador.plata = 10;
  assert.ok(pedir(m, { tipo: 'cambiarCaballo', quien: g.quien }));
  const fresco = m.caballos[0]!;
  assert.ok(m.caballos.length === 1 && fresco.id !== c.id && fresco.fondo === 100 && fresco.mansedumbre === 100 && fresco.recado && fresco.carga.length === 1);
  assert.equal(m.jugador.plata, 6);
  assert.equal(pedir(m, { tipo: 'venderCaballo', quien: g.quien, caballo: fresco.id }), false, 'con recado');
  fresco.recado = false;
  fresco.carga = [];
  assert.equal(pedir(m, { tipo: 'venderCaballo', quien: g.quien, caballo: 999 }), false);
  const limpio = tratosDe(m, g.quien).compraCaballos[0]!.precio;
  fresco.robado = true;
  assert.ok(tratosDe(m, g.quien).compraCaballos[0]!.precio < limpio);
  assert.ok(pedir(m, { tipo: 'venderCaballo', quien: g.quien, caballo: fresco.id }));
  assert.equal(m.caballos.length, 0);
  assert.ok(m.renombre[g.sitio]! < RENOMBRE.trato + RENOMBRE.caballo);
  m.jugador.plata = 999;
  for (let i = 0; i < TOPES.caballos; i++) sumarCaballo(m, { pos: g.pos, semilla: 0.1 });
  assert.equal(pedir(m, { tipo: 'comprarCaballo', quien: g.quien }), false, 'sin lugar');
});

test('en los toldos el cambio es por una damajuana', () => {
  const { m, g } = junto('cacique', 'toldos');
  const c = sumarCaballo(m, { pos: g.pos, semilla: 0.2 })!;
  c.fondo = 10;
  assert.equal(tratosDe(m, g.quien).cambio, 0);
  assert.equal(pedir(m, { tipo: 'cambiarCaballo', quien: g.quien }), false);
  m.jugador.bolsa = [{ articulo: 'damajuana', cantidad: 1, nacio: 0, calidad: 1 }];
  assert.ok(pedir(m, { tipo: 'cambiarCaballo', quien: g.quien }));
  assert.equal(m.jugador.bolsa.length, 0);
});

test('el renombre decide el trato, se hace las paces una vez por día y se olvida', () => {
  const { m, g, s } = junto('pulpero', 'pueblo');
  m.renombre[s.id] = -90;
  assert.deepEqual(tratosDe(m, g.quien).venta, []);
  assert.deepEqual(temasDe(m, g.quien).map((t) => t.id), ['paces']);
  assert.equal(pedir(m, { tipo: 'comprarA', quien: g.quien, articulo: 'galleta' }), false);
  assert.ok(pedir(m, { tipo: 'preguntarA', quien: g.quien, tema: 'paces' }));
  assert.ok(pedir(m, { tipo: 'preguntarA', quien: g.quien, tema: 'paces' }));
  assert.equal(m.renombre[s.id], -90 + RENOMBRE.paces);
  const antes = m.minuto;
  m.minuto += MINUTOS_DIA * 100;
  correrGente(m, antes);
  assert.deepEqual(m.renombre, {});
});

test('robar un caballo a la vista se paga en el sitio; el soldado conoce al muy buscado', () => {
  const { m, g, s } = junto('soldado', 'pueblo');
  const c = sumarCaballo(m, { pos: m.jugador.pos, semilla: 0.2 })!;
  moverGente(m, 0.05);
  c.robado = true;
  moverGente(m, 0.05);
  assert.equal(m.renombre[s.id], RENOMBRE.robo);
  assert.equal(pedir(m, { tipo: 'comprarA', quien: g.quien, articulo: 'galleta' }), false);
  assert.equal(m.cruce, null);
  m.buscado = 80;
  moverGente(m, 0.05);
  const q = m.cruce as Mundo['cruce'];
  assert.ok(q?.clase === 'partida' && q.estado === 'persigue');
});

// ---------- Cruces ----------
/** Campo abierto sobre seco, lejos del pago y de todo. */
const CAMPO = ((): { x: number; y: number } => {
  const m = nuevo();
  for (let y = -30_000; y < -10_000; y += 500) for (let x = 0; x < 20_000; x += 500) {
    let bien = orillaHonda(x, y) > 700 && orillaCamino(x, y) > 100 && !SITIOS.some((s) => Math.hypot(s.pos.x - x, s.pos.y - y) < 2000);
    for (let i = -700; i <= 700 && bien; i += 35) for (let j = -100; j <= 100; j += 50) if (!choque(m)(x + i, y + j)) { bien = false; break; }
    if (bien) return { x, y };
  }
  throw new Error('no hay campo');
})();
/** Con alguien de esa clase ya al lado, esperando. */
function frente(clase: ClaseCruce, semilla = 3): Mundo {
  const m = nuevo(semilla);
  despejar(m);
  m.minuto = de(0, 10);
  m.jugador.plata = 100;
  poner(m, CAMPO);
  assert.ok(hacerCruce(m, clase, { x: CAMPO.x + 40, y: CAMPO.y }));
  moverCruce(m, 0.05);
  assert.equal(m.cruce!.estado, 'espera');
  assert.deepEqual(accionCruce(m), { tipo: 'verCruce' });
  return m;
}
const opciones = (m: Mundo): string[] => vistaCruce(m)!.opciones.map((o) => `${o.que}${o.articulo ? `:${o.articulo}` : ''}`);
const cruce = (m: Mundo, que: Extract<Pedido, { tipo: 'cruce' }>['que'], articulo?: 'galleta'): boolean => pedir(m, { tipo: 'cruce', que, ...(articulo ? { articulo } : {}) });
const seguirAndando = (m: Mundo, segundos: number, dir = { x: 0, y: 0 }): void => {
  for (let i = 0; i < segundos / 0.05; i++) { avanzar(m, { ...QUIETO, dir }, 0.05); m.jugador.cuerpo = { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 }; m.clima = 'despejado'; }
};

test('aparecen solo viajando lejos del pago, fuera de la vista, pocas veces por hora y siempre igual', () => {
  const viajar = (semilla: number, desde: { x: number; y: number }, segundos: number): { veces: number; lista: string[] } => {
    const m = nuevo(semilla);
    m.minuto = de(0, 10);
    const lista: string[] = [];
    for (let t = 0; t < segundos; t++) {
      const antes = m.minuto;
      m.minuto += MINUTOS_POR_SEGUNDO;
      poner(m, { x: desde.x + (t % 2), y: desde.y });
      correrCruces(m, antes);
      if (m.cruce) {
        const d = Math.hypot(m.cruce.pos.x - m.jugador.pos.x, m.cruce.pos.y - m.jugador.pos.y);
        assert.ok(d >= CRUCE.desde && d <= CRUCE.hasta + 2 && choque(m)(m.cruce.pos.x, m.cruce.pos.y), `${d}`);
        lista.push(`${t} ${m.cruce.clase} ${m.cruce.nombre}`);
        m.cruce = null;
      }
    }
    return { veces: lista.length, lista };
  };
  const a = viajar(7, CAMPO, 3600);
  assert.ok(a.veces >= 2 && a.veces <= 8, `${a.veces}`);
  assert.deepEqual(viajar(7, CAMPO, 3600).lista, a.lista);
  assert.equal(viajar(7, { x: 1000, y: 700 }, 3600).veces, 0);
  const quieto = nuevo();
  poner(quieto, CAMPO);
  for (let i = 0; i < 2000; i++) { const antes = quieto.minuto; quieto.minuto += 5; correrCruces(quieto, antes); }
  assert.equal(quieto.cruce, null);
});

test('el que viene llega y el que se deja atrás se va', () => {
  const m = nuevo();
  despejar(m);
  poner(m, CAMPO);
  hacerCruce(m, 'chasque', { x: CAMPO.x + 450, y: CAMPO.y });
  seguirAndando(m, 12);
  assert.equal(m.cruce?.estado, 'espera');
  poner(m, { x: CAMPO.x - 200, y: CAMPO.y });
  seguirAndando(m, 0.1);
  assert.equal(m.cruce?.estado, 'seVa');
  assert.equal(vistaCruce(m), null);
  seguirAndando(m, 20);
  assert.equal(m.cruce, null);
});

test('tropero, chasque y mercachifle', () => {
  let m = frente('tropero');
  assert.deepEqual(opciones(m), ['hablar', 'pagar', 'seguir']);
  const sabe = m.visto.join();
  assert.ok(cruce(m, 'hablar'));
  assert.notEqual(m.visto.join(), sabe);
  assert.ok(cruce(m, 'pagar'));
  assert.ok(m.jugador.plata > 100);
  assert.equal(cruce(m, 'pagar'), false, 'una sola vez');
  assert.ok(cruce(m, 'seguir'));
  assert.equal(cruce(m, 'seguir'), false);

  m = frente('chasque');
  assert.equal(cruce(m, 'comprar'), false);
  assert.ok(cruce(m, 'hablar'));
  assert.match(vistaCruce(m)!.parrafos.join(' '), /blandengues/);
  assert.deepEqual(opciones(m), ['seguir']);

  m = frente('mercachifle');
  assert.ok(cruce(m, 'comprar', 'galleta'));
  assert.equal(m.jugador.plata, 98);
  m.jugador.plata = 0;
  assert.equal(cruce(m, 'comprar', 'galleta'), false);
  m.jugador.bolsa = [{ articulo: 'cuero', cantidad: 1, nacio: 0, calidad: 1 }];
  assert.ok(pedir(m, { tipo: 'cruce', que: 'comprar', articulo: 'cuero' }));
  assert.ok(m.jugador.plata > 0 && !m.jugador.bolsa.length);
});

test('la familia pide o da', () => {
  const vistos = new Set<string>();
  for (let semilla = 1; semilla < 40 && vistos.size < 4; semilla++) {
    const m = frente('familia', semilla);
    const c = m.cruce!;
    if (c.pide) {
      m.jugador.bolsa = [{ articulo: 'galleta', cantidad: 1, nacio: 0, calidad: 1 }];
      const que = vistos.has('pagar') ? (vistos.has('comprar') ? 'negarse' : 'comprar') : 'pagar';
      if (que === 'pagar') { m.jugador.plata = 0; assert.equal(cruce(m, 'pagar'), false); m.jugador.plata = 100; }
      assert.ok(cruce(m, que, que === 'comprar' ? 'galleta' : undefined));
      assert.equal(m.jugador.plata, que === 'pagar' ? 100 - c.pide : 100);
      assert.equal(m.fama > 0, que !== 'negarse');
      vistos.add(que);
    } else {
      assert.ok(cruce(m, 'hablar'));
      assert.ok(m.jugador.bolsa.some((b) => b.articulo === 'galleta'));
      vistos.add('hablar');
    }
  }
  assert.equal(vistos.size, 4);
});

test('el matrero: pagar, pelear sin morir o rajar a caballo', () => {
  let m = frente('matrero');
  const pide = m.cruce!.pide;
  assert.deepEqual(opciones(m), ['pagar', 'negarse']);
  assert.ok(cruce(m, 'pagar'));
  assert.equal(m.jugador.plata, 100 - pide);
  const fin = new Set<boolean>();
  for (let semilla = 1; semilla < 30 && fin.size < 2; semilla++) {
    m = frente('matrero', semilla);
    m.jugador.cuerpo.salud = 8;
    assert.ok(cruce(m, 'negarse'));
    assert.ok(m.jugador.cuerpo.salud >= CRUCE.piso && !m.muerte);
    fin.add(m.jugador.plata === 100);
  }
  assert.equal(fin.size, 2);
  m = frente('matrero');
  sumarCaballo(m, { pos: m.jugador.pos, semilla: 0.3 })!.estado = 'montado';
  assert.ok(cruce(m, 'seguir'));
  assert.equal(m.jugador.plata, 100);
  // Si no se contesta, primero avisa.
  m = frente('matrero');
  const c = m.cruce!;
  m.minuto = c.hasta - 1;
  moverCruce(m, 0.05);
  assert.equal(c.estado, 'espera');
  assert.equal(m.jugador.cuerpo.salud, 100);
  m.minuto = c.hasta + 1;
  moverCruce(m, 0.05);
  assert.equal(c.estado, 'seVa');
});

test('charrúas: avisan, truecan y desconfían del que anda con las partidas', () => {
  const m = frente('charruas');
  assert.ok(cruce(m, 'hablar'));
  m.jugador.bolsa = [{ articulo: 'damajuana', cantidad: 1, nacio: 0, calidad: 1 }];
  assert.ok(pedir(m, { tipo: 'cruce', que: 'comprar', articulo: 'damajuana' }));
  assert.deepEqual(m.jugador.bolsa.map((b) => b.articulo), ['yuyos', 'lazo']);
  assert.ok(pedir(m, { tipo: 'cruce', que: 'comprar', articulo: 'lazo' }));
  m.sabidos.push(DATO);
  assert.deepEqual(opciones(m), ['seguir']);
});

test('la partida mira cueros marcados y caballo robado, cobra y saca lo ajeno', () => {
  let m = frente('partida');
  assert.equal(multa(m), 0);
  assert.deepEqual(opciones(m), ['hablar', 'pagar', 'seguir']);
  assert.ok(cruce(m, 'hablar'));
  assert.ok(cruce(m, 'pagar'));
  assert.ok(m.sabidos.includes(DATO) && m.jugador.plata === 105);

  m = frente('partida');
  const c = sumarCaballo(m, { pos: m.jugador.pos, semilla: 0.3, recado: true })!;
  Object.assign(c, { estado: 'montado', robado: true, carga: [{ articulo: 'cueroMarcado', cantidad: 2, nacio: 0, calidad: 1 }] });
  m.jugador.bolsa = [{ articulo: 'cueroSecoMarcado', cantidad: 1, nacio: 0, calidad: 1 }];
  m.buscado = 50;
  assert.deepEqual([cargos(m).buscado, cargos(m).cueros, cargos(m).caballo], [true, 3, c]);
  assert.deepEqual(opciones(m), ['pagar', 'hablar', 'negarse']);
  const debe = multa(m);
  assert.ok(cruce(m, 'pagar'));
  assert.equal(m.jugador.plata, 100 - debe);
  assert.ok(!m.caballos.length && !m.jugador.bolsa.length && !montado(m) && m.buscado === 0);

  const factores = new Set<number>();
  for (let semilla = 1; semilla < 30 && factores.size < 2; semilla++) {
    m = frente('partida', semilla);
    m.buscado = 90;
    const antes = multa(m);
    assert.ok(cruce(m, 'hablar'));
    assert.equal(cruce(m, 'hablar'), false);
    assert.ok(cruce(m, 'pagar'));
    factores.add(Math.round((100 - m.jugador.plata) / antes));
  }
  assert.equal(factores.size, 2);
});

test('toda persecución termina: te alcanzan, te pierden o se cansan', () => {
  const huir = (preparar: (m: Mundo) => void): { m: Mundo; segundos: number; alcanzado: boolean } => {
    const m = frente('partida');
    m.buscado = 90;
    preparar(m);
    assert.ok(cruce(m, 'negarse'));
    assert.equal(m.cruce!.estado, 'persigue');
    assert.equal(accionCruce(m), null);
    assert.equal(cruce(m, 'pagar'), false);
    assert.deepEqual(vistaCruce(m)!.opciones, []);
    let segundos = 0;
    while (m.cruce?.estado === 'persigue' && segundos < 60) { seguirAndando(m, 0.5, { x: -1, y: 0 }); segundos += 0.5; }
    return { m, segundos, alcanzado: (m.cruce as Mundo['cruce'])?.estado === 'espera' };
  };
  // A pie y a campo abierto no hay caso.
  const aPie = huir(() => {});
  assert.ok(aPie.alcanzado && aPie.segundos < 20);
  const debe = multa(aPie.m);
  assert.deepEqual(opciones(aPie.m), ['pagar']);
  assert.ok(cruce(aPie.m, 'pagar'));
  assert.equal(aPie.m.jugador.plata, 100 - debe * 2);
  // Con un buen caballo, al galope, se los deja.
  const galope = frente('partida');
  galope.buscado = 90;
  const c = sumarCaballo(galope, { pos: galope.jugador.pos, semilla: 0.3 })!;
  Object.assign(c, { estado: 'montado', ligereza: 1.1 });
  assert.ok(cruce(galope, 'negarse'));
  let t = 0;
  while (galope.cruce?.estado === 'persigue' && t < 60) { avanzar(galope, { dir: { x: -1, y: 0 }, accion: false, agachado: true }, 0.05); t += 0.05; }
  assert.equal((galope.cruce as Mundo['cruce'])?.estado, 'seVa');
  assert.ok(t <= CRUCE.tope + 1);
  // Y aunque nunca se los pierda de otra forma, abandonan.
  const m = frente('partida');
  m.buscado = 90;
  assert.ok(cruce(m, 'negarse'));
  const q = m.cruce!;
  for (let i = 0; i < 1000 && q.estado === 'persigue'; i++) { poner(m, { x: q.pos.x + 200, y: q.pos.y }); moverCruce(m, 0.05); }
  assert.equal(q.estado, 'seVa');
});

// ---------- Guardado y textos ----------
test('el renombre guardado se valida entero', () => {
  const m = nuevo();
  const s = sitio('posta').id;
  for (const basura of [null, 3, 'x', [], { renombre: null }, { renombre: [1, 2] }, { renombre: 'a' }, { renombre: { nada: 5, [s]: 999, __proto__: 3 } }, { renombre: { [s]: '4' } }]) {
    validarGente(basura, m);
    assert.deepEqual(m.renombre, {});
  }
  validarGente(JSON.parse(`{"renombre":{"${s}":-30,"constructor":9,"__proto__":9}}`), m);
  assert.deepEqual(m.renombre, { [s]: -30 });
  assert.deepEqual(validarMundo(JSON.parse(JSON.stringify({ version: 4, ...m })))!.renombre, m.renombre);
});

test('todos los textos, de todos, entre 1797 y 1828, salen y usan solo letras del juego', () => {
  let largo = 0;
  const leer = (t: string, que: string): void => { largo++; assert.ok(LETRAS.test(t), `${que}: «${t}»`); };
  for (const o of OFICIOS) leer(nombreOficio(o), o);
  const m = nuevo();
  m.jugador.bolsa = (['damajuana', 'galleta', 'cuero', 'cueroSeco', 'suela', 'alhaja'] as const).map((articulo) => ({ articulo, cantidad: 1, nacio: 0, calidad: 1 }));
  const gente = SITIOS.filter((s) => s.id === 'montevideo' || s === sitio(s.clase, s.gente[0]!.oficio)).concat(OFICIOS.map((o) => SITIOS.find((s) => s.gente.some((g) => g.oficio === o))!));
  const caso = (dia: number, hora: number, clima: Mundo['clima'], ren: number, buscado: number, caballo: 'no' | 'montado' | 'robado', agua: number): void => {
    m.minuto = de(dia, hora);
    Object.assign(m, { clima, buscado, crecida: { chica: agua, grande: 0 }, caballos: [], sabidos: ren > 50 ? [DATO] : [] });
    for (const s of gente) s.gente.forEach((p, n) => {
      const h = habitante(s, n);
      m.renombre = ren ? { [s.id]: ren } : {};
      m.gente = [{ quien: `${s.id}:${n}`, sitio: s.id, oficio: p.oficio, nombre: h.nombre, aspecto: h.aspecto, pos: s.pos, mirada: { vista: 'frente', espejo: false, paso: 0 } }];
      m.caballos = [];
      if (caballo !== 'no') sumarCaballo(m, { pos: s.pos, semilla: 0.6 })!.robado = caballo === 'robado';
      const quien = m.gente[0]!.quien;
      leer(h.nombre, quien);
      leer(saludoDe(m, quien), quien);
      for (const t of temasDe(m, quien)) {
        assert.ok(t.id.length <= TOPES.largoTema);
        leer(t.pregunta, quien);
        const r = respuestaDe(m, quien, t.id);
        assert.ok(r.length, `${quien} ${t.id}`);
        for (const pagina of r) leer(pagina, `${quien} ${t.id}`);
      }
    });
  };
  const casos: Parameters<typeof caso>[] = [
    [0, 10, 'despejado', 0, 0, 'no', 0], [0, 2, 'lluvia', -30, 50, 'montado', 80], [0, 12, 'tormenta', -90, 90, 'robado', 0],
    [0, 21, 'nublado', 60, 20, 'montado', 0], [0, 15, 'despejado', 0, 0, 'robado', 0], [0, 9, 'lluvia', 0, 0, 'montado', 0],
  ];
  // Un día es un mes: de marzo de 1797 a diciembre de 1828.
  for (let dia = 0; fechaDe(de(dia, 0)).anio <= 1828; dia++) {
    const f = fechaDe(de(dia, 10));
    leer(noticia(f), `${f.mes}/${f.anio}`);
    if (dia % 7 === 0) for (const c of casos) caso(dia, ...(c.slice(1) as [number, Mundo['clima'], number, number, 'no' | 'montado' | 'robado', number]));
    if (dia % 5) continue;
    for (const clase of ['tropero', 'chasque', 'mercachifle', 'familia', 'matrero', 'partida', 'charruas'] as const) {
      for (const buscado of [0, 90]) {
        Object.assign(m, { minuto: de(dia, dia % 24), clima: dia % 2 ? 'lluvia' : 'despejado', buscado, cruce: null, caballos: [], sabidos: dia % 3 ? [] : [DATO], gente: [] });
        poner(m, CAMPO);
        const c = hacerCruce(m, clase, { x: CAMPO.x + 40, y: CAMPO.y })!;
        leer(c.nombre, clase);
        for (const estado of ['viene', 'espera', 'persigue'] as const) {
          if (estado === 'persigue' && clase !== 'partida') continue;
          c.estado = estado;
          const v = vistaCruce(m)!;
          assert.ok(v.parrafos.length && (v.opciones.length || estado === 'persigue'), clase);
          leer(v.titulo, clase);
          v.parrafos.forEach((p) => leer(p, clase));
          v.opciones.forEach((o) => leer(o.rotulo, clase));
          if (estado !== 'espera') continue;
          for (const o of v.opciones.filter((o) => o.que === 'hablar')) pedidoCruce(m, { tipo: 'cruce', que: o.que });
          vistaCruce(m)?.parrafos.forEach((p) => leer(p, clase));
        }
      }
    }
    m.cruce = null;
  }
  assert.ok(largo > 5000);
});
