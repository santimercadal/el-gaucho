/** Entrada de la gente que se conoce, la pareja, los hijos y quién sigue. El núcleo llama solo a esto. Contrato en docs/etapa-5.md. */
import { azar as deCelda } from '../arte/lienzo.ts';
import type { Aspecto } from '../arte/personaje.ts';
import { cartel } from './avisos.ts';
import { montado } from './caballos.ts';
import { dondeEstoy } from './carta.ts';
import { CAUSAS_DICE, SABER_DICE } from './charla-familia.ts';
import { aspectoDe, bool, coordenada, entero, lista, mirada, nombreDe, num, propio, uno } from './guardado.ts';
import { aprenderMirando, conVos, correrEmbarazo, deGrande, diaDeHijos, elegir, esHermano, horaDeHijos, moverHijos, nacer, opcionesDeHijo, parrafosDeHijo, repartirHijos, sinSaber } from './hijos.ts';
import { dist } from './lugares.ts';
import { ANIO, CURA_PASA, EDADES, EMBARAZO, GENTE, HIJOS, LEGADO } from './numeros-familia.ts';
import { HERENCIA, RADIO } from './numeros.ts';
import { deNoche, despedir, diaDePareja, fiestaPendiente, horaEnCasa, laPareja, moverEnCasa, opcionesDePareja, pasaElCura, puedenSerPareja, queOpina, repartir } from './pareja.ts';
import { aMano, alArbol, casaPara, cierraVisitas, deLaFamilia, edadDe, esAdulto, idNuevo, nombreDeCasa, olvidar, opcionesDe, padresDe, parrafosDe, sembrar, ubicar, unDia, vivir, type Opcion } from './personas.ts';
import { apuntar } from './salud.ts';
import { idDeSucesor, puedenSeguir, yoDeCompanero } from './seguidores.ts';
import { elSitio } from './sitios.ts';
import { MINUTOS_DIA, azar, fechaDe } from './tiempo.ts';
import { CARACTERES, PLANES, SABERES, VIVIDOS, type AccionPosible, type Ancestro, type Genero, type Mundo, type Pareja, type Pedido, type Persona, type Saber, type Sucesor, type Vivido } from './tipos.ts';

export { edadDe, nombreDeCasa } from './personas.ts';
export { embarazoAvanzado, enAncas, talleDe, type Talle } from './hijos.ts';
export { cuidaLaCasa, curaCerca } from './pareja.ts';

export type EstadoFamilia = Pick<Mundo, 'yo' | 'personas' | 'pareja' | 'hijos' | 'arbol' | 'cura'>;
const NACIO = 7 * 60 - EDADES.adulto * ANIO;
/** Las personas llegan en el primer cuadro, con la semilla de la partida. */
export const familiaNueva = (): EstadoFamilia => ({
  yo: { id: 1, nacio: NACIO, sabe: sinSaber(), padres: [] }, personas: [], pareja: null, hijos: [], arbol: [], cura: { paso: 0, esta: false },
});

/** Desde los 45 se va encaneciendo, cada cual a su tiempo; a los 57, todos. Lo demás no cambia. */
export function aspectoDeHoy(aspecto: Aspecto, nacio: number, minuto: number): Aspecto {
  const canas = (EDADES.canas + deCelda(Math.floor(nacio), 1, 971) * EDADES.encanece) * ANIO;
  return aspecto.pelo === 4 || minuto - nacio < canas ? aspecto : { ...aspecto, pelo: 4 };
}

// ---------- Los paneles ----------
/** Lo que muestra el panel. Los ids de las opciones vuelven en el pedido. */
export type VistaGente = { titulo: string; parrafos: string[]; opciones: { id: string; rotulo: string; activo: boolean; /** Abre la bolsa para elegir qué. */ bulto?: true; /** Pide un nombre. */ nombre?: true }[] };
const mostrar = (opciones: Opcion[]): VistaGente['opciones'] => opciones.map(({ decide: _, ...o }) => o);
const opcionesCon = (m: Mundo, p: Persona): Opcion[] => (!aMano(m, p) ? [] : p.estado === 'conmigo' ? opcionesDePareja(m, p) : p.estado === 'libre' || p.estado === 'comprometida' ? opcionesDe(m, p) : []);

export function vistaPersona(m: Mundo, id: number): VistaGente | null {
  const p = m.personas.find((q) => q.id === id);
  // A quien no es de la casa se lo ve cuando se lo tiene enfrente: no hay lista para mirar de lejos.
  if (!p || (!aMano(m, p) && p.estado !== 'conmigo')) return null;
  const opciones = opcionesCon(m, p);
  const cerca = aMano(m, p);
  const parrafos = !cerca ? [p.casa === 'rancho' ? 'Está en el rancho, en lo suyo.' : `Te espera en ${nombreDeCasa(p.casa)}.`] : p.estado === 'conmigo' ? queOpina(m, p) : parrafosDe(m, p);
  const solo = opciones.find((o) => o.id === 'huerfano');
  if (solo) parrafos.push('Cuenta que hay un gurí sin nadie, y que en tu casa habría lugar.');
  return { titulo: p.conocio < 0 && p.estado !== 'conmigo' ? 'Alguien que no conocés' : p.nombre, parrafos, opciones: mostrar(opciones) };
}
export function vistaHijo(m: Mundo, id: number): VistaGente | null {
  const h = m.hijos.find((q) => q.id === id);
  if (!h) return null;
  return { titulo: h.nombre, parrafos: parrafosDeHijo(m, h), opciones: mostrar(aMano(m, h) ? opcionesDeHijo(m, h) : []) };
}
const elegida = (opciones: Opcion[], que: string): Opcion | undefined => opciones.find((o) => o.id === que && o.activo);
/** Lo que va a contestar a esa opción. Pura: se pregunta antes del pedido, y el pedido hace lo mismo que dice acá. En 'regalar', bulto es lo que se da. */
export function respuestaPersona(m: Mundo, id: number, que: string, bulto?: number): string[] {
  const p = m.personas.find((q) => q.id === id);
  return (p && elegida(opcionesCon(m, p), que)?.decide(bulto === undefined ? {} : { bulto })?.dice) || [];
}
export function respuestaHijo(m: Mundo, id: number, que: string, nombre?: string): string[] {
  const h = m.hijos.find((q) => q.id === id);
  return (h && aMano(m, h) && elegida(opcionesDeHijo(m, h), que)?.decide(nombre === undefined ? {} : { nombre })?.dice) || [];
}
/** null: ese pedido no es de acá. */
export function pedidoFamilia(m: Mundo, p: Pedido): boolean | null {
  if (p.tipo !== 'persona' && p.tipo !== 'hijo') return null;
  let opciones: Opcion[] = [];
  if (p.tipo === 'persona') {
    const q = m.personas.find((c) => c.id === p.persona);
    if (q) opciones = opcionesCon(m, q);
  } else {
    const h = m.hijos.find((c) => c.id === p.hijo);
    if (h && aMano(m, h)) opciones = opcionesDeHijo(m, h);
  }
  // Sin nombre no se nombra: preguntar qué diría es otra cosa.
  if (p.tipo === 'hijo' && p.que === 'nombrar' && typeof p.nombre !== 'string') return false;
  const d = elegida(opciones, p.que)?.decide(p.tipo === 'persona' ? (p.bulto === undefined ? {} : { bulto: p.bulto }) : p.nombre === undefined ? {} : { nombre: p.nombre });
  if (!d) return false;
  d.hace?.();
  repartidos.delete(m);
  return true;
}

export function accionFamilia(m: Mundo): AccionPosible | null {
  const { pos } = m.jugador;
  const noche = deNoche(m);
  let mejor: AccionPosible | null = null;
  let d = Infinity;
  for (const p of m.personas) {
    // A los de la casa hay que arrimarse más: no le sacan el lugar al fogón ni a la cama.
    if (!p.pos || (p.casa === 'rancho' && noche && !m.baile)) continue;
    const e = dist(p.pos, pos);
    if (e <= (p.casa === 'rancho' ? HIJOS.cerca : RADIO.hablar) && e < d) { mejor = { tipo: 'verPersona', persona: p.id }; d = e; }
  }
  for (const h of m.hijos) {
    // El que va en ancas no tapa lo que hay para hacer desde el caballo.
    if (!h.pos || (noche && h.rumbo !== 'fiebre') || (h.estado === 'sigue' && montado(m))) continue;
    const e = dist(h.pos, pos);
    if (e <= HIJOS.cerca && e < d) { mejor = { tipo: 'verHijo', hijo: h.id }; d = e; }
  }
  return mejor;
}

// ---------- El tiempo ----------
type Reparto = { x: number; y: number; hora: number; baile: Mundo['baile']; faena: Mundo['faena']; obras: number; clima: string; gente: number; hijos: number };
const repartidos = new WeakMap<Mundo, Reparto>();
const enFaena = new WeakMap<Mundo, { faena: Mundo['faena']; hechos: number }>();

export function moverFamilia(m: Mundo, dt: number): void {
  if (!m.personas.length) sembrar(m);
  const { x, y } = m.jugador.pos;
  const [cx, cy, hora] = [Math.floor(x / 64), Math.floor(y / 64), Math.floor(m.minuto / 60)];
  const r = repartidos.get(m);
  if (!r || r.x !== cx || r.y !== cy || r.hora !== hora || r.baile !== m.baile || r.faena !== m.faena || r.obras !== m.obras.length || r.clima !== m.clima || r.gente !== m.personas.length || r.hijos !== m.hijos.length) {
    repartidos.set(m, { x: cx, y: cy, hora, baile: m.baile, faena: m.faena, obras: m.obras.length, clima: m.clima, gente: m.personas.length, hijos: m.hijos.length });
    ubicar(m);
    // Adentro del mismo cuadro de mapa nadie de la casa cambia de idea.
    repartir(m);
    repartirHijos(m);
    fiestaPendiente(m);
  }
  compartirFaena(m);
  moverEnCasa(m, dt);
  moverHijos(m, dt);
  aprenderMirando(m, dt);
}
/** Los que trabajaron al lado tuyo se acuerdan cuando la faena termina. */
function compartirFaena(m: Mundo): void {
  const f = enFaena.get(m);
  if (m.faena) {
    if (f?.faena === m.faena) f.hechos = m.faena.hechos;
    else enFaena.set(m, { faena: m.faena, hechos: m.faena.hechos });
    return;
  }
  if (!f) return;
  enFaena.delete(m);
  if (f.hechos > 0) for (const p of m.personas) if (p.pos && p.estado === 'libre' && p.conocio >= 0 && dist(p.pos, f.faena!.pos) < 160) { vivir(m, p, 'faena'); p.aprecio = Math.min(100, p.aprecio + 7); }
}

export function correrFamilia(m: Mundo, antes: number): void {
  const desde = Math.floor(antes / 60);
  const hasta = Math.floor(m.minuto / 60);
  if (desde === hasta || m.muerte) return;
  if (!m.personas.length) sembrar(m);
  for (let h = desde + 1; h <= hasta && !m.muerte; h++) {
    const hora = h % 24;
    if (hora === 0) { unDia(m, h * 60); diaDePareja(m); diaDeHijos(m); losDeCasa(m); }
    if (hora === CURA_PASA.hora) pasaElCura(m, h * 60);
    if (hora === 18) cierraVisitas(m);
    horaEnCasa(m, hora, Math.floor(h / 24));
    horaDeHijos(m);
  }
  if (!m.muerte) correrEmbarazo(m, antes);
}
/** La madre o el padre que quedó en el rancho cuando siguió un hijo. */
function losDeCasa(m: Mundo): void {
  for (const p of m.personas) {
    // Quien está a la puerta con el mate tiene su día aparte (anos.ts).
    if (p.casa !== 'rancho' || p.estado === 'conmigo' || p.id === m.anos.viejo?.id || edadDe(p.nacio, m.minuto) <= 65 || azar(m) >= 0.01) continue;
    cartel(m, `${p.nombre} se durmió anoche y no despertó.`);
    despedir(m, p, 'Por los años');
    return;
  }
}

// ---------- Quién sigue ----------
export type Seguidor = { quien: Sucesor; nombre: string; aspecto: Aspecto; detalle: string };
const alVolver = (m: Mundo): number => (Math.floor((m.muerte?.minuto ?? m.minuto) / MINUTOS_DIA) + HERENCIA.dias) * MINUTOS_DIA + HERENCIA.hora * 60;
const mejorSaber = (sabe: Record<Saber, number>): string => {
  const q = SABERES.reduce((a, b) => (sabe[b] > sabe[a] ? b : a));
  return sabe[q] >= 10 ? ` Aprendió a ${SABER_DICE[q][0]}.` : '';
};
/** Quiénes pueden seguir, si se muere ahora. 'nadie' no viene en la lista. */
export function sucesores(m: Mundo): Seguidor[] {
  const minuto = alVolver(m);
  const r: Seguidor[] = [];
  for (const h of m.hijos) {
    const edad = edadDe(h.nacio, minuto);
    // Quien se fue enojado, o se perdió de vista, no vuelve por un rancho.
    if (h.estado === 'murio' || h.rumbo === 'lejos' || edad < EDADES.sigue || (h.estado === 'seFue' && h.carino < HIJOS.carinoVuelve)) continue;
    const de = esHermano(m, h) ? (h.genero === 'ella' ? 'Tu hermana' : 'Tu hermano') : h.genero === 'ella' ? 'Tu hija' : 'Tu hijo';
    r.push({ quien: h.id, nombre: h.nombre, aspecto: deGrande(h), detalle: `${de}, ${edad} años.${h.estado === 'seFue' ? ' Vuelve al rancho.' : ''}${mejorSaber(h.sabe)}` });
  }
  r.push(...puedenSeguir(m));
  const p = laPareja(m);
  if (p) r.push({ quien: 'pareja', nombre: p.nombre, aspecto: { ...p.aspecto }, detalle: `Tu pareja, ${edadDe(p.nacio, minuto)} años.${m.hijos.some((h) => conVos(h) && edadDe(h.nacio, minuto) < EDADES.elige) ? ' Queda con los hijos por criar.' : ''}` });
  return r;
}
/** Lo que se guarda antes de que heredar() borre la vida anterior. null: sigue un desconocido. */
export type Legado = Seguidor & Pick<Mundo, 'trato' | 'renombre' | 'sabe' | 'visto' | 'fama'>;

const contar = (n: number, uno: string, muchos: string): string => (n === 1 ? uno : `${n} ${muchos}`);
/** Una vida en un renglón, con lo que más se hizo. */
export function vidaDe(m: Mundo): string {
  const v = m.vida;
  const hijos = m.hijos.filter((h) => h.padres.includes(m.yo.id)).length;
  const hizo: [number, string][] = [[v.obras * 3, `levantó ${contar(v.obras, 'una obra', 'obras')}`], [v.vacas, `carneó ${contar(v.vacas, 'una vaca', 'vacas')}`], [v.vendimias * 6, `hizo ${contar(v.vendimias, 'una vendimia', 'vendimias')}`],
    [v.bailes * 6, `armó ${contar(v.bailes, 'un baile', 'bailes')}`], [v.robos * 5, `robó ${contar(v.robos, 'una vez', 'veces')}`], [v.ayudas * 3, `ayudó en ${contar(v.ayudas, 'una carneada', 'carneadas')}`], [hijos * 8, `crió ${contar(hijos, 'un hijo', 'hijos')}`], [v.arboles, `hachó ${contar(v.arboles, 'un árbol', 'árboles')}`]];
  const lo = hizo.filter(([n]) => n > 0).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, t]) => t);
  const t = lo.length > 1 ? `${lo.slice(0, -1).join(', ')} y ${lo[lo.length - 1]!}` : lo[0] ?? 'pasó sin hacer ruido';
  return `${t[0]!.toUpperCase()}${t.slice(1)}.`;
}
/** Una parte, sin decimales de más. */
const parte = <K extends string>(r: Record<K, number>, cuanto: number): Record<K, number> => Object.fromEntries(Object.entries<number>(r).map(([k, v]) => [k, Math.round(v * cuanto)]).filter(([, v]) => v !== 0)) as Record<K, number>;

/** También anota a quien murió en el árbol, sea quien sea que siga. */
export function quienSigue(m: Mundo, quien: Sucesor): Legado | null {
  const sigue = quien === 'nadie' ? undefined : sucesores(m).find((s) => s.quien === quien);
  const { id, nacio, padres } = m.yo;
  const genero = m.yo.genero;
  alArbol(m, { id, nombre: m.nombre, aspecto: { ...m.aspecto }, nacio, murio: Math.floor(m.muerte?.minuto ?? m.minuto), causa: m.muerte ? CAUSAS_DICE[m.muerte.causa] : '', padres: [...padres],
    pareja: laPareja(m)?.nombre ?? '', vida: vidaDe(m), tumba: { ...m.jugador.pos }, ...(genero ? { genero } : {}) });
  if (!sigue) return null;
  return { ...sigue, trato: { ...m.trato, ...Object.fromEntries(Object.entries(m.trato).map(([k, v]) => [k, Math.round(v * LEGADO.trato)])) }, renombre: parte(m.renombre, LEGADO.renombre), sabe: [...m.sabe], visto: [...m.visto], fama: Math.round(m.fama * LEGADO.fama) };
}

/** Pasaron los dos años para todos. m.yo todavía es quien murió. */
export function heredarFamilia(m: Mundo, sigue: Legado | null): void {
  const muerto = m.yo;
  const suyo = m.arbol.find((q) => q.id === muerto.id);
  // La fosa la eligió heredar(): si lo enterraron, no quedó donde cayó.
  const fosa = m.tumbas[m.tumbas.length - 1];
  if (suyo && fosa) suyo.tumba = { ...fosa.pos };
  const murio = suyo?.murio ?? m.minuto;
  if (!m.personas.length) sembrar(m);
  const p = laPareja(m);
  const e = m.pareja?.embarazo;
  // La criatura en camino nació en esos dos años. Si la llevaba quien murió, se fueron juntos.
  if (p && e?.lleva === 'pareja' && suyo && m.hijos.length < HIJOS.tope && azar(m) >= EMBARAZO.criatura) nacer(m, muerto.id, suyo.aspecto, p, Math.floor(e.desde + EMBARAZO.dura));
  if (m.pareja) m.pareja.embarazo = null;
  m.cura = { paso: Math.floor(m.minuto) - MINUTOS_DIA, esta: false };
  for (const q of m.personas) { q.pos = null; q.mirada = { vista: 'frente', espejo: false, paso: 0 }; }
  const seguia = typeof sigue?.quien === 'number' ? sigue.quien : -1;
  for (const h of m.hijos) {
    h.pos = null;
    if (h.estado === 'sigue') h.estado = 'casa';
    if (h.rumbo === 'fiebre' || h.rumbo === 'cuidado') h.rumbo = '';
    if (h.id !== seguia && edadDe(h.nacio, m.minuto) >= EDADES.elige && !['casa', 'ciudad', 'campo', 'armas', 'lejos'].includes(h.rumbo)) elegir(m, h, m.minuto);
  }
  for (let d = Math.floor(murio / MINUTOS_DIA) + 1; d <= Math.floor(m.minuto / MINUTOS_DIA); d++) unDia(m, d * MINUTOS_DIA, true);

  const deLosTuyos = sigue && idDeSucesor(sigue.quien);
  if (!sigue) quedanEnElPago(m, p);
  else if (deLosTuyos) {
    // La familia hace su vida; quien andaba con quien murió se hace cargo de lo demás.
    quedanEnElPago(m, p);
    const y = yoDeCompanero(deLosTuyos);
    seguirComo(m, { ...m.yo, nacio: Math.floor(m.minuto - y.edad * ANIO), sabe: y.sabe, padres: [] }, y.genero);
  }
  else if (sigue.quien === 'pareja' && p) {
    m.personas.splice(m.personas.indexOf(p), 1);
    // Los hijos de la casa ya eran también de quien los crió.
    for (const h of m.hijos) if (h.padres.includes(muerto.id) && !h.padres.includes(p.id) && conVos(h) && p.nacio < h.nacio) h.padres = [...h.padres, p.id].slice(-3);
    seguirComo(m, { id: p.id, nacio: p.nacio, sabe: { ...sinSaber(), manos: 25, palabra: 25, campo: 15 }, padres: padresDe(p) }, p.genero);
  } else {
    const h = m.hijos.find((q) => q.id === seguia)!;
    m.hijos.splice(m.hijos.indexOf(h), 1);
    // Quien vivía con tu madre o tu padre también te crió: es familia para siempre. Si tiene menos años que vos, hace su casa aparte.
    const crio = p && p.nacio < h.nacio;
    seguirComo(m, { id: h.id, nacio: h.nacio, sabe: { ...h.sabe }, padres: [...new Set([...h.padres, ...(crio ? [p.id] : [])])].slice(0, 4) }, h.genero);
    if (p) { p.estado = 'comprometida'; p.casa = crio ? 'rancho' : casaPara(m.minuto, p.id, true); p.recuerdos = [{ que: 'duelo', minuto: Math.floor(murio) }]; p.aprecio = Math.max(40, p.aprecio); }
  }
  m.pareja = null;
  for (const q of m.personas) {
    if (sigue && deLaFamilia(m, q) && q.casa === 'rancho') continue;
    // A quien sigue lo conocen de nombre, por quien estuvo antes.
    q.conocio = -1;
    q.recuerdos = [];
    q.aprecio = sigue ? Math.round(q.aprecio * LEGADO.aprecio) : 0;
  }
  if (!sigue) return;
  Object.assign(m, { trato: sigue.trato, renombre: sigue.renombre, sabe: sigue.sabe, visto: sigue.visto, fama: sigue.fama });
  apuntar(m, `${m.nombre} sigue en el rancho.`);
}
function seguirComo(m: Mundo, yo: Mundo['yo'], genero: Genero): void { m.yo = Object.assign(yo, { genero }); }

/** Sigue alguien que no los conocía: la familia hace su vida por ahí, y se la puede encontrar. */
function quedanEnElPago(m: Mundo, p: Persona | null): void {
  for (const q of m.personas) if (q.casa === 'rancho' || q === p) {
    q.estado = 'libre';
    q.casa = casaPara(m.minuto, q.id + Math.floor(m.minuto), q.id % 3 !== 0);
  }
  const hijos = m.hijos;
  m.hijos = [];
  const van: number[] = [];
  for (const h of hijos) {
    if (!esAdulto(h.nacio, m.minuto) || h.estado === 'seFue' || m.personas.length >= GENTE.tope) { van.push(h.id); continue; }
    const mejor = SABERES.reduce((a, b) => (h.sabe[b] > h.sabe[a] ? b : a));
    const nueva: Persona = {
      id: h.id, nombre: h.nombre, genero: h.genero, aspecto: deGrande(h), nacio: h.nacio, caracter: CARACTERES[h.id % CARACTERES.length]!, plan: mejor === 'manos' ? 'taller' : mejor === 'palabra' ? 'pueblo' : mejor === 'caballo' ? 'suelta' : 'tierra',
      casa: casaPara(m.minuto, h.id * 7 + Math.floor(m.minuto), true), aprecio: 0, recuerdos: [], conocio: -1, estado: 'libre', murio: 0, pos: null, mirada: { vista: 'frente', espejo: false, paso: 0 }, padres: [...h.padres],
    };
    m.personas.push(nueva);
  }
  const semilla = m.semilla % 1_000_003;
  const [desde, mas] = LEGADO.edad as [number, number];
  m.yo = { id: Math.max(idNuevo(m), ...hijos.map((h) => h.id + 1)), nacio: Math.floor(m.minuto - (desde + deCelda(semilla, 7, 943) * mas) * ANIO), sabe: sinSaber(), padres: [] };
  for (const id of van) olvidar(m, id);
}

// ---------- El árbol ----------
export type Rama = { id: number; nombre: string; aspecto: Aspecto; parentesco: string; /** Años del almanaque. */ nacio: number; murio: number | null; causa: string; vida: string; /** Dónde vive o dónde quedó. */ donde: string; vive: boolean; vos: boolean; padres: number[] };
/** Se deduce de lo que lleva puesto, si no quedó anotado. null: no se sabe, y no se inventa. */
export const generoDe = (q: Pick<Ancestro, 'aspecto' | 'genero'>): Genero | null => q.genero ?? (q.aspecto.barba > 0 ? 'el' : q.aspecto.prenda === 3 ? 'ella' : null);
const segun = (g: Genero | null, ella: string, el: string, cual: string): string => (g === 'ella' ? ella : g === 'el' ? el : cual);

function parentesco(m: Mundo, id: number, padres: number[], g: Genero | null): string {
  const { yo } = m;
  if (id === yo.id) return 'vos';
  if (m.pareja?.persona === id) return 'tu pareja';
  if (padres.includes(yo.id)) return segun(g, 'tu hija', 'tu hijo', 'de tu sangre');
  if (yo.padres.includes(id)) return segun(g, 'tu madre', 'tu padre', 'quien te crió');
  if (padres.some((p) => yo.padres.includes(p))) return segun(g, 'tu hermana', 'tu hermano', 'se crió con vos');
  const deArriba = (q: number): number[] => m.arbol.find((a) => a.id === q)?.padres ?? padresDe(m.personas.find((a) => a.id === q) ?? ({} as Persona));
  if (yo.padres.some((p) => deArriba(p).includes(id))) return segun(g, 'tu abuela', 'tu abuelo', 'de tus abuelos');
  if (m.hijos.some((h) => h.padres.includes(yo.id) && h.padres.includes(id))) return segun(g, 'madre de tus hijos', 'padre de tus hijos', 'de tu familia');
  if (yo.padres.some((p) => padres.some((q) => deArriba(p).includes(q)))) return segun(g, 'tu tía', 'tu tío', 'de tu familia');
  if (m.arbol.some((q) => q.pareja === m.nombre && q.id === id)) return 'fue tu pareja';
  return m.arbol.some((q) => q.id === id) ? 'vivió antes en este rancho' : 'de la casa';
}
/** Todos los que fueron, del más viejo al más nuevo. Puro, para el panel. */
export function arbolDe(m: Mundo): Rama[] {
  const anio = (minuto: number): number => fechaDe(minuto).anio;
  const r: Rama[] = m.arbol.map((q) => ({ id: q.id, nombre: q.nombre, aspecto: q.aspecto, parentesco: parentesco(m, q.id, q.padres, generoDe(q)), nacio: anio(q.nacio), murio: anio(q.murio), causa: q.causa, vida: q.vida, donde: q.tumba ? dondeEstoy(m, q.tumba) : 'No se sabe dónde', vive: false, vos: false, padres: q.padres }));
  const vivo = (q: { id: number; nombre: string; aspecto: Aspecto; nacio: number; padres: number[] }, g: Genero | null, vida: string, donde: string): void => {
    if (!r.some((a) => a.id === q.id)) r.push({ id: q.id, nombre: q.nombre, aspecto: q.aspecto, parentesco: parentesco(m, q.id, q.padres, g), nacio: anio(q.nacio), murio: null, causa: '', vida, donde, vive: true, vos: q.id === m.yo.id, padres: q.padres });
  };
  // Muerto y sin decidir quién sigue: ya no vive, aunque todavía no esté en el árbol.
  vivo({ ...m.yo, nombre: m.nombre, aspecto: m.aspecto }, null, vidaDe(m), 'Tu pago');
  if (m.muerte) for (const q of r) if (q.vos) Object.assign(q, { vive: false, murio: anio(m.muerte.minuto), causa: CAUSAS_DICE[m.muerte.causa] });
  for (const p of m.personas) if (deLaFamilia(m, p)) vivo({ ...p, padres: padresDe(p) }, p.genero, m.pareja?.persona === p.id && m.pareja.casados ? 'Se casaron.' : '', p.casa === 'rancho' ? 'En el rancho' : `Por ${nombreDeCasa(p.casa)}`);
  for (const h of m.hijos) vivo(h, h.genero, mejorSaber(h.sabe).trim(), conVos(h) ? 'En el rancho' : { ciudad: 'En la ciudad', campo: 'Por el campo', armas: 'Con la gente de armas', familia: 'Con quien cuida de los chicos' }[h.rumbo] ?? 'Lejos');
  return r.sort((a, b) => a.nacio - b.nacio || a.id - b.id);
}

// ---------- Guardado ----------
const RUMBOS = ['', 'casa', 'ciudad', 'campo', 'armas', 'familia', 'lejos', 'fiebre', 'cuidado'] as const;
const HACE: Pareja['hace'][] = ['fuego', 'agua', 'cocina', 'huerta', 'duerme', 'salio', 'descansa'];
const CASAS_DEL_PAGO = ['pulperia', 'chacra', 'puesto', 'rancho'];
const VIEJISIMO = 120 * ANIO;
const frase = (v: unknown, tope: number): string => (typeof v === 'string' ? v.replace(/[<>\u0000-\u001f]/g, '').slice(0, tope) : '');
const sabeDe = (v: unknown): Record<Saber, number> => Object.fromEntries(SABERES.map((k) => [k, num(propio(v, k), 0, 100, 0)])) as Record<Saber, number>;
const generoGuardado = (v: unknown): Genero | null => (v === 'ella' || v === 'el' ? v : null);

/** Lee lo suyo de una partida guardada. Lo que no cierra (ids repetidos, padres que no existen, menores o parientes en pareja) se descarta. */
export function validarFamilia(dato: unknown, m: Mundo): void {
  const ahora = m.minuto;
  const usados = new Set<number>();
  const idDe = (d: unknown): number => { const id = entero(propio(d, 'id'), 1, 1e6, 0); return id && !usados.has(id) ? id : 0; };
  const padresDeDato = (d: unknown): number[] => [...new Set(lista(propio(d, 'padres'), 4).filter((q): q is number => entero(q, 1, 1e6, 0) > 0))];
  const nacioDe = (d: unknown, minimo: number): number | null => { const n = num(propio(d, 'nacio'), ahora - VIEJISIMO, ahora - minimo * ANIO, NaN); return Number.isNaN(n) ? null : n; };

  const dy = propio(dato, 'yo');
  const genero = generoGuardado(propio(dy, 'genero'));
  // Una partida de antes no lo trae: tenía 18 al empezar esa vida.
  m.yo = { id: idDe(dy) || 1, nacio: nacioDe(dy, EDADES.sigue) ?? Math.floor(m.vida.nacio) - EDADES.adulto * ANIO, sabe: sabeDe(propio(dy, 'sabe')), padres: padresDeDato(dy), ...(genero ? { genero } : {}) } as Mundo['yo'];
  usados.add(m.yo.id);

  m.arbol = [];
  for (const d of lista(propio(dato, 'arbol'), LEGADO.ancestros)) {
    const id = idDe(d);
    const nacio = num(propio(d, 'nacio'), -1e9, ahora, NaN);
    if (!id || Number.isNaN(nacio)) continue;
    usados.add(id);
    const g = generoGuardado(propio(d, 'genero'));
    const pareja = propio(d, 'pareja');
    const q: Ancestro & { genero?: Genero } = { id, nombre: nombreDe(propio(d, 'nombre')), aspecto: aspectoDe(propio(d, 'aspecto')), nacio, murio: num(propio(d, 'murio'), nacio, ahora, ahora), causa: frase(propio(d, 'causa'), 40), padres: padresDeDato(d),
      pareja: typeof pareja === 'string' && pareja ? nombreDe(pareja) : '', vida: frase(propio(d, 'vida'), 120), tumba: coordenada(propio(d, 'tumba')), ...(g ? { genero: g } : {}) };
    m.arbol.push(q);
  }

  m.personas = [];
  for (const d of lista(propio(dato, 'personas'), GENTE.tope)) {
    const id = idDe(d);
    const nacio = nacioDe(d, EDADES.adulto);
    const genero = generoGuardado(propio(d, 'genero'));
    const casa = propio(d, 'casa');
    // Los que murieron ya están en el árbol.
    if (!id || nacio === null || !genero || typeof casa !== 'string' || !(CASAS_DEL_PAGO.includes(casa) || elSitio(casa)) || propio(d, 'estado') === 'murio') continue;
    usados.add(id);
    const padres = padresDeDato(d);
    const q: Persona = {
      id, nombre: nombreDe(propio(d, 'nombre')), genero, aspecto: aspectoDe(propio(d, 'aspecto')), nacio, caracter: uno(propio(d, 'caracter'), CARACTERES, 'calma'), plan: uno(propio(d, 'plan'), PLANES, 'tierra'), casa,
      aprecio: num(propio(d, 'aprecio'), -100, 100, 0),
      recuerdos: lista(propio(d, 'recuerdos'), GENTE.recuerdos).flatMap((r): Vivido[] => {
        const que = propio(r, 'que') as Vivido['que'];
        const luego = que === 'promesa' || que === 'ayuda' ? 7 * MINUTOS_DIA : 0;
        const minuto = num(propio(r, 'minuto'), 0, ahora + luego, -1);
        return VIVIDOS.includes(que) && minuto >= 0 ? [{ que, minuto }] : [];
      }),
      conocio: num(propio(d, 'conocio'), 0, ahora, -1), estado: uno(propio(d, 'estado'), ['libre', 'comprometida', 'conmigo', 'seFue'] as const, 'libre'), murio: 0,
      pos: coordenada(propio(d, 'pos')), mirada: mirada(propio(d, 'mirada')), ...(padres.length ? { padres } : {}),
    };
    m.personas.push(q);
  }

  m.hijos = [];
  let sigue = false;
  for (const d of lista(propio(dato, 'hijos'), HIJOS.tope)) {
    const id = idDe(d);
    const nacio = nacioDe(d, 0);
    const genero = generoGuardado(propio(d, 'genero'));
    if (!id || nacio === null || !genero || propio(d, 'estado') === 'murio') continue;
    usados.add(id);
    let estado = uno(propio(d, 'estado'), ['casa', 'sigue', 'seFue'] as const, 'casa');
    // De a uno por vez, y nunca antes de los ocho.
    if (estado === 'sigue' && (sigue || ahora - nacio < EDADES.acompana * ANIO)) estado = 'casa';
    sigue ||= estado === 'sigue';
    m.hijos.push({ id, nombre: nombreDe(propio(d, 'nombre')), genero, aspecto: aspectoDe(propio(d, 'aspecto')), nacio, origen: uno(propio(d, 'origen'), ['sangre', 'crianza'] as const, 'sangre'), padres: padresDeDato(d),
      sabe: sabeDe(propio(d, 'sabe')), carino: num(propio(d, 'carino'), 0, 100, 40), estado, rumbo: uno(propio(d, 'rumbo'), RUMBOS, ''), murio: 0, pos: estado === 'seFue' ? null : coordenada(propio(d, 'pos')), mirada: mirada(propio(d, 'mirada')) });
  }

  // Un padre tiene que existir y haber nacido antes: así tampoco hay vueltas en el árbol.
  const nacidos = new Map([m.yo, ...m.arbol, ...m.personas, ...m.hijos].map((q) => [q.id, q.nacio]));
  for (const q of [m.yo, ...m.arbol, ...m.personas, ...m.hijos]) if (q.padres) q.padres = q.padres.filter((p) => (nacidos.get(p) ?? Infinity) < q.nacio);
  for (const q of m.personas) if (q.padres && !q.padres.length) delete q.padres;

  const dp = propio(dato, 'pareja');
  const suya = m.personas.find((p) => p.id === propio(dp, 'persona') && p.estado === 'conmigo');
  m.pareja = null;
  if (suya && puedenSerPareja(m, suya)) {
    const de = propio(dp, 'embarazo');
    const desde = num(propio(de, 'desde'), ahora - EMBARAZO.dura - MINUTOS_DIA, ahora, NaN);
    const lleva = propio(de, 'lleva');
    m.pareja = { persona: suya.id, desde: num(propio(dp, 'desde'), 0, ahora, ahora), casados: bool(propio(dp, 'casados')), visto: num(propio(dp, 'visto'), 0, ahora, ahora),
      embarazo: !Number.isNaN(desde) && (lleva === 'vos' || lleva === 'pareja') ? { desde, lleva, partera: bool(propio(de, 'partera')) } : null, hace: uno(propio(dp, 'hace'), HACE, 'descansa') };
  }
  for (const p of m.personas) {
    if (p.id === m.pareja?.persona) continue;
    if (p.estado === 'conmigo') p.estado = 'libre';
    // En el rancho viven la pareja y los mayores que quedaron de otra vida: nadie suelto.
    if (p.casa === 'rancho' && p.estado !== 'comprometida') { p.casa = 'pulperia'; p.pos = null; }
  }

  const dc = propio(dato, 'cura');
  m.cura = { paso: num(propio(dc, 'paso'), 0, ahora, 0), esta: bool(propio(dc, 'esta')) };
  // Una partida de antes de la etapa 5 recibe a su gente al abrirse.
  if (!Array.isArray(propio(dato, 'personas'))) sembrar(m);
}
