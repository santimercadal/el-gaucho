/** El cuero: estaquear, apilar, curtir, y lo que le hace el tiempo en cada paso. */
import { cartel } from './avisos.ts';
import { lugaresBolsa, traspasar } from './bolsa.ts';
import { llueve } from './clima.ts';
import { dist } from './lugares.ts';
import { CUEROS_FRESCOS, CUEROS_SECOS } from './montones.ts';
import { CUERO, MONTON, TOPES } from './numeros.ts';
import { obraDe } from './obras.ts';
import { MINUTOS_DIA, fechaDe } from './tiempo.ts';
import type { Bulto, Mundo, Obra } from './tipos.ts';
import { PLANTA, hecha } from './vivo.ts';

const redondo = (v: number): number => Math.round(Math.max(0, Math.min(1, v)) * 100) / 100;
/** Para sacarlo de una obra: la calidad en centésimos, así se apila con los iguales. */
export const sacarHoja = (b: Bulto): Bulto => ({ ...b, calidad: redondo(b.calidad) });

/** El estaqueadero o el noque que se tiene al lado. */
function deCueros(m: Mundo, id: number): Obra | undefined {
  const o = obraDe(m, id);
  if (!o || !hecha(o) || (o.clase !== 'estaqueadero' && o.clase !== 'noque')) return undefined;
  const c = PLANTA[o.clase];
  return dist(m.jugador.pos, { x: Math.max(o.pos.x + c.x0, Math.min(o.pos.x + c.x1, m.jugador.pos.x)), y: Math.max(o.pos.y + c.y0, Math.min(o.pos.y + c.y1, m.jugador.pos.y)) }) <= MONTON.radio ? o : undefined;
}

/** Un cuero de la bolsa al estaqueadero (fresco) o al noque (seco, con su corteza y un trago de agua). */
export function cargarCuero(m: Mundo, id: number, indice: number): boolean {
  const o = deCueros(m, id);
  const j = m.jugador;
  const b = Number.isInteger(indice) ? j.bolsa[indice] : undefined;
  if (!o || !b) return false;
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  const sacarUno = (): Bulto => {
    const uno = { ...b, cantidad: 1 };
    if (--b.cantidad <= 0) j.bolsa.splice(j.bolsa.indexOf(b), 1);
    return uno;
  };
  if (o.clase === 'estaqueadero') {
    if (!CUEROS_FRESCOS.includes(b.articulo)) return no('Se estaquea el cuero fresco.');
    if (o.cueros.length) return no('Ya hay un cuero estaqueado.');
    o.cueros = [sacarUno()];
    o.sol = 0;
    return true;
  }
  if (!CUEROS_SECOS.includes(b.articulo)) return no('Al noque van los cueros secos.');
  if (o.cueros.length >= CUERO.noque) return no('El noque está lleno.');
  if (o.cueros.length && m.minuto - o.desde >= CUERO.curte) return no('Primero sacá lo que ya está curtido.');
  const corteza = j.bolsa.filter((c) => c.articulo === 'corteza').reduce((s, c) => s + c.cantidad, 0);
  if (corteza < CUERO.corteza) return no('Falta corteza.');
  if (j.chifle < 1) return no('Falta agua en el chifle.');
  o.cueros.push(sacarUno());
  for (let resta = CUERO.corteza; resta > 0; resta--) {
    const i = j.bolsa.findIndex((c) => c.articulo === 'corteza');
    if (--j.bolsa[i]!.cantidad <= 0) j.bolsa.splice(i, 1);
  }
  j.chifle--;
  // Cada cuero que entra vuelve a empezar la tanda.
  o.desde = m.minuto;
  return true;
}

export function sacarCueros(m: Mundo, id: number): boolean {
  const o = deCueros(m, id);
  if (!o || !o.cueros.length) return false;
  const listo = o.clase === 'noque' && m.minuto - o.desde >= CUERO.curte;
  const merma = o.clase === 'noque' && m.minuto - o.desde >= CUERO.pasa ? CUERO.pasado : 1;
  let sacados = 0;
  for (let i = 0; i < o.cueros.length;) {
    const c = o.cueros[i]!;
    const sale: Bulto = listo ? { articulo: 'suela', cantidad: 1, nacio: Math.floor(m.minuto), calidad: redondo(c.calidad * merma) } : sacarHoja(c);
    if (!traspasar([sale], sale, m.jugador.bolsa, TOPES.peso, lugaresBolsa(m))) { i++; continue; }
    o.cueros.splice(i, 1);
    sacados++;
  }
  if (!sacados) { cartel(m, 'No podés cargar más.'); return false; }
  if (!o.cueros.length) { o.sol = 0; o.desde = 0; }
  if (listo && merma < 1) cartel(m, 'Se pasó en el noque: vale la mitad.');
  return true;
}

/** Airear renueva la pila: la polilla vuelve a empezar de cero. */
export function airear(m: Mundo, id: number): boolean {
  const q = m.montones.find((c) => c.id === id && c.clase === 'pila');
  if (!q || dist(q.pos, m.jugador.pos) > MONTON.radio) return false;
  q.desde = m.minuto;
  cartel(m, 'Aireaste los cueros.');
  return true;
}

/** El fresco pierde después del primer día; "antes" es el minuto previo. */
function pudrir(m: Mundo, bolsa: Bulto[], antes: number): void {
  for (const b of bolsa) {
    if (b.calidad <= 0 || !CUEROS_FRESCOS.includes(b.articulo)) continue;
    const minutos = m.minuto - Math.max(antes, b.nacio + CUERO.aguanta);
    if (minutos > 0) b.calidad = Math.max(0, b.calidad - (CUERO.pierde * minutos) / MINUTOS_DIA);
  }
}

export function correrCueros(m: Mundo, antes: number): void {
  const minutos = m.minuto - antes;
  pudrir(m, m.jugador.bolsa, antes);
  for (const q of m.montones) {
    pudrir(m, q.bolsa, antes);
    if (q.clase !== 'pila') continue;
    const comido = m.minuto - Math.max(antes, q.desde + CUERO.polilla);
    if (comido <= 0) continue;
    for (const b of q.bolsa) if (CUEROS_SECOS.includes(b.articulo)) b.calidad = Math.max(0, b.calidad - (CUERO.come * comido) / MINUTOS_DIA);
  }
  for (const o of m.obras) {
    const c = o.clase === 'estaqueadero' ? o.cueros[0] : undefined;
    if (!c) continue;
    if (llueve(m.clima)) { c.calidad = Math.max(0, c.calidad - (CUERO.lluvia * minutos) / 60); continue; }
    if (!CUEROS_FRESCOS.includes(c.articulo)) continue;
    // Por tramos, para que un salto largo del reloj no cuente la noche como sol.
    for (let t = antes; t < m.minuto && o.sol < CUERO.sol; t += 30) if (fechaDe(t).luz > 0.5) o.sol = Math.min(CUERO.sol, o.sol + Math.min(30, m.minuto - t));
    if (o.sol >= CUERO.sol - 1e-6) {
      o.sol = CUERO.sol;
      c.articulo = c.articulo === 'cueroMarcado' ? 'cueroSecoMarcado' : 'cueroSeco';
      cartel(m, 'El cuero estaqueado ya está seco.');
    }
  }
}
