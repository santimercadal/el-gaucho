/** Treinta días con órdenes y pedidos al azar: nada fuera de rango ni fuera del mapa, y siempre igual con la misma semilla. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ASPECTO_INICIAL } from '../src/arte/personaje.ts';
import { TOPE, cargar, guardar, type Almacen } from '../src/sim/guardado.ts';
import { OBJETOS } from '../src/sim/mapa.ts';
import { montado } from '../src/sim/caballos.ts';
import { PAIS } from '../src/sim/pais.ts';
import { puedePlantar, terminar } from '../src/sim/obras.ts';
import { accionPosible, avanzar, heredar, pedir } from '../src/sim/mundo.ts';
import { MINUTOS_DIA, azar } from '../src/sim/tiempo.ts';
import { ARMAS, ARTICULOS, CLASES_OBRA, PRENDAS_CUERPO, type Mundo, type Orden, type Pedido } from '../src/sim/tipos.ts';
import { choque, choqueVaca } from '../src/sim/vivo.ts';
import { ir, prudente } from './bot.ts';
import { nuevo } from './util.ts';

const rango = (v: number, min: number, max: number, que: string): void => { if (!(v >= min && v <= max)) assert.fail(`${que} = ${v}`); };

function revisar(m: Mundo): void {
  const j = m.jugador;
  const libre = choque(m);
  const libreVaca = choqueVaca(m);
  for (const [k, v] of Object.entries(j.cuerpo)) rango(v, 0, 100, k);
  for (const [k, v] of Object.entries(j.males)) rango(v, 0, 1000, k);
  assert.ok(libre(j.pos.x, j.pos.y) || montado(m), `jugador en ${j.pos.x},${j.pos.y}`);
  for (const v of m.vacas) { assert.ok(libreVaca(v.pos.x, v.pos.y), `vaca en ${v.pos.x},${v.pos.y}`); rango(v.faena, 0, 1, 'faena'); }
  for (const p of m.peones) { assert.ok(libre(p.pos.x, p.pos.y), `peón en ${p.pos.x},${p.pos.y}`); rango(p.apunta, 0, 1, 'apunta'); }
  for (const v of m.viboras) assert.ok(libre(v.pos.x, v.pos.y));
  for (const p of PRENDAS_CUERPO) {
    rango(j.ropa[p].agua, 0, 100, p);
    const l = j.ropa[p].lugar;
    if (l) { rango(l.x, PAIS.x0, PAIS.x1, 'colgada x'); rango(l.y, PAIS.y0, PAIS.y1, 'colgada y'); }
  }
  for (const b of j.bolsa) { rango(b.cantidad, 1, 99, b.articulo); rango(b.calidad, 0, 1, 'calidad'); }
  rango(j.bolsa.length, 0, 24, 'bultos');
  rango(j.plata, 0, 99999, 'plata');
  rango(j.chifle, 0, 4, 'chifle');
  rango(m.buscado, 0, 100, 'buscado');
  rango(m.fama, -100, 100, 'fama');
  rango(m.tumbas.length, 0, 6, 'tumbas');
  for (const t of m.tumbas) { rango(t.minuto, 0, m.minuto, 'muerte'); rango(t.tela, 0, 30, 'tela'); assert.equal(typeof t.enterrada, 'boolean'); }
  rango(m.viboras.length, 0, 8, 'víboras');
  rango(m.carneada.avance, 0, 1, 'avance');
  rango(m.obras.length, 0, 40, 'obras');
  rango(m.montones.length, 0, 60, 'montones');
  rango(m.arboles.length, 0, 200, 'árboles');
  rango(m.cortados.length, 0, 80, 'pajonales cortados');
  assert.equal(new Set(m.obras.map((o) => o.id)).size, m.obras.length);
  assert.equal(new Set(m.montones.map((q) => q.id)).size, m.montones.length);
  for (const o of m.obras) { rango(o.avance, 0, 1, o.clase); rango(o.estado, 5, 100, o.clase); rango(o.cueros.length, 0, 4, 'cueros'); rango(o.id, 1, m.serie - 1, 'id'); }
  for (const q of m.montones) {
    rango(q.id, 1, m.serie - 1, 'id');
    rango(q.plata, 0, 99999, 'plata');
    rango(q.bolsa.length, 0, 24, 'bultos');
    for (const b of q.bolsa) { rango(b.cantidad, 1, 99, b.articulo); rango(b.calidad, 0, 1, 'calidad'); }
    if (q.obra === null && q.casa === null && q.clase !== 'escondite') assert.ok(libre(q.pos.x, q.pos.y), `montón en ${q.pos.x},${q.pos.y}`);
  }
}

const memoria = (): Almacen & { valor: string | null } => ({ valor: null, getItem() { return this.valor; }, setItem(_: string, v: string) { this.valor = v; } });

/** Juega con ganas de meterse en líos: va detrás de las cosas, aprieta y pide cualquier cosa. */
export function alAzar(semilla: number, dias: number, control: boolean): { m: Mundo; vidas: number; cuadros: number; ms: number; peor: number; guardados: number; vistos: Set<string> } {
  const m = nuevo(semilla);
  const dado = { semilla: semilla * 7919 };
  const al = <T>(a: readonly T[]): T => a[Math.floor(azar(dado) * a.length)]!;
  // Se cuentan los días jugados: los dos años entre una vida y otra van aparte.
  let jugado = 0;
  let orden: Orden = { dir: { x: 0, y: 0 }, accion: false, agachado: false };
  let meta = { x: 330, y: 330 };
  let modo = 'azar';
  let vidas = 1, cuadros = 0, ms = 0, peor = 0, guardados = 0;
  const vistos = new Set<string>();
  while (jugado < dias * MINUTOS_DIA) {
    if (cuadros % 80 === 0) {
      modo = al(['azar', 'meta', 'meta', 'meta', 'prudente', 'prudente', 'quieto']);
      meta = al([...m.vacas.map((v) => v.pos), ...m.peones.map((p) => p.pos), ...m.viboras.map((v) => v.pos), ...m.vecinos.map((v) => v.pos), ...m.tumbas.map((t) => t.pos), { x: 792, y: 590 }, { x: 300, y: 322 }, { x: 370, y: 560 }, { x: 180, y: 860 }]);
      orden = { dir: { x: al([-1, 0, 1]), y: al([-1, 0, 1]) }, accion: azar(dado) < 0.4, agachado: azar(dado) < 0.15, corre: azar(dado) < 0.3 };
    }
    let o = orden;
    const a = accionPosible(m);
    if (modo === 'prudente') o = prudente(m);
    else if (modo === 'meta') {
      const largo = a?.tipo === 'carnear' || a?.tipo === 'ayudar' || a?.tipo === 'sujetar' || a?.tipo === 'enterrar';
      const accion = !a ? false : a.tipo === 'enlazar' ? cuadros % 40 < 15 : largo ? cuadros % 400 > 5 : cuadros % 20 === 0;
      o = { ...ir(m, meta), accion, agachado: orden.agachado, corre: orden.corre === true };
      if (largo && accion) o.dir = { x: 0, y: 0 };
    } else if (modo === 'quieto') o = { dir: { x: 0, y: 0 }, accion: cuadros % 30 < 15, agachado: false };
    if (a) vistos.add(a.tipo);
    if (azar(dado) < 0.01) {
      const bulto = Math.floor(azar(dado) * 8);
      const prenda = al(PRENDAS_CUERPO);
      pedir(m, al<Pedido>([
        { tipo: 'comer', bulto }, { tipo: 'tirar', bulto: bulto + 4 }, { tipo: 'tomarChifle' }, { tipo: 'usarYuyos' }, { tipo: 'vendarse' }, { tipo: 'sacarse', prenda }, { tipo: 'ponerse', prenda }, { tipo: 'colgar', prenda },
        { tipo: 'vender', bulto }, { tipo: 'comprar', articulo: al(ARTICULOS) }, { tipo: 'curarse' }, { tipo: 'preguntar', tema: `t${bulto}${prenda}` }, { tipo: 'despertar' },
        { tipo: 'llevar', tumba: bulto - 1, que: al([0, 1, 2, -1, 'plata', 'todo'] as const) }, { tipo: 'enterrar', tumba: bulto - 1 },
      ]));
    }
    // Al lado de un muerto, a veces se abre el panel.
    if (a?.tipo === 'recoger' && cuadros % 7 === 0) {
      const pedido: Pedido = azar(dado) < 0.8 ? { tipo: 'llevar', tumba: a.tumba, que: al([0, 1, 'plata', 'todo'] as const) } : { tipo: 'enterrar', tumba: a.tumba };
      if (pedir(m, pedido)) vistos.add(pedido.tipo);
    }
    // El oficio: con qué trabajar, y órdenes de tala, obras y montones con índices cualesquiera.
    if (azar(dado) < 0.004) {
      for (const articulo of ['hacha', al(ARTICULOS), al(ARTICULOS)] as const)
        if (m.jugador.bolsa.length < 20 && !m.jugador.bolsa.some((b) => b.articulo === articulo)) m.jugador.bolsa.push({ articulo, cantidad: articulo === 'hacha' ? 1 : 1 + Math.floor(azar(dado) * 6), nacio: Math.floor(m.minuto), calidad: 1 });
    }
    if (azar(dado) < 0.012) {
      const obra = m.obras.length && azar(dado) < 0.95 ? al(m.obras).id : Math.floor(azar(dado) * 30) - 2;
      const monton = m.montones.length && azar(dado) < 0.95 ? al(m.montones).id : Math.floor(azar(dado) * 30) - 2;
      const bulto = Math.floor(azar(dado) * 8) - 1;
      const cerca = { x: m.jugador.pos.x + al([-60, 0, 60]), y: m.jugador.pos.y + al([-40, 30, 70]) };
      const clase = al(['rancho', 'rancho', ...CLASES_OBRA] as const);
      const pedido = al<Pedido>([
        { tipo: 'plantar', obra: clase, pos: cerca }, { tipo: 'plantar', obra: clase, pos: cerca }, { tipo: 'poner', obra }, { tipo: 'desarmar', obra },
        { tipo: 'meter', monton, bulto }, { tipo: 'meter', monton, bulto: 'plata' }, { tipo: 'sacar', monton, que: al([0, 1, bulto, 'plata', 'todo'] as const) },
        { tipo: 'esconder', que: al([bulto, 'plata'] as const) }, { tipo: 'cavar' }, { tipo: 'cargarCuero', obra, bulto }, { tipo: 'sacarCueros', obra }, { tipo: 'echarLena', obra },
        { tipo: 'fabricar', que: al(['lazo', 'botas', 'cuerda', 'tientos', 'hachaPiedra', 'lanza', 'boleadoras', 'arco', 'flecha', 'honda', 'caronero'] as const) }, { tipo: 'empunar', arma: al([null, ...ARMAS]) }, { tipo: 'airear', monton },
      ]);
      if (pedido.tipo !== 'desarmar' || azar(dado) < 0.3) if (pedir(m, pedido)) vistos.add(pedido.tipo);
      // De vez en cuando una obra empezada queda hecha, como en una minga.
      const o = m.obras.find((q) => q.avance < 1);
      if (o && azar(dado) < 0.05) { terminar(m, o); vistos.add(`hecha:${o.clase}`); }
    }
    // Y a veces se va a buscar un árbol y se lo hacha.
    if (cuadros % 9000 === 1500 && m.jugador.bolsa.some((b) => b.articulo === 'hacha')) {
      const arboles = OBJETOS.map((q, i) => ({ q, i })).filter(({ q }) => q.tipo === 'tala' || q.tipo === 'sauce');
      const { q } = al(arboles);
      if (choque(m)(q.x - 16, q.y)) {
        m.jugador.pos = { x: q.x - 16, y: q.y };
        for (let i = 0; i < 200 && !m.muerte; i++) for (const a of avanzar(m, { dir: { x: 0, y: 0 }, accion: i > 0, agachado: false }, 0.05)) vistos.add(a.tipo);
      }
    }
    // La posición propuesta tiene que ser la misma que valida el guardado.
    if (cuadros % 500 === 0) puedePlantar(m, al(CLASES_OBRA), m.jugador.pos);
    const reloj = m.minuto;
    if (cuadros % 30000 === 29999) { m.jugador.cuerpo.salud = 0.001; m.jugador.cuerpo.agua = 0; }
    const antes = performance.now();
    const avisos = avanzar(m, o, 0.05);
    const tardo = performance.now() - antes;
    ms += tardo;
    peor = Math.max(peor, tardo);
    jugado += m.minuto - reloj;
    for (const q of avisos) vistos.add(q.tipo);
    cuadros++;
    if (cuadros % 20 === 0) revisar(m);
    if (control && cuadros % 4000 === 0) {
      const disco = memoria();
      assert.ok(guardar(m, disco), 'no guardó');
      assert.ok(disco.valor!.length <= TOPE);
      // Guardar y cargar no cambia nada de un mundo sano, salvo lo que nace con la zona, que vuelve solo, y que un muerto ya no está montado.
      assert.deepEqual(cargar(disco), { ...m, caballos: m.caballos.filter((c) => c.id >= 0).map((c) => (m.muerte && c.estado === 'montado' ? { ...c, estado: 'queda' } : c)), bichos: [], gente: [], cruce: null });
      guardados++;
    }
    if (m.muerte) {
      vistos.add(`muerte:${m.muerte.causa}`);
      heredar(m, 'Ñata', ASPECTO_INICIAL);
      vidas++;
      revisar(m);
      assert.equal(m.buscado, 0);
      for (const t of m.tumbas) { assert.ok(choque(m)(t.pos.x, t.pos.y)); vistos.add(t.enterrada ? 'tumba:cruz' : 'tumba:cuerpo'); }
    }
  }
  revisar(m);
  return { m, vidas, cuadros, ms, peor, guardados, vistos };
}

/** Una semilla por archivo: node corre los archivos a la vez. */
export function treintaDias(semilla: number): void {
  test(`30 días al azar, semilla ${semilla}: todo en rango y en lugares posibles`, (t) => {
    const r = alAzar(semilla, 30, true);
    const promedio = r.ms / r.cuadros;
    t.diagnostic(`${r.cuadros} cuadros, ${r.vidas} vidas, ${r.guardados} guardados, ${(promedio * 1000).toFixed(1)} µs por cuadro, el peor ${r.peor.toFixed(1)} ms`);
    t.diagnostic([...r.vistos].sort().join(' '));
    assert.ok(promedio < 0.2, `${promedio} ms por cuadro`);
  });
}
