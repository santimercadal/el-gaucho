/** Lo que se calcula del cielo para dibujarlo: la luz de cada hora, cuánto llueve, qué tan mojado está el suelo. Sin Phaser. */
import { ruido, azar } from '../arte/lienzo.ts';
import { MINUTOS_DIA, fechaDe } from '../sim/tiempo.ts';
import type { Clima } from '../sim/tipos.ts';

export type Color = readonly [r: number, g: number, b: number];

const acotar = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
export const mezclar = (a: Color, b: Color, t: number): Color => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const por = (a: Color, b: Color): Color => [(a[0] * b[0]) / 255, (a[1] * b[1]) / 255, (a[2] * b[2]) / 255];
export const claridad = (c: Color): number => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
/** De a tres: la luz cambia sin saltos a la vista y no se repinta en cada cuadro. */
export const aNumero = (c: Color): number => c.reduce((n, v) => (n << 8) | acotar(Math.round(v / 3) * 3, 0, 255), 0);

/** Minutos del día en que sale y se pone el sol (las mismas cuentas del almanaque). */
export function solDe(minuto: number): { sale: number; pone: number } {
  const medio = 360 + 75 * Math.cos((2 * Math.PI * (fechaDe(minuto).mes + 1)) / 12);
  return { sale: 720 - medio, pone: 720 + medio };
}

// ───────── La luz ─────────

export const NOCHE: Color = [108, 134, 214];
/** Ni la peor tormenta de noche baja de acá: siempre se tiene que ver quién es quién. */
const PISO: Color = [92, 120, 192];
const VIOLETA: Color = [150, 132, 212];
const BLANCO: Color = [255, 255, 255];
const ESTACION: Record<string, Color> = { verano: [255, 252, 240], 'otoño': [255, 247, 234], invierno: [232, 241, 255], primavera: [249, 255, 248] };
const CIELO: Record<Clima, Color> = { despejado: BLANCO, nublado: [224, 228, 236], lluvia: [214, 222, 240], tormenta: [184, 194, 222] };

/** El color que tiñe el mundo a esa hora, sin las nubes: de noche azul, alba fría, mediodía limpio, tarde dorada y anochecer violeta. */
export function luzDelDia(minuto: number): Color {
  const t = ((minuto % MINUTOS_DIA) + MINUTOS_DIA) % MINUTOS_DIA;
  const { sale, pone } = solDe(minuto);
  const claves: [number, Color][] = [
    [0, NOCHE], [sale - 80, NOCHE], [sale - 35, [142, 136, 190]], [sale, [208, 198, 222]], [sale + 50, [232, 236, 246]], [sale + 130, BLANCO],
    [pone - 190, BLANCO], [pone - 100, [255, 243, 216]], [pone - 30, [255, 224, 178]], [pone + 5, [236, 170, 166]], [pone + 35, VIOLETA], [pone + 85, NOCHE], [MINUTOS_DIA, NOCHE],
  ];
  for (let i = 1; i < claves.length; i++) {
    const [b, cb] = claves[i]!;
    if (t > b) continue;
    const [a, ca] = claves[i - 1]!;
    return mezclar(ca, cb, b === a ? 1 : (t - a) / (b - a));
  }
  return NOCHE;
}

/** Con nubes, el dorado y los rosas se apagan y todo se enfría. */
export function luzDeCielo(minuto: number, clima: Clima): Color {
  let c = luzDelDia(minuto);
  if (clima !== 'despejado') { const gris = claridad(c); c = mezclar(c, [gris, gris, gris * 1.06], clima === 'nublado' ? 0.35 : 0.65); }
  const r = por(por(c, ESTACION[fechaDe(minuto).estacion]!), CIELO[clima]);
  return [Math.max(PISO[0], r[0]), Math.max(PISO[1], r[1]), Math.max(PISO[2], r[2])];
}

/** El cielo que se refleja en un charco. */
export function reflejo(minuto: number, clima: Clima): Color {
  const alto: Color = clima === 'despejado' ? [150, 196, 232] : clima === 'nublado' ? [172, 188, 208] : [142, 166, 194];
  const dorado = luzDelDia(minuto);
  // De noche el charco va casi gris: la luz azul ya lo tiñe encima.
  if (claridad(dorado) < 160) return mezclar(alto, [196, 176, 160], 0.75);
  return claridad(dorado) < 235 ? mezclar(alto, [dorado[0], dorado[1] * 0.95, dorado[2]], 0.5) : alto;
}

// ───────── La lluvia ─────────

/** De 0 a 1: garúa (hasta 0,4), lluvia (hasta 0,75) o tormenta. Una lluvia mansa afloja y arrecia sola. */
export function intensidad(clima: Clima, minuto: number): number {
  if (clima === 'tormenta') return 0.82 + ruido(minuto, 5, 14, 41) * 0.18;
  if (clima !== 'lluvia') return 0;
  return acotar(0.24 + (ruido(minuto, 9, 55, 42) - 0.2) * 0.85, 0.22, 0.72);
}

/** Cuánto oscureció el suelo y cuánto hay de charcos, según lo que crecieron los arroyos: sube con la lluvia y baja con la seca. */
export const mojadoDe = (crecida: number): number => acotar(crecida / 18);
export const charcosDe = (crecida: number): number => acotar((crecida - 7) / 40);

// ───────── La mañana ─────────

/** Cuánta neblina: algunas mañanas, más seguido en otoño e invierno, y se levanta con el sol. */
export function neblina(minuto: number, clima: Clima): number {
  if (clima === 'lluvia' || clima === 'tormenta') return 0;
  const f = fechaDe(minuto), { sale } = solDe(minuto), t = minuto % MINUTOS_DIA;
  const cuantas = f.estacion === 'verano' ? 0.25 : f.estacion === 'primavera' ? 0.45 : 0.65;
  if (azar(f.dia, 17, 43) >= cuantas) return 0;
  return acotar((t - (sale - 150)) / 90) * acotar((sale + 170 - t) / 110);
}

/** Cuánto blanquea la helada: las mañanas despejadas de invierno, hasta que el sol la derrite. */
export function helada(minuto: number, clima: Clima): number {
  if (clima !== 'despejado' || fechaDe(minuto).estacion !== 'invierno') return 0;
  const { sale } = solDe(minuto), t = minuto % MINUTOS_DIA;
  return acotar((t - (sale - 200)) / 60) * acotar((sale + 140 - t) / 110);
}

// ───────── El relámpago ─────────

export const DESTELLO = 520;
export const DESTELLO_SUAVE = 1600;
/** Cuánta luz da el relámpago t milisegundos después de caer. Con menos movimiento no destella: aclara y se va. */
export function destello(t: number, suave: boolean): number {
  if (t < 0 || t >= (suave ? DESTELLO_SUAVE : DESTELLO)) return 0;
  if (suave) return Math.sin((Math.PI * t) / DESTELLO_SUAVE) * 0.32;
  if (t < 90) return 1;
  if (t < 160) return 0.25;
  if (t < 250) return 0.8;
  return (0.6 * (DESTELLO - t)) / (DESTELLO - 250);
}
