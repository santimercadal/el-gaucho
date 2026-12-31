/** El mate: la caldera al fuego, el punto del agua y la rueda de los que están cerca. */
import { avisar, cartel } from './avisos.ts';
import { dar, gastar, tiene } from './bolsa.ts';
import { nombreCorto } from './charla.ts';
import { nombreDeCompanero } from './charla-seguidores.ts';
import { coordenada, entero, lista, num, propio } from './guardado.ts';
import { cercaDeFogon, dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { MATE, RADIO } from './numeros.ts';
import { cercanos } from './zonas.ts';
import { hecha } from './vivo.ts';
import { elParroquiano, presentes, quererMas, mesaCerca } from './parroquia.ts';
import { querer } from './personas.ts';
import { atiende, estimar } from './recuerdos.ts';
import { quererCompanero } from './seguidores.ts';
import { MINUTOS_DIA, azar } from './tiempo.ts';
import type { Articulo, Mundo, Pedido } from './tipos.ts';
import type { Utileria } from './tipos-campana.ts';

export type Agua = 'fria' | 'calienta' | 'lista' | 'hervida';
export const mateNuevo = (): Pick<Mundo, 'mate'> => ({ mate: { caldera: null, dia: 0, tomaron: [] } });

/** El fuego prendido más cercano: uno del mapa o uno tuyo. */
function fuegoCerca(m: Mundo, p: Punto, radio: number): Punto | null {
  const fuegos: Punto[] = [...cercanos(p, radio, ['fogon']), ...m.obras.filter((o) => o.clase === 'fogon' && hecha(o) && o.hasta > m.minuto).map((o) => o.pos)];
  return fuegos.filter((f) => dist(f, p) <= radio).sort((a, b) => dist(a, p) - dist(b, p))[0] ?? null;
}
export const calderaCerca = (m: Mundo): boolean => !!m.mate.caldera && dist(m.mate.caldera.pos, m.jugador.pos) <= MATE.alcance;
/** Hay algo para hacer con el mate acá: la caldera puesta, o un fuego y la caldera en la bolsa. */
export const sePuedeMatear = (m: Mundo): boolean => calderaCerca(m) || (!m.mate.caldera && tiene(m, 'caldera') && !!fuegoCerca(m, m.jugador.pos, MATE.alcance));

export function comoEsta(m: Mundo): Agua | null {
  const c = m.mate.caldera;
  if (!c) return null;
  if (!cercaDeFogon(m, c.pos, MATE.brasa)) return 'fria';
  const lleva = m.minuto - c.desde;
  return lleva < MATE.lista ? 'calienta' : lleva < MATE.hierve ? 'lista' : 'hervida';
}
export const faltaParaMatear = (m: Mundo): Articulo[] => (['mate', 'yerba'] as const).filter((a) => !tiene(m, a));

type Rueda = { clave: string; nombre: string; pos: Punto; acepta: boolean; suma: () => void };
/** Los que están cerca del fuego. Cada uno, una sola vez aunque se lo conozca por dos lados. */
export function rueda(m: Mundo): Rueda[] {
  const centro = m.mate.caldera?.pos ?? m.jugador.pos;
  const cerca = (p: Punto | null): p is Punto => !!p && dist(p, centro) <= MATE.rueda;
  const r: Rueda[] = [];
  const poner = (q: Rueda): void => { if (!r.some((o) => o.clave === q.clave)) r.push(q); };
  for (const p of m.personas) if (p.estado === 'conmigo' && cerca(p.pos)) poner({ clave: `p${p.id}`, nombre: p.nombre, pos: p.pos, acepta: true, suma: () => querer(p, MATE.quiere) });
  for (const c of m.companeros) if (cerca(c.pos)) poner({ clave: c.id, nombre: nombreDeCompanero(c.id), pos: c.pos, acepta: true, suma: () => quererCompanero(c, MATE.quiere) });
  const mesa = mesaCerca(m, RADIO.fogon + MATE.rueda);
  if (mesa) for (const q of presentes(m, mesa.id)) if (cerca(q.pos)) poner({ clave: q.quien.id, nombre: elParroquiano(q.quien.id)!.nombre, pos: q.pos, acepta: true, suma: () => quererMas(m, q.quien.id, MATE.quiere) });
  for (const v of m.vecinos) if (v.presente && cerca(v.pos)) poner({ clave: v.quien, nombre: nombreCorto(v.quien), pos: v.pos, acepta: atiende(m, v.quien), suma: () => estimar(m, v.quien, MATE.quiere) });
  for (const p of m.personas) if (p.estado === 'libre' && p.conocio >= 0 && cerca(p.pos)) poner({ clave: `p${p.id}`, nombre: p.nombre, pos: p.pos, acepta: p.aprecio > MATE.niega, suma: () => querer(p, MATE.quiere) });
  return r.sort((a, b) => dist(a.pos, centro) - dist(b.pos, centro)).slice(0, MATE.cuantos);
}
/** «Sabina, el puestero y Rosa». */
export const juntar = (nombres: readonly string[]): string => (nombres.length < 2 ? nombres.join('') : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`);

const DICEN = ['Lindo mate.', 'Caliente y amargo. Así es.', '¿Me tocaba a mí? Venga.', 'Largo, el mate. Mejor.', 'No me lo revuelva, eh.', 'Gracias. Y gracias quiere decir basta.'];
const QUEMADO = ['Esto está quemado.', 'Hirvió el agua, ¿no?', 'Con esto se pelan chanchos.'];

const no = (m: Mundo, texto: string): boolean => { cartel(m, texto); return false; };
function poner(m: Mundo): boolean {
  if (m.mate.caldera) return no(m, 'La caldera ya está en otro fuego.');
  const i = m.jugador.bolsa.findIndex((b) => b.articulo === 'caldera');
  if (i < 0) return no(m, 'No tenés caldera.');
  const fuego = fuegoCerca(m, m.jugador.pos, MATE.alcance);
  if (!fuego) return no(m, 'Hace falta un fuego prendido.');
  if (!tiene(m, 'chifle') || m.jugador.chifle < 1) return no(m, 'No tenés agua en el chifle.');
  m.jugador.chifle--;
  gastar(m, i);
  m.mate.caldera = { pos: { x: fuego.x + MATE.lado.x, y: fuego.y + MATE.lado.y }, desde: m.minuto };
  return true;
}
function sacar(m: Mundo): boolean {
  if (!calderaCerca(m)) return false;
  if (!dar(m, 'caldera', 1)) return no(m, 'No entra más en la bolsa.');
  m.mate.caldera = null;
  return true;
}
function enfriar(m: Mundo): boolean {
  if (!calderaCerca(m) || comoEsta(m) !== 'hervida') return false;
  if (!tiene(m, 'chifle') || m.jugador.chifle < 1) return no(m, 'No tenés agua en el chifle.');
  m.jugador.chifle--;
  m.mate.caldera!.desde = m.minuto - MATE.lista;
  return true;
}
function cebar(m: Mundo): boolean {
  const agua = calderaCerca(m) ? comoEsta(m) : null;
  if (agua !== 'lista' && agua !== 'hervida') return false;
  if (!tiene(m, 'mate')) return no(m, 'No tenés mate ni bombilla.');
  const i = m.jugador.bolsa.findIndex((b) => b.articulo === 'yerba');
  if (i < 0) return no(m, 'No te queda yerba.');
  const buena = agua === 'lista';
  const dia = Math.floor(m.minuto / MINUTOS_DIA);
  if (m.mate.dia !== dia) { m.mate.dia = dia; m.mate.tomaron = []; }
  const estan = rueda(m);
  const toman = estan.filter((q) => q.acepta);
  gastar(m, i);
  const c = m.jugador.cuerpo;
  const parte = buena ? 1 : MATE.quemado;
  for (const k of ['agua', 'calor', 'sueno', 'comida'] as const) c[k] = Math.min(100, c[k] + MATE.da[k] * parte);
  // Con el agua hervida se toma igual, pero nadie te lo agradece. Y una vez por día alcanza.
  if (buena) for (const q of toman) if (!m.mate.tomaron.includes(q.clave)) { m.mate.tomaron.push(q.clave); q.suma(); }
  const niega = estan.find((q) => !q.acepta);
  if (toman[0]) {
    const dichos = buena ? DICEN : QUEMADO;
    avisar(m, { tipo: 'grito', donde: toman[0].pos, texto: dichos[Math.floor(azar(m) * dichos.length)]! });
  }
  cartel(m, `${toman.length ? `Mateaste con ${juntar(toman.map((q) => q.nombre))}.` : 'Mateaste solo, mirando el fuego.'}${niega ? ` A ${niega.nombre} se le enfrió en la mano.` : ''}`);
  // La caldera vuelve a la bolsa. Si no entra, queda ahí con el agua fría.
  if (dar(m, 'caldera', 1)) m.mate.caldera = null;
  else m.mate.caldera!.desde = m.minuto;
  return true;
}
export function pedidoMate(m: Mundo, p: Pedido): boolean | null {
  if (p.tipo !== 'mate') return null;
  switch (p.que) {
    case 'poner': return poner(m);
    case 'sacar': return sacar(m);
    case 'enfriar': return enfriar(m);
    case 'cebar': return cebar(m);
    default: return false;
  }
}
/** Sin fuego abajo, el agua se enfría y hay que empezar de nuevo. */
export function correrMate(m: Mundo): void {
  const c = m.mate.caldera;
  if (!c) return;
  const agua = comoEsta(m);
  if (agua === 'fria') c.desde = m.minuto;
}
const avisada = new WeakMap<Mundo, Agua | null>();
/** Avisa cuando el agua llega a su punto y cuando se pasa, si se está cerca para oírla. */
export function moverMate(m: Mundo): void {
  const agua = comoEsta(m);
  const antes = avisada.get(m);
  avisada.set(m, agua);
  if (agua === antes || antes === undefined || !m.mate.caldera || dist(m.mate.caldera.pos, m.jugador.pos) > MATE.oye) return;
  if (agua === 'lista') cartel(m, 'La caldera canta: el agua está a punto.');
  else if (agua === 'hervida') cartel(m, 'Hirvió el agua.');
}
export function utileriaMate(m: Mundo): Utileria[] {
  const c = m.mate.caldera;
  if (!c) return [];
  const agua = comoEsta(m);
  return [{ id: 'caldera', cuadro: agua === 'lista' ? 'caldera-canta' : agua === 'hervida' ? 'caldera-hierve' : 'caldera', pos: c.pos, espejo: false, ...(agua === 'lista' || agua === 'hervida' ? { cuadros: 3 } : {}) }];
}
export function validarMate(dato: unknown, m: Mundo): void {
  Object.assign(m, mateNuevo());
  const d = propio(dato, 'mate');
  const pos = coordenada(propio(propio(d, 'caldera'), 'pos'));
  if (pos) m.mate.caldera = { pos, desde: num(propio(propio(d, 'caldera'), 'desde'), 0, m.minuto, m.minuto) };
  m.mate.dia = entero(propio(d, 'dia'), 0, Math.floor(m.minuto / MINUTOS_DIA), 0);
  m.mate.tomaron = lista(propio(d, 'tomaron'), 40).filter((q): q is string => typeof q === 'string' && q.length <= 40);
}
