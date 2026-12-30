/** La gente que se conoce, la pareja, los hijos y quién sigue cuando se muere. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ASPECTO_INICIAL, LIMITES, type Aspecto } from '../src/arte/personaje.ts';
import { avisosDe } from '../src/sim/avisos.ts';
import { danar } from '../src/sim/cuerpo.ts';
import { accionFamilia, arbolDe, aspectoDeHoy, correrFamilia, cuidaLaCasa, edadDe, embarazoAvanzado, enAncas, moverFamilia, respuestaHijo, respuestaPersona, sucesores, talleDe, vistaHijo, vistaPersona } from '../src/sim/familia.ts';
import { cargar, guardar, limpiarNombre, validarMundo, type Almacen } from '../src/sim/guardado.ts';
import { nacer, riesgoDeParto, sinSaber } from '../src/sim/hijos.ts';
import { avanzar, heredar, pedir } from '../src/sim/mundo.ts';
import { ANIO, EMBARAZO, GENTE, HIJOS, LEGADO, MES } from '../src/sim/numeros-familia.ts';
import { OBRAS } from '../src/sim/numeros.ts';
import { despensa, juntarse, laPareja, razonPara } from '../src/sim/pareja.ts';
import { parientes, sembrar } from '../src/sim/personas.ts';
import { elSitio } from '../src/sim/sitios.ts';
import { MINUTOS_DIA, fecha } from '../src/sim/tiempo.ts';
import type { ClaseObra, Genero, Hijo, Mundo, Obra, Persona, Pedido, Sucesor } from '../src/sim/tipos.ts';
import { cambioTodo } from '../src/sim/vivo.ts';
import { QUIETO, despejar, nuevo } from './util.ts';

const CAMPO = { x: 1656, y: 1260 };
const NINGUNA = /noviazgo|juntarse|casarse|cita|bailar|promesa|convidar|hijo|huerfano|separarse/;

function levantar(m: Mundo, clase: ClaseObra, x = CAMPO.x, y = CAMPO.y): Obra {
  const o: Obra = { id: m.serie++, clase, pos: { x, y }, puesto: { ...OBRAS[clase].cuesta }, avance: 1, estado: 100, cueros: [], sol: 0, desde: 0, hasta: 0, cosecha: 0 };
  m.obras.push(o);
  if (clase === 'arcon') m.montones.push({ id: m.serie++, clase: 'arcon', pos: { x, y }, bolsa: [], plata: 0, obra: o.id, casa: null, desde: 0 });
  cambioTodo(m);
  return o;
}
/** Alguien con rancho, arcón con comida, corral y fogón: lo que hace falta para convidar a vivir. */
function conRancho(semilla = 3): Mundo {
  const m = nuevo(semilla);
  despejar(m);
  m.vacas = [];
  levantar(m, 'rancho');
  levantar(m, 'arcon', CAMPO.x - 20, CAMPO.y - 36);
  levantar(m, 'fogon', CAMPO.x + 30, CAMPO.y + 40);
  levantar(m, 'corral', CAMPO.x - 160, CAMPO.y + 30);
  comida(m);
  m.jugador.pos = { x: CAMPO.x + 20, y: CAMPO.y + 28 };
  moverFamilia(m, 0.05);
  return m;
}
const arcon = (m: Mundo) => m.montones.find((q) => q.clase === 'arcon')!;
function comida(m: Mundo, cuanta = 90): void { const a = arcon(m); a.bolsa = [{ articulo: 'galleta', cantidad: cuanta, nacio: Math.floor(m.minuto), calidad: 1 }]; }
/** Corre las horas solo para la familia. */
function horas(m: Mundo, cuantas: number, cada?: () => void): void {
  for (let i = 0; i < cuantas && !m.muerte; i++) { const antes = m.minuto; m.minuto += 60; correrFamilia(m, antes); cada?.(); }
}
const dias = (m: Mundo, n: number, cada?: () => void): void => horas(m, n * 24, cada);
const aLas = (m: Mundo, h: number): void => { horas(m, (h - fecha(m).hora + 24) % 24); moverFamilia(m, 0.05); };
/** Se arrima a la persona, esté donde esté. */
function alLado(m: Mundo, p: { pos: { x: number; y: number } | null }): void { p.pos = { x: m.jugador.pos.x + 16, y: m.jugador.pos.y }; }
const decir = (m: Mundo, p: Persona, que: string, bulto?: number): boolean => { alLado(m, p); return pedir(m, { tipo: 'persona', persona: p.id, que, ...(bulto === undefined ? {} : { bulto }) }); };
const contesta = (m: Mundo, p: Persona, que: string): string => { alLado(m, p); return respuestaPersona(m, p.id, que).join(' '); };
const ids = (m: Mundo, p: Persona): string[] => { alLado(m, p); return vistaPersona(m, p.id)!.opciones.map((o) => o.id); };
const textos = (m: Mundo): string => avisosDe(m).map((a) => (a.tipo === 'cartel' ? a.texto : '')).join(' | ');
/** Alguien que ya te conoce y te quiere bien, del género que haga falta. */
function amiga(m: Mundo, genero: Genero = 'ella'): Persona {
  const p = m.personas.find((q) => q.genero === genero && q.estado === 'libre')!;
  p.plan = 'tierra';
  p.nacio = m.yo.nacio;
  p.conocio = m.minuto - 10 * MES;
  p.aprecio = 80;
  p.recuerdos = (['charla', 'regalo', 'baile', 'charla', 'faena', 'cumplio'] as const).map((que, i) => ({ que, minuto: Math.floor(m.minuto) - (9 - i) * MES }));
  return p;
}
function deADos(genero: Genero = 'ella', semilla = 3): { m: Mundo; p: Persona } {
  const m = conRancho(semilla);
  m.minuto += 12 * MES;
  m.yo.nacio -= 4 * ANIO;
  comida(m);
  const p = amiga(m, genero);
  assert.ok(decir(m, p, 'juntarse'), 'no quiso juntarse');
  assert.equal(m.pareja?.persona, p.id);
  moverFamilia(m, 0.05);
  return { m, p };
}
function hijo(m: Mundo, p: Persona, edad: number): Hijo { const h = nacer(m, m.yo.id, m.aspecto, p, Math.floor(m.minuto - edad * ANIO)); moverFamilia(m, 0.05); return h; }
const morir = (m: Mundo): void => { m.muerte = null; danar(m, 1000, 'bala'); assert.ok(m.muerte); };
const memoria = (valor: string | null = null): Almacen & { valor: string | null } => ({ valor, getItem() { return this.valor; }, setItem(_: string, v: string) { this.valor = v; } });
const PROPIO = ['yo', 'personas', 'pareja', 'hijos', 'arbol', 'cura'] as const;
/** Lo guardado se abre igual, y con todo en regla. */
function idaYVuelta(m: Mundo, donde: string): void {
  const disco = memoria();
  assert.ok(guardar(m, disco), donde);
  const otra = cargar(disco)!;
  for (const k of PROPIO) assert.deepEqual(otra[k], m[k], `${donde}: ${k}`);
  sana(m, donde);
}
/** Lo que nunca puede fallar, pase lo que pase. */
function sana(m: Mundo, donde: string): void {
  const todos = [m.yo.id, ...m.personas.map((p) => p.id), ...m.hijos.map((h) => h.id), ...m.arbol.map((a) => a.id)];
  assert.equal(new Set(todos).size, todos.length, `${donde}: ids repetidos ${todos.join()}`);
  for (const q of [m.yo, ...m.hijos, ...m.arbol]) for (const p of q.padres) assert.ok(todos.includes(p), `${donde}: padre inexistente ${p}`);
  assert.ok(m.personas.length <= GENTE.tope && m.hijos.length <= HIJOS.tope && m.arbol.length <= LEGADO.ancestros, donde);
  for (const p of m.personas) {
    assert.ok(edadDe(p.nacio, m.minuto) >= 18, `${donde}: ${p.nombre} es menor`);
    assert.equal(limpiarNombre(p.nombre), p.nombre);
    assert.ok(p.aprecio >= -100 && p.aprecio <= 100 && p.recuerdos.length <= GENTE.recuerdos);
    assert.equal(p.estado === 'conmigo', m.pareja?.persona === p.id, donde);
  }
  if (m.pareja) {
    assert.ok(edadDe(m.yo.nacio, m.minuto) >= 18, donde);
    assert.equal(parientes(m, m.yo.id, m.pareja.persona), false, donde);
  }
  for (const h of m.hijos) {
    assert.ok(h.carino >= 0 && h.carino <= 100 && Object.values(h.sabe).every((v) => v >= 0 && v <= 100));
    for (const [k, v] of Object.entries(h.aspecto)) assert.ok(v >= 0 && v < LIMITES[k as keyof Aspecto], `${k} = ${v}`);
  }
  assert.ok(m.hijos.filter((h) => h.estado === 'sigue').length <= 1);
}

// ---------- Personas ----------
test('hay ocho personas con vida propia, adultas, con casa en un sitio que existe y sin repetir nombre', () => {
  for (const semilla of [1, 2, 3, 77, 4242, 999]) {
    const m = nuevo(semilla);
    avanzar(m, QUIETO, 0.05);
    assert.equal(m.personas.length, GENTE.solteras, `semilla ${semilla}`);
    const nombres = m.personas.map((p) => p.nombre.split(' ')[0]);
    assert.equal(new Set(nombres).size, nombres.length, nombres.join());
    assert.ok(m.personas.filter((p) => ['pulperia', 'chacra', 'puesto'].includes(p.casa)).length >= GENTE.pago);
    for (const p of m.personas) assert.ok(['pulperia', 'chacra', 'puesto'].includes(p.casa) || elSitio(p.casa), p.casa);
    assert.ok(m.personas.some((p) => p.genero === 'ella') && m.personas.some((p) => p.genero === 'el'));
    sana(m, `semilla ${semilla}`);
    const otra = nuevo(semilla);
    avanzar(otra, QUIETO, 0.05);
    assert.deepEqual(otra.personas, m.personas);
  }
});

test('las personas no gastan el azar de la partida: las de antes siguen igual', () => {
  const m = nuevo(5);
  const antes = m.semilla;
  sembrar(m);
  dias(m, 60);
  assert.equal(m.semilla, antes);
});

test('se las ve en su casa a sus horas y de cerca; de noche o de lejos no', () => {
  const m = nuevo(3);
  despejar(m);
  sembrar(m);
  const p = m.personas.find((q) => q.casa === 'pulperia' || q.casa === 'chacra' || q.casa === 'puesto')!;
  m.jugador.pos = { pulperia: { x: 480, y: 700 }, chacra: { x: 360, y: 1330 }, puesto: { x: 1760, y: 940 } }[p.casa]!;
  m.minuto = 12 * 60;
  moverFamilia(m, 0.05);
  assert.ok(p.pos, 'al mediodía está afuera');
  m.jugador.pos = { x: p.pos.x + 12, y: p.pos.y };
  assert.deepEqual(accionFamilia(m), { tipo: 'verPersona', persona: p.id });
  m.minuto = 2 * 60;
  moverFamilia(m, 0.05);
  assert.equal(p.pos, null, 'de noche duerme');
  m.minuto = 12 * 60 + MES;
  m.jugador.pos = { x: 9000, y: 9000 };
  moverFamilia(m, 0.05);
  assert.equal(p.pos, null, 'de lejos no hace falta');
});

test('con los años se comprometen, se van y llegan otras, sin pasar del tope', () => {
  const m = nuevo(9);
  sembrar(m);
  const primeras = m.personas.map((p) => p.id);
  let libres = 0;
  for (let i = 0; i < 31 * 12; i++) { dias(m, 1); sana(m, `día ${i}`); if (m.personas.some((p) => p.estado === 'libre')) libres++; }
  assert.ok(m.personas.some((p) => !primeras.includes(p.id)), 'nadie nuevo en 31 años');
  assert.ok(libres > 300, `solo ${libres} días con alguien suelto`);
});

test('conocer: presentarse, charlar una vez por día, regalar lo que gusta y lo que no', () => {
  const m = conRancho();
  const p = m.personas[0]!;
  p.caracter = 'calma';
  alLado(m, p);
  assert.equal(vistaPersona(m, p.id)!.titulo, 'Alguien que no conocés');
  assert.deepEqual(ids(m, p), ['saludar']);
  const dice = respuestaPersona(m, p.id, 'saludar');
  assert.ok(dice.join(' ').includes(p.nombre));
  assert.ok(decir(m, p, 'saludar'));
  assert.equal(vistaPersona(m, p.id)!.titulo, p.nombre);
  const saludo = p.aprecio;
  decir(m, p, 'charlar:vida');
  assert.equal(p.aprecio, saludo, 'ya conversaron hoy');
  dias(m, 1);
  decir(m, p, 'charlar:vida');
  assert.ok(p.aprecio > saludo);
  const antes = p.aprecio;
  m.jugador.bolsa = [{ articulo: 'queso', cantidad: 2, nacio: Math.floor(m.minuto), calidad: 1 }];
  assert.equal(decir(m, p, 'regalar'), false, 'sin elegir qué, no hay regalo');
  assert.ok(decir(m, p, 'regalar', 0));
  assert.equal(m.jugador.bolsa[0]!.cantidad, 1);
  assert.ok(p.aprecio >= antes + 9);
  assert.equal(decir(m, p, 'regalar', 0), false, 'uno por día');
  dias(m, 1);
  m.jugador.bolsa = [{ articulo: 'cueroMarcado', cantidad: 1, nacio: Math.floor(m.minuto), calidad: 1 }];
  const medio = p.aprecio;
  decir(m, p, 'regalar', 0);
  assert.ok(p.aprecio < medio && m.jugador.bolsa.length === 1, 'un cuero ajeno no se acepta');
});

test('la respuesta es pura y dice lo mismo que después pasa', () => {
  const m = conRancho();
  m.minuto += 12 * MES;
  const p = amiga(m);
  alLado(m, p);
  const antes = JSON.stringify(m);
  for (const o of vistaPersona(m, p.id)!.opciones) respuestaPersona(m, p.id, o.id, 0);
  assert.equal(JSON.stringify(m), antes);
  assert.deepEqual(respuestaPersona(m, p.id, 'juntarse'), respuestaPersona(m, p.id, 'juntarse'));
});

test('prometer volver: cumplir acerca, fallar pesa', () => {
  const m = conRancho();
  m.minuto += 12 * MES;
  const p = amiga(m);
  p.aprecio = 30;
  p.recuerdos = [];
  assert.ok(decir(m, p, 'promesa:2'));
  dias(m, 2);
  const antes = p.aprecio;
  assert.ok(decir(m, p, 'charlar:dia'));
  assert.ok(p.recuerdos.some((r) => r.que === 'cumplio') && p.aprecio > antes + 9);
  assert.ok(decir(m, p, 'promesa:2'));
  const luego = p.aprecio;
  dias(m, 5);
  assert.ok(p.recuerdos.some((r) => r.que === 'fallo') && p.aprecio < luego);
  assert.ok(ids(m, p).includes('perdon'));
});

test('convidar: llega al otro día a las nueve; si no estás, le queda', () => {
  const m = conRancho();
  m.minuto += 12 * MES;
  const p = amiga(m);
  p.casa = 'puesto';
  p.aprecio = 30;
  m.minuto = Math.floor(m.minuto / MINUTOS_DIA) * MINUTOS_DIA + 12 * 60;
  assert.ok(decir(m, p, 'convidar'));
  horas(m, 22);
  moverFamilia(m, 0.05);
  assert.ok(p.pos && Math.hypot(p.pos.x - CAMPO.x, p.pos.y - CAMPO.y) < 120, 'no vino');
  const antes = p.aprecio;
  horas(m, 9);
  assert.ok(p.aprecio < antes && p.recuerdos.some((r) => r.que === 'fallo'), 'la plantaste');
});

test('al baile de tu rancho van, y se puede bailar una pieza por día', () => {
  const m = conRancho();
  m.minuto += 12 * MES;
  const p = amiga(m);
  p.casa = 'puesto';
  p.recuerdos = [];
  m.baile = { obra: m.obras[0]!.id, hasta: m.minuto + 300, invitados: ['pulpero'], pelea: 'no' };
  moverFamilia(m, 0.05);
  assert.ok(p.pos, 'no fue');
  m.jugador.pos = { x: p.pos.x + 10, y: p.pos.y };
  assert.ok(pedir(m, { tipo: 'persona', persona: p.id, que: 'bailar' }));
  assert.equal(pedir(m, { tipo: 'persona', persona: p.id, que: 'bailar' }), false);
});

// ---------- Que quiera ----------
test('dice que no con una razón concreta, y cada razón es distinta', () => {
  const casos: [string, (m: Mundo, p: Persona) => void][] = [
    ['edad', (m, p) => { p.nacio = m.yo.nacio - 27 * ANIO; }],
    ['techo', (m) => { m.obras = m.obras.filter((o) => o.clase !== 'rancho'); }],
    ['buscado', (m) => { m.buscado = 60; }],
    ['robo', (m, p) => { p.recuerdos.push({ que: 'robo', minuto: Math.floor(m.minuto) }); }],
    ['fama', (m) => { m.fama = -40; }],
    ['fallo', (m, p) => { p.recuerdos.push({ que: 'fallo', minuto: Math.floor(m.minuto) }, { que: 'fallo', minuto: Math.floor(m.minuto) }); }],
    ['poco', (_m, p) => { p.recuerdos = p.recuerdos.slice(0, 2); }],
    ['aprecio', (_m, p) => { p.aprecio = 40; }],
    ['plan', (m, p) => { p.aprecio = 60; p.plan = 'taller'; m.obras = m.obras.filter((o) => o.clase !== 'mesa'); }],
    ['insiste', (m, p) => { p.recuerdos.push({ que: 'no', minuto: Math.floor(m.minuto) - MES }); }],
  ];
  const dichos = new Set<string>();
  for (const [razon, rompe] of casos) {
    const m = conRancho();
    m.minuto += 12 * MES;
    const p = amiga(m);
    assert.equal(razonPara(m, p), null, 'sin nada en contra, quiere');
    rompe(m, p);
    assert.equal(razonPara(m, p), razon);
    const dice = contesta(m, p, 'juntarse');
    assert.ok(dice.length > 10, razon);
    dichos.add(dice);
    const antes = p.aprecio;
    assert.ok(decir(m, p, 'juntarse'));
    assert.equal(m.pareja, null, razon);
    assert.equal(p.estado, 'libre');
    assert.ok(p.aprecio < antes);
  }
  assert.equal(dichos.size, casos.length);
});

test('el aprecio no se muestra: ni número, ni candidatos, ni una opción que lo delate', () => {
  const m = conRancho();
  m.minuto += 12 * MES;
  const p = amiga(m);
  const con = (n: number): string[] => { p.aprecio = n; return ids(m, p); };
  assert.deepEqual(con(5).filter((q) => q !== 'huerfano'), con(95).filter((q) => q !== 'huerfano'));
  p.aprecio = 63;
  for (const o of vistaPersona(m, p.id)!.opciones) assert.ok(!/63|aprecio|cariño/i.test(o.rotulo));
  p.pos = null;
  assert.equal(vistaPersona(m, p.id), null, 'de lejos no se la mira');
});

test('antes de los 18, de cualquiera de los dos lados, no hay noviazgo: ni opción ni pedido', () => {
  for (const edad of [16, 17, 17.99]) {
    const m = conRancho();
    m.minuto += 12 * MES;
    const p = amiga(m);
    m.yo.nacio = Math.ceil(m.minuto - edad * ANIO);
    m.cura.esta = true;
    m.baile = { obra: m.obras[0]!.id, hasta: m.minuto + 300, invitados: ['pulpero'], pelea: 'no' };
    for (const q of ids(m, p)) assert.ok(!NINGUNA.test(q), `${edad}: aparece ${q}`);
    for (const que of ['juntarse', 'casarse', 'cita', 'bailar', 'convidar', 'promesa:2', 'hijo', 'hijo:vos', 'huerfano']) {
      assert.equal(decir(m, p, que), false, que);
      assert.deepEqual(respuestaPersona(m, p.id, que), []);
    }
    assert.equal(juntarse(m, p), false);
    assert.equal(m.pareja, null);
  }
  const m = conRancho();
  m.minuto += 12 * MES;
  const p = amiga(m);
  p.nacio = Math.ceil(m.minuto - 17.5 * ANIO);
  for (const q of ids(m, p)) assert.ok(q === 'huerfano' || !NINGUNA.test(q), q);
  assert.equal(juntarse(m, p), false);
});

test('al cumplir 18 empieza a contar: lo de antes fue amistad', () => {
  const m = conRancho();
  m.minuto += 12 * MES;
  const p = amiga(m);
  m.yo.nacio = Math.floor(m.minuto - 18 * ANIO - MES);
  assert.ok(ids(m, p).includes('juntarse'));
  assert.equal(razonPara(m, p), 'poco');
});

test('nunca un hijo ni un pariente', () => {
  const { m, p } = deADos();
  const h = hijo(m, p, 20);
  m.pareja = null;
  p.estado = 'libre';
  for (const padres of [[m.yo.id], [h.id]]) {
    const q = m.personas.find((c) => c.id !== p.id && c.estado === 'libre')! as Persona & { padres?: number[] };
    Object.assign(q, { padres, conocio: 0, aprecio: 90, nacio: Math.floor(m.minuto - 19 * ANIO) });
    assert.ok(parientes(m, m.yo.id, q.id));
    for (const o of ids(m, q)) assert.ok(!NINGUNA.test(o), o);
    assert.equal(juntarse(m, q), false);
  }
  // Hermanos por parte de alguien que ya no está.
  m.yo.padres = [500];
  m.arbol.push({ id: 500, nombre: 'Tata', aspecto: ASPECTO_INICIAL, nacio: -900000, murio: 0, causa: '', padres: [], pareja: '', vida: '', tumba: null });
  const q = m.personas.find((c) => c.estado === 'libre' && !(c as { padres?: number[] }).padres)! as Persona & { padres?: number[] };
  q.padres = [500];
  assert.equal(juntarse(m, q), false);
});

// ---------- Vivir de a dos ----------
test('casarse con el cura de paso arma la fiesta con los que te quieren', () => {
  const { m, p } = deADos();
  assert.ok(!ids(m, p).includes('casarse'), 'sin cura no se puede');
  m.cura.esta = true;
  m.trato.pulpero = 40;
  m.trato.curandera = 40;
  assert.ok(decir(m, p, 'casarse'));
  assert.equal(m.pareja!.casados, true);
  assert.deepEqual([...m.baile!.invitados].sort(), ['curandera', 'pulpero']);
  assert.equal(p.casa, 'rancho');
  idaYVuelta(m, 'casorio');
});

test('el cura pasa cada varios meses, avisa y se va al otro día', () => {
  const m = nuevo(4);
  sembrar(m);
  let pasadas = 0;
  let estaba = false;
  let seguidas = 0;
  dias(m, 60, () => { if (m.cura.esta && !estaba) pasadas++; seguidas = m.cura.esta ? seguidas + 1 : 0; assert.ok(seguidas <= 24); estaba = m.cura.esta; });
  assert.ok(pasadas >= 5 && pasadas <= 12, `${pasadas} pasadas en 60 días`);
  assert.ok(textos(m).includes('Pasó el cura'));
});

test('casarse en un pueblo: quedan, espera allá, y la fiesta es al volver', () => {
  const { m, p } = deADos();
  m.trato.pulpero = 40;
  assert.ok(ids(m, p).includes('cita'));
  assert.ok(decir(m, p, 'cita'));
  const s = elSitio(p.casa)!;
  assert.ok(s.gente.some((g) => g.oficio === 'cura'));
  assert.ok(vistaPersona(m, p.id));
  m.jugador.pos = { x: s.pos.x, y: s.pos.y + 160 };
  m.gente = [{ id: 0, sitio: s.id, oficio: 'cura', pos: { ...m.jugador.pos } } as unknown as Mundo['gente'][number]];
  assert.ok(decir(m, p, 'casarse'), 'el cura del pueblo casa');
  assert.ok(m.pareja!.casados && !m.baile);
  m.gente = [];
  m.jugador.pos = { x: CAMPO.x + 20, y: CAMPO.y + 28 };
  moverFamilia(m, 0.05);
  assert.ok(m.baile, 'la fiesta quedó para la vuelta');
});

test('si no vas a la cita del pueblo, se cansa y vuelve', () => {
  const { m, p } = deADos();
  decir(m, p, 'cita');
  const antes = p.aprecio;
  dias(m, 8);
  assert.equal(p.casa, 'rancho');
  assert.ok(p.recuerdos.some((r) => r.que === 'fallo') && p.aprecio < antes);
});

test('en la casa: come, cocina, deja fuego, junta leña, arregla y cuida', () => {
  const { m, p } = deADos();
  const casa = m.obras.find((o) => o.clase === 'rancho')!;
  const fogon = m.obras.find((o) => o.clase === 'fogon')!;
  casa.estado = 60;
  fogon.hasta = m.minuto + 200;
  arcon(m).bolsa = [{ articulo: 'galleta', cantidad: 10, nacio: Math.floor(m.minuto), calidad: 1 }, { articulo: 'lena', cantidad: 10, nacio: 0, calidad: 1 }, { articulo: 'carneCruda', cantidad: 3, nacio: Math.floor(m.minuto), calidad: 1 }];
  const hace = new Set<string>();
  const antes = despensa(m);
  let asada = false;
  dias(m, 3, () => { hace.add(m.pareja!.hace); m.pareja!.visto = Math.floor(m.minuto); asada ||= arcon(m).bolsa.some((b) => b.articulo === 'carneAsada'); });
  for (const que of ['fuego', 'agua', 'cocina', 'huerta', 'duerme', 'descansa']) assert.ok(hace.has(que), `nunca ${que}`);
  assert.ok(asada, 'no cocinó');
  assert.ok(despensa(m) < antes, 'no comió');
  assert.ok(fogon.hasta > m.minuto - 12 * 60, 'se apagó el fuego');
  assert.ok(casa.estado > 60, 'no arregló nada');
  assert.ok(m.montones.some((q) => q.bolsa.some((b) => b.articulo === 'lena')), 'sin leña');
  aLas(m, 22);
  assert.equal(cuidaLaCasa(m) < 1, true);
  arcon(m).bolsa = [];
  m.montones = m.montones.filter((q) => q.clase === 'arcon');
  aLas(m, 11);
  const quiso = p.aprecio;
  horas(m, 2);
  assert.ok(p.aprecio < quiso, 'sin comida pesa');
  alLado(m, p);
  assert.ok(vistaPersona(m, p.id)!.parrafos.join(' ').length > 5);
});

test('faltar enfría, manda recado, y al año se puede ir con los hijos chicos; se puede reconciliar', () => {
  const { m, p } = deADos();
  const chico = hijo(m, p, 4);
  const grande = hijo(m, p, 14);
  m.jugador.pos = { x: 9000, y: 9000 };
  const antes = p.aprecio;
  comida(m);
  dias(m, 9);
  assert.ok(p.aprecio < antes);
  assert.ok(textos(m).includes('recado'), textos(m));
  let d = 9;
  while (m.pareja && d++ < 60) { comida(m); dias(m, 1); }
  assert.ok(d >= 12, 'se fue antes del año');
  assert.equal(m.pareja, null);
  assert.equal(p.estado, 'libre');
  assert.deepEqual([chico.estado, chico.rumbo], ['seFue', 'familia']);
  assert.notEqual(grande.estado, 'seFue');
  idaYVuelta(m, 'separados');
  Object.assign(p, { aprecio: 85, conocio: 500, recuerdos: amigaRecuerdos(m) });
  p.estado = 'libre';
  m.jugador.pos = { x: CAMPO.x + 20, y: CAMPO.y + 28 };
  assert.ok(decir(m, p, 'juntarse'));
  assert.equal(m.pareja!.persona, p.id);
  assert.equal(chico.estado, 'casa', 'los hijos vuelven con quien los cuida');
});
const amigaRecuerdos = (m: Mundo): Persona['recuerdos'] => (['charla', 'regalo', 'baile', 'charla', 'cumplio'] as const).map((que, i) => ({ que, minuto: Math.floor(m.minuto) - (9 - i) * MES }));

// ---------- Los hijos ----------
test('embarazo de la pareja: se conversa, dura nueve meses, nace con rasgos de los dos y se le pone nombre', () => {
  const { m, p } = deADos('ella');
  assert.ok(ids(m, p).includes('hijo') && !ids(m, p).includes('hijo:vos'));
  assert.ok(decir(m, p, 'hijo'));
  assert.equal(m.pareja!.embarazo!.lleva, 'pareja');
  assert.equal(embarazoAvanzado(m), false);
  m.trato.curandera = 30;
  assert.ok(decir(m, p, 'partera'));
  assert.ok(riesgoDeParto(m).propio < 0.02);
  idaYVuelta(m, 'embarazo');
  comida(m);
  dias(m, 8, () => { m.pareja!.visto = Math.floor(m.minuto); });
  assert.equal(m.hijos.length, 0);
  // Un parto sin complicaciones: el azar se deja donde sale bien.
  m.semilla = 12345;
  dias(m, 2);
  assert.equal(m.hijos.length, 1);
  assert.equal(m.pareja!.embarazo, null);
  const h = m.hijos[0]!;
  assert.deepEqual([...h.padres].sort((a, b) => a - b), [m.yo.id, p.id].sort((a, b) => a - b));
  for (const k of ['tela', 'guarda', 'panuelo', 'chiripa', 'pelo'] as const) assert.ok([m.aspecto[k], p.aspecto[k]].includes(h.aspecto[k]), k);
  assert.ok(h.aspecto.piel >= Math.min(m.aspecto.piel, p.aspecto.piel) && h.aspecto.piel <= Math.max(m.aspecto.piel, p.aspecto.piel));
  assert.equal(h.aspecto.barba, 0);
  assert.equal(talleDe(h, m.minuto), 'brazos');
  moverFamilia(m, 0.05);
  alLado(m, h);
  const v = vistaHijo(m, h.id)!;
  assert.ok(v.opciones.find((o) => o.id === 'nombrar')?.nombre);
  assert.equal(pedir(m, { tipo: 'hijo', hijo: h.id, que: 'nombrar' }), false);
  assert.ok(respuestaHijo(m, h.id, 'nombrar', 'Lucero')[0]!.includes('Lucero'));
  assert.ok(pedir(m, { tipo: 'hijo', hijo: h.id, que: 'nombrar', nombre: '  <b>Lucero</b>  ' }));
  assert.equal(limpiarNombre(h.nombre), h.nombre);
  assert.ok(!h.nombre.includes('<'));
  idaYVuelta(m, 'recién nacido');
});

test('si la pareja es él, lo lleva quien juega: opción aparte, y el parto cuesta salud con su causa', () => {
  const { m, p } = deADos('el');
  assert.ok(ids(m, p).includes('hijo:vos') && !ids(m, p).includes('hijo'));
  assert.ok(vistaPersona(m, p.id)!.opciones.find((o) => o.id === 'hijo:vos')!.rotulo.includes('llevarlo vos'));
  assert.equal(m.pareja!.embarazo, null, 'nunca solo');
  assert.ok(decir(m, p, 'hijo:vos'));
  comida(m);
  dias(m, 5, () => { m.pareja!.visto = Math.floor(m.minuto); });
  assert.equal(embarazoAvanzado(m), false);
  dias(m, 2);
  assert.equal(embarazoAvanzado(m), true);
  m.jugador.cuerpo.salud = 100;
  m.semilla = 12345;
  dias(m, 3);
  assert.equal(m.hijos.length, 1);
  assert.equal(embarazoAvanzado(m), false);
  assert.ok(m.jugador.cuerpo.salud < 100 && !m.muerte);
  const otra = deADos('el');
  otra.m.pareja!.embarazo = { desde: Math.floor(otra.m.minuto) - EMBARAZO.dura + 30, lleva: 'vos', partera: false };
  otra.m.jugador.cuerpo.salud = 5;
  horas(otra.m, 1);
  assert.equal((otra.m.muerte as Mundo['muerte'])?.causa, 'parto');
});

test('la partera baja mucho el riesgo, y si viene difícil se avisa antes', () => {
  const { m, p } = deADos('ella');
  p.nacio = Math.floor(m.minuto - 40 * ANIO);
  m.pareja!.embarazo = { desde: Math.floor(m.minuto), lleva: 'pareja', partera: false };
  const sin = riesgoDeParto(m);
  m.pareja!.embarazo.partera = true;
  assert.ok(riesgoDeParto(m).propio <= sin.propio * 0.3 && riesgoDeParto(m).criatura <= sin.criatura * 0.3);
  m.pareja!.embarazo.partera = false;
  dias(m, 7, () => { m.pareja!.visto = Math.floor(m.minuto); });
  horas(m, 1);
  assert.match(textos(m), /Conviene avisarle a Sabina/);
  m.trato.curandera = 0;
  assert.ok(decir(m, p, 'partera'));
  assert.equal(m.pareja!.embarazo!.partera, false, 'sin confianza no viene');
});

test('las pérdidas existen y quedan bien anotadas: la criatura, la pareja, un hijo con fiebre', () => {
  let criatura = 0;
  let pareja = 0;
  for (let s = 1; s <= 400; s++) {
    const { m, p } = parto(s);
    if (!m.hijos.length) { criatura++; assert.ok(!m.personas.includes(p) || p.recuerdos.some((r) => r.que === 'duelo')); }
    if (!m.personas.includes(p)) { pareja++; assert.equal(m.pareja, null); assert.ok(m.arbol.some((q) => q.id === p.id && q.causa === 'En un parto')); }
    sana(m, `parto ${s}`);
  }
  assert.ok(criatura > 4 && criatura < 50, `${criatura} de 400`);
  assert.ok(pareja > 2 && pareja < 40, `${pareja} de 400`);
  const { m, p } = deADos();
  const h = hijo(m, p, 3);
  h.rumbo = 'fiebre';
  alLado(m, h);
  assert.ok(pedir(m, { tipo: 'hijo', hijo: h.id, que: 'cuidar' }));
  assert.equal(h.rumbo, 'cuidado');
  let vueltas = 0;
  while (m.hijos.includes(h) && vueltas++ < 4000) { h.rumbo = 'fiebre'; h.nacio = Math.floor(m.minuto - 3 * ANIO); comida(m); m.pareja && (m.pareja.visto = Math.floor(m.minuto)); dias(m, 1); if (m.muerte) break; }
  assert.ok(m.arbol.some((q) => q.id === h.id && q.causa === 'De fiebre'));
  idaYVuelta(m, 'duelo');
});
let base: Mundo | null = null;
/** Un parto con esa suerte, desde la misma partida. */
function parto(semilla: number): { m: Mundo; p: Persona } {
  if (!base) {
    base = deADos('ella').m;
    base.pareja!.embarazo = { desde: Math.floor(base.minuto) - EMBARAZO.dura + 30, lleva: 'pareja', partera: false };
  }
  const m = structuredClone(base);
  const p = laPareja(m)!;
  m.semilla = semilla * 7919;
  horas(m, 1);
  return { m, p };
}

test('criar a un huérfano está abierto a cualquiera con rancho, también sin pareja', () => {
  const m = conRancho();
  m.minuto += 12 * MES;
  const p = amiga(m);
  p.aprecio = 30;
  let d = 0;
  while (!ids(m, p).includes('huerfano') && d++ < 120) { dias(m, 1); p.estado = 'libre'; if (!m.personas.includes(p)) m.personas.push(p); }
  assert.ok(d < 120, 'nunca apareció');
  const v = vistaPersona(m, p.id)!;
  const nombre = v.opciones.find((o) => o.id === 'huerfano')!.rotulo.split(' ')[2]!.replace(',', '');
  assert.ok(decir(m, p, 'huerfano'));
  const h = m.hijos[0]!;
  assert.equal(h.nombre.split(' ')[0], nombre);
  assert.deepEqual([h.origen, h.padres], ['crianza', [m.yo.id]]);
  assert.ok(edadDe(h.nacio, m.minuto) >= 2 && edadDe(h.nacio, m.minuto) <= 9);
  moverFamilia(m, 0.05);
  assert.ok(h.pos);
  assert.ok(!ids(m, p).includes('huerfano'), 'no hay otro enseguida');
  idaYVuelta(m, 'crianza');
});

test('las edades: en brazos, gurí, casi grande', () => {
  const h = { nacio: 1000 };
  assert.deepEqual([0, 1.9, 2, 11.9, 12, 17].map((a) => talleDe(h, 1000 + a * ANIO)), ['brazos', 'brazos', 'guri', 'guri', 'grande', 'grande']);
  assert.equal(edadDe(1000, 1000 + 18 * ANIO), 18);
  assert.equal(edadDe(1000, 999 + 18 * ANIO), 17);
});

test('desde los seis aprenden lo que ven hacer cerca; de lejos o más chicos, no', () => {
  const { m, p } = deADos();
  const [chico, cerca, lejos] = [hijo(m, p, 4), hijo(m, p, 9), hijo(m, p, 9)];
  const ver = (hacer: () => void): void => {
    for (let i = 0; i < 12; i++) moverFamilia(m, 0.05);
    hacer();
    for (let i = 0; i < 12; i++) { chico.pos = { ...m.jugador.pos }; cerca.pos = { ...m.jugador.pos }; lejos.pos = { x: m.jugador.pos.x + 400, y: m.jugador.pos.y }; moverFamilia(m, 0.05); }
  };
  ver(() => { m.vida.vacas++; });
  assert.ok(cerca.sabe.campo > 0 && lejos.sabe.campo === 0 && chico.sabe.campo === 0);
  assert.ok(m.yo.sabe.campo > 0 && m.yo.sabe.campo < cerca.sabe.campo);
  ver(() => { m.vida.obras++; });
  ver(() => { m.vida.robos++; });
  assert.ok(cerca.sabe.manos > 0 && cerca.sabe['mañas'] > 0);
  assert.equal(cerca.sabe.lazo, 0);
});

test('desde los ocho te acompaña uno, va en ancas, y con peligro vuelve a la casa', () => {
  const { m, p } = deADos();
  const siete = hijo(m, p, 7);
  const nueve = hijo(m, p, 9);
  const diez = hijo(m, p, 10);
  alLado(m, siete);
  assert.ok(!vistaHijo(m, siete.id)!.opciones.some((o) => o.id === 'seguir'));
  assert.equal(pedir(m, { tipo: 'hijo', hijo: siete.id, que: 'seguir' }), false);
  alLado(m, nueve);
  assert.ok(pedir(m, { tipo: 'hijo', hijo: nueve.id, que: 'seguir' }));
  assert.equal(nueve.estado, 'sigue');
  alLado(m, diez);
  assert.equal(pedir(m, { tipo: 'hijo', hijo: diez.id, que: 'seguir' }), false, 'de a uno');
  m.jugador.pos = { x: m.jugador.pos.x, y: m.jugador.pos.y + 160 };
  for (let i = 0; i < 100; i++) moverFamilia(m, 0.05);
  assert.ok(Math.hypot(nueve.pos!.x - m.jugador.pos.x, nueve.pos!.y - m.jugador.pos.y) < 60, 'no te siguió');
  assert.equal(enAncas(m), null);
  m.buscado = 80;
  moverFamilia(m, 0.05);
  assert.equal(nueve.estado, 'casa');
  alLado(m, nueve);
  assert.ok(pedir(m, { tipo: 'hijo', hijo: nueve.id, que: 'seguir' }));
  assert.equal(nueve.estado, 'casa', 'con peligro no sale');
});

test('a los 16 eligen según lo vivido, y ya no cambian solos', () => {
  const van: Record<string, number> = {};
  for (let s = 1; s <= 60; s++) {
    const { m, p } = parto(3);
    if (!m.pareja) continue;
    m.semilla = s * 104729;
    const h = hijo(m, p, 15.95);
    h.carino = s % 2 ? 90 : 5;
    h.sabe = { ...sinSaber(), ...(s % 2 ? { campo: 60, manos: 60 } : { palabra: 70, manos: 40 }) };
    dias(m, 2);
    assert.ok(['casa', 'ciudad', 'campo', 'armas'].includes(h.rumbo), h.rumbo);
    assert.equal(h.estado, h.rumbo === 'casa' ? 'casa' : 'seFue');
    van[`${s % 2 ? 'querido' : 'solo'}-${h.rumbo}`] = (van[`${s % 2 ? 'querido' : 'solo'}-${h.rumbo}`] ?? 0) + 1;
  }
  assert.ok((van['querido-casa'] ?? 0) > (van['solo-casa'] ?? 0) && (van['solo-ciudad'] ?? 0) > (van['querido-ciudad'] ?? 0), JSON.stringify(van));
});

// ---------- Quién sigue ----------
function conHerederos(): { m: Mundo; p: Persona; grande: Hijo; chico: Hijo; lejos: Hijo } {
  const { m, p } = deADos();
  const grande = hijo(m, p, 14.5);
  const chico = hijo(m, p, 5);
  const lejos = hijo(m, p, 17);
  Object.assign(lejos, { estado: 'seFue', rumbo: 'lejos', pos: null });
  Object.assign(m, { fama: 40, marca: Array.from({ length: m.marca?.length ?? 64 }, () => 1), sabe: [...m.sabe] });
  m.trato.pulpero = 50;
  m.trato.chacarero = -50;
  grande.sabe.lazo = 30;
  return { m, p, grande, chico, lejos };
}
const quienes = (m: Mundo): Sucesor[] => sucesores(m).map((s) => s.quien);

test('pueden seguir los hijos de 16 al volver y la pareja; los chicos y los que se fueron lejos, no', () => {
  const { m, p, grande, chico, lejos } = conHerederos();
  morir(m);
  const r = quienes(m);
  assert.deepEqual(r, [grande.id, 'pareja']);
  assert.ok(!r.includes(chico.id) && !r.includes(lejos.id));
  assert.ok(sucesores(m)[0]!.detalle.includes('16 años') && sucesores(m)[0]!.detalle.includes('enlazar'), sucesores(m)[0]!.detalle);
  assert.equal(sucesores(m)[1]!.nombre, p.nombre);
});

test('sigue un hijo: conserva rancho, marca, mapa y parte del trato; la familia queda viva', () => {
  const { m, p, grande, chico } = conHerederos();
  const antes = { id: m.yo.id, nombre: m.nombre, marca: m.marca, rancho: m.obras[0]!.id, visto: [...m.visto] };
  morir(m);
  heredar(m, 'Otro', ASPECTO_INICIAL, grande.id);
  assert.equal(m.nombre, grande.nombre);
  assert.equal(m.yo.id, grande.id);
  assert.ok(m.yo.padres.includes(antes.id) && m.yo.padres.includes(p.id));
  assert.equal(m.yo.sabe.lazo, 30);
  assert.deepEqual([m.trato.pulpero, m.trato.chacarero, m.fama], [30, -30, 20]);
  assert.deepEqual(m.marca, antes.marca);
  assert.deepEqual(m.visto, antes.visto);
  assert.ok(m.obras.some((o) => o.id === antes.rancho && o.clase === 'rancho'));
  assert.ok(m.hijos.includes(chico) && !m.hijos.includes(grande));
  assert.equal(edadDe(chico.nacio, m.minuto), 7);
  assert.ok(m.personas.includes(p) && p.casa === 'rancho');
  for (const o of ids(m, p)) assert.ok(!NINGUNA.test(o), 'con su madre, nunca');
  const a = m.arbol.find((q) => q.id === antes.id)!;
  assert.deepEqual([a.nombre, a.causa, a.pareja], [antes.nombre, 'De un balazo', p.nombre]);
  assert.deepEqual(a.tumba, m.tumbas[m.tumbas.length - 1]!.pos);
  assert.ok(a.vida.length > 5);
  const ramas = arbolDe(m);
  const de = (id: number): string => ramas.find((r) => r.id === id)!.parentesco;
  assert.match(de(antes.id), /padre|madre|crió/);
  assert.equal(de(p.id), 'tu madre');
  assert.match(de(chico.id), /tu herman[oa]/);
  assert.equal(de(m.yo.id), 'vos');
  assert.deepEqual(ramas.map((r) => r.nacio), ramas.map((r) => r.nacio).sort((x, y) => x - y));
  // Tiene 16: todavía nada de noviazgo con nadie.
  assert.equal(edadDe(m.yo.nacio, m.minuto), 16);
  for (const q of m.personas.filter((c) => c.estado === 'libre')) { q.conocio = 0; q.aprecio = 90; for (const o of ids(m, q)) assert.ok(!NINGUNA.test(o), o); }
  idaYVuelta(m, 'sigue un hijo');
});

test('sigue la pareja, y la criatura en camino nace en esos dos años', () => {
  const { m, p, grande, chico } = conHerederos();
  const murio = m.yo.id;
  m.pareja!.embarazo = { desde: Math.floor(m.minuto) - 3 * MES, lleva: 'pareja', partera: true };
  m.semilla = 99;
  const cuantos = m.hijos.length;
  morir(m);
  heredar(m, 'Otro', ASPECTO_INICIAL, 'pareja');
  assert.deepEqual([m.nombre, m.yo.id, m.pareja], [p.nombre, p.id, null]);
  assert.ok(!m.personas.includes(p));
  assert.ok(m.hijos.includes(grande) && m.hijos.includes(chico));
  assert.equal(m.hijos.length, cuantos + 1);
  const bebe = m.hijos[m.hijos.length - 1]!;
  assert.deepEqual(bebe.padres, [murio, p.id]);
  assert.equal(edadDe(bebe.nacio, m.minuto), 1);
  assert.equal(arbolDe(m).find((r) => r.id === murio)!.parentesco, segunSexo(arbolDe(m).find((r) => r.id === murio)!.parentesco));
  assert.match(arbolDe(m).find((r) => r.id === chico.id)!.parentesco, /tu hij[oa]/);
  idaYVuelta(m, 'sigue la pareja');
});
const segunSexo = (t: string): string => { assert.match(t, /de tus hijos|de tu familia|tu pareja/); return t; };

test('sigue alguien de afuera: empieza de cero y la familia hace su vida por el pago', () => {
  const { m, p, grande, chico } = conHerederos();
  const rancho = m.obras[0]!.id;
  morir(m);
  heredar(m, 'Forastero', ASPECTO_INICIAL, 'nadie');
  assert.equal(m.nombre, 'Forastero');
  const edad = edadDe(m.yo.nacio, m.minuto);
  assert.ok(edad >= 18 && edad <= 30, `${edad} años`);
  assert.deepEqual([m.yo.padres, m.hijos, m.pareja], [[], [], null]);
  assert.equal(m.trato.pulpero, 0);
  assert.ok(m.obras.some((o) => o.id === rancho));
  assert.ok(m.personas.includes(p) && p.casa !== 'rancho' && p.conocio === -1 && p.aprecio === 0);
  assert.ok(!m.personas.some((q) => q.id === grande.id || q.id === chico.id), 'los menores no quedan como sueltos');
  assert.equal(m.arbol.length, 1);
  idaYVuelta(m, 'sigue nadie');
  // Un hijo ya adulto queda en el pago como cualquiera, y se acuerda de quién es.
  const otra = deADos();
  const h = hijo(otra.m, otra.p, 19);
  h.rumbo = 'casa';
  morir(otra.m);
  heredar(otra.m, 'Forastero', ASPECTO_INICIAL, 'nadie');
  assert.ok(otra.m.personas.some((q) => q.id === h.id && q.nombre === h.nombre));
  assert.ok(parientes(otra.m, h.id, otra.p.id));
  idaYVuelta(otra.m, 'hijo adulto en el pago');
});

test('un sucesor que no puede no hereda: sigue alguien de afuera', () => {
  for (const quien of ['pareja', 12345, -1] as Sucesor[]) {
    const m = nuevo(6);
    avanzar(m, QUIETO, 0.05);
    morir(m);
    heredar(m, 'Forastero', ASPECTO_INICIAL, quien);
    assert.equal(m.nombre, 'Forastero');
    sana(m, String(quien));
  }
  const { m, chico } = conHerederos();
  morir(m);
  heredar(m, 'Forastero', ASPECTO_INICIAL, chico.id);
  assert.equal(m.nombre, 'Forastero');
});

test('generaciones encadenadas hasta 1828 sin romperse, con cualquiera de los tres', () => {
  for (const semilla of [1, 7, 21, 40]) {
    const m = conRancho(semilla);
    let vidas = 0;
    let hijos = 0;
    while (fecha(m).anio < 1828) {
      comida(m);
      if (m.pareja) {
        const p = laPareja(m)!;
        m.pareja.visto = Math.floor(m.minuto);
        p.aprecio = Math.max(p.aprecio, 70);
        moverFamilia(m, 0.05);
        for (const o of ids(m, p)) if (o === 'hijo' || o === 'hijo:vos' || o === 'huerfano') decir(m, p, o);
      } else if (edadDe(m.yo.nacio, m.minuto) >= 18) {
        const q = m.personas.find((c) => c.estado === 'libre' && !parientes(m, m.yo.id, c.id) && Math.abs(c.nacio - m.yo.nacio) < 20 * ANIO);
        if (q) juntarse(m, q);
      }
      m.jugador.cuerpo.salud = 100;
      dias(m, 1);
      hijos = Math.max(hijos, m.hijos.length);
      sana(m, `semilla ${semilla}, día ${Math.floor(m.minuto / MES)}`);
      if (m.muerte || Math.floor(m.minuto / MES) % 60 === 59) {
        if (!m.muerte) morir(m);
        const r = sucesores(m);
        heredar(m, 'Forastero', ASPECTO_INICIAL, r.length ? r[(vidas + semilla) % r.length]!.quien : 'nadie');
        despejar(m);
        vidas++;
        moverFamilia(m, 0.05);
        idaYVuelta(m, `semilla ${semilla}, vida ${vidas}`);
        const ramas = arbolDe(m);
        assert.equal(ramas.filter((q) => q.vos).length, 1);
        for (const q of ramas) assert.ok(q.parentesco && Number.isFinite(q.nacio) && q.donde, JSON.stringify(q));
      }
    }
    assert.ok(vidas >= 4 && hijos >= 1, `semilla ${semilla}: ${vidas} vidas, ${hijos} hijos`);
  }
});

// ---------- El tiempo en la cara ----------
test('desde los 45 se encanece de a poco y no cambia nada más', () => {
  const a = { ...ASPECTO_INICIAL, pelo: 0 };
  assert.equal(aspectoDeHoy(a, 0, 44 * ANIO), a);
  let canos = 0;
  for (let i = 0; i < 200; i++) if (aspectoDeHoy(a, i * 777, i * 777 + 51 * ANIO).pelo === 4) canos++;
  assert.ok(canos > 50 && canos < 150, `${canos} de 200 a los 51`);
  assert.deepEqual(aspectoDeHoy(a, 0, 58 * ANIO), { ...a, pelo: 4 });
});

// ---------- Guardado ----------
test('una partida de antes recibe a su gente al abrirse, con 18 años cumplidos', () => {
  for (const version of [2, 3, 4]) {
    const m = validarMundo({ version, semilla: 7, minuto: 40 * MES })!;
    assert.equal(m.personas.length, GENTE.solteras, `versión ${version}`);
    assert.ok(edadDe(m.yo.nacio, m.minuto) >= 18);
    sana(m, `versión ${version}`);
  }
});

test('basura: ids repetidos, padres que no existen, parejas de menores o de parientes', () => {
  const { m, p } = deADos();
  hijo(m, p, 10);
  const texto = memoria();
  guardar(m, texto);
  const abrir = (cambia: (d: any) => void): Mundo => { const d = JSON.parse(texto.valor!); cambia(d); const r = validarMundo(d)!; sana(r, String(cambia)); for (let i = 0; i < 5; i++) avanzar(r, QUIETO, 0.05); return r; };
  assert.ok(abrir(() => undefined).pareja);
  assert.equal(abrir((d) => { d.yo.nacio = d.minuto - 17 * ANIO; }).pareja, null, 'menor quien juega');
  assert.equal(abrir((d) => { d.personas.find((q: any) => q.id === d.pareja.persona).nacio = d.minuto - 17 * ANIO; }).pareja, null, 'menor la pareja');
  assert.equal(abrir((d) => { d.personas.find((q: any) => q.id === d.pareja.persona).padres = [d.yo.id]; d.yo.nacio -= 9 * ANIO; }).pareja, null, 'pariente');
  assert.equal(abrir((d) => { d.pareja.persona = d.hijos[0].id; }).pareja, null, 'un hijo');
  assert.equal(abrir((d) => { d.hijos.push({ ...d.hijos[0] }); }).hijos.length, 1);
  assert.deepEqual(abrir((d) => { d.hijos[0].padres = [99999, 'x', -1]; }).hijos[0]!.padres, []);
  assert.ok(!abrir((d) => { d.hijos[0].nombre = '<img src=x>'; }).hijos[0]!.nombre.includes('<'));
  abrir((d) => { d.hijos[0].nacio = d.minuto - 4 * ANIO; d.hijos[0].estado = 'sigue'; });
  for (const k of PROPIO) for (const v of [null, 0, 'x', [], {}, [null, 1, {}], { id: NaN }, Array.from({ length: 500 }, () => ({ id: 1 }))]) abrir((d) => { d[k] = v; });
  // Cualquier campo de adentro, roto de cualquier manera.
  for (const k of ['personas', 'hijos'] as const) for (const campo of Object.keys(JSON.parse(texto.valor!)[k][0])) for (const v of [null, -1e99, 1e99, 'constructor', '__proto__', [], {}, [[[]]]]) abrir((d) => { d[k][0][campo] = v; });
});

test('todo lleno entra en menos de 25.000 letras', () => {
  const { m, p } = deADos();
  while (m.hijos.length < HIJOS.tope) Object.assign(hijo(m, p, 3 + m.hijos.length), { nombre: 'ÑÑÑÑÑÑÑÑÑÑÑÑÑÑ', pos: { x: 1234.123456789012, y: 1234.123456789012 }, sabe: { campo: 12.345, lazo: 12.345, caballo: 12.345, manos: 12.345, palabra: 12.345, 'mañas': 12.345 }, rumbo: 'cuidado' });
  const molde = m.personas[0]!;
  while (m.personas.length < GENTE.tope) m.personas.push({ ...structuredClone(molde), id: 500 + m.personas.length, estado: 'libre' });
  for (const q of m.personas) Object.assign(q, { nombre: 'ÑÑÑÑÑÑÑÑÑÑÑÑÑÑ', pos: { x: 1234.123456789012, y: 1234.123456789012 }, recuerdos: Array.from({ length: GENTE.recuerdos }, () => ({ que: 'nacimiento', minuto: 1234567 })), padres: [1, 2] });
  m.arbol = Array.from({ length: LEGADO.ancestros }, (_, i) => ({ id: 900 + i, nombre: 'ÑÑÑÑÑÑÑÑÑÑÑÑÑÑ', aspecto: m.aspecto, nacio: -1234567, murio: 1234567, causa: 'x'.repeat(40), padres: [900, 901, 902], pareja: 'ÑÑÑÑÑÑÑÑÑÑÑÑÑÑ', vida: 'x'.repeat(120), tumba: { x: 1234.123456789012, y: 1234.123456789012 }, genero: 'ella' }));
  const largo = PROPIO.reduce((s, k) => s + JSON.stringify(m[k]).length, 0);
  assert.ok(largo < 25000, `${largo}`);
});

test('cuesta poco: por cuadro, menos de diez microsegundos', () => {
  const { m, p } = deADos();
  for (const e of [3, 7, 9, 13]) hijo(m, p, e);
  const medir = (): number => { const t = performance.now(); for (let i = 0; i < 20000; i++) moverFamilia(m, 0.016); return ((performance.now() - t) / 20000) * 1000; };
  medir();
  const us = Math.min(medir(), medir(), medir());
  assert.ok(us < 10, `${us.toFixed(1)} µs`);
});

test('un pedido con cualquier cosa no rompe nada', () => {
  const { m, p } = deADos();
  const h = hijo(m, p, 9);
  alLado(m, h);
  alLado(m, p);
  for (const que of ['', 'constructor', 'nombrar', 'regalar', 'hijo', 'seguir']) for (const bulto of [NaN, -1, 1e9]) {
    pedir(m, { tipo: 'persona', persona: p.id, que, bulto } as Pedido);
    pedir(m, { tipo: 'persona', persona: -5, que, bulto } as Pedido);
    pedir(m, { tipo: 'hijo', hijo: h.id, que, nombre: 7 as unknown as string });
  }
  sana(m, 'pedidos');
});

test('en ancas va con vos y no tapa lo que se hace desde el caballo', () => {
  const { m, p } = deADos();
  const h = hijo(m, p, 9);
  h.estado = 'sigue';
  m.personas = [p];
  p.pos = null;
  m.jugador.pos = { x: 1500, y: 900 };
  const c = { ...nuevo(3).caballos[0]!, estado: 'montado' as const };
  m.caballos = [c];
  moverFamilia(m, 0.05);
  assert.equal(enAncas(m), h);
  assert.deepEqual(h.pos, m.jugador.pos);
  assert.equal(accionFamilia(m), null);
});

test('un rato largo de una vez en tu casa no cuenta como ausencia', () => {
  const { m, p } = deADos();
  const antes = m.minuto;
  m.minuto += 6 * MES;
  correrFamilia(m, antes);
  assert.ok(!p.recuerdos.some((r) => r.que === 'ausencia'));
  assert.ok(m.minuto - m.pareja!.visto < MES);
});

test('quien es de la familia amanece en la puerta de su rancho; un desconocido, no', () => {
  for (const conRancho of [true, false]) {
    const m = nuevo();
    m.minuto = 30 * 12 * 1440;
    if (conRancho) m.obras.push({ id: 1, clase: 'rancho', pos: { x: 1500, y: 500 }, puesto: {}, avance: 1, estado: 100, cueros: [], sol: 0, desde: 0, hasta: 0, cosecha: 0 });
    m.yo.nacio = m.minuto - 45 * 12 * 1440;
    avanzar(m, QUIETO, 0.05);
    const p = m.personas[0]!;
    nacer(m, m.yo.id, m.aspecto, p, m.minuto - 20 * 12 * 1440);
    const quien = m.hijos[0]!.id;
    m.muerte = { causa: 'enfriado', minuto: m.minuto };
    heredar(m, 'Otra', m.aspecto, quien);
    assert.equal(m.yo.id, quien);
    assert.equal(Math.hypot(m.jugador.pos.x - 1500, m.jugador.pos.y - 500) < 60, conRancho);
  }
});

test('con la memoria llena, un regalo no borra la charla del día: a la tarde no cree que la plantaron', () => {
  const m = conRancho();
  m.minuto += 12 * MES;
  const p = amiga(m);
  aLas(m, 8);
  p.recuerdos = [...(['regalo', 'regalo', 'regalo', 'baile', 'faena', 'cumplio', 'fallo'] as const).map((que, i) => ({ que, minuto: Math.floor(m.minuto) - (8 - i) * MES })), { que: 'ayuda' as const, minuto: Math.floor(m.minuto / MES) * MES + 9 * 60 }];
  aLas(m, 10);
  assert.ok(decir(m, p, 'charlar:vida'));
  m.jugador.bolsa = [{ articulo: 'pan', cantidad: 3, nacio: Math.floor(m.minuto), calidad: 1 }];
  assert.ok(decir(m, p, 'regalar', 0));
  assert.ok(p.recuerdos.length <= GENTE.recuerdos);
  assert.ok(p.recuerdos.some((r) => r.que === 'charla'), 'se olvidó de la charla de hoy');
  aLas(m, 19);
  assert.equal(p.recuerdos.filter((r) => r.que === 'fallo').length, 1);
});
