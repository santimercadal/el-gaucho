/** Acomodar lo guardado: en la bolsa, el caballo, el arcón o una pila, con las mismas funciones. Y ponerse la maleta. */
import { alSacarDeCasa } from './casas.ts';
import { avisar, cartel } from './avisos.ts';
import { acomodar, agregar, enLugares, gastar, lugaresBolsa, mover, ordenar, type Lado } from './bolsa.ts';
import { elCaballo, kilosCaballo, lugaresCaballo } from './caballos.ts';
import { puertaPropia } from './ciudad-techo.ts';
import { dist } from './lugares.ts';
import { aMano, esCuero, limpiar, TOPE_KILOS } from './montones.ts';
import { CABALLO, MONTON, TOPES } from './numeros.ts';
import type { Bulto, Donde, Mundo, Pedido } from './tipos.ts';

/** lado: lo que hay. recibe: si se puede dejar o acomodar ahí. */
type Sitio = { lado: Lado; recibe: boolean };

/** null: no se llega, o ahí no se guarda nada. */
function sitio(m: Mundo, d: Donde): Sitio | null {
  const j = m.jugador;
  const de = (lista: Bulto[], lugares: number, kilos: number, admite: Lado['admite'] = () => true, recibe = true): Sitio =>
    ({ lado: { lista, lugares, kilos, admite: recibe ? admite : () => false }, recibe });
  if (d === 'bolsa') return de(j.bolsa, lugaresBolsa(m), TOPES.peso);
  if (d === 'arconCiudad') return puertaPropia(m) ? de(m.ciudad.arcon, TOPES.bultos, MONTON.arcon) : null;
  if (typeof d !== 'object' || d === null) return null;
  if ('caballo' in d) {
    const c = elCaballo(m, d.caballo);
    if (!c || c.dueno !== 'mio' || !c.recado || dist(c.pos, j.pos) > CABALLO.montar * 2) return null;
    // El recado va puesto, no cargado.
    return de(c.carga, lugaresCaballo(c), kilosCaballo(c), (b) => b.articulo !== 'recado');
  }
  const q = aMano(m, d.monton);
  // De un arcón ajeno solo se saca.
  return q ? de(q.bolsa, TOPES.bultos, TOPE_KILOS[q.clase], (b) => q.clase !== 'pila' || esCuero(b.articulo), q.casa === null) : null;
}

/** Los casilleros de un lugar, para dibujarlos: cada uno con su bulto o nada. null si no se llega. */
export function casilleros(m: Mundo, d: Donde): (Bulto | null)[] | null {
  const s = sitio(m, d);
  return s && enLugares(s.lado.lista, s.lado.lugares);
}

const mismo = (a: Donde, b: Donde): boolean => a === b || (typeof a === 'object' && typeof b === 'object'
  && ('caballo' in a ? 'caballo' in b && a.caballo === b.caballo : 'monton' in b && a.monton === b.monton));

function pasar(m: Mundo, p: Extract<Pedido, { tipo: 'mover' }>): boolean {
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  const de = sitio(m, p.de), a = sitio(m, p.a);
  if (!de || !a) return no('No llegás hasta ahí.');
  if (!a.recibe) return no('En un arcón ajeno no se guarda nada.');
  acomodar(de.lado.lista, de.lado.lugares);
  const b = de.lado.lista.find((q) => q.lugar === p.desde);
  if (!b) return false;
  const articulo = b.articulo;
  if (!mismo(p.de, p.a) && !a.lado.admite(b)) return no(articulo === 'recado' ? 'El recado va puesto, no cargado.' : 'En la pila van cueros.');
  // Lo que se baja del caballo no mira el peso: ya lo venías llevando.
  const lado = p.a === 'bolsa' && typeof p.de === 'object' && 'caballo' in p.de ? { ...a.lado, kilos: Infinity } : a.lado;
  const q = typeof p.de === 'object' && 'monton' in p.de ? m.montones.find((k) => k.id === (p.de as { monton: number }).monton) : undefined;
  const van = mover(mismo(p.de, p.a) ? lado : de.lado, p.desde, lado, p.hasta, p.cantidad);
  if (!van) return no(p.a === 'bolsa' ? 'No podés cargar más.' : 'No entra más.');
  if (!mismo(p.de, p.a)) {
    if (p.a === 'bolsa' && q) avisar(m, { tipo: 'consiguio', articulo, cantidad: van });
    if (q) {
      limpiar(m, q);
      if (q.casa) alSacarDeCasa(m, q.casa);
    }
  }
  return true;
}

function maleta(m: Mundo, que: 'ponerse' | 'sacarse'): boolean {
  const j = m.jugador;
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (que === 'ponerse') {
    const i = j.bolsa.findIndex((b) => b.articulo === 'maleta');
    if (j.maleta) return no('Ya llevás una maleta.');
    if (i < 0) return no('No tenés maleta.');
    gastar(m, i);
    j.maleta = true;
    cartel(m, 'Te cruzaste la maleta: te entra más.');
    return true;
  }
  if (!j.maleta) return false;
  // Se prueba en una copia: lo de adentro y la maleta tienen que entrar en la bolsa sola.
  const queda = j.bolsa.map((b) => ({ ...b }));
  acomodar(queda, TOPES.bultos);
  if (queda.length > TOPES.bultos || !agregar(queda, { articulo: 'maleta', cantidad: 1, nacio: Math.floor(m.minuto), calidad: 1 })) {
    return no(`La maleta va llena: sin ella no entra lo que llevás. Hacé lugar hasta ocupar menos de ${TOPES.bultos}.`);
  }
  j.bolsa = queda;
  j.maleta = false;
  return true;
}

export function pedidoAcomodo(m: Mundo, p: Extract<Pedido, { tipo: 'mover' | 'ordenar' | 'maleta' }>): boolean {
  if (p.tipo === 'maleta') return maleta(m, p.que);
  if (p.tipo === 'mover') return pasar(m, p);
  const s = sitio(m, p.donde);
  if (!s?.recibe) return false;
  ordenar(s.lado.lista);
  return true;
}
