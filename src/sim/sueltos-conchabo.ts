/** El conchabo: trabajar para alguien vale como papel por unos días. Liviano: lo llaman las faenas, las partidas y los papeles. */
import { CONCHABO, DESDE } from './numeros-sueltos.ts';
import { MINUTOS_DIA, fechaDe } from './tiempo.ts';
import type { Mundo } from './tipos.ts';

/** Tenés trabajo que mostrar. */
export const tieneConchabo = (m: Mundo): boolean => !!m.sueltos.conchabo && m.sueltos.conchabo.hasta > m.minuto;

/** Trabajaste para alguien: vale como papeleta por esos días. Antes de 1872 nadie lo mira. */
export function darConchabo(m: Mundo, dias: number, patron: string): void {
  if (fechaDe(m.minuto).anio < DESDE.conchabo || !(dias > 0)) return;
  const hasta = Math.floor(m.minuto + Math.min(dias, CONCHABO.tope) * MINUTOS_DIA);
  // Un trabajo corto no tapa a uno largo.
  if (tieneConchabo(m) && m.sueltos.conchabo!.hasta >= hasta) return;
  m.sueltos.conchabo = { hasta, patron: patron.slice(0, 40) };
}
