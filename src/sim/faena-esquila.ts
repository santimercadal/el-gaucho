/** La esquila: arrinconar la oveja sin espantarla, maniarla y pasar la tijera solo cuando está quieta. */
import { cartel } from './avisos.ts';
import { bestia, cerco, llevar, probar, unoMas, type Caja, type Puesto, type Reglas } from './faenas.ts';
import { dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { CORRAL, ESQUILA as N } from './numeros-faenas.ts';
import { azar } from './tiempo.ts';
import type { Bestia, Faena, Mundo } from './tipos.ts';

const ADENTRO: Caja = { x0: -CORRAL.ancho + 8, x1: CORRAL.ancho - 8, y0: -CORRAL.alto + 8, y1: CORRAL.alto - 8 };
type Animo = { antes: Punto | null; disparada: number; meta: Punto; t: number; quieta: number; forzo: number; tajo: boolean };
const animos = new WeakMap<Faena, Animo>();
function animo(f: Faena): Animo {
  let a = animos.get(f);
  if (!a) animos.set(f, (a = { antes: null, disparada: 0, meta: f.pos, t: 0, quieta: N.quieta[0]!, forzo: 0, tajo: false }));
  return a;
}
const actual = (f: Faena): Bestia => f.bestias[f.hechos]!;
/** Las que esperan van afuera, a la derecha; las esquiladas, a la izquierda. */
const AFUERA = CORRAL.ancho + 24;
export const contraElCerco = (f: Faena, p: Punto): boolean => Math.abs(p.x - f.pos.x) >= CORRAL.ancho - N.pared || Math.abs(p.y - f.pos.y) >= CORRAL.alto - N.pared;

function entrar(f: Faena): void {
  Object.assign(actual(f), { pos: { x: f.pos.x, y: f.pos.y }, estado: 'suelta' });
}
function siguiente(m: Mundo, f: Faena): void {
  Object.assign(actual(f), { pos: { x: f.pos.x - AFUERA, y: f.pos.y - 36 + f.hechos * 24 }, estado: 'lista', paso: 0, espejo: false });
  animos.delete(f);
  unoMas(m, f, 'arrinconar');
  if (m.faena === f) entrar(f);
}

function arrear(m: Mundo, f: Faena, dt: number): void {
  const a = animo(f);
  const o = actual(f);
  const p = m.jugador.pos;
  const anduvo = a.antes !== null && (a.antes.x !== p.x || a.antes.y !== p.y);
  a.antes = { x: p.x, y: p.y };
  const d = dist(o.pos, p);
  if (a.disparada > 0) {
    a.disparada -= dt;
    llevar(m, f, o, a.meta, N.disparada, dt, ADENTRO);
    return;
  }
  if (anduvo && d < N.asusta) f.fuerza = Math.min(1, f.fuerza + (m.jugador.agachado ? N.sustoAgachado : N.sustoAndando) * dt);
  else f.fuerza = Math.max(0, f.fuerza - N.calma * dt);
  if (f.fuerza >= 1) {
    f.fuerza = 0;
    a.disparada = 1.4;
    a.meta = { x: 2 * f.pos.x - o.pos.x, y: 2 * f.pos.y - o.pos.y };
    probar(f, false);
    cartel(m, 'Se espantó. Más despacio, que no es un malón.');
    return;
  }
  if (d >= N.asusta || d < 1) { o.paso = 0; return; }
  llevar(m, f, o, { x: o.pos.x + ((o.pos.x - p.x) / d) * 20, y: o.pos.y + ((o.pos.y - p.y) / d) * 20 }, N.huye + N.apura * f.fuerza, dt, ADENTRO);
}

export const ESQUILA: Reglas = {
  total: N.ovejas,
  pasos: ['arrinconar', 'maniar', 'tijera'],
  bestias: ['oveja', 'oveja', 'oveja', 'oveja'],
  caja: { x0: -AFUERA - 14, x1: AFUERA + 14, y0: -CORRAL.alto - 8, y1: CORRAL.alto + 8 },
  armar: (pos) => Array.from({ length: N.ovejas }, (_, i) => (i ? bestia('oveja', pos, AFUERA, -60 + i * 24) : bestia('oveja', pos, 0, 0))),

  accion(m, f) {
    if (m.caballos.some((c) => c.estado === 'montado')) return null;
    const o = actual(f);
    const d = dist(o.pos, m.jugador.pos);
    if (f.paso === 'arrinconar') {
      const rotulo = d <= N.mano && contraElCerco(f, o.pos) ? 'Apretá: agarrarla' : f.fuerza > 0.6 ? 'Pará, que se espanta' : 'Arreala contra el cerco';
      return { rotulo, avance: 0, pulso: f.fuerza, franja: [0, 0.7] };
    }
    if (d > N.mano + 8) return { rotulo: 'Arrimate a la oveja', avance: f.avance };
    if (f.paso === 'maniar') return { rotulo: 'Mantené: maniar', avance: f.avance };
    return { rotulo: f.fuerza >= N.sacudon ? 'Soltá' : f.fuerza > 0.25 ? '¡Ojo, se sacude!' : 'Mantené: tijera', avance: f.avance, pulso: f.fuerza, franja: [0, N.sacudon] };
  },

  faenar(m, f, orden, nueva, dt) {
    const a = animo(f);
    const o = actual(f);
    const d = dist(o.pos, m.jugador.pos);
    if (f.paso === 'arrinconar') {
      if (!nueva || d > N.mano) return false;
      const bien = contraElCerco(f, o.pos);
      probar(f, bien);
      if (!bien) {
        cartel(m, 'Se te escurrió. En el medio no hay quien la agarre.');
        a.disparada = 1;
        a.meta = { x: 2 * f.pos.x - o.pos.x, y: 2 * f.pos.y - o.pos.y };
        return false;
      }
      o.estado = 'sujeta';
      o.paso = 0;
      f.fuerza = 0;
      f.paso = 'maniar';
      return false;
    }
    if (d > N.mano + 8 || !orden.accion) return false;
    if (f.paso === 'maniar') {
      f.avance = Math.min(1, f.avance + dt / N.maniar);
      if (f.avance >= 1) { f.avance = 0; f.paso = 'tijera'; a.t = 0; cartel(m, 'Maniada. A la tijera.'); }
      return true;
    }
    if (f.fuerza < N.sacudon) f.avance = Math.min(1, f.avance + dt / N.tijera);
    else if (!a.tajo && (a.forzo += dt) > 0.12) {
      a.tajo = true;
      probar(f, false);
      f.avance = Math.max(0, f.avance - N.tajo);
      cartel(m, 'Tajo. La oveja te lo va a recordar.');
    }
    if (f.avance >= 1) { cartel(m, 'Vellón entero. Largala.'); siguiente(m, f); }
    return true;
  },

  mover(m, f, dt) {
    if (f.paso === 'arrinconar') { arrear(m, f, dt); return; }
    const o = actual(f);
    o.paso = 0;
    if (f.paso !== 'tijera') return;
    // Quieta, el aviso que sube, el sacudón.
    const a = animo(f);
    a.t += dt;
    if (a.t >= a.quieta + N.aviso + N.sacude) {
      if (!a.tajo) probar(f, true);
      a.t = 0;
      a.forzo = 0;
      a.tajo = false;
      a.quieta = N.quieta[0]! + azar(m) * N.quieta[1]!;
    }
    f.fuerza = a.t < a.quieta ? 0 : a.t < a.quieta + N.aviso ? 0.3 + (0.35 * (a.t - a.quieta)) / N.aviso : 0.95;
    if (f.fuerza >= N.sacudon) o.espejo = Math.floor(a.t * 8) % 2 === 0;
  },

  puestos(f) {
    const r: Puesto[] = cerco(f.pos);
    for (let i = 0; i < f.hechos; i++) r.push({ cuadro: 'vellon', x: f.pos.x - AFUERA + (i % 2) * 14 - 7, y: f.pos.y + 56 + Math.floor(i / 2) * 8 });
    return r;
  },
};
