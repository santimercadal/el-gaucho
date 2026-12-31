/**
 * Entrada del pago: chacra, perro, casas ajenas, trato con la gente, luz mala, visitas y baile.
 * El núcleo llama solo a esto. Contrato en docs/etapa-3.md.
 */
import { avisarFalta, guardianes, ladrones, puestoDeDueno, surtirCasas, validarCasas } from './casas.ts';
import { accionPelea, armarBaile, correrBaile, llamarGente, puestoEnBaile, resolverPelea, validarBaile } from './fiesta.ts';
import { propio } from './guardado.ts';
import { accionLuz, cavarLuz, correrLuz, moverLuz, validarLuz } from './luz.ts';
import { accionMarca, dibujar, marcar, reconocer, validarMarca } from './marca.ts';
import { accionPerro, convidar, correrPerro, mandar, moverPerro, nombrar, tuyo, validarPerro } from './perro.ts';
import { obsequiar, regalar, validarRecuerdos } from './recuerdos.ts';
import type { AccionPosible, Mundo, Pedido, QuienVecino } from './tipos.ts';
import { accionVendimia, cobrar, correrVendimia, cuidarDamajuanas, despejarse, latir, olvidarSalud, sumarse, tocarVendimia, tomar, validarVendimia } from './vendimia.ts';
import { accionVisita, correrVisita, moverVisita, responder, validarVisita } from './visita.ts';
import { elHogar, ranchosDe } from './vivo.ts';

export { recordar } from './recuerdos.ts';
export { alSacarDeCasa } from './casas.ts';
export { torcer } from './vendimia.ts';

export type EstadoPago = Pick<Mundo, 'perro' | 'vendimia' | 'marca' | 'trato' | 'hechos' | 'regalos' | 'casas' | 'luz' | 'visita' | 'baile' | 'tierra' | 'ronda' | 'falta' | 'hogar' | 'robado'>;
export const pagoNuevo = (): EstadoPago => ({
  perro: { pos: { x: 640, y: 940 }, mirada: { espejo: false, paso: 0 }, estado: 'cimarron', nombre: '', confianza: 0, comio: 0, casa: null },
  vendimia: { paso: 'nada', avance: 0, canastos: 0, aciertos: 0, golpes: 0, desde: 0, anio: 0 },
  marca: null, trato: { curandera: 0, pulpero: 0, paisano: 0, carneador: 0, carneadora: 0, puestero: 0, chacarera: 0, chacarero: 0 },
  hechos: [], regalos: {}, casas: { chacra: { alerta: 0, repuso: 0 }, puesto: { alerta: 0, repuso: 0 } },
  luz: null, visita: null, baile: null, tierra: { visto: 0, arreglada: false, negada: false }, ronda: 0, falta: {}, hogar: 0, robado: 0,
});

/** Lo que va antes que hablar: vendimia, perro, visita, pelea, luz, marcar una vaca en el corral. */
export function accionPago(m: Mundo): AccionPosible | null {
  return accionPelea(m) ?? accionVisita(m) ?? accionMarca(m) ?? accionVendimia(m) ?? accionLuz(m) ?? accionPerro(m);
}
/** Un cuadro de trabajo sostenido (marcar, cavarLuz). Devuelve true cuando terminó. */
export function trabajarPago(m: Mundo, accion: Extract<AccionPosible, { tipo: 'trabajar' }>, dt: number): boolean {
  if (accion.tarea === 'marcar') return marcar(m, accion.id, dt);
  return accion.tarea === 'cavarLuz' ? cavarLuz(m, dt) : true;
}
/** Un toque de botón en compas, canasto y convidarPerro. */
export function tocarPago(m: Mundo, accion: AccionPosible): void {
  if (accion.tipo === 'convidarPerro') convidar(m);
  else if (accion.tipo === 'compas' || accion.tipo === 'canasto') tocarVendimia(m, accion);
}
/** Cada cuadro: perro, luz, visita, vendimia, baile. */
export function moverPago(m: Mundo, dt: number, andando: boolean): void {
  latir(m, dt);
  cuidarDamajuanas(m);
  moverPerro(m, dt, andando);
  moverLuz(m, dt);
  moverVisita(m, dt);
  guardianes(m, dt);
  surtirCasas(m);
  reconocer(m);
  avisarFalta(m);
  if (!m.jugador.durmiendo) obsequiar(m);
}
/** Con el reloj, también durmiendo. */
export function correrPago(m: Mundo, antes: number): void {
  despejarse(m, antes);
  correrVendimia(m);
  correrPerro(m, antes);
  ladrones(m, antes);
  correrLuz(m, antes);
  correrVisita(m);
  correrBaile(m, antes);
}
/** null: ese pedido no es de acá. */
export function pedidoPago(m: Mundo, p: Pedido): boolean | null {
  switch (p.tipo) {
    case 'llamarGente': return llamarGente(m, p.obra);
    case 'baile': return armarBaile(m, p.obra);
    case 'pelea': return resolverPelea(m, p.que);
    case 'marca': return dibujar(m, p.dibujo);
    case 'nombrarPerro': return nombrar(m, p.nombre);
    case 'perro': return mandar(m, p.que);
    case 'sumarseVendimia': return sumarse(m);
    case 'cobrarVino': return cobrar(m);
    case 'tomarVino': return tomar(m);
    case 'regalar': return regalar(m, p.quien, p.bulto);
    case 'visita': return responder(m, p.que);
    default: return null;
  }
}

/** Quedan la marca, la tierra arreglada y el perro, que espera en el rancho. Lo demás empieza de nuevo. */
export function heredarPago(m: Mundo): void {
  const { marca, perro, tierra, hogar } = m;
  // La tierra que se arregló queda arreglada: el papel no se paga dos veces.
  Object.assign(m, pagoNuevo(), { marca, hogar }, tierra.arreglada ? { tierra } : null);
  olvidarSalud(m);
  if (!tuyo(perro)) return;
  const casa = elHogar(m);
  const pos = casa ? { x: casa.pos.x + 20, y: casa.pos.y + 14 } : { ...perro.pos };
  m.perro = { ...perro, pos, estado: 'queda', casa: null, comio: m.minuto, mirada: { espejo: false, paso: 0 } };
}

export function validarPago(dato: unknown, m: Mundo): void {
  validarRecuerdos(dato, m);
  validarCasas(dato, m);
  const hogar = propio(dato, 'hogar');
  m.hogar = ranchosDe(m).find((o) => o.id === hogar)?.id ?? 0;
  validarVendimia(dato, m);
  validarPerro(dato, m);
  validarLuz(dato, m);
  validarVisita(dato, m);
  validarBaile(dato, m);
  m.marca = validarMarca(propio(dato, 'marca'));
}

/** ¿Atiende hoy ese vecino a esta hora y dónde está? null: no es de los que maneja el pago. */
export function vecinoDelPago(m: Mundo, quien: QuienVecino): { presente: boolean; x: number; y: number } | null {
  const p = puestoEnBaile(m, quien) ?? puestoDeDueno(m, quien);
  return p ? { presente: true, x: p.x, y: p.y } : null;
}
