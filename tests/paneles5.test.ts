import assert from 'node:assert/strict';
import { test } from 'node:test';
import { responder } from '../src/escenas/elegir.ts';
import { armar, type Estado } from '../src/escenas/paneles.ts';
import { cuadroBestia } from '../src/escenas/mundo-vista.ts';
import { ofertas } from '../src/sim/faenas.ts';
import { respuestaHijo, respuestaPersona, sucesores, vistaHijo, vistaPersona } from '../src/sim/familia.ts';
import { nacer } from '../src/sim/hijos.ts';
import { juntarse, puedenSerPareja } from '../src/sim/pareja.ts';
import { avanzar, pedir } from '../src/sim/mundo.ts';
import { ARTICULOS, FAENAS, MALES_HONDOS, type Bulto, type ClaseFaena, type Mundo, type Persona } from '../src/sim/tipos.ts';
import { contesta, entra } from './paneles-util.ts';
import { despejar, nuevo, poner, QUIETO } from './util.ts';

const AVISO = 'No tenés quién te dé una mano, y además falta carne asada para convidar.';
const bultos = (): Bulto[] => ARTICULOS.map((articulo) => ({ articulo, cantidad: 9, nacio: 0, calidad: 0.75 }));
const sirve = (m: Mundo, e: Estado): void => { entra(armar(m, e)); contesta(m, e); };

test('la salud entra en pantalla con cualquier cantidad de males', () => {
  const todos = ['veneno', 'sangrado', 'empacho', 'enfriado', 'borracho', ...MALES_HONDOS] as const;
  for (let n = 0; n <= todos.length; n++) {
    const m = nuevo();
    m.jugador.bolsa = bultos();
    m.jugador.males = Object.fromEntries(todos.slice(0, n).map((k) => [k, 300]));
    for (const mensaje of ['', AVISO]) sirve(m, { tipo: 'salud', mensaje });
  }
});

test('el almanaque entra en los doce meses, y dejar pasar la estación se pregunta', () => {
  const m = nuevo();
  for (let mes = 0; mes < 12; mes++) {
    m.minuto = mes * 1440 + 600;
    for (const confirma of [false, true]) sirve(m, { tipo: 'almanaque', mensaje: AVISO, confirma });
  }
  const r = responder(m, { tipo: 'almanaque', mensaje: '' }, 'pasar');
  assert.ok(r?.a === 'panel' && r.estado.tipo === 'almanaque' && r.estado.confirma);
});

const DONDE: Record<ClaseFaena, [number, number, string]> = { yerra: [1, 9, 'puestero'], esquila: [7, 9, 'puestero'], trigo: [9, 9, 'chacarera'], tambo: [2, 5, 'chacarera'] };
test('cada faena se ofrece en la charla, arranca desde el botón y se puede dejar', () => {
  for (const clase of FAENAS) {
    const [mes, hora, quien] = DONDE[clase];
    const m = nuevo();
    m.minuto = mes * 1440 + hora * 60;
    despejar(m);
    m.jugador.bolsa.push({ articulo: 'lazo', cantidad: 1, nacio: 0, calidad: 1 });
    avanzar(m, QUIETO, 0.05);
    const v = m.vecinos.find((q) => q.quien === quien)!;
    poner(m, { x: v.pos.x, y: v.pos.y + 16 });
    assert.equal(ofertas(m, quien).find((o) => o.clase === clase)?.motivo, '', clase);
    const charla: Estado = { tipo: 'charla', quien: v.quien, paginas: null, pagina: 0, mensaje: '' };
    sirve(m, charla);
    const r = responder(m, charla, `f:${clase}`);
    assert.ok(r?.a === 'pedir');
    assert.ok(pedir(m, r.pedido), clase);
    assert.equal(r.luego(true, '').a, 'cerrar');
    sirve(m, { tipo: 'faena', mensaje: AVISO });
    const deja = responder(m, { tipo: 'faena', mensaje: '' }, 'dejar');
    assert.ok(deja?.a === 'pedir' && pedir(m, deja.pedido));
    assert.equal(m.faena, null);
  }
});

test('si no se puede sumar, se dice por qué y la charla sigue', () => {
  const m = nuevo();
  avanzar(m, QUIETO, 0.05);
  const r = responder(m, { tipo: 'charla', quien: 'puestero', paginas: null, pagina: 0, mensaje: '' }, 'f:esquila');
  assert.ok(r?.a === 'pedir');
  const luego = r.luego(false, '');
  assert.ok(luego.a === 'panel' && luego.estado.tipo === 'charla' && luego.estado.mensaje);
});

test('cada animal de faena tiene su cuadro', () => {
  const b = { pos: { x: 0, y: 0 }, espejo: false, paso: 0, estado: 'suelta' } as const;
  assert.equal(cuadroBestia({ ...b, clase: 'yegua' }), null);
  assert.equal(cuadroBestia({ ...b, clase: 'oveja', estado: 'sujeta' }), 'oveja-maneada');
  assert.equal(cuadroBestia({ ...b, clase: 'oveja', estado: 'lista', paso: 2 }), 'oveja-esquilada-2');
  assert.equal(cuadroBestia({ ...b, clase: 'ternero', paso: 1 }), 'ternero-1');
  assert.equal(cuadroBestia({ ...b, clase: 'lechera' }, 4), 'vaca-1');
});

/** Con pareja, tres hijos de distinta edad y alguien enterrado. */
function conFamilia(): { m: Mundo; pareja: Persona } {
  const m = nuevo();
  m.minuto = 6 * 12 * 1440 + 600;
  avanzar(m, QUIETO, 0.05);
  despejar(m);
  // Para vivir juntos hace falta rancho.
  m.obras.push({ id: 1, clase: 'rancho', pos: { x: 328, y: 340 }, puesto: {}, avance: 1, estado: 100, cueros: [], sol: 0, desde: 0, hasta: 0, cosecha: 0 });
  const pareja = m.personas.find((p) => puedenSerPareja(m, p))!;
  assert.ok(pareja, 'hay alguien con quien juntarse');
  assert.ok(juntarse(m, pareja));
  for (const anios of [0.2, 5, 15]) nacer(m, m.yo.id, m.aspecto, pareja, Math.floor(m.minuto - anios * 12 * 1440));
  m.arbol.push({ id: 900, nombre: 'Encarnación de los Desamparados', aspecto: m.aspecto, nacio: -40 * 12 * 1440, murio: 1440, causa: 'viruela', padres: [], pareja: '', vida: 'Levantó 14 obras, armó 9 bailes y carneó 120 vacas.', tumba: { x: 300, y: 300 } });
  return { m, pareja };
}

test('el árbol muestra a todos y la vida de cada uno', () => {
  const { m } = conFamilia();
  const e: Estado = { tipo: 'familia', mensaje: '' };
  const p = armar(m, e);
  assert.ok(p.lista.length >= 5);
  sirve(m, e);
  for (const o of p.lista) {
    const r = responder(m, e, o.id);
    assert.ok(r?.a === 'panel');
    sirve(m, r.estado);
    assert.ok(armar(m, r.estado).parrafos.every((q) => q.texto.trim()), o.rotulo);
  }
  sirve(nuevo(), e);
});

test('la gente y los hijos: todas las opciones contestan y todo entra', () => {
  const { m, pareja } = conFamilia();
  m.jugador.bolsa = bultos();
  for (const p of m.personas) {
    p.pos = { ...m.jugador.pos };
    const base: Estado = { tipo: 'persona', persona: p.id, paginas: null, pagina: 0, mensaje: '' };
    sirve(m, base);
    sirve(m, { ...base, mensaje: AVISO });
    for (const o of vistaPersona(m, p.id)!.opciones.filter((q) => q.activo)) {
      const paginas = respuestaPersona(m, p.id, o.id, o.bulto ? 0 : undefined);
      if (paginas.length) sirve(m, { ...base, paginas });
      if (o.bulto) sirve(m, { ...base, eligiendo: o.id });
    }
  }
  assert.ok(vistaPersona(m, pareja.id));
  assert.equal(m.hijos.length, 3);
  for (const h of m.hijos) {
    h.pos = { ...m.jugador.pos };
    const base: Estado = { tipo: 'hijo', hijo: h.id, paginas: null, pagina: 0, mensaje: '', nombre: '' };
    sirve(m, base);
    sirve(m, { ...base, nombrando: 'nombrar', nombre: 'Encarnación' });
    for (const o of vistaHijo(m, h.id)!.opciones.filter((q) => q.activo)) {
      const paginas = respuestaHijo(m, h.id, o.id, o.nombre ? 'Encarnación' : undefined);
      if (paginas.length) sirve(m, { ...base, paginas });
    }
  }
  // De quien ya no está se avisa y se cierra.
  assert.equal(responder(m, { tipo: 'hijo', hijo: 12345, paginas: null, pagina: 0, mensaje: '', nombre: '' }, 'q:algo')?.a, 'cerrar');
});

test('al morir se elige quién sigue, y con los tuyos no se empieza de cero', () => {
  const { m } = conFamilia();
  m.muerte = { causa: 'enfriado', minuto: m.minuto };
  const s = sucesores(m);
  assert.ok(s.length >= 2);
  assert.ok(armar(m, { tipo: 'anios', paso: 2 }).pie.some((o) => o.id === 'quien'));
  const e: Estado = { tipo: 'sigue', mensaje: '' };
  entra(armar(m, e));
  for (const q of s) {
    const r = responder(m, e, `s:${q.quien}`);
    assert.ok(r?.a === 'panel');
    entra(armar(m, r.estado));
    assert.deepEqual(responder(m, r.estado, 'seguir'), { a: 'heredar', quien: q.quien });
  }
  assert.deepEqual(responder(m, e, 's:nadie'), { a: 'heredar', quien: 'nadie' });
  const solo = nuevo();
  solo.muerte = { ...m.muerte };
  assert.ok(armar(solo, { tipo: 'anios', paso: 2 }).pie.some((o) => o.id === 'heredar'));
});
