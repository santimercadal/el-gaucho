/** La yerra: enlazar el ternero que corre, voltearlo aguantando los tirones y apoyar el hierro lo justo. */
import { cartel } from './avisos.ts';
import { franjaLazo } from './destrezas.ts';
import { bestia, cerco, llevar, probar, unoMas, type Caja, type Reglas } from './faenas.ts';
import { dist } from './lugares.ts';
import { CORRAL, YERRA as N } from './numeros-faenas.ts';
import { azar } from './tiempo.ts';
import type { Bestia, Faena, Mundo } from './tipos.ts';

const ADENTRO: Caja = { x0: -CORRAL.ancho + 8, x1: CORRAL.ancho - 8, y0: -CORRAL.alto + 8, y1: CORRAL.alto - 8 };
/** revoleo: segundos con el lazo en el aire. tiron: cuánto hace que empezó la tanda; calma, cuánto dura la de ahora. */
type Animo = { revoleo: number | null; angulo: number; lado: 1 | -1; cambia: number; t: number; calma: number; forzo: number; quemando: boolean };
const animos = new WeakMap<Faena, Animo>();
function animo(f: Faena): Animo {
  let a = animos.get(f);
  if (!a) animos.set(f, (a = { revoleo: null, angulo: 0, lado: 1, cambia: 3, t: 0, calma: N.calma[0]!, forzo: 0, quemando: false }));
  return a;
}
const actual = (f: Faena): Bestia => f.bestias[f.hechos]!;
const punteria = (t: number): number => { const v = (t / N.periodo) % 2; return v < 1 ? v : 2 - v; };

function siguiente(m: Mundo, f: Faena): void {
  actual(f).estado = 'lista';
  actual(f).pos = { x: f.pos.x - 45 + f.hechos * 30, y: f.pos.y + CORRAL.alto - 10 };
  actual(f).paso = 0;
  animos.delete(f);
  unoMas(m, f, 'enlazar');
}

export const YERRA: Reglas = {
  total: N.terneros,
  pasos: ['enlazar', 'voltear', 'marcar'],
  bestias: ['ternero', 'ternero', 'ternero', 'ternero'],
  caja: { x0: -CORRAL.ancho - 8, x1: CORRAL.ancho + 8, y0: -CORRAL.alto - 8, y1: CORRAL.alto + 8 },
  armar: (pos) => Array.from({ length: N.terneros }, (_, i) => bestia('ternero', pos, -45 + i * 30, -CORRAL.alto + 12)),

  accion(m, f) {
    if (m.caballos.some((c) => c.estado === 'montado')) return null;
    const a = animo(f);
    const d = dist(actual(f).pos, m.jugador.pos);
    if (f.paso === 'enlazar') {
      if (a.revoleo !== null) return { rotulo: 'Soltá en la franja', avance: 0, pulso: punteria(a.revoleo), franja: franjaLazo(m, N.franja) };
      return { rotulo: d <= N.alcance ? 'Mantené: revolear' : 'Arrimate al ternero', avance: 0 };
    }
    if (d > N.mano) return { rotulo: 'Arrimate al ternero', avance: f.avance };
    if (f.paso === 'voltear') return { rotulo: f.fuerza >= N.tiron ? 'Aflojá' : 'Mantené: voltear', avance: f.avance, pulso: f.fuerza, franja: [0, N.tiron] };
    return { rotulo: f.fuerza ? 'Soltá en la franja' : 'Mantené: marcar', avance: f.avance, pulso: f.fuerza, franja: N.marca };
  },

  faenar(m, f, orden, nueva, dt) {
    const a = animo(f);
    const t = actual(f);
    const d = dist(t.pos, m.jugador.pos);
    if (f.paso === 'enlazar') {
      if (a.revoleo === null) { if (nueva) a.revoleo = 0; return false; }
      if (orden.accion) { a.revoleo += dt; return false; }
      const p = punteria(a.revoleo);
      a.revoleo = null;
      const [desde, hasta] = franjaLazo(m, N.franja);
      const bien = p >= desde && p <= hasta && d <= N.alcance;
      probar(f, bien);
      if (!bien) { cartel(m, d > N.alcance ? 'El lazo no llegó. El ternero ni se enteró.' : 'Erraste el tiro.'); return false; }
      t.estado = 'sujeta';
      f.paso = 'voltear';
      a.t = 0;
      a.forzo = 0;
      cartel(m, '¡Enlazado! Ahora, al suelo.');
      return false;
    }
    if (f.paso === 'voltear') {
      if (d > N.mano || !orden.accion) return false;
      if (f.fuerza >= N.tiron) {
        a.forzo += dt;
        f.avance = Math.max(0, f.avance - N.pierde * dt);
      } else f.avance = Math.min(1, f.avance + dt / N.voltear);
      if (f.avance >= 1) {
        f.avance = 0;
        f.fuerza = 0;
        f.paso = 'marcar';
        a.quemando = false;
        cartel(m, 'Al suelo. Traé el hierro.');
      }
      return true;
    }
    // Marcar: el hierro tiene que apoyarse desde cero, no con el botón que venía apretado.
    if (nueva && d <= N.mano) a.quemando = true;
    if (!a.quemando) return false;
    if (orden.accion) {
      f.fuerza = Math.min(1, f.fuerza + dt / N.hierro);
      if (f.fuerza < 1) return true;
    }
    a.quemando = false;
    const marca = f.fuerza;
    f.fuerza = 0;
    if (marca < N.marca[0]!) { probar(f, false); cartel(m, 'No agarró la marca. De nuevo.'); return false; }
    probar(f, marca <= N.marca[1]!);
    cartel(m, marca <= N.marca[1]! ? 'Marca clarita.' : 'Lo chamuscaste. El ternero opina fuerte.');
    siguiente(m, f);
    return false;
  },

  mover(m, f, dt) {
    const a = animo(f);
    const t = actual(f);
    if (f.paso === 'enlazar') {
      a.cambia -= dt;
      if (a.cambia <= 0) { a.lado = a.lado > 0 ? -1 : 1; a.cambia = 2.5 + azar(m) * 3; }
      // Persigue un punto que da vueltas un poco adelante.
      const va = Math.atan2((t.pos.y - f.pos.y) / N.ry, (t.pos.x - f.pos.x) / N.rx) + a.lado * 0.5;
      // Si algo lo frena, encara para el medio y da la vuelta para el otro lado.
      if (!llevar(m, f, t, { x: f.pos.x + Math.cos(va) * N.rx, y: f.pos.y + Math.sin(va) * N.ry }, N.correr, dt, ADENTRO) && !llevar(m, f, t, f.pos, N.correr, dt, ADENTRO)) a.lado = a.lado > 0 ? -1 : 1;
      return;
    }
    if (f.paso !== 'voltear') { t.paso = 0; return; }
    if (dist(t.pos, m.jugador.pos) > 26) llevar(m, f, t, m.jugador.pos, 30, dt, ADENTRO);
    else t.paso = 0;
    // Tanda: calma, el aviso que sube, el tirón.
    a.t += dt;
    const fin = a.calma + N.aviso + N.dura;
    if (a.t >= fin) {
      probar(f, a.forzo < 0.25);
      a.t = 0;
      a.forzo = 0;
      a.calma = N.calma[0]! + azar(m) * N.calma[1]!;
    }
    f.fuerza = a.t < a.calma ? 0.2 + 0.1 * Math.sin(a.t * 5) : a.t < a.calma + N.aviso ? 0.3 + (0.65 * (a.t - a.calma)) / N.aviso : 0.95;
  },

  puestos: (f) => [...cerco(f.pos), { cuadro: 'brasero-yerra', x: f.pos.x - CORRAL.ancho + 16, y: f.pos.y + 4 }],
};
