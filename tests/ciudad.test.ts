import { test } from 'node:test';
import assert from 'node:assert/strict';
import { desdeCharlaCiudad, eligeCiudad } from '../src/escenas/elegir-ciudad.ts';
import { botonesCiudad } from '../src/escenas/paneles-ciudad.ts';
import { armar, type Estado } from '../src/escenas/paneles.ts';
import { accionPosible } from '../src/sim/acciones.ts';
import { accionCiudad, farolPrendido, heredarCiudad, lastreCiudad, puertaCerrada, vestidoDeCiudad } from '../src/sim/ciudad.ts';
import { faltaJoao, precioJoao } from '../src/sim/ciudad-joao.ts';
import { PUERTA_CASA, PUERTA_CUARTO } from '../src/sim/ciudad-techo.ts';
import { prender } from '../src/sim/cabildo.ts';
import { DEPOSITO, PILA, POZO_PLAZA, casaQuePide, fardos, pila } from '../src/sim/ciudad-trabajo.ts';
import { asiento, invitado } from '../src/sim/ciudad-vida.ts';
import { aTexto, deTexto } from '../src/sim/guardado.ts';
import { resguardo } from '../src/sim/lugares.ts';
import { heredar, pedir } from '../src/sim/mundo.ts';
import { CHANGA, COMEDIAS, CUARTO, GUARDIA, JOAO, TRAJE } from '../src/sim/numeros-ciudad.ts';
import { MINUTOS_DIA, fecha } from '../src/sim/tiempo.ts';
import type { Forastero, Mundo, Pedido } from '../src/sim/tipos.ts';
import { FAROLES, MURO_X, PENAS, PORTONES } from '../src/sim/traza.ts';
import { choque } from '../src/sim/vivo.ts';
import { contesta, entra } from './paneles-util.ts';
import { QUIETO, correr, despejar, nuevo, poner, tocar } from './util.ts';

const PORTON = PORTONES[0]!;
const MEDIO = (PORTON.y0 + PORTON.y1) / 2;
const AFUERA = { x: MURO_X + 30, y: MEDIO };
const ADENTRO = { x: MURO_X - 30, y: MEDIO };

/** Un mundo a una hora dada, parado donde se diga. */
function en(x: number, y: number, hora = 10, mes = 2): Mundo {
  const m = nuevo();
  m.minuto = (12 * 1 + mes - 2) * MINUTOS_DIA + hora * 60;
  if (mes < 2) m.minuto += 12 * MINUTOS_DIA;
  despejar(m);
  poner(m, { x, y });
  correr(m, 0.1);
  return m;
}
const persona = (m: Mundo, oficio: Forastero['oficio'], p = m.jugador.pos): Forastero => {
  const g: Forastero = { quien: `intramuros:${oficio}`, sitio: 'intramuros', oficio, nombre: 'Alguien', aspecto: m.aspecto, pos: { x: p.x + 10, y: p.y }, mirada: { vista: 'frente', espejo: false, paso: 0 } };
  m.gente.push(g);
  return g;
};
const ciudad = (m: Mundo, que: string, dato?: string | number): boolean => pedir(m, { tipo: 'ciudad', que, ...(dato === undefined ? {} : { dato }) } as Pedido);
/** Parado junto a alguien de ese oficio, lejos de todo lugar. */
function ante(oficio: Forastero['oficio'], hora = 10, mes = 2): Mundo {
  const m = en(8700, 37240, hora, mes);
  m.gente = [];
  persona(m, oficio);
  return m;
}
/** Pide algo a la persona, sin que el pueblo se rearme en el medio. */
const con = (m: Mundo, oficio: Forastero['oficio'], que: string, dato?: string | number): boolean => {
  m.gente = [];
  persona(m, oficio);
  return ciudad(m, que, dato);
};
const caminar = (m: Mundo, dx: number, segundos: number, dy = 0) => correr(m, segundos, { ...QUIETO, dir: { x: dx, y: dy } });

test('de día, sin papeles, el portón frena al que viene de afuera y deja salir', () => {
  const m = en(AFUERA.x, AFUERA.y);
  assert.equal(accionCiudad(m)?.tipo, 'verGuardia');
  assert.equal(puertaCerrada(m, 'sanPedro'), false);
  caminar(m, -1, 3);
  assert.ok(m.jugador.pos.x > MURO_X, 'no entra');
  const s = en(ADENTRO.x, ADENTRO.y);
  assert.equal(accionCiudad(s), null);
  caminar(s, 1, 3);
  assert.ok(s.jugador.pos.x > MURO_X + 12, 'sale');
});

test('de noche está cerrado de los dos lados, y en el hueco no atrapa', () => {
  for (const [desde, dir] of [[AFUERA, -1], [ADENTRO, 1]] as const) {
    const m = en(desde.x, desde.y, 23);
    assert.equal(puertaCerrada(m, 'sanPedro'), true);
    assert.equal(accionCiudad(m)?.tipo, 'verGuardia');
    caminar(m, dir, 3);
    assert.equal(Math.sign(m.jugador.pos.x - MURO_X), -dir);
  }
  // La noche te agarra cruzando.
  const m = en(MURO_X, MEDIO, 20.99);
  correr(m, 2);
  assert.ok(fecha(m).hora >= 21);
  caminar(m, -1, 3);
  assert.ok(m.jugador.pos.x < MURO_X - 12, 'sale del hueco');
});

test('pagar, convencer o vivir adentro abren el paso', () => {
  const m = en(AFUERA.x, AFUERA.y);
  m.jugador.plata = 5;
  assert.equal(ciudad(m, 'pagarPaso'), true);
  assert.equal(m.jugador.plata, 5 - GUARDIA.peaje);
  assert.equal(accionCiudad(m), null);
  caminar(m, -1, 3);
  assert.ok(m.jugador.pos.x < MURO_X - 12);

  const v = en(AFUERA.x, AFUERA.y);
  v.ciudad.casa = true;
  correr(v, 0.1);
  caminar(v, -1, 3);
  assert.ok(v.jugador.pos.x < MURO_X - 12);

  let pasaron = 0;
  for (let i = 1; i <= 40; i++) {
    const q = nuevo(i);
    q.minuto = 600;
    poner(q, AFUERA);
    if (ciudad(q, 'labia')) pasaron++;
    else assert.equal(ciudad(q, 'labia'), false, 'un no vale por todo el día');
  }
  assert.ok(pasaron > 3 && pasaron < 35, `${pasaron}`);
});

test('al muy buscado lo pueden reconocer', () => {
  let reconocidos = 0;
  for (let i = 1; i <= 30; i++) {
    const m = nuevo(i);
    m.minuto = 600;
    poner(m, AFUERA);
    m.buscado = 90;
    m.jugador.plata = 5;
    if (!ciudad(m, 'pagarPaso')) reconocidos++;
  }
  assert.ok(reconocidos > 5);
});

test('las peñas se pueden pasar, y a veces te ven', () => {
  let paso = 0;
  let visto = 0;
  for (let i = 1; i <= 40; i++) {
    const m = nuevo(i);
    m.minuto = 23 * 60;
    despejar(m);
    poner(m, { x: MURO_X + 24, y: PENAS.y0 + 14 });
    correr(m, 0.1, { ...QUIETO, agachado: true });
    correr(m, 3, { ...QUIETO, agachado: true, dir: { x: -1, y: 0 } });
    if (!m.cabildo.preso && m.jugador.pos.x < MURO_X) paso++;
    else visto++;
  }
  assert.ok(paso > 20, `pasaron ${paso}`);
  assert.ok(visto > 0, 'alguna vez te ven');
});

test('los faroles se prenden solos, o uno por uno si sos el farolero', () => {
  const dia = en(8700, 37240, 12);
  assert.equal(farolPrendido(dia, 0), false);
  assert.equal(farolPrendido(en(8700, 37240, 23), 0), true);

  const m = ante('farolero', 20);
  assert.equal(ciudad(m, 'changa'), true);
  assert.equal(farolPrendido(m, 0), false);
  for (let i = 0; i < FAROLES.length; i++) {
    m.gente = [];
    m.clima = 'despejado';
    poner(m, { x: FAROLES[i]!.x, y: FAROLES[i]!.y + 10 });
    assert.deepEqual(accionPosible(m), { tipo: 'changa', rotulo: 'Prender el farol' }, `farol ${i}`);
    tocar(m);
    if (m.ciudad.changa && m.ciudad.changa.hecho === i) tocar(m); // con lluvia va de nuevo
    if (i < FAROLES.length - 1) assert.equal(farolPrendido(m, i), true);
  }
  assert.equal(m.ciudad.changa, null);
  assert.equal(m.jugador.plata, nuevo().jugador.plata + CHANGA.faroles.paga);
  assert.equal(ciudad(m, 'changa'), false);
});

test('cargar bultos y repartir agua: de punta a punta, con el peso encima', () => {
  for (const [oficio, clase] of [['capataz', 'bultos'], ['aguatero', 'agua']] as const) {
    const m = ante(oficio);
    const plata = m.jugador.plata;
    assert.equal(ciudad(m, 'changa'), true);
    for (let i = 0; i < CHANGA[clase].total; i++) {
      m.gente = [];
      poner(m, clase === 'bultos' ? PILA : POZO_PLAZA);
      if (clase === 'agua') m.jugador.pos = { x: POZO_PLAZA.x, y: POZO_PLAZA.y + 14 };
      tocar(m);
      assert.ok(m.ciudad.changa!.lleva, `${clase} ${i}`);
      assert.ok(lastreCiudad(m) < 1);
      m.gente = [];
      poner(m, clase === 'bultos' ? DEPOSITO : casaQuePide(m));
      tocar(m);
    }
    assert.equal(m.ciudad.changa, null);
    assert.equal(m.jugador.plata, plata + CHANGA[clase].paga);
    assert.equal(lastreCiudad(m), 1);
  }
});

test('dejar una changa a medias paga lo hecho, y el plazo la corta', () => {
  const m = ante('capataz');
  ciudad(m, 'changa');
  m.ciudad.changa!.hecho = 3;
  const plata = m.jugador.plata;
  assert.equal(ciudad(m, 'dejarChanga'), true);
  assert.equal(m.jugador.plata, plata + Math.floor(CHANGA.bultos.paga / 2));
  const t = ante('capataz');
  ciudad(t, 'changa');
  t.minuto += CHANGA.bultos.plazo + 1;
  correr(t, 0.1);
  assert.equal(t.ciudad.changa, null);
});

test('el cuarto: se alquila, abriga, guarda, y si no se paga se vende', () => {
  const m = ante('patrona');
  m.jugador.plata = 50;
  assert.equal(ciudad(m, 'alquilar', 1), true);
  assert.equal(m.jugador.plata, 50 - CUARTO.precio);
  assert.equal(ciudad(m, 'alquilar', 99), false);
  m.gente = [];
  poner(m, PUERTA_CUARTO);
  assert.equal(accionCiudad(m)?.tipo, 'verCuarto');
  assert.equal(ciudad(m, 'guardar', 'plata'), true);
  assert.equal(m.ciudad.guardada, 50 - CUARTO.precio);
  const cosas = m.jugador.bolsa.length;
  assert.equal(ciudad(m, 'guardar', 0), true);
  assert.equal(m.ciudad.arcon.length, 1);
  assert.equal(ciudad(m, 'sacar', 0), true);
  assert.equal(m.jugador.bolsa.length, cosas);
  m.jugador.cuerpo.sueno = 20;
  assert.equal(ciudad(m, 'dormir'), true);
  assert.equal(resguardo(m, m.jugador.pos), 1);
  m.jugador.durmiendo = false;
  m.minuto += 3 * MINUTOS_DIA;
  pedir(m, { tipo: 'ciudad', que: 'dormir' } as Pedido);
  assert.equal(m.jugador.durmiendo, false, 'vencido no abriga');
});

test('lo del cuarto vencido se vende después de un mes', () => {
  const m = ante('patrona');
  m.jugador.plata = 30;
  ciudad(m, 'alquilar', 1);
  m.ciudad.guardada = 10;
  m.minuto += 2 * MINUTOS_DIA + 60;
  correr(m, 0.1);
  assert.equal(m.ciudad.cuarto, null);
  assert.equal(m.ciudad.guardada, 0);
});

test('la casa se compra y pasa al heredero con lo guardado', () => {
  const m = ante('escribano');
  m.jugador.plata = 500;
  assert.equal(ciudad(m, 'comprarCasa'), true);
  poner(m, PUERTA_CASA);
  m.gente = [];
  assert.equal(accionCiudad(m)?.tipo, 'verCuarto');
  ciudad(m, 'guardar', 'plata');
  const guardada = m.ciudad.guardada;
  const sigue = structuredClone(m.ciudad);
  const q = nuevo();
  q.ciudad = sigue;
  heredarCiudad(q, true);
  assert.equal(q.ciudad.casa, true);
  assert.equal(q.ciudad.guardada, guardada);
  m.muerte = { motivo: 'sed' } as never;
  heredar(m, 'Juana', m.aspecto);
  assert.equal(m.ciudad.casa, false, 'sin sucesor, todo de nuevo');
  assert.equal(m.ciudad.guardada, 0);
  assert.ok(guardada > 0);
});

test('la barraca paga la pila entera, y las marcas ajenas se notan', () => {
  const m = ante('barraquero');
  m.jugador.bolsa.push({ articulo: 'cuero', cantidad: 2, calidad: 1, nacio: m.minuto }, { articulo: 'cueroMarcado', cantidad: 1, calidad: 1, nacio: m.minuto });
  const p = pila(m);
  assert.equal(p.cueros, 3);
  assert.equal(p.marcados, 1);
  const plata = m.jugador.plata;
  assert.equal(ciudad(m, 'barraca'), true);
  assert.equal(m.jugador.plata, plata + p.paga);
  assert.ok(m.buscado > 0);
  assert.equal(ciudad(m, 'barraca'), false);
});

test('el contrabando: tres fardos como mucho, pesan y se colocan afuera', () => {
  const m = ante('marinero');
  m.jugador.plata = 100;
  for (let i = 0; i < 3; i++) assert.equal(ciudad(m, 'fardo', 'yerba'), true);
  assert.equal(ciudad(m, 'fardo', 'yerba'), false);
  assert.equal(ciudad(m, 'fardo', 'oro'), false);
  assert.ok(lastreCiudad(m) < 1);
  assert.equal(con(m, 'pulpero', 'colocar'), false, 'adentro no');
  m.gente = [{ ...persona(m, 'pulpero'), sitio: 'aduana' as never }];
  const antes = m.jugador.plata;
  assert.equal(ciudad(m, 'colocar'), true);
  assert.ok(m.jugador.plata > antes);
  assert.equal(fardos(m), 0);
});

test('en el portón te pueden revisar los fardos', () => {
  let perdidos = 0;
  for (let i = 1; i <= 30; i++) {
    const m = nuevo(i);
    m.minuto = 600;
    despejar(m);
    poner(m, ADENTRO);
    m.ciudad.fardos = { yerba: 2 };
    correr(m, 0.1);
    caminar(m, 1, 3);
    if (!fardos(m)) perdidos++;
  }
  assert.ok(perdidos > 3 && perdidos < 27, `${perdidos}`);
});

test('la ropa de ciudad se compra, se pone y se saca', () => {
  const m = ante('tendera');
  m.jugador.plata = TRAJE.precio;
  const { prenda, tela } = m.aspecto;
  assert.equal(ciudad(m, 'traje'), true);
  assert.equal(vestidoDeCiudad(m), true);
  assert.ok(m.aspecto.prenda !== prenda || m.aspecto.tela !== tela);
  assert.equal(ciudad(m, 'vestir'), true);
  assert.deepEqual([m.aspecto.prenda, m.aspecto.tela], [prenda, tela]);
  assert.equal(vestidoDeCiudad(m), false);
});

test('en la Casa de Comedias cada quien va donde lo mandan', () => {
  const m = ante('comica', 20);
  m.jugador.plata = 20;
  assert.equal(asiento(m), 'parado');
  m.aspecto = { ...m.aspecto, piel: 4 };
  assert.equal(asiento(m), 'arriba');
  const antes = m.minuto;
  assert.equal(ciudad(m, 'funcion'), true);
  assert.equal(m.jugador.plata, 20 - COMEDIAS.precio.arriba);
  assert.ok(m.minuto >= antes + COMEDIAS.minutos);
  assert.equal(con(m, 'comica', 'funcion'), false);
});

test('los tambores de Reyes: con invitación ganada y en enero', () => {
  const m = ante('aguatero', 12, 0);
  assert.equal(ciudad(m, 'tambores'), false);
  assert.equal(ciudad(m, 'invitacion'), false, 'sin ganársela no');
  m.ciudad.aguas = 3;
  assert.equal(con(m, 'aguatero', 'invitacion'), true);
  assert.ok(invitado(m));
  assert.equal(con(m, 'aguatero', 'tambores'), true);
  assert.equal(con(m, 'aguatero', 'tambores'), false);
});

test('João, comprando: juntar, el precio que sube y lo que él elige', () => {
  const m = ante('lavandera');
  m.jugador.plata = 1000;
  assert.equal(ciudad(m, 'poner', 5), false, 'primero hay que escuchar');
  assert.equal(ciudad(m, 'escuchar'), true);
  assert.equal(ciudad(m, 'poner', faltaJoao(m)), true);
  assert.equal(ciudad(m, 'pagar'), true);
  assert.equal(m.ciudad.joao.fin, null);
  assert.equal(precioJoao(m), JOAO.sube);
  assert.equal(con(m, 'lavandera', 'pagar'), false);
  con(m, 'lavandera', 'poner', faltaJoao(m));
  assert.equal(con(m, 'lavandera', 'pagar'), true);
  assert.equal(m.ciudad.joao.fin, 'compra');
  assert.ok(m.ciudad.joao.destino);
});

test('João, por el juez: el precio baja y don Jaume deja de comprarte', () => {
  let logrado = false;
  for (let i = 1; i <= 8 && !logrado; i++) {
    const m = ante('lavandera');
    m.semilla = i;
    m.jugador.plata = 200;
    ciudad(m, 'escuchar');
    assert.equal(con(m, 'letrado', 'pleito'), true);
    m.minuto += JOAO.pleito;
    con(m, 'lavandera', 'poner', 5);
    m.minuto = Math.floor(m.minuto / MINUTOS_DIA) * MINUTOS_DIA + 20 * 60;
    con(m, 'comica', 'funcion');
    if (!m.ciudad.joao.tasado) continue;
    logrado = true;
    assert.equal(precioJoao(m), JOAO.tasado);
    assert.equal(con(m, 'barraquero', 'barraca'), false);
  }
  assert.ok(logrado);
});

test('João, de noche: te sigue, y o sale al campo o lo agarran', () => {
  const fines = new Set<string>();
  for (let i = 1; i <= 30; i++) {
    const m = nuevo(i);
    m.minuto = 23 * 60;
    despejar(m);
    m.gente = [];
    m.ciudad.joao.sabe = true;
    poner(m, { x: MURO_X - 24, y: PENAS.y0 + 14 });
    persona(m, 'lavandera');
    assert.equal(ciudad(m, 'fuga'), true);
    m.gente = [];
    m.ciudad.joao.huye = true;
    correr(m, 0.2, { ...QUIETO, agachado: true });
    assert.ok(m.gente.some((g) => g.quien === 'joao'), 'viene atrás');
    // Cruza por las piedras y sube al campo, que al este queda el agua.
    correr(m, 1, { ...QUIETO, agachado: true, dir: { x: 1, y: 0 } });
    correr(m, 3, { ...QUIETO, agachado: true, dir: { x: 0.3, y: -1 } });
    correr(m, 8, { ...QUIETO, agachado: true, dir: { x: 1, y: 0 } });
    if (m.ciudad.joao.fin === 'fuga') {
      fines.add('fuga');
      assert.ok(m.buscado > JOAO.buscado - 5);
      assert.ok(!m.gente.some((g) => g.quien === 'joao'));
    } else if (m.ciudad.joao.recargo) fines.add('atrapado');
  }
  assert.deepEqual([...fines].sort(), ['atrapado', 'fuga']);
});

test('guardar y cargar conserva la ciudad, y la basura no entra', () => {
  const m = en(PUERTA_CASA.x, PUERTA_CASA.y);
  Object.assign(m.ciudad, { casa: true, guardada: 12, fardos: { tabaco: 2 }, aguas: 2, pase: m.minuto + 100, cuarto: { hasta: m.minuto + 500 } });
  m.ciudad.arcon = [{ articulo: 'lena', cantidad: 3, calidad: 1, nacio: 0 }];
  m.ciudad.changa = { clase: 'bultos', hecho: 2, total: 6, desde: m.minuto, lleva: true };
  m.ciudad.joao = { ...m.ciudad.joao, sabe: true, junta: 90, puso: 15, quiere: true };
  const texto = aTexto(m)!;
  assert.deepEqual(deTexto(texto)!.ciudad, m.ciudad);

  const d = JSON.parse(texto);
  d.ciudad = { pase: 1e12, cuarto: { hasta: 'x' }, casa: 'sí', arcon: [{ articulo: 'oro', cantidad: 1e9 }], guardada: -4, changa: { clase: 'robar' }, hechas: { agua: 1e9 }, aguas: NaN, fardos: { yerba: 99, tabaco: 99 }, traje: true, deCampo: { prenda: 99 }, joao: { fin: 'otro', destino: 'luna', junta: -1, huye: true } };
  const r = deTexto(JSON.stringify(d))!.ciudad;
  assert.equal(r.pase, 0);
  assert.equal(r.cuarto, null);
  assert.equal(r.casa, false);
  assert.equal(r.arcon.length, 0);
  assert.equal(r.guardada, 0);
  assert.equal(r.changa, null);
  assert.ok((r.fardos.yerba ?? 0) + (r.fardos.tabaco ?? 0) <= 3);
  assert.equal(r.deCampo!.prenda, 0);
  assert.equal(r.joao.fin, null);
  assert.equal(r.joao.destino, null);
  assert.equal(r.joao.huye, false);
  for (const basura of [null, 3, 'x', []]) {
    d.ciudad = basura;
    assert.equal(deTexto(JSON.stringify(d))!.ciudad.casa, false);
  }
});

test('quien se guardó en el hueco del portón de noche no queda trabado', () => {
  const m = en(MURO_X, MEDIO, 23);
  const c = deTexto(aTexto(m)!)!;
  assert.deepEqual(c.jugador.pos, m.jugador.pos);
  assert.equal(choque(c)(c.jugador.pos.x, c.jugador.pos.y), true);
});

test('los paneles entran y ningún botón queda mudo', () => {
  const vistas = ['cuarto', 'guardar', 'sacar', 'alquiler', 'casa', 'bultos', 'agua', 'faroles', 'barraca', 'contrabando', 'colocar', 'tienda', 'comedias', 'joao', 'letrado', 'tambores'];
  const armados: Mundo[] = [];
  const pobre = en(8700, 37240);
  armados.push(pobre);
  const rico = en(8700, 37240, 20, 0);
  rico.jugador.plata = 9999;
  rico.ciudad.casa = true;
  rico.ciudad.traje = true;
  rico.ciudad.aguas = 5;
  rico.ciudad.guardada = 40;
  rico.ciudad.arcon = rico.jugador.bolsa.map((b) => ({ ...b }));
  rico.ciudad.fardos = { yerba: 1, genero: 2 };
  rico.jugador.bolsa.push({ articulo: 'cueroMarcado', cantidad: 4, calidad: 1, nacio: rico.minuto });
  rico.ciudad.joao = { ...rico.ciudad.joao, sabe: true };
  armados.push(rico);
  for (const cambio of [{ fin: 'fuga' as const, destino: 'norte' as const }, { tasado: true, junta: 500 }, { huye: true, quiere: true }, { subio: true, pleito: 9e6 }]) {
    const q = en(8700, 37240);
    q.ciudad.joao = { ...q.ciudad.joao, sabe: true, ...cambio };
    armados.push(q);
  }
  const vencido = en(8700, 37240);
  vencido.ciudad.cuarto = { hasta: 1 };
  vencido.ciudad.funcion = Math.floor(vencido.minuto / MINUTOS_DIA);
  vencido.ciudad.changa = { clase: 'agua', hecho: 1, total: 4, desde: vencido.minuto, lleva: true };
  armados.push(vencido);
  for (const m of armados) {
    for (const vista of vistas) {
      for (const mensaje of ['', 'Doña Encarnación vendió lo que dejaste en el cuarto, por lo atrasado.']) {
        const e: Estado = { tipo: 'ciudad', vista, quien: 'intramuros:4', mensaje };
        entra(armar(m, e));
        contesta(m, e);
      }
    }
    for (const hora of [10, 23]) {
      m.minuto = Math.floor(m.minuto / MINUTOS_DIA) * MINUTOS_DIA + hora * 60;
      const e: Estado = { tipo: 'guardia', mensaje: '' };
      entra(armar(m, e));
      contesta(m, e);
    }
  }
});

test('cada persona de la ciudad ofrece lo suyo y el botón lo abre', () => {
  const m = en(8700, 37240);
  m.ciudad.joao.sabe = true;
  for (const oficio of ['patrona', 'escribano', 'capataz', 'aguatero', 'farolero', 'barraquero', 'marinero', 'tendera', 'comica', 'lavandera', 'letrado'] as const) {
    m.gente = [];
    const g = persona(m, oficio);
    const [b, ...mas] = botonesCiudad(m, g);
    assert.ok(b && !mas.length, oficio);
    const r = desdeCharlaCiudad(m, g.quien, b.id);
    assert.ok(r?.a === 'panel' && r.estado.tipo === 'ciudad');
    assert.equal(armar(m, r.estado).pie.at(-1)!.id, 'volver');
    const v = eligeCiudad(m, r.estado, 'volver');
    assert.ok(v?.a === 'panel' && v.estado.tipo === 'gente');
  }
});

test('el botón de acción no le roba la charla a nadie fuera de la changa', () => {
  const m = en(PUERTA_CASA.x, PUERTA_CASA.y);
  m.ciudad.casa = true;
  m.gente = [];
  assert.equal(accionPosible(m)?.tipo, 'verCuarto');
  poner(m, { x: PUERTA_CASA.x + 15, y: PUERTA_CASA.y });
  persona(m, 'vecina');
  assert.equal(accionCiudad(m), null);
});

test('por las peñas: la primera vez te echan, y si insistís el mismo día vas preso', () => {
  let echado = false;
  let preso = false;
  for (let i = 1; i <= 80 && !(echado && preso); i++) {
    const m = nuevo(i);
    m.minuto = 12 * 60;
    despejar(m);
    const cruzar = (): void => {
      poner(m, { x: MURO_X + 24, y: PENAS.y0 + 14 });
      correr(m, 0.1, QUIETO);
      correr(m, 2, { ...QUIETO, dir: { x: -1, y: 0 } });
    };
    cruzar();
    correr(m, 2, { ...QUIETO, dir: { x: -1, y: 0 } });
    echado ||= !m.cabildo.preso && m.ciudad.negado === 0;
    if (!m.cabildo.preso) { m.minuto += 60; cruzar(); }
    preso ||= !!m.cabildo.preso;
  }
  assert.ok(echado, 'la primera es un aviso');
  assert.ok(preso, 'la segunda no');
});

test('con una multa anotada el portón te la cobra, y preso se pierden los fardos', () => {
  const m = nuevo(3);
  m.minuto = 600;
  poner(m, AFUERA);
  m.cabildo.multa = 20;
  m.jugador.plata = 30;
  const e = { tipo: 'guardia', mensaje: '' } as const;
  entra(armar(m, e));
  assert.equal(ciudad(m, 'pagarPaso'), false, 'la vela no tapa la multa');
  assert.equal(ciudad(m, 'multa'), true);
  assert.equal(m.jugador.plata, 5);
  assert.equal(m.cabildo.multa, 0);
  m.ciudad.fardos = { tabaco: 2 };
  assert.equal(prender(m, 'pelea'), true);
  const ahi = { ...m.jugador.pos };
  correr(m, 1, { ...QUIETO, dir: { x: -1, y: 0 } });
  assert.deepEqual(m.jugador.pos, ahi, 'preso no se camina');
  assert.deepEqual(m.ciudad.fardos, {});
});
