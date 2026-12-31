/** Entrada de la etapa 6: la mesa, los tragos, la libreta y las piñas. El núcleo llama solo a esto. Contrato en docs/etapa-6.md. */
import { accionCobrador, correrDeudas, deudasNuevas, moverDeudas, pedidoDeudas, validarDeudas } from './deudas.ts';
import { accionMesa, minutosDeMesa, moverMesa, pedidoMesa, validarMesa } from './mesa.ts';
import { FIADO, PINAS } from './numeros-pulperia.ts';
import { ENSENA } from './numeros-gente.ts';
import { cartel } from './avisos.ts';
import { validarParroquia } from './parroquia.ts';
import { golpear, validarPinas, volteado } from './pinas.ts';
import { moverVoces } from './voces.ts';
import type { AccionPosible, Mundo, Pedido } from './tipos.ts';
import { convidar, correrTragos, tomarTrago, tirado, tragosNuevos, trasTrago, validarTragos } from './tragos.ts';

export const pulperiaNueva = (): Pick<Mundo, 'mesa' | 'deudas' | 'deben' | 'parroquia' | 'cobrador' | 'pinas' | 'tragos'> =>
  ({ mesa: null, ...deudasNuevas(), parroquia: {}, pinas: null, tragos: tragosNuevos() });

/** Antes que hablar: quien vino a cobrar no espera. */
export { accionCobrador, accionMesa };
export const accionPulperia = (m: Mundo): AccionPosible | null => accionCobrador(m);

export function moverPulperia(m: Mundo, dt: number): void {
  moverMesa(m);
  if (!m.pinas) moverDeudas(m, dt);
  moverVoces(m);
}
export function correrPulperia(m: Mundo, antes: number): void {
  correrTragos(m, antes);
  correrDeudas(m, antes);
}
const DESPIERTO: readonly Pedido['tipo'][] = ['trago', 'convidar', 'fiar', 'pagarDeuda', 'cobrador', 'deudor', 'sentarse', 'jugada', 'turno'];
/** null: ese pedido no es de acá. */
export function pedidoPulperia(m: Mundo, p: Pedido): boolean | null {
  if (m.jugador.durmiendo && DESPIERTO.includes(p.tipo)) { cartel(m, 'Dormido no se puede.'); return false; }
  if (p.tipo === 'pina') return golpear(m, p.que);
  // A las piñas no se hace otra cosa.
  if (p.tipo === 'trago') return !m.pinas && tomarTrago(m, p.que, p.fiado === true);
  if (p.tipo === 'convidar') return !m.pinas && convidar(m);
  return (m.pinas ? null : pedidoMesa(m, p)) ?? (m.pinas ? null : pedidoDeudas(m, p));
}
/** Lo que un pedido llevó de reloj, que solo el núcleo puede correr. */
export function trasPulperia(m: Mundo, p: Pedido, pasar: (m: Mundo, minutos: number) => void): void {
  const mesa = minutosDeMesa(m);
  if (mesa) pasar(m, mesa);
  if (p.tipo === 'pagarDeuda' && p.que === 'trabajo') pasar(m, FIADO.minutos);
  if (volteado(m)) tirado(m, pasar, PINAS.minutos);
  if (p.tipo === 'trago' || p.tipo === 'convidar') trasTrago(m, pasar);
  if (p.tipo === 'aprenderDe') pasar(m, ENSENA.minutos);
}
/** Quien es de la familia hereda la libreta; los demás empiezan sin deber nada. */
export function heredarPulperia(m: Mundo, familia: boolean): void {
  const deudas = familia ? m.deudas.map((d) => ({ ...d, desde: m.minuto, plazo: 0, faltas: 0 })) : [];
  Object.assign(m, pulperiaNueva(), { deudas });
}
export function validarPulperia(dato: unknown, m: Mundo): void {
  validarParroquia(dato, m);
  validarTragos(dato, m);
  validarDeudas(dato, m);
  validarPinas(dato, m);
  validarMesa(dato, m);
  if (m.pinas) m.mesa = null;
}
