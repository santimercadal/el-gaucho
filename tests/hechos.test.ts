import { test } from 'node:test';
import assert from 'node:assert/strict';
import { desdeCharlaHechos } from '../src/escenas/elegir-hechos.ts';
import { botonesHechos } from '../src/escenas/paneles-hechos.ts';
import type { Estado } from '../src/escenas/paneles.ts';
import { EXODO, minutoDelMes } from '../src/sim/campanas.ts';
import { NOTICIAS, laNoticia, llegaA, noticiasEn } from '../src/sim/charla-hechos.ts';
import { respuestaDe } from '../src/sim/charla-pais.ts';
import { aTexto, deTexto } from '../src/sim/guardado.ts';
import { INGLESES, PUESTOS_INGLESES, familiaEn, hombreDeLaPlaya, laPlaya } from '../src/sim/hechos-escenas.ts';
import { CERRITO, LLEGA, andan, avanceColumna, enRuta, fogonColumna, guiaColumna, puntaColumna, recorrido } from '../src/sim/hechos-exodo.ts';
import { seFueDelPago, carestia } from '../src/sim/hechos-pais.ts';
import { corrales, prioridadDe } from '../src/sim/hechos-tierra.ts';
import { accionHechos, apuntarHecho, figurantesHechos, tierraDada, utileriaHechos } from '../src/sim/hechos.ts';
import { heredar, pedir } from '../src/sim/mundo.ts';
import { danar } from '../src/sim/cuerpo.ts';
import { SITUACION, TIERRA } from '../src/sim/numeros-hechos.ts';
import { orillaHonda, pasoEn } from '../src/sim/terreno.ts';
import { MINUTOS_DIA, mes, mesDe } from '../src/sim/tiempo.ts';
import { SITUACIONES } from '../src/sim/tipos-hechos.ts';
import type { Forastero, Mundo, Obra } from '../src/sim/tipos.ts';
import { LUGARES_CIUDAD } from '../src/sim/traza.ts';
import { contesta, entra } from './paneles-util.ts';
import { APRETAR, correr, despejar, nuevo, poner } from './util.ts';
import { armar } from '../src/escenas/paneles.ts';

const hora = (anio: number, m: number, h = 10): number => minutoDelMes(mes(anio, m)) + h * 60;
function en(minuto: number, pos = { x: 1000, y: 900 }, semilla = 1): Mundo {
  const m = nuevo(semilla);
  m.minuto = minuto;
  despejar(m);
  poner(m, pos);
  return m;
}
const paso = (m: Mundo): void => void correr(m, 0.1);
const pide = (m: Mundo, que: string, dato?: string): boolean => pedir(m, { tipo: 'campana', de: 'hechos', que, ...(dato ? { dato } : {}) });
const apuntes = (m: Mundo): string => m.apuntes.map((q) => q.texto).join(' | ');
function ante(m: Mundo, oficio: Forastero['oficio'], sitio = 'intramuros'): Forastero {
  const g: Forastero = { quien: `${sitio}:${oficio}`, sitio, oficio, nombre: 'Alguien', aspecto: m.aspecto, pos: { x: m.jugador.pos.x + 10, y: m.jugador.pos.y }, mirada: { vista: 'frente', espejo: false, paso: 0 } };
  m.gente = [g];
  return g;
}
const obra = (m: Mundo, clase: 'rancho' | 'corral'): void => {
  m.obras.push({ id: m.obras.length + 1, clase, pos: { x: 500 + m.obras.length * 80, y: 500 }, avance: 1, puesto: {} } as unknown as Obra);
};

// ---------- El Éxodo ----------
test('el recorrido del Éxodo va por tierra o por pasos, y llega a tiempo', () => {
  const { largo } = recorrido();
  for (let d = 0; d <= largo; d += 40) {
    const p = enRuta(d);
    assert.ok(orillaHonda(p.x, p.y) > -2 || pasoEn(p.x, p.y), `agua en ${Math.round(p.x)},${Math.round(p.y)} (a ${Math.round(d)} de la salida)`);
  }
  assert.equal(avanceColumna(minutoDelMes(EXODO.sale)), 0);
  assert.ok(LLEGA < minutoDelMes(EXODO.llega) + MINUTOS_DIA);
  assert.equal(avanceColumna(LLEGA), largo);
  let antes = 0;
  for (let t = minutoDelMes(EXODO.sale); t <= LLEGA; t += 60) {
    const s = avanceColumna(t);
    assert.ok(s >= antes);
    antes = s;
  }
});

test('la columna anda de día, de noche hace fogón, y lejos no hay nada', () => {
  const dia = hora(1811, 12);
  const m = en(dia, puntaColumna(dia));
  assert.ok(andan(dia));
  assert.ok(figurantesHechos(m).length >= 15 && figurantesHechos(m).length <= 22);
  assert.equal(utileriaHechos(m).filter((u) => u.cuadro === 'carreta').length, 6);
  assert.ok(new Set(figurantesHechos(m).map((f) => `${JSON.stringify(f.aspecto)}${f.caballo}${f.postura}`)).size <= 10);
  m.minuto = hora(1811, 12, 22);
  poner(m, fogonColumna(m.minuto));
  assert.ok(utileriaHechos(m).some((u) => u.cuadro === 'fogata'));
  poner(m, { x: 1000, y: 900 });
  assert.equal(figurantesHechos(m).length, 0);
});

test('irse con la columna, marchar hasta el fogón y llegar al Ayuí', () => {
  const t = hora(1811, 12);
  const m = en(t, guiaColumna(t));
  paso(m);
  assert.match(apuntes(m), /columna que va con Artigas/);
  assert.equal(accionHechos(m)?.tipo, 'verCampana');
  assert.ok(pide(m, 'seguir'));
  assert.ok(m.gesta.exodo.va);
  poner(m, guiaColumna(m.minuto));
  assert.ok(pide(m, 'marchar'), 'marchar');
  assert.ok(!andan(m.minuto));
  assert.ok(Math.hypot(m.jugador.pos.x - fogonColumna(m.minuto).x, m.jugador.pos.y - fogonColumna(m.minuto).y) < 300);
  m.minuto = LLEGA - 2;
  poner(m, enRuta(recorrido().largo - 100));
  correr(m, 2);
  assert.equal(m.gesta.exodo.va, false);
  assert.match(apuntes(m), /Llegaste al Ayuí/);
});

test('las situaciones salen de a una, sin repetirse', () => {
  const t = hora(1811, 12);
  const m = en(t, puntaColumna(t));
  const vistas = new Set<string>();
  for (let i = 0; i < SITUACIONES.length; i++) {
    m.minuto = hora(1811, 12) + i * 400;
    m.gesta.exodo.proxima = 0;
    m.gesta.exodo.ahora = null;
    poner(m, enRuta(avanceColumna(m.minuto) - 150));
    paso(m);
    const q = m.gesta.exodo.ahora as { que: string } | null;
    assert.ok(q, `vuelta ${i}`);
    vistas.add(q.que);
  }
  assert.equal(vistas.size, SITUACIONES.length);
});

for (const que of SITUACIONES) {
  test(`situación del Éxodo: ${que}`, () => {
    const t = hora(1812, 1);
    const pos = enRuta(avanceColumna(t) - 600);
    const m = en(t, pos);
    m.gesta.hizo.push('vioExodo');
    m.gesta.exodo.hechas = [...SITUACIONES];
    m.gesta.exodo.ahora = { que, pos: { ...pos }, desde: t };
    assert.ok(utileriaHechos(m).length + figurantesHechos(m).length > 0);
    const fama = m.fama;
    if (SITUACION[que].segundos) {
      assert.equal(accionHechos(m)?.tipo, 'gesta');
      correr(m, SITUACION[que].segundos + 1, APRETAR);
      assert.ok(m.fama > fama);
    } else {
      assert.equal(accionHechos(m)?.tipo, 'verCampana');
      contesta(m, { tipo: 'campana', de: 'hechos', vista: que, mensaje: '' } as Estado);
      entra(armar(m, { tipo: 'campana', de: 'hechos', vista: que, mensaje: '' } as Estado));
      m.jugador.bolsa = [{ articulo: 'galleta', cantidad: 2, nacio: m.minuto, calidad: 100 }];
      m.gesta.exodo.ahora = { que, pos: { ...m.jugador.pos }, desde: m.minuto };
      assert.ok(pide(m, 'darComida'));
      assert.ok(m.fama > fama);
    }
    assert.equal(m.gesta.exodo.ahora, null);
  });
}

test('el pago se vacía con el Éxodo y después vuelven', () => {
  let alguno = false;
  for (let semilla = 1; semilla <= 4; semilla++) {
    const m = en(minutoDelMes(EXODO.sale) + 600, undefined, semilla);
    paso(m);
    const idos = m.gesta.pago!;
    assert.ok(idos);
    assert.ok(!idos.some((q) => q.quien === 'pulpero'));
    for (const q of idos) {
      alguno = true;
      assert.ok(seFueDelPago(m, q.quien));
      assert.ok(!m.vecinos.find((v) => v.quien === q.quien)?.presente);
    }
    m.minuto = minutoDelMes(EXODO.vuelve) + 14 * MINUTOS_DIA;
    paso(m);
    for (const q of idos) assert.ok(!seFueDelPago(m, q.quien), q.quien);
  }
  assert.ok(alguno);
});

// ---------- La tierra ----------
function pedida(plata = 10, t = hora(1815, 10)): Mundo {
  const m = en(t);
  m.jugador.plata = plata;
  ante(m, 'alcalde', 'pueblo-florida');
  assert.ok(pide(m, 'tierra'));
  return m;
}

test('la tierra: se pide, se puebla y queda dada', () => {
  const m = pedida();
  assert.ok(tierraDada(m));
  assert.equal(m.gesta.tierra.estado, 'plazo');
  assert.ok(mesDe(m.gesta.tierra.vence) - mesDe(m.minuto) >= 2);
  assert.ok(!pide(m, 'tierra'));
  obra(m, 'rancho');
  obra(m, 'corral');
  obra(m, 'corral');
  assert.equal(corrales(m), TIERRA.corrales);
  m.minuto += 61;
  paso(m);
  assert.equal(m.gesta.tierra.estado, 'dada');
  assert.ok(tierraDada(m));
  // Con la tierra dada no hay hombre del papel.
  m.minuto += 40 * MINUTOS_DIA;
  m.gesta.hizo.push('revalido');
  m.visita = { tipo: 'dueno', pos: { x: 900, y: 900 }, estado: 'viene', pide: 100 } as Mundo['visita'];
  paso(m);
  assert.equal(m.visita?.estado, 'seVa');
});

test('la tierra: el que no puebla la pierde; el que empezó tiene prórroga', () => {
  const m = pedida();
  m.minuto = m.gesta.tierra.vence + 1;
  paso(m);
  assert.equal(m.gesta.tierra.estado, 'perdida');
  assert.ok(!tierraDada(m));
  const n = pedida();
  obra(n, 'corral');
  n.minuto = n.gesta.tierra.vence + 1;
  paso(n);
  assert.equal(n.gesta.tierra.estado, 'plazo');
  assert.ok(n.gesta.tierra.prorroga);
  n.minuto = n.gesta.tierra.vence + 1;
  paso(n);
  assert.equal(n.gesta.tierra.estado, 'perdida');
});

test('la tierra: con plata se espera turno, y hay orden de prioridad', () => {
  const m = pedida(TIERRA.holgado + 50);
  assert.equal(m.gesta.tierra.estado, 'espera');
  m.minuto = m.gesta.tierra.vence + 1;
  paso(m);
  assert.equal(m.gesta.tierra.estado, 'plazo');
  const n = en(hora(1815, 10));
  n.jugador.plata = 0;
  n.aspecto = { ...n.aspecto, piel: 3 };
  assert.equal(prioridadDe(n), 'primero');
});

test('la tierra con los años: los portugueses la anulan y en 1825 se vuelve a discutir', () => {
  const m = pedida();
  m.gesta.tierra.estado = 'dada';
  m.minuto = hora(1818, 1);
  paso(m);
  assert.ok(m.gesta.tierra.anulada);
  assert.ok(!tierraDada(m));
  m.minuto = hora(1826, 1);
  ante(m, 'alcalde', 'pueblo-florida');
  assert.ok(botonesHechos(m, m.gente[0]!.quien).some((o) => o.id === 'hechos-suerte'));
  assert.ok(pide(m, 'revalidar'));
  assert.ok(tierraDada(m));
  paso(m);
  assert.ok(!m.gesta.tierra.anulada);
  danar(m, 1000, 'bala');
  heredar(m, 'Otro', m.aspecto);
  assert.ok(!m.muerte);
  assert.equal(m.gesta.tierra.estado, 'no');
});

// ---------- Los ingleses ----------
test('los ingleses: de febrero a setiembre de 1807, y después nada', () => {
  const plaza = LUGARES_CIUDAD.plaza;
  const m = en(hora(1807, 4), { x: plaza.x, y: plaza.y });
  assert.ok(figurantesHechos(m).some((f) => f.uniforme === 'ingles'));
  assert.ok(utileriaHechos(m).some((u) => u.cuadro === 'bandera-ingles'));
  paso(m);
  assert.match(apuntes(m), /bandera inglesa/);
  poner(m, PUESTOS_INGLESES.generos);
  m.jugador.plata = 50;
  assert.ok(pide(m, 'comprar', 'facon'));
  assert.equal(m.jugador.plata, 42);
  assert.ok(pide(m, 'negarAgua'));
  assert.ok(!pide(m, 'venderAgua'));
  m.minuto = minutoDelMes(INGLESES.embarcan) + 600;
  assert.ok(utileriaHechos(m).some((u) => u.cuadro === 'lanchon'));
  for (const t of [hora(1807, 1), hora(1807, 11)]) {
    m.minuto = t;
    assert.ok(!figurantesHechos(m).some((f) => f.uniforme === 'ingles'), String(t));
  }
});

// ---------- La Agraciada ----------
test('la Agraciada: de noche, en tierra firme, con lanchones y gente que baja', () => {
  const punto = laPlaya().pos;
  assert.ok(orillaHonda(punto.x, punto.y) > 0);
  const m = en(hora(1825, 4, 20), hombreDeLaPlaya());
  m.caballos = [];
  assert.ok(utileriaHechos(m).some((u) => u.cuadro === 'lanchon-remo'));
  const antes = figurantesHechos(m).length;
  assert.equal(accionHechos(m)?.tipo, 'verCampana');
  assert.ok(pide(m, 'esperarPlaya'));
  assert.ok(m.minuto >= hora(1825, 4, 23));
  m.minuto = hora(1825, 4, 25);
  assert.ok(utileriaHechos(m).some((u) => u.cuadro === 'lanchon'));
  assert.ok(figurantesHechos(m).length > antes + 8);
  poner(m, hombreDeLaPlaya());
  paso(m);
  assert.match(apuntes(m), /Agraciada/);
  m.caballos = [{ ...nuevo().caballos[0]!, id: 900, dueno: 'mio', estado: 'sigue', carga: [], pos: { ...m.jugador.pos } } as Mundo['caballos'][number]];
  assert.ok(pide(m, 'darCaballo'));
  assert.equal(m.caballos.length, 0);
  m.minuto = hora(1825, 4, 34);
  assert.equal(figurantesHechos(m).length, 0);
});

// ---------- Las Misiones y la paz ----------
test('las familias de las Misiones bajan, y se les puede dar de comer', () => {
  const t = hora(1828, 9, 12);
  const q = familiaEn(0, t)!;
  assert.ok(q);
  const m = en(t, q.pos);
  assert.ok(figurantesHechos(m).length >= 4);
  paso(m);
  m.jugador.bolsa = [{ articulo: 'galleta', cantidad: 2, nacio: m.minuto, calidad: 100 }];
  poner(m, familiaEn(0, m.minuto)!.pos);
  assert.ok(pide(m, 'ayudarFamilia'));
  assert.ok(!pide(m, 'ayudarFamilia'));
  assert.equal(familiaEn(0, hora(1829, 3)), null);
});

test('la paz llega en un chasque', () => {
  const m = en(hora(1828, 10));
  m.cruce = null;
  paso(m);
  assert.equal((m.cruce as { clase: string } | null)?.clase, 'chasque');
  assert.ok(m.gesta.hizo.includes('chasquePaz'));
});

// ---------- Las noticias ----------
test('las noticias tardan según la distancia', () => {
  const q = laNoticia('ingleses')!;
  const cerca = llegaA(q, q.pos);
  const lejos = llegaA(q, { x: q.pos.x - 60000, y: q.pos.y - 60000 });
  assert.ok(cerca > minutoDelMes(q.mes));
  assert.ok(lejos > cerca + MINUTOS_DIA / 2);
  assert.notEqual(noticiasEn(cerca - 1, q.pos)[0]!.id, 'ingleses');
  assert.equal(noticiasEn(cerca + 1, q.pos)[0]!.id, 'ingleses');
  assert.equal(new Set(NOTICIAS.map((n) => n.id)).size, NOTICIAS.length);
});

test('preguntar las noticias las deja en el almanaque como contadas, una sola vez', () => {
  const m = en(hora(1807, 5), { x: LUGARES_CIUDAD.plaza.x, y: LUGARES_CIUDAD.plaza.y });
  const g = ante(m, 'aguatero');
  assert.ok(respuestaDe(m, g.quien, 'noticias').join(' ').includes('ingleses'));
  assert.ok(pedir(m, { tipo: 'preguntarA', quien: g.quien, tema: 'noticias' }));
  const n = m.apuntes.length;
  assert.match(apuntes(m), /Te contaron: Los ingleses tomaron Montevideo/);
  m.gente = [g];
  pedir(m, { tipo: 'preguntarA', quien: g.quien, tema: 'noticias' });
  assert.equal(m.apuntes.length, n);
  apuntarHecho(m, 'Estabas ahí.', true);
  assert.equal(m.apuntes[m.apuntes.length - 1]!.texto, 'Estabas ahí.');
});

test('con guerra suben los precios', () => {
  assert.equal(carestia(hora(1800, 1)), 1);
  assert.ok(carestia(hora(1818, 1)) > 1);
});

// ---------- Paneles ----------
test('los paneles entran en la pantalla y contestan', () => {
  const casos: [Mundo, string, Forastero['oficio'], string][] = [];
  const caso = (t: number, vista: string, oficio: Forastero['oficio'] = 'cura', pos?: { x: number; y: number }): void => {
    const m = en(t, pos);
    const g = ante(m, oficio);
    casos.push([m, vista, oficio, g.quien]);
  };
  const t = hora(1811, 12);
  caso(t, 'columna', 'cura', guiaColumna(t));
  caso(t, 'dondeColumna');
  caso(hora(1815, 10), 'suerte');
  caso(hora(1807, 4), 'generos');
  caso(hora(1807, 4), 'diario');
  for (const oficio of ['aguatero', 'tendera', 'pulpero', 'lavandera', 'barraquero', 'cura', 'capataz'] as const) caso(hora(1807, 4), 'ingleses', oficio);
  caso(hora(1825, 4, 24), 'playa', 'cura', hombreDeLaPlaya());
  caso(hora(1825, 3), 'dondePlaya');
  caso(hora(1828, 9), 'familias');
  for (const [m, vista, , quien] of casos) {
    const directo = ['columna', 'generos', 'diario', 'playa', 'familias'].includes(vista);
    const e = { tipo: 'campana', de: 'hechos', vista, mensaje: '', ...(directo ? {} : { dato: quien }) } as Estado;
    entra(armar(m, e));
    contesta(m, e);
    assert.ok(desdeCharlaHechos(m, quien, `hechos-${vista}`));
  }
});

// ---------- Guardado ----------
test('lo guardado vuelve igual, y lo roto no rompe', () => {
  const m = pedida();
  m.gesta.sabe.push('ingleses');
  m.gesta.pago = [{ quien: 'paisano', vuelve: minutoDelMes(EXODO.vuelve) }];
  m.gesta.exodo.ahora = { que: 'parto', pos: { ...CERRITO }, desde: m.minuto };
  const vuelto = deTexto(aTexto(m)!)!;
  assert.deepEqual(vuelto.gesta, m.gesta);
  for (const roto of [null, 7, 'x', [], { sabe: 'no', exodo: { ahora: { que: 'dragón', pos: { x: 1e12 } }, hechas: [1, null] }, pago: [{ quien: 'nadie' }, null], tierra: { estado: 'mía', vence: -5 }, hizo: [{}, 'otra'] }]) {
    const dato = JSON.parse(aTexto(m)!) as Record<string, unknown>;
    const caja = (typeof dato.mundo === 'object' && dato.mundo ? dato.mundo : dato) as Record<string, unknown>;
    caja.gesta = roto;
    const r = deTexto(JSON.stringify(dato))!;
    assert.ok(r, String(roto));
    assert.equal(r.gesta.tierra.estado, 'no');
    assert.equal(r.gesta.exodo.ahora, null);
    assert.deepEqual(r.gesta.hizo, []);
    correr(r, 0.2);
  }
});
