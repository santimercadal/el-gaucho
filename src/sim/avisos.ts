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
export const cartel = (m: Mundo, texto: string): void => avisar(m, { tipo: 'cartel', texto });
