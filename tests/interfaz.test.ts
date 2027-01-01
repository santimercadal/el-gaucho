import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acomodarNombres, ANILLOS, adentro, colaNueva, correrCola, disponer, encolar, envolver, escalonNoche, franjasDeNoche, moverFoco, seTocan, VISIBLES } from '../src/escenas/logica.ts';
import { bitMarca, pintar, responder, type Respuesta } from '../src/escenas/elegir.ts';
import { claveFigura, cuadroMonton, cuadroPerro, cuadroTumba, cuadroVaca, etapaParral, figuraDe, lugarColocar, personaAlAzar, piezasObra, rotuloAccion, signoPeon } from '../src/escenas/mundo-vista.ts';
import { armar, despuesDeMorir, type Estado, type Panel } from '../src/escenas/paneles.ts';
import { enfocables, medirPanel } from '../src/escenas/ventana-medidas.ts';
import { sinTeclas } from './paneles-util.ts';
import { calcularPantalla } from '../src/plataforma/pantalla.ts';
import { LIMITES, type Aspecto } from '../src/arte/personaje.ts';
import { temas, respuesta } from '../src/sim/charla.ts';
import { QUIENES } from '../src/sim/vecinos.ts';
import { ARTICULOS, CLASES_OBRA, type AccionPosible, type Articulo, type Bulto, type ClaseObra, type Mundo, type Obra } from '../src/sim/tipos.ts';
import { MINUTOS_DIA } from '../src/sim/tiempo.ts';
import { nuevo } from './util.ts';

const medir = (s: string): number => s.length * 6 - 1;
/** Los tres tamaños que se prueban, con y sin dedo. */
const PANTALLAS = [[1280, 720, 1, false], [1280, 800, 1, false], [1366, 768, 1, false], [375, 812, 3, true], [360, 640, 3, true], [812, 375, 3, true], [375, 812, 1, true], [812, 375, 1, true], [412, 915, 2.625, true], [915, 412, 2.625, true], [640, 360, 3, true], [667, 375, 2, true]] as const;

test('envolver no pasa del ancho ni pierde palabras', () => {
  const texto = 'Te encontré en el camino, de cara al pasto. Pensé que venías sin remedio.';
  const r = envolver(texto, 100, medir);
  assert.ok(r.every((s) => medir(s) <= 100));
  assert.equal(r.join(' '), texto);
  assert.ok(envolver('supercalifragilisticoespialidoso', 40, medir).every((s) => medir(s) <= 40));
});

test('el foco se mueve por la lista y el pie', () => {
  const c = (id: string, x: number, y: number, an = 100) => ({ id, x, y, an, al: 20 });
  const cosas = [c('a', 0, 0), c('b', 0, 22), c('izq', 0, 50, 45), c('der', 55, 50, 45)];
  assert.equal(moverFoco(cosas, 'a', 'abajo'), 'b');
  assert.equal(moverFoco(cosas, 'b', 'abajo'), 'izq');
  assert.equal(moverFoco(cosas, 'izq', 'derecha'), 'der');
  assert.equal(moverFoco(cosas, 'der', 'derecha'), 'der');
  assert.equal(moverFoco(cosas, 'der', 'arriba'), 'b');
  assert.ok(['izq', 'der'].includes(moverFoco(cosas, 'a', 'arriba')!), 'desde arriba del todo da la vuelta');
  assert.equal(moverFoco(cosas, 'no-está', 'abajo'), 'a');
});

test('carteles: de a pocos, sin repetidos y con vencimiento', () => {
  const c = colaNueva();
  for (const s of ['uno', 'dos', 'tres', 'tres']) encolar(c, s);
  assert.ok(correrCola(c, 0));
  assert.equal(c.visibles.length, VISIBLES);
  assert.deepEqual(c.espera, ['tres']);
  encolar(c, 'uno');
  assert.equal(c.espera.length, 1);
  correrCola(c, 60_000);
  assert.deepEqual(c.visibles.map((q) => q.texto), ['tres']);
});

test('carteles: dos que no entran juntos van de a uno, y uno largo sale igual', () => {
  const c = colaNueva();
  const entran = (t: string[]): boolean => t.join('').length <= 10;
  for (const s of ['uno que es larguísimo', 'dos', 'tres']) encolar(c, s);
  correrCola(c, 0, entran);
  assert.deepEqual(c.visibles.map((q) => q.texto), ['uno que es larguísimo']);
  correrCola(c, 60_000, entran);
  assert.deepEqual(c.visibles.map((q) => q.texto), ['dos', 'tres']);
});

test('noche por escalones y círculos de luz', () => {
  assert.equal(escalonNoche(1), 0);
  assert.equal(escalonNoche(0), 4);
  assert.deepEqual(franjasDeNoche(100, 100, [], 0), []);
  assert.deepEqual(franjasDeNoche(100, 100, [], 0.5), [{ x: 0, y: 0, an: 100, al: 100, alfa: 0.5 }]);
  const franjas = franjasDeNoche(300, 200, [{ x: 150, y: 100 }], 0.5);
  const en = (x: number, y: number) => franjas.filter((f) => adentro(f, x, y));
  assert.equal(en(150, 100).length, 0, 'junto al fuego no hay velo');
  assert.equal(en(150 + ANILLOS[0].radio + 4, 100)[0]!.alfa, 0.5 * ANILLOS[1].parte);
  assert.equal(en(5, 5)[0]!.alfa, 0.5);
  // Ningún píxel se oscurece dos veces.
  for (let x = 0; x < 300; x += 7) for (let y = 0; y < 200; y += 3) assert.ok(en(x, y).length <= 1);
});

test('la pantalla de juego no encima nada y los botones miden 44 px CSS o más', () => {
  for (const [an, al, dpr, tactil] of PANTALLAS) {
    const p = calcularPantalla(an, al, dpr);
    const css = p.zoom / dpr;
    const d = disponer(p.an, p.al, css, tactil);
    const donde = `${an}×${al}@${dpr}`;
    // Con teclado y mouse no se dibujan.
    const botones = tactil ? Object.values(d.botones) : [];
    if (tactil) assert.ok(d.boton * css >= 44, donde);
    const fijos = [d.barras, d.reloj, d.accion, ...botones];
    for (let i = 0; i < fijos.length; i++) for (let j = i + 1; j < fijos.length; j++) assert.ok(!seTocan(fijos[i]!, fijos[j]!), `${donde} ${i}-${j}`);
    for (const r of [...fijos, d.carteles]) assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.an <= p.an && r.y + r.al <= p.al, donde);
    assert.ok(!seTocan(d.carteles, d.barras) && !seTocan(d.carteles, d.reloj), donde);
  }
});

/** Un Mundo con de todo, para armar cada panel. */
function cargado(): Mundo {
  const m = nuevo();
  m.jugador.plata = 30;
  for (const articulo of ['carneCruda', 'carneAsada', 'cuero', 'cueroMarcado', 'yuyos'] as const) m.jugador.bolsa.push({ articulo, cantidad: 3, nacio: 0, calidad: 0.75 });
  m.jugador.males = { sangrado: 100, veneno: 100 };
  m.tumbas.push({ pos: { ...m.jugador.pos }, nombre: 'Reyes', minuto: 0, enterrada: false, tela: 1, plata: 12, bolsa: m.jugador.bolsa.map((b) => ({ ...b })) });
  return m;
}

const bulto = (articulo: Articulo, cantidad = 1): Bulto => ({ articulo, cantidad, nacio: 0, calidad: 0.75 });
const obra = (id: number, clase: ClaseObra, avance = 1): Obra => ({ id, clase, pos: { x: 328, y: 340 }, puesto: {}, avance, estado: 30, cueros: [], sol: 0, desde: 0, hasta: 0, cosecha: 0 });

/** Con el rancho lleno: listas largas, nombres largos y todo lo que se puede abrir. */
function lleno(): Mundo {
  const m = cargado();
  m.jugador.plata = 99999;
  m.jugador.bolsa = [...ARTICULOS, 'cuero', 'cueroSeco', 'damajuana'].map((a) => bulto(a as Articulo, 99));
  m.obras = CLASES_OBRA.map((c, i) => obra(i + 1, c));
  // Una sin empezar, con todo por poner, y otra con los materiales completos.
  m.obras.push(obra(20, 'rancho', 0), { ...obra(21, 'enramada', 0.5), puesto: { palo: 4, vara: 5, paja: 4 } });
  m.obras.push({ ...obra(22, 'estaqueadero'), cueros: [bulto('cuero')], sol: 100 }, { ...obra(23, 'noque'), cueros: [bulto('cueroSeco'), bulto('cueroSeco')] });
  const todo = ARTICULOS.map((a) => bulto(a, 99));
  m.montones = (['suelo', 'pila', 'arcon', 'estante'] as const).map((clase, i) => ({ id: 30 + i, clase, pos: { ...m.jugador.pos }, bolsa: todo.map((b) => ({ ...b })), plata: 99999, obra: null, casa: null, desde: 0 }));
  m.montones.push({ ...m.montones[2]!, id: 40, casa: 'chacra' });
  m.perro.estado = 'sigue';
  m.perro.nombre = 'Wwwwwwwwwwwwww';
  m.visita = { tipo: 'dueno', pos: { ...m.jugador.pos }, estado: 'espera', pide: 30 };
  m.baile = { obra: 2, hasta: m.minuto + 100, invitados: ['curandera', 'chacarera'], pelea: 'ahora' };
  return m;
}

const aviso = 'No tenés quién te dé una mano, y además falta carne asada para convidar.';
function estadosNuevos(m: Mundo): Estado[] {
  return [
    { tipo: 'bolsa', elegido: -1, tirando: false, mensaje: aviso },
    ...m.jugador.bolsa.map((_, i): Estado => ({ tipo: 'bolsa', elegido: i, tirando: false, mensaje: aviso })),
    ...CLASES_OBRA.map((elegida): Estado => ({ tipo: 'construir', elegida })),
    ...m.montones.flatMap((q) => (['sacar', 'dejar'] as const).map((lado): Estado => ({ tipo: 'monton', monton: q.id, lado, mensaje: aviso }))),
    ...m.obras.map((o): Estado => ({ tipo: 'obra', obra: o.id, vista: 'obra', mensaje: aviso })),
    { tipo: 'obra', obra: 2, vista: 'desarmar', mensaje: '' },
    { tipo: 'obra', obra: 999, vista: 'obra', mensaje: '' },
    { tipo: 'perro', mensaje: aviso },
    { tipo: 'bautizar', nombre: 'Wwwwwwwwwwwwww', mensaje: aviso },
    { tipo: 'visita', mensaje: aviso },
    { tipo: 'pelea', mensaje: aviso },
    { tipo: 'marca', dibujo: pintar([], 5, 5, true), mensaje: aviso },
    { tipo: 'fabricar', mensaje: aviso },
    { tipo: 'regalo', quien: 'chacarera', mensaje: aviso },
    { tipo: 'trato', modo: 'vender', elegido: 0, mensaje: aviso },
    { tipo: 'trato', modo: 'comprar', elegido: 0, mensaje: aviso },
    { tipo: 'mesa', lugar: 'pago', paso: 'juego', juego: null, con: [], hasta: 30, pagina: 0, mensaje: aviso },
    { tipo: 'tragos', con: 'pulpero', fiado: false, mensaje: aviso },
    { tipo: 'libreta', mensaje: aviso },
    { tipo: 'cobrador', vista: 'habla', mensaje: aviso },
    { tipo: 'pinas', mensaje: aviso },
  ];
}

function estados(m: Mundo): Estado[] {
  const charlas: Estado[] = QUIENES.flatMap((quien) => [
    { tipo: 'charla', quien, paginas: null, pagina: 0, mensaje: '' } as const,
    ...temas(m, quien).map((t): Estado => ({ tipo: 'charla', quien, paginas: respuesta(m, quien, t.id), pagina: 0, mensaje: '' })),
  ]);
  return [
    { tipo: 'bolsa', elegido: 3, tirando: false, mensaje: 'Los yuyos alivian un poco.' },
    { tipo: 'ropa', elegida: 'torso', mensaje: '' },
    { tipo: 'trato', modo: 'comprar', elegido: 0, mensaje: 'No te alcanza la plata.' },
    { tipo: 'trato', modo: 'vender', elegido: 0, mensaje: '' },
    { tipo: 'saqueo', tumba: 0, mensaje: 'No podés cargar más.' },
    ...charlas,
  ];
}

test('todos los paneles entran en pantalla, sin botones encimados', () => {
  const m = cargado();
  const muerto = cargado();
  muerto.muerte = { causa: 'enfriado', minuto: muerto.minuto };
  const grande = lleno();
  const paneles: Panel[] = [
    ...estados(m).map((e) => armar(m, e)),
    ...estadosNuevos(grande).map((e) => armar(grande, e)),
    armar(muerto, { tipo: 'muerte' }),
    armar(muerto, { tipo: 'anios', paso: 2 }),
  ];
  paneles.forEach(sinTeclas);
  for (const [an, al, dpr, tactil] of PANTALLAS) {
    const p = calcularPantalla(an, al, dpr);
    const fila = tactil ? Math.max(20, Math.ceil(40 / (p.zoom / dpr))) : 20;
    for (const panel of paneles) {
      let paginas = 1;
      const vistas = new Set<string>();
      for (let hoja = 0; hoja < paginas; hoja++) {
        const q = medirPanel(panel, p.an, p.al, fila, medir, hoja);
        paginas = q.paginas;
        const donde = `${panel.titulo} en ${an}×${al}@${dpr}, hoja ${hoja}`;
        const cosas = [...q.grilla, ...q.lista, ...(q.paginador ? [q.paginador.antes, q.paginador.despues] : []), ...q.pie, ...(q.cerrar ? [q.cerrar] : [])];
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
        if (panel.grilla) assert.equal(q.grilla.length, 121, donde);
        assert.ok(q.caja.y >= 0 && q.caja.y + q.caja.al <= p.al, donde);
        assert.ok(enfocables(q).length > 0, donde);
      }
      for (const o of panel.lista) assert.ok(vistas.has(o.id), `${panel.titulo}: falta ${o.id}`);
    }
  }
});

test('la bolsa marca la carne pasada y ofrece lo que corresponde', () => {
  const m = cargado();
  m.minuto = 100_000;
  const i = m.jugador.bolsa.findIndex((b) => b.articulo === 'carneCruda');
  const p = armar(m, { tipo: 'bolsa', elegido: i, tirando: false, mensaje: '' });
  assert.equal(p.lista[i]!.icono, 'item-carnePasada');
  assert.ok(p.pie.some((o) => o.id === 'comer') && p.pie.some((o) => o.id === 'vendarse'));
});

test('morir: la pantalla pregunta a la simulación sin tocar el Mundo', () => {
  const m = nuevo();
  m.muerte = { causa: 'bala', minuto: m.minuto };
  const antes = JSON.stringify(m);
  const d = despuesDeMorir(m);
  assert.equal(JSON.stringify(m), antes);
  assert.equal(d.antes, 'marzo de 1797');
  assert.equal(d.despues, 'marzo de 1799');
  assert.ok(armar(m, { tipo: 'anios', paso: 0 }).pie[0]!.activo === false);
});

test('cuadros, figura, signos y rótulos', () => {
  const m = nuevo();
  const f = figuraDe(m);
  assert.equal(f.postura, 'parado');
  m.jugador.durmiendo = true;
  assert.notEqual(claveFigura(figuraDe(m)), claveFigura(f));
  const v = m.vacas[0]!;
  assert.equal(cuadroVaca({ ...v, paso: 2 }), `vaca-${v.variante}-2`);
  assert.equal(cuadroVaca({ ...v, estado: 'muerta' }), `vaca-caida-${v.variante}`);
  assert.equal(signoPeon({ ...m.peones[0]!, estado: 'apunta' }), 'signo-mira');
  assert.equal(signoPeon(m.peones[0]!), null);
  const t = { pos: { x: 0, y: 0 }, nombre: 'Paz', minuto: 0, enterrada: false, tela: 0, bolsa: [], plata: 0 };
  assert.equal(cuadroTumba(m, t), 'resto-0');
  assert.equal(cuadroTumba({ ...m, minuto: 70_000 }, t), 'resto-1');
  assert.equal(cuadroTumba(m, { ...t, enterrada: true }), 'cruz');
  assert.match(rotuloAccion(m, { tipo: 'hablar', quien: 'curandera' }, false), /Sabina/);
});

test('quien sigue sale al azar, dentro de lo que se puede elegir', () => {
  for (const r of [0, 0.5, 0.999]) {
    const p = personaAlAzar('Cruz', () => r);
    assert.notEqual(p.nombre, 'Cruz');
    for (const k of Object.keys(LIMITES) as (keyof Aspecto)[]) assert.ok(p.aspecto[k] >= 0 && p.aspecto[k] < LIMITES[k]);
  }
});

test('ningún botón queda sin respuesta, y lo que la simulación niega se dice', () => {
  const chico = cargado();
  const grande = lleno();
  const casos: [Mundo, Estado[]][] = [[chico, estados(chico)], [grande, estadosNuevos(grande)]];
  chico.muerte = null;
  for (const [m, lista] of casos)
    for (const e of lista) {
      const p = armar(m, e);
      const ids = [...p.lista, ...p.pie].map((o) => o.id).concat(p.cerrar ? ['cerrar'] : [], p.grilla ? ['g:0:0', 'g:10:10'] : []);
      for (const id of ids) {
        const r = responder(m, e, id);
        assert.ok(r, `${p.titulo}: ${id} no hace nada`);
        if (r.a !== 'pedir') continue;
        // La simulación dijo que no y no dio motivo: algo tiene que verse igual.
        const despues: Respuesta = r.luego(false, '');
        if (despues.a === 'panel' && 'mensaje' in despues.estado) assert.ok(despues.estado.mensaje || despues.estado.tipo === 'charla', `${p.titulo}: ${id} falla en silencio`);
      }
    }
  const muerto = cargado();
  muerto.muerte = { causa: 'arbol', minuto: muerto.minuto };
  assert.ok(responder(muerto, { tipo: 'muerte' }, 'anios'));
  assert.ok(responder(muerto, { tipo: 'anios', paso: 2 }, 'heredar'));
});

test('construir: las trece obras, el rancho de tres maneras, y al elegir se pasa a ubicarla', () => {
  const m = nuevo();
  const e: Estado = { tipo: 'construir', elegida: 'pozo' };
  const p = armar(m, e);
  assert.equal(p.lista.length, CLASES_OBRA.length + 2);
  assert.deepEqual(responder(m, e, 'colocar'), { a: 'colocar', obra: 'pozo' });
  assert.ok(armar(m, { tipo: 'bolsa', elegido: 0, tirando: false, mensaje: '' }).pie.some((o) => o.id === 'construir'));
  for (const clase of CLASES_OBRA) {
    const lugar = lugarColocar(m, clase);
    assert.ok(Number.isInteger(lugar.x) && Number.isInteger(lugar.y), clase);
  }
  m.jugador.mirada = { vista: 'frente', espejo: false, paso: 0 };
  assert.ok(lugarColocar(m, 'rancho').y > m.jugador.pos.y + 60, 'el rancho no cae encima de quien lo ubica');
});

test('la marca se pinta casilla por casilla', () => {
  const m = nuevo();
  let e: Estado = { tipo: 'marca', dibujo: [], mensaje: '' };
  assert.equal(armar(m, e).pie.find((o) => o.id === 'guardar')!.activo, false);
  const r = responder(m, e, 'g:10:0');
  assert.ok(r?.a === 'panel' && r.estado.tipo === 'marca');
  e = r.estado;
  assert.ok(e.tipo === 'marca' && bitMarca(e.dibujo, 10, 0) && !bitMarca(e.dibujo, 0, 0) && e.dibujo.length === 11);
  assert.equal(e.dibujo[0], 1);
  assert.equal(pintar(e.dibujo, 10, 0, false)[0], 0);
});

test('cada acción posible tiene su rótulo', () => {
  const m = lleno();
  const acciones: AccionPosible[] = [
    ...(['talar', 'paja', 'levantar', 'reparar', 'marcar', 'cosechar', 'cavarLuz'] as const).map((tarea): AccionPosible => ({ tipo: 'trabajar', tarea, id: 2, avance: 0 })),
    { tipo: 'compas', tarea: 'cortar', pulso: 0, avance: 0 }, { tipo: 'compas', tarea: 'pisar', pulso: 0, avance: 0 },
    { tipo: 'canasto', que: 'levantar' }, { tipo: 'canasto', que: 'volcar' },
    ...m.montones.map((q): AccionPosible => ({ tipo: 'verMonton', monton: q.id })),
    ...m.obras.map((o): AccionPosible => ({ tipo: 'verObra', obra: o.id })),
    { tipo: 'verPerro' }, { tipo: 'convidarPerro' }, { tipo: 'verVisita' }, { tipo: 'verPelea' },
    { tipo: 'verMesa', lugar: 'pago' }, { tipo: 'verCobrador' },
    ...QUIENES.map((quien): AccionPosible => ({ tipo: 'hablar', quien })),
  ];
  // En el renglón del cartel entran unas 45 letras; más largo se parte en dos.
  for (const a of acciones) {
    const r = rotuloAccion(m, a, false);
    assert.ok(r && !r.includes('undefined') && r.length <= 48, `${a.tipo}: "${r}"`);
  }
});

test('lo que se ve de las obras, los montones y el perro', () => {
  const m = lleno();
  const piezas = (o: Obra) => piezasObra(m, o, false, false).map((p) => p.cuadro);
  assert.deepEqual(piezas(obra(1, 'rancho')), ['casa-fondo', 'casa-frente', 'casa-techo']);
  assert.deepEqual(piezas(obra(1, 'corral')), ['corral-obra-fondo', 'corral-obra-frente']);
  assert.deepEqual(piezas(obra(1, 'rancho', 0.5)), ['rancho-obra-2']);
  assert.ok(piezas({ ...obra(1, 'pozo', 0), puesto: { palo: 1 } }).includes('item-palo'));
  assert.deepEqual(piezas(obra(1, 'fogon')), ['fogon-apagado']);
  assert.deepEqual(piezas({ ...obra(1, 'fogon'), hasta: m.minuto + 60 }), ['fogon-0']);
  const q = m.montones[0]!;
  assert.equal(cuadroMonton({ ...q, bolsa: [bulto('damajuana', 2)] }), 'damajuana-suelo');
  assert.equal(cuadroMonton({ ...q, bolsa: [bulto('palo', 5), bulto('galleta')] }), 'lenos');
  assert.equal(cuadroMonton({ ...q, bolsa: [bulto('galleta')] }), 'monton-0');
  assert.equal(cuadroMonton({ ...q, clase: 'pila', bolsa: [bulto('cueroSeco', 9)] }), 'pila-4');
  assert.equal(etapaParral(obra(1, 'parral'), 0), 0);
  // Marzo, tres años después de plantarla.
  assert.equal(etapaParral(obra(1, 'parral'), MINUTOS_DIA * 36), 2);
  assert.equal(cuadroPerro({ ...m.perro, estado: 'queda' }, false), 'perro-echado');
  assert.equal(cuadroPerro({ ...m.perro, estado: 'ladra' }, true), 'perro-ladra');
});

test('la obra que se tiene al lado se abre desde la bolsa aunque la acción haga otra cosa', () => {
  const m = nuevo();
  const bolsa: Estado = { tipo: 'bolsa', elegido: 0, tirando: false, mensaje: '' };
  assert.ok(!armar(m, bolsa).pie.some((o) => o.id === 'ver-obra'));
  m.obras = [{ ...obra(7, 'rancho', 0.5), pos: { x: m.jugador.pos.x, y: m.jugador.pos.y } }];
  assert.equal(armar(m, bolsa).pie.find((o) => o.id === 'ver-obra')!.rotulo, 'Ver el rancho');
  const r = responder(m, bolsa, 'ver-obra');
  assert.ok(r?.a === 'panel' && r.estado.tipo === 'obra' && r.estado.obra === 7);
});

test('en el mapa ningún nombre tapa el dibujo de otro lugar', () => {
  const marco = { x: 0, y: 0, an: 300, al: 200 };
  const medir = (s: string): number => s.length * 6 - 1;
  const a = { nombre: 'Estancia Uno', x: 100, y: 100 }, b = { x: 140, y: 100 };
  const [solo] = acomodarNombres([a], medir, marco, []), [corrido] = acomodarNombres([a], medir, marco, [], [a, b]);
  assert.equal(solo!.x, 109);
  assert.ok(corrido!.x + medir(a.nombre) < 100, 'se corre al otro lado');
  // Rodeado de dibujos no se escribe: al tocarlo igual dice cómo se llama.
  assert.equal(acomodarNombres([a], medir, marco, [], [a, b, { x: 60, y: 100 }, { x: 100, y: 112 }, { x: 100, y: 88 }]).length, 0);
});
