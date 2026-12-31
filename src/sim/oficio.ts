/**
 * Entrada del oficio: tala, obras, montones y cueros. El núcleo (acciones, mundo, trato, guardado) llama solo a esto.
 * Contrato en docs/etapa-3.md.
 */
import { airear, cargarCuero, correrCueros, sacarCueros } from './cueros.ts';
import { entero, propio } from './guardado.ts';
import { cavar, correrMontones, esconder, heredarMontones, meter, sacar, validarMontones } from './montones.ts';
import { HERENCIA } from './numeros.ts';
import { alSacarDeCasa } from './pago.ts';
import { correrObras, desarmar, echarLena, fabricar, heredarObras, mudarse, plantar, poner, trabajarObra, validarObras } from './obras.ts';
import { juntar } from './manos.ts';
import { correrMonte, cortarPaja, heredarMonte, moverArboles, talar, validarMonte } from './tala.ts';
import type { AccionPosible, Mundo, Pedido } from './tipos.ts';
import { cambioTodo, sacarDeEncima } from './vivo.ts';

export { accionObra } from './obras.ts';
export { accionMonte } from './tala.ts';
export { accionJuntar } from './manos.ts';

export type EstadoOficio = Pick<Mundo, 'arboles' | 'obras' | 'montones' | 'cortados' | 'serie'>;
export const oficioNuevo = (): EstadoOficio => ({ arboles: [], obras: [], montones: [], cortados: [], serie: 1 });

/** Un cuadro de trabajo sostenido. Devuelve true cuando esa tarea terminó. */
export function trabajarOficio(m: Mundo, accion: Extract<AccionPosible, { tipo: 'trabajar' }>, dt: number): boolean {
  const { tarea, id } = accion;
  if (tarea === 'talar') return talar(m, id, dt);
  if (tarea === 'paja') return cortarPaja(m, id, dt);
  if (tarea === 'piedra' || tarea === 'ramas') return juntar(m, tarea, id, dt);
  if (tarea === 'levantar' || tarea === 'reparar' || tarea === 'cosechar') return trabajarObra(m, tarea, id, dt);
  return true;
}
/** Cada cuadro, con dt de segundos reales de juego: árboles que caen. */
export const moverOficio = (m: Mundo, dt: number): void => moverArboles(m, dt);
/** Lo que envejece con el reloj, también durmiendo. antes: minuto previo. */
export function correrOficio(m: Mundo, antes: number): void {
  // El monte que vuelve no tiene apuro: se mira cada diez minutos.
  if (Math.floor(m.minuto / 10) !== Math.floor(antes / 10)) correrMonte(m);
  correrObras(m, antes);
  correrCueros(m, antes);
  correrMontones(m);
}
/** null: ese pedido no es de acá. */
export function pedidoOficio(m: Mundo, p: Pedido): boolean | null {
  switch (p.tipo) {
    case 'plantar': return plantar(m, p.obra, p.pos, p.manera);
    case 'mudarse': return mudarse(m, p.obra);
    case 'poner': return poner(m, p.obra);
    case 'desarmar': return desarmar(m, p.obra);
    case 'echarLena': return echarLena(m, p.obra);
    case 'fabricar': return fabricar(m, p.que);
    case 'meter': return meter(m, p.monton, p.bulto);
    case 'sacar': {
      // Lo de una casa ajena tiene consecuencias, y las pone el pago.
      const casa = m.montones.find((q) => q.id === p.monton)?.casa;
      const hecho = sacar(m, p.monton, p.que);
      if (hecho && casa) alSacarDeCasa(m, casa);
      return hecho;
    }
    case 'esconder': return esconder(m, p.que);
    case 'cavar': return cavar(m);
    case 'cargarCuero': return cargarCuero(m, p.obra, p.bulto);
    case 'sacarCueros': return sacarCueros(m, p.obra);
    case 'airear': return airear(m, p.monton);
    default: return null;
  }
}
/** Pasan los dos años entre una vida y otra. */
export function heredarOficio(m: Mundo): void {
  heredarMonte(m);
  heredarObras(m, HERENCIA.dias);
  heredarMontones(m);
  cambioTodo(m);
  correrMonte(m);
  sacarDeEncima(m);
}
/** Lee lo suyo de una partida guardada y lo deja sano en m. Se llama antes de validar posiciones. */
export function validarOficio(dato: unknown, m: Mundo): void {
  validarMonte(dato, m);
  validarObras(dato, m);
  cambioTodo(m);
  validarMontones(dato, m);
  const usado = Math.max(0, ...m.obras.map((o) => o.id), ...m.montones.map((q) => q.id));
  m.serie = Math.max(usado + 1, entero(propio(dato, 'serie'), 1, 1e9, 1));
}
