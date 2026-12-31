/**
 * Dónde está cada rancherío: en lugares fijos a la orilla del camino real, en tierra firme y lejos de todo sitio.
 * Sale solo del terreno: si mirara los árboles o el alambre, cambiaría de lugar con el año. Lo usa zonas.ts.
 */
import { CAMINOS_PAGO, CAMINOS_REALES, enTierra, type Punto } from './pais.ts';
import { DESDE, RANCHERIO } from './numeros-sueltos.ts';
import { sitiosCerca } from './sitios.ts';
import { orillaAgua, orillaCamino } from './terreno.ts';

/** Todo desde el fogón, del lado de acá del camino. y hacia abajo. */
export const LUGARES = {
  ranchos: [[-104, -40], [-34, -70], [44, -66], [112, -28], [-124, 36], [126, 44], [12, -128]] as const,
  tendal: [-58, 62] as const, perro: [30, 26] as const, trastos: [68, 62] as const, fogon: [0, 0] as const,
};
/** Lo que ocupa cada cosa: medio ancho y alto desde su apoyo. */
const HUELLA: readonly (readonly [number, number, number, number])[] = [
  ...LUGARES.ranchos.map(([x, y]) => [x, y, 30, 40] as const),
  [...LUGARES.tendal, 26, 26], [...LUGARES.fogon, 30, 30], [...LUGARES.trastos, 12, 12],
];

const seco = (x: number, y: number): boolean => enTierra(x, y) && orillaAgua(x, y) > 24 && orillaCamino(x, y) > 10;
/** ¿Entra el rancherío entero con el fogón ahí? */
export function firme(c: Punto): boolean {
  for (const s of sitiosCerca(c.x, c.y)) if (Math.hypot(s.pos.x - c.x, s.pos.y - c.y) < s.radio + 220) return false;
  return HUELLA.every(([x, y, an, al]) => [[-an, 0], [an, 0], [0, 0], [-an, -al], [an, -al]].every(([dx, dy]) => seco(c.x + x + dx!, c.y + y + dy!)));
}

/** Del rectángulo del pago. */
export const alPago = (p: Punto): number => Math.hypot(Math.max(0, -p.x, p.x - 2048), Math.max(0, -p.y, p.y - 1536));

/** Puntos a los dos costados de los caminos, cada tanto. */
function candidatos(caminos: readonly Punto[][] | readonly (readonly Punto[])[], paso: number): Punto[] {
  const r: Punto[] = [];
  for (const camino of caminos) {
    let resta = paso / 2;
    for (let i = 1; i < camino.length; i++) {
      const a = camino[i - 1]!;
      const b = camino[i]!;
      const largo = Math.hypot(b.x - a.x, b.y - a.y);
      for (; resta < largo; resta += paso) {
        const k = resta / largo;
        for (const lado of [1, -1]) r.push({ x: Math.round(a.x + (b.x - a.x) * k - ((b.y - a.y) / largo) * RANCHERIO.orilla * lado), y: Math.round(a.y + (b.y - a.y) * k + ((b.x - a.x) / largo) * RANCHERIO.orilla * lado) });
      }
      resta -= largo;
    }
  }
  return r;
}

/** El suelo de un rancherío: ahí no hay monte ni alambre. Los años de antes, campo como cualquiera. */
export function enRancherio(x: number, y: number, anio: number): boolean {
  return anio >= DESDE.anio && rancherios().some((c) => Math.abs(x - c.x) < 186 && y > c.y - 196 && y < c.y + 104);
}

let hechos: readonly Punto[] | null = null;
/** Los fogones de los doce. El primero es el del pago. Se calculan una sola vez, cuando hacen falta. */
export function rancherios(): readonly Punto[] {
  if (hechos) return hechos;
  const delPago = candidatos([...CAMINOS_REALES, ...CAMINOS_PAGO], 60).filter((p) => alPago(p) > 180 && alPago(p) < RANCHERIO.pago - 20);
  const primero = delPago.find(firme) ?? delPago[0]!;
  const r: Punto[] = [primero];
  let quedan = candidatos(CAMINOS_REALES, RANCHERIO.paso).filter((p) => alPago(p) > 4000);
  // El que está más lejos de los ya elegidos, así quedan repartidos por el país.
  let lejos = quedan.map((p) => Math.hypot(p.x - primero.x, p.y - primero.y));
  while (r.length < RANCHERIO.cuantos && quedan.length) {
    let i = 0;
    for (let k = 1; k < lejos.length; k++) if (lejos[k]! > lejos[i]!) i = k;
    const p = quedan[i]!;
    if (firme(p)) {
      r.push(p);
      lejos = lejos.map((d, k) => Math.min(d, Math.hypot(quedan[k]!.x - p.x, quedan[k]!.y - p.y)));
    } else lejos[i] = -1;
    if (lejos[i]! < 0 && lejos.every((d) => d <= 0)) break;
  }
  return (hechos = r);
}
