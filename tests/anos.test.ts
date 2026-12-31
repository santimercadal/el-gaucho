import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eligeAnos } from '../src/escenas/elegir-anos.ts';
import { armar, type Estado } from '../src/escenas/paneles.ts';
import { accionAlRancho, accionAnos, candidatos, dondeEsta, elViejo, figurantesAnos, loQueCuenta, lugarPara, papelDeTierra, puedeSaltar, saltaron, utileriaAnos } from '../src/sim/anos.ts';
import { minutoDelMes } from '../src/sim/campanas.ts';
import { AGOTADO, anosEnLetras, enPrimera } from '../src/sim/charla-anos.ts';
import { arbolDe, edadDe } from '../src/sim/familia.ts';
import { aTexto, deTexto } from '../src/sim/guardado.ts';
import { accionPosible, heredar, pasarMinutos, pedir } from '../src/sim/mundo.ts';
import { SALTO } from '../src/sim/numeros-anos.ts';
import { apuntar } from '../src/sim/salud.ts';
import { GENTE, GENTE_DESPUES } from '../src/arte/gente.ts';
import { banderaEn, mandaEn, mandaEnMontevideo, porQueNoLevantar, representa, vigentes } from '../src/sim/bandos.ts';
import { pasquinesDe } from '../src/sim/cabildo.ts';
import { opinaDe } from '../src/sim/charla-bandos.ts';
import { NOTICIAS } from '../src/sim/charla-hechos.ts';
import { habitante, nombreOficio, noticia, persona, respuestaDe, saludoDe, temasDe } from '../src/sim/charla-pais.ts';
import { nombreDe } from '../src/sim/charla.ts';
import { tienePaso, trancado } from '../src/sim/ciudad-porton.ts';
import { aGas, enRepublica, llevaBombacha } from '../src/sim/epoca.ts';
import { PARROQUIANOS, aspectoParroquiano } from '../src/sim/parroquia.ts';
import { SITIOS, abierto } from '../src/sim/sitios.ts';
import { CENTRO_CIUDAD, MURO_X, PORTONES } from '../src/sim/traza.ts';
import { cambioTodo } from '../src/sim/vivo.ts';
import { anioDelMapa, cercanos } from '../src/sim/zonas.ts';
import { MINUTOS_DIA, fecha, fechaDe, mes } from '../src/sim/tiempo.ts';
import type { EstadoCampana } from '../src/sim/tipos-campana.ts';
import type { Genero, Hijo, Mundo, Obra } from '../src/sim/tipos.ts';
import { contesta, entra } from './paneles-util.ts';
import { QUIETO, correr, despejar, nuevo, poner } from './util.ts';

const hora = (anio: number, m: number, h = 10): number => minutoDelMes(mes(anio, m)) + h * 60;
const CASA = { x: 900, y: 1000 };
/** En la puerta del rancho propio, en 1830, con alguien nacido en el año que se diga. */
function enCasa(nacio = 1795, semilla = 1, anio = 1830): Mundo {
  const m = nuevo(semilla);
  despejar(m);
  correr(m, 0.1);
  m.minuto = hora(anio, 5);
  m.vida.nacio = hora(1815, 1);
  m.yo.nacio = hora(nacio, 6);
  m.yo.genero = 'el';
  m.jugador.durmiendo = false;
  m.obras.push({ id: 1, clase: 'rancho', pos: { ...CASA }, puesto: {}, avance: 1, estado: 100, cueros: [], sol: 0, desde: 0, hasta: 0, cosecha: 0 } as Obra);
  poner(m, { x: CASA.x, y: CASA.y + 20 });
  for (const [a, t] of [[1816, 'Entran los portugueses.'], [1818, 'Hiciste bien la yerra.'], [1820, 'Te casaste con Rosa.'], [1825, 'Estuviste en Sarandí, de lancero.']] as const) m.apuntes.push({ minuto: hora(a, 3), texto: t });
  return m;
}
function conHijo(m: Mundo, id: number, nombre: string, genero: Genero, nacio: number): Hijo {
  const h: Hijo = { id, nombre, genero, aspecto: { ...m.aspecto, piel: 4, pelo: 2, prenda: genero === 'ella' ? 3 : 1 }, nacio: hora(nacio, 3), origen: 'sangre', padres: [m.yo.id], sabe: { ...m.yo.sabe }, carino: 60, estado: 'casa', rumbo: '', murio: 0, pos: null, mirada: { vista: 'frente', espejo: false, paso: 0 } };
  m.hijos.push(h);
  return h;
}
const pide = (m: Mundo, que: string, dato = ''): boolean => pedir(m, { tipo: 'campana', de: 'anos', que, dato });
const saltar = (m: Mundo, i = 0): boolean => pide(m, 'saltar', candidatos(m)[i]!.clave);
const vista = (v: string, dato?: string): EstadoCampana => ({ tipo: 'campana', de: 'anos', vista: v, ...(dato === undefined ? {} : { dato }), mensaje: '' });
const mirar = (m: Mundo, e: Estado): void => { entra(armar(m, e)); contesta(m, e); };
const texto = (m: Mundo): string => { const t = aTexto(m); assert.ok(t, 'no entra en lo guardado'); return t; };
const vuelta = (m: Mundo): Mundo => deTexto(texto(m))!;

test('antes de 1829 no aparece nada', () => {
  const m = enCasa(1795, 1, 1828);
  assert.ok(!puedeSaltar(m));
  assert.equal(accionAlRancho(m), null);
  assert.equal(accionAnos(m), null);
  assert.equal(figurantesAnos(m).length + utileriaAnos(m).length, 0);
  assert.ok(!pide(m, 'saltar', 'n5ella') && !pide(m, 'contar') && !pide(m, 'enterrar', 'rancho'));
  assert.ok(!armar(m, { tipo: 'almanaque', mensaje: '' }).pie.some((o) => o.id.startsWith('anos')));
  assert.ok(!saltaron(m));
});

test('desde 1829 se ofrece en la puerta y junto al fogón, sin tapar lo que ya había', () => {
  const m = enCasa();
  assert.ok(puedeSaltar(m));
  assert.equal(accionPosible(m)?.tipo, 'verCampana');
  assert.ok(armar(m, { tipo: 'almanaque', mensaje: '' }).pie.some((o) => o.id === 'anos-salto'));
  mirar(m, { tipo: 'almanaque', mensaje: '' });
  // Lo que ya se ofrecía ahí en 1828 se sigue ofreciendo: esto va último.
  const antes = enCasa(1795, 1, 1828);
  let cosas = 0;
  for (const sueno of [5, 100]) for (let x = -80; x <= 80; x += 8) for (let y = -40; y <= 60; y += 10) {
    for (const q of [antes, m]) { q.jugador.cuerpo.sueno = sueno; poner(q, { x: CASA.x + x, y: CASA.y + y }); }
    const a = accionPosible(antes);
    // Juntar varas o piedras va después de todo: eso sí cede el lugar.
    if (!a || (a.tipo === 'trabajar' && (a.tarea === 'ramas' || a.tarea === 'piedra'))) continue;
    cosas++;
    assert.deepEqual(accionPosible(m), a);
  }
  assert.ok(cosas > 20);
  poner(m, { x: CASA.x + 400, y: CASA.y + 300 });
  assert.ok(!puedeSaltar(m));
  // Quien es muy joven tiene la vida por delante, no por contar.
  assert.ok(!puedeSaltar(enCasa(1826, 1, 1846)));
  assert.ok(!puedeSaltar(enCasa(1800, 1, SALTO.ultimo + 1)));
});

test('con hijos: sigue un nieto con la cara de la familia, y el rancho queda', () => {
  const m = enCasa();
  conHijo(m, 40, 'Ramona', 'ella', 1819);
  conHijo(m, 41, 'Isidro', 'el', 1822);
  m.fama = 50;
  m.buscado = 40;
  m.jugador.plata = 90;
  m.deudas.push({ con: 'pulpero', cuanto: 20, clase: 'fiado', desde: 0, plazo: 0, faltas: 0 });
  const quienes = candidatos(m);
  assert.equal(quienes.length, 2);
  assert.deepEqual(candidatos(m), quienes);
  assert.equal(new Set(quienes.map((c) => c.nombre)).size, 2);
  const c = quienes[0]!;
  const edad = edadDe(c.nacio, minutoDelMes(mes(1872, 3)));
  assert.ok(edad >= 20 && edad <= 30, String(edad));
  assert.ok(saltar(m));
  assert.ok(saltaron(m));
  const f = fecha(m);
  assert.deepEqual([f.anio, f.mes, f.dia >= 0], [1872, 2, true]);
  assert.deepEqual([m.nombre, m.aspecto], [c.nombre, c.aspecto]);
  assert.ok(m.obras.some((o) => o.clase === 'rancho' && o.avance >= 1));
  assert.deepEqual([m.buscado, m.jugador.plata, m.deudas.length, m.caballos.length, m.companeros.length, m.bandos.mio], [0, 0, 0, 0, 0, null]);
  assert.equal(m.fama, 20);
  assert.equal(m.hijos.length, 0);
  // 1795: con 76 años, está a la puerta. Es abuelo de quien sigue.
  const v = elViejo(m)!;
  assert.deepEqual([v.nombre, v.propio], ['Cruz', true]);
  const ramas = arbolDe(m);
  assert.equal(ramas.find((r) => r.nombre === 'Cruz')?.parentesco, 'tu abuelo');
  assert.ok(ramas.some((r) => r.id === 40 && r.parentesco === 'tu madre'));
  assert.match(m.apuntes[0]!.texto, /cuarenta y dos años/);
  correr(m, 5);
});

test('quien tendría más de ochenta y cinco queda en el árbol y con su cruz; cuenta la madre o el padre', () => {
  const m = enCasa(1779);
  conHijo(m, 40, 'Ramona', 'ella', 1819);
  assert.equal(candidatos(m).length, 2);
  assert.ok(saltar(m, 1));
  const v = elViejo(m)!;
  assert.deepEqual([v.nombre, v.propio, v.genero], ['Ramona', false, 'ella']);
  assert.ok(m.arbol.some((q) => q.nombre === 'Cruz'));
  const t = m.tumbas.find((q) => q.nombre === 'Cruz')!;
  assert.ok(t.enterrada && Math.hypot(t.pos.x - CASA.x, t.pos.y - CASA.y) < 260);
  const hoja = m.anos.vidas.at(-1)!;
  assert.ok(hoja.murio !== null && hoja.donde);
  assert.match(loQueCuenta(m), /^Tu abuelo Cruz contaba: «/);
});

test('sin hijos: alguien criado en el rancho, o uno que nació después', () => {
  const viejo = enCasa(1779);
  const c = candidatos(viejo);
  assert.equal(c.length, 2);
  assert.ok(c.every((q) => q.de === 'criado'));
  assert.ok(saltar(viejo));
  assert.ok(viejo.yo.padres.length === 1 && viejo.personas.some((p) => p.id === viejo.yo.padres[0]));
  assert.equal(elViejo(viejo)?.id, viejo.yo.padres[0]);
  const joven = enCasa(1806);
  assert.ok(candidatos(joven).every((q) => q.de === 'propio'));
  assert.ok(saltar(joven));
  assert.deepEqual(joven.yo.padres, [1]);
  assert.equal(elViejo(joven)?.propio, true);
});

test('el salto anda con cualquier semilla y familia, y se guarda igual', () => {
  for (let s = 1; s <= 24; s++) {
    const m = enCasa(1779 + s, s, 1829 + (s % 18));
    for (let i = 0; i < s % 5; i++) conHijo(m, 40 + i, ['Ramona', 'Isidro', 'Paula', 'Felipe'][i]!, i % 2 ? 'el' : 'ella', 1812 + i * 5);
    const n = candidatos(m).length;
    assert.ok(n >= 1 && n <= 3, `${s}: ${n}`);
    assert.ok(saltar(m, s % n), String(s));
    const ids = [m.yo.id, ...m.personas.map((p) => p.id), ...m.arbol.map((q) => q.id)];
    assert.equal(new Set(ids).size, ids.length);
    for (const q of m.tumbas) assert.ok(m.tumbas.every((t) => t === q || Math.hypot(t.pos.x - q.pos.x, t.pos.y - q.pos.y) > 8), 'cruces encimadas');
    const otra = vuelta(m);
    assert.deepEqual(otra.anos, m.anos);
    assert.deepEqual([otra.yo, otra.arbol, otra.tumbas], [m.yo, m.arbol, m.tumbas]);
    correr(m, 1);
    assert.ok(!m.muerte);
  }
});

test('el viejo cuenta todo sin repetir, en primera persona, y después avisa', () => {
  const m = enCasa();
  assert.ok(saltar(m));
  poner(m, dondeEsta(m)!);
  assert.equal(accionAnos(m)?.rotulo, 'Hablar con Cruz');
  const { cuentos } = m.anos.viejo!;
  assert.ok(cuentos.some((q) => q.texto === 'Me casé con Rosa.'));
  assert.equal(new Set(cuentos.map((q) => q.texto)).size, cuentos.length);
  const dichos: string[] = [];
  for (let i = 0; i < cuentos.length; i++) { dichos.push(loQueCuenta(m)); mirar(m, vista('viejo', dichos.at(-1))); assert.ok(pide(m, 'contar')); }
  assert.equal(new Set(dichos).size, cuentos.length);
  assert.ok(dichos.every((d) => !/[{}]/.test(d)));
  assert.equal(loQueCuenta(m), AGOTADO);
  assert.ok(pide(m, 'contar'));
  assert.equal(loQueCuenta(m), dichos[0]);
});

test('un día no amanece, se elige dónde enterrarlo y queda la cruz', () => {
  const m = enCasa();
  assert.ok(saltar(m));
  const v = m.anos.viejo!;
  const anio = fecha({ minuto: v.hasta } as Mundo).anio;
  assert.ok(anio >= 1873 && anio <= 1879, String(anio));
  m.minuto = v.hasta - 1;
  pasarMinutos(m, 5);
  assert.notEqual(v.fin, null);
  assert.ok(!m.personas.some((p) => p.id === v.id));
  assert.equal(figurantesAnos(m).length, 0);
  assert.ok(utileriaAnos(m).some((u) => u.cuadro === 'tapado'));
  assert.deepEqual(vuelta(m).anos, m.anos);
  poner(m, dondeEsta(m)!);
  assert.equal(accionAnos(m)?.rotulo, 'Enterrar a Cruz');
  mirar(m, vista('entierro'));
  const pos = lugarPara(m, 'arbol') ? 'arbol' : 'rancho';
  const donde = lugarPara(m, pos)!;
  assert.ok(!pide(m, 'enterrar', 'cielo'));
  assert.ok(pide(m, 'enterrar', pos));
  assert.equal(m.anos.viejo, null);
  assert.deepEqual(m.tumbas.at(-1)!.pos, donde);
  assert.deepEqual(m.anos.vidas.at(-1)!.donde, donde);
  assert.ok(m.anos.vidas.at(-1)!.murio);
});

test('si nadie elige, a los días le hacen lugar junto al rancho', () => {
  const m = enCasa();
  assert.ok(saltar(m));
  m.minuto = m.anos.viejo!.hasta - 1;
  pasarMinutos(m, 5);
  m.minuto += 4 * MINUTOS_DIA;
  pasarMinutos(m, 5);
  assert.equal(m.anos.viejo, null);
  assert.equal(m.tumbas.at(-1)!.nombre, 'Cruz');
});

test('el libro tiene una hoja por vida, también sin salto y en cualquier año', () => {
  const m = nuevo();
  despejar(m);
  correr(m, 0.1);
  apuntar(m, 'Te vacunaste contra la viruela.');
  for (const nombre of ['Ana', 'Pedro']) {
    m.muerte = { causa: 'veneno', minuto: m.minuto };
    heredar(m, nombre, m.aspecto);
    pasarMinutos(m, 2 * MINUTOS_DIA);
    m.muerte = null;
  }
  assert.deepEqual(m.anos.vidas.map((v) => v.nombre), ['Cruz', 'Ana']);
  assert.deepEqual(m.anos.vidas[0]!.hechos, ['Me vacuné contra la viruela.']);
  for (const i of ['0', '1', '99', 'x']) mirar(m, vista('libro', i));
  assert.deepEqual(vuelta(m).anos.vidas, m.anos.vidas);
  // Una partida de antes no trae el libro: se arma con el árbol y las tumbas.
  const vieja = JSON.parse(texto(m)) as { anos?: unknown };
  delete vieja.anos;
  assert.deepEqual(deTexto(JSON.stringify(vieja))!.anos.vidas.map((v) => v.nombre), ['Cruz', 'Ana']);
});

test('morirse después del salto conserva el libro y las cruces', () => {
  const m = enCasa(1779);
  conHijo(m, 40, 'Ramona', 'ella', 1819);
  assert.ok(saltar(m));
  const quien = m.nombre;
  const cruces = m.tumbas.length;
  m.muerte = { causa: 'veneno', minuto: m.minuto };
  heredar(m, 'Otro', m.aspecto);
  assert.ok(saltaron(m));
  assert.equal(m.tumbas.length, cruces + 1);
  assert.deepEqual(m.anos.vidas.map((v) => v.nombre), ['Cruz', quien]);
  assert.equal(elViejo(m), null);
  assert.deepEqual(vuelta(m).anos, m.anos);
});

test('los paneles entran y todos los botones contestan', () => {
  const m = enCasa();
  conHijo(m, 40, 'Ramona', 'ella', 1819);
  const [c] = candidatos(m);
  for (const e of [vista('salto'), vista('quien'), vista('sigue', c!.clave), vista('seguro', c!.clave), vista('sigue', 'nadie'), vista('nada'), vista('constructor')]) mirar(m, e);
  assert.deepEqual(eligeAnos(m, vista('sigue', c!.clave), 'seguro'), { a: 'panel', estado: vista('seguro', c!.clave), nuevo: true });
  assert.ok(saltar(m));
  for (const e of [vista('llegada'), vista('viejo'), vista('libro'), vista('entierro'), vista('salto')]) mirar(m, e);
});

test('lo guardado se valida entero', () => {
  const m = enCasa();
  assert.ok(saltar(m));
  const crudo = texto(m);
  const con = (anos: unknown): Mundo => deTexto(JSON.stringify({ ...(JSON.parse(crudo) as object), anos }))!;
  const bueno = (JSON.parse(crudo) as { anos: Record<string, unknown> }).anos;
  for (const roto of [null, 7, 'x', [], {}, { ...bueno, viejo: { id: 'a' } }, { ...bueno, viejo: { ...(bueno.viejo as object), id: 999999 } }, { ...bueno, viejo: { ...(bueno.viejo as object), cuentos: [null, { texto: 5 }, { minuto: 'x', texto: '<b>hola</b>' }], van: 99 } },
    { ...bueno, vidas: [null, { id: -1 }, { id: 5, nacio: 'x' }, { id: 5, nacio: 0, murio: 1e12, nombre: 9, hechos: [1, '<i>'], donde: { x: 1e9, y: 0 } }] }, { ...bueno, salto: 1e12, apellido: {}, fama: 'a', lugar: 'x' }]) {
    const q = con(roto);
    assert.ok(q.anos.vidas.every((v) => Number.isFinite(v.nacio) && (v.murio === null || Number.isFinite(v.murio))));
    correr(q, 0.2);
    armar(q, vista('libro'));
    armar(q, vista('viejo'));
    armar(q, vista('llegada'));
    assert.ok(!JSON.stringify(q.anos).includes('<'));
  }
  // Un salto antes de 1829, o con el reloj sin llegar a 1872, no vale.
  assert.equal(con({ ...bueno, salto: 5000 }).anos.salto, null);
});

test('la segunda persona del almanaque pasa a primera', () => {
  for (const [a, b] of [['Te casaste con Rosa.', 'Me casé con Rosa.'], ['Llegaste al Ayuí con la columna.', 'Llegué al Ayuí con la columna.'], ['Sacaste una vaca ajena con Tomás.', 'Saqué una vaca ajena con Tomás.'],
    ['Te dieron la suerte de estancia de tu rancho.', 'Me dieron la suerte de estancia de mi rancho.'], ['Estuviste en Sarandí, de lancero.', 'Estuve en Sarandí, de lancero.'], ['Murió Ana, que andaba con vos.', 'Murió Ana, que andaba conmigo.'],
    ['Perdiste la suerte de estancia por no poblarla.', 'Perdí la suerte de estancia por no poblarla.'], ['Te contaron: Sitio a Montevideo.', 'Me contaron: Sitio a Montevideo.'], ['Nació Tete.', 'Nació Tete.']] as const) assert.equal(enPrimera(a), b);
  assert.deepEqual([24, 31, 40, 41, 43].map(anosEnLetras), ['veinticuatro', 'treinta y un', 'cuarenta', 'cuarenta y un', 'cuarenta y tres']);
});

test('papel de la tierra: el título o la suerte, no el trucho', () => {
  const m = nuevo();
  assert.ok(!papelDeTierra(m));
  m.gesta.tierra.estado = 'dada';
  assert.ok(papelDeTierra(m));
});

// ---------- El mundo después de 1829 ----------
const enAnio = (anio: number, m = 3, x = CENTRO_CIUDAD.x, y = CENTRO_CIUDAD.y): Mundo => {
  const q = nuevo();
  despejar(q);
  q.minuto = hora(anio, m);
  anioDelMapa(anio);
  cambioTodo(q);
  poner(q, { x, y });
  return q;
};
const viviendo = (m: Mundo): void => { m.jugador.cuerpo.agua = m.jugador.cuerpo.comida = m.jugador.cuerpo.salud = 100; pasarMinutos(m, MINUTOS_DIA / 2); };
/** Lo último que mira cada prueba no puede quedarle puesto a la que sigue. */
const alFinal = (fn: () => void): void => { try { fn(); } finally { anioDelMapa(1797); } };

test('las murallas caen en 1829: ni portón cerrado, ni papeles, ni choque', () => alFinal(() => {
  const muros = (anio: number): number => { anioDelMapa(anio); return cercanos({ x: MURO_X, y: 37000 }, 500, ['muro', 'puerta', 'garita']).filter((o) => Math.abs(o.x - MURO_X) < 60 && o.y < 37060).length; };
  assert.ok(muros(1828) > 5);
  assert.equal(muros(1829), 0);
  const { y0, y1 } = PORTONES[0]!;
  const antes = enAnio(1828, 3, MURO_X + 40, (y0 + y1) / 2);
  antes.minuto = hora(1828, 3, 23);
  assert.ok(trancado(antes) && !tienePaso(antes));
  const m = enAnio(1829, 6, MURO_X + 40, (y0 + y1) / 2);
  m.minuto = hora(1829, 6, 23);
  assert.ok(!trancado(m) && tienePaso(m));
  assert.notEqual(accionPosible(m)?.tipo, 'verGuardia');
  correr(m, 6, { ...QUIETO, dir: { x: -1, y: 0 } });
  assert.ok(m.jugador.pos.x < MURO_X - 20, 'de noche y sin papeles se entra caminando');
}));

test('con la paz se callan los bandos', () => alFinal(() => {
  const m = enAnio(1828, 12);
  m.bandos.mio = { cual: 'propio', desde: 0, nombre: 'Los del Paso', divisa: 0 };
  while (fecha(m).anio < 1829) viviendo(m);
  assert.equal(m.bandos.mio, null);
  for (const anio of [1829, 1843, 1872]) {
    const k = hora(anio, 6);
    assert.deepEqual(vigentes(k), []);
    assert.equal(mandaEnMontevideo(k), null);
    assert.equal(mandaEn({ x: 1000, y: 700 }, k), null);
    assert.equal(banderaEn(k), 6);
    assert.deepEqual(pasquinesDe(k), ['alcalde']);
  }
  m.fama = 100;
  assert.match(porQueNoLevantar(m)!, /paz/);
}));

/** Todo lo que se puede decir en la ciudad y los pueblos ese año. */
function dichos(anio: number): string {
  const l: string[] = [];
  anioDelMapa(anio);
  for (const s of SITIOS.filter((q) => abierto(q, anio) && (q.clase === 'ciudad' || q.clase === 'pueblo' || q.clase === 'posta')).slice(-12)) {
    const m = enAnio(anio, 6, s.pos.x, s.pos.y);
    m.gente = s.gente.map((g, n) => { const h = habitante(s, n); return { quien: `${s.id}:${n}`, sitio: s.id, oficio: g.oficio, nombre: h.nombre, aspecto: h.aspecto, pos: { ...s.pos }, mirada: { vista: 'frente', espejo: false, paso: 0 } } as Mundo['gente'][number]; });
    for (let d = 0; d < 4; d++) {
      m.minuto = hora(anio, 5 + d);
      for (const g of m.gente) l.push(g.nombre, nombreOficio(g.oficio), saludoDe(m, g.quien), ...temasDe(m, g.quien).flatMap((t) => respuestaDe(m, g.quien, t.id)), opinaDe(g, m.minuto) ?? '', representa(m, g) ?? '');
    }
  }
  return l.join('\n');
}
test('de 1829 en adelante nadie habla del Rey, de los portones ni de la Cisplatina', () => alFinal(() => {
  for (const anio of [1829, 1835, 1845, 1855, 1872, 1880]) {
    const t = dichos(anio);
    const no = (que: RegExp): void => assert.deepEqual(t.split('\n').filter((q) => que.test(q)), [], String(anio));
    no(/el Rey es|por el Rey|los del Rey|virrey|Artigas|Cisplatina|Lecor|blandengue|portugueses|Imperio|¿Papeles\?|portón|Entre estos muros|artiguista|porteno/i);
    if (anio >= 1830) no(/\balcalde\b/);
    if (anio >= 1850) no(/Olivencia|Melchor|Jacinta Maciel|Josefa Luna|Charcas|Compré mi libertad|Congo|Benguela|Cabinda/);
  }
  assert.match(dichos(1820), /alcalde/);
}));

test('después de 1850 en los mismos puestos hay otra gente, con otra cara', () => alFinal(() => {
  const ciudad = SITIOS.find((s) => s.id === 'intramuros')!;
  const quienes = (): string[] => [...ciudad.gente.map((_, n) => habitante(ciudad, n).nombre), ...PARROQUIANOS.map((p) => p.nombre), nombreDe('curandera'), nombreDe('pulpero')];
  anioDelMapa(1828);
  const antes = quienes();
  const cara = aspectoParroquiano(PARROQUIANOS[1]!);
  anioDelMapa(1872);
  const hoy = quienes();
  assert.equal(new Set([...antes, ...hoy]).size, antes.length + hoy.length);
  assert.notDeepEqual(aspectoParroquiano(PARROQUIANOS[1]!), cara);
  for (const q of Object.keys(GENTE_DESPUES) as (keyof typeof GENTE_DESPUES)[]) assert.notDeepEqual(GENTE_DESPUES[q], GENTE[q]);
}));

test('quien llega a 1850 viviendo se queda sin los de antes, y no arrastra lo que se debían', () => alFinal(() => {
  const m = enAnio(1849, 11, 900, 1000);
  m.companeros = [{ id: 'zurdo', desde: hora(1845, 1), lealtad: 90, hace: 'sigue', quiere: 'techo', cumplido: true, vuelve: 0, hambre: 0, avisado: false, herido: 0, caballo: -1, pos: null } as unknown as Mundo['companeros'][number]];
  m.deben = [{ quien: 'pancho', cuanto: 9, desde: hora(1848, 1) }];
  while (fecha(m).anio < 1850) viviendo(m);
  assert.equal(m.companeros.length + m.deben.length, 0);
}));

test('la ley de 1842 libera a João, y desde ahí no hay nada que comprar', () => alFinal(() => {
  const m = enAnio(1842, 10, 900, 1000);
  m.ciudad.joao.sabe = true;
  while (fecha(m).anio < 1843) viviendo(m);
  assert.equal(m.ciudad.joao.fin, 'compra');
  assert.ok(['puerto', 'campo'].includes(m.ciudad.joao.destino!));
}));

test('las noticias siguen el almanaque, y en 1872 las últimas son de entonces', () => {
  const dice = (anio: number, m: number): string => noticia(fechaDe(hora(anio, m)));
  assert.match(dice(1828, 10), /paz/);
  assert.match(dice(1831, 6), /Salsipuedes/);
  assert.match(dice(1843, 1), /esclavitud/);
  assert.match(dice(1872, 3), /Aparicio/);
  assert.match(dice(1872, 5), /Firmaron la paz/);
  for (const q of NOTICIAS) assert.ok(q.dicho.length < 130 && !/[<>]/.test(q.dicho), q.id);
});

test('jefe político y gas llegan en su mes', () => alFinal(() => {
  anioDelMapa(1829, mes(1829, 11));
  assert.ok(!enRepublica());
  anioDelMapa(1829, mes(1829, 12));
  assert.ok(enRepublica());
  anioDelMapa(1853, mes(1853, 6));
  assert.ok(!aGas());
  anioDelMapa(1853, mes(1853, 7));
  assert.ok(aGas());
}));

test('la bombacha llega con los años, a casi todos, y nunca con pollera', () => alFinal(() => {
  const gente = Array.from({ length: 200 }, (_, i) => persona(i * 31 + 7, 'criollo', i % 4 === 0).aspecto);
  anioDelMapa(1829);
  assert.ok(!gente.some(llevaBombacha));
  anioDelMapa(1874);
  assert.ok(!gente.some(llevaBombacha));
  anioDelMapa(1875);
  const van = gente.filter(llevaBombacha);
  const hombres = gente.filter((a) => a.prenda !== 3).length;
  assert.ok(van.length > hombres * 0.7 && van.length < hombres && van.every((a) => a.prenda !== 3));
}));
