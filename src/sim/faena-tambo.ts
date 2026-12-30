/** El tambo: arrimar cada ternero a su madre y ordeñar alternando las manos, parejo. */
import { cartel } from './avisos.ts';
import { bestia, llevar, probar, unoMas, type Caja, type Puesto, type Reglas } from './faenas.ts';
import { dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { TAMBO as N } from './numeros-faenas.ts';
import type { Bestia, Faena } from './tipos.ts';

const CAMPO: Caja = { x0: -88, x1: 88, y0: -44, y1: 80 };
/** sigue: el ternero ya te tomó confianza. sentado: en el banquito. mano: la última, y cuánto hace. */
type Animo = { sigue: boolean; sentado: boolean; mano: number; hace: number };
const animos = new WeakMap<Faena, Animo>();
function animo(f: Faena): Animo {
  let a = animos.get(f);
  if (!a) animos.set(f, (a = { sigue: false, sentado: false, mano: 0, hace: 0 }));
  return a;
}
const vaca = (f: Faena): Bestia => f.bestias[f.hechos]!;
const ternero = (f: Faena): Bestia => f.bestias[N.vacas + f.hechos]!;

/** A quién hay que ir ahora: al ternero, o a la madre cuando ya viene atrás. */
export const buscado = (f: Faena): Punto | null => (f.paso === 'arrimar' ? (animo(f).sigue ? vaca(f) : ternero(f)).pos : null);

export const TAMBO: Reglas = {
  total: N.vacas,
  pasos: ['arrimar', 'ordeñar'],
  bestias: ['lechera', 'lechera', 'lechera', 'ternero', 'ternero', 'ternero'],
  caja: { x0: CAMPO.x0 - 8, x1: CAMPO.x1 + 8, y0: CAMPO.y0 - 8, y1: CAMPO.y1 + 8 },
  armar: (pos) => [
    ...[-60, 0, 60].map((x) => bestia('lechera', pos, x, -30)),
    // Cruzados: cada uno lejos de la madre.
    ...[60, -60, 0].map((x) => bestia('ternero', pos, x, 70)),
  ],

  accion(m, f) {
    if (m.caballos.some((c) => c.estado === 'montado')) return null;
    const a = animo(f);
    if (f.paso === 'arrimar') {
      const falta = dist(ternero(f).pos, vaca(f).pos);
      return { rotulo: a.sigue ? 'Llevalo con la madre' : 'Andá a buscar al ternero', avance: 1 - falta / 160 };
    }
    if (!a.sentado) return { rotulo: dist(vaca(f).pos, m.jugador.pos) <= N.sentarse ? 'Apretá: sentarte a ordeñar' : 'Arrimate a la vaca', avance: f.avance };
    return { rotulo: 'Izquierda y derecha, parejo', avance: f.avance, pulso: a.mano ? a.hace / N.lento : 0, franja: [N.parejo[0]! / N.lento, N.parejo[1]! / N.lento] };
  },

  faenar(m, f, orden, nueva, _dt) {
    if (f.paso !== 'ordeñar') return false;
    const a = animo(f);
    if (!a.sentado) {
      if (nueva && dist(vaca(f).pos, m.jugador.pos) <= N.sentarse) { a.sentado = true; a.mano = 0; a.hace = 0; }
      return a.sentado;
    }
    if (nueva || orden.dir.y > 0.5) { a.sentado = false; return false; }
    const mano = orden.dir.x > 0.5 ? 1 : orden.dir.x < -0.5 ? -1 : 0;
    if (!mano || mano === a.mano) return true;
    // El primer tirón no tiene con qué compararse.
    if (a.mano) {
      const bien = a.hace >= N.parejo[0]! && a.hace <= N.parejo[1]!;
      probar(f, bien);
      if (a.hace < N.rapido || a.hace > N.lento) {
        f.avance = Math.max(0, f.avance - N.derrama);
        cartel(m, a.hace < N.rapido ? 'Tan apurado, va todo al piso.' : 'La vaca se aburrió y pateó el balde.');
      } else f.avance = Math.min(1, f.avance + (bien ? 1 : 0.6) / N.tirones);
    }
    a.mano = mano;
    a.hace = 0;
    if (f.avance >= 1 - 1e-9) {
      vaca(f).estado = 'lista';
      ternero(f).estado = 'lista';
      animos.delete(f);
      unoMas(m, f, 'arrimar');
      return false;
    }
    return true;
  },

  mover(m, f, dt) {
    const a = animo(f);
    if (f.paso === 'ordeñar') {
      a.hace = Math.min(5, a.hace + dt);
      if (a.sentado && dist(vaca(f).pos, m.jugador.pos) > N.sentarse + 10) a.sentado = false;
      return;
    }
    const t = ternero(f);
    const p = m.jugador.pos;
    const d = dist(t.pos, p);
    if (d <= N.engancha) a.sigue = true;
    else if (d > N.pierde && a.sigue) { a.sigue = false; probar(f, false); cartel(m, 'El ternero se quedó mirando una mariposa.'); }
    // Cerca de la madre no hace falta llevarlo: va solo.
    if (a.sigue && dist(p, vaca(f).pos) <= N.sentarse + 10) llevar(m, f, t, vaca(f).pos, N.sigue, dt, CAMPO);
    else if (a.sigue && d > 14) llevar(m, f, t, p, N.sigue, dt, CAMPO);
    else t.paso = 0;
    if (dist(t.pos, vaca(f).pos) > N.llega) return;
    probar(f, true);
    t.estado = 'sujeta';
    t.paso = 0;
    vaca(f).estado = 'sujeta';
    f.paso = 'ordeñar';
    a.sigue = false;
    a.sentado = dist(vaca(f).pos, p) <= N.sentarse + 10;
    a.mano = 0;
    cartel(m, 'Bajó la leche. A las manos.');
  },

  puestos(f) {
    const r: Puesto[] = [];
    for (let i = 0; i <= Math.min(f.hechos, N.vacas - 1); i++) {
      if (i === f.hechos && f.paso !== 'ordeñar') break;
      const v = f.bestias[i]!;
      r.push({ cuadro: 'balde', x: v.pos.x + 14, y: v.pos.y + 6 });
    }
    return r;
  },
};
