import assert from 'node:assert/strict';
import { test } from 'node:test';
import { responder, type Respuesta } from '../src/escenas/elegir.ts';
import { armar, type Estado, type Panel } from '../src/escenas/paneles.ts';
import { seTocan } from '../src/escenas/logica.ts';
import { enfocables, medirPanel } from '../src/escenas/ventana-medidas.ts';
import { calcularPantalla } from '../src/plataforma/pantalla.ts';
import { avisosDe } from '../src/sim/avisos.ts';
import { pedidoCaballo, sumarCaballo } from '../src/sim/caballos.ts';
import { nombreOficio, saludoDe, temasDe, tratosDe, vistaCruce } from '../src/sim/charla-pais.ts';
import { hacerCruce, pedidoCruce } from '../src/sim/cruces.ts';
import { pedidoGente } from '../src/sim/gente.ts';
import { SITIOS, type OficioSitio } from '../src/sim/sitios.ts';
import { CABALLO, CRUCE, RENOMBRE } from '../src/sim/numeros.ts';
import { ARTICULOS, type Articulo, type Bulto, type Caballo, type Mundo, type Pedido } from '../src/sim/tipos.ts';
import { nuevo } from './util.ts';

const medir = (s: string): number => s.length * 6 - 1;
const PANTALLAS = [[1280, 720, 1, false], [375, 812, 3, true], [360, 640, 3, true], [812, 375, 3, true], [375, 812, 1, true], [812, 375, 1, true]] as const;
const bulto = (articulo: Articulo, cantidad = 1): Bulto => ({ articulo, cantidad, nacio: 0, calidad: 0.75 });
const AVISO = 'No tenés quién te dé una mano, y además falta carne asada para convidar.';

/** Ningún botón encimado ni fuera de la ventana, el texto adentro y toda la lista alcanzable. */
function entra(panel: Panel): void {
  for (const [an, al, dpr, tactil] of PANTALLAS) {
    const p = calcularPantalla(an, al, dpr);
    const fila = tactil ? Math.max(20, Math.ceil(40 / (p.zoom / dpr))) : 20;
    let paginas = 1;
    const vistas = new Set<string>();
    for (let hoja = 0; hoja < paginas; hoja++) {
      const q = medirPanel(panel, p.an, p.al, fila, medir, hoja);
      paginas = q.paginas;
      const donde = `${panel.titulo} en ${an}×${al}@${dpr}, hoja ${hoja}`;
      const cosas = [...q.lista, ...(q.paginador ? [q.paginador.antes, q.paginador.despues] : []), ...q.pie, ...(q.cerrar ? [q.cerrar] : [])];
      for (const c of cosas) {
        vistas.add(c.id);
        assert.ok(c.x >= 0 && c.y >= q.caja.y && c.x + c.an <= p.an && c.y + c.al <= q.caja.y + q.caja.al, `${donde}: ${c.id} se sale`);
      }
      for (let i = 0; i < cosas.length; i++) for (let j = i + 1; j < cosas.length; j++) assert.ok(!seTocan(cosas[i]!, cosas[j]!), `${donde}: ${cosas[i]!.id} pisa ${cosas[j]!.id}`);
      for (const r of q.renglones) {
        assert.ok(r.y + 10 <= q.caja.y + q.caja.al, `${donde}: texto afuera`);
        for (const c of cosas) assert.ok(!seTocan({ x: r.x, y: r.y, an: medir(r.texto), al: 9 }, c), `${donde}: "${r.texto}" pisa ${c.id}`);
      }
      if (q.campo) for (const c of cosas) assert.ok(!seTocan(q.campo, c), `${donde}: el renglón para escribir pisa ${c.id}`);
      assert.ok(q.caja.y >= 0 && q.caja.y + q.caja.al <= p.al, donde);
      assert.ok(enfocables(q).length > 0, donde);
    }
    for (const o of panel.lista) assert.ok(vistas.has(o.id), `${panel.titulo}: falta ${o.id}`);
  }
}

/** Todo botón prendido contesta, y si la simulación niega sin motivo, algo se ve. */
function contesta(m: Mundo, e: Estado): void {
  const p = armar(m, e);
  const ids = [...p.lista, ...p.pie].filter((o) => o.activo !== false).map((o) => o.id).concat('cerrar');
  for (const id of ids) {
    const r = responder(m, e, id);
    assert.ok(r, `${p.titulo}: ${id} no hace nada`);
    if (r.a !== 'pedir') continue;
    const despues: Respuesta = r.luego(false, '');
    if (despues.a === 'panel' && 'mensaje' in despues.estado) assert.ok(despues.estado.mensaje, `${p.titulo}: ${id} falla en silencio`);
  }
}

const rotulos = (p: Panel): string => [...p.parrafos.map((q) => q.texto), ...p.pie.map((o) => o.rotulo)].join(' | ');
const boton = (p: Panel, id: string) => [...p.lista, ...p.pie].find((o) => o.id === id);
const pedido = (r: Respuesta | null): Pedido => {
  assert.ok(r?.a === 'pedir');
  return r.pedido;
};
const estadoDe = (r: Respuesta | null): Estado => {
  assert.ok(r?.a === 'panel');
  return r.estado;
};
/** Manda el pedido a la simulación del caballo y sigue como lo haría la escena. */
function hacer(m: Mundo, e: Estado, id: string): Respuesta {
  const r = responder(m, e, id);
  assert.ok(r?.a === 'pedir', id);
  const ok = pedidoCaballo(m, r.pedido);
  assert.notEqual(ok, null);
  return r.luego(!!ok, '');
}

function conCaballo(): { m: Mundo; c: Caballo } {
  const m = nuevo();
  const c = sumarCaballo(m, { pos: m.jugador.pos, semilla: 0.4 })!;
  c.pos = { ...m.jugador.pos };
  return { m, c };
}
const ficha = (c: Caballo, mensaje = ''): Estado => ({ tipo: 'caballo', caballo: c.id, vista: 'caballo', lado: 'cargar', mensaje });
const carga = (c: Caballo, lado: 'cargar' | 'descargar', mensaje = ''): Estado => ({ tipo: 'caballo', caballo: c.id, vista: 'carga', lado, mensaje });

test('la ficha del caballo dice cómo está, en palabras', () => {
  const { m, c } = conCaballo();
  Object.assign(c, { nombre: 'Moro Viejo', mansedumbre: 60, aire: 5, fondo: 10, ligereza: 1.1, robado: true });
  const p = armar(m, ficha(c));
  assert.equal(p.titulo, 'Moro Viejo');
  const t = rotulos(p);
  for (const q of ['redomón', 'ligero', 'sin aliento', 'cansado', 'robado', 'En pelo']) assert.match(t, new RegExp(q), q);
  c.mansedumbre = 10;
  assert.match(rotulos(armar(m, ficha(c))), /bagual/);
  Object.assign(c, { mansedumbre: 100, recado: true, carga: [bulto('palo', 2)] });
  assert.match(rotulos(armar(m, ficha(c))), /manso.*16 kg de 40 kg/);
});

test('sin recado no lleva carga, y ensillar pide tener uno', () => {
  const { m, c } = conCaballo();
  let p = armar(m, ficha(c));
  assert.equal(boton(p, 'carga')!.activo, false);
  assert.equal(boton(p, 'ensillar')!.activo, false);
  assert.match(rotulos(p), /No tenés recado/);
  assert.equal(armar(m, carga(c, 'cargar')).parrafos.some((q) => /Sin recado/.test(q.texto)), true);

  m.jugador.bolsa.push(bulto('recado'));
  p = armar(m, ficha(c));
  assert.equal(boton(p, 'ensillar')!.activo, true);
  assert.deepEqual(pedido(responder(m, ficha(c), 'ensillar')), { tipo: 'caballo', caballo: c.id, que: 'ensillar' });
  const e = estadoDe(hacer(m, ficha(c), 'ensillar'));
  assert.ok(c.recado);
  assert.equal(boton(armar(m, e), 'carga')!.activo, true);
  hacer(m, e, 'desensillar');
  assert.ok(!c.recado);
});

test('cargar y bajar bultos', () => {
  const { m, c } = conCaballo();
  c.recado = true;
  m.jugador.bolsa = [bulto('recado'), bulto('galleta', 3)];
  const e = estadoDe(responder(m, ficha(c), 'carga'));
  assert.ok(e.tipo === 'caballo' && e.vista === 'carga');
  assert.deepEqual(armar(m, e).lista.map((o) => o.id), ['c:1'], 'el recado no se carga');
  const despues = estadoDe(hacer(m, e, 'c:1'));
  assert.equal(c.carga[0]!.cantidad, 3);
  const otro = estadoDe(responder(m, despues, 'lado'));
  assert.deepEqual(armar(m, otro).lista.map((o) => o.id), ['d:0']);
  hacer(m, otro, 'd:0');
  assert.equal(c.carga.length, 0);
  const volver = estadoDe(responder(m, otro, 'volver'));
  assert.ok(volver.tipo === 'caballo' && volver.vista === 'caballo');
  // Un índice viejo avisa, sin romper nada.
  const viejo = estadoDe(hacer(m, carga(c, 'descargar'), 'd:7'));
  assert.ok('mensaje' in viejo && viejo.mensaje);
});

test('seguir, quedarse y soltar con confirmación', () => {
  const { m, c } = conCaballo();
  assert.equal(hacer(m, ficha(c), 'seguir').a, 'cerrar');
  assert.equal(c.estado, 'sigue');
  assert.equal(hacer(m, ficha(c), 'quedarse').a, 'cerrar');
  const e = estadoDe(responder(m, ficha(c), 'soltar'));
  const p = armar(m, e);
  assert.deepEqual(p.pie.map((o) => o.id), ['no', 'soltar-si']);
  assert.ok(m.caballos.includes(c), 'preguntar no lo suelta');
  const no = estadoDe(responder(m, e, 'no'));
  assert.ok(no.tipo === 'caballo' && !no.soltando);
  assert.equal(hacer(m, e, 'soltar-si').a, 'cerrar');
  assert.ok(!m.caballos.includes(c));
});

test('lejos o montado, lo que no se puede queda apagado y explicado', () => {
  const { m, c } = conCaballo();
  c.pos = { x: m.jugador.pos.x + CABALLO.montar * 3, y: m.jugador.pos.y };
  let p = armar(m, ficha(c));
  assert.ok(p.pie.every((o) => o.activo === false));
  assert.match(rotulos(p), /lejos/);
  c.pos = { ...m.jugador.pos };
  c.estado = 'montado';
  p = armar(m, ficha(c));
  for (const id of ['seguir', 'soltar']) assert.equal(boton(p, id)!.activo, false, id);
  assert.match(rotulos(p), /bajate/i);
});

test('ponerle nombre al caballo', () => {
  const { m, c } = conCaballo();
  const e = estadoDe(responder(m, ficha(c), 'nombre'));
  assert.ok(e.tipo === 'bautizarCaballo' && e.caballo === c.id);
  assert.equal(armar(m, e).campo, '');
  assert.equal(boton(armar(m, e), 'nombrar')!.activo, false);
  const vacio = estadoDe(responder(m, e, 'nombrar'));
  assert.ok('mensaje' in vacio && vacio.mensaje);
  assert.equal(hacer(m, { ...e, nombre: 'Lucero' }, 'nombrar').a, 'cerrar');
  assert.equal(c.nombre, 'Lucero');
  assert.equal(responder(m, e, 'despues')!.a, 'cerrar');
});

test('un caballo que ya no está avisa y cierra', () => {
  const { m, c } = conCaballo();
  m.caballos = [];
  for (const e of [ficha(c), carga(c, 'cargar'), { tipo: 'bautizarCaballo', caballo: c.id, nombre: 'x', mensaje: '' } as Estado]) {
    const p = armar(m, e);
    assert.deepEqual(p.pie.map((o) => o.id), ['cerrar']);
    for (const id of ['cerrar', 'seguir', 'c:0', 'nombrar']) assert.equal(responder(m, e, id)!.a, 'cerrar', id);
    entra(p);
  }
});

test('los paneles del caballo entran en pantalla y contestan', () => {
  const vacio = conCaballo();
  const lleno = conCaballo();
  Object.assign(lleno.c, { nombre: 'Wwwwwwwwwwwwww', robado: true, fondo: 0, aire: 0, recado: true, carga: ARTICULOS.slice(0, CABALLO.bultos).map((a) => bulto(a, 99)) });
  lleno.m.jugador.bolsa = [...ARTICULOS, 'cuero', 'cueroSeco'].map((a) => bulto(a as Articulo, 99));
  const montado = conCaballo();
  montado.c.estado = 'montado';
  for (const { m, c } of [vacio, lleno, montado]) {
    const estados: Estado[] = [
      ficha(c, AVISO), carga(c, 'cargar', AVISO), carga(c, 'descargar', AVISO),
      { tipo: 'caballo', caballo: c.id, vista: 'caballo', lado: 'cargar', mensaje: AVISO, soltando: true },
      { tipo: 'bautizarCaballo', caballo: c.id, nombre: 'Wwwwwwwwwwwwww', mensaje: AVISO },
    ];
    for (const e of estados) { entra(armar(m, e)); contesta(m, e); }
  }
});

// ---------- La gente ----------
const OFICIOS_PRUEBA: OficioSitio[] = ['posta', 'pulpero', 'puestero', 'estanciera', 'cacique', 'baqueana', 'cura', 'soldado', 'vecina', 'vecino', 'herrero'];

/** Al lado de quien atiende ese oficio, a pie y de día. */
function con(oficio: OficioSitio): { m: Mundo; quien: string } {
  const m = nuevo();
  const s = SITIOS.find((q) => q.desde <= 1797 && q.gente.some((g) => g.oficio === oficio))!;
  assert.ok(s, oficio);
  const n = s.gente.findIndex((g) => g.oficio === oficio);
  const quien = `${s.id}:${n}`;
  const pos = { x: s.pos.x + s.gente[n]!.dx, y: s.pos.y + s.gente[n]!.dy };
  m.jugador.pos = { x: pos.x, y: pos.y + 8 };
  m.gente = [{ quien, sitio: s.id, oficio, nombre: 'Bartolo Melián', aspecto: m.aspecto, pos, mirada: { vista: 'frente', espejo: false, paso: 0 } }];
  return { m, quien };
}
type Vista = Extract<Estado, { tipo: 'gente' }>['vista'];
const conEl = (quien: string, vista: Vista = 'charla', mensaje = ''): Estado => ({ tipo: 'gente', quien, vista, paginas: null, pagina: 0, mensaje });
/** Manda el pedido a la simulación de la gente, con sus carteles. */
function tratar(m: Mundo, e: Estado, id: string): Respuesta {
  const r = responder(m, e, id);
  assert.ok(r?.a === 'pedir', id);
  avisosDe(m).length = 0;
  const ok = pedidoGente(m, r.pedido);
  assert.notEqual(ok, null);
  return r.luego(!!ok, avisosDe(m).map((a) => (a.tipo === 'cartel' ? a.texto : '')).filter(Boolean).join(' '));
}

test('la charla saluda, ofrece preguntas y los tratos que haya', () => {
  for (const oficio of OFICIOS_PRUEBA) {
    const { m, quien } = con(oficio);
    const p = armar(m, conEl(quien));
    assert.equal(p.titulo, `Bartolo Melián, ${nombreOficio(oficio)}`);
    assert.equal(p.parrafos[0]!.texto, saludoDe(m, quien));
    assert.deepEqual(p.lista.map((o) => o.id), temasDe(m, quien).map((t) => `t:${t.id}`));
    const t = tratosDe(m, quien);
    assert.equal(!!boton(p, 'ver-comprar'), t.venta.length > 0, oficio);
    assert.equal(!!boton(p, 'ver-vender'), t.compra.length > 0, oficio);
    assert.equal(!!boton(p, 'ver-caballos'), t.cambio !== null || t.caballo !== null, oficio);
    assert.equal(responder(m, conEl(quien), 'chau')!.a, 'cerrar');
  }
});

test('preguntar manda preguntarA y muestra la respuesta por páginas', () => {
  const { m, quien } = con('pulpero');
  assert.deepEqual(pedido(responder(m, conEl(quien), 't:rumbos')), { tipo: 'preguntarA', quien, tema: 'rumbos' });
  let e = estadoDe(tratar(m, conEl(quien), 't:rumbos'));
  assert.ok(e.tipo === 'gente' && e.paginas!.length > 1);
  const total = e.paginas!.length;
  for (let i = 0; i < total; i++) {
    assert.match(armar(m, e).parrafos[1]!.texto, new RegExp(`${i + 1} de ${total}`));
    entra(armar(m, e));
    contesta(m, e);
    e = estadoDe(responder(m, e, 'seguir'));
  }
  assert.ok(e.tipo === 'gente' && e.paginas === null);
  assert.equal(boton(armar(m, e), 't:rumbos')!.tenue, true, 'ya preguntado');
});

test('las paces: el texto es el de antes de hacerlas', () => {
  const { m, quien } = con('pulpero');
  m.renombre[m.gente[0]!.sitio] = RENOMBRE.frio;
  const e = estadoDe(tratar(m, conEl(quien), 't:paces'));
  assert.ok(e.tipo === 'gente' && e.paginas);
  assert.doesNotMatch(e.paginas.join(' '), /Ya te escuché/);
});

test('vender y comprar con los precios a la vista', () => {
  const { m, quien } = con('pulpero');
  m.jugador.plata = 50;
  m.jugador.bolsa = [bulto('cuero', 3)];
  const vender = estadoDe(responder(m, conEl(quien), 'ver-vender'));
  const precio = tratosDe(m, quien).compra[0]!.precio;
  assert.match(armar(m, vender).lista[0]!.detalle!, new RegExp(`^${precio} real`));
  assert.deepEqual(pedido(responder(m, vender, 'v:0')), { tipo: 'venderA', quien, bulto: 0 });
  const vendido = estadoDe(tratar(m, vender, 'v:0'));
  assert.equal(m.jugador.plata, 50 + precio);
  assert.ok('mensaje' in vendido && /Cobraste/.test(vendido.mensaje));
  // Un índice que ya no está avisa.
  const viejo = estadoDe(tratar(m, vender, 'v:9'));
  assert.ok('mensaje' in viejo && viejo.mensaje);

  const comprar = estadoDe(responder(m, conEl(quien), 'ver-comprar'));
  const lista = armar(m, comprar).lista;
  assert.deepEqual(lista.map((o) => o.id), tratosDe(m, quien).venta.map((q) => `c:${q.articulo}`));
  assert.ok(lista.every((o) => /real/.test(o.detalle!)));
  const comprado = estadoDe(tratar(m, comprar, 'c:galleta'));
  assert.ok('mensaje' in comprado && /Pagaste/.test(comprado.mensaje));
  assert.ok(m.jugador.bolsa.some((b) => b.articulo === 'galleta'));
  const volver = estadoDe(responder(m, comprar, 'volver'));
  assert.ok(volver.tipo === 'gente' && volver.vista === 'charla');
  m.jugador.bolsa = [];
  assert.match(rotulos(armar(m, vender)), /No llevás nada/);
});

test('caballos: cambiar, comprar y vender con confirmación', () => {
  const { m, quien } = con('posta');
  m.jugador.plata = 200;
  const c = sumarCaballo(m, { pos: m.gente[0]!.pos, semilla: 0.3 })!;
  c.fondo = 20;
  const e = conEl(quien, 'caballos');
  const p = armar(m, e);
  assert.deepEqual(p.lista.map((o) => o.id), ['cambiar', 'comprar-caballo', `vc:${c.id}`]);
  assert.equal(boton(p, 'cambiar')!.detalle, `${CABALLO.cambio} reales`);
  assert.deepEqual(pedido(responder(m, e, 'cambiar')), { tipo: 'cambiarCaballo', quien });
  assert.deepEqual(pedido(responder(m, e, 'comprar-caballo')), { tipo: 'comprarCaballo', quien });

  const seguro = estadoDe(responder(m, e, `vc:${c.id}`));
  assert.deepEqual(armar(m, seguro).pie.map((o) => o.id), ['no', 'vender-si']);
  entra(armar(m, seguro));
  contesta(m, seguro);
  assert.ok(m.caballos.includes(c), 'preguntar no lo vende');
  assert.deepEqual(pedido(responder(m, seguro, 'vender-si')), { tipo: 'venderCaballo', quien, caballo: c.id });
  tratar(m, seguro, 'vender-si');
  assert.ok(!m.caballos.includes(c));
  // Confirmar uno que ya no está vuelve a la lista.
  assert.ok(armar(m, seguro).lista.some((o) => o.id === 'comprar-caballo'));

  tratar(m, e, 'comprar-caballo');
  assert.equal(m.caballos.length, 1);
  m.caballos[0]!.recado = true;
  assert.equal(boton(armar(m, e), `vc:${m.caballos[0]!.id}`)!.activo, false);
  assert.match(rotulos(armar(m, e)), /sacale la carga/i);
});

test('en los toldos el cambio es por una damajuana', () => {
  const { m, quien } = con('cacique');
  assert.equal(boton(armar(m, conEl(quien, 'caballos')), 'cambiar')!.detalle, 'una damajuana');
});

test('quien ya no está cierra o avisa', () => {
  const { m, quien } = con('pulpero');
  m.gente = [];
  for (const vista of ['charla', 'vender', 'comprar', 'caballos'] as const) {
    const p = armar(m, conEl(quien, vista));
    assert.deepEqual(p.pie.map((o) => o.id), ['cerrar']);
    for (const id of ['cerrar', 't:rumbos', 'v:0', 'c:galleta', 'cambiar', 'volver']) assert.equal(responder(m, conEl(quien, vista), id)!.a, 'cerrar', id);
    entra(p);
  }
});

test('los paneles de la gente entran en pantalla y contestan', () => {
  for (const oficio of OFICIOS_PRUEBA) {
    const { m, quien } = con(oficio);
    m.jugador.plata = 99999;
    m.jugador.bolsa = ARTICULOS.map((a) => bulto(a, 99));
    m.buscado = 60;
    for (const nombre of ['Wwwwwwwwwwwwww', 'Wwwwwwwwwwwwwh']) {
      const c = sumarCaballo(m, { pos: m.gente[0]!.pos, semilla: 0.7 })!;
      c.nombre = nombre;
      c.recado = nombre.endsWith('h');
    }
    for (const vista of ['charla', 'vender', 'comprar', 'caballos'] as const) {
      const e = conEl(quien, vista, AVISO);
      entra(armar(m, e));
      contesta(m, e);
    }
    for (const t of temasDe(m, quien)) {
      const r = responder(m, conEl(quien), `t:${t.id}`);
      assert.ok(r?.a === 'pedir');
      let e = estadoDe(r.luego(true, ''));
      while (e.tipo === 'gente' && e.paginas) { entra(armar(m, e)); e = estadoDe(responder(m, e, 'seguir')); }
    }
  }
});

// ---------- El camino ----------
const CLASES = ['tropero', 'chasque', 'mercachifle', 'familia', 'matrero', 'partida', 'charruas'] as const;
const enCruce: Estado = { tipo: 'cruce', mensaje: '' };
function cruzado(clase: (typeof CLASES)[number]): Mundo {
  const m = nuevo();
  m.jugador.plata = 100;
  m.jugador.bolsa = [bulto('cuero', 2), bulto('cueroSeco'), bulto('suela'), bulto('alhaja'), bulto('galleta', 3), bulto('damajuana')];
  const c = hacerCruce(m, clase, { x: m.jugador.pos.x + 20, y: m.jugador.pos.y })!;
  c.estado = 'espera';
  return m;
}
function atender(m: Mundo, e: Estado, id: string): Respuesta {
  const r = responder(m, e, id);
  assert.ok(r?.a === 'pedir', id);
  avisosDe(m).length = 0;
  const ok = pedidoCruce(m, r.pedido);
  return r.luego(!!ok, avisosDe(m).map((a) => (a.tipo === 'cartel' ? a.texto : '')).filter(Boolean).join(' '));
}

test('cada cruce muestra lo que dice la simulación y entra en pantalla', () => {
  for (const clase of CLASES) {
    for (const buscado of [0, 90]) {
      const m = cruzado(clase);
      m.buscado = buscado;
      if (clase === 'familia') m.cruce!.pide = 5;
      const v = vistaCruce(m)!;
      const p = armar(m, enCruce);
      assert.ok(v.titulo.startsWith(p.titulo), clase);
      assert.ok(p.titulo.length <= 40, p.titulo);
      for (const texto of v.parrafos) assert.ok(p.parrafos.some((q) => q.texto === texto), clase);
      assert.deepEqual(p.lista.map((o) => o.rotulo), v.opciones.map((o) => o.rotulo));
      entra(p);
      entra(armar(m, { tipo: 'cruce', mensaje: AVISO }));
      contesta(m, enCruce);
      // Cada opción, sobre un cruce recién puesto: manda lo que corresponde y lo que queda entra.
      v.opciones.forEach((o, i) => {
        const otro = cruzado(clase);
        otro.buscado = buscado;
        if (clase === 'familia') otro.cruce!.pide = 5;
        const id = armar(otro, enCruce).lista[i]!.id;
        assert.deepEqual(pedido(responder(otro, enCruce, id)), { tipo: 'cruce', que: o.que, ...(o.articulo ? { articulo: o.articulo } : {}) });
        const r = atender(otro, enCruce, id);
        if (r.a === 'panel') entra(armar(otro, r.estado));
        else assert.equal(r.a, 'cerrar');
      });
    }
  }
});

test('el cruce que viene también se atiende, y si se va se cierra contando lo que dijo', () => {
  const m = cruzado('matrero');
  m.cruce!.estado = 'viene';
  assert.ok(armar(m, enCruce).lista.length > 0);
  const e = estadoDe(atender(m, enCruce, 'q:negarse'));
  const p = armar(m, e);
  assert.deepEqual(p.pie.map((o) => o.id), ['cerrar']);
  assert.ok(e.tipo === 'cruce' && e.mensaje && p.parrafos[0]!.texto === e.mensaje);
  assert.equal(responder(m, e, 'cerrar')!.a, 'cerrar');

  const callado = cruzado('chasque');
  assert.equal(atender(callado, enCruce, 'q:seguir').a, 'cerrar');
  callado.cruce = null;
  assert.match(armar(callado, enCruce).parrafos[0]!.texto, /siguió/);
  assert.equal(responder(callado, enCruce, 'q:seguir')!.a, 'cerrar');
});

test('lo que ya cuenta el cruce no se repite como aviso', () => {
  const m = cruzado('partida');
  m.buscado = 90;
  assert.ok(CRUCE.alcance > 20);
  const e = estadoDe(atender(m, enCruce, 'q:pagar'));
  const textos = armar(m, e).parrafos.map((q) => q.texto);
  assert.equal(new Set(textos).size, textos.length);
  assert.ok(!textos.some((t, i) => textos.some((o, j) => i !== j && o.includes(t) && t.length > 20)), textos.join(' | '));
});
