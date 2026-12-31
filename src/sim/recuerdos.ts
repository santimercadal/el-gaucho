/** La gente se acuerda: cuánto te quiere cada uno, lo que anota, lo que se cuentan y lo que se regalan. */
import { cartel, avisar } from './avisos.ts';
import { dar, gastar, pasada, peso } from './bolsa.ts';
import { entero, lista, num, propio, uno } from './guardado.ts';
import { dist } from './lugares.ts';
import { PESO, RADIO, TOPES, TRATO } from './numeros.ts';
import { HECHOS, type Articulo, type Hecho, type Mundo, type QuienVecino } from './tipos.ts';
import { QUIENES } from './vecinos.ts';

const entre = (v: number): number => Math.max(-100, Math.min(100, v));
/** Los que te detestan no te atienden. */
export const atiende = (m: Mundo, quien: QuienVecino): boolean => m.trato[quien] > TRATO.niega;

/** Un gesto chico: te quiere un poco más, sin que haya nada para contar. */
export const estimar = (m: Mundo, quien: QuienVecino, cuanto: number): void => { m.trato[quien] = entre(m.trato[quien] + cuanto); };
/** Cambia el trato de uno solo y queda anotado, sin que corra la voz. */
export function anotar(m: Mundo, quien: QuienVecino, que: Hecho['que'], cuanto: number): void {
  m.trato[quien] = entre(m.trato[quien] + cuanto);
  m.hechos.push({ quien, que, minuto: m.minuto });
  while (m.hechos.length > TOPES.hechos) m.hechos.shift();
}
/** A los que no estaban les llega una parte. */
export function correrVoz(m: Mundo, estaban: readonly QuienVecino[], cuanto: number): void {
  for (const q of QUIENES) if (!estaban.includes(q)) m.trato[q] = entre(m.trato[q] + cuanto * TRATO.contagio);
}
export function recordar(m: Mundo, quien: QuienVecino, que: Hecho['que'], cuanto: number): void {
  anotar(m, quien, que, cuanto);
  correrVoz(m, [quien], cuanto);
}

/** Te vieron sacándole a un muerto: se acuerda quien está más cerca, o el paisano, que todo lo cuenta. */
export function recordarSaqueo(m: Mundo): void {
  const cerca = m.vecinos.filter((v) => v.presente).sort((a, b) => dist(a.pos, m.jugador.pos) - dist(b.pos, m.jugador.pos))[0];
  recordar(m, cerca && dist(cerca.pos, m.jugador.pos) < 200 ? cerca.quien : 'paisano', 'saqueo', TRATO.saqueo);
}

export function regalar(m: Mundo, quien: QuienVecino, indice: number): boolean {
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  const v = m.vecinos.find((q) => q.quien === quien);
  const b = Number.isInteger(indice) ? m.jugador.bolsa[indice] : undefined;
  if (!b || !v?.presente || dist(v.pos, m.jugador.pos) > RADIO.trato) return false;
  if (pasada(b, m.minuto)) return no('Eso está pasado. No se regala.');
  if (m.hechos.some((h) => h.quien === quien && h.que === 'regalo' && m.minuto - h.minuto < 1440)) return no('Por hoy ya le regalaste algo.');
  gastar(m, indice);
  recordar(m, quien, 'regalo', TRATO.regalo);
  // Es la única vuelta con quien no te atiende: de a poco, afloja.
  cartel(m, atiende(m, quien) ? 'Lo aceptó.' : 'Lo agarró sin mirarte.');
  return true;
}

const OBSEQUIOS: Record<QuienVecino, [Articulo, number]> = {
  curandera: ['yuyos', 2], pulpero: ['galleta', 3], paisano: ['galleta', 2], carneador: ['carneCruda', 2], carneadora: ['carneAsada', 2],
  puestero: ['lena', 2], chacarera: ['damajuana', 1], chacarero: ['sarmiento', 2],
};
const lleno = new WeakMap<Mundo, number>();

/** A un amigo, cada seis días, le dan algo cuando se arrima. */
export function obsequiar(m: Mundo): void {
  for (const v of m.vecinos) {
    if (!v.presente || m.trato[v.quien] < TRATO.regala || dist(v.pos, m.jugador.pos) > RADIO.hablar) continue;
    const antes = m.regalos[v.quien];
    if (antes !== undefined && m.minuto - antes < TRATO.cadaRegalo) continue;
    const [articulo, cantidad] = OBSEQUIOS[v.quien];
    if (peso(m) + PESO[articulo] * cantidad > TOPES.peso || !dar(m, articulo, cantidad)) {
      if ((lleno.get(m) ?? 0) <= m.minuto) { cartel(m, 'Te quieren dar algo, pero no te entra.'); lleno.set(m, m.minuto + 240); }
      continue;
    }
    m.regalos[v.quien] = m.minuto;
    avisar(m, { tipo: 'consiguio', articulo, cantidad });
  }
}

export function validarRecuerdos(dato: unknown, m: Mundo): void {
  const trato = propio(dato, 'trato');
  for (const q of QUIENES) m.trato[q] = num(propio(trato, q), -100, 100, 0);
  m.hechos = lista(propio(dato, 'hechos'), TOPES.hechos).flatMap((h) => {
    const quien = propio(h, 'quien') as QuienVecino;
    const minuto = num(propio(h, 'minuto'), 0, m.minuto, -1);
    return QUIENES.includes(quien) && minuto >= 0 && HECHOS.includes(propio(h, 'que') as Hecho['que'])
      ? [{ quien, que: uno(propio(h, 'que'), HECHOS, 'ayuda'), minuto }] : [];
  });
  m.regalos = {};
  for (const q of QUIENES) {
    const v = num(propio(propio(dato, 'regalos'), q), 0, m.minuto, -1);
    if (v >= 0) m.regalos[q] = v;
  }
  m.vida.robos = entero(m.vida.robos, 0, 1e6, 0);
}
