/** Saberes y destrezas: cada una cambia lo que dice, el tope de dos ramas, quien enseña y el panel. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dibujarCarta } from '../src/arte/carta.ts';
import { ASPECTO_INICIAL } from '../src/arte/personaje.ts';
import { responder } from '../src/escenas/elegir.ts';
import { armar, type Estado } from '../src/escenas/paneles.ts';
import { avisosDe } from '../src/sim/avisos.ts';
import { caballoNuevo, cabalgar, correrCaballos, moverCaballos, pedidoCaballo, sumarCaballo, tirarLazo, tocarCaballo } from '../src/sim/caballos.ts';
import { anotaciones, moverCarta } from '../src/sim/carta.ts';
import { precioMercachifle, tratosDe } from '../src/sim/charla-pais.ts';
import { hacerCruce, moverCruce } from '../src/sim/cruces.ts';
import { DESTREZAS, RAMAS, aprende, aprendeVos, franjaLazo, maestroDe, puede, type IdDestreza } from '../src/sim/destrezas.ts';
import { carnear } from '../src/sim/ganado.ts';
import { cargar, guardar } from '../src/sim/guardado.ts';
import { sinSaber } from '../src/sim/hijos.ts';
import { aRefugio, resguardo } from '../src/sim/lugares.ts';
import { OBJETOS, type Punto } from '../src/sim/mapa.ts';
import { cara } from '../src/sim/mesa.ts';
import { pedir } from '../src/sim/mundo.ts';
import { DESTREZA, ENSENA } from '../src/sim/numeros-gente.ts';
import { CABALLO, CRUCE, LAZO, OBRAS, TRATO } from '../src/sim/numeros.ts';
import { trabajarObra } from '../src/sim/obras.ts';
import { PASOS_RIO } from '../src/sim/pais.ts';
import { ve } from '../src/sim/peones.ts';
import { empezarPinas, golpear } from '../src/sim/pinas.ts';
import { SITIOS, abierto } from '../src/sim/sitios.ts';
import { MINUTOS_DIA } from '../src/sim/tiempo.ts';
import { SABERES, type Mundo, type Saber } from '../src/sim/tipos.ts';
import { precios } from '../src/sim/trato.ts';
import { contesta, entra } from './paneles-util.ts';
import { cercanos } from '../src/sim/zonas.ts';
import { carteles, despejar, nuevo } from './util.ts';

/** Un mundo sin nada de eso, o con justo esa destreza abierta. */
function mundo(con?: IdDestreza, semilla = 1): Mundo {
  const m = nuevo(semilla);
  despejar(m);
  m.yo.sabe = sinSaber();
  if (con) { const d = DESTREZAS.find((q) => q.id === con)!; m.yo.sabe[d.saber] = d.umbral; }
  return m;
}
/** Lo mismo sin y con la destreza. */
function sinYCon<T>(id: IdDestreza, f: (m: Mundo) => T): [T, T] {
  return [f(mundo()), f(mundo(id))];
}
const LEJOS: Punto = { x: 6000, y: -6000 };
const poner = (m: Mundo, p: Punto): void => { m.jugador.pos = { ...p }; };

test('son veinte destrezas, cuatro por rama, y todo saber está en alguna', () => {
  assert.equal(DESTREZAS.length, 20);
  for (const r of RAMAS) assert.equal(DESTREZAS.filter((q) => q.rama === r.id).length, 4, r.id);
  assert.deepEqual(RAMAS.flatMap((r) => r.saberes).sort(), [...SABERES].sort());
  for (const q of DESTREZAS) assert.ok(RAMAS.find((r) => r.id === q.rama)!.saberes.includes(q.saber), q.id);
});

test('al abrirse una destreza sale el cartel, una vez', () => {
  const m = mundo();
  m.yo.sabe.lazo = 14;
  aprendeVos(m, 'lazo', 3);
  assert.match(carteles(avisosDe(m)), /Lazo firme/);
  avisosDe(m).length = 0;
  aprendeVos(m, 'lazo', 3);
  assert.equal(avisosDe(m).length, 0);
});

test('con dos ramas pasadas de 60, las otras suben a la cuarta parte; los hijos no', () => {
  const sube = (fuertes: Saber[], tope: boolean): number => {
    const s = sinSaber();
    for (const k of fuertes) s[k] = 80;
    s.monte = 60;
    aprende(s, 'monte', 10, tope);
    return s.monte - 60;
  };
  const libre = sube(['caballo'], true);
  assert.ok(Math.abs(sube(['caballo', 'pelea'], true) - libre * DESTREZA.resto) < 0.01);
  assert.equal(sube(['caballo', 'pelea'], false), libre);
  // Las dos fuertes siguen subiendo entero; dos saberes de la misma rama cuentan una vez.
  const s = sinSaber();
  Object.assign(s, { caballo: 80, pelea: 70, monte: 61, campo: 65, lazo: 65 });
  const antes = s.pelea;
  aprende(s, 'pelea', 10, true);
  assert.ok(Math.abs(s.pelea - antes - 10 * (1 - antes / 125)) < 0.01);
  assert.equal(sube(['campo', 'lazo'], true), libre);
});

test('partida vieja sin los saberes nuevos: entran en cero', () => {
  let texto = '';
  assert.ok(guardar(nuevo(), { getItem: () => '', setItem: (_k, v) => { texto = v; } }));
  const dato = JSON.parse(texto) as { yo: { sabe: Record<string, number> } };
  delete dato.yo.sabe['pelea'];
  delete dato.yo.sabe['monte'];
  dato.yo.sabe['campo'] = 40;
  const leido = cargar({ getItem: () => JSON.stringify(dato), setItem: () => {} })!;
  assert.equal(leido.yo.sabe.pelea, 0);
  assert.equal(leido.yo.sabe.monte, 0);
  assert.equal(leido.yo.sabe.campo, 40);
});

// ---------- Campo ----------
test('lazo firme: un tiro que erraba, entra', () => {
  const [sin, con] = sinYCon('lazoFirme', (m) => {
    poner(m, LEJOS);
    m.caballos = [caballoNuevo({ id: 7, pos: { x: LEJOS.x + 30, y: LEJOS.y }, semilla: 0.3, dueno: 'nadie', manso: 0 })];
    tirarLazo(m, 7, LAZO.desde - 0.04);
    return m.caballos[0]!.estado;
  });
  assert.equal(sin, 'asustado');
  assert.equal(con, 'enlazado');
  const [a, b] = sinYCon('lazoFirme', (m) => franjaLazo(m));
  assert.ok(b[0] < a[0] && b[1] > a[1]);
});

test('cuchillo parejo: los cortes no arruinan el cuero', () => {
  const [sin, con] = sinYCon('cuchilloParejo', (m) => {
    const v = m.vacas[0]!;
    v.cortes = 4;
    m.jugador.bolsa = [];
    carnear(m, v);
    return m.jugador.bolsa.find((b) => b.articulo.startsWith('cuero'))!.calidad;
  });
  assert.ok(sin < 1);
  assert.equal(con, 1);
});

test('buenas manos: la obra se levanta en un tercio menos', () => {
  const [sin, con] = sinYCon('buenasManos', (m) => {
    m.obras.push({ id: 900, clase: 'fogon', pos: { ...LEJOS }, puesto: { ...OBRAS.fogon.cuesta }, avance: 0, estado: 100, cueros: [], sol: 0, desde: 0, hasta: 0, cosecha: 0 });
    trabajarObra(m, 'levantar', 900, 1);
    return m.obras.at(-1)!.avance;
  });
  assert.ok(sin > 0);
  assert.ok(Math.abs(con / sin - 1.5) < 0.01);
});

test('baqueano: ve más al llegar y anota los pasos antes de ir', () => {
  const [sin, con] = sinYCon('baqueano', (m) => {
    m.visto.fill(0);
    poner(m, PASOS_RIO[3]!.pos);
    moverCarta(m);
    return { visto: m.visto.reduce((n, w) => n + w.toString(2).split('1').length - 1, 0), pasos: anotaciones(m).filter((q) => q.signo === 'paso').length };
  });
  assert.ok(con.visto > sin.visto);
  assert.equal(sin.pasos, 0);
  assert.ok(con.pasos > 0);
});

// ---------- Caballo ----------
test('en pelo: sin recado se cansa como con recado', () => {
  const [sin, con] = sinYCon('enPelo', (m) => {
    poner(m, LEJOS);
    const c = sumarCaballo(m, { pos: LEJOS, semilla: 0.4, manso: 100 })!;
    c.recado = false;
    assert.ok(pedidoCaballo(m, { tipo: 'montar' }));
    cabalgar(m, c, { x: 1, y: 0 }, false, 2);
    return 100 - c.fondo;
  });
  assert.ok(Math.abs(sin / con - CABALLO.pelo) < 0.01);
});

test('domador: aguanta una sacudida más', () => {
  const [sin, con] = sinYCon('domador', (m) => {
    poner(m, LEJOS);
    const c = caballoNuevo({ id: 7, pos: { ...LEJOS }, semilla: 0.4, dueno: 'nadie', manso: 0 });
    c.estado = 'enlazado';
    m.caballos = [c];
    assert.ok(pedidoCaballo(m, { tipo: 'montar' }));
    for (let i = 0; i < CABALLO.fallas; i++) {
      tocarCaballo(m, { tipo: 'jineteada', caballo: 7, pulso: 0, avance: 0, fallas: i });
      cabalgar(m, c, { x: 0, y: 0 }, false, 0.01);
    }
    return c.estado;
  });
  assert.notEqual(sin, 'montado');
  assert.equal(con, 'montado');
});

test('buen jinete: el caballo recupera el aire antes', () => {
  const [sin, con] = sinYCon('buenJinete', (m) => {
    const c = sumarCaballo(m, { pos: LEJOS, semilla: 0.4, manso: 100 })!;
    c.aire = 0;
    correrCaballos(m, m.minuto - 5);
    return c.aire;
  });
  assert.ok(sin > 0 && con > sin);
});

test('tropillero: el que te sigue no se queda atrás', () => {
  const [sin, con] = sinYCon('tropillero', (m) => {
    poner(m, LEJOS);
    const c = sumarCaballo(m, { pos: { x: LEJOS.x + CABALLO.pierde + 200, y: LEJOS.y }, semilla: 0.4 })!;
    c.estado = 'sigue';
    moverCaballos(m, 0.05, false);
    return c.estado;
  });
  assert.equal(sin, 'queda');
  assert.equal(con, 'sigue');
});

// ---------- Pelea ----------
test('guardia: los golpes sacan menos', () => {
  const [sin, con] = sinYCon('guardia', (m) => {
    empezarPinas(m, 'pulpero', 'trampa', 1);
    const antes = m.pinas!.vos;
    m.pinas!.viene = 'agarrar';
    golpear(m, 'cubrirse');
    return antes - m.pinas!.vos;
  });
  assert.ok(con > 0 && con < sin);
});

test('poncho al brazo: la herida del asalto es la mitad', () => {
  const herida = (con: boolean): number => {
    // La primera semilla en la que el matrero gana.
    for (let semilla = 1; semilla < 60; semilla++) {
      const m = mundo(con ? 'ponchoAlBrazo' : undefined, semilla);
      poner(m, LEJOS);
      m.jugador.bolsa.push({ articulo: 'facon', cantidad: 1, nacio: 0, calidad: 1 });
      const c = hacerCruce(m, 'matrero', { x: LEJOS.x + 10, y: LEJOS.y })!;
      c.estado = 'espera';
      c.hasta = m.minuto - 1;
      const antes = m.jugador.cuerpo.salud;
      // La primera vuelta avisa; la segunda pelea.
      moverCruce(m, 0.05);
      moverCruce(m, 0.05);
      if (m.jugador.cuerpo.salud < antes) return antes - m.jugador.cuerpo.salud;
    }
    return 0;
  };
  assert.equal(herida(false), CRUCE.pelea);
  assert.equal(herida(true), CRUCE.pelea * DESTREZA.poncho);
});

test('leer al otro: el amague de verdad se ve más seguido', () => {
  const [sin, con] = sinYCon('leerAlOtro', (m) => {
    let claros = 0;
    for (let i = 0; i < 400; i++) {
      empezarPinas(m, 'pulpero', 'trampa', 1);
      if (m.pinas!.amaga === m.pinas!.viene) claros++;
    }
    return claros;
  });
  assert.ok(con > sin, `${sin} contra ${con}`);
});

test('respeto: el matrero sigue de largo', () => {
  const [sin, con] = sinYCon('respeto', (m) => {
    poner(m, LEJOS);
    const c = hacerCruce(m, 'matrero', { x: LEJOS.x + 10, y: LEJOS.y })!;
    moverCruce(m, 0.05);
    return c.estado;
  });
  assert.equal(sin, 'espera');
  assert.equal(con, 'seVa');
});

// ---------- Monte ----------
test('paso callado: agachado, a la misma distancia ya no te ve', () => {
  const [sin, con] = sinYCon('pasoCallado', (m) => {
    poner(m, LEJOS);
    m.jugador.agachado = true;
    let lejos = 0;
    for (let d = 1; d < 600; d++)
      if (ve(m, { id: 0, pos: { x: LEJOS.x - d, y: LEJOS.y }, mirada: { vista: 'costado', espejo: false, paso: 0 }, estado: 'ronda', apunta: 0 })) lejos = d;
    return lejos;
  });
  assert.ok(sin > 0 && con < sin, `${sin} contra ${con}`);
});

test('leer rastros: la carta anota tropas y baguales, de cerca', () => {
  const [sin, con] = sinYCon('leerRastros', (m) => {
    poner(m, { x: 3000, y: -3000 });
    const marcas = anotaciones(m);
    const carta = (escala: number) => dibujarCarta({ escala, x0: 3000 - 160 * escala, y0: -3000 - 100 * escala, an: 320, al: 200, visto: () => true, sabe: new Set(), anio: 1797, marcas });
    return { cuantas: marcas.length, cerca: carta(150).px.join(), lejos: carta(420).px.join() };
  });
  assert.equal(sin.cuantas, 0);
  assert.ok(con.cuantas > 0);
  assert.notEqual(con.cerca, sin.cerca);
  assert.equal(con.lejos, sin.lejos);
});

test('hacerse humo: la partida se cansa antes', () => {
  const [sin, con] = sinYCon('hacerseHumo', (m) => {
    poner(m, LEJOS);
    const c = hacerCruce(m, 'partida', { x: LEJOS.x + 200, y: LEJOS.y })!;
    c.estado = 'persigue';
    moverCruce(m, CRUCE.tope * 0.7);
    return c.estado;
  });
  assert.notEqual(sin, 'seVa');
  assert.equal(con, 'seVa');
});

test('refugio: dormir en el monte resguarda y la partida no te encuentra', () => {
  const MONTE = ['tala', 'espinillo', 'coronilla', 'sauce', 'ceibo', 'palmera', 'ombu'];
  const arboles = OBJETOS.filter((o) => MONTE.includes(o.tipo));
  const monte = arboles.find((o) => cercanos(o, DESTREZA.radioMonte, ['tala', 'espinillo', 'coronilla', 'sauce', 'ceibo', 'palmera', 'ombu']).filter((q) => Math.hypot(q.x - o.x, q.y - o.y) < DESTREZA.radioMonte).length >= DESTREZA.monte)!;
  const [sin, con] = sinYCon('refugio', (m) => {
    poner(m, monte);
    m.jugador.durmiendo = true;
    m.buscado = 80;
    m.jugador.plata = 100;
    const techo = resguardo(m, m.jugador.pos);
    const c = hacerCruce(m, 'partida', { x: monte.x + 100, y: monte.y })!;
    c.estado = 'persigue';
    moverCruce(m, 0.05);
    return { techo, plata: m.jugador.plata, refugio: aRefugio(m, m.jugador.pos) };
  });
  assert.deepEqual([sin.techo, sin.refugio], [0, false]);
  assert.deepEqual([con.techo, con.refugio, con.plata], [1, true, 100]);
  assert.ok(sin.plata < 100);
});

// ---------- Palabra ----------
test('regatear: se compra más barato y se vende más caro, en la pulpería y en el camino', () => {
  const [sin, con] = sinYCon('regatear', (m) => ({ venta: precios(m).venta.facon!, compra: precios(m).compra.suela!, mercachifle: precioMercachifle(m, 'facon') }));
  assert.ok(con.venta < sin.venta && con.compra > sin.compra && con.mercachifle < sin.mercachifle);
});

test('regateando tampoco se gana comprando y revendiendo', () => {
  const m = mundo('regatear');
  const compra = new Map<string, number>();
  const venta = new Map<string, number>();
  let barato = 99;
  let caro = 0;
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
      if (t.caballo) barato = Math.min(barato, t.caballo.precio);
      for (const o of t.compraCaballos) caro = Math.max(caro, o.precio);
    }
  }
  for (const [a, p] of compra) assert.ok(p <= (venta.get(a) ?? 999), `${a}: se compra a ${venta.get(a)} y se vende a ${p}`);
  assert.ok(caro < barato, `${caro} contra ${barato}`);
});

test('cara de piedra: la mentira se nota menos', () => {
  const [sin, con] = sinYCon('caraDePiedra', (m) => cara(m));
  assert.ok(con - sin > DESTREZA.cara - 0.01);
});

test('labia: convencer sale más seguido', () => {
  const salen = (con: boolean): number => {
    let n = 0;
    for (let semilla = 1; semilla <= 200; semilla++) {
      const m = mundo(con ? 'labia' : undefined, semilla);
      m.obras.push({ id: 900, clase: 'rancho', pos: { ...m.jugador.pos }, puesto: {} as never, avance: 1, estado: 100, cueros: [], sol: 0, desde: 0, hasta: 0, cosecha: 0 });
      m.visita = { tipo: 'dueno', pos: { ...m.jugador.pos }, estado: 'espera', pide: 30 };
      pedir(m, { tipo: 'visita', que: 'hablar' });
      if (m.tierra.arreglada) n++;
    }
    return n;
  };
  const [sin, con] = [salen(false), salen(true)];
  assert.ok(con > sin + 15, `${sin} contra ${con}`);
});

test('mandar: queda abierta para quien arma su gente', () => {
  assert.deepEqual(sinYCon('mandar', (m) => puede(m, 'mandar')), [false, true]);
});

// ---------- Quien sabe, enseña ----------
function conSabina(): Mundo {
  const m = mundo();
  const v = m.vecinos.find((q) => q.quien === 'curandera')!;
  v.presente = true;
  m.jugador.pos = { ...v.pos };
  m.trato.curandera = TRATO.amigo;
  return m;
}
test('enseñar: sube, lleva dos horas y es una vez por día', () => {
  const m = conSabina();
  const antes = m.minuto;
  assert.ok(pedir(m, { tipo: 'aprenderDe', quien: 'curandera' }));
  assert.ok(m.yo.sabe.monte > 4);
  assert.ok(m.minuto - antes >= ENSENA.minutos - 0.01);
  const sabido = m.yo.sabe.monte;
  assert.equal(pedir(m, { tipo: 'aprenderDe', quien: 'curandera' }), false);
  assert.equal(m.yo.sabe.monte, sabido);
  m.minuto += MINUTOS_DIA;
  const v = m.vecinos.find((q) => q.quien === 'curandera')!;
  v.presente = true;
  m.jugador.pos = { ...v.pos };
  assert.ok(pedir(m, { tipo: 'aprenderDe', quien: 'curandera' }));
  assert.equal(m.sabidos.filter((s) => s.startsWith('ensenar:')).length, 1);
});

test('enseñar: ni sin confianza, ni de lejos, ni más de lo que sabe el maestro', () => {
  let m = conSabina();
  m.trato.curandera = TRATO.amigo - 1;
  assert.equal(pedir(m, { tipo: 'aprenderDe', quien: 'curandera' }), false);
  m = conSabina();
  m.jugador.pos = { ...LEJOS };
  assert.equal(maestroDe(m, 'curandera'), null);
  assert.equal(pedir(m, { tipo: 'aprenderDe', quien: 'curandera' }), false);
  m = conSabina();
  m.yo.sabe.monte = ENSENA.vecinos.curandera.hasta - 1;
  assert.ok(pedir(m, { tipo: 'aprenderDe', quien: 'curandera' }));
  assert.equal(m.yo.sabe.monte, ENSENA.vecinos.curandera.hasta);
  m = conSabina();
  m.yo.sabe.monte = 95;
  assert.equal(pedir(m, { tipo: 'aprenderDe', quien: 'curandera' }), false);
  assert.equal(m.yo.sabe.monte, 95);
});

test('enseñar: la gente de los sitios, con renombre', () => {
  const m = mundo();
  const s = SITIOS.find((q) => q.gente.some((g) => g.oficio === 'herrero') && abierto(q, 1797)) ?? SITIOS.find((q) => q.gente.length && abierto(q, 1797))!;
  const g = s.gente[0]!;
  m.gente = [{ quien: `${s.id}:0`, sitio: s.id, oficio: g.oficio, nombre: 'x', aspecto: ASPECTO_INICIAL, pos: s.pos, mirada: { vista: 'frente', espejo: false, paso: 0 } }];
  poner(m, s.pos);
  assert.equal(pedir(m, { tipo: 'aprenderDe', quien: `${s.id}:0` }), false);
  m.renombre[s.id] = 30;
  assert.ok(pedir(m, { tipo: 'aprenderDe', quien: `${s.id}:0` }));
  assert.ok(m.yo.sabe[ENSENA.sitios[g.oficio].saber] > 0);
});

// ---------- El panel ----------
test('el panel entra en pantalla y todos sus botones contestan', () => {
  for (const sabe of [0, 100]) {
    const m = nuevo();
    for (const k of SABERES) m.yo.sabe[k] = sabe;
    const vistas: Estado[] = [{ tipo: 'saberes', mensaje: '' }];
    for (const r of RAMAS) vistas.push({ tipo: 'saberes', rama: r.id, mensaje: '' });
    for (const d of DESTREZAS) {
      const r = responder(m, { tipo: 'saberes', rama: d.rama, mensaje: '' }, `d:${d.id}`);
      assert.ok(r?.a === 'panel' && r.estado.tipo === 'saberes' && r.estado.mensaje.includes(d.nombre));
      vistas.push(r.estado);
    }
    for (const e of vistas) { entra(armar(m, e)); contesta(m, e); }
  }
});

test('el botón de que te enseñe sale en la charla solo con confianza', () => {
  const m = conSabina();
  const e: Estado = { tipo: 'charla', quien: 'curandera', paginas: null, pagina: 0, mensaje: '' };
  assert.ok(armar(m, e).pie.some((o) => o.id === 'ensename'));
  entra(armar(m, e));
  contesta(m, e);
  m.trato.curandera = 0;
  assert.ok(!armar(m, e).pie.some((o) => o.id === 'ensename'));
});
