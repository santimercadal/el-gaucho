/** Avisos pendientes de salir en el próximo avanzar. No van al guardado. */
import type { Aviso, Mundo } from './tipos.ts';

const pendientes = new WeakMap<Mundo, Aviso[]>();
export function avisosDe(m: Mundo): Aviso[] {
  let lista = pendientes.get(m);
  if (!lista) pendientes.set(m, (lista = []));
  return lista;
}
export function avisar(m: Mundo, aviso: Aviso): void {
  const lista = avisosDe(m);
  if (lista.length < 40) lista.push(aviso);
}
/** «1 real», «8 reales». */
export const reales = (n: number): string => `${n} ${n === 1 ? 'real' : 'reales'}`;
/** En moneda de la época: la onza de oro son dieciséis pesos, y el peso fuerte, ocho reales. */
export const enMonedas = (n: number): { onzas: number; pesos: number; reales: number } => ({ onzas: Math.floor(n / 128), pesos: Math.floor((n % 128) / 8), reales: n % 8 });
export function contarMonedas(n: number): string {
  const { onzas, pesos, reales: r } = enMonedas(n);
  const van = [onzas ? `${onzas} ${onzas === 1 ? 'onza' : 'onzas'} de oro` : '', pesos ? `${pesos} ${pesos === 1 ? 'peso fuerte' : 'pesos fuertes'}` : '', r ? reales(r) : ''].filter(Boolean);
  return van.length < 2 ? van.join('') || 'nada' : `${van.slice(0, -1).join(', ')} y ${van.at(-1)}`;
}
export const cartel = (m: Mundo, texto: string): void => avisar(m, { tipo: 'cartel', texto });
