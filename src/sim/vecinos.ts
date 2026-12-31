/** La gente del pago y sus horarios. */
import { CONCHABO } from './numeros-sueltos.ts';
import { darConchabo } from './sueltos-conchabo.ts';
import { elegirCuadro, CUADRO_INICIAL } from './andar.ts';
import { cartel, avisar } from './avisos.ts';
import { dar } from './bolsa.ts';
import { PUESTOS } from './mapa.ts';
import { seFueDelPago } from './hechos-pais.ts';
import { dist, miradaDe } from './lugares.ts';
import { CARNEADAS, RADIO, TRATO } from './numeros.ts';
import { recordar, vecinoDelPago } from './pago.ts';
import { azar, fecha } from './tiempo.ts';
import type { Mundo, QuienVecino, Vecino } from './tipos.ts';

export const QUIENES: QuienVecino[] = ['curandera', 'pulpero', 'paisano', 'carneador', 'carneadora', 'puestero', 'chacarera', 'chacarero'];

export const vecinosNuevos = (): Vecino[] => QUIENES.map((quien) => ({ quien, pos: { x: PUESTOS[quien].x, y: PUESTOS[quien].y }, mirada: miradaDe(), presente: false }));

function esta(m: Mundo, quien: QuienVecino): boolean {
  const h = fecha(m).hora;
  if (quien === 'curandera') return true;
  if (quien === 'pulpero') return h >= 7 && h < 21;
  if (quien === 'paisano') return h >= 7 && h < 22;
  if (quien === 'puestero' || quien === 'chacarera' || quien === 'chacarero') return true;
  return m.carneada.activa;
}

export function atender(m: Mundo): void {
  for (const v of m.vecinos) {
    const pago = vecinoDelPago(m, v.quien);
    v.presente = !seFueDelPago(m, v.quien) && (pago ? pago.presente : esta(m, v.quien));
    const { x, y } = pago ?? PUESTOS[v.quien];
    v.pos.x = x;
    v.pos.y = y;
    const d = dist(v.pos, m.jugador.pos);
    if (v.presente && d < RADIO.hablar * 1.5) {
      v.mirada = miradaDe(elegirCuadro(CUADRO_INICIAL, { x: m.jugador.pos.x - v.pos.x, y: m.jugador.pos.y - v.pos.y }, 0));
      v.mirada.paso = 0;
    } else v.mirada = miradaDe();
  }
}

/** A las 8 se ve si hoy carnean; al mediodía terminan. */
export function empezarCarneada(m: Mundo): void {
  m.carneada = { activa: azar(m) < CARNEADAS.probabilidad, avance: 0, ayudaste: false };
}
export function terminarCarneada(m: Mundo): void {
  m.carneada.activa = false;
  m.carneada.avance = 0;
}

/** Tres tareas cortas; al terminar la última, invitan. */
export function ayudar(m: Mundo, dt: number): void {
  const c = m.carneada;
  const antes = Math.floor(c.avance * 3);
  c.avance = Math.min(1, c.avance + dt / CARNEADAS.segundos);
  const ahora = Math.floor(c.avance * 3 + 1e-9);
  if (ahora === antes) return;
  if (ahora < 3) { cartel(m, ahora === 1 ? 'La res está colgada. Ahora, el cuero.' : 'Cuero estaqueado. Ahora, repartir la carne.'); return; }
  c.ayudaste = true;
  darConchabo(m, CONCHABO.carneada, 'la carneada');
  m.vida.ayudas++;
  recordar(m, 'carneador', 'ayuda', TRATO.ayuda);
  recordar(m, 'carneadora', 'ayuda', TRATO.ayuda);
  m.fama = Math.min(100, m.fama + CARNEADAS.fama);
  if (dar(m, 'carneCruda', CARNEADAS.carne)) avisar(m, { tipo: 'consiguio', articulo: 'carneCruda', cantidad: CARNEADAS.carne });
  cartel(m, '«Llevate carne, que te la ganaste.»');
}
