/** La pelea: fases, papeles, combate, quién gana, tu gente, rendidos, prisioneros, grados, armas, guardado y paneles. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { responder } from '../src/escenas/elegir.ts';
import { armar, type Estado } from '../src/escenas/paneles.ts';
import { dar, tiene } from '../src/sim/bolsa.ts';
import { BATALLAS, laBatalla, minutoDelMes } from '../src/sim/campanas.ts';
import { sumarCaballo } from '../src/sim/caballos.ts';
import { figurantes, utileria } from '../src/sim/campana.ts';
import * as charla from '../src/sim/charla-guerra.ts';
import { danar } from '../src/sim/cuerpo.ts';
import { accionGuerra, enBatalla, gradoDe, sumarMerito } from '../src/sim/guerra.ts';
import { canonesDe, carreta, cosasDe, manada, momento, papelesDe, puestosDe } from '../src/sim/guerra-campo.ts';
import { armarGente } from '../src/sim/guerra-estado.ts';
import { cupoPorGrado, meritoCero } from '../src/sim/guerra-grado.ts';
import { caerPreso, chanceFuga } from '../src/sim/guerra-preso.ts';
import { cabeza, rato } from '../src/sim/guerra-rato.ts';
import { animoDe } from '../src/sim/guerra-soldados.ts';
import { aTexto, deTexto } from '../src/sim/guardado.ts';
import { accionPosible, avanzar, avisosDe, pedir } from '../src/sim/mundo.ts';
import { CANON, CUERPO_A_CUERPO, GRADO, MERITO, PRESO, RENDITE } from '../src/sim/numeros-guerra.ts';
import { azar } from '../src/sim/tiempo.ts';
import { cupoDeGente } from '../src/sim/seguidores.ts';
import { SITIOS } from '../src/sim/sitios.ts';
import { meter } from '../src/sim/tropa-enganche.ts';
import type { EstadoCampana } from '../src/sim/tipos-campana.ts';
import { PAPELES, type Soldado } from '../src/sim/tipos-guerra.ts';
import type { Aviso, Companero, Mundo } from '../src/sim/tipos.ts';
import { APRETAR, QUIETO, correr, despejar, nuevo, tocar } from './util.ts';
import { contesta, entra } from './paneles-util.ts';
import { aLas, entrarCon, jugar, lejosDe, llegar, montar, ponerEn, presentar, textos, type Campo } from './guerra-util.ts';

const rotulo = (m: Mundo): string => { const a = accionPosible(m); return a && 'rotulo' in a ? a.rotulo : (a?.tipo ?? ''); };
const vista = (_m: Mundo, v: string, dato?: string): EstadoCampana => ({ tipo: 'campana', de: 'guerra', vista: v, ...(dato ? { dato } : {}), mensaje: '' });
/** Uno de enfrente que pelee, en fila. */
const enemigoDe = ({ q, b }: Campo, clase: 'infante' | 'jinete' | 'lanza' = 'infante'): Soldado => b.gente.find((s) => s.estado === 'fila' && puestosDe(q)[s.n]!.lado !== b.lado && puestosDe(q)[s.n]!.clase === clase)!;
/** Nadie más en el campo que ese, para mirar una sola cosa. */
const solos = (c: Campo, ...quedan: Soldado[]): void => { for (const s of c.b.gente) if (!quedan.includes(s)) s.estado = 'fuera'; };
const companero = (id: string, pos: { x: number; y: number }): Companero =>
  ({ id, desde: 0, lealtad: 60, hace: 'sigue', quiere: 'tierra', cumplido: false, vuelve: 0, hambre: 0, avisado: false, herido: 0, caballo: -1, pos: { ...pos }, mirada: { vista: 'costado', espejo: false, paso: 0 } }) as unknown as Companero;
const charrua = `${SITIOS.find((s) => s.clase === 'toldos')!.id}:0`;

// ---------- El día ----------
test('cada batalla tiene sus cinco momentos, a su hora y solo ese día', () => {
  for (const q of BATALLAS) {
    const dia = minutoDelMes(q.mes);
    const fase = (h: number): string | undefined => momento(dia + h * 60)?.fase;
    const dura = q.termina - q.empieza;
    assert.equal(fase(q.junta - 0.1), undefined, q.id);
    assert.deepEqual([q.junta + 0.1, q.empieza + 0.1, q.empieza + dura / 2, q.termina - 0.1, q.termina + 0.1].map(fase), ['junta', 'frente', 'choque', 'desbande', 'despues'], q.id);
    assert.equal(fase(20.1), undefined, q.id);
    assert.notEqual(momento(dia + 1440 + q.empieza * 60)?.q.id, q.id, `${q.id}: al otro día no hay nadie`);
  }
});

test('cada campo tiene de 30 a 48 personas, seis caras por lado como mucho y quien hable con nombre', () => {
  for (const q of BATALLAS) {
    const ps = puestosDe(q);
    assert.ok(ps.length >= 30 && ps.length <= 48, `${q.id}: ${ps.length}`);
    for (const lado of [0, 1] as const) {
      const suyos = ps.filter((p) => p.lado === lado);
      assert.ok(new Set(suyos.map((p) => p.cara)).size <= 6, `${q.id}: pocas caras del lado ${lado}`);
      for (const v of ['oficial', 'caballerizo', 'enfermera'] as const) assert.equal(suyos.filter((p) => p.voz === v).length, 1, `${q.id}: ${v}`);
      for (const p of suyos.filter((c) => c.voz)) assert.ok(charla.nombreDeVoz(q, p.n), `${q.id}: ${p.voz} tiene nombre`);
      assert.ok(suyos.filter((p) => p.voz).length >= 4, `${q.id}: hay con quién hablar`);
    }
    assert.ok(cosasDe(q).length < 30);
    assert.equal(canonesDe(q).length, q.canones[0] + q.canones[1]);
  }
  // Los que la historia suele dejar afuera, donde estuvieron.
  const hay = (id: 'cerrito' | 'catalan' | 'tacuarembo' | 'guayabos', lado: 0 | 1, voz: string): boolean => puestosDe(laBatalla(id)!).some((p) => p.lado === lado && p.voz === voz);
  assert.ok(hay('cerrito', 0, 'liberto') && hay('catalan', 0, 'charrua') && hay('catalan', 0, 'lancera') && hay('tacuarembo', 1, 'guarani') && hay('guayabos', 0, 'charrua'));
  assert.ok(puestosDe(laBatalla('cerrito')!).filter((p) => p.lado === 0 && p.uniforme === 'libertos').length >= 10);
});

test('sin batalla ese día, o lejos, no hay nada', () => {
  const m = nuevo(3);
  avanzar(m, QUIETO, 0.05);
  assert.equal(m.guerra.batalla, null);
  assert.equal(enBatalla(m), false);
  assert.equal(accionGuerra(m), null);
  const { m: otro, q } = llegar('piedras');
  assert.equal(enBatalla(otro), true);
  assert.ok(figurantes(otro).length > 8 && utileria(otro).length > 8);
  ponerEn(otro, { x: q.pos.x - 6000, y: q.pos.y });
  avanzar(otro, QUIETO, 0.05);
  assert.equal(enBatalla(otro), false);
  assert.equal(otro.guerra.batalla!.gente.length, 0);
});

test('lejos se oyen los tiros una vez', () => {
  const q = laBatalla('sarandi')!;
  const m = nuevo(3);
  m.minuto = minutoDelMes(q.mes) + q.empieza * 60 - 2;
  m.jugador.pos = { x: q.pos.x + 2000, y: q.pos.y };
  assert.equal(textos(correr(m, 3)).filter((t) => t.startsWith('Se oyen tiros')).length, 1);
});

// ---------- Presentarse ----------
test('los cuatro papeles se piden al oficial, en las diez batallas', () => {
  for (const q of BATALLAS) for (const lado of [0, 1] as const) for (const papel of PAPELES) {
    const c = llegar(q.id, undefined, 5, { x: lado ? 300 : -300, y: 10 });
    montar(c.m);
    const puede = papelesDe(q.lados[lado]).includes(papel);
    assert.equal(presentar(c, lado, papel), puede, `${q.id} ${lado} ${papel}`);
    assert.equal(c.b.papel, puede ? papel : null);
    if (puede && papel === 'lanza') assert.ok(tiene(c.m, 'lanza'), 'le prestan una');
  }
});

test('no cualquiera entra en cualquier lado', () => {
  const c = llegar('piedras');
  assert.equal(presentar(c, 1, 'lanza'), false, 'con lanza y sin caballo');
  meter(c.m, 'artiguista', 6);
  assert.equal(presentar(c, 0, 'pie'), false, 'enganchado del otro lado');
  assert.equal(presentar(c, 1, 'pie'), true);
  assert.equal(presentar(c, 0, 'pie'), false, 'ya formó enfrente');
  const otro = llegar('piedras');
  otro.m.bandos.trato.realista = -80;
  assert.equal(presentar(otro, 0, 'pie'), false, 'lo conocen');
  const propio = llegar('sarandi');
  propio.m.bandos.mio = { cual: 'propio', desde: 0, nombre: 'Los del Paso', divisa: 0 };
  assert.ok(presentar(propio, 1, 'pie'), 'con bando propio se elige');
});

// ---------- Quién gana ----------
test('gana siempre quien ganó, aunque derriben a todos', () => {
  for (const q of BATALLAS) {
    const pierde = (1 - q.gana) as 0 | 1;
    const c = llegar(q.id, undefined, 9, { x: (pierde ? 1 : -1) * 460, y: 300 });
    const ps = puestosDe(q);
    let t = 0;
    // Cada tanto caen todos los que ganan, como si los volteara una sola persona.
    while (c.m.minuto < minutoDelMes(q.mes) + q.termina * 60 + 2 && t++ < 6000) {
      if (t % 100 === 0) for (const s of c.b.gente) if (ps[s.n]!.lado === q.gana && s.estado === 'fila' && ps[s.n]!.clase !== 'oficial') Object.assign(s, { estado: 'caido', vida: 0 });
      c.m.jugador.cuerpo.salud = 100;
      avanzar(c.m, QUIETO, 0.05);
      const k = momento(c.m.minuto)!;
      if (k.fase === 'desbande' || k.fase === 'despues') {
        assert.equal(animoDe(c.m, k, pierde), 0, q.id);
        assert.ok(animoDe(c.m, k, q.gana) >= 45, q.id);
      }
    }
    const pie = (lado: 0 | 1): number => c.b.gente.filter((s) => ps[s.n]!.lado === lado && s.estado === 'fila').length;
    assert.equal(momento(c.m.minuto)!.fase, 'despues', q.id);
    assert.equal(c.b.gente.filter((s) => ps[s.n]!.lado === pierde && s.estado === 'fila' && ['infante', 'jinete', 'lanza'].includes(ps[s.n]!.clase)).length, 0, `${q.id}: del que pierde no queda nadie formado`);
    assert.ok(pie(q.gana) >= 1, q.id);
  }
});

test('por su cuenta, al final hay caídos de los dos lados y quien se rindió', () => {
  const c = llegar('cerrito', undefined, 4, { x: -430, y: 330 });
  jugar(c, 'quieto');
  const ps = puestosDe(c.q);
  const de = (lado: 0 | 1, ...e: string[]): number => c.b.gente.filter((s) => ps[s.n]!.lado === lado && e.includes(s.estado)).length;
  assert.ok(de(0, 'caido', 'muerto') >= 3 && de(1, 'caido', 'muerto') >= 5, 'cayó gente');
  assert.ok(de(1, 'caido', 'muerto') > de(0, 'caido', 'muerto'));
  assert.ok(de(1, 'rendido') >= 1);
  assert.ok(de(0, 'fila') >= 8);
  assert.ok(utileria(c.m).length > 0);
});

// ---------- La pelea ----------
test('quien juega bien sale vivo casi siempre, y quien no toca nada en la línea, no', () => {
  const vive = { pie: 0, lanza: 0, quieto: 0 };
  const total = { pie: 0, lanza: 0, quieto: 0 };
  for (const q of BATALLAS) for (const modo of ['pie', 'lanza', 'quieto'] as const) for (const semilla of [1, 2]) {
    const lado = (q.lados[0] === 'ingles' ? 1 : q.lados[1] === 'ingles' ? 0 : semilla % 2) as 0 | 1;
    const c = entrarCon(q.id, lado, modo === 'lanza' ? 'lanza' : 'pie', semilla);
    const dado = { semilla };
    // Quien no toca nada, en el medio.
    if (modo === 'quieto') ponerEn(c.m, { x: q.pos.x + (lado ? 60 : -60), y: q.pos.y });
    jugar(c, modo, () => azar(dado));
    total[modo]++;
    if (!c.m.muerte) vive[modo]++;
  }
  assert.ok(vive.pie >= total.pie * 0.7, `a pie: ${vive.pie} de ${total.pie}`);
  assert.ok(vive.lanza >= total.lanza * 0.6, `con lanza: ${vive.lanza} de ${total.lanza}`);
  assert.ok(vive.quieto <= total.quieto * 0.3, `sin tocar nada: ${vive.quieto} de ${total.quieto}`);
});

test('el golpe se ve venir, se ataja, y quien pegó queda abierto', () => {
  const c = entrarCon('cerrito', 0, 'pie');
  aLas(c.m, 10);
  avanzar(c.m, QUIETO, 0.05);
  const s = enemigoDe(c);
  solos(c, s);
  ponerEn(c.m, { x: s.pos.x - 20, y: s.pos.y });
  s.pos = { x: c.m.jugador.pos.x + 20, y: c.m.jugador.pos.y };
  let espera = 0;
  while (rotulo(c.m) !== 'Atajar con el poncho' && espera++ < 200) { s.estado = 'fila'; Object.assign(cabeza(s), { modo: cabeza(s).modo === 'apunta' ? 'avanza' : cabeza(s).modo }); avanzar(c.m, QUIETO, 0.05); }
  assert.ok(espera < 200, 'amaga');
  assert.ok(cabeza(s).aviso > CUERPO_A_CUERPO.aviso - 0.15, 'con tiempo de sobra');
  const antes = c.m.jugador.cuerpo.salud;
  tocar(c.m);
  assert.ok(cabeza(s).abierto > 0.5);
  assert.equal(rotulo(c.m), 'Tirar una puñalada');
  correr(c.m, 0.8);
  assert.ok(c.m.jugador.cuerpo.salud > antes - 1, 'no le entró');
});

test('la bala de cañón avisa dónde cae y da tiempo de correrse', () => {
  const c = entrarCon('cerrito', 0, 'pie');
  aLas(c.m, 8.2);
  solos(c);
  // Puede haber dos balas en el aire: a cada una que pega le toca su propio grito.
  const gritos: number[] = [];
  const pegaron: number[] = [];
  for (let i = 0; i < 700; i++) {
    c.m.jugador.cuerpo.salud = 100;
    const t = i * 0.05;
    if (momento(c.m.minuto)?.fase !== 'frente') break;
    for (const a of avanzar(c.m, QUIETO, 0.05)) {
      if (a.tipo === 'grito' && a.texto === charla.GRITOS.bala) gritos.push(t);
      if (a.tipo === 'cartel' && a.texto.startsWith('La bala picó')) pegaron.push(t);
    }
  }
  assert.ok(pegaron.length, 'sin moverse, alguna pega');
  for (const t of pegaron) assert.ok(gritos.some((g) => Math.abs(t - g - CANON.aviso) <= 0.1), `la de los ${t} s no avisó a tiempo`);
});

test('a caballo la lanza pega por lo rápido, y el que ibas a encontrar termina a pie o en el suelo', () => {
  const golpe = (galope: boolean): number => {
    const c = entrarCon('sarandi', 0, 'lanza');
    aLas(c.m, 10.6);
    avanzar(c.m, QUIETO, 0.05);
    const s = enemigoDe(c, 'jinete');
    solos(c, s);
    ponerEn(c.m, { x: c.q.pos.x - 220, y: c.q.pos.y });
    for (let i = 0; i < 80 && s.vida === 100; i++) {
      Object.assign(s, { pos: { x: c.q.pos.x + 60, y: c.q.pos.y }, estado: 'fila' });
      Object.assign(cabeza(s), { modo: 'vuelve', espera: 9 });
      avanzar(c.m, { dir: { x: 1, y: 0 }, accion: i > 5, agachado: galope }, 0.05);
    }
    assert.ok(s.vida < 100, 'le pegó');
    assert.ok(s.aPie || s.estado !== 'fila');
    return 100 - s.vida;
  };
  assert.ok(golpe(true) > golpe(false) + 8);
});

test('frenado a caballo entre varios, te bajan, y antes lo gritan', () => {
  const c = entrarCon('sarandi', 0, 'lanza');
  aLas(c.m, 10.6);
  avanzar(c.m, QUIETO, 0.05);
  const van = c.b.gente.filter((s) => s.estado === 'fila' && puestosDe(c.q)[s.n]!.lado === 1 && puestosDe(c.q)[s.n]!.clase === 'jinete').slice(0, 3);
  solos(c, ...van);
  const avisos: Aviso[] = [];
  let t = 0;
  for (; t < 5 && c.m.caballos.some((k) => k.estado === 'montado'); t += 0.05) {
    c.m.jugador.cuerpo.salud = 100;
    van.forEach((s, i) => { s.pos = { x: c.m.jugador.pos.x + 24 * (i - 1) + 6, y: c.m.jugador.pos.y + 16 }; Object.assign(cabeza(s), { modo: 'vuelve', espera: 9 }); });
    avisos.push(...avanzar(c.m, QUIETO, 0.05));
  }
  assert.ok(t > 2 && t < 3, `${t} s`);
  assert.ok(avisos.some((a) => a.tipo === 'grito' && a.texto.match(/^¡B[aá]jen/) !== null));
  assert.ok(textos(avisos).includes('Te bajaron del caballo.'));
  assert.equal(c.m.caballos.filter((k) => k.dueno === 'mio').length, 1, 'el caballo sigue siendo tuyo');
});

test('se puede morir de una lanza o de metralla, y queda dicho', () => {
  for (const causa of ['lanza', 'metralla'] as const) {
    const m = nuevo(2);
    danar(m, 200, causa);
    assert.equal(m.muerte?.causa, causa);
    entra(armar(m, { tipo: 'muerte' }));
  }
  const m = nuevo(2);
  danar(m, 40, 'lanza');
  assert.ok(m.salud.herida, 'la herida queda abierta');
});

test('mirando de lejos no te tocan', () => {
  const c = llegar('ituzaingo', undefined, 6, { x: -40, y: 330 });
  jugar(c, 'quieto');
  assert.ok(c.m.jugador.cuerpo.salud > 90);
  assert.equal(c.m.guerra.hechas[0]!.como, 'miro');
  assert.deepEqual(c.m.guerra.merito, meritoCero());
});

// ---------- Los heridos y los caballos ----------
test('a un caído se lo venda, se lo lleva a la rastra y se lo sube a la carreta', () => {
  const c = entrarCon('piedras', 1, 'heridos');
  aLas(c.m, 13);
  avanzar(c.m, QUIETO, 0.05);
  const s = c.b.gente.find((k) => puestosDe(c.q)[k.n]!.lado === 1 && puestosDe(c.q)[k.n]!.clase === 'lanza')!;
  solos(c, s);
  Object.assign(s, { estado: 'caido', vida: 0, aPie: true, atendido: false });
  ponerEn(c.m, { x: s.pos.x + 8, y: s.pos.y });
  assert.equal(rotulo(c.m), 'Vendarlo y darle agua');
  correr(c.m, 1.8, APRETAR);
  avanzar(c.m, QUIETO, 0.05);
  assert.equal(c.b.hizo.vendas, 1);
  assert.equal(rotulo(c.m), 'Llevarlo a la rastra');
  tocar(c.m);
  assert.equal(c.b.carga, s.n);
  assert.equal(rotulo(c.m), 'Dejarlo acá');
  const en = carreta(c.q, 1);
  const antes = { ...c.m.jugador.pos };
  correr(c.m, 1, { ...QUIETO, dir: { x: 1, y: 0 } });
  assert.ok(c.m.jugador.pos.x - antes.x < 52, 'va más despacio');
  assert.ok(lejosDe(s.pos, c.m.jugador.pos) < 20, 'viene con vos');
  ponerEn(c.m, { x: en.x + 4, y: en.y + 14 });
  avanzar(c.m, QUIETO, 0.05);
  assert.equal(rotulo(c.m), 'Subirlo a la carreta');
  tocar(c.m);
  assert.equal(c.b.hizo.salvo, 1);
  assert.equal(s.estado, 'fuera');
});

test('la caballada: se calma, se da un caballo y se espanta a los que vienen', () => {
  const c = entrarCon('rincon', 1, 'caballada');
  aLas(c.m, 9.4);
  const en = manada(c.q, 1);
  ponerEn(c.m, { x: en.x, y: en.y + 22 });
  avanzar(c.m, QUIETO, 0.05);
  const r = rato(c.m);
  r.susto = 70;
  assert.equal(rotulo(c.m), 'Hablarles a los caballos');
  correr(c.m, 1.5, APRETAR);
  avanzar(c.m, QUIETO, 0.05);
  assert.ok(r.susto < 15);
  assert.equal(c.b.hizo.calma, 1);
  const avisos: Aviso[] = [];
  for (let i = 0; i < 1400 && !(c.b.hizo.espanto && c.b.hizo.remonta); i++) {
    c.m.jugador.cuerpo.salud = 100;
    r.susto = 0;
    const dice = rotulo(c.m);
    avisos.push(...avanzar(c.m, dice === 'Revolear el poncho' || dice === 'Darle un caballo' ? (i % 2 ? APRETAR : QUIETO) : QUIETO, 0.05));
    const pide = c.b.gente.find((s) => cabeza(s).modo === 'pide');
    if (pide && lejosDe(pide.pos, c.m.jugador.pos) > 30 && cabeza(pide).anda === 0) ponerEn(c.m, { x: pide.pos.x + 10, y: pide.pos.y });
    const viene = c.b.gente.find((s) => cabeza(s).modo === 'manada' && lejosDe(s.pos, en) < 80);
    if (viene) ponerEn(c.m, { x: viene.pos.x + 14, y: viene.pos.y });
  }
  assert.ok(c.b.hizo.espanto >= 1, 'espantó');
  assert.ok(c.b.hizo.remonta >= 1, 'dio caballo');
  assert.ok(avisos.some((a) => a.tipo === 'grito' && a.texto === charla.GRITOS.manada));
  // Si nadie los cuida, se van.
  r.susto = 99.9;
  const dichos = textos(correr(c.m, 1));
  assert.ok(dichos.some((t) => t.startsWith('La caballada se fue')) || momento(c.m.minuto)!.fase === 'desbande');
});

test('después quedan caballos sin jinete, y se agarran sin robar', () => {
  const c = entrarCon('sarandi', 0, 'pie');
  aLas(c.m, 14.2);
  avanzar(c.m, QUIETO, 0.05);
  const k = c.m.caballos.find((q) => q.id < -1e9)!;
  assert.ok(k);
  solos(c);
  ponerEn(c.m, { x: k.pos.x + 6, y: k.pos.y + 6 });
  assert.equal(rotulo(c.m), 'Agarrar las riendas');
  tocar(c.m);
  assert.equal(k.dueno, 'mio');
  assert.equal(k.robado, false);
  assert.equal(c.b.sueltos, 2);
  const otro = deTexto(aTexto(c.m)!)!;
  assert.equal(otro.caballos.filter((q) => q.dueno === 'mio').length, 1);
});

// ---------- Tu gente ----------
test('quien odia a ese bando no entra, y quien entra puede caer, y se lo saca de ahí', () => {
  const c = llegar('catalan');
  c.m.companeros.push(companero(charrua, c.m.jugador.pos));
  assert.ok(presentar(c, 1, 'pie'), 'con los portugueses');
  assert.deepEqual(c.b.noVan, [charrua]);
  const d = llegar('catalan');
  d.m.companeros.push(companero(charrua, d.m.jugador.pos));
  assert.ok(presentar(d, 0, 'pie'));
  assert.deepEqual(d.b.noVan, []);
  solos(d);
  const quien = d.m.companeros[0]!;
  quien.herido = Math.floor(d.m.minuto) + 4000;
  quien.pos = null;
  d.b.tuyos.push({ id: charrua, pos: { ...d.m.jugador.pos }, cargado: false });
  aLas(d.m, 7);
  avanzar(d.m, QUIETO, 0.05);
  assert.equal(quien.pos, null, 'no reaparece de pie');
  assert.ok(figurantes(d.m).some((f) => f.id === `guerra:tuyo:${charrua}` && f.postura === 'acostado'));
  assert.ok(rotulo(d.m).startsWith('Levantar a '));
  correr(d.m, 1.8, APRETAR);
  avanzar(d.m, QUIETO, 0.05);
  assert.ok(d.b.tuyos[0]!.cargado);
  const en = carreta(d.q, 0);
  ponerEn(d.m, { x: en.x + 4, y: en.y + 14 });
  avanzar(d.m, QUIETO, 0.05);
  tocar(d.m);
  assert.equal(d.b.tuyos.length, 0);
  assert.ok(quien.lealtad > 60);
});

test('al compañero que se deja en el suelo le puede costar la vida, y si vuelve, no lo olvida', () => {
  const fines = new Set<string>();
  for (let semilla = 1; semilla <= 12; semilla++) {
    const c = llegar('catalan', undefined, semilla);
    c.m.companeros.push(companero(charrua, c.m.jugador.pos));
    presentar(c, 0, 'pie');
    const quien = c.m.companeros[0]!;
    quien.pos = null;
    c.b.tuyos.push({ id: charrua, pos: { ...c.q.pos }, cargado: false });
    aLas(c.m, 8);
    ponerEn(c.m, { x: c.q.pos.x - 850, y: c.q.pos.y });
    correr(c.m, 0.2);
    assert.equal(c.b.tuyos.length, 0);
    fines.add(quien.hace === 'falta' ? 'murio' : 'volvio');
    if (quien.hace !== 'falta') assert.ok(quien.lealtad < 40);
  }
  assert.deepEqual([...fines].sort(), ['murio', 'volvio']);
});

// ---------- Rendidos, huir y caer preso ----------
test('a un rendido se lo perdona o no, y lo ven los dos lados', () => {
  const con = (que: string): { m: Mundo; s: Soldado; fama: number; trato: number; ok: boolean } => {
    const c = entrarCon('piedras', 1, 'pie');
    aLas(c.m, 16.5);
    avanzar(c.m, QUIETO, 0.05);
    const s = enemigoDe(c) ?? c.b.gente.find((k) => puestosDe(c.q)[k.n]!.lado === 0 && puestosDe(c.q)[k.n]!.clase === 'infante')!;
    solos(c, s);
    Object.assign(s, { estado: 'rendido', atendido: false, aPie: true });
    ponerEn(c.m, { x: s.pos.x + 14, y: s.pos.y });
    const a = accionPosible(c.m);
    assert.ok(a?.tipo === 'verCampana' && a.vista === 'rendido');
    entra(armar(c.m, vista(c.m, 'rendido', a.dato)));
    contesta(c.m, vista(c.m, 'rendido', a.dato));
    contesta(c.m, vista(c.m, 'rematar', a.dato));
    const fama = c.m.fama;
    const trato = c.m.bandos.trato.realista;
    const ok = pedir(c.m, { tipo: 'campana', de: 'guerra', que: 'rendido', dato: `${s.n}:${que}` });
    assert.equal(pedir(c.m, { tipo: 'campana', de: 'guerra', que: 'rendido', dato: `${s.n}:${que}` }), false, 'una sola vez');
    return { m: c.m, s, fama: c.m.fama - fama, trato: c.m.bandos.trato.realista - trato, ok };
  };
  const bien = con('perdonar');
  assert.ok(bien.ok && bien.fama > 0 && bien.trato > 0 && bien.s.estado === 'rendido');
  assert.equal(con('soltar').s.estado, 'corre');
  const mal = con('rematar');
  assert.ok(mal.fama <= -10 && mal.trato < 0 && mal.s.estado === 'muerto');
  assert.ok(mal.m.bandos.trato.artiguista < bien.m.bandos.trato.artiguista);
  assert.equal(con('bailar').ok, false);
});

test('irse se puede siempre: al enganchado le cuesta, y en lo peor es deserción', () => {
  const irse = (hora: number): Mundo => {
    const c = llegar('piedras', undefined, 7, { x: 300, y: 10 });
    meter(c.m, 'artiguista', 6);
    assert.ok(presentar(c, 1, 'pie'));
    sumarMerito(c.m, 'artiguista', 20);
    aLas(c.m, hora);
    ponerEn(c.m, { x: c.q.pos.x + 850, y: c.q.pos.y });
    correr(c.m, 0.2);
    assert.equal(c.m.guerra.hechas[0]!.como, 'huyo');
    return c.m;
  };
  const antes = irse(12);
  assert.equal(antes.tropa.enganche?.faltas, 1);
  const peor = irse(14);
  assert.equal(peor.tropa.enganche, null);
  assert.ok(peor.guerra.merito.artiguista < antes.guerra.merito.artiguista);
  // Con la línea quebrada, salir no es huir.
  const c = entrarCon('piedras', 0, 'pie');
  aLas(c.m, 16.5);
  ponerEn(c.m, { x: c.q.pos.x - 850, y: c.q.pos.y });
  correr(c.m, 0.2);
  assert.equal(c.m.guerra.hechas[0]!.como, 'firme');
});

function preso(semilla = 7): Mundo {
  const c = entrarCon('indiaMuerta', 0, 'pie', semilla);
  aLas(c.m, 14.4);
  avanzar(c.m, QUIETO, 0.05);
  caerPreso(c.m, momento(c.m.minuto)!, 0);
  avanzar(c.m, QUIETO, 0);
  return c.m;
}
test('si se pierde y te alcanzan, te gritan antes, y se puede correr o levantar las manos', () => {
  const c = entrarCon('indiaMuerta', 0, 'pie');
  aLas(c.m, 14.4);
  avanzar(c.m, QUIETO, 0.05);
  const s = c.b.gente.find((k) => puestosDe(c.q)[k.n]!.lado === 1 && k.estado === 'fila' && puestosDe(c.q)[k.n]!.clase === 'jinete')!;
  solos(c, s);
  s.pos = { x: c.m.jugador.pos.x + 30, y: c.m.jugador.pos.y };
  const copia = structuredClone(c.m);
  const avisos = correr(c.m, 1);
  assert.ok(avisos.some((a) => a.tipo === 'grito' && a.texto === charla.GRITOS.rendite.portugues));
  assert.equal(rotulo(c.m), 'Levantar las manos');
  assert.equal(c.m.guerra.preso, null);
  tocar(c.m);
  assert.ok(c.m.guerra.preso);
  // Sin tocar nada, igual, pero más tarde.
  correr(copia, RENDITE.segundos - 0.4);
  assert.equal(copia.guerra.preso, null);
  correr(copia, 1.5);
  assert.ok(copia.guerra.preso);
});

test('preso no se camina ni se muere de hambre, y al cumplir te largan', () => {
  const m = preso();
  assert.ok(!tiene(m, 'facon') && !tiene(m, 'lanza'));
  assert.equal(m.guerra.batalla, null);
  const antes = { ...m.jugador.pos };
  correr(m, 1, { dir: { x: 1, y: 0 }, accion: true, agachado: false });
  assert.deepEqual(m.jugador.pos, antes);
  assert.equal(accionPosible(m)?.tipo, 'verCampana');
  const e = vista(m, 'preso');
  entra(armar(m, e));
  contesta(m, e);
  assert.ok(figurantes(m).length >= 3);
  const hasta = m.guerra.preso!.hasta;
  assert.ok(pedir(m, { tipo: 'campana', de: 'guerra', que: 'esperar' }));
  assert.equal(m.muerte, null);
  assert.equal(m.guerra.preso, null);
  assert.ok(m.minuto >= hasta - 61 && m.jugador.cuerpo.salud > 5);
  entra(armar(m, e));
});

test('de noche se puede escapar, una vez por noche, y no siempre sale', () => {
  let salio = 0;
  let no = 0;
  for (let semilla = 1; semilla <= 16; semilla++) {
    const m = preso(semilla);
    m.semilla = semilla * 99991;
    assert.equal(pedir(m, { tipo: 'campana', de: 'guerra', que: 'fugarse' }), false, 'de día no');
    assert.ok(pedir(m, { tipo: 'campana', de: 'guerra', que: 'noche' }));
    assert.ok(chanceFuga(m) > 0.3 && chanceFuga(m) <= PRESO.fuga.tope);
    const pos = { ...m.jugador.pos };
    assert.ok(pedir(m, { tipo: 'campana', de: 'guerra', que: 'fugarse' }));
    if (!m.guerra.preso) { salio++; assert.ok(lejosDe(pos, m.jugador.pos) > 400); continue; }
    no++;
    assert.equal(pedir(m, { tipo: 'campana', de: 'guerra', que: 'fugarse' }), false, 'dos veces no');
    assert.ok(!m.muerte);
  }
  assert.ok(salio >= 3 && no >= 3, `${salio} y ${no}`);
});

test('servirles a la fuerza te saca antes, y los tuyos no preguntan', () => {
  const m = preso();
  m.bandos.mio = { cual: 'artiguista', desde: 0, nombre: '', divisa: 0 };
  const trato = m.bandos.trato.artiguista;
  assert.ok(pedir(m, { tipo: 'campana', de: 'guerra', que: 'servir' }));
  assert.equal(m.guerra.preso, null);
  assert.ok(m.bandos.trato.artiguista < trato);
  assert.ok(m.guerra.merito.portugues > 0);
});

// ---------- Grados ----------
test('el grado pide mérito y saber mandar, suma lugar en tu gente y se pierde', () => {
  const m = nuevo(1);
  m.bandos.mio = { cual: 'artiguista', desde: 0, nombre: '', divisa: 0 };
  sumarMerito(m, 'artiguista', GRADO.pide[0]!);
  assert.equal(gradoDe(m, 'artiguista'), 1);
  sumarMerito(m, 'artiguista', 200);
  assert.equal(gradoDe(m, 'artiguista'), 1, 'sin palabra no se manda');
  const antes = cupoDeGente(m);
  m.yo.sabe.palabra = 60;
  assert.equal(gradoDe(m, 'artiguista'), 4);
  assert.equal(cupoPorGrado(m), 3);
  assert.equal(cupoDeGente(m), antes + 3);
  sumarMerito(m, 'artiguista', -140);
  assert.equal(gradoDe(m, 'artiguista'), 0);
  sumarMerito(m, 'artiguista', Number.NaN);
  assert.ok(Number.isFinite(m.guerra.merito.artiguista));
  sumarMerito(m, 'propio', 40);
  assert.equal(gradoDe(m, 'propio'), 2);
});

test('estar hasta el final cuenta, y las cuatro maneras valen parecido', () => {
  const cuanto = (papel: (typeof PAPELES)[number]): number => {
    const c = entrarCon('sarandi', 0, papel);
    c.b.hizo[({ lanza: 'derribos', pie: 'derribos', caballada: 'espanto', heridos: 'salvo' } as const)[papel]] = 30;
    aLas(c.m, 13.9);
    ponerEn(c.m, { x: c.q.pos.x - 400, y: c.q.pos.y + 200 });
    avanzar(c.m, QUIETO, 0.05);
    aLas(c.m, 14.1);
    avanzar(c.m, QUIETO, 0.05);
    assert.equal(c.m.guerra.hechas[0]!.como, 'firme');
    return c.m.guerra.merito.artiguista;
  };
  const m = PAPELES.map(cuanto);
  assert.ok(m.every((v) => v === MERITO.firme + MERITO.gana + MERITO.tope), m.join());
});

// ---------- Las armas ----------
test('la lanza se hace con vara y facón, y las boleadoras con cuero seco o se compran', () => {
  const m = nuevo(1);
  const hacer = (que: 'lanza' | 'boleadoras'): boolean => pedir(m, { tipo: 'fabricar', que });
  assert.equal(hacer('lanza'), false);
  dar(m, 'vara', 2);
  assert.ok(hacer('lanza') && tiene(m, 'lanza'));
  assert.equal(m.jugador.bolsa.find((b) => b.articulo === 'vara')!.cantidad, 1);
  dar(m, 'cueroSeco', 1);
  dar(m, 'piedra', 3);
  assert.ok(hacer('boleadoras') && tiene(m, 'boleadoras') && !tiene(m, 'cueroSeco'));
  m.jugador.bolsa = m.jugador.bolsa.filter((b) => b.articulo !== 'facon' && b.articulo !== 'lanza');
  assert.equal(hacer('lanza'), false, 'sin facón ni piedra no');
  entra(armar(m, { tipo: 'fabricar', mensaje: '' }));
  const v = m.vecinos.find((q) => q.quien === 'pulpero')!;
  m.minuto = 600;
  v.presente = true;
  m.jugador.pos = { x: v.pos.x, y: v.pos.y + 10 };
  m.jugador.plata = 50;
  m.jugador.bolsa = [];
  assert.ok(pedir(m, { tipo: 'comprar', articulo: 'boleadoras' }), textos(avisosDe(m)).join());
  assert.ok(tiene(m, 'boleadoras') && m.jugador.plata < 50);
});

/** Revolea hasta que el rótulo diga que sueltes. */
function bolear(m: Mundo, quieto: () => void): Aviso[] {
  const avisos = avanzar(m, { ...APRETAR, agachado: true }, 0.05);
  for (let i = 0; i < 60 && rotulo(m) !== '¡Soltá ahora!'; i++) { quieto(); avisos.push(...avanzar(m, { ...APRETAR, agachado: true }, 0.05)); }
  quieto();
  avisos.push(...avanzar(m, { ...QUIETO, agachado: true }, 0.05));
  return avisos;
}
test('las boleadoras sirven para ñandúes, para baguales y para bajar a un jinete', () => {
  const m = nuevo(1);
  despejar(m);
  m.jugador.pos = { x: 6000, y: 3000 };
  dar(m, 'boleadoras', 1);
  avanzar(m, QUIETO, 0.05);
  m.vacas = [];
  m.caballos = [];
  const pos = { x: m.jugador.pos.x + 110, y: m.jugador.pos.y };
  m.bichos = [{ id: -77, clase: 'nandu', pos: { ...pos }, espejo: false, paso: 0, corre: false }];
  avanzar(m, { ...QUIETO, agachado: true }, 0.05);
  assert.equal(rotulo(m), 'Revolear las boleadoras');
  const uno = bolear(m, () => { const b = m.bichos.find((q) => q.id === -77); if (b) b.pos = { ...pos }; });
  assert.ok(textos(uno).some((t) => t.startsWith('Boleaste un ñandú')), textos(uno).join(' | '));
  assert.ok(m.bichos.some((b) => b.id === -77 && b.estado === 'caido') && m.tomados.some((t) => t.id === -77));

  // Un bagual, y arriba a domarlo.
  m.bichos = [];
  if (!tiene(m, 'boleadoras')) dar(m, 'boleadoras', 1);
  m.jugador.bolsa = m.jugador.bolsa.filter((b) => b.articulo !== 'lazo');
  const c = sumarCaballo(m, { pos, semilla: 0.4 })!;
  Object.assign(c, { dueno: 'nadie', estado: 'suelto', pos: { ...pos }, casa: { ...pos }, mansedumbre: 0 });
  const dos = bolear(m, () => { Object.assign(c, { pos: { ...pos }, estado: 'suelto' }); });
  assert.ok(textos(dos).some((t) => t.startsWith('Boleado.')), textos(dos).join(' | '));
  const donde = { ...c.pos };
  correr(m, 2);
  assert.deepEqual(c.pos, donde, 'no se mueve');
  m.jugador.pos = { x: c.pos.x + 10, y: c.pos.y + 6 };
  avanzar(m, QUIETO, 0.05);
  assert.equal(accionPosible(m)?.tipo, 'montar');

  const f = entrarCon('sarandi', 0, 'pie');
  f.m.jugador.bolsa = f.m.jugador.bolsa.filter((b) => b.articulo !== 'lanza');
  dar(f.m, 'boleadoras', 1);
  aLas(f.m, 10.6);
  avanzar(f.m, QUIETO, 0.05);
  const s = enemigoDe(f, 'jinete');
  solos(f, s);
  const fijo = (): void => { s.pos = { x: f.m.jugador.pos.x + 120, y: f.m.jugador.pos.y }; Object.assign(cabeza(s), { modo: 'vuelve', espera: 9 }); };
  fijo();
  bolear(f.m, fijo);
  assert.ok(s.aPie && cabeza(s).aturdido > 1);
});

test('sin boleadoras o de pie y a pie, el botón hace lo de siempre', () => {
  const m = nuevo(1);
  m.bichos = [{ id: -77, clase: 'nandu', pos: { x: m.jugador.pos.x + 80, y: m.jugador.pos.y }, espejo: false, paso: 0, corre: false }];
  m.jugador.agachado = true;
  assert.equal(accionGuerra(m), null);
  dar(m, 'boleadoras', 1);
  assert.ok(accionGuerra(m));
  m.jugador.agachado = false;
  assert.equal(accionGuerra(m), null);
});

// ---------- Guardar ----------
test('guardar en medio de la pelea y volver no pierde lo hecho', () => {
  const c = entrarCon('ituzaingo', 0, 'heridos');
  aLas(c.m, 10);
  correr(c.m, 1);
  c.b.hizo.vendas = 4;
  const s = c.b.gente.find((k) => k.estado === 'fila')!;
  Object.assign(s, { estado: 'caido', vida: 0, atendido: true, aPie: true });
  c.b.carga = s.n;
  sumarMerito(c.m, 'porteno', 14);
  const otro = deTexto(aTexto(c.m)!)!;
  assert.deepEqual(otro.guerra.merito, c.m.guerra.merito);
  const b = otro.guerra.batalla!;
  assert.equal(b.papel, 'heridos');
  assert.equal(b.lado, 0);
  assert.deepEqual(b.hizo, c.b.hizo);
  assert.equal(b.carga, s.n);
  assert.deepEqual(b.gente.map((k) => k.estado), c.b.gente.map((k) => k.estado));
  avanzar(otro, QUIETO, 0.05);
  assert.equal(otro.guerra.batalla!.hizo.vendas, 4);
  assert.ok(enBatalla(otro));
  const p = deTexto(aTexto(preso())!)!;
  assert.ok(p.guerra.preso && !p.guerra.batalla);
});

test('lo guardado roto se arregla solo, y la partida vieja abre igual', () => {
  const c = entrarCon('cerrito', 0, 'pie');
  aLas(c.m, 10);
  correr(c.m, 0.5);
  const base = JSON.parse(aTexto(c.m)!) as Record<string, unknown>;
  const { guerra: _, ...vieja } = base;
  const v = deTexto(JSON.stringify(vieja))!;
  assert.deepEqual(v.guerra, { version: 1, merito: meritoCero(), hechas: [], batalla: null, preso: null });
  const b = { ...(base.guerra as { batalla: object }).batalla };
  const mugre: unknown[] = [
    null, 7, 'x', [], { merito: 'mucho', hechas: 3, batalla: [], preso: 1 }, { merito: { artiguista: 1e9, realista: -4, porteno: null, __proto__: { propio: 9 } } },
    { hechas: Array.from({ length: 500 }, () => ({ id: 'cerrito', lado: 9, como: 'volando' })) }, { batalla: { ...b, id: 'waterloo' } }, { batalla: { ...b, id: 'piedras' } },
    { batalla: { ...b, gente: [{ n: -1 }, { n: 1e9, pos: { x: 1, y: 1 } }, { n: 2, pos: { x: 'a' } }, { n: 3, pos: { x: 1e300, y: 0 }, estado: 'zombi', vida: 1 }, null] } },
    { batalla: { ...b, lado: 4, papel: 'general', carga: 3, tuyos: [{ id: 'nadie:1', pos: { x: 1, y: 1 }, cargado: true }], noVan: [{}, 'x'], hizo: { derribos: 1e9, vendas: -3 }, sueltos: 900 } },
    { batalla: { ...b, papel: null } }, { preso: { bando: 'marciano', pos: { x: 1, y: 1 }, desde: 1, hasta: 2 } }, { preso: { bando: 'realista', pos: { x: 100, y: 100 }, desde: 1, hasta: 1e12, fuga: 'a', charlas: -9 } },
  ];
  for (const guerra of mugre) {
    const m = deTexto(JSON.stringify({ ...base, guerra }));
    assert.ok(m, JSON.stringify(guerra)?.slice(0, 80));
    correr(m, 0.5);
    const g = m.guerra;
    assert.ok(Object.values(g.merito).every((n) => n >= 0 && n <= GRADO.tope));
    assert.ok(g.hechas.length <= BATALLAS.length);
    if (g.batalla) {
      assert.equal(g.batalla.id, 'cerrito');
      assert.ok(g.batalla.gente.every((s) => Number.isFinite(s.pos.x) && Math.abs(s.pos.x - c.q.pos.x) < 1300));
      assert.equal(g.batalla.papel === null, g.batalla.lado === null);
      assert.equal(g.batalla.tuyos.length, 0);
      assert.ok(g.batalla.sueltos <= 3 && g.batalla.hizo.derribos <= 99);
    }
    if (g.preso) assert.ok(g.preso.hasta - g.preso.desde <= PRESO.tope * 1440);
    entra(armar(m, vista(m, 'preso')));
  }
});

test('quien llega tarde encuentra el campo como estaría', () => {
  for (const q of BATALLAS) {
    const k = momento(minutoDelMes(q.mes) + (q.termina + 0.5) * 60)!;
    const g = armarGente(k);
    const ps = puestosDe(q);
    assert.ok(g.some((s) => s.estado === 'caido') && g.some((s) => s.estado === 'muerto'), q.id);
    assert.ok(g.filter((s) => ps[s.n]!.lado === q.gana && s.estado === 'fila').length >= 6, q.id);
    assert.equal(g.filter((s) => ps[s.n]!.lado !== q.gana && s.estado === 'fila' && ps[s.n]!.clase !== 'enfermera').length, 0, q.id);
  }
});

test('quien sigue después de morir empieza sin grado', () => {
  const c = entrarCon('piedras', 1, 'pie');
  sumarMerito(c.m, 'artiguista', 40);
  danar(c.m, 999, 'lanza');
  assert.ok(c.m.muerte);
  const otro = deTexto(aTexto(c.m)!)!;
  assert.equal(otro.guerra.batalla, null);
});

// ---------- Lo que se lee ----------
test('todos los paneles entran, contestan y no quedan mudos', () => {
  for (const q of BATALLAS) for (const h of [q.junta + 0.2, q.termina + 0.2]) {
    const c = llegar(q.id, h, 5);
    for (const p of puestosDe(q).filter((k) => k.voz)) {
      const s = c.b.gente[p.n]!;
      if (s.estado !== 'fila') continue;
      ponerEn(c.m, { x: s.pos.x + 10, y: s.pos.y + 6 });
      const e: Estado = vista(c.m, p.voz === 'oficial' ? 'oficial' : 'voz', String(s.n));
      const panel = armar(c.m, e);
      assert.ok(panel.parrafos[0]!.texto.length > 5 && panel.titulo.length > 2, `${q.id} ${p.voz}`);
      entra(panel);
      contesta(c.m, e);
      for (const o of panel.lista) {
        const r = responder(c.m, e, o.id);
        if (r?.a === 'panel') entra(armar(c.m, r.estado));
      }
    }
  }
});

const PRUEBA_LETRAS = /^[\p{Script=Latin}0-9¿¡!?,.;:()\-—…"' «»]*$/u;
test('los carteles entran en dos renglones de cuarenta y no suponen quién juega', () => {
  const vistos = new Set<string>();
  for (const [i, q] of BATALLAS.entries()) {
    const lado = (q.lados[0] === 'ingles' ? 1 : q.lados[1] === 'ingles' ? 0 : i % 2) as 0 | 1;
    for (const papel of ['pie', 'caballada'] as const) for (const t of textos(jugar(entrarCon(q.id, lado, papel, i + 2), papel === 'pie' ? 'pie' : 'quieto'))) vistos.add(t);
  }
  for (const q of BATALLAS) vistos.add(charla.vistoEn(q.id));
  assert.ok(vistos.size > 15);
  for (const t of vistos) {
    assert.ok(t.length <= 80, `${t.length}: ${t}`);
    assert.match(t, PRUEBA_LETRAS);
    assert.doesNotMatch(t, /\bvos solo\b|cansado vos|quedaste (solo|herido)|\bcompañero\b/);
  }
});

// ---------- Lo que tarda ----------
test('con 48 en el campo, un cuadro lleva menos de cuatro milisegundos', () => {
  const c = entrarCon('ituzaingo', 0, 'pie');
  assert.equal(c.b.gente.length, 48);
  aLas(c.m, 9.5);
  for (let i = 0; i < 100; i++) avanzar(c.m, QUIETO, 0.05);
  const empezo = performance.now();
  const n = 800;
  for (let i = 0; i < n; i++) {
    c.m.jugador.cuerpo.salud = 100;
    c.m.jugador.males = {};
    avanzar(c.m, { dir: { x: i % 80 < 40 ? 1 : -1, y: 0 }, accion: i % 7 === 0, agachado: false }, 0.016);
    accionPosible(c.m);
    figurantes(c.m);
    utileria(c.m);
  }
  const ms = (performance.now() - empezo) / n;
  assert.ok(ms < 4, `${ms.toFixed(2)} ms`);
});
