/** El grado: sale de lo que hiciste y de saber mandar. Aparte y liviano, porque lo miran tu gente y la tropa. */
import { cartel } from './avisos.ts';
import { num, propio } from './guardado.ts';
import { GRADO } from './numeros-guerra.ts';
import { BANDOS } from './tipos-bandos.ts';
import type { Cual } from './tipos-guerra.ts';
import type { Mundo } from './tipos.ts';

export const NOMBRE_GRADO = ['soldado', 'cabo', 'sargento', 'alférez', 'capitán'] as const;
const CUALES: readonly Cual[] = [...BANDOS, 'propio'];
export const meritoCero = (): Record<Cual, number> => ({ artiguista: 0, realista: 0, porteno: 0, portugues: 0, propio: 0 });
const cuenta = (merito: number, palabra: number): number => {
  let g = 0;
  while (g < 4 && merito >= GRADO.pide[g]! && palabra >= GRADO.palabra[g]!) g++;
  return g;
};
/** 0 a 4. El bando propio también tiene grado. */
export const gradoDe = (m: Mundo, bando: Cual): number => cuenta(m.guerra.merito[bando], m.yo.sabe.palabra);
/** Le sobra mérito para el grado que sigue, pero todavía no sabe mandar. */
export function faltaPalabra(m: Mundo, bando: Cual): boolean {
  const g = gradoDe(m, bando);
  return g < 4 && m.guerra.merito[bando] >= GRADO.pide[g]!;
}
/** Suma o resta lo que se tiene en cuenta para el grado. */
export function sumarMerito(m: Mundo, bando: Cual, cuanto: number): void {
  if (!CUALES.includes(bando) || !Number.isFinite(cuanto)) return;
  const antes = gradoDe(m, bando);
  m.guerra.merito[bando] = Math.round(Math.max(0, Math.min(GRADO.tope, m.guerra.merito[bando] + cuanto)) * 100) / 100;
  const ahora = gradoDe(m, bando);
  if (ahora > antes) cartel(m, `${bando === 'propio' ? 'Tu gente ya te dice' : 'Te hacen'} ${NOMBRE_GRADO[ahora]}. ${QUE_CAMBIA[ahora]}`);
  else if (ahora < antes) cartel(m, `Te bajan a ${NOMBRE_GRADO[ahora]}.`);
}
const QUE_CAMBIA = ['', 'Es más trabajo y casi la misma plata.', 'Entra uno más en tu gente.', 'Entran dos más en tu gente.', 'Entran tres más, y todos te miran a vos.'] as const;

/** Lugares de más en tu gente por el grado que tenés donde estás. */
export const cupoPorGrado = (m: Mundo): number => (m.bandos.mio ? GRADO.cupo[gradoDe(m, m.bandos.mio.cual)]! : 0);
/** Lo mismo, leído de una partida guardada: tu gente se valida antes que la guerra. */
export function cupoGuardado(dato: unknown): number {
  const cual = propio(propio(propio(dato, 'bandos'), 'mio'), 'cual');
  if (!CUALES.includes(cual as Cual)) return 0;
  const merito = num(propio(propio(propio(dato, 'guerra'), 'merito'), cual as string), 0, GRADO.tope, 0);
  return GRADO.cupo[cuenta(merito, num(propio(propio(propio(dato, 'yo'), 'sabe'), 'palabra'), 0, 100, 0))]!;
}
export function meritoGuardado(dato: unknown): Record<Cual, number> {
  const r = meritoCero();
  for (const c of CUALES) r[c] = num(propio(dato, c), 0, GRADO.tope, 0);
  return r;
}
