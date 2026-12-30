/** El cielo cambia por tramos de horas, decidido por la semilla y la estación. */
import { cartel } from './avisos.ts';
import { cercaDeFogon, resguardo } from './lugares.ts';
import { CLIMA } from './numeros.ts';
import { azar, fecha } from './tiempo.ts';
import type { Clima, Mundo } from './tipos.ts';

export const CLIMAS: Clima[] = ['despejado', 'nublado', 'lluvia', 'tormenta'];
export const llueve = (c: Clima): boolean => c === 'lluvia' || c === 'tormenta';

export function cambiarClima(m: Mundo): void {
  const antes = m.clima;
  const { estacion, hora } = fecha(m);
  let suerte = azar(m);
  const i = CLIMA.cambio[estacion][antes].findIndex((p) => (suerte -= p) < 0);
  m.clima = CLIMAS[i] ?? 'nublado';
  if (estacion === 'invierno' && hora === CLIMA.helada.hora && m.clima === 'despejado' && azar(m) < CLIMA.helada.probabilidad) helar(m);
  if (m.clima === antes) return;
  if (m.clima === 'nublado' && antes === 'despejado') cartel(m, 'Se está nublando.');
  else if (m.clima === 'tormenta') cartel(m, 'Se vino la tormenta.');
  else if (m.clima === 'lluvia' && antes === 'nublado') cartel(m, 'Se largó a llover.');
}

/** Al alba cae la helada: al que está al raso y sin fuego se le mete en los huesos. */
function helar(m: Mundo): void {
  cartel(m, 'Cayó una helada.');
  const { pos, cuerpo } = m.jugador;
  if (!resguardo(m, pos) && !cercaDeFogon(m, pos)) cuerpo.calor = Math.max(1, cuerpo.calor - CLIMA.helada.calor);
}
