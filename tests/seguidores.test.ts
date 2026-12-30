/** Tu gente: quién viene y por qué, qué hace, qué come, cuándo se va y qué pasa si faltás vos. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ASPECTO_INICIAL } from '../src/arte/personaje.ts';
import { armar, type Estado } from '../src/escenas/paneles.ts';
import { responder } from '../src/escenas/elegir.ts';
import { avanzar, crearMundo, heredar, pasarMinutos, pedir } from '../src/sim/mundo.ts';
import { dar } from '../src/sim/bolsa.ts';
import { sucesores } from '../src/sim/familia.ts';
import { aTexto, deTexto } from '../src/sim/guardado.ts';
import { cuidaTuGente, entreVarios, moverSeguidores, porQueNo, trasPelea, tuGente } from '../src/sim/seguidores.ts';
import { fichaDe, pagoDe, retratoDe } from '../src/sim/charla-seguidores.ts';
import { PARROQUIANOS, conocido, presentes } from '../src/sim/parroquia.ts';
import { empezarPinas, golpear } from '../src/sim/pinas.ts';
import { trabajarObra } from '../src/sim/obras.ts';
import { OBRAS } from '../src/sim/numeros.ts';
import { sumarCaballo } from '../src/sim/caballos.ts';
import { SITIOS, elSitio } from '../src/sim/sitios.ts';
import { montonesDe } from '../src/sim/montones.ts';
import { MESA_PAGO } from '../src/sim/mapa.ts';
import { SIGUEN } from '../src/sim/numeros-seguidores.ts';
import { ANHELOS, type Companero, type Mundo, type Obra } from '../src/sim/tipos.ts';
import { cambioTodo } from '../src/sim/vivo.ts';
import { contesta, entra } from './paneles-util.ts';

const DIA = 1440;
const QUIETO = { dir: { x: 0, y: 0 }, accion: false, agachado: false };
const dicho = (m: Mundo): string => avanzar(m, QUIETO, 0).flatMap((a) => (a.tipo === 'cartel' ? [a.texto] : [])).join(' ');
/** Al lado de la mesa, a la tarde, con todos bien dispuestos. */
function enMesa(semilla = 7): Mundo {
  const m = crearMundo(semilla, 'Prueba', ASPECTO_INICIAL);
  m.minuto = 15 * 60;
  m.jugador.pos = { x: MESA_PAGO.x, y: MESA_PAGO.y + 26 };
  for (const p of PARROQUIANOS) conocido(m, p.id).aprecio = 60;
  return m;
}
function con(...ids: string[]): Mundo {
  const m = enMesa();
  for (const id of ids) assert.ok(pedir(m, { tipo: 'proponer', quien: id }), `${id}: ${dicho(m)}`);
  dicho(m);
  return m;
}
/** Un rancho hecho donde se está parado, lejos de la mesa. */
function conRancho(m: Mundo): Obra {
  m.jugador.pos = { x: 1000, y: 700 };
  const o: Obra = { id: m.serie++, clase: 'rancho', pos: { x: 1000, y: 680 }, puesto: {}, avance: 1, estado: 60, hasta: 0, cueros: [], cosecha: 0, desde: 0 } as unknown as Obra;
  m.obras.push(o);
  cambioTodo(m);
  return o;
}
const uno = (m: Mundo, id = 'benito'): Companero => m.companeros.find((c) => c.id === id)!;
/** Los cuerpos aguantan: acá se prueba a la gente, no al hambre de quien juega. */
function dias(m: Mundo, n: number, cada?: () => void): void {
  for (let i = 0; i < n * 24; i++) {
    Object.assign(m.jugador.cuerpo, { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 });
    m.jugador.males = {};
    m.cruce = null;
    cada?.();
    pasarMinutos(m, 60);
  }
}

test('nadie viene por apretar un botón: hace falta que te quieran, no deber y tener lugar', () => {
  const m = enMesa();
  conocido(m, 'benito').aprecio = 10;
  assert.match(porQueNo(m, 'benito')!, /no te conozco/);
  assert.equal(pedir(m, { tipo: 'proponer', quien: 'benito' }), false);
  conocido(m, 'benito').aprecio = 60;
  m.deudas = [{ con: 'zurdo', cuanto: 5, clase: 'juego', desde: 0, plazo: 0, faltas: 0 }];
  assert.match(porQueNo(m, 'benito')!, /debés/);
  m.deudas = [];
  m.fama = -60;
  assert.ok(porQueNo(m, 'benito'));
  m.fama = 0;
  assert.equal(porQueNo(m, 'benito'), null);
  assert.ok(porQueNo(m, 'cosme'), 'Don Cosme no va a ningún lado');
  for (const id of ['benito', 'zurdo', 'rosario']) assert.ok(pedir(m, { tipo: 'proponer', quien: id }), id);
  assert.match(porQueNo(m, 'pancho')!, /mandar/);
  m.yo.sabe.palabra = 80;
  assert.equal(porQueNo(m, 'pancho'), null, 'sabiendo mandar entran más');
});

test('proponer es de frente', () => {
  const m = enMesa();
  m.jugador.pos = { x: 1500, y: 900 };
  assert.equal(pedir(m, { tipo: 'proponer', quien: 'benito' }), false);
  assert.equal(pedir(m, { tipo: 'proponer', quien: 'nadie' }), false);
  assert.equal(pedir(m, { tipo: 'proponer', quien: '__proto__' }), false);
});

test('la gente de los sitios también se suma, y deja vacío su lugar', () => {
  const m = enMesa();
  const s = SITIOS.find((q) => q.gente.some((g) => g.oficio === 'vecino') && q.clase === 'toldos')!;
  const n = s.gente.findIndex((g) => g.oficio === 'vecino');
  const id = `${s.id}:${n}`;
  m.minuto = 12 * 60;
  m.jugador.pos = { x: s.pos.x + s.gente[n]!.dx, y: s.pos.y + s.gente[n]!.dy + 20 };
  avanzar(m, QUIETO, 0.05);
  assert.ok(m.gente.some((g) => g.quien === id));
  m.renombre[s.id] = 50;
  assert.ok(pedir(m, { tipo: 'proponer', quien: id }), dicho(m));
  assert.ok(uno(m, id).caballo >= 0, 'en las tolderías andan todos a caballo');
  for (let i = 0; i < 40; i++) avanzar(m, QUIETO, 0.05);
  assert.ok(!m.gente.some((g) => g.quien === id));
  assert.ok(uno(m, id).pos);
});

test('todos los que pueden venir tienen cara, saberes y algo que quieren', () => {
  const vistos = new Set<string>();
  for (const s of SITIOS) s.gente.forEach((g, n) => {
    const f = fichaDe(`${s.id}:${n}`);
    if (!f) { assert.ok(s.id === 'intramuros' || ['pulpero', 'cura', 'herrero', 'posta', 'cacique', 'estanciera'].includes(g.oficio)); return; }
    vistos.add(f.quiere);
    assert.ok(f.quiere !== 'caballo' || f.caballo < 0, 'no pide lo que ya tiene');
    assert.ok(retratoDe(`${s.id}:${n}`).nombre);
    assert.notEqual(pagoDe(`${s.id}:${n}`).id, s.id);
  });
  for (const p of PARROQUIANOS) if (p.id !== 'cosme') { vistos.add(fichaDe(p.id)!.quiere); assert.ok(elSitio(pagoDe(p.id).id)); }
  assert.deepEqual([...vistos].sort(), [...ANHELOS].sort());
});

test('el que va con vos te sigue, y se sienta a la mesa a la que te arrimás', () => {
  const m = con('benito');
  assert.ok(presentes(m, 'pago').some((s) => s.quien.id === 'benito'));
  avanzar(m, QUIETO, 0.05);
  assert.equal(uno(m).pos, null, 'sentado');
  m.jugador.pos = { x: MESA_PAGO.x + 330, y: MESA_PAGO.y + 160 };
  for (let i = 0; i < 400; i++) avanzar(m, QUIETO, 0.05);
  const p = uno(m).pos!;
  assert.ok(Math.hypot(p.x - m.jugador.pos.x, p.y - m.jugador.pos.y) < 60);
  assert.ok(!presentes(m, 'pago').some((s) => s.quien.id === 'benito'), 'no está en dos lados');
});

test('siempre queda alguien en la mesa, aunque te los lleves', () => {
  const m = con('gervasia', 'zurdo', 'benito');
  m.jugador.pos = { x: 1500, y: 900 };
  for (let d = 0; d < 20; d++) { m.minuto = d * DIA + 15 * 60; m.clima = 'despejado'; assert.ok(presentes(m, 'pago').length > 0, `día ${d}`); }
});

test('comen una vez por día; sin comida avisan, y al tercero se van', () => {
  const m = con('benito', 'zurdo');
  m.jugador.pos = { x: 1500, y: 900 };
  m.jugador.bolsa = [];
  dar(m, 'charque', 4);
  dias(m, 2);
  assert.equal(m.jugador.bolsa.find((b) => b.articulo === 'charque')?.cantidad ?? 0, 0);
  assert.equal(uno(m).hambre, 0);
  dias(m, 1);
  assert.equal(uno(m).hambre, 1);
  dias(m, 2);
  assert.equal(tuGente(m).length, 0);
  assert.equal(uno(m).hace, 'seFue');
  assert.match(porQueNo(m, 'benito')!, /anduve/);
});

test('bien tratados se afirman; olvidados se van cansando', () => {
  const bien = con('rosario');
  bien.jugador.pos = { x: 1500, y: 900 };
  bien.jugador.plata = 200;
  const antes = uno(bien, 'rosario').lealtad;
  avanzar(bien, QUIETO, 0.05);
  assert.ok(pedir(bien, { tipo: 'cumplir', quien: 'rosario' }), dicho(bien));
  assert.equal(bien.jugador.plata, 160);
  assert.ok(uno(bien, 'rosario').cumplido && uno(bien, 'rosario').lealtad > antes + 20);
  const mal = con('rosario');
  mal.jugador.pos = { x: 1500, y: 900 };
  const llena = (): void => { mal.jugador.bolsa = []; dar(mal, 'charque', 9); };
  dias(mal, 16, llena);
  const c = uno(mal, 'rosario');
  assert.ok(c.lealtad < 45, `${c.lealtad}`);
  dias(mal, 25, llena);
  assert.equal(c.hace, 'seFue', 'lo olvidado termina en que se va');
});

test('repartir afirma, dos veces el mismo día menos, y guardarse todo se comenta', () => {
  const m = con('benito', 'zurdo');
  m.jugador.pos = { x: 1500, y: 900 };
  avanzar(m, QUIETO, 0.05);
  m.jugador.plata = 100;
  const l0 = uno(m).lealtad;
  assert.ok(pedir(m, { tipo: 'repartir', cuanto: 30 }));
  const l1 = uno(m).lealtad;
  assert.ok(pedir(m, { tipo: 'repartir', cuanto: 30 }));
  const l2 = uno(m).lealtad;
  assert.ok(l1 - l0 > 5 && l2 - l1 < (l1 - l0) / 2);
  assert.equal(m.jugador.plata, 40);
  assert.equal(pedir(m, { tipo: 'repartir', cuanto: -50 }), false);
  assert.equal(m.jugador.plata, 40);
  m.jugador.plata = 300;
  const llena = (): void => { m.jugador.bolsa = []; dar(m, 'charque', 9); };
  uno(m).cumplido = true;
  dias(m, 6, llena);
  assert.ok(uno(m).lealtad < l2 + 6 - 1, 'alguna vez lo comentaron');
});

test('en el rancho trabajan: leña, techo, fuego y menos ladrones', () => {
  const m = con('benito', 'zurdo', 'gervasia');
  const casa = conRancho(m);
  for (const c of m.companeros) c.pos = { x: 1000, y: 712 };
  assert.ok(pedir(m, { tipo: 'mandar', quien: 'benito', que: 'lena' }), dicho(m));
  assert.ok(pedir(m, { tipo: 'mandar', quien: 'zurdo', que: 'rancho' }));
  assert.equal(entreVarios(m) > 1, true);
  assert.ok(cuidaTuGente(m) < 0.2);
  const llena = (): void => { m.jugador.bolsa = []; dar(m, 'charque', 9); m.clima = 'despejado'; };
  dias(m, 3, llena);
  const hay = (a: string): number => montonesDe(m, casa).reduce((s, q) => s + q.bolsa.filter((b) => b.articulo === a).reduce((t, b) => t + b.cantidad, 0), 0);
  assert.ok(hay('lena') >= 10 && hay('paja') >= 12, `${hay('lena')} ${hay('paja')}`);
  assert.ok(casa.estado > 65, `${casa.estado}`);
  dias(m, 20, llena);
  assert.ok(hay('lena') < 40, 'no juntan para siempre');
});

test('sin rancho no hay a quién mandarle cuidarlo, y de lejos no se manda', () => {
  const m = con('benito');
  m.jugador.pos = { x: 1500, y: 900 };
  avanzar(m, QUIETO, 0.05);
  assert.equal(pedir(m, { tipo: 'mandar', quien: 'benito', que: 'rancho' }), false);
  uno(m).pos = { x: 200, y: 200 };
  assert.equal(pedir(m, { tipo: 'mandar', quien: 'benito', que: 'pregunta' }), false);
});

test('el que sale a averiguar vuelve al otro día con algo', () => {
  const m = con('benito');
  m.jugador.pos = { x: 1500, y: 900 };
  avanzar(m, QUIETO, 0.05);
  const sabia = m.sabe.length;
  assert.ok(pedir(m, { tipo: 'mandar', quien: 'benito', que: 'pregunta' }));
  assert.equal(uno(m).pos, null);
  dias(m, 0.5);
  assert.equal(uno(m).hace, 'pregunta');
  dias(m, 1);
  assert.equal(uno(m).hace, 'sigue');
  assert.equal(m.sabe.length, sabia + 1);
  m.buscado = 80;
  assert.ok(pedir(m, { tipo: 'mandar', quien: 'benito', que: 'pregunta' }) || (avanzar(m, QUIETO, 0.05), pedir(m, { tipo: 'mandar', quien: 'benito', que: 'pregunta' })), dicho(m));
  dias(m, 1.2);
  assert.ok(m.buscado < 60);
});

test('un caballo se da y no vuelve; a caballo te siguen a la par, y a pie se vuelven', () => {
  const m = con('pancho');
  m.jugador.pos = { x: 1500, y: 900 };
  avanzar(m, QUIETO, 0.05);
  const dado = sumarCaballo(m, { pos: { x: 1520, y: 910 }, semilla: 3, recado: true })!;
  const mio = sumarCaballo(m, { pos: { x: 1500, y: 905 }, semilla: 4, recado: true })!;
  assert.ok(pedir(m, { tipo: 'cumplir', quien: 'pancho', caballo: dado.id }), dicho(m));
  assert.ok(!m.caballos.includes(dado) && uno(m, 'pancho').caballo === dado.pelaje && uno(m, 'pancho').cumplido);
  assert.equal(pedir(m, { tipo: 'cumplir', quien: 'pancho', caballo: mio.id }), false, 'ya tiene');
  assert.ok(pedir(m, { tipo: 'montar' }), dicho(m));
  mio.estado = 'montado';
  for (let i = 0; i < 600; i++) { m.cruce = null; mio.fondo = 100; m.jugador.cuerpo.salud = 100; avanzar(m, { dir: { x: 1, y: 0.2 }, accion: false, agachado: false }, 0.05); }
  const p = uno(m, 'pancho').pos!;
  assert.ok(Math.hypot(p.x - m.jugador.pos.x, p.y - m.jugador.pos.y) < 260, 'sigue a la par');
});

test('perder una pelea lastima; herido y andando puede morirse, y queda la tumba', () => {
  let heridos = 0;
  let muertos = 0;
  for (let s = 1; s <= 60; s++) {
    const m = con('benito');
    m.semilla = s * 977;
    m.jugador.pos = { x: 1500, y: 900 };
    avanzar(m, QUIETO, 0.05);
    trasPelea(m, false);
    if (uno(m).herido) heridos++;
    uno(m).herido = m.minuto + 4000;
    const tumbas = m.tumbas.length;
    trasPelea(m, false);
    if (uno(m).hace === 'falta') { muertos++; assert.equal(m.tumbas.length, tumbas + 1); assert.equal(m.tumbas.at(-1)!.nombre, 'Benito Mina'); assert.match(porQueNo(m, 'benito')!, /no está/); }
  }
  assert.ok(heridos > 5 && heridos < 40, `${heridos}`);
  assert.ok(muertos > 5 && muertos < 40, `${muertos}`);
});

test('los tuyos enseñan lo que mejor saben, una vez por día y hasta donde saben', () => {
  const m = con('benito');
  m.jugador.pos = { x: 1500, y: 900 };
  assert.equal(pedir(m, { tipo: 'aprenderDe', quien: 'benito' }), false, 'de lejos no');
  avanzar(m, QUIETO, 0.05);
  const antes = m.yo.sabe.caballo, hora = m.minuto;
  assert.ok(pedir(m, { tipo: 'aprenderDe', quien: 'benito' }), dicho(m));
  assert.ok(m.yo.sabe.caballo > antes);
  assert.ok(m.minuto >= hora + 120);
  assert.equal(pedir(m, { tipo: 'aprenderDe', quien: 'benito' }), false, 'una por día');
  m.sabidos = [];
  for (const s of Object.keys(m.yo.sabe) as (keyof typeof m.yo.sabe)[]) m.yo.sabe[s] = 100;
  assert.equal(pedir(m, { tipo: 'aprenderDe', quien: 'benito' }), false);
  assert.equal(m.yo.sabe.caballo, 100, 'aprender nunca baja lo que se sabe');
});

test('los yuyos curan', () => {
  const m = con('benito');
  m.jugador.pos = { x: 1500, y: 900 };
  avanzar(m, QUIETO, 0.05);
  uno(m).herido = m.minuto + 1400;
  assert.equal(pedir(m, { tipo: 'curarA', quien: 'benito' }), false);
  dar(m, 'yuyos', 1);
  assert.ok(pedir(m, { tipo: 'curarA', quien: 'benito' }));
  assert.equal(uno(m).herido, 0);
});

test('si faltás vos, sigue uno leal, con su cara y lo que sabe; los demás se quedan o se van según lo que sentían', () => {
  const m = con('benito', 'zurdo', 'rosario');
  conRancho(m);
  uno(m).lealtad = 80;
  uno(m, 'zurdo').lealtad = 20;
  uno(m, 'rosario').lealtad = 55;
  m.fama = 40;
  m.muerte = { causa: 'bala', minuto: m.minuto };
  const s = sucesores(m);
  assert.deepEqual(s.map((q) => q.quien), ['companero:benito']);
  heredar(m, 'x', ASPECTO_INICIAL, 'companero:benito');
  assert.equal(m.nombre, 'Benito Mina');
  assert.equal(m.yo.sabe.caballo, 60);
  assert.equal(m.yo.genero, 'el');
  assert.equal(m.fama, 20);
  assert.deepEqual(m.companeros.map((c) => [c.id, c.hace]), [['benito', 'falta'], ['zurdo', 'seFue'], ['rosario', 'rancho']]);
  for (let d = 0; d < 20; d++) assert.ok(!presentes({ ...m, minuto: m.minuto + d * DIA }, 'pago').some((q) => q.quien.id === 'benito'), 'Benito sos vos');
  assert.ok(deTexto(aTexto(m)!));
});

test('en la pantalla se elige a quien sigue, sea del pago o de lejos, y si había alguien tuyo cerca hay entierro', () => {
  const m = con('benito');
  m.jugador.pos = { x: 1500, y: 900 };
  uno(m).lealtad = 90;
  const lejos = `${SITIOS.find((s) => s.gente.some((g) => g.oficio === 'vecino'))!.id}`;
  const n = elSitio(lejos)!.gente.findIndex((g) => g.oficio === 'vecino');
  m.companeros.push({ ...uno(m), id: `${lejos}:${n}`, pos: { x: 1510, y: 905 } });
  m.muerte = { causa: 'bala', minuto: m.minuto };
  uno(m).pos = null;
  for (const id of ['benito', `${lejos}:${n}`]) {
    const quien = `companero:${id}`;
    const r = responder(m, { tipo: 'sigue', mensaje: '' }, `s:${quien}`)!;
    assert.ok(r.a === 'panel' && r.estado.tipo === 'sigue' && r.estado.quien === quien, id);
    assert.equal(armar(m, r.estado).titulo, retratoDe(id).nombre);
    entra(armar(m, r.estado));
    assert.deepEqual(responder(m, r.estado, 'seguir'), { a: 'heredar', quien });
  }
  const solo = structuredClone(m);
  solo.companeros = [];
  heredar(solo, 'Otro', ASPECTO_INICIAL);
  assert.equal(solo.tumbas.at(-1)!.enterrada, false);
  heredar(m, 'x', ASPECTO_INICIAL, 'companero:benito');
  assert.equal(m.tumbas.at(-1)!.enterrada, true);
});

test('con un desconocido no se queda nadie, y los muertos no vuelven', () => {
  const m = con('benito', 'zurdo');
  uno(m, 'zurdo').hace = 'falta';
  m.muerte = { causa: 'bala', minuto: m.minuto };
  heredar(m, 'Otro', ASPECTO_INICIAL);
  assert.deepEqual(m.companeros.map((c) => [c.id, c.hace]), [['zurdo', 'falta']]);
});

test('se guarda y vuelve igual; lo inventado no entra; las partidas viejas abren sin nadie', () => {
  const m = con('benito', 'zurdo');
  m.jugador.pos = { x: 1500, y: 900 };
  m.jugador.plata = 50;
  for (let i = 0; i < 60; i++) avanzar(m, QUIETO, 0.05);
  pedir(m, { tipo: 'repartir', cuanto: 10 });
  const texto = aTexto(m)!;
  const v = deTexto(texto)!;
  assert.deepEqual(v.companeros, m.companeros);
  assert.deepEqual(v.reparto, m.reparto);
  const d = JSON.parse(texto);
  d.companeros = [{ id: 'constructor' }, { id: 'cosme' }, { id: 'benito', lealtad: 1e9, hace: 'volar', pos: { x: NaN, y: 1 }, caballo: 400 }, { id: 'benito' }, null, 7,
    ...['zurdo', 'pancho', 'rosario', 'ignacio', 'gervasia', 'fagundes'].map((id) => ({ id, hace: 'sigue' }))];
  const w = deTexto(JSON.stringify(d))!;
  assert.equal(w.companeros.length, 7);
  assert.ok(uno(w).lealtad <= 100 && uno(w).caballo <= 9);
  assert.ok(tuGente(w).length <= SIGUEN.cupo + SIGUEN.mandar);
  delete d.companeros; delete d.reparto; d.version = 6;
  const vieja = deTexto(JSON.stringify(d))!;
  assert.deepEqual(vieja.companeros, []);
});

test('los paneles entran en pantalla y todos los botones contestan', () => {
  const m = con('benito', 'zurdo', 'gervasia');
  const casa = conRancho(m);
  sumarCaballo(m, { pos: { x: 1040, y: 720 }, semilla: 3 });
  for (const c of m.companeros) c.pos = { x: 1000, y: 712 };
  uno(m).herido = m.minuto + 500;
  uno(m, 'zurdo').hambre = 2;
  assert.ok(casa);
  const estados: Estado[] = [{ tipo: 'tuGente', vista: 'gente', mensaje: '' }, { tipo: 'tuGente', vista: 'repartir', mensaje: '' }];
  for (const c of m.companeros) for (const vista of ['gente', 'mandar', 'caballos', 'despedir'] as const) estados.push({ tipo: 'tuGente', vista, quien: c.id, mensaje: 'No te alcanza la plata.' });
  for (const e of estados) { entra(armar(m, e)); contesta(m, e); }
  m.companeros = [];
  entra(armar(m, estados[0]!));
  const mesa = enMesa();
  const e: Estado = { tipo: 'mesa', lugar: 'pago', paso: 'quien', quien: 'benito', juego: null, con: [], hasta: 30, pagina: 0, mensaje: '' };
  const hoy = presentes(mesa, 'pago')[0]!.quien.id;
  const f = { ...e, quien: hoy === 'cosme' ? presentes(mesa, 'pago')[1]!.quien.id : hoy };
  assert.ok(armar(mesa, f).pie.some((q) => q.id === 'proponer'));
  assert.ok(responder(mesa, f, 'proponer'));
  entra(armar(mesa, f));
});

test('cinco siguiéndote no pesan', () => {
  const m = enMesa();
  m.yo.sabe.palabra = 90;
  for (const id of ['benito', 'zurdo', 'rosario', 'pancho', 'ignacio']) assert.ok(pedir(m, { tipo: 'proponer', quien: id }), dicho(m));
  m.jugador.pos = { x: 1500, y: 900 };
  avanzar(m, QUIETO, 0.05);
  const t = performance.now();
  for (let i = 0; i < 4000; i++) { m.jugador.pos.x = 1500 + (i % 200) * 0.8; moverSeguidores(m, 0.016); }
  const cada = (performance.now() - t) / 4000;
  assert.ok(cada < 1, `${cada.toFixed(3)} ms`);
});

test('en una pelea cada uno de los tuyos se lleva a uno, y pegarle a uno de los tuyos lo pierde', () => {
  const solo = enMesa();
  empezarPinas(solo, 'fagundes', 'trampa', 3);
  assert.equal(solo.pinas!.cuantos, 3);
  const m = con('benito', 'pancho');
  empezarPinas(m, 'fagundes', 'trampa', 3);
  assert.equal(m.pinas!.cuantos, 1);
  const antes = uno(m).lealtad;
  m.pinas!.otro = 1;
  for (let i = 0; i < 30 && m.pinas; i++) { m.pinas.vos = 100; golpear(m, 'pegar'); }
  assert.ok(uno(m).lealtad > antes, 'pelear juntos une');
  empezarPinas(m, 'benito', 'trampa', 1);
  assert.equal(uno(m).hace, 'seFue');
});

test('con respeto, a cobrar se viene de a varios, pero se viene', () => {
  const m = enMesa();
  m.yo.sabe.pelea = 90;
  m.jugador.pos = { x: 1500, y: 900 };
  m.deudas = [{ con: 'zurdo', cuanto: 50, clase: 'juego', desde: 0, plazo: 0, faltas: 0 }];
  let vino = 0;
  dias(m, 40, () => { if (m.cobrador) { vino ||= m.cobrador.cuantos; m.cobrador = null; } });
  assert.ok(vino >= 2, `${vino}`);
});

test('entre varios una obra se levanta antes', () => {
  const tarda = (m: Mundo): number => {
    m.jugador.pos = { x: 1000, y: 700 };
    for (const c of m.companeros) c.pos = { x: 1000, y: 712 };
    const o = { id: m.serie++, clase: 'corral', pos: { x: 1000, y: 660 }, puesto: { ...OBRAS.corral.cuesta }, avance: 0, estado: 100, hasta: 0, cosecha: 0 } as unknown as Obra;
    m.obras.push(o);
    let n = 0;
    while (!trabajarObra(m, 'levantar', o.id, 0.05) && n++ < 1e4);
    return n;
  };
  const solo = tarda(enMesa());
  assert.ok(solo > 10);
  assert.ok(tarda(con('benito')) < solo * 0.75);
});
