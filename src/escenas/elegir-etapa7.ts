/** Qué hace cada botón de lo que sabés, y el de pedir que te enseñen. Sin Phaser. */
import { maestroDe } from '../sim/destrezas.ts';
import type { Mundo } from '../sim/tipos.ts';
import { panel, pedir, queDecir, type Respuesta } from './elegir-comun.ts';
import { explica } from './paneles-etapa7.ts';
import type { Estado, Opcion } from './paneles.ts';

export function deSaberes(m: Mundo, e: Extract<Estado, { tipo: 'saberes' }>, id: string): Respuesta | null {
  const [clase, dato] = id.split(':');
  if (clase === 'r') return panel({ tipo: 'saberes', rama: dato, mensaje: '' }, true);
  if (clase === 'd') return panel({ ...e, mensaje: explica(m, dato!) });
  return id === 'volver' ? panel({ tipo: 'saberes', mensaje: '' }, true) : null;
}
/** El botón de la charla: solo con quien sabe algo y te trata bien. */
export const botonEnsena = (m: Mundo, quien: string): Opcion[] => (maestroDe(m, quien)?.amigo ? [{ id: 'ensename', rotulo: 'Que te enseñe' }] : []);
export const pedirLeccion = (quien: string, luego: (mensaje: string) => Respuesta): Respuesta =>
  pedir({ tipo: 'aprenderDe', quien }, (ok, dicho) => luego(queDecir(ok, dicho)));
