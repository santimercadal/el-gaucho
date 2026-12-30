/** Etapa 5: males hondos, remedios, yuyos, almanaque y dejar pasar una estación. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { almanaque, comidaQueAlcanza, estacionPosible } from '../src/sim/almanaque.ts';
import { avisosDe } from '../src/sim/avisos.ts';
import { dar } from '../src/sim/bolsa.ts';
import { cambiarClima, llueve } from '../src/sim/clima.ts';
import { danar, envejecerCuerpo, ponerMal } from '../src/sim/cuerpo.ts';
import { aTexto, deTexto, validarMundo } from '../src/sim/guardado.ts';
import { heredar, pasarMinutos, pedir } from '../src/sim/mundo.ts';
import { CLIMA, COMIDA } from '../src/sim/numeros.ts';
import { CORAL, HERIDA, HONDO, PECHO, REMEDIO, YUYO } from '../src/sim/numeros-salud.ts';
import { accionYuyo, correrMales, correrSalud, juntado, juntarYuyo, moverSalud } from '../src/sim/salud.ts';
import { orillaAgua } from '../src/sim/mapa.ts';
import { SITIOS } from '../src/sim/sitios.ts';
import { tierraAhi } from '../src/sim/terreno.ts';
import { MINUTOS_DIA, MINUTOS_POR_SEGUNDO, azar, fecha } from '../src/sim/tiempo.ts';
import type { Aviso, MalHondo, Mundo, Obra } from '../src/sim/tipos.ts';
import { moverViboras, sembrarViboras } from '../src/sim/viboras.ts';
import { objetosDeZona, TROZO } from '../src/sim/zonas.ts';
import { carteles, despejar, nuevo } from './util.ts';

const nuevoSolo = (semilla = 1): Mundo => { const m = nuevo(semilla); despejar(m); m.vecinos = []; return m; };
const sacar = (m: Mundo): Aviso[] => avisosDe(m).splice(0);
const bien = (m: Mundo): void => { Object.assign(m.jugador.cuerpo, { comida: 100, agua: 100, sueno: 100, calor: 100 }); };
/** Corre los males (y el reloj) con el cuerpo atendido, hasta que se cure, se muera o pase el tiempo. */
function sufrir(m: Mundo, mal: MalHondo, segundos: number, andando = false, cada?: () => void): number {
  for (let t = 0; t < segundos; t += 1) {
    if (m.muerte || m.jugador.males[mal] === undefined) return t;
    cada?.();
    bien(m);
    m.minuto += MINUTOS_POR_SEGUNDO;
    correrMales(m, 1, andando);
  }
  return segundos;
}
const conMal = (mal: MalHondo, semilla = 1): Mundo => { const m = nuevoSolo(semilla); m.jugador.males[mal] = HONDO.arranca[mal]; return m; };
const RANCHO = { x: 700 + 8, y: 440 };
const obra = (id: number, clase: Obra['clase'], x: number, y: number): Obra => ({ id, clase, pos: { x, y }, puesto: {}, avance: 1, estado: 100, cueros: [], sol: 0, desde: 0, hasta: 0, cosecha: 0 });
function sabina(m: Mundo): void { m.vecinos = [{ quien: 'curandera', pos: { x: m.jugador.pos.x + 20, y: m.jugador.pos.y }, mirada: { vista: 'frente', espejo: false, paso: 0 }, presente: true }]; }

for (const mal of ['infeccion', 'descompostura', 'pulmonia'] as const) {
  test(`${mal}: sin tratar mata, pero avisa dos veces y da más de un día`, () => {
    const m = conMal(mal);
    const antes = sacar(m).length;
    assert.equal(antes >= 0, true);
    const t = sufrir(m, mal, 3000);
    assert.equal(m.muerte?.causa, mal);
    assert.ok(t >= 600, `murió en ${t} s`);
    const dijo = carteles(sacar(m));
    assert.ok(dijo.split('|').filter((c) => c.trim()).length >= 2, dijo);
  });
  test(`${mal}: con poca salud tampoco mata antes de ser grave`, () => {
    const m = conMal(mal);
    m.jugador.cuerpo.salud = 16;
    assert.ok(sufrir(m, mal, 3000) >= 540);
    assert.equal(m.muerte?.causa, mal);
  });
}

/** Tratando cada vez que se puede. */
function tratar(m: Mundo, mal: MalHondo, que: () => void): number {
  let t = 0;
  for (; t < 1800 && m.jugador.males[mal] !== undefined && !m.muerte; t++) {
    if (t % 150 === 0) que();
    sufrir(m, mal, 1);
  }
  return t;
}

test('infección, descompostura y pulmonía: bien tratadas se curan en uno o dos días', () => {
  const casos = [
    ['infeccion', (m: Mundo) => { dar(m, 'damajuana', 1); pedir(m, { tipo: 'lavarse', con: 'vino' }); }],
    ['descompostura', (m: Mundo) => { dar(m, 'marcela', 1); pedir(m, { tipo: 'remedio', que: 'marcela' }); }],
    ['pulmonia', (m: Mundo) => { dar(m, 'guaco', 1); pedir(m, { tipo: 'remedio', que: 'guaco' }); }],
  ] as const;
  for (const [mal, remedio] of casos) {
    for (let semilla = 1; semilla <= 8; semilla++) {
      const m = conMal(mal, semilla);
      const t = tratar(m, mal, () => remedio(m));
      assert.equal(m.muerte, null, `${mal} ${semilla}`);
      assert.equal(m.jugador.males[mal], undefined, `${mal} ${semilla}: ${m.jugador.males[mal]}`);
      assert.ok(t <= 1200, `${mal} tardó ${t}`);
    }
  }
});

test('el remedio equivocado empeora y no se toma de a diez', () => {
  for (const [mal, que] of [['infeccion', 'marcela'], ['descompostura', 'guaco'], ['pulmonia', 'marcela'], ['viruela', 'guaco'], ['coral', 'marcela']] as const) {
    const m = conMal(mal);
    dar(m, que, 1);
    const antes = m.jugador.males[mal]!;
    assert.ok(pedir(m, { tipo: 'remedio', que }));
    assert.ok(m.jugador.males[mal]! > antes, mal);
  }
  const yuyos = conMal('pulmonia');
  dar(yuyos, 'yuyos', 1);
  assert.ok(pedir(yuyos, { tipo: 'usarYuyos' }));
  assert.ok(yuyos.jugador.males.pulmonia! > HONDO.arranca.pulmonia);
  const m = conMal('pulmonia');
  dar(m, 'guaco', 3);
  assert.ok(pedir(m, { tipo: 'remedio', que: 'guaco' }));
  assert.equal(pedir(m, { tipo: 'remedio', que: 'guaco' }), false);
  m.minuto += REMEDIO.cada;
  assert.ok(pedir(m, { tipo: 'remedio', que: 'guaco' }));
  assert.equal(pedir(nuevoSolo(), { tipo: 'remedio', que: 'guaco' }), false);
});

test('herida: sucia se infecta seguido y avisa antes; lavada y tapada, casi nunca', () => {
  let sucias = 0;
  let cuidadas = 0;
  for (let semilla = 1; semilla <= 60; semilla++) {
    for (const cuida of [false, true]) {
      const m = nuevoSolo(semilla * 7919);
      danar(m, 20, 'bala');
      assert.ok(m.salud.herida);
      if (cuida) { assert.ok(pedir(m, { tipo: 'lavarse', con: 'agua' })); assert.ok(pedir(m, { tipo: 'vendarse' })); }
      sacar(m);
      const salta = (min: number): void => { const antes = m.minuto; m.minuto += min; correrSalud(m, antes); };
      salta(HERIDA.avisa);
      assert.equal(carteles(sacar(m)).includes('colorada y late'), !cuida);
      salta(HERIDA.infecta - HERIDA.avisa);
      if (m.jugador.males.infeccion !== undefined) cuida ? cuidadas++ : sucias++;
    }
  }
  assert.ok(sucias > 30, `${sucias}`);
  assert.ok(cuidadas < 8, `${cuidadas}`);
  const m = nuevoSolo();
  danar(m, 2, 'bala');
  danar(m, 20, 'veneno');
  assert.equal(m.salud.herida, null);
});

test('descompostura: agua de creciente sí, arroyo limpio no', () => {
  const tomar = (crecida: number, semilla: number): boolean => {
    const m = nuevoSolo(semilla);
    m.obras = [];
    let p = { x: 0, y: 0 };
    for (let x = 0; x < 2000; x += 4) for (let y = 0; y < 1500; y += 4) if (!p.x && orillaDe(x, y)) p = { x, y };
    m.jugador.pos = p;
    m.jugador.cuerpo.agua = 40;
    m.crecida.chica = crecida;
    moverSalud(m, 0.05);
    m.jugador.cuerpo.agua = 75;
    moverSalud(m, 0.05);
    return m.salud.incuba.some((q) => q.mal === 'descompostura');
  };
  let sucia = 0;
  let limpia = 0;
  for (let s = 1; s <= 40; s++) { if (tomar(80, s * 977)) sucia++; if (tomar(0, s * 977)) limpia++; }
  assert.ok(sucia > 8 && sucia < 32, `${sucia}`);
  assert.equal(limpia, 0);
});

test('pulmonía: el enfriamiento que se deja estar', () => {
  let salio = 0;
  for (let s = 1; s <= 30; s++) {
    const m = nuevoSolo(s * 313);
    ponerMal(m, 'enfriado', 100);
    const salta = (min: number): void => { const antes = m.minuto; m.minuto += min; correrSalud(m, antes); };
    salta(1);
    salta(PECHO.aguanta / 2);
    assert.ok(carteles(sacar(m)).includes('tos'));
    salta(PECHO.aguanta / 2);
    if (m.jugador.males.pulmonia !== undefined) salio++;
  }
  assert.ok(salio > 12 && salio < 30, `${salio}`);
  const m = nuevoSolo();
  ponerMal(m, 'enfriado', 100);
  correrSalud(m, m.minuto);
  delete m.jugador.males.enfriado;
  correrSalud(m, m.minuto);
  assert.deepEqual(m.salud.incuba, []);
});

test('viruela: con cuidado se sale más de la mitad de las veces, y deja inmune', () => {
  const sobreviven = (cuidado: boolean): number => {
    let n = 0;
    for (let s = 1; s <= 60; s++) {
      const m = conMal('viruela', s * 4241);
      if (cuidado) sabina(m);
      sufrir(m, 'viruela', 3000);
      if (!m.muerte) { n++; assert.equal(m.salud.inmune, true); assert.equal(m.jugador.males.viruela, undefined); }
      else assert.equal(m.muerte.causa, 'viruela');
    }
    return n;
  };
  const [con, sin] = [sobreviven(true), sobreviven(false)];
  assert.ok(con > 36 && con < 60, `con cuidado ${con}`);
  assert.ok(sin < con && sin > 5, `sin cuidado ${sin}`);
});

test('viruela: brotes anunciados, contagio cerca de su gente y ninguno al inmune', () => {
  const caso = (inmune: boolean): boolean => {
    const m = nuevoSolo(5);
    m.salud.inmune = inmune;
    const pueblo = SITIOS.find((s) => s.clase === 'pueblo')!;
    let dicho = '';
    for (let dia = 0; dia < 200 && !m.salud.brotes.length; dia++) { const antes = m.minuto; m.minuto += MINUTOS_DIA; correrSalud(m, antes); dicho += carteles(sacar(m)); }
    assert.ok(dicho.includes('viruela'));
    m.salud.brotes = [{ sitio: pueblo.id, hasta: m.minuto + 100 * MINUTOS_DIA }];
    m.gente = [{ quien: `${pueblo.id}:0`, sitio: pueblo.id, oficio: 'vecino', nombre: 'x', aspecto: m.aspecto, pos: { ...m.jugador.pos }, mirada: { vista: 'frente', espejo: false, paso: 0 } }];
    for (let h = 0; h < 200; h++) { const antes = m.minuto; m.minuto += 60; correrSalud(m, antes); if (m.salud.incuba.length) return true; }
    return false;
  };
  assert.equal(caso(false), true);
  assert.equal(caso(true), false);
});

test('vacuna: desde julio de 1805 y con alguien de Montevideo', () => {
  const m = nuevoSolo();
  const gente = (): void => { m.gente = [{ quien: 'montevideo:0', sitio: 'montevideo', oficio: 'vecino', nombre: 'x', aspecto: m.aspecto, pos: { ...m.jugador.pos }, mirada: { vista: 'frente', espejo: false, paso: 0 } }]; };
  gente();
  // Marzo de 1797 es el día 0: julio de 1805 es el mes 100.
  m.minuto = 99 * MINUTOS_DIA + 600;
  assert.deepEqual([fecha(m).anio, fecha(m).mes], [1805, 5]);
  assert.equal(pedir(m, { tipo: 'vacunarse' }), false);
  m.minuto += MINUTOS_DIA;
  m.gente = [];
  assert.equal(pedir(m, { tipo: 'vacunarse' }), false);
  gente();
  assert.ok(pedir(m, { tipo: 'vacunarse' }));
  assert.equal(m.salud.inmune, true);
  assert.equal(pedir(m, { tipo: 'vacunarse' }), false);
});

test('coral: no avisa, quieto y acompañado se pasa, andando mata', () => {
  const m = nuevoSolo();
  m.jugador.ropa.botas.donde = 'perdida';
  m.viboras = [{ id: 1, clase: 'coral', pos: { x: m.jugador.pos.x + 4, y: m.jugador.pos.y }, espejo: false, estado: 'quieta' }];
  sacar(m);
  moverViboras(m, 0.05);
  const avisos = sacar(m);
  assert.ok(carteles(avisos).includes('Ni dolió'));
  assert.ok(!avisos.some((a) => a.tipo === 'pastoSeMueve' || a.tipo === 'picadura'));
  assert.equal(m.jugador.males.veneno, undefined);
  assert.ok(m.salud.incuba.some((q) => q.mal === 'coral'));
  const antes = m.minuto;
  m.minuto += CORAL.tarda[0]! + CORAL.tarda[1]!;
  correrSalud(m, antes);
  assert.ok(carteles(sacar(m)).includes('doble'));

  let salvados = 0;
  for (let s = 1; s <= 30; s++) {
    const q = conMal('coral', s * 101);
    sabina(q);
    sufrir(q, 'coral', 2000);
    if (!q.muerte && q.jugador.males.coral === undefined) salvados++;
  }
  assert.ok(salvados >= 27, `${salvados}`);
  const anda = conMal('coral');
  assert.ok(sufrir(anda, 'coral', 3000, true) >= 600);
  assert.equal(anda.muerte?.causa, 'coral');
});

test('la coral es muy rara al sembrar', () => {
  let coral = 0;
  let todas = 0;
  for (let s = 1; s <= 80; s++) {
    const m = nuevo(s);
    for (let d = 0; d < 3; d++) { m.viboras = []; sembrarViboras(m); todas += m.viboras.length; coral += m.viboras.filter((v) => v.clase === 'coral').length; }
  }
  assert.ok(coral > 0 && coral < todas * 0.08, `${coral}/${todas}`);
});

test('Sabina atiende también lo hondo, pero no siempre alcanza', () => {
  let prendio = 0;
  for (let s = 1; s <= 30; s++) {
    const m = conMal('pulmonia', s * 37);
    sabina(m);
    assert.ok(pedir(m, { tipo: 'curarse' }));
    if (m.jugador.males.pulmonia! < HONDO.arranca.pulmonia) prendio++;
    assert.ok(m.salud.remedios.pulmonia);
  }
  assert.ok(prendio > 12 && prendio < 30, `${prendio}`);
});

test('yuyos: hay en el campo, se juntan y vuelven a los dos meses', () => {
  const m = nuevoSolo();
  const hallados: Record<string, { id: number; x: number; y: number }> = {};
  for (let zy = -8; zy < 12; zy++) for (let zx = -8; zx < 14; zx++) for (const o of objetosDeZona(zx, zy)) if (o.tipo === 'marcela' || o.tipo === 'guaco') hallados[o.tipo] ??= o;
  assert.ok(hallados.marcela && hallados.guaco, `${Object.keys(hallados)} en zonas de ${TROZO}`);
  for (const tipo of ['marcela', 'guaco'] as const) {
    const o = hallados[tipo]!;
    m.jugador.pos = { x: o.x, y: o.y };
    const a = accionYuyo(m);
    assert.equal(a?.tipo, 'juntar');
    if (a?.tipo !== 'juntar') continue;
    juntarYuyo(m, a);
    assert.ok(m.jugador.bolsa.some((b) => b.articulo === a.que));
    assert.ok(juntado(m, a.objeto));
    const guardado = deTexto(aTexto(m)!)!;
    assert.ok(juntado(guardado, a.objeto));
    m.minuto += YUYO.vuelve;
    assert.ok(!juntado(m, a.objeto));
  }
});

test('clima por estación: la lluvia del año no cambia mucho, el invierno es de garúa y el verano seco', () => {
  const lluvia = (dia: number): { total: number; tormenta: number } => {
    const m = nuevoSolo(dia + 3);
    let total = 0;
    let tormenta = 0;
    for (let i = 0; i < 20000; i++) {
      m.minuto = dia * MINUTOS_DIA + (i % 8) * CLIMA.tramo;
      cambiarClima(m);
      if (llueve(m.clima)) total++;
      if (m.clima === 'tormenta') tormenta++;
      avisosDe(m).length = 0;
    }
    return { total: total / 20000, tormenta: tormenta / 20000 };
  };
  const [otono, invierno, primavera, verano] = [lluvia(1), lluvia(4), lluvia(7), lluvia(10)];
  const promedio = (otono.total + invierno.total + primavera.total + verano.total) / 4;
  assert.ok(Math.abs(promedio - otono.total) < 0.025, `${promedio} contra ${otono.total}`);
  assert.ok(invierno.total > otono.total && verano.total < otono.total);
  assert.ok(invierno.tormenta < otono.tormenta);
});

/** Un rancho con pozo, comida y leña, y uno adentro. */
function enLasCasas(semilla = 1): Mundo {
  const m = nuevo(semilla);
  despejar(m);
  m.obras = [obra(1, 'rancho', RANCHO.x, RANCHO.y), obra(2, 'pozo', RANCHO.x + 100, RANCHO.y)];
  m.serie = 3;
  m.jugador.pos = { x: RANCHO.x, y: RANCHO.y - 25 };
  dar(m, 'charque', 8);
  dar(m, 'lena', 12);
  return m;
}

test('almanaque: título, faenas, novedades y lo que falta para pasar la estación', () => {
  const m = nuevoSolo();
  const antes = JSON.stringify(m);
  const a = almanaque(m);
  assert.equal(a.titulo, 'Marzo de 1797');
  assert.equal(a.estacion, 'otoño');
  assert.ok(!a.faenas.some((f) => f.startsWith('Yerra')) && a.faenas.some((f) => f.startsWith('Tambo')));
  // La yerra empieza en abril: un mes es un día de juego.
  assert.ok(almanaque({ ...m, minuto: m.minuto + 1440 }).faenas.some((f) => f.startsWith('Yerra')));
  assert.equal(a.estacionPosible.puede, false);
  assert.ok(a.estacionPosible.motivo.includes('rancho'));
  assert.equal(JSON.stringify(m), antes);
  const c = enLasCasas();
  assert.deepEqual([estacionPosible(c).puede, estacionPosible(c).motivo], [true, '']);
  c.jugador.bolsa = c.jugador.bolsa.filter((b) => b.articulo !== 'lena');
  assert.ok(estacionPosible(c).motivo.includes('leña'));
  // La carne fresca no llega a los tres días.
  c.jugador.bolsa = [];
  dar(c, 'carneAsada', 30);
  assert.ok(comidaQueAlcanza(c, c.obras[0]!) < COMIDA.carneAsada * 30);
  assert.equal(estacionPosible(c).puede, false);
});

test('pasar la estación: tres días, gasta lo guardado y rápido', () => {
  const m = enLasCasas();
  sacar(m);
  const antes = m.minuto;
  const t = performance.now();
  assert.ok(pedir(m, { tipo: 'pasarEstacion' }));
  const tardo = performance.now() - t;
  assert.ok(tardo < 300, `${tardo} ms`);
  assert.equal(m.muerte, null);
  assert.ok(Math.abs(m.minuto - antes - 3 * MINUTOS_DIA) < 1, `${(m.minuto - antes) / MINUTOS_DIA}: ${carteles(sacar(m))}`);
  assert.equal(m.jugador.durmiendo, false);
  assert.ok(m.jugador.cuerpo.comida >= 80 && m.jugador.cuerpo.agua >= 80);
  const queda = (a: string): number => m.jugador.bolsa.reduce((s, b) => s + (b.articulo === a ? b.cantidad : 0), 0);
  assert.ok(queda('charque') < 4 && queda('lena') < 8);
  assert.ok(m.apuntes.some((q) => q.texto.includes('estación')));
  assert.ok(avisosDe(m).length <= 6);
});

test('pasar la estación: sin provisiones no, y se corta si algo se agrava', () => {
  const m = enLasCasas();
  m.jugador.bolsa = [];
  const antes = m.minuto;
  assert.equal(pedir(m, { tipo: 'pasarEstacion' }), false);
  assert.equal(m.minuto, antes);
  assert.ok(carteles(sacar(m)).includes('comida'));
  const q = enLasCasas();
  q.salud.incuba = [{ mal: 'descompostura', desde: q.minuto + 600 }];
  sacar(q);
  const desde = q.minuto;
  assert.ok(pedir(q, { tipo: 'pasarEstacion' }));
  assert.ok(q.minuto - desde < MINUTOS_DIA);
  assert.ok(q.jugador.males.descompostura !== undefined);
  assert.ok(carteles(sacar(q)).includes('Te sentís mal'));
});

test('recetas: charque al sol, pañuelo y poncho en el rancho', () => {
  const m = enLasCasas();
  dar(m, 'carneCruda', 1);
  m.clima = 'despejado';
  m.minuto = 12 * 60;
  m.jugador.bolsa.find((b) => b.articulo === 'carneCruda')!.nacio = m.minuto;
  assert.equal(pedir(m, { tipo: 'fabricar', que: 'charque' }), false);
  m.obras.push(obra(3, 'estaqueadero', m.jugador.pos.x + 10, m.jugador.pos.y));
  m.clima = 'lluvia';
  assert.equal(pedir(m, { tipo: 'fabricar', que: 'charque' }), false);
  m.clima = 'despejado';
  assert.ok(pedir(m, { tipo: 'fabricar', que: 'charque' }));
  assert.equal(m.jugador.bolsa.filter((b) => b.articulo === 'charque').reduce((s, b) => s + b.cantidad, 0), 10);
  for (const [que, prenda, lana] of [['panuelo', 'panuelo', 1], ['poncho', 'torso', 4]] as const) {
    assert.equal(pedir(m, { tipo: 'fabricar', que }), false);
    m.jugador.ropa[prenda] = { donde: 'perdida', agua: 0, lugar: null };
    dar(m, 'lana', lana);
    assert.ok(pedir(m, { tipo: 'fabricar', que }));
    assert.equal(m.jugador.ropa[prenda].donde, 'puesta');
    assert.ok(!m.jugador.bolsa.some((b) => b.articulo === 'lana'));
  }
});

test('guardar y abrir conserva la salud; heredar solo los apuntes', () => {
  const m = nuevoSolo();
  m.minuto = 5000;
  m.salud = { herida: { desde: 4000, lavada: true, tapada: false }, incuba: [{ mal: 'viruela', desde: 9000 }], inmune: true,
    brotes: [{ sitio: 'montevideo', hasta: 8000 }], remedios: { pulmonia: 4500, viruela: -4200 } };
  m.apuntes = [{ minuto: 4000, texto: 'Algo pasó.' }];
  m.jugador.males.pulmonia = 40;
  m.viboras = [{ id: 1, clase: 'coral', pos: { x: m.jugador.pos.x + 60, y: m.jugador.pos.y }, espejo: false, estado: 'quieta' }];
  const q = deTexto(aTexto(m)!)!;
  assert.deepEqual(q.salud, m.salud);
  assert.deepEqual(q.apuntes, m.apuntes);
  assert.equal(q.jugador.males.pulmonia, 40);
  q.muerte = { causa: 'pulmonia', minuto: q.minuto };
  heredar(q, 'Otro', q.aspecto);
  assert.deepEqual([q.salud.herida, q.salud.brotes, q.salud.inmune], [null, [], false]);
  assert.deepEqual(q.apuntes, m.apuntes);
});

test('basura en el guardado', () => {
  for (const salud of [null, 7, 'x', [], { herida: { desde: 'ayer' }, incuba: [{ mal: 'tos', desde: 1 }, null], brotes: [{ sitio: 'narnia', hasta: 1 }, { sitio: 'montevideo', hasta: 1e18 }], remedios: { veneno: 1e18, x: 1 }, inmune: 'si' }]) {
    const m = validarMundo({ version: 5, salud, apuntes: [null, { minuto: -1, texto: 'x' }, { minuto: 0, texto: 5 }, { minuto: 0, texto: 'x'.repeat(900) }], jugador: { males: { viruela: 900 } } })!;
    assert.deepEqual([m.salud.herida, m.salud.incuba, m.salud.brotes, m.salud.remedios, m.salud.inmune], [null, [], [], {}, false]);
    assert.ok(m.apuntes.every((a) => a.texto.length <= 120));
    assert.equal(m.jugador.males.viruela, 100);
  }
});

test('un salto grande del reloj no rompe nada', () => {
  const m = conMal('pulmonia');
  bien(m);
  envejecerCuerpo(m, 200, false);
  assert.ok(m.jugador.males.pulmonia! <= 100);
  pasarMinutos(m, 60);
  assert.ok(azar(m) >= 0);
});

function orillaDe(x: number, y: number): boolean { return orillaAgua(x, y) > 0 && orillaAgua(x, y) < 8 && tierraAhi(x, y).banado <= 0.1; }
