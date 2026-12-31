/** La baraja española de 40, sin ochos ni nueves. Un naipe es un número de 0 a 39: palo por 10, más su lugar en NUMEROS. */
export const PALOS = ['espada', 'basto', 'oro', 'copa'] as const;
export type Palo = (typeof PALOS)[number];
export const NUMEROS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12] as const;
export type Naipe = number;

export const naipe = (palo: Palo, numero: number): Naipe => PALOS.indexOf(palo) * 10 + NUMEROS.indexOf(numero as (typeof NUMEROS)[number]);
export const paloDe = (n: Naipe): Palo => PALOS[Math.floor(n / 10)]!;
export const numeroDe = (n: Naipe): number => NUMEROS[n % 10]!;
/** Lugar en la escalera, de 0 a 9: después del 7 viene el 10. */
export const lugarDe = (n: Naipe): number => n % 10;
/** Los comodines van aparte de los 40: 41 y 42. El 40 es el casillero del dorso en la hoja de dibujos. */
export const COMODINES: readonly Naipe[] = [41, 42];
export const esComodin = (n: Naipe): boolean => n > 40;
export const nombreNaipe = (n: Naipe): string => esComodin(n) ? 'comodín' : `${numeroDe(n)} de ${paloDe(n)}`;
export const esNaipe = (v: unknown): v is Naipe => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 40;

/** Un número de 0 a 1 y la semilla que sigue. */
export function tirar(semilla: number): [number, number] {
  const s = (semilla + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, s];
}

/** Las 40 mezcladas, y la semilla que sigue. */
export function mezclar(semilla: number, cartas: readonly Naipe[] = Array.from({ length: 40 }, (_, i) => i)): [Naipe[], number] {
  const mazo = [...cartas];
  let s = semilla;
  for (let i = mazo.length - 1; i > 0; i--) {
    let r: number;
    [r, s] = tirar(s);
    const k = Math.floor(r * (i + 1));
    [mazo[i], mazo[k]] = [mazo[k]!, mazo[i]!];
  }
  return [mazo, s];
}
