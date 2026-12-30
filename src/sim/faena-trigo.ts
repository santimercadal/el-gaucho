/** El trigo: segar las hileras a compás, trillar arreando las yeguas en redondo y aventar cuando sopla. */
import { cartel } from './avisos.ts';
import { caballoAlLado, montado, bajarse, pedidoCaballo } from './caballos.ts';
import { bestia, llevar, probar, unoMas, type Caja, type Puesto, type Reglas } from './faenas.ts';
import { dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { TRIGO as N } from './numeros-faenas.ts';
import { azar } from './tiempo.ts';
import type { Faena, Mundo } from './tipos.ts';

const PLANTAS = N.columnas * N.hileras;
const ERA: Caja = { x0: N.era.x - N.radio, x1: N.era.x + N.radio, y0: N.era.y - N.radio, y1: N.era.y + N.radio };
export const era = (f: Faena): Punto => ({ x: f.pos.x + N.era.x, y: f.pos.y + N.era.y });
/** El trozo k del trigal, contando como se camina: una hilera de ida y la otra de vuelta. */
export function trozo(f: Faena, k: number): Punto {
  const fila = Math.floor(k / N.columnas);
  const c = fila % 2 ? N.columnas - 1 - (k % N.columnas) : k % N.columnas;
  return { x: f.pos.x + N.x + c * N.lado + N.lado / 2, y: f.pos.y + N.y + fila * N.lado + N.lado / 2 };
}
export const segados = (f: Faena): number => (f.paso === 'segar' ? Math.round(f.avance * PLANTAS) : PLANTAS);

type Animo = {
  /** Segar: compás que avanza con los pasos, y cuánto hace que no se camina. */ compas: number; parado: number;
  antes: Punto | null;
  /** Trillar: rumbo de la ronda, lo andado al revés y la tanda que se está juzgando. */ sentido: number; contra: number; tanda: number; fuera: number;
  /** Aventar: cuánto falta para que cambie el viento, hacia dónde va y cuánto para otra palada. */ cambia: number; sopla: boolean; pala: number;
};
const animos = new WeakMap<Faena, Animo>();
function animo(f: Faena): Animo {
  let a = animos.get(f);
  if (!a) animos.set(f, (a = { compas: 0, parado: 9, antes: null, sentido: 0, contra: 0, tanda: 0, fuera: 0, cambia: 1.5, sopla: false, pala: 0 }));
  return a;
}
const compas = (a: Animo): number => { const v = (a.compas / N.periodo) % 2; return v < 1 ? v : 2 - v; };
const enAnillo = (d: number): boolean => d >= N.cerca && d <= N.lejos;

function segar(m: Mundo, f: Faena): void {
  const a = animo(f);
  if (a.parado > 0.2) { cartel(m, 'La hoz va con el paso. Caminá.'); return; }
  const k = segados(f);
  if (dist(trozo(f, k), m.jugador.pos) > N.alcance) return;
  const p = compas(a);
  const bien = p >= N.franja[0]! && p <= N.franja[1]!;
  probar(f, bien);
  // Fuera de compás sale un manojo en vez de dos.
  const van = Math.min(PLANTAS, k + (bien ? 2 : 1));
  f.avance = van / PLANTAS;
  if (van >= PLANTAS) { unoMas(m, f, 'trillar'); cartel(m, 'Segado. A la era, que hay que trillar.'); }
}

/** La ronda: se cuenta lo que se anda alrededor de la era, para un solo lado y a buena distancia. */
function trillar(m: Mundo, f: Faena, dt: number): void {
  const a = animo(f);
  const c = era(f);
  const p = m.jugador.pos;
  const antes = a.antes;
  a.antes = { x: p.x, y: p.y };
  let giro = 0;
  if (antes && (antes.x !== p.x || antes.y !== p.y)) {
    giro = Math.atan2(p.y - c.y, p.x - c.x) - Math.atan2(antes.y - c.y, antes.x - c.x);
    if (giro > Math.PI) giro -= 2 * Math.PI;
    if (giro < -Math.PI) giro += 2 * Math.PI;
  }
  const d = dist(p, c);
  let van = 0;
  if (Math.abs(giro) > 1e-4) {
    const lado = Math.sign(giro);
    if (!a.sentido) a.sentido = lado;
    if (lado === a.sentido) a.contra = 0;
    else if ((a.contra += Math.abs(giro)) > 0.8) { a.sentido = lado; a.contra = 0; }
    a.tanda += dt;
    if (!enAnillo(d) || lado !== a.sentido) a.fuera += dt;
    else van = Math.min(Math.abs(giro), (montado(m) ? N.galope : N.tranco) * dt);
    if (a.tanda >= 2) {
      probar(f, a.fuera < 0.4);
      if (a.fuera >= 0.4) cartel(m, d < N.cerca ? 'Encima no: se desparraman.' : d > N.lejos ? 'Desde allá no te oyen.' : 'En redondo, y para un solo lado.');
      a.tanda = 0;
      a.fuera = 0;
    }
  }
  // Las yeguas van adelante de quien las arrea.
  const rumbo = Math.atan2(p.y - c.y, p.x - c.x);
  f.bestias.forEach((y, i) => {
    if (!van) { y.paso = 0; return; }
    const va = rumbo + a.sentido * (1.2 + i * 0.7);
    llevar(m, f, y, { x: c.x + Math.cos(va) * N.radio * 0.7, y: c.y + Math.sin(va) * N.radio * 0.7 }, 80, dt, ERA);
  });
  f.avance = Math.min(1, f.avance + van / (N.vueltas * 2 * Math.PI));
  if (f.avance >= 1) {
    if (montado(m)) bajarse(m);
    unoMas(m, f, 'aventar');
    cartel(m, 'Trillado. Ahora, al viento con la horquilla.');
  }
}

function viento(m: Mundo, f: Faena, dt: number): void {
  const a = animo(f);
  a.pala -= dt;
  a.cambia -= dt;
  if (a.cambia <= 0) {
    a.sopla = !a.sopla;
    const [min, mas] = a.sopla ? N.sopla : N.calma;
    a.cambia = min! + azar(m) * mas!;
  }
  const meta = a.sopla ? 0.9 : 0.18;
  f.fuerza = Math.max(0, Math.min(1, f.fuerza + Math.sign(meta - f.fuerza) * Math.min(Math.abs(meta - f.fuerza), 1.6 * dt)));
}

export const TRIGO: Reglas = {
  total: 3,
  pasos: ['segar', 'trillar', 'aventar'],
  bestias: ['yegua', 'yegua', 'yegua'],
  caja: { x0: N.x - 4, x1: -N.x + 4, y0: N.y - 4, y1: N.era.y + 70 },
  armar: (pos) => Array.from({ length: N.yeguas }, (_, i) => bestia('yegua', pos, N.era.x - 24 + i * 24, N.era.y)),

  accion(m, f) {
    const c = montado(m);
    if (f.paso === 'trillar') {
      if (!c && caballoAlLado(m)) return { rotulo: 'Apretá: montar. O arrealas a pie', avance: f.avance };
      const d = dist(m.jugador.pos, era(f));
      return { rotulo: d < N.cerca ? 'Abrite de la era' : d > N.lejos ? 'Arrimate a la era' : c ? 'En redondo, sin parar' : 'Rebenque y en redondo', avance: f.avance };
    }
    if (c) return null;
    const a = animo(f);
    if (f.paso === 'segar') {
      const cerca = dist(trozo(f, segados(f)), m.jugador.pos) <= N.alcance;
      return { rotulo: cerca ? 'Caminá y cortá a compás' : 'Seguí la hilera', avance: f.avance, pulso: compas(a), franja: N.franja };
    }
    if (dist(m.jugador.pos, era(f)) > N.aventar) return { rotulo: 'Arrimate a la era', avance: f.avance };
    return { rotulo: f.fuerza >= N.viento ? '¡Ahora, que sopla!' : 'Aventá cuando sople', avance: f.avance, pulso: f.fuerza, franja: [N.viento, 1] };
  },

  faenar(m, f, _orden, nueva) {
    if (!nueva) return false;
    if (f.paso === 'segar') segar(m, f);
    else if (f.paso === 'trillar') { if (!montado(m) && caballoAlLado(m)) pedidoCaballo(m, { tipo: 'montar' }); }
    else if (dist(m.jugador.pos, era(f)) <= N.aventar && animo(f).pala <= 0) {
      animo(f).pala = N.entrePaladas;
      const bien = f.fuerza >= N.viento;
      probar(f, bien);
      // Sin viento, casi todo vuelve a caer junto.
      f.avance = Math.min(1, f.avance + (bien ? 1 : 0.35) / N.paladas);
      if (!bien) cartel(m, 'Sin viento, la paja te cae en la cabeza.');
      if (f.avance >= 1 - 1e-9) { f.avance = 1; unoMas(m, f, 'aventar'); }
    }
    return false;
  },

  mover(m, f, dt) {
    const a = animo(f);
    if (f.paso === 'segar') {
      const p = m.jugador.pos;
      const anduvo = a.antes !== null && (a.antes.x !== p.x || a.antes.y !== p.y);
      a.antes = { x: p.x, y: p.y };
      if (anduvo) { a.compas += dt; a.parado = 0; } else a.parado += dt;
    } else if (f.paso === 'trillar') trillar(m, f, dt);
    else viento(m, f, dt);
  },

  puestos(f) {
    const r: Puesto[] = [];
    const k = segados(f);
    for (let i = 0; i < PLANTAS; i++) {
      const p = trozo(f, i);
      r.push(i < k ? { cuadro: 'trigal-1', x: p.x, y: p.y + N.lado / 2, piso: true } : { cuadro: 'trigal-0', x: p.x, y: p.y + N.lado / 2 });
    }
    const c = era(f);
    // El dibujo mide 96×64: su medio va en el centro de la ronda.
    r.push({ cuadro: 'era', x: c.x, y: c.y + 32, piso: true });
    // Una gavilla cada medio metro de hilera segada, mientras no se lleven a la era.
    if (f.paso === 'segar') for (let i = 5; i < k; i += 6) { const p = trozo(f, i); r.push({ cuadro: 'gavilla', x: p.x, y: p.y + N.lado / 2 }); }
    else r.push({ cuadro: 'parva', x: c.x + N.radio + 26, y: c.y + 8 });
    return r;
  },
};
