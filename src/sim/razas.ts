/**
 * Pieza «razas» del epílogo: las vacas mejoradas. Contrato en docs/etapa-10.md.
 * Mestizar lo tuyo, la seca que la fina no aguanta, descornar después de la yerra y el rumor que se cumple.
 * Lo que no necesita el Mundo entero (cuadros, precios, el ganado de las zonas) está en razas-zona.ts.
 */
import { azar as deCelda } from '../arte/lienzo.ts';
import { cartel } from './avisos.ts';
import { turna } from './charla-oficios.ts';
import { DESCORNADA, NOMBRE_RAZA, rumorHeredado, rumorPropio } from './charla-razas.ts';
import { DE_LEJOS } from './ganado.ts';
import { coordenada, entero, limpiarNombre, lista, num, propio } from './guardado.ts';
import { dist, hayAgua } from './lugares.ts';
import { VACAS_INICIALES, type Punto } from './mapa.ts';
import { RADIO, RENOMBRE, TOPES } from './numeros.ts';
import { CORRAL } from './numeros-faenas.ts';
import { CRIA, DESCORNE, DESCUIDO, DURO, PRECIO_SERVICIO, PRECIO_TORITO } from './numeros-razas.ts';
import { claveDe, esFina, sinCuernos, torosEn } from './razas-zona.ts';
import { elSitio } from './sitios.ts';
import { MINUTOS_DIA, azar, fecha } from './tiempo.ts';
import type { AccionCampana, Figurante, PedidoCampana, Utileria } from './tipos-campana.ts';
import { FINAS, type Fina, type Raza, type Razas } from './tipos-razas.ts';
import type { Forastero, Mundo, Orden, Pedido, Vaca } from './tipos.ts';
import { choqueVaca, elHogar, lugarLibre } from './vivo.ts';

export { valorPorRaza } from './razas-zona.ts';

// Las del molde van como function: campana.ts las anota en sus tablas apenas carga, a veces antes que este archivo.
export function razasNuevo(): { razas: Razas } {
  return { razas: { version: 1, crias: [], torito: null, sirve: 0, oyo: null, contado: false, brasero: null, dia: 0 } };
}

const viva = (v: Vaca): boolean => v.estado !== 'muerta' && v.estado !== 'osamenta';
const tuyas = (m: Mundo): Vaca[] => m.vacas.filter((v) => v.mia && viva(v));
/** Las que se pueden preñar: tuyas, grandes, sin cría en camino y que no sean ya de pura sangre. */
export const servibles = (m: Mundo): Vaca[] =>
  tuyas(m).filter((v) => v.ternera === undefined && v.id !== m.razas.torito && !esFina(claveDe(v)) && !m.razas.crias.some((c) => c.madre === v.id));
/** Entran en el guardado las del pago y hasta este número de las demás. */
const TOPE_DE_LEJOS = TOPES.vacas - VACAS_INICIALES.length;
export const hayLugarParaCriar = (m: Mundo): boolean => tuyas(m).filter((v) => v.id >= DE_LEJOS).length + m.razas.crias.length < TOPE_DE_LEJOS;

/** Con la cruza repetida del mismo toro la sangre termina por imponerse. */
export const cruzaDe = (madre: Vaca, toro: Fina): Raza => (madre.raza === `mestiza-${toro}` ? toro : `mestiza-${toro}`);
const servir = (m: Mundo, madre: Vaca, toro: Fina): void => void m.razas.crias.push({ madre: madre.id, toro, nace: Math.floor(m.minuto) + CRIA.prenez });

/** Portera abierta: puede que el toro del vecino haya andado por tu campo. */
export function servicioPorDescuido(m: Mundo, donde: Punto): boolean {
  const toros = torosEn(donde, fecha(m).anio);
  if (!toros.length || !hayLugarParaCriar(m)) return false;
  const madre = servibles(m).find((v) => dist(v.casa ?? v.pos, donde) <= DESCUIDO.cerca);
  if (!madre || azar(m) >= DESCUIDO.suerte) return false;
  servir(m, madre, toros[Math.floor(azar(m) * toros.length)]!);
  cartel(m, 'Con la portera abierta se cruzó un toro del vecino. En unos meses se va a saber.');
  return true;
}

// ---------- El toro ajeno y el torito propio ----------
/** El estanciero o el puestero de una estancia, si es que ya le llegó la sangre nueva. */
export function vendedor(m: Mundo, quien: string): { g: Forastero; toros: Fina[] } | null {
  const g = m.gente.find((q) => q.quien === quien);
  if (!g || (g.oficio !== 'estanciera' && g.oficio !== 'puestero')) return null;
  const s = elSitio(g.sitio);
  if (s?.clase !== 'estancia') return null;
  const toros = torosEn(s.pos, fecha(m).anio);
  return toros.length ? { g, toros } : null;
}

/** Por qué no se puede, o ''. */
export function porQueNo(m: Mundo, quien: string, que: 'servicio' | 'torito'): string {
  const v = vendedor(m, quien);
  if (!v) return 'Acá no hay toros de esos.';
  if ((m.renombre[v.g.sitio] ?? 0) <= RENOMBRE.niega) return turna(m, v.g.quien, ['«A usted no le vendo ni la sombra del toro.»', '«Mis animales no van a cualquier campo. Al suyo, no.»']);
  if (!m.marca) return turna(m, v.g.quien, ['«Primero póngale marca a lo suyo.»', '«¿Sin marca? Mañana me discuten de quién es la cría.»']);
  if (que === 'servicio' && !servibles(m).length) return '«¿Y la vaca? Con su marca, grande y sin preñar.»';
  if (que === 'torito' && m.razas.torito !== null) return turna(m, v.g.quien, ['«Ya se llevó uno. Con un toro le sobra.»', '«Dos toros en un campo son un toro y un problema.»']);
  if (!hayLugarParaCriar(m)) return '«Más hacienda no le entra en el campo.»';
  if (m.jugador.plata < (que === 'servicio' ? PRECIO_SERVICIO : PRECIO_TORITO)) return 'No te alcanza la plata.';
  return '';
}

/** Saca del campo una de zona si ya no entra ninguna. false: no hay de dónde. */
function hacerLugar(m: Mundo): boolean {
  if (m.vacas.length < TOPES.vacas) return true;
  const sobra = m.vacas.findIndex((v) => v.id < 0 && !v.mia && v.estado === 'suelta');
  if (sobra < 0) return false;
  m.vacas.splice(sobra, 1);
  return true;
}

function sumar(m: Mundo, junto: Punto, mas: Partial<Vaca>): Vaca {
  const pos = lugarLibre({ x: Math.round(junto.x) + 18, y: Math.round(junto.y) + 6 }, choqueVaca(m));
  const v: Vaca = { id: DE_LEJOS + m.serie++, variante: 0, pos, espejo: false, paso: 0, estado: 'suelta', conDueno: false, faena: 0, cortes: 0, desde: 0, mia: true, casa: { ...pos }, ...mas };
  m.vacas.push(v);
  return v;
}

/** Dónde se deja lo que te arrean: con tus vacas, en tu rancho o donde estés. */
const tuCampo = (m: Mundo): Punto => {
  const v = servibles(m)[0] ?? tuyas(m)[0];
  return v ? (v.casa ?? v.pos) : (elHogar(m)?.pos ?? m.jugador.pos);
};

function comprar(m: Mundo, que: 'servicio' | 'torito', toro: Fina, quien: string): boolean {
  const v = vendedor(m, quien);
  if (!v || !v.toros.includes(toro) || dist(v.g.pos, m.jugador.pos) > RADIO.trato) { cartel(m, 'Arrimate, que así no se trata.'); return false; }
  const no = porQueNo(m, quien, que);
  if (no) { cartel(m, no); return false; }
  if (que === 'servicio') {
    m.jugador.plata -= PRECIO_SERVICIO;
    servir(m, servibles(m)[0]!, toro);
    cartel(m, '«El peón le lleva el toro. En nueve meses me cuenta.»');
    return true;
  }
  const donde = tuCampo(m);
  if (!hacerLugar(m)) { cartel(m, '«Hoy no hay por dónde arrearlo. Vuelva otro día.»'); return false; }
  m.jugador.plata -= PRECIO_TORITO;
  m.razas.torito = sumar(m, donde, { raza: toro }).id;
  m.razas.sirve = Math.floor(m.minuto) + CRIA.torito;
  cartel(m, `Compraste un torito ${NOMBRE_RAZA[toro]}. Te lo arrean hasta tu campo.`);
  return true;
}

function parir(m: Mundo): void {
  const r = m.razas;
  for (let i = r.crias.length - 1; i >= 0; i--) {
    const c = r.crias[i]!;
    if (m.minuto < c.nace) continue;
    const madre = m.vacas.find((v) => v.id === c.madre);
    if (!madre?.mia || !viva(madre)) { r.crias.splice(i, 1); continue; }
    // Sin lugar, se espera: ya va a haber.
    if (!hacerLugar(m)) continue;
    r.crias.splice(i, 1);
    const raza = cruzaDe(madre, c.toro);
    sumar(m, madre.casa ?? madre.pos, { raza, variante: madre.variante, ternera: Math.floor(m.minuto) });
    cartel(m, `Nació una ternera ${NOMBRE_RAZA[raza]} con tu marca. Salió a los dos.`);
  }
}

function correrTorito(m: Mundo): void {
  const r = m.razas;
  if (r.torito === null) return;
  const t = m.vacas.find((v) => v.id === r.torito);
  if (!t?.mia || !viva(t)) { r.torito = null; return; }
  if (m.minuto < r.sirve) return;
  r.sirve = Math.floor(m.minuto) + CRIA.torito;
  const madre = hayLugarParaCriar(m) ? servibles(m).find((v) => dist(v.casa ?? v.pos, t.casa ?? t.pos) <= DESCUIDO.cerca) : undefined;
  if (madre && esFina(claveDe(t))) servir(m, madre, t.raza as Fina);
}

// ---------- La seca y el invierno ----------
/** La estación mala de ese año: las secas son las mismas en toda partida (la semilla del Mundo cambia con cada tirada). null: no toca. */
export function tiempoDuro(m: Mundo): 'seca' | 'invierno' | null {
  const { estacion, anio, mes } = fecha(m);
  if (estacion !== 'verano' && estacion !== 'invierno') return null;
  // El verano va de diciembre a febrero: cuenta para el año en que termina.
  const k = mes === 11 ? anio + 1 : anio;
  const [chance, sal, que] = estacion === 'verano' ? [DURO.seca, 1, 'seca'] as const : [DURO.invierno, 2, 'invierno'] as const;
  return deCelda(k, sal, 1873) < chance ? que : null;
}
const AMPARO: readonly Punto[] = [{ x: 0, y: 0 }, { x: 110, y: 0 }, { x: -110, y: 0 }, { x: 0, y: 90 }, { x: 0, y: -90 }];
/** Con aguada o corral cerca de donde pasta. */
export function amparada(m: Mundo, v: Vaca): boolean {
  const p = v.casa ?? v.pos;
  return m.obras.some((o) => o.clase === 'corral' && o.avance >= 1 && dist(o.pos, p) <= DURO.corral) || AMPARO.some((d) => hayAgua(m, { x: p.x + d.x, y: p.y + d.y }));
}

function mirarElTiempo(m: Mundo): void {
  const duro = tiempoDuro(m);
  const nombre = duro === 'seca' ? 'La seca' : 'El invierno';
  let flacas = 0;
  for (const v of tuyas(m)) {
    if (!duro || amparada(m, v)) { delete v.flaca; continue; }
    // La criolla y la cruza se las arreglan.
    if (!esFina(claveDe(v)) || v.estado !== 'suelta') continue;
    if (!v.flaca) { v.flaca = true; flacas++; continue; }
    if (azar(m) >= DURO.muere) continue;
    v.estado = 'muerta';
    v.desde = Math.floor(m.minuto);
    v.faena = 0;
    cartel(m, `${nombre} se llevó a tu ${NOMBRE_RAZA[claveDe(v)]}. La criolla ni se enteró.`);
  }
  if (flacas) cartel(m, `${nombre} aprieta: ${flacas === 1 ? 'una fina tuya se está quedando' : `${flacas} finas tuyas se están quedando`} en los huesos. Aguada o corral cerca, o se muere.`);
}

// ---------- Descornar ----------
export const descornables = (m: Mundo): Vaca[] => tuyas(m).filter((v) => v.ternera !== undefined && !sinCuernos(v));
/** El hierro de la yerra, todavía caliente. */
function brasero(m: Mundo): Razas['brasero'] {
  const b = m.razas.brasero;
  return b && !m.faena && m.minuto < b.hasta && fecha(m).anio >= DESCORNE.anio && descornables(m).length ? b : null;
}
export const juntoAlBrasero = (m: Mundo): boolean => {
  const b = brasero(m);
  return !!b && dist(b, m.jugador.pos) <= DESCORNE.radio;
};

function descornar(m: Mundo, id: number): boolean {
  const v = descornables(m).find((q) => q.id === id);
  if (!v || !juntoAlBrasero(m)) { cartel(m, 'Sin hierro caliente y sin ternera no hay qué hacer.'); return false; }
  v.mocha = true;
  cartel(m, DESCORNADA);
  return true;
}

// ---------- El rumor ----------
function escuchar(m: Mundo): void {
  const r = m.razas;
  if (!r.oyo) {
    if (m.sabidos.includes('paisano-vacas') && fecha(m).anio >= 1820) r.oyo = { id: m.yo.id, nombre: m.nombre };
    return;
  }
  if (r.contado || fecha(m).anio < 1860) return;
  const { pos } = m.jugador;
  if (!m.vacas.some((v) => v.raza && viva(v) && Math.abs(v.pos.x - pos.x) < 200 && Math.abs(v.pos.y - pos.y) < 140)) return;
  r.contado = true;
  cartel(m, r.oyo.id === m.yo.id ? rumorPropio : rumorHeredado(r.oyo.nombre));
}

// ---------- El molde ----------
/** Lo que ofrece el botón, a pie o a caballo. */
export function accionRazas(m: Mundo): AccionCampana | null {
  return juntoAlBrasero(m) ? { tipo: 'verCampana', de: 'razas', vista: 'descorne', rotulo: 'Descornar una ternera' } : null;
}
/** Con la gesta a la vista, cada cuadro: nueva es el toque recién hecho. true: las manos están ocupadas y no se anda. */
export function gestarRazas(_m: Mundo, _orden: Orden, _nueva: boolean, _dt: number): boolean { return false; }

/** Quién está en una yerra ahora: al terminar se avisa del hierro. */
const enYerra = new WeakMap<Mundo, boolean>();
export function moverRazas(m: Mundo, _dt: number): void {
  escuchar(m);
  const f = m.faena;
  if (f?.clase === 'yerra') {
    if (fecha(m).anio < DESCORNE.anio) return;
    enYerra.set(m, true);
    m.razas.brasero = { x: f.pos.x - CORRAL.ancho + 16, y: f.pos.y + 4, hasta: Math.floor(m.minuto) + DESCORNE.brasero };
  } else if (enYerra.get(m)) {
    enYerra.set(m, false);
    if (descornables(m).length) cartel(m, 'El hierro sigue caliente. Si querés descornar una ternera tuya, arrimate al brasero.');
  }
}

export function correrRazas(m: Mundo, _antes: number): void {
  const r = m.razas;
  if (r.crias.length) parir(m);
  const dia = Math.floor(m.minuto / MINUTOS_DIA);
  if (dia === r.dia) return;
  r.dia = dia;
  for (const v of m.vacas) if (v.ternera !== undefined && m.minuto - v.ternera >= CRIA.ternera) delete v.ternera;
  correrTorito(m);
  mirarElTiempo(m);
}

/** que: 'servicio:durham', 'torito:angus' (dato: con quién) o 'descornar' (dato: id de la ternera). */
export function pedidoRazas(m: Mundo, p: PedidoCampana): boolean {
  if (p.que === 'descornar') return typeof p.dato === 'number' && descornar(m, p.dato);
  const [que, raza] = p.que.split(':');
  const toro = FINAS.find((q) => q === raza);
  return (que === 'servicio' || que === 'torito') && !!toro && typeof p.dato === 'string' && comprar(m, que, toro, p.dato);
}
export function trasRazas(m: Mundo, p: Pedido, pasar: (m: Mundo, minutos: number) => void): void {
  if (p.tipo === 'campana' && p.de === 'razas' && p.que === 'descornar') pasar(m, DESCORNE.minutos);
}

/** Las vacas siguen en el pago; el rumor solo pasa a quien es de la familia. */
export function heredarRazas(m: Mundo, sigue: boolean): void {
  const antes = m.razas;
  m.razas = { ...razasNuevo().razas, crias: antes.crias.filter((c) => m.vacas.some((v) => v.id === c.madre)), torito: m.vacas.some((v) => v.id === antes.torito) ? antes.torito : null, sirve: antes.sirve, oyo: sigue ? antes.oyo : null, contado: antes.contado };
  enYerra.delete(m);
}

export function validarRazas(dato: unknown, m: Mundo): void {
  const d = propio(dato, 'razas');
  const r = razasNuevo().razas;
  for (const c of lista(propio(d, 'crias'), TOPES.vacas)) {
    const madre = entero(propio(c, 'madre'), 0, 1e9, -1);
    const toro = FINAS.find((q) => q === propio(c, 'toro'));
    const nace = num(propio(c, 'nace'), 0, m.minuto + CRIA.prenez, -1);
    if (toro && nace >= 0 && m.vacas.some((v) => v.id === madre && v.mia) && !r.crias.some((q) => q.madre === madre)) r.crias.push({ madre, toro, nace });
  }
  const torito = propio(d, 'torito');
  r.torito = m.vacas.some((v) => v.id === torito && v.mia && v.raza !== undefined && esFina(v.raza)) ? (torito as number) : null;
  r.sirve = num(propio(d, 'sirve'), 0, m.minuto + CRIA.torito, 0);
  const oyo = propio(d, 'oyo');
  const id = entero(propio(oyo, 'id'), 0, 1e9, -1);
  const nombre = propio(oyo, 'nombre');
  if (id >= 0 && typeof nombre === 'string' && limpiarNombre(nombre)) r.oyo = { id, nombre: limpiarNombre(nombre) };
  r.contado = propio(d, 'contado') === true;
  const b = propio(d, 'brasero');
  const pos = coordenada(b);
  const hasta = num(propio(b, 'hasta'), 0, m.minuto + DESCORNE.brasero, -1);
  if (pos && hasta >= 0) r.brasero = { x: pos.x, y: pos.y, hasta };
  r.dia = entero(propio(d, 'dia'), 0, Math.floor(m.minuto / MINUTOS_DIA), 0);
  m.razas = r;
}

/** Lo que hay que dibujar cerca de quien juega. */
export function figurantesRazas(_m: Mundo): readonly Figurante[] { return []; }
export function utileriaRazas(m: Mundo): readonly Utileria[] {
  const b = brasero(m);
  return b ? [{ id: 'razas-brasero', cuadro: 'brasero-yerra', pos: { x: b.x, y: b.y }, espejo: false }] : [];
}
