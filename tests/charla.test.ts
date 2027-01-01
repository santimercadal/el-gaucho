import { armasNuevas } from '../src/sim/armas.ts';
import { mateNuevo } from '../src/sim/mate.ts';
import { campanaNueva } from '../src/sim/campana.ts';
import { bandosNuevo } from '../src/sim/bandos.ts';
import { cabildoNuevo } from '../src/sim/cabildo.ts';
import { ciudadNuevo } from '../src/sim/ciudad.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ASPECTO_INICIAL } from '../src/arte/personaje.ts';
import { fraseGrito, fraseMuerte, frasePelea, fraseVisita, nombreDe, respuesta, saludo, saludoTrato, temas } from '../src/sim/charla.ts';
import { pagoNuevo } from '../src/sim/pago.ts';
import { viajeNuevo } from '../src/sim/viaje.ts';
import { saludNueva } from '../src/sim/salud.ts';
import { faenasNuevas } from '../src/sim/faenas.ts';
import { familiaNueva } from '../src/sim/familia.ts';
import { seguidoresNuevos } from '../src/sim/seguidores.ts';
import { pulperiaNueva } from '../src/sim/pulperia.ts';
import { fechaDe, MINUTOS_DIA } from '../src/sim/tiempo.ts';
import { PRENDAS_CUERPO, type Causa, type Clima, type EstadoPrenda, type Mal, type Mundo, type PrendaCuerpo, type QuienVecino } from '../src/sim/tipos.ts';

const QUIENES: QuienVecino[] = ['curandera', 'pulpero', 'paisano', 'carneador', 'carneadora', 'puestero', 'chacarera', 'chacarero'];
const PERMITIDOS = /^[a-zA-ZáéíóúüñÁÉÍÓÚÜÑ0-9 ¿¡!?,.;:()\-—"']+$/;
const CAUSAS: Causa[] = ['hambre', 'sed', 'frio', 'veneno', 'bala', 'sangrado', 'empacho', 'enfriado', 'arbol', 'caida', 'ahogado'];

type Opciones = {
  anio?: number; mes?: number; hora?: number; clima?: Clima; fama?: number; buscado?: number; agua?: number;
  males?: Partial<Record<Mal, number>>; sabidos?: string[]; desvestido?: boolean;
  nombre?: string; ayudas?: number; nacio?: number; tumbas?: string[]; enterrada?: boolean; donde?: { x: number; y: number };
};

/** El primer día es marzo de 1797 y cada día es un mes. */
const minutoDe = (anio: number, mes: number, hora: number): number =>
  ((anio - 1797) * 12 + mes - 2) * MINUTOS_DIA + hora * 60;

function mundo(o: Opciones = {}): Mundo {
  const ropa = Object.fromEntries(PRENDAS_CUERPO.map((p) => [p, {
    donde: o.desvestido && p === 'torso' ? 'guardada' : 'puesta', agua: o.agua ?? 0, lugar: null,
  }])) as Record<PrendaCuerpo, EstadoPrenda>;
  return {
    ...pagoNuevo(), ...mateNuevo(), ...armasNuevas(), ...viajeNuevo(), ...saludNueva(), ...faenasNuevas(), ...familiaNueva(), ...pulperiaNueva(), ...seguidoresNuevos(), ...ciudadNuevo(), ...cabildoNuevo(), ...bandosNuevo(), ...campanaNueva(), arboles: [], obras: [], montones: [], cortados: [], serie: 1,
    semilla: 1, minuto: minutoDe(o.anio ?? 1797, o.mes ?? 5, o.hora ?? 12), clima: o.clima ?? 'despejado',
    nombre: o.nombre ?? 'Prueba', aspecto: { ...ASPECTO_INICIAL },
    jugador: {
      pos: { x: 0, y: 0 }, mirada: { vista: 'frente', espejo: false, paso: 0 }, agachado: false, durmiendo: false, corre: false, aire: 100,
      cuerpo: { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 }, males: o.males ?? {},
      ropa, bolsa: [], plata: 0, chifle: 4, maleta: false,
    },
    vacas: [], peones: [], viboras: [], vecinos: [],
    tumbas: (o.tumbas ?? []).map((nombre) => ({
      pos: o.donde ?? { x: 0, y: 0 }, nombre, bolsa: [], plata: 0, tela: 0, enterrada: o.enterrada ?? true,
      minuto: (o.nacio ?? 420) - 24 * MINUTOS_DIA,
    })),
    buscado: o.buscado ?? 0, fama: o.fama ?? 0, sabidos: o.sabidos ?? [],
    carneada: { activa: false, avance: 0, ayudaste: false },
    vida: { cueros: 0, vacas: 0, ayudas: o.ayudas ?? 0, viboras: 0, nacio: o.nacio ?? 420, arboles: 0, obras: 0, vendimias: 0, robos: 0, bailes: 0 }, muerte: null,
  };
}

const todos = (m: Mundo): string[] => QUIENES.flatMap((q) => temas(m, q).map((t) => t.id));

/** Todos los años, con horas, climas y estados que se van turnando. */
function* variantes(): Generator<Mundo> {
  const climas: Clima[] = ['despejado', 'nublado', 'lluvia', 'tormenta'];
  const base = todos(mundo());
  let n = 0;
  for (let anio = 1797; anio <= 1828; anio++) {
    for (const mes of anio === 1797 ? [2, 8, 11] : [0, 3, 6, 9, 11]) {
      n++;
      yield mundo({ anio, mes, hora: (n * 5) % 24, clima: climas[n % 4]!, fama: [-80, 0, 80][n % 3]! });
      yield mundo({ anio, mes, hora: (n * 7) % 24, buscado: 90, agua: 100, sabidos: base });
    }
  }
  for (const hora of [0, 6, 12, 18, 23]) {
    for (const clima of climas) {
      for (const fama of [-80, 0, 80]) {
        yield mundo({ hora, clima, fama });
        yield mundo({ hora, clima, fama, buscado: 80, agua: 90, males: { veneno: 1 } });
        yield mundo({ hora, clima, fama, males: { sangrado: 1 }, desvestido: true, sabidos: base });
      }
    }
  }
}

function revisar(texto: string, donde: string): void {
  assert.ok(texto.trim().length > 0, `vacío: ${donde}`);
  assert.ok(texto.length <= 110, `${texto.length} caracteres en ${donde}: ${texto}`);
  assert.match(texto, PERMITIDOS, donde);
}

test('el ayudante pone la fecha que dice', () => {
  const f = fechaDe(minutoDe(1820, 0, 13));
  assert.deepEqual([f.anio, f.mes, f.hora], [1820, 0, 13]);
});

test('cada tema contesta, con páginas cortas y letras de la fuente', () => {
  for (const m of variantes()) {
    for (const quien of QUIENES) {
      revisar(saludo(m, quien), `saludo de ${quien}`);
      const lista = temas(m, quien);
      assert.ok(lista.length >= 6, quien);
      for (const { id, pregunta } of lista) {
        assert.ok(pregunta.length <= 34, `${pregunta.length}: ${pregunta}`);
        assert.match(pregunta, PERMITIDOS);
        const paginas = respuesta(m, quien, id);
        assert.ok(paginas.length > 0, id);
        for (const p of paginas) revisar(p, id);
      }
      for (const p of respuesta(m, quien, 'no-existe')) revisar(p, `desconocido de ${quien}`);
    }
    revisar(fraseGrito(m), 'grito');
  }
});

test('los ids no se repiten entre personas', () => {
  const ids = todos(mundo());
  assert.equal(new Set(ids).size, ids.length);
});

test('nombres y muertes', () => {
  for (const q of QUIENES) revisar(nombreDe(q), q);
  for (const c of CAUSAS) revisar(fraseMuerte(c), c);
});

test('el ganado inglés no aparece antes de 1820', () => {
  const todo = (m: Mundo): string =>
    QUIENES.flatMap((q) => [saludo(m, q), ...temas(m, q).flatMap((t) => respuesta(m, q, t.id))]).join(' ');
  for (const m of variantes()) {
    if (fechaDe(m.minuto).anio >= 1820) continue;
    assert.doesNotMatch(todo(m), /toneles|ingleses tienen|vacas inglesas/);
  }
  assert.match(respuesta(mundo({ anio: 1820, mes: 0 }), 'paisano', 'paisano-vacas').join(' '), /ingleses tienen.*toneles/);
  assert.doesNotMatch(respuesta(mundo({ anio: 1819, mes: 11 }), 'paisano', 'paisano-vacas').join(' '), /ingleses/);
});

test('las respuestas cambian con la situación', () => {
  const pedir = (o: Opciones): string => respuesta(mundo(o), 'curandera', 'sabina-quien').join(' ');
  const normal = pedir({});
  for (const o of [{ hora: 1 }, { clima: 'lluvia' }, { fama: 80 }, { fama: -80 }, { buscado: 90 }, { agua: 100 },
    { males: { sangrado: 1 } }, { males: { veneno: 1 } }, { sabidos: ['sabina-quien'] }] as Opciones[])
    assert.notEqual(pedir(o), normal, JSON.stringify(o));
});

test('no modifica el Mundo', () => {
  const congelar = <T>(x: T): T => {
    if (x && typeof x === 'object') { Object.values(x).forEach(congelar); Object.freeze(x); }
    return x;
  };
  const m = congelar(mundo({ agua: 100, buscado: 90, sabidos: ['sabina-agua'] }));
  const antes = JSON.stringify(m);
  for (const q of QUIENES) {
    saludo(m, q);
    for (const t of temas(m, q)) respuesta(m, q, t.id);
  }
  fraseGrito(m);
  assert.equal(JSON.stringify(m), antes);
});

const NOMBRE = 'Maximilianoooo';
const DIFUNTO = 'Encarnaciooooo';
const ID: Record<QuienVecino, string> = {
  curandera: 'sabina-agua', pulpero: 'pulpero-cueros', paisano: 'paisano-vacas',
  carneador: 'carneador-faena', carneadora: 'carneadora-asado',
  puestero: 'puestero-solo', chacarera: 'chacarera-vina', chacarero: 'chacarero-lagar',
};
/** El saludo en muchas horas y meses, para recorrer todas las variantes. */
const saludos = (quien: QuienVecino, o: Opciones): string[] => {
  const lista: string[] = [];
  for (let mes = 2; mes < 12; mes++) for (let hora = 0; hora < 24; hora++) lista.push(saludo(mundo({ nombre: NOMBRE, mes, hora, ...o }), quien));
  return [...new Set(lista)];
};
const ESTADOS: Opciones[] = [{}, { clima: 'lluvia' }, { agua: 100 }, { desvestido: true }, { fama: 80 }, { fama: -80 },
  { buscado: 90 }, { males: { veneno: 1 } }, { males: { sangrado: 1 } }, { ayudas: 2 }];

test('a quien no conocen no lo nombran', () => {
  for (const q of QUIENES) {
    for (const e of ESTADOS) {
      if (e.ayudas) continue;
      // Haber hablado con otra persona no alcanza.
      for (const s of saludos(q, { ...e, sabidos: [ID[q === 'paisano' ? 'pulpero' : 'paisano']] })) assert.ok(!s.includes(NOMBRE), s);
    }
  }
});

test('a quien ya preguntó lo saludan por el nombre, en cualquier estado', () => {
  for (const q of QUIENES) {
    for (const e of ESTADOS) {
      for (const s of saludos(q, { ...e, sabidos: [ID[q]] })) {
        assert.ok(s.includes(NOMBRE), `${q} ${JSON.stringify(e)}: ${s}`);
        revisar(s, q);
      }
    }
  }
});

test('haber ayudado alcanza solo para los de la carneada', () => {
  for (const q of QUIENES) {
    const nombran = saludos(q, { ayudas: 1 }).some((s) => s.includes(NOMBRE));
    assert.equal(nombran, q === 'carneador' || q === 'carneadora', q);
  }
});

test('con fama mala o búsqueda el saludo es frío, y la carneada se recuerda', () => {
  for (const q of QUIENES) {
    const base: Opciones = { sabidos: [ID[q]] };
    for (const e of [{ fama: -80 }, { buscado: 90 }] as Opciones[]) {
      const frio = saludos(q, { ...base, ...e });
      assert.ok(frio.length >= 1 && frio.length <= 2, q);
      const tibio = saludos(q, base);
      for (const s of frio) assert.ok(!tibio.includes(s), q);
    }
    assert.ok(saludos(q, { ...base, ayudas: 1 }).some((s) => /carne|sujetar|una mano/.test(s)), q);
  }
});

/** Dos años después de la muerte, en los primeros meses de la vida nueva. */
const HEREDERO: Opciones = { nacio: 30 * MINUTOS_DIA, anio: 1799, mes: 9, tumbas: ['Otra', DIFUNTO], nombre: NOMBRE };

test('quien hereda es conocido apenas le habló, y se habla del anterior seis meses', () => {
  for (const q of QUIENES) {
    const antes = saludo(mundo(HEREDERO), q);
    assert.ok(!antes.includes(NOMBRE) && !antes.includes(DIFUNTO), antes);
    const conocido: Opciones = { ...HEREDERO, sabidos: [ID[q]] };
    const conCruz = saludo(mundo(conocido), q);
    const sinCruz = saludo(mundo({ ...conocido, enterrada: false }), q);
    for (const s of [conCruz, sinCruz]) {
      assert.ok(s.includes(NOMBRE) && s.includes(DIFUNTO), s);
      revisar(s, q);
    }
    assert.match(conCruz, /cruz/);
    assert.match(sinCruz, /no se supo más/);
    assert.ok(!saludo(mundo({ ...conocido, anio: 1800, mes: 6 }), q).includes(DIFUNTO), q);
  }
  assert.match(respuesta(mundo({ ...HEREDERO, sabidos: ['sabina-quien'] }), 'curandera', 'sabina-quien').join(' '), /otra persona/);
});

test('se puede preguntar por quien no volvió solo mientras el cuerpo esté sin enterrar', () => {
  const tiene = (o: Opciones, q: QuienVecino): boolean => temas(mundo(o), q).some((t) => t.id === 'paisano-difunto');
  for (const q of QUIENES) {
    assert.equal(tiene({ ...HEREDERO, enterrada: false }, q), q === 'paisano', q);
    assert.equal(tiene(HEREDERO, q), false, q);
    assert.equal(tiene({}, q), false, q);
  }
  // Sigue pasados los seis meses, mientras nadie lo entierre.
  assert.ok(tiene({ ...HEREDERO, enterrada: false, anio: 1805 }, 'paisano'));
  for (const sabidos of [[], ['paisano-difunto']]) {
    const m = mundo({ ...HEREDERO, enterrada: false, sabidos, agua: 100 });
    const tema = temas(m, 'paisano').at(-1)!;
    assert.ok(tema.pregunta.includes(DIFUNTO) && tema.pregunta.length <= 34, tema.pregunta);
    const paginas = respuesta(m, 'paisano', tema.id);
    for (const p of paginas) revisar(p, tema.id);
    assert.match(paginas.join(' '), /no se supo más/);
  }
  // Haber preguntado eso alcanza para que te conozca.
  assert.ok(saludo(mundo({ ...HEREDERO, sabidos: ['paisano-difunto'] }), 'paisano').includes(NOMBRE));
});

test('la seña sale de donde quedó el cuerpo', () => {
  const casos: [number, number, string][] = [
    [480, 610, 'cerca de la pulpería'], [240, 300, 'cerca del rancho de Sabina'], [180, 850, 'cerca del claro de las carneadas'],
    [790, 590, 'cerca del paso del arroyo'], [1180, 230, 'cerca del corral'], [1340, 390, 'cerca de la estancia'],
    [900, 260, 'por la orilla del arroyo'], [1180, 40, 'al norte del corral'], [1500, 380, 'al este de la estancia'],
    [180, 1000, 'al sur del claro de las carneadas'], [20, 300, 'al oeste del rancho de Sabina'],
  ];
  for (const [x, y, sena] of casos) {
    const paginas = respuesta(mundo({ ...HEREDERO, enterrada: false, donde: { x, y } }), 'paisano', 'paisano-difunto');
    assert.ok(paginas.join(' ').includes(`iba ${sena}.`), `${x},${y}: ${paginas[1]}`);
  }
  // Ninguna seña, caiga donde caiga, pasa la página.
  for (let x = 0; x <= 1536; x += 48) for (let y = 0; y <= 1024; y += 48)
    for (const p of respuesta(mundo({ ...HEREDERO, enterrada: false, donde: { x, y } }), 'paisano', 'paisano-difunto')) revisar(p, `${x},${y}`);
});

test('todas las frases con nombre entran en la página', () => {
  const tumba: Opciones = { ...HEREDERO, tumbas: [DIFUNTO], ayudas: 1, sabidos: todos(mundo()) };
  for (const q of QUIENES) {
    for (const e of ESTADOS) {
      for (const s of saludos(q, { sabidos: [ID[q]], ayudas: 1, ...e })) revisar(s, q);
      for (const enterrada of [true, false]) revisar(saludo(mundo({ ...tumba, ...e, enterrada }), q), q);
    }
  }
});

test('el saludo sigue al trato', () => {
  for (const q of QUIENES) {
    const con = (trato: number): Mundo => { const m = mundo({ nombre: NOMBRE }); m.trato[q] = trato; return m; };
    assert.equal(saludoTrato(con(0), q), null);
    const frases = [30, -30, -80].map((t) => saludoTrato(con(t), q)!);
    const regalo = con(50);
    regalo.regalos[q] = regalo.minuto;
    frases.push(saludoTrato(regalo, q)!);
    const robo = con(-20);
    robo.hechos.push({ quien: q, que: 'robo', minuto: robo.minuto });
    frases.push(saludoTrato(robo, q)!);
    assert.equal(new Set(frases).size, 5, q);
    for (const f of frases) revisar(f, q);
    assert.equal(saludo(con(-80), q), frases[2]);
    assert.deepEqual(temas(con(-80), q), []);
    assert.deepEqual(respuesta(con(-80), q, ID[q]), [frases[2]]);
    // En el baile saludan de otra manera.
    const m = con(30);
    m.baile = { obra: 1, hasta: m.minuto + 10, invitados: [q], pelea: 'no' };
    assert.ok(!frases.includes(saludo(m, q)));
    revisar(saludo(m, q), `baile ${q}`);
  }
});

test('se cuenta lo que hiciste, el del papel y la pelea', () => {
  const rumores = (m: Mundo): string[] => respuesta(m, 'paisano', 'paisano-rumores');
  const antes = rumores(mundo());
  for (const que of ['ayuda', 'regalo', 'robo', 'saqueo', 'baile', 'minga', 'pelea', 'vendimia'] as const) {
    const m = mundo();
    m.hechos.push({ quien: 'paisano', que, minuto: m.minuto });
    const ahora = rumores(m);
    assert.equal(ahora.length, antes.length + 1, que);
    for (const p of ahora) revisar(p, que);
  }
  for (const fama of [-80, 0, 80]) revisar(fraseVisita(mundo({ fama })), 'visita');
  const m = mundo();
  m.tierra.negada = true;
  revisar(fraseVisita(m), 'vuelve');
  m.baile = { obra: 1, hasta: m.minuto, invitados: ['puestero', 'chacarero'], pelea: 'ahora' };
  const pelea = frasePelea(m);
  assert.match(pelea[0]!, /Anselmo y Domingo/);
  for (const p of pelea) revisar(p, 'pelea');
});
