/** Los bandos: las fechas, jurar y cambiarse, los encargos, la caída de un bando, el guardado y los paneles. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ASPECTO_INICIAL, dibujarPersonaje } from '../src/arte/personaje.ts';
import { botonesBandos } from '../src/escenas/paneles-bandos.ts';
import { responder } from '../src/escenas/elegir.ts';
import { figuraDe } from '../src/escenas/mundo-vista.ts';
import { armar, type Estado } from '../src/escenas/paneles.ts';
import {
  DIVISAS, correrBandos, enemigosDe, esDeLosQueMandan, laPartidaEs, nombreBando, porQueNoJurar, precioBando, representa, seFia, tratarBando, vigente, vigentes,
} from '../src/sim/bandos.ts';
import { ofertaDe, racionesEn } from '../src/sim/bandos-encargos.ts';
import { sumarCaballo } from '../src/sim/caballos.ts';
import { dar } from '../src/sim/bolsa.ts';
import { causaDe, odiaDe, opinaDe } from '../src/sim/charla-bandos.ts';
import { multa, saludoDe, tratosDe } from '../src/sim/charla-pais.ts';
import { hacerCruce, moverCruce } from '../src/sim/cruces.ts';
import { moverGente } from '../src/sim/gente.ts';
import { aTexto, deTexto } from '../src/sim/guardado.ts';
import { crearMundo, heredar, pasarMinutos, pedir } from '../src/sim/mundo.ts';
import { dejarEn } from '../src/sim/montones.ts';
import { cupoDeGente, porQueNo, tuGente } from '../src/sim/seguidores.ts';
import { SITIOS, elSitio } from '../src/sim/sitios.ts';
import { MINUTOS_DIA, fechaDe } from '../src/sim/tiempo.ts';
import type { Companero, Forastero, Mundo, Obra } from '../src/sim/tipos.ts';
import { BANDOS, type IdBando } from '../src/sim/tipos-bandos.ts';
import { cambioTodo } from '../src/sim/vivo.ts';
import { contesta, entra } from './paneles-util.ts';

const en = (anio: number, mes: number): number => ((anio - 1797) * 12 + mes - 3) * MINUTOS_DIA + 12 * 60;
function mundo(anio: number, mes = 6): Mundo {
  const m = crearMundo(5, 'Prueba', ASPECTO_INICIAL);
  m.minuto = en(anio, mes);
  m.peones = [];
  m.viboras = [];
  return m;
}
/** Va hasta el puesto de ese oficio y lo tiene de frente. */
function frente(m: Mundo, sitio: string, oficio: string): Forastero {
  const s = elSitio(sitio)!;
  const n = s.gente.findIndex((p) => p.oficio === oficio);
  m.jugador.pos = { x: s.pos.x + s.gente[n]!.dx, y: s.pos.y + s.gente[n]!.dy };
  m.gente = [];
  moverGente(m, 0);
  const g = m.gente.find((q) => q.quien === `${sitio}:${n}`)!;
  assert.ok(g, `${sitio}:${n} no está`);
  m.jugador.pos = { ...g.pos };
  return g;
}
const PUEBLO = SITIOS.find((s) => s.clase === 'pueblo' && s.desde <= 1797 && s.id !== 'montevideo' && s.gente.some((p) => p.oficio === 'soldado'))!.id;
const conocido = (m: Mundo, b: IdBando): void => { m.bandos.trato[b] = 40; };
/** Alguien que habla por ese bando. */
function representante(m: Mundo, cual: IdBando): Forastero {
  for (const s of SITIOS) for (const p of s.gente) {
    if (!['soldado', 'vecino', 'posta', 'alcalde'].includes(p.oficio) || s.desde > 1797) continue;
    m.clima = 'despejado';
    let g: Forastero;
    try { g = frente(m, s.id, p.oficio); } catch { continue; }
    if (representa(m, g) === cual) return g;
  }
  throw new Error(`Nadie habla por ${cual}`);
}
const jurar = (m: Mundo, cual: IdBando): Forastero => {
  const g = representante(m, cual);
  conocido(m, cual);
  assert.ok(pedir(m, { tipo: 'bando', que: 'jurar', dato: g.quien }), porQueNoJurar(m, cual, g.sitio) ?? 'no juró');
  return g;
};
const compa = (id: string): Companero => ({
  id, desde: 0, lealtad: 60, hace: 'sigue', quiere: 'plata', cumplido: true, vuelve: 0, hambre: 0, avisado: false, herido: 0, caballo: 1, pos: null,
  mirada: { vista: 'frente', espejo: false, paso: 0 },
});
function conRancho(m: Mundo): Obra {
  m.jugador.pos = { x: 1000, y: 700 };
  const o = { id: m.serie++, clase: 'rancho', pos: { x: 1000, y: 680 }, puesto: {}, avance: 1, estado: 60, hasta: 0, cueros: [], cosecha: 0, desde: 0, sol: 0 } as Obra;
  m.obras.push(o);
  cambioTodo(m);
  return o;
}
/** Pasa el tiempo sin que el hambre se lleve a nadie. */
function dias(m: Mundo, n: number): void {
  for (let i = 0; i < n * 24; i++) {
    Object.assign(m.jugador.cuerpo, { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 });
    m.jugador.males = {};
    m.cruce = null;
    pasarMinutos(m, 60);
  }
  assert.equal(m.muerte, null);
}
/** Busca el día en que ese representante ofrece esa clase de encargo. */
function ofrecido(m: Mundo, g: Forastero, clase: string): void {
  for (let i = 0; i < 80; i++) {
    if (ofertaDe(m, g)?.clase === clase) return;
    m.minuto += MINUTOS_DIA;
  }
  assert.fail(`nunca ofrece ${clase}`);
}

test('fechas: cada bando existe cuando dice la tabla, y cambia de nombre', () => {
  const hay = (anio: number, mes: number): string => vigentes(en(anio, mes)).join(' ');
  assert.equal(hay(1800, 1), 'realista');
  assert.equal(hay(1812, 1), 'artiguista realista porteno');
  assert.equal(hay(1814, 7), 'artiguista porteno');
  assert.equal(hay(1817, 1), 'artiguista portugues');
  assert.equal(hay(1822, 1), 'portugues');
  assert.equal(hay(1826, 1), 'artiguista porteno portugues');
  assert.equal(nombreBando('artiguista', en(1813, 1)), 'Artiguistas');
  assert.equal(nombreBando('artiguista', en(1826, 1)), 'Orientales');
  assert.equal(nombreBando('portugues', en(1823, 1)), 'Imperio del Brasil');
  assert.deepEqual(enemigosDe('porteno', en(1812, 1)), ['realista']);
  assert.ok(enemigosDe('porteno', en(1814, 8)).includes('artiguista'));
  assert.ok(enemigosDe('portugues', en(1826, 1)).includes('porteno'));
  for (const b of BANDOS) for (let a = 1797; a < 1830; a++) for (const e of enemigosDe(b, en(a, 6))) assert.ok(vigente(e, en(a, 6)) && enemigosDe(e, en(a, 6)).includes(b), `${b}/${e} ${a}`);
});

test('tratarBando acota, salpica a los enemigos y no toca a los que no existen', () => {
  const m = mundo(1812);
  tratarBando(m, 'artiguista', 500);
  assert.equal(m.bandos.trato.artiguista, 100);
  assert.ok(m.bandos.trato.realista < 0);
  assert.equal(m.bandos.trato.porteno, 0);
  tratarBando(m, 'portugues', 50);
  assert.equal(m.bandos.trato.portugues, 0);
});

test('antes de 1808 casi nadie habla de bandos', () => {
  const m = mundo(1800);
  const vecino = frente(m, PUEBLO, 'vecino');
  assert.equal(representa(m, vecino), null);
  assert.equal(botonesBandos(m, vecino).length, 0);
  const soldado = frente(m, PUEBLO, 'soldado');
  assert.equal(representa(m, soldado), 'realista');
  assert.match(causaDe('realista', soldado, m.minuto), /Rey/);
});

test('jurar: primero te conocen, decir que no queda, y tiene efectos', () => {
  const m = mundo(1812);
  const g = representante(m, 'artiguista');
  assert.match(porQueNoJurar(m, 'artiguista', g.sitio)!, /no te conozco/);
  assert.equal(pedir(m, { tipo: 'bando', que: 'jurar', dato: g.quien }), false);
  conocido(m, 'artiguista');
  assert.match(saludoDe(m, g.quien), /Te quería hablar/);
  assert.ok(pedir(m, { tipo: 'bando', que: 'negar', dato: g.quien }));
  assert.equal(m.bandos.mio === null, true);
  assert.match(porQueNoJurar(m, 'artiguista', g.sitio)!, /dijiste que no/);
  m.minuto += 4 * MINUTOS_DIA;
  const otro = representante(m, 'artiguista');
  conocido(m, 'artiguista');
  assert.ok(pedir(m, { tipo: 'bando', que: 'jurar', dato: otro.quien }));
  assert.equal(m.bandos.mio?.cual, 'artiguista');
  assert.ok(seFia(m));
  m.jugador.pos = { ...elSitio(PUEBLO)!.pos };
  assert.equal(laPartidaEs(m), 'tuya');
  assert.ok(precioBando(m, PUEBLO) < 1);
  assert.equal(figuraDe(m).divisa, 1);
  assert.equal(esDeLosQueMandan(m), false);
});

test('el precio cambia de verdad en el mostrador', () => {
  const m = mundo(1813);
  const precio = (): number => { frente(m, PUEBLO, 'pulpero'); return tratosDe(m, m.gente.find((g) => g.oficio === 'pulpero' && g.sitio === PUEBLO)!.quien).venta.reduce((s, q) => s + q.precio, 0); };
  const antes = precio();
  m.bandos.trato.artiguista = -50;
  assert.ok(precio() > antes, 'donde manda el enemigo cobran más');
});

test('cambiarse cuesta, el nuevo tarda en creerte y dos cambios te marcan', () => {
  const m = mundo(1812);
  jurar(m, 'artiguista');
  const fama = m.fama;
  jurar(m, 'realista');
  assert.equal(m.bandos.dejados.length, 1);
  assert.ok(m.bandos.trato.artiguista <= -30, `${m.bandos.trato.artiguista}`);
  assert.ok(m.fama < fama);
  assert.equal(seFia(m), false);
  assert.match(porQueNoJurar(m, 'artiguista', PUEBLO)!, /./);
  m.minuto += 7 * MINUTOS_DIA;
  assert.ok(seFia(m));
  const antes = m.fama;
  assert.ok(pedir(m, { tipo: 'bando', que: 'dejar' }));
  assert.equal(m.bandos.dejados.length, 2);
  assert.ok(m.fama < antes - 10);
});

test('tu gente: el que odia lo que juraste lo dice, se enfría y no se suman otros así', () => {
  const m = mundo(1817);
  m.companeros = [compa('benito')];
  assert.ok(odiaDe('benito', m.minuto).includes('portugues'));
  jurar(m, 'portugues');
  assert.ok(m.companeros[0]!.lealtad < 40);
  const lealtad = m.companeros[0]!.lealtad;
  for (let i = 0; i < 3 * 24; i++) {
    Object.assign(m.jugador.cuerpo, { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 });
    m.jugador.males = {};
    dar(m, 'galleta', 1);
    pasarMinutos(m, 60);
  }
  assert.ok(m.companeros[0]!.lealtad < lealtad || tuGente(m).length === 0, `${m.companeros[0]!.lealtad}`);
  m.companeros = [];
  assert.match(porQueNo(m, 'benito')!, /«/);
});

test('el tuyo: fama y tres que te sigan, nombre, divisa y más cupo', () => {
  const m = mundo(1812);
  assert.equal(pedir(m, { tipo: 'bando', que: 'levantar', nombre: 'Los Teros', dato: 3 }), false);
  m.fama = 40;
  m.companeros = ['benito', 'zurdo', 'rosario'].map(compa);
  assert.equal(pedir(m, { tipo: 'bando', que: 'levantar', nombre: '<<>>', dato: 3 }), false);
  assert.equal(pedir(m, { tipo: 'bando', que: 'levantar', nombre: 'Los Teros', dato: 9 }), false);
  assert.ok(pedir(m, { tipo: 'bando', que: 'levantar', nombre: 'Los Teros', dato: 3 }));
  assert.equal(m.bandos.mio?.nombre, 'Los Teros');
  assert.equal(figuraDe(m).divisa, DIVISAS[3]);
  assert.equal(cupoDeGente(m), 5);
});

test('la cinta se ve en el sombrero y en la vincha, con cualquier color de fondo', () => {
  const puesta = { sombrero: true, torso: true, panuelo: true, chiripa: true, botas: true };
  for (const sombrero of [1, 2, 3]) for (let colorSombrero = 0; colorSombrero < 7; colorSombrero++) for (const divisa of DIVISAS) for (const vista of ['frente', 'costado', 'espalda'] as const) {
    const a = { ...ASPECTO_INICIAL, sombrero, colorSombrero, panuelo: (divisa + 1) % 7 };
    const sin = dibujarPersonaje(a, vista, 0, { puesta, mojado: 0, postura: 'parado', arma: 'nada' });
    const con = dibujarPersonaje(a, vista, 0, { puesta, mojado: 0, postura: 'parado', arma: 'nada', divisa });
    assert.ok(con.px.some((q, i) => q !== sin.px[i]), `${sombrero} ${colorSombrero} ${divisa} ${vista}`);
  }
});

test('encargo de parte: se toma, se entrega a quien corresponde, paga y sube el trato', () => {
  const m = mundo(1812);
  const g = representante(m, 'artiguista');
  ofrecido(m, g, 'parte');
  assert.ok(pedir(m, { tipo: 'bando', que: 'tomar', dato: g.quien }));
  const e = { ...m.bandos.encargo! };
  const [sitio, n] = e.destino.split(':');
  const destino = frente(m, sitio!, elSitio(sitio!)!.gente[Number(n)]!.oficio);
  assert.equal(botonesBandos(m, destino)[0]?.rotulo, 'El encargo');
  const plata = m.jugador.plata;
  assert.ok(pedir(m, { tipo: 'bando', que: 'entregar', dato: destino.quien }));
  assert.equal(m.bandos.encargo, null);
  assert.equal(m.jugador.plata, plata + e.paga);
  assert.ok(m.bandos.trato.artiguista > 0);
  assert.equal(m.bandos.cumplidos.artiguista, 1);
});

test('encargos de cueros, víveres y caballos: en partes, y vencidos se pagan caros', () => {
  for (const clase of ['cueros', 'viveres', 'caballos']) {
    const m = mundo(1812);
    const g = representante(m, 'artiguista');
    ofrecido(m, g, clase);
    assert.ok(pedir(m, { tipo: 'bando', que: 'tomar', dato: g.quien }));
    const e = m.bandos.encargo!;
    assert.equal(pedir(m, { tipo: 'bando', que: 'entregar', dato: g.quien }) && clase !== 'viveres', false);
    if (clase === 'cueros') dar(m, 'cuero', e.cuanto);
    else if (clase === 'viveres') dar(m, 'charque', e.cuanto);
    else for (let i = 0; i < e.cuanto; i++) sumarCaballo(m, { pos: { ...m.jugador.pos }, semilla: 0.2 * i + 0.1, manso: 100 });
    if (m.bandos.encargo) assert.ok(pedir(m, { tipo: 'bando', que: 'entregar', dato: g.quien }), clase);
    assert.equal(m.bandos.encargo, null, clase);
  }
  const m = mundo(1812);
  const g = representante(m, 'artiguista');
  ofrecido(m, g, 'cueros');
  pedir(m, { tipo: 'bando', que: 'tomar', dato: g.quien });
  dias(m, 12);
  assert.equal(m.bandos.encargo, null);
  assert.ok(m.bandos.trato.artiguista < 0);
});

test('esconder a uno: come de tu rancho, y sin comida se va', () => {
  for (const conComida of [true, false]) {
    let hecho = false;
    for (let semilla = 1; semilla < 40 && !hecho; semilla++) {
      const m = mundo(1813);
      m.semilla = semilla;
      const casa = conRancho(m);
      const g = representante(m, 'artiguista');
      ofrecido(m, g, 'esconder');
      assert.ok(pedir(m, { tipo: 'bando', que: 'tomar', dato: g.quien }));
      m.jugador.pos = { ...casa.pos };
      if (conComida) dejarEn(m, { x: casa.pos.x + 20, y: casa.pos.y }, [{ articulo: 'charque', cantidad: 12, nacio: Math.floor(m.minuto), calidad: 1 }], 0);
      if (conComida) assert.ok(racionesEn(m, casa) > 0);
      for (let i = 0; i < 8 * 24 && m.bandos.encargo; i++) {
        const antes = m.minuto;
        m.minuto += 60;
        correrBandos(m, antes);
      }
      assert.equal(m.bandos.encargo, null);
      hecho = conComida ? m.bandos.cumplidos.artiguista === 1 : m.bandos.trato.artiguista < 0;
    }
    assert.ok(hecho, `conComida ${conComida}`);
  }
});

test('cuando tu bando se cae quedás suelto, sin castigo', () => {
  const m = mundo(1814, 6);
  jurar(m, 'realista');
  const { fama } = m;
  dias(m, 2);
  assert.equal(m.bandos.mio, null);
  assert.equal(m.bandos.dejados.length, 0);
  assert.equal(m.fama, fama);
  const n = mundo(1820, 8);
  jurar(n, 'artiguista');
  dias(n, 2);
  assert.equal(n.bandos.mio, null);
});

test('guardado: ida y vuelta entero, y la basura no entra', () => {
  const m = mundo(1812);
  jurar(m, 'artiguista');
  jurar(m, 'realista');
  const g = representante(m, 'realista');
  m.minuto += MINUTOS_DIA;
  ofrecido(m, g, 'cueros');
  assert.ok(pedir(m, { tipo: 'bando', que: 'tomar', dato: g.quien }));
  m.bandos.negado.porteno = 100;
  const vuelto = deTexto(aTexto(m)!)!;
  assert.deepEqual(vuelto.bandos, m.bandos);
  const malo = JSON.parse(aTexto(m)!);
  malo.bandos = {
    mio: { cual: 'propio', nombre: '<script>'.repeat(50), desde: -5, divisa: 99 }, trato: { artiguista: 1e9, realista: 'x' },
    dejados: Array(50).fill({ cual: 'nadie', minuto: 1 }), encargo: { clase: 'parte', bando: 'realista', dador: '__proto__', destino: 'x:1', cuanto: 3, plazo: 1e12 }, cumplidos: null, negado: 7, descanso: 1e18,
  };
  const b = deTexto(JSON.stringify(malo))!.bandos;
  assert.ok(b.mio === null || (b.mio.nombre.length <= 14 && b.mio.divisa === 0 && b.mio.desde === 0));
  assert.deepEqual(b.trato, { artiguista: 0, realista: 0, porteno: 0, portugues: 0 });
  assert.deepEqual([b.dejados, b.encargo, b.descanso], [[], null, 0]);
});

test('el hijo sigue en el bando con menos trato; un desconocido no', () => {
  for (const sigue of [true, false]) {
    const m = mundo(1812);
    jurar(m, 'artiguista');
    m.bandos.trato.artiguista = 40;
    if (sigue) m.companeros = [{ ...compa('benito'), lealtad: 90 }];
    m.muerte = { causa: 'hambre', minuto: m.minuto };
    heredar(m, 'Otro', ASPECTO_INICIAL, sigue ? 'companero:benito' : 'nadie');
    assert.equal(m.bandos.mio?.cual ?? null, sigue ? 'artiguista' : null);
    assert.equal(m.bandos.trato.artiguista, sigue ? 20 : 0);
  }
});

test('cada uno opina desde lo suyo, y no todos igual', () => {
  const m = mundo(1816);
  const dichos = new Set<string>();
  for (const s of SITIOS.filter((q) => q.clase === 'toldos')) for (const p of s.gente) dichos.add(opinaDe(frente(m, s.id, p.oficio), m.minuto)!);
  assert.ok(dichos.size >= 3, [...dichos].join(' | '));
});

test('todos los paneles entran en pantalla y ningún botón queda mudo, con letras que hay', () => {
  const ver = (m: Mundo, e: Estado): void => {
    const p = armar(m, e);
    for (const texto of [p.titulo, ...p.parrafos.map((q) => q.texto), ...[...p.lista, ...p.pie].flatMap((o) => [o.rotulo, o.detalle ?? ''])]) assert.match(texto, /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü0-9 ¿¡!?,.;:()\-—"'/+×%«»…·]*$/, texto);
    entra(p);
    contesta(m, e);
  };
  const b = (vista: string, extra: object = {}): Estado => ({ tipo: 'bando', vista, mensaje: '', ...extra });
  for (const anio of [1800, 1812, 1816, 1823, 1826]) {
    const m = mundo(anio);
    ver(m, b('bando'));
    for (const s of ['intramuros', 'montevideo', PUEBLO, 'toldos-0']) for (const p of elSitio(s)!.gente) {
      const g = frente(m, s, p.oficio);
      for (const o of botonesBandos(m, g)) {
        const r = responder(m, { tipo: 'gente', quien: g.quien, vista: 'charla', paginas: null, pagina: 0, mensaje: '' }, o.id);
        assert.ok(r?.a === 'panel', o.id);
        ver(m, r.estado);
        const q = representa(m, g);
        if (q) { conocido(m, q); ver(m, r.estado); m.bandos.trato[q] = 0; }
      }
    }
  }
  // Con todo encima: jurado después de dos vueltas, con encargo, y con el propio.
  const m = mundo(1812);
  jurar(m, 'artiguista');
  jurar(m, 'realista');
  const g = representante(m, 'realista');
  for (const clase of ['parte', 'caballos', 'cueros', 'viveres', 'esconder']) {
    m.bandos.encargo = null;
    m.minuto = en(1812, 6);
    if (clase === 'esconder') conRancho(m);
    const h = representante(m, 'realista');
    m.bandos.descanso = 0;
    ofrecido(m, h, clase);
    ver(m, b('causa', { quien: h.quien }));
    pedir(m, { tipo: 'bando', que: 'tomar', dato: h.quien });
    ver(m, b('bando', { mensaje: 'Van 1 de 4. Falta el resto, y el plazo corre como siempre.' }));
    ver(m, b('causa', { quien: h.quien }));
  }
  for (const vista of ['dejar', 'soltar']) ver(m, b(vista));
  m.fama = 50;
  m.companeros = ['benito', 'zurdo', 'rosario'].map(compa);
  assert.ok(g);
  ver(m, b('levantar', { nombre: '', divisa: 0 }));
  ver(m, b('levantar', { nombre: 'Los del Arroyo', divisa: 5 }));
  assert.ok(pedir(m, { tipo: 'bando', que: 'levantar', nombre: 'Los del Arroyo', dato: 5 }));
  ver(m, b('bando'));
  assert.equal(fechaDe(m.minuto).anio >= 1812, true);
});

test('con bando propio, los cinco vuelven del guardado', () => {
  const m = mundo(1812);
  m.fama = 40;
  m.companeros = ['benito', 'zurdo', 'rosario'].map(compa);
  assert.ok(pedir(m, { tipo: 'bando', que: 'levantar', nombre: 'Los Teros', dato: 0 }));
  m.companeros.push(compa('pancho'), compa('ignacio'));
  assert.equal(tuGente(deTexto(aTexto(m)!)!).length, 5);
});

test('la partida de los tuyos te deja seguir; la de enfrente te cobra la divisa, y sin plata vas preso', () => {
  // Al norte del río Negro: en 1819 ahí todavía mandan los de Artigas.
  const campo = { x: 30000, y: -30000 };
  const m = mundo(1819);
  m.jugador.pos = { ...campo };
  m.bandos.mio = { cual: 'artiguista', desde: 0, nombre: '', divisa: 0 };
  const manda = laPartidaEs(m);
  assert.equal(manda, 'tuya');
  m.buscado = 45;
  assert.equal(multa(m), 0, 'entre compañeros no se cobra');
  m.buscado = 80;
  assert.ok(multa(m) > 0, 'salvo que sea muy grande');
  m.buscado = 0;
  m.bandos.mio = { cual: 'portugues', desde: 0, nombre: '', divisa: 0 };
  assert.equal(laPartidaEs(m), 'enemiga');
  assert.ok(multa(m) >= 10);
  m.jugador.plata = 0;
  assert.ok(hacerCruce(m, 'partida', { x: campo.x + 30, y: campo.y }));
  for (let k = 0; k < 60 * 60 && !m.cabildo.preso; k++) { m.minuto += 2.4 / 30; moverCruce(m, 1 / 30); }
  assert.equal(m.cabildo.preso?.por, 'bando');
});
