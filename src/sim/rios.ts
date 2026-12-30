/** El agua que sube y baja: con creciente, el paso está cerrado. */
import { cartel } from './avisos.ts';
import { num, propio } from './guardado.ts';
import { RIO } from './numeros.ts';
import type { Paso } from './pais.ts';
import { hondoEnPaso, pasoEn, RADIO_PASO } from './terreno.ts';
import type { Mundo } from './tipos.ts';
import type { Punto } from './mapa.ts';

export const nivel = (m: Mundo, rio: number): number => (rio < RIO.ancho ? m.crecida.chica : m.crecida.grande);
export const cerrado = (m: Mundo, p: Paso): boolean => nivel(m, p.rio) >= RIO.cierra;
/** El paso crecido que tapa ese punto, o null. */
export function pasoCrecido(m: Mundo, x: number, y: number): Paso | null {
  if (m.crecida.chica < RIO.cierra && m.crecida.grande < RIO.cierra) return null;
  const p = pasoEn(x, y);
  return p && cerrado(m, p) ? p : null;
}
/** El paso que se tiene cerca, para avisar cómo está. */
export function pasoCerca(p: Punto): Paso | null {
  for (const [dx, dy] of [[0, 0], [40, 0], [-40, 0], [0, 40], [0, -40]] as const) { const q = pasoEn(p.x + dx, p.y + dy); if (q && hondoEnPaso(q, p.x + dx, p.y + dy) < RADIO_PASO) return q; }
  return null;
}

/** Con el reloj, también durmiendo. */
export function correrRios(m: Mundo, antes: number): void {
  const pasaron = m.minuto - antes;
  for (const k of ['chica', 'grande'] as const) {
    const de = m.crecida[k];
    const r = RIO[k];
    const cambio = m.clima === 'tormenta' ? r.tormenta : m.clima === 'lluvia' ? r.lluvia : -r.baja;
    m.crecida[k] = Math.max(0, Math.min(100, de + cambio * pasaron));
    if (de < RIO.cierra && m.crecida[k] >= RIO.cierra) cartel(m, k === 'chica' ? 'Crecieron los arroyos: los pasos están cerrados.' : 'Creció el río grande. Va a tardar días en bajar.');
    else if (de >= RIO.cierra && m.crecida[k] < RIO.cierra) cartel(m, k === 'chica' ? 'Bajaron los arroyos: ya dan paso.' : 'El río grande bajó y vuelve a dar paso.');
  }
}
export function validarRios(dato: unknown, m: Mundo): void {
  const d = propio(dato, 'crecida');
  m.crecida = { chica: num(propio(d, 'chica'), 0, 100, 0), grande: num(propio(d, 'grande'), 0, 100, 0) };
}
