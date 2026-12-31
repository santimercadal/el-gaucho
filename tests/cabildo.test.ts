/** El Cabildo: papeles, audiencia, pasquín, partidas, calabozo y las seis salidas. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { responder } from '../src/escenas/elegir.ts';
import { armar, type Estado, type Panel } from '../src/escenas/paneles.ts';
import { botonesCabildo } from '../src/escenas/paneles-cabildo.ts';
import { accionCabildo, chanceDeQueTeVean, heredarCabildo, papeleta, pasquinesDe, presencia, prender, sabeLetras } from '../src/sim/cabildo.ts';
import { amigoQueHabla, precioSalida } from '../src/sim/cabildo-preso.ts';
import { multa, vistaCruce } from '../src/sim/charla-pais.ts';
import { hacerCruce, moverCruce } from '../src/sim/cruces.ts';
import { dar, tiene } from '../src/sim/bolsa.ts';
import { aTexto, deTexto } from '../src/sim/guardado.ts';
import { avanzar, pedir } from '../src/sim/mundo.ts';
import { moverGente } from '../src/sim/gente.ts';
import { CALABOZO, CONDENA, PAPEL, PAPELES } from '../src/sim/numeros-cabildo.ts';
import { DUENO } from '../src/sim/numeros.ts';
import { correrVisita } from '../src/sim/visita.ts';
import { CIUDADANOS, LUGARES_CIUDAD, enCiudad } from '../src/sim/traza.ts';
import { cambioTodo, choque } from '../src/sim/vivo.ts';
import { fechaDe } from '../src/sim/tiempo.ts';
import { CELDAS, FALTAS, type ClasePapel } from '../src/sim/tipos-cabildo.ts';
import type { Mundo, Obra } from '../src/sim/tipos.ts';
import { QUIETO, despejar, nuevo } from './util.ts';
import { contesta, entra } from './paneles-util.ts';

const DIA = 1440;
/** Un día cualquiera de 1799 a esa hora. */
const hora = (h: number, dia = 700): number => dia * DIA + h * 60;
const LETRAS = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ0-9¿¡!?,.;:()\-—"' «»]*$/;
const dicho = (m: Mundo): string => avanzar(m, QUIETO, 0).flatMap((a) => (a.tipo === 'cartel' ? [a.texto] : [])).join(' ');
const hacer = (m: Mundo, que: string, dato?: string): boolean => pedir(m, { tipo: 'cabildo', que, ...(dato ? { dato } : {}) });

/** Parado al lado de ese ciudadano (índice de CIUDADANOS), a esa hora. */
function junto(n: number, h = 9, semilla = 5): { m: Mundo; quien: string } {
  const m = nuevo(semilla);
  despejar(m);
  m.minuto = hora(h);
  m.jugador.plata = 500;
  const c = CIUDADANOS[n]!;
  m.jugador.pos = { x: c.x, y: c.y + 14 };
  moverGente(m, 0);
  const quien = `intramuros:${n}`;
  assert.ok(m.gente.some((g) => g.quien === quien), `está ${c.nombre}`);
  dicho(m);
  return { m, quien };
}
const ALCALDE = 0;
const ESCRIBANO = 1;
const LETRADO_ = 2;
const OFICIAL = 14;
const SOLDADO = 15;

function preso(por: (typeof FALTAS)[number] = 'pelea', semilla = 5, plata = 500): Mundo {
  const m = nuevo(semilla);
  despejar(m);
  m.minuto = hora(10);
  m.jugador.plata = plata;
  m.jugador.pos = { x: LUGARES_CIUDAD.plaza.x, y: LUGARES_CIUDAD.plaza.y };
  assert.ok(prender(m, por));
  dicho(m);
  return m;
}
const vivo = (m: Mundo): void => {
  assert.equal(m.muerte, null);
  assert.ok(m.jugador.cuerpo.comida > 0 && m.jugador.cuerpo.agua > 0 && m.jugador.cuerpo.salud > 0);
};
const rancho = (m: Mundo): Obra => {
  const o = { id: m.serie++, clase: 'rancho', pos: { x: 1000, y: 680 }, puesto: {}, avance: 1, estado: 60, hasta: 0, cueros: [], cosecha: 0, desde: 0 } as unknown as Obra;
  m.obras.push(o);
  cambioTodo(m);
  return o;
};

// ---------- Papeles ----------
test('la papeleta de ley pide patrón, la falsa no; vence al año', () => {
  const { m } = junto(ESCRIBANO);
  assert.equal(hacer(m, 'papel', 'papeleta'), false);
  assert.match(dicho(m), /patrón/);
  m.renombre['intramuros'] = 20;
  const antes = m.minuto;
  assert.ok(hacer(m, 'papel', 'papeleta'));
  assert.equal(m.jugador.plata, 500 - PAPEL.papeleta.buena);
  assert.equal(papeleta(m), 'buena');
  assert.ok(m.minuto >= antes + PAPELES.minutos);
  assert.equal(hacer(m, 'papel', 'papeleta'), false, 'no se hace dos veces');
  m.minuto += PAPELES.vence;
  assert.equal(papeleta(m), null);

  const falsa = junto(ESCRIBANO).m;
  assert.ok(hacer(falsa, 'papel', 'papeleta:falsa'));
  assert.equal(papeleta(falsa), 'falsa');
  assert.equal(falsa.jugador.plata, 500 - PAPEL.papeleta.falso);
});

test('de noche, lejos o sin plata no hay papeles', () => {
  const noche = junto(ESCRIBANO, 23).m;
  assert.equal(hacer(noche, 'papel', 'papeleta:falsa'), false);
  const lejos = junto(ESCRIBANO).m;
  lejos.jugador.pos = { x: 0, y: 0 };
  assert.equal(hacer(lejos, 'papel', 'papeleta:falsa'), false);
  const pobre = junto(ESCRIBANO).m;
  pobre.jugador.plata = 1;
  assert.equal(hacer(pobre, 'papel', 'papeleta:falsa'), false);
  assert.equal(pobre.jugador.plata, 1);
  assert.equal(hacer(pobre, 'papel', 'cualquiera'), false);
});

test('el título de ley se necesita para un rancho, y con él nadie te corre', () => {
  const { m } = junto(ESCRIBANO);
  assert.equal(hacer(m, 'papel', 'titulo'), false);
  rancho(m);
  m.tierra = { visto: 100, arreglada: false, negada: true };
  assert.ok(hacer(m, 'papel', 'titulo'));
  assert.ok(m.tierra.arreglada && !m.tierra.negada);
  m.visita = null;
  m.minuto += DUENO.vuelve * 3;
  correrVisita(m);
  assert.equal(m.visita, null);
});

test('un título falso puede colar ante el del papel, o terminar en denuncia', () => {
  let colo = false;
  let cayo = false;
  for (let s = 1; s < 60 && !(colo && cayo); s++) {
    const m = nuevo(s);
    rancho(m);
    m.cabildo.papeles.titulo = { falso: true, hasta: 0 };
    m.tierra = { visto: 1, arreglada: false, negada: false };
    m.minuto = DUENO.aparece + 10;
    correrVisita(m);
    if (m.tierra.arreglada) { colo = true; assert.equal(m.visita, null); }
    else { cayo = true; assert.ok(m.tierra.negada && m.cabildo.multa > 0 && !m.cabildo.papeles.titulo); }
  }
  assert.ok(colo && cayo);
});

// ---------- Alcalde y letrado ----------
test('la audiencia pesa: con facón no, dejándolo sí; y es de mañana', () => {
  const { m } = junto(ALCALDE);
  assert.ok(presencia(m, true) < 2 && presencia(m, false) >= 2);
  assert.ok(hacer(m, 'audiencia', 'armado'));
  assert.match(dicho(m), /facón/);
  assert.equal(m.cabildo.audiencia, -1);
  assert.equal(hacer(m, 'audiencia', 'sin'), false, 'una vez por día');
  const otro = junto(ALCALDE).m;
  assert.ok(hacer(otro, 'audiencia', 'sin'));
  assert.ok(otro.cabildo.audiencia >= 0);
  const tarde = junto(ALCALDE, 16).m;
  assert.equal(hacer(tarde, 'audiencia', 'sin'), false);
});

test('mojado y en cueros no te reciben; el letrado y la carta abren la puerta', () => {
  const { m } = junto(ALCALDE);
  m.jugador.ropa.torso.agua = 100;
  m.jugador.ropa.chiripa.agua = 100;
  m.jugador.ropa.botas.agua = 100;
  m.jugador.ropa.sombrero.agua = 100;
  m.jugador.ropa.panuelo.agua = 100;
  assert.ok(presencia(m, false) < 2);
  m.cabildo.presentado = m.minuto + DIA;
  assert.ok(presencia(m, false) >= 2);
});

test('el letrado presenta por plata o por un favor, y el favor se paga con cosas', () => {
  const { m } = junto(LETRADO_);
  assert.ok(hacer(m, 'presentar', 'favor'));
  assert.ok(m.cabildo.presentado > m.minuto && m.cabildo.favor !== null);
  assert.equal(hacer(m, 'favor'), false);
  dar(m, 'galleta', 5);
  dar(m, 'yuyos', 5);
  dar(m, 'damajuana', 2);
  assert.ok(hacer(m, 'favor'));
  assert.equal(m.cabildo.favor, null);
});

test('en audiencia se paga la multa, se levanta la causa y se denuncia', () => {
  const { m } = junto(ALCALDE);
  m.cabildo.multa = 20;
  m.buscado = 50;
  assert.equal(hacer(m, 'pagarMulta'), false);
  assert.ok(hacer(m, 'audiencia', 'sin'));
  assert.ok(hacer(m, 'pagarMulta'));
  assert.equal(m.cabildo.multa, 0);
  assert.ok(hacer(m, 'causa'));
  assert.ok(m.buscado < 50);
  assert.ok(hacer(m, 'denunciar', 'contrabando'));
  assert.equal(hacer(m, 'denunciar', 'contrabando'), false);
});

test('las letras se aprenden con el letrado', () => {
  const { m } = junto(LETRADO_);
  assert.ok(!sabeLetras(m));
  assert.equal(hacer(m, 'escribir', 'alcalde:solo'), false);
  for (let i = 0; i < 3; i++) assert.ok(hacer(m, 'letras'));
  assert.ok(sabeLetras(m));
  assert.ok(hacer(m, 'escribir', 'alcalde:solo'));
});

// ---------- Pasquín ----------
test('el pasquín se clava de noche en la plaza: o se mueve la fama o vas preso', () => {
  let libre = false;
  let adentro = false;
  for (let s = 1; s < 60 && !(libre && adentro); s++) {
    const m = nuevo(s);
    despejar(m);
    m.minuto = hora(23);
    m.cabildo.pasquin = 'alcalde';
    m.jugador.pos = { ...LUGARES_CIUDAD.plaza };
    assert.deepEqual(accionCabildo(m), { tipo: 'verCabildo', donde: 'Clavar el pasquín' });
    assert.ok(hacer(m, 'clavar'));
    assert.equal(m.cabildo.pasquin, null);
    assert.equal(accionCabildo(m), null);
    if (m.cabildo.preso) { adentro = true; assert.equal(m.cabildo.preso.por, 'pasquin'); }
    else { libre = true; assert.ok(m.fama > 0); }
  }
  assert.ok(libre && adentro);
  const dia = nuevo();
  dia.minuto = hora(12);
  dia.cabildo.pasquin = 'alcalde';
  dia.jugador.pos = { ...LUGARES_CIUDAD.plaza };
  assert.equal(accionCabildo(dia), null);
  const agachado = chanceDeQueTeVean({ ...dia, jugador: { ...dia.jugador, agachado: true } });
  assert.ok(agachado < chanceDeQueTeVean(dia));
});

test('los pasquines salen según el año', () => {
  assert.deepEqual(pasquinesDe(0), ['alcalde', 'realista']);
  assert.ok(pasquinesDe(12 * DIA * 30).includes('artiguista') || pasquinesDe(12 * DIA * 30).includes('porteno'));
});

// ---------- El campo ----------
/** Lejos de todo, con la partida parándote. */
function conPartida(preparar: (m: Mundo) => void, semilla = 3): Mundo {
  const m = nuevo(semilla);
  despejar(m);
  m.minuto = hora(10);
  m.jugador.plata = 100;
  m.jugador.pos = { x: 3000, y: -20000 };
  preparar(m);
  assert.ok(hacerCruce(m, 'partida', { x: m.jugador.pos.x + 40, y: m.jugador.pos.y }));
  moverCruce(m, 0.05);
  return m;
}

test('con papeleta la partida te deja seguir; sin ella y dando que hablar, cobra', () => {
  const sin = conPartida((m) => { m.buscado = 25; });
  assert.ok(multa(sin) > 0);
  assert.match(vistaCruce(sin)!.parrafos.join(' '), /papeleta/);
  const con = conPartida((m) => { m.buscado = 25; m.cabildo.papeles.papeleta = { falso: false, hasta: m.minuto + DIA }; });
  assert.equal(multa(con), 0);
  assert.match(vistaCruce(con)!.parrafos.join(' '), /En regla/);
  const perdonado = conPartida((m) => { m.buscado = 50; m.cabildo.papeles.papeleta = { falso: false, hasta: m.minuto + DIA }; });
  assert.equal(multa(perdonado), 0);
});

test('la papeleta falsa cuela o te lleva preso, según el azar y las mañas', () => {
  let colo = 0;
  let cayo = 0;
  for (let s = 1; s < 60; s++) {
    const m = conPartida((q) => { q.cabildo.papeles.papeleta = { falso: true, hasta: q.minuto + DIA }; }, s);
    if (m.cabildo.preso) { cayo++; assert.equal(m.cabildo.preso.por, 'papelFalso'); assert.equal(m.cruce, null); assert.equal(papeleta(m), null); }
    else colo++;
  }
  assert.ok(colo > cayo && cayo > 0, `${colo} ${cayo}`);
});

test('ir preso por la partida es raro: solo muy buscado o muy endeudado; la multa queda anotada', () => {
  const poco = conPartida((m) => { m.buscado = 50; m.jugador.plata = 0; });
  assert.ok(pedir(poco, { tipo: 'cruce', que: 'pagar' }));
  assert.equal(poco.cabildo.preso, null);
  assert.ok(poco.cabildo.multa > 0);
  assert.ok(multa(poco) >= poco.cabildo.multa);
  const mucho = conPartida((m) => { m.buscado = 90; m.jugador.plata = 0; });
  assert.ok(pedir(mucho, { tipo: 'cruce', que: 'pagar' }));
  assert.equal(mucho.cabildo.preso?.por, 'sinPapeles');
  const deudor = conPartida((m) => { m.cabildo.multa = 60; m.jugador.plata = 0; });
  assert.ok(pedir(deudor, { tipo: 'cruce', que: 'pagar' }));
  assert.equal(deudor.cabildo.preso?.por, 'deuda');
});

test('la multa se paga en la guardia, con recargo', () => {
  for (const n of [OFICIAL, SOLDADO]) {
    const { m } = junto(n);
    m.cabildo.multa = 20;
    assert.ok(hacer(m, 'pagarGuardia'));
    assert.equal(m.jugador.plata, 475);
    assert.equal(m.cabildo.multa, 0);
  }
});

// ---------- El calabozo ----------
test('al entrar se pierde lo prohibido y queda lo demás', () => {
  const m = nuevo();
  dar(m, 'cueroMarcado', 2);
  dar(m, 'cuero', 1);
  m.cabildo.pasquin = 'alcalde';
  assert.ok(prender(m, 'cuero'));
  assert.ok(!tiene(m, 'cueroMarcado') && tiene(m, 'cuero') && tiene(m, 'facon'));
  assert.equal(m.cabildo.pasquin, null);
  assert.ok(enCiudad(m.jugador.pos.x, m.jugador.pos.y));
  assert.ok(choque(m)(m.jugador.pos.x, m.jugador.pos.y));
  assert.equal(prender(m, 'pelea'), false);
});

test('cumplir siempre se puede: pasa el tiempo, no se muere y sale flaco', () => {
  for (const por of FALTAS) {
    const m = preso(por, 9, 0);
    m.jugador.bolsa = [];
    Object.assign(m.jugador.cuerpo, { comida: 5, agua: 5, sueno: 5, calor: 5 });
    const antes = m.minuto;
    assert.ok(hacer(m, 'cumplir'), por);
    assert.equal(m.cabildo.preso, null, por);
    assert.ok(m.minuto - antes >= CONDENA[por].dias * DIA - 2, por);
    assert.ok(m.jugador.cuerpo.comida <= CALABOZO.flaco.comida);
    vivo(m);
  }
});

test('pagando', () => {
  const m = preso('robo');
  m.cabildo.multa = 7;
  assert.equal(precioSalida(m), CONDENA.robo.multa + 7);
  assert.ok(hacer(m, 'pagar'));
  assert.equal(m.jugador.plata, 500 - CONDENA.robo.multa - 7);
  assert.ok(!m.cabildo.preso && !m.cabildo.multa && !m.buscado);
  const pobre = preso('robo', 5, 0);
  assert.equal(hacer(pobre, 'pagar'), false);
  assert.ok(pobre.cabildo.preso);
});

test('un amigo que habla por vos: una sola vez', () => {
  let salio = false;
  let no = false;
  for (let s = 1; s < 40 && !(salio && no); s++) {
    const m = preso('pelea', s);
    assert.equal(amigoQueHabla(m), null);
    assert.equal(hacer(m, 'amigo'), false);
    m.renombre['intramuros'] = 60;
    assert.ok(hacer(m, 'amigo'));
    if (!m.cabildo.preso) salio = true;
    else { no = true; assert.equal(hacer(m, 'amigo'), false); }
    vivo(m);
  }
  assert.ok(salio && no);
});

test('por el letrado: o salís o se achica la condena', () => {
  let salio = false;
  let menos = false;
  for (let s = 1; s < 40 && !(salio && menos); s++) {
    const m = preso('robo', s);
    const antes = m.cabildo.preso!.hasta;
    assert.ok(hacer(m, 'defensa', s % 2 ? 'plata' : 'favor'));
    if (!m.cabildo.preso) salio = true;
    else { menos = true; assert.ok(m.cabildo.preso.hasta < antes); assert.equal(hacer(m, 'defensa', 'plata'), false); }
    vivo(m);
  }
  assert.ok(salio && menos);
});

test('por la leva: se sirve un tiempo y se sale sin causa', () => {
  const m = preso('bando');
  // Hecha la paz no hay a quién servir.
  assert.equal(hacer(m, 'leva'), false);
  const p = m.cabildo.preso!;
  const enGuerra = 450 * DIA;
  Object.assign(p, { desde: p.desde - enGuerra, hasta: p.hasta - enGuerra });
  m.minuto -= enGuerra;
  const antes = m.minuto;
  assert.ok(hacer(m, 'leva'));
  assert.equal(m.cabildo.preso, null);
  assert.ok(m.minuto - antes >= CALABOZO.leva.dias * DIA - 2);
  assert.equal(m.jugador.plata, 500 + CALABOZO.leva.paga);
  vivo(m);
});

test('escapando: solo de noche, deja buscado, y si sale mal se alarga', () => {
  const de = preso();
  assert.equal(hacer(de, 'fugarse'), false);
  assert.ok(hacer(de, 'esperar'));
  assert.ok(de.cabildo.preso && [21, 22, 23].includes(fechaDe(de.minuto).hora));
  let salio = false;
  let mal = false;
  for (let s = 1; s < 60 && !(salio && mal); s++) {
    const m = preso('pelea', s);
    m.minuto = hora(23);
    m.cabildo.preso!.hasta = m.minuto + DIA;
    const antes = m.cabildo.preso!.hasta;
    assert.ok(hacer(m, 'fugarse'));
    if (!m.cabildo.preso) { salio = true; assert.ok(m.buscado >= CALABOZO.fuga.buscado); assert.ok(!enCiudad(m.jugador.pos.x, m.jugador.pos.y)); }
    else { mal = true; assert.ok(m.cabildo.preso.hasta > antes); assert.equal(hacer(m, 'fugarse'), false); }
    vivo(m);
  }
  assert.ok(salio && mal);
});

test('en la celda se conversa, se aprende una vez y queda un conocido', () => {
  const vistos = new Set<string>();
  for (let s = 1; s < 60 && vistos.size < CELDAS.length; s++) {
    const m = preso('robo', s);
    const celda = m.cabildo.preso!.celda;
    vistos.add(celda);
    assert.equal(hacer(m, 'aprender'), false);
    assert.ok(hacer(m, 'conversar'));
    assert.ok(hacer(m, 'conversar'));
    assert.deepEqual(m.cabildo.conocidos, [celda]);
    assert.ok(hacer(m, 'aprender'));
    assert.equal(hacer(m, 'aprender'), false);
    vivo(m);
  }
  assert.equal(vistos.size, CELDAS.length);
});

test('las piñas en la ciudad a veces terminan en el calabozo', () => {
  let cayo = false;
  for (let s = 1; s < 40 && !cayo; s++) {
    const m = nuevo(s);
    m.jugador.pos = { ...LUGARES_CIUDAD.plaza };
    m.pinas = { contra: 'benito', motivo: 'deuda', vos: 100, otro: 1, ronda: 1, cuantos: 1, viene: 'agarrar', amaga: 'agarrar' };
    pedir(m, { tipo: 'pina', que: 'pegar' });
    cayo = m.cabildo.preso?.por === 'pelea';
  }
  assert.ok(cayo);
});

// ---------- Guardado y herencia ----------
test('preso se guarda y se carga igual; la basura no entra', () => {
  const m = preso('robo');
  m.cabildo.papeles.titulo = { falso: false, hasta: 0 };
  Object.assign(m.cabildo, { multa: 9, conocidos: ['charrua'], letras: 2, favor: 1 });
  assert.ok(hacer(m, 'conversar'));
  const otro = deTexto(aTexto(m)!)!;
  assert.deepEqual(otro.cabildo, m.cabildo);
  assert.deepEqual(otro.jugador.pos, m.jugador.pos);
  const base = JSON.parse(aTexto(m)!);
  for (const basura of [null, 3, 'x', [], { papeles: 4, preso: { por: 'nada' } }, { multa: -5, conocidos: ['x'], favor: 99, preso: 'si', pasquin: 'z', letras: 1e9 }]) {
    const q = deTexto(JSON.stringify({ ...base, cabildo: basura }))!;
    assert.equal(q.cabildo.preso, null);
    assert.equal(q.cabildo.multa, 0);
    assert.equal(q.cabildo.favor, null);
    assert.deepEqual(q.cabildo.conocidos, []);
    assert.equal(q.cabildo.letras, 0);
  }
  const q = deTexto(JSON.stringify({ ...base, cabildo: { preso: { por: 'robo', desde: 1e12, hasta: 1e12, celda: 'x', charlas: -1 } } }))!;
  assert.ok(q.cabildo.preso!.hasta <= q.minuto + CALABOZO.tope && q.cabildo.preso!.celda === 'gaucho' && q.cabildo.preso!.charlas === 0);
});

test('con la familia queda el título; un extraño no hereda nada', () => {
  const m = preso();
  const titulo: ClasePapel = 'titulo';
  m.cabildo.papeles[titulo] = { falso: false, hasta: 0 };
  m.cabildo.multa = 5;
  heredarCabildo(m, true);
  assert.ok(m.cabildo.papeles.titulo && !m.cabildo.multa && !m.cabildo.preso);
  heredarCabildo(m, false);
  assert.ok(!m.cabildo.papeles.titulo);
});

// ---------- Paneles ----------
function revisar(m: Mundo, e: Estado): Panel {
  const p = armar(m, e);
  entra(p);
  for (const t of [p.titulo, ...p.parrafos.map((q) => q.texto), ...[...p.lista, ...p.pie].flatMap((o) => [o.rotulo, o.detalle ?? ''])]) assert.match(t, LETRAS);
  contesta(structuredClone(m) as Mundo, e);
  // Cada botón contra una copia: uno no le cambia el mundo al siguiente.
  for (const o of [...p.lista, ...p.pie].filter((q) => q.activo !== false)) {
    const copia = structuredClone(m) as Mundo;
    const r = responder(copia, e, o.id);
    assert.ok(r, `${p.titulo}: ${o.id}`);
    if (r.a !== 'pedir') continue;
    const ok = pedir(copia, r.pedido);
    const despues = r.luego(ok, dicho(copia));
    if (despues.a === 'panel') { entra(armar(copia, despues.estado)); }
  }
  return p;
}
const cab = (vista: string, quien?: string, mensaje = ''): Estado => ({ tipo: 'cabildo', vista, ...(quien ? { quien } : {}), mensaje });

test('cada vista del Cabildo entra en pantalla y ningún botón queda mudo', () => {
  for (const h of [9, 16, 23]) {
    for (const [n, vista] of [[ALCALDE, 'alcalde'], [ESCRIBANO, 'escribano'], [LETRADO_, 'letrado'], [OFICIAL, 'guardia'], [SOLDADO, 'guardia']] as const) {
      const { m, quien } = junto(n, h);
      revisar(m, cab(vista, quien));
      Object.assign(m.cabildo, { multa: 40, favor: 1, letras: 3 });
      m.buscado = 80;
      m.falta = { plata: 5 };
      m.renombre['intramuros'] = 30;
      rancho(m);
      revisar(m, cab(vista, quien));
      m.cabildo.audiencia = Math.floor(m.minuto / DIA);
      revisar(m, cab(vista, quien));
      revisar(m, cab('pasquin', quien));
    }
  }
  const m = nuevo();
  m.minuto = hora(23);
  revisar(m, cab('mesa'));
  m.cabildo.pasquin = 'realista';
  m.jugador.pos = { ...LUGARES_CIUDAD.plaza };
  assert.equal(revisar(m, cab('mesa')).pie[0]!.id, 'clavar');
});

test('desde la charla se entra y se vuelve', () => {
  for (const n of [ALCALDE, ESCRIBANO, LETRADO_, OFICIAL, SOLDADO]) {
    const { m, quien } = junto(n);
    const g = m.gente.find((q) => q.quien === quien)!;
    const [boton] = botonesCabildo(m, g);
    const charla: Estado = { tipo: 'gente', quien, vista: 'charla', paginas: null, pagina: 0, mensaje: '' };
    assert.ok(armar(m, charla).pie.some((o) => o.id === boton!.id));
    const r = responder(m, charla, boton!.id);
    assert.ok(r?.a === 'panel' && r.estado.tipo === 'cabildo');
    const v = responder(m, r.estado, 'volver');
    assert.ok(v?.a === 'panel' && v.estado.tipo === 'gente');
  }
});

test('el calabozo en todas sus vistas, con cada falta y cada compañero', () => {
  for (const [i, por] of FALTAS.entries()) {
    const m = preso(por, i + 1, i % 2 ? 0 : 500);
    m.cabildo.preso!.celda = CELDAS[i % CELDAS.length]!;
    for (const vista of ['preso', 'charla', 'letrado']) {
      const p = revisar(m, { tipo: 'preso', vista, mensaje: '' });
      assert.equal(p.cerrar, false);
    }
    assert.ok(armar(m, { tipo: 'preso', vista: 'preso', mensaje: '' }).pie.some((o) => o.id === 'menu'));
    m.minuto = hora(23);
    m.renombre['intramuros'] = 60;
    m.cabildo.preso!.hasta = m.minuto + 3 * DIA;
    m.cabildo.preso!.charlas = 3;
    revisar(m, { tipo: 'preso', vista: 'preso', mensaje: 'Te agarraron en la tapia. Culatazos, y la condena más larga.' });
    revisar(m, { tipo: 'preso', vista: 'charla', mensaje: '' });
    m.cabildo.preso = null;
    revisar(m, { tipo: 'preso', vista: 'preso', mensaje: 'Cumpliste.' });
  }
});
