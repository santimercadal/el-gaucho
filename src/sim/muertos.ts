/** Los que quedaron en el campo: se les puede sacar lo que tienen y darles sepultura. */
import { avisar, cartel } from './avisos.ts';
import { lugaresBolsa, traspasar } from './bolsa.ts';
import { dist } from './lugares.ts';
import { ENTIERRO, RADIO, SAQUEO, TOPES } from './numeros.ts';
import { loVen } from './peones.ts';
import type { Bulto, Mundo, Tumba } from './tipos.ts';

/** El muerto del índice, si existe y se lo tiene al lado. */
function alLado(m: Mundo, indice: number): Tumba | undefined {
  const t = Number.isInteger(indice) ? m.tumbas[indice] : undefined;
  return t && dist(t.pos, m.jugador.pos) <= RADIO.tumba ? t : undefined;
}

/** Pasa a la bolsa lo que dé el peso y el lugar. Devuelve cuántas unidades pasaron. */
function pasarBulto(m: Mundo, t: Tumba, b: Bulto): number {
  const van = traspasar(t.bolsa, b, m.jugador.bolsa, TOPES.peso, lugaresBolsa(m));
  if (van) avisar(m, { tipo: 'consiguio', articulo: b.articulo, cantidad: van });
  return van;
}

function pasarPlata(m: Mundo, t: Tumba): number {
  const van = Math.max(0, Math.min(t.plata, TOPES.plata - m.jugador.plata));
  m.jugador.plata += van;
  t.plata -= van;
  return van;
}

export function llevar(m: Mundo, indice: number, que: number | 'plata' | 'todo'): boolean {
  const t = alLado(m, indice);
  if (!t) return false;
  let sacado = 0;
  if (que === 'todo') {
    sacado = pasarPlata(m, t);
    for (const b of [...t.bolsa]) sacado += pasarBulto(m, t, b);
  } else if (que === 'plata') sacado = pasarPlata(m, t);
  else {
    const b = Number.isInteger(que) ? t.bolsa[que] : undefined;
    if (!b) return false;
    sacado = pasarBulto(m, t, b);
  }
  if (!sacado) {
    if (t.bolsa.length || t.plata) cartel(m, 'No podés cargar más.');
    return false;
  }
  // Una sola vez por muerto, por más cosas que se saquen. Sacarle a quien ya estaba enterrado se ve peor.
  if (!t.saqueoVisto && loVen(m)) {
    t.saqueoVisto = true;
    m.fama = Math.max(-100, m.fama - SAQUEO.fama * (t.enterrada ? 2 : 1));
    cartel(m, t.enterrada ? 'Te vieron revolviendo una tumba.' : 'Te vieron sacándole cosas a un muerto.');
  }
  return true;
}

/** Desde el panel: entierra con lo que le quede. El tiempo que lleva lo pasa quien llama. */
export function enterrar(m: Mundo, indice: number): boolean {
  const t = alLado(m, indice);
  if (!t || t.enterrada) return false;
  if (t.bolsa.length || t.plata) m.fama = Math.min(100, m.fama + ENTIERRO.fama);
  sepultar(m, t);
  return true;
}

/** Lo que se entierra ya no se puede sacar. */
export function sepultar(m: Mundo, t: Tumba): void {
  t.enterrada = true;
  t.bolsa = [];
  t.plata = 0;
  cartel(m, `Le diste sepultura a ${t.nombre}.`);
}
