/** Los que quedaron en el campo: se les puede sacar lo que tienen y darles sepultura. */
import { avisar, cartel } from './avisos.ts';
import { agregar, peso } from './bolsa.ts';
import { dist } from './lugares.ts';
import { ENTIERRO, PESO, RADIO, SAQUEO, TOPES } from './numeros.ts';
import { loVen } from './peones.ts';
import type { Bulto, Mundo, Tumba } from './tipos.ts';

/** El muerto del índice, si existe y se lo tiene al lado. */
function alLado(m: Mundo, indice: number): Tumba | undefined {
  const t = Number.isInteger(indice) ? m.tumbas[indice] : undefined;
  return t && dist(t.pos, m.jugador.pos) <= RADIO.tumba ? t : undefined;
}

/** Pasa a la bolsa lo que dé el peso y el lugar. Devuelve cuántas unidades pasaron; el resto queda donde estaba. */
function pasarBulto(m: Mundo, t: Tumba, b: Bulto): number {
  const porPeso = Math.floor((TOPES.peso - peso(m)) / PESO[b.articulo] + 1e-9);
  let van = Math.max(0, Math.min(b.cantidad, porPeso));
  if (!van) return 0;
  const bolsa = m.jugador.bolsa;
  if (!agregar(bolsa, { ...b, cantidad: van })) {
    // Sin lugar para otro bulto: se completa uno igual, si lo hay.
    const igual = bolsa.find((q) => q.articulo === b.articulo && q.calidad === b.calidad && q.nacio === b.nacio && q.cantidad < TOPES.cantidad);
    if (!igual) return 0;
    van = Math.min(van, TOPES.cantidad - igual.cantidad);
    igual.cantidad += van;
  }
  b.cantidad -= van;
  if (!b.cantidad) t.bolsa.splice(t.bolsa.indexOf(b), 1);
  avisar(m, { tipo: 'consiguio', articulo: b.articulo, cantidad: van });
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
