import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ANILLOS, adentro, colaNueva, correrCola, disponer, encolar, envolver, escalonNoche, franjasDeNoche, moverFoco, seTocan, VISIBLES } from '../src/escenas/logica.ts';
import { claveFigura, cuadroTumba, cuadroVaca, figuraDe, personaAlAzar, rotuloAccion, signoPeon } from '../src/escenas/mundo-vista.ts';
import { armar, despuesDeMorir, type Estado, type Panel } from '../src/escenas/paneles.ts';
import { enfocables, medirPanel } from '../src/escenas/ventana-medidas.ts';
import { calcularPantalla } from '../src/plataforma/pantalla.ts';
import { LIMITES, type Aspecto } from '../src/arte/personaje.ts';
import { temas, respuesta } from '../src/sim/charla.ts';
import { QUIENES } from '../src/sim/vecinos.ts';
import type { Mundo } from '../src/sim/tipos.ts';
import { nuevo } from './util.ts';

const medir = (s: string): number => s.length * 6 - 1;
/** Los tres tamaños que se prueban, con y sin dedo. */
const PANTALLAS = [[1280, 720, 1, false], [375, 812, 3, true], [360, 640, 3, true], [812, 375, 3, true], [375, 812, 1, true], [812, 375, 1, true]] as const;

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
    const botones = Object.values(d.botones);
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
  const paneles: Panel[] = [
    ...estados(m).map((e) => armar(m, e)),
    armar(muerto, { tipo: 'muerte' }),
    armar(muerto, { tipo: 'anios', paso: 2 }),
  ];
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
  const f = figuraDe(m, false);
  assert.equal(f.postura, 'parado');
  m.jugador.durmiendo = true;
  assert.notEqual(claveFigura(figuraDe(m, false)), claveFigura(f));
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
