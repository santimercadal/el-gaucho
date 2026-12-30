/** El cielo cambia por tramos de horas, decidido por la semilla. */
import { cartel } from './avisos.ts';
import { CLIMA } from './numeros.ts';
import { azar } from './tiempo.ts';
import type { Clima, Mundo } from './tipos.ts';

export const CLIMAS: Clima[] = ['despejado', 'nublado', 'lluvia', 'tormenta'];
export const llueve = (c: Clima): boolean => c === 'lluvia' || c === 'tormenta';

export function cambiarClima(m: Mundo): void {
  const antes = m.clima;
  let suerte = azar(m);
  const i = CLIMA.cambio[antes].findIndex((p) => (suerte -= p) < 0);
  m.clima = CLIMAS[i] ?? 'nublado';
  if (m.clima === antes) return;
  if (m.clima === 'nublado' && antes === 'despejado') cartel(m, 'Se está nublando.');
  else if (m.clima === 'tormenta') cartel(m, 'Se vino la tormenta.');
  else if (m.clima === 'lluvia' && antes === 'nublado') cartel(m, 'Se largó a llover.');
}
