import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eligeTropa } from '../src/escenas/elegir-tropa.ts';
import { armar, type Estado } from '../src/escenas/paneles.ts';
import { accionPosible } from '../src/sim/acciones.ts';
import { sumarCaballo } from '../src/sim/caballos.ts';
import { batallaDelMes, CAMPAMENTOS, hayBandera, minutoDelMes } from '../src/sim/campanas.ts';
import { ROLES } from '../src/sim/charla-tropa.ts';
import { detalleDe, vistaCruce } from '../src/sim/charla-pais.ts';
import { hacerCruce } from '../src/sim/cruces.ts';
import { aTexto, deTexto } from '../src/sim/guardado.ts';
import { pedir } from '../src/sim/mundo.ts';
import { ENGANCHE, LEVA, REQUISA } from '../src/sim/numeros-tropa.ts';
import { MINUTOS_DIA, mes } from '../src/sim/tiempo.ts';
import type { ClaseTarea } from '../src/sim/tipos-tropa.ts';
import type { Mundo, Obra, Pedido, Vaca } from '../src/sim/tipos.ts';
import { campamentoCerca, correrTropa, desertar, enganchado, faltar, figurantesTropa, heredarTropa, utileriaTropa, validarTropa } from '../src/sim/tropa.ts';
import { cosasDe, en, genteDe, SITIO } from '../src/sim/tropa-campo.ts';
import { enganchar, meter } from '../src/sim/tropa-enganche.ts';
import { alPararLaLeva } from '../src/sim/tropa-leva.ts';
import { cursoDe } from '../src/sim/tropa-tareas.ts';
import { choque } from '../src/sim/vivo.ts';
import { contesta, entra } from './paneles-util.ts';
import { APRETAR, QUIETO, correr, despejar, nuevo, poner, tocar } from './util.ts';

const campo = (id: string) => CAMPAMENTOS.find((c) => c.id === id)!;
const PURI = campo('purificacion');
/** Un mundo en ese mes y hora, parado donde se diga. */
function en_(anio: number, m_: number, x: number, y: number, hora = 10, semilla = 1): Mundo {
  const m = nuevo(semilla);
  m.minuto = minutoDelMes(mes(anio, m_)) + hora * 60;
  despejar(m);
  m.gente = [];
  poner(m, { x, y });
  correr(m, 0.1);
  return m;
}
const enPuri = (dx = 0, dy = 0, hora = 10): Mundo => en_(1815, 6, PURI.pos.x + dx, PURI.pos.y + dy, hora);
const soldado = (dx = 0, dy = 0, hora = 10): Mundo => {
  const m = enPuri(dx, dy, hora);
  assert.ok(enganchar(m, 'artiguista', PURI.nombre, 12));
  return m;
};
const orden = (m: Mundo, clase: ClaseTarea): void => { m.tropa.enganche!.orden = { clase, plazo: m.minuto + 2 * MINUTOS_DIA }; m.tropa.enganche!.ordenDia = Math.floor(m.minuto / MINUTOS_DIA); };
/** Pasan días sin que corra el cuerpo: solo lo que hace la tropa. */
function dias(m: Mundo, n: number): void {
  for (let i = 0; i < n; i++) { const antes = m.minuto; m.minuto += MINUTOS_DIA; correrTropa(m, antes); }
}
const tropa = (m: Mundo, que: string, dato?: string | number): boolean => pedir(m, { tipo: 'campana', de: 'tropa', que, ...(dato === undefined ? {} : { dato }) } as Pedido);
const ante = (m: Mundo, rol: (typeof ROLES)[number]): void => poner(m, genteDe(m, campamentoCerca(m)!).find((g) => g.rol === rol)!.pos);

test('cada campamento aparece en su fecha, con gente, cosas y pocas caras', () => {
  for (const c of CAMPAMENTOS) {
    const m = nuevo();
    m.minuto = minutoDelMes(c.desde) + 12 * 60;
    poner(m, c.pos);
    assert.equal(campamentoCerca(m)?.id, c.id);
    const gente = figurantesTropa(m);
    assert.ok(gente.length >= 12 && gente.length <= 24, `${c.id}: ${gente.length}`);
    assert.equal(new Set(gente.map((g) => g.id)).size, gente.length);
    assert.ok(new Set(gente.map((g) => JSON.stringify(g.aspecto))).size <= 10);
    assert.equal(utileriaTropa(m).some((u) => u.cuadro === `bandera-${c.bando}`), hayBandera(c.bando, c.desde));
    m.minuto = minutoDelMes(c.hasta) + 12 * 60;
    assert.notEqual(campamentoCerca(m)?.id, c.id);
  }
});

test('sin campamento ni requisa no hay nada', () => {
  const m = en_(1815, 6, 1000, 700);
  assert.equal(figurantesTropa(m).length, 0);
  assert.equal(utileriaTropa(m).length, 0);
  assert.equal(campamentoCerca(m), null);
});

test('de noche se arriman al fuego y las carpas frenan el paso', () => {
  const m = enPuri(0, 0, 23);
  const gente = figurantesTropa(m);
  assert.ok(gente.filter((g) => g.postura !== 'parado').length >= 8);
  const carpa = cosasDe(PURI).find((u) => u.cuadro === 'carpa-jefe')!;
  assert.equal(choque(m)(carpa.pos.x, carpa.pos.y - 4), false);
});

test('engancharse con el sargento, por un tiempo, y una sola vez', () => {
  const m = enPuri();
  poner(m, { x: PURI.pos.x + 200, y: PURI.pos.y });
  assert.equal(tropa(m, 'enganchar', 6), false, 'lejos del sargento');
  ante(m, 'sargento');
  const a = accionPosible(m);
  assert.equal(a?.tipo === 'verCampana' && a.dato, 'sargento');
  assert.equal(tropa(m, 'enganchar', 99), false);
  assert.ok(tropa(m, 'enganchar', 6));
  assert.equal(enganchado(m), 'artiguista');
  assert.equal(m.tropa.enganche!.hasta - m.tropa.enganche!.desde, 6 * MINUTOS_DIA);
  assert.ok(m.jugador.bolsa.some((b) => b.articulo === 'lanza'));
  assert.equal(tropa(m, 'enganchar', 6), false);
});

test('en el campamento hay ración y orden del día', () => {
  const m = soldado(0, 40);
  correr(m, 0.1);
  assert.ok(m.tropa.enganche!.orden);
  assert.ok(m.jugador.bolsa.some((b) => b.articulo === 'charque'));
});

test('leña: cumplida juntando y dejándola en el fogón', () => {
  const m = soldado();
  orden(m, 'lena');
  poner(m, en(PURI, SITIO.lena));
  correr(m, 3.3, APRETAR);
  assert.equal(cursoDe(m)?.clase, 'lena');
  poner(m, en(PURI, SITIO.fogon));
  correr(m, 0.1);
  tocar(m);
  assert.equal(m.tropa.enganche!.orden, null);
  assert.equal(m.tropa.enganche!.merito, 1);
  assert.equal(m.tropa.enganche!.faltas, 0);
});

test('una orden vencida es una falta, y a la cuarta quedás desertor', () => {
  const m = soldado();
  orden(m, 'agua');
  dias(m, 2);
  assert.equal(m.tropa.enganche!.faltas, 1);
  faltar(m); faltar(m); faltar(m);
  assert.equal(enganchado(m), null);
  assert.ok(m.tropa.desertor.artiguista !== undefined);
  assert.ok(m.buscado >= ENGANCHE.desertar.buscado);
});

/** Juega la guardia contestando cuando corresponde. */
function guardia(m: Mundo, despierto: boolean, gritaSiempre = false): { gente: boolean } {
  orden(m, 'guardia');
  poner(m, en(PURI, SITIO.guardia));
  correr(m, 0.1);
  tocar(m);
  const q = cursoDe(m);
  assert.ok(q?.clase === 'guardia');
  const gente = q.gente;
  for (let i = 0; i < 700 && cursoDe(m); i++) {
    const a = accionPosible(m);
    const rotulo = a?.tipo === 'gesta' ? a.rotulo : '';
    if (despierto && (rotulo === '¡Despertate!' || (rotulo === 'Dar la voz' && (gente || gritaSiempre)))) tocar(m);
    else correr(m, 0.05);
  }
  return { gente };
}

test('guardia: despierto y dando la voz se cumple; dormido es falta', () => {
  for (let semilla = 1; semilla <= 6; semilla++) {
    const m = soldado(0, -185, 22);
    m.semilla = semilla * 7919;
    guardia(m, true);
    assert.equal(cursoDe(m), null);
    assert.equal(m.tropa.enganche!.faltas, 0);
    assert.ok(m.tropa.enganche!.merito >= 1);
  }
  const m = soldado(0, -185, 22);
  guardia(m, false);
  assert.equal(m.tropa.enganche!.faltas, 1);
});

test('guardia: de día no se toma, y dejar el puesto es falta', () => {
  const dia = soldado(0, -185, 12);
  orden(dia, 'guardia');
  assert.notEqual(accionPosible(dia)?.tipo, 'gesta');
  const m = soldado(0, -185, 22);
  orden(m, 'guardia');
  tocar(m);
  poner(m, en(PURI, SITIO.fogon));
  correr(m, 0.1);
  assert.equal(m.tropa.enganche!.faltas, 1);
});

/** Pasadas frente al poste, al galope o al paso. */
function lanza(m: Mundo, galope: boolean): void {
  const poste = en(PURI, SITIO.poste);
  orden(m, 'lanza');
  poner(m, { x: poste.x - 50, y: poste.y + 12 });
  correr(m, 0.1);
  tocar(m);
  assert.equal(cursoDe(m)?.clase, 'lanza');
  const q = m.caballos.find((c) => c.id === m.tropa.reyuno)!;
  assert.ok(q, 'prestan el reyuno');
  q.estado = 'montado';
  for (let i = 0; i < 3 && cursoDe(m); i++) {
    poner(m, { x: poste.x - 130, y: poste.y + 12 });
    q.aire = 100;
    let apretado = false;
    for (let f = 0; f < 200 && cursoDe(m) && m.jugador.pos.x < poste.x + 80; f++) {
      const ya: boolean = !apretado && Math.abs(m.jugador.pos.x - poste.x) < 25;
      apretado ||= ya;
      correr(m, 0.05, { dir: { x: 1, y: 0 }, accion: ya, agachado: galope });
    }
  }
}

test('lanza: al galope se cumple, al paso no; y el reyuno se devuelve', () => {
  const bien = soldado();
  lanza(bien, true);
  assert.equal(cursoDe(bien), null);
  assert.equal(bien.tropa.enganche!.merito, 2);
  assert.equal(bien.tropa.reyuno, 0);
  assert.equal(bien.caballos.filter((c) => c.dueno === 'mio').length, 0);
  const mal = soldado();
  lanza(mal, false);
  assert.equal(mal.tropa.enganche!.merito, 0);
  assert.equal(mal.tropa.enganche!.orden, null);
});

test('arreo: arriando desde atrás vuelven a las sogas; si no, es falta', () => {
  const sogas = en(PURI, SITIO.sogas);
  const empezar = (): Mundo => {
    const m = soldado();
    orden(m, 'arreo');
    poner(m, { x: sogas.x, y: sogas.y + 20 });
    correr(m, 0.1);
    tocar(m);
    assert.equal(cursoDe(m)?.clase, 'arreo');
    return m;
  };
  const m = empezar();
  for (let i = 0; i < 1900 && cursoDe(m); i++) {
    const q = cursoDe(m);
    if (q?.clase !== 'arreo') break;
    const h = q.ids.map((id) => m.caballos.find((c) => c.id === id)!).find((c) => Math.hypot(c.pos.x - sogas.x, c.pos.y - sogas.y) > 56);
    if (h) { const d = Math.hypot(h.pos.x - sogas.x, h.pos.y - sogas.y); poner(m, { x: h.pos.x + ((h.pos.x - sogas.x) / d) * 30, y: h.pos.y + ((h.pos.y - sogas.y) / d) * 30 }); }
    correr(m, 0.05);
  }
  assert.equal(cursoDe(m), null);
  assert.equal(m.tropa.enganche!.faltas, 0);
  assert.equal(m.tropa.enganche!.merito, 2);
  assert.equal(m.caballos.filter((c) => c.dueno === 'ajeno' && Math.hypot(c.pos.x - sogas.x, c.pos.y - sogas.y) < 200).length, 0);
  const quieto = empezar();
  poner(quieto, en(PURI, SITIO.fogon));
  correr(quieto, 101);
  assert.equal(quieto.tropa.enganche!.faltas, 1);
});

test('la paga se acumula y se cobra solo cuando llega la caja', () => {
  const m = soldado();
  dias(m, 3);
  const e = m.tropa.enganche!;
  assert.equal(e.debe, 6);
  ante(m, 'pagador');
  e.caja = 0;
  assert.equal(tropa(m, 'cobrar'), false);
  e.caja = 0.5;
  assert.ok(tropa(m, 'cobrar'));
  assert.equal(m.jugador.plata >= 3, true);
  assert.equal(e.debe, 3);
});

test('la licencia se gana, permite faltar y después hay que volver', () => {
  const m = soldado();
  ante(m, 'sargento');
  assert.equal(tropa(m, 'licencia'), false);
  m.tropa.enganche!.merito = 2;
  assert.ok(tropa(m, 'licencia'));
  poner(m, { x: 1000, y: 700 });
  dias(m, 4);
  assert.equal(m.tropa.enganche!.faltas, 0);
  dias(m, 3);
  assert.ok(m.tropa.enganche!.faltas >= 1);
});

test('cumplido el tiempo quedás libre; sin permiso y lejos, desertor', () => {
  const m = soldado(0, 40);
  m.tropa.enganche!.hasta = m.minuto + MINUTOS_DIA;
  dias(m, 1);
  assert.equal(enganchado(m), null);
  assert.equal(m.tropa.desertor.artiguista, undefined);
  const lejos = soldado();
  poner(lejos, { x: 1000, y: 700 });
  dias(lejos, 10);
  assert.equal(enganchado(lejos), null);
  assert.ok(lejos.tropa.desertor.artiguista !== undefined);
});

test('irse de noche con Nicanor es desertar', () => {
  const m = soldado();
  ante(m, 'volvedor');
  assert.ok(tropa(m, 'desertar'));
  assert.equal(enganchado(m), null);
  ante(m, 'sargento');
  assert.equal(tropa(m, 'enganchar', 6), false);
});

test('quien no va a la pelea de su bando tiene una falta', () => {
  const m = soldado();
  m.minuto = minutoDelMes(mes(1816, 11)) + 8 * 60;
  assert.equal(batallaDelMes(m.minuto)?.id, 'indiaMuerta');
  m.tropa.enganche!.hasta = m.minuto + 30 * MINUTOS_DIA;
  m.tropa.enganche!.visto = m.minuto;
  correrTropa(m, m.minuto - 1);
  const antes = m.minuto;
  m.minuto += 9 * 60;
  correrTropa(m, antes);
  assert.equal(m.tropa.enganche!.faltas, 1);
});

// ---------- La leva ----------
/** Una partida parada al lado, en campo de artiguistas. */
function partida(anio = 1815, semilla = 1): Mundo {
  const m = en_(anio, 6, 1000, 700, 10, semilla);
  m.cruce = null;
  assert.ok(hacerCruce(m, 'partida', { x: 1040, y: 700 }));
  m.cruce!.estado = 'espera';
  m.cruce!.hasta = m.minuto + 600;
  return m;
}
const conLeva = (semilla = 1): Mundo => {
  const m = partida(1815, semilla);
  detalleDe(m.cruce!).leva = 'artiguista';
  return m;
};
const cruce = (m: Mundo, que: string): boolean => pedir(m, { tipo: 'cruce', que } as Pedido);
const opciones = (m: Mundo): string[] => vistaCruce(m)!.opciones.map((o) => o.que);

test('la leva no pasa siempre, ni a las mujeres, ni en paz, ni a los enganchados', () => {
  const cuantas = (preparar: (m: Mundo) => void, anio = 1815): number => {
    let n = 0;
    for (let s = 1; s <= 30; s++) {
      const m = partida(anio, s);
      preparar(m);
      alPararLaLeva(m);
      if (detalleDe(m.cruce!).leva) n++;
    }
    return n;
  };
  const n = cuantas(() => {});
  assert.ok(n > 3 && n < 25, String(n));
  assert.equal(cuantas((m) => { m.yo.genero = 'ella'; }), 0);
  assert.equal(cuantas(() => {}, 1800), 0);
  assert.equal(cuantas((m) => meter(m, 'artiguista', 6)), 0);
  assert.equal(cuantas((m) => { m.bandos.mio = { cual: 'artiguista', desde: 0, nombre: '', divisa: 0 }; }), 0);
  assert.equal(cuantas((m) => { m.tropa.leva = m.minuto - 60; }), 0);
  assert.equal(cuantas((m) => { m.bandos.trato.artiguista = -50; }), 0);
});

test('leva: con papeleta se sigue; sin ella no se ofrece mostrarla', () => {
  const sin = conLeva();
  assert.ok(!opciones(sin).includes('papeleta'));
  assert.equal(cruce(sin, 'papeleta'), false);
  const m = conLeva();
  m.cabildo.papeles.papeleta = { hasta: m.minuto + MINUTOS_DIA, falso: false };
  assert.ok(cruce(m, 'papeleta'));
  assert.equal(enganchado(m), null);
  assert.equal(detalleDe(m.cruce!).leva, undefined);
});

test('leva: pagar, conversar, ir o quedarse callado', () => {
  const m = conLeva();
  m.jugador.plata = 30;
  assert.ok(cruce(m, 'pagar'));
  assert.equal(m.jugador.plata, 30 - LEVA.precio);
  assert.equal(enganchado(m), null);

  let zafa = 0;
  for (let s = 1; s <= 20; s++) {
    const q = conLeva(s);
    assert.ok(cruce(q, 'hablar'));
    if (!detalleDe(q.cruce!).leva) zafa++;
  }
  assert.ok(zafa > 0 && zafa < 20);

  const va = conLeva();
  assert.ok(cruce(va, 'ir'));
  assert.equal(enganchado(va), 'artiguista');
  assert.ok(campamentoCerca(va));
  assert.equal(va.cruce, null);

  const callado = conLeva();
  callado.cruce!.hasta = callado.minuto;
  correr(callado, 0.2);
  assert.equal(enganchado(callado), 'artiguista');
});

test('leva: se puede rajar al monte', () => {
  const m = conLeva();
  assert.ok(cruce(m, 'monte'));
  assert.equal(m.cruce!.estado, 'persigue');
  assert.ok(detalleDe(m.cruce!).leva);
  assert.equal(enganchado(m), null);
});

test('al desertor lo buscan los suyos, sea quien sea', () => {
  const m = partida();
  m.yo.genero = 'ella';
  m.tropa.desertor.artiguista = m.minuto;
  alPararLaLeva(m);
  assert.equal(detalleDe(m.cruce!).leva, 'artiguista');
  assert.ok(!opciones(m).includes('papeleta'));
  assert.ok(cruce(m, 'ir'));
  assert.equal(m.tropa.enganche!.faltas, 2);
  assert.equal(m.tropa.desertor.artiguista, undefined);
});

// ---------- La requisa ----------
const vaca = (id: number, x: number, y: number): Vaca => ({ id, variante: 0, pos: { x, y }, espejo: false, paso: 0, estado: 'suelta', conDueno: false, faena: 0, cortes: 0, desde: 0, mia: true, casa: { x, y } });
/** Rancho en el pago, con cuatro vacas y dos caballos, y la partida por llegar. */
function rancho(semilla = 1): Mundo {
  const m = en_(1815, 6, 1000, 700, 8, semilla);
  m.obras.push({ id: m.serie++, clase: 'rancho', pos: { x: 1000, y: 680 }, puesto: {}, avance: 1, estado: 60, hasta: 0, cueros: [], cosecha: 0, desde: 0, sol: 0 } as Obra);
  m.vacas = [0, 1, 2, 3].map((i) => vaca(1000 + i, 1080 + i * 20, 760));
  for (let i = 0; i < 2; i++) sumarCaballo(m, { pos: { x: 900 - i * 60, y: 740 }, semilla: i });
  m.tropa.requisa = { fase: 'aviso', llega: m.minuto + 60, bando: 'artiguista', vacas: 2, caballos: 1, escondidos: false };
  poner(m, { x: 1000, y: 700 });
  return m;
}
const llegan = (m: Mundo): void => { const antes = m.minuto; m.minuto = m.tropa.requisa!.llega; correrTropa(m, antes); };
const caballos = (m: Mundo): number => m.caballos.filter((c) => c.dueno === 'mio').length;

test('la requisa avisa antes y nunca se lleva todo', () => {
  let avisadas = 0;
  for (let s = 1; s <= 30; s++) {
    const m = rancho(s);
    m.tropa.requisa = null;
    m.tropa.proxRequisa = 1;
    dias(m, 1);
    const q = m.tropa.requisa as Mundo['tropa']['requisa'];
    if (!q) continue;
    avisadas++;
    assert.ok(q.llega > m.minuto);
    assert.ok(q.vacas <= 2 && q.caballos <= 1);
  }
  assert.ok(avisadas > 0 && avisadas < 30);
  const una = rancho();
  una.vacas.length = 1;
  una.caballos.length = 1;
  una.tropa.requisa = null;
  for (let i = 0; i < 40; i++) { una.tropa.proxRequisa = 1; dias(una, 1); }
  assert.equal(una.tropa.requisa, null);
});

test('requisa: darlos deja un vale', () => {
  const m = rancho();
  llegan(m);
  assert.equal(m.tropa.requisa!.fase, 'llego');
  assert.equal(figurantesTropa(m).length, 3);
  poner(m, { x: 1000, y: 735 });
  assert.equal(accionPosible(m)?.tipo, 'verCampana');
  assert.ok(tropa(m, 'requisa', 'dar'));
  assert.equal(m.vacas.length, 2);
  assert.equal(caballos(m), 1);
  assert.equal(m.tropa.vales[0]!.reales, 2 * REQUISA.valeVaca + REQUISA.valeCaballo);
  assert.equal(m.tropa.requisa, null);
});

test('requisa: discutir puede salvar la mitad; plantarse pide gente', () => {
  const quedan = new Set<number>();
  for (let s = 1; s <= 20; s++) {
    const m = rancho(s);
    llegan(m);
    poner(m, { x: 1000, y: 735 });
    assert.equal(tropa(m, 'requisa', 'plantarse'), false);
    assert.ok(tropa(m, 'requisa', 'discutir'));
    quedan.add(m.vacas.length);
  }
  assert.deepEqual([...quedan].sort(), [2, 3]);
});

test('requisa: escondidos antes, casi siempre se van con las manos vacías', () => {
  let salvados = 0;
  for (let s = 1; s <= 20; s++) {
    const m = rancho(s);
    poner(m, { x: 1000, y: 700 });
    const a = accionPosible(m);
    assert.equal(a?.tipo === 'gesta' && a.rotulo, 'Arrear al monte');
    correr(m, 3.2, APRETAR);
    assert.ok(m.tropa.requisa!.escondidos);
    correr(m, 0.05, QUIETO);
    llegan(m);
    assert.equal(m.tropa.requisa, null);
    if (m.vacas.length === 4) salvados++;
    else assert.equal(m.tropa.vales.length, 0);
  }
  assert.ok(salvados > 10 && salvados < 20);
});

test('requisa lejos del rancho: pasa igual, con vale', () => {
  const m = rancho();
  poner(m, { x: 20000, y: 700 });
  llegan(m);
  assert.equal(m.tropa.requisa, null);
  assert.equal(m.vacas.length, 2);
  assert.equal(m.tropa.vales.length, 1);
});

test('los vales se cobran a veces', () => {
  const m = enPuri();
  ante(m, 'pagador');
  m.tropa.vales = [{ bando: 'artiguista', reales: 20, desde: m.minuto, bueno: true }];
  assert.equal(tropa(m, 'vales'), false);
  m.tropa.vales[0]!.desde = m.minuto - REQUISA.cobra * MINUTOS_DIA;
  m.tropa.vales.push({ bando: 'artiguista', reales: 8, desde: 0, bueno: false });
  assert.ok(tropa(m, 'vales'));
  assert.equal(m.jugador.plata, 20);
  assert.equal(m.tropa.vales.length, 0);
});

// ---------- Guardar ----------
test('se guarda, se hereda y lo roto no entra', () => {
  const m = soldado();
  orden(m, 'lanza');
  m.tropa.vales = [{ bando: 'artiguista', reales: 8, desde: 1, bueno: true }];
  m.tropa.desertor.portugues = 5;
  m.tropa.requisa = { fase: 'aviso', llega: m.minuto + 60, bando: 'artiguista', vacas: 2, caballos: 1, escondidos: true };
  const leido = deTexto(aTexto(m)!)!;
  assert.deepEqual(leido.tropa, m.tropa);

  for (const roto of [null, 3, 'x', { tropa: 7 }, { tropa: { enganche: { bando: 'marciano', hasta: 9 }, requisa: { bando: 'artiguista', fase: 'ya' }, vales: [{ bando: 1 }, null], desertor: [1], reyuno: -4, proxRequisa: NaN } }]) {
    const q = nuevo();
    validarTropa(roto, q);
    assert.deepEqual(q.tropa, nuevo().tropa);
  }
  const q = nuevo();
  validarTropa({ tropa: { enganche: { bando: 'artiguista', hasta: 1e6, debe: -3, caja: 7, faltas: 'x', orden: { clase: 'volar', plazo: 3 }, batalla: { id: 'waterloo' } } } }, q);
  const e = q.tropa.enganche!;
  assert.deepEqual([e.debe, e.caja, e.faltas, e.orden, e.batalla], [0, 0, 0, null, null]);

  heredarTropa(leido, true);
  assert.equal(enganchado(leido), null);
  assert.equal(leido.tropa.vales.length, 1);
});

test('desertar sin estar enganchado no hace nada', () => {
  const m = nuevo();
  desertar(m);
  faltar(m);
  assert.deepEqual(m.tropa, nuevo().tropa);
});

test('los paneles entran y todos sus botones contestan', () => {
  const panel = (vista: string, dato?: string): Estado => ({ tipo: 'campana', de: 'tropa', vista, ...(dato ? { dato } : {}), mensaje: '' });
  for (const enrolado of [false, true])
    for (const rol of ROLES) {
      const m = enrolado ? soldado() : enPuri();
      m.tropa.vales = [{ bando: 'artiguista', reales: 8, desde: 0, bueno: true }];
      if (enrolado) orden(m, 'guardia');
      ante(m, rol);
      const e = panel('gente', rol);
      entra(armar(m, e));
      contesta(m, e);
    }
  const irse = soldado();
  ante(irse, 'volvedor');
  entra(armar(irse, panel('irse', 'volvedor')));
  contesta(irse, panel('irse', 'volvedor'));
  const m = rancho();
  llegan(m);
  poner(m, { x: 1000, y: 735 });
  entra(armar(m, panel('requisa')));
  contesta(m, panel('requisa'));
  assert.ok(eligeTropa(m, panel('requisa') as never, 'chau'));
});
