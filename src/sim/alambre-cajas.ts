/** Por dónde se pasa hoy el alambre: porteras abiertas, cortes y lo que quedó arriba de una obra tuya. Aparte y liviano porque lo pide vivo.ts. */
import { PRIMER_ALAMBRE, TIPOS_ALAMBRE, TRAMO } from './alambre-traza.ts';
import type { Mundo } from './tipos.ts';
import { anioActual, cercanos, versionZonas } from './zonas.ts';

const cache = new WeakMap<Mundo, { clave: string; ids: ReadonlySet<number> }>();
const NADA: ReadonlySet<number> = new Set();
/** Los tramos que no van porque ahí ya había algo levantado. */
export function tapadosPorObras(m: Mundo): ReadonlySet<number> {
  if (anioActual() < PRIMER_ALAMBRE || !m.obras.length) return NADA;
  const clave = `${versionZonas()}|${m.obras.map((o) => o.id).join()}`;
  const ya = cache.get(m);
  if (ya?.clave === clave) return ya.ids;
  const ids = new Set<number>();
  for (const o of m.obras) {
    const grande = o.clase === 'rancho' || o.clase === 'corral' || o.clase === 'enramada' || o.clase === 'parral';
    const [rx, arriba, abajo] = grande ? [64 + TRAMO / 2, 80, 40] : [24 + TRAMO / 2, 26, 26];
    for (const q of cercanos(o.pos, 140, [...TIPOS_ALAMBRE, 'alambreObra'])) {
      const largo = q.tipo === 'porteraV' ? 64 : q.tipo === 'alambreV' ? 32 : 0;
      if (Math.abs(q.x - o.pos.x) < rx && q.y > o.pos.y - arriba && q.y - largo < o.pos.y + abajo) ids.add(q.id);
    }
  }
  cache.set(m, { clave, ids });
  return ids;
}
/** Todo lo que hoy no frena. */
export function pasables(m: Mundo): number[] {
  if (anioActual() < PRIMER_ALAMBRE) return [];
  return [...m.alambre.abiertas.map((q) => q.objeto), ...m.alambre.cortes.map((q) => q.objeto), ...tapadosPorObras(m)];
}
