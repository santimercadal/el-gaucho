/** ¿Se está en la puerta de tu cuarto o de tu casa? Aparte y sin importar nada del juego, para que lo pregunten lugares.ts y obras.ts sin enredarse. */
import { LUGARES_CIUDAD } from './traza.ts';
import type { Mundo } from './tipos.ts';

/** La puerta del cuarto está a un paso de doña Encarnación, no encima. */
export const PUERTA_CUARTO = { x: LUGARES_CIUDAD.cuarto.x - 32, y: LUGARES_CIUDAD.cuarto.y } as const;
export const PUERTA_CASA = LUGARES_CIUDAD.casaEnVenta satisfies { x: number; y: number };

/** El cuarto pago o la casa en cuya puerta se está, o null. Dormir ahí es dormir adentro. */
export function puertaPropia(m: Mundo): 'cuarto' | 'casa' | null {
  const c = m.ciudad;
  const en = (p: { x: number; y: number }): boolean => Math.hypot(p.x - m.jugador.pos.x, p.y - m.jugador.pos.y) <= 24;
  if (c.casa && en(PUERTA_CASA)) return 'casa';
  return c.cuarto && c.cuarto.hasta > m.minuto && en(PUERTA_CUARTO) ? 'cuarto' : null;
}
export const techoCiudad = (m: Mundo): boolean => m.jugador.durmiendo && puertaPropia(m) !== null;
