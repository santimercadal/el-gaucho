/** La mesa de la pulpería: junta un juego con el mundo. Quién se sienta, qué se apuesta, el reloj, y quién paga. */
import { cartel, reales } from './avisos.ts';
import { aQuienConga, congaNueva, jugarConga, reglasConga, validarConga } from './conga.ts';
import { decideConga } from './conga-rival.ts';
import { montado } from './caballos.ts';
import { anotarQueDebe, apuro, credito, deber, deudaDeJuego, valeEnPago } from './deudas.ts';
import { bolsa, entero, lista, propio, uno } from './guardado.ts';
import { aprendeVos, puede } from './destrezas.ts';
import { DESTREZA } from './numeros-gente.ts';
import { dist } from './lugares.ts';
import { PRECIOS, TOPES } from './numeros.ts';
import { FIADO, MESA } from './numeros-pulperia.ts';
import { MESAS, conocido, elParroquiano, mesaCerca, presentes, quererMas } from './parroquia.ts';
import { aQuienTaba, decideTaba, jugarTaba, tabaNueva, validarTaba } from './taba.ts';
import { azar } from './tiempo.ts';
import { malPulso } from './tragos.ts';
import { ARTICULOS, type AccionPosible, type Apuesta, type Articulo, type Bulto, type Caballo, type Mesa, type Mundo, type Pedido } from './tipos.ts';
import type { Gesto, JugadaConga, JugadaTaba, JugadaTruco, SucesoConga, SucesoTaba, SucesoTruco } from './tipos-juegos.ts';
import { aQuien, jugarTruco, trucoNuevo, validarTruco } from './truco.ts';
import { decideTruco } from './truco-rival.ts';
import { seSabe } from './voces.ts';

/** Lo que la pantalla muestra de a uno, en orden. */
export type SucesoMesa = { de: 'truco'; que: SucesoTruco } | { de: 'conga'; que: SucesoConga } | { de: 'taba'; que: SucesoTaba }
  | { de: 'mesa'; que: { tipo: 'habla'; silla: number; frase: string; gesto: Gesto | null } | { tipo: 'paga'; cuanto: number } };
const colas = new WeakMap<Mundo, SucesoMesa[]>();
export function sucesosMesa(m: Mundo): SucesoMesa[] {
  let c = colas.get(m);
  if (!c) colas.set(m, (c = []));
  return c;
}
const relojes = new WeakMap<Mundo, number>();
const correr = (m: Mundo, minutos: number): void => { relojes.set(m, (relojes.get(m) ?? 0) + minutos); };
/** Los minutos que llevó lo último que se jugó. Se piden una sola vez. */
export function minutosDeMesa(m: Mundo): number { const t = relojes.get(m) ?? 0; relojes.delete(m); return t; }

const no = (m: Mundo, texto: string): false => { cartel(m, texto); return false; };
/** A quién le toca: 0 es quien juega, -1 nadie. */
export const turnoDe = (q: Mesa): number => (q.fin ? -1 : q.juego === 'truco' ? aQuien(q.partida) : q.juego === 'conga' ? aQuienConga(q.partida) : aQuienTaba(q.partida));
/** Cuánto se disimula: lo que se aprendió, menos lo tomado. */
export const cara = (m: Mundo): number => Math.max(0, Math.min(1, 0.3 + (m.yo.sabe.palabra + m.yo.sabe['mañas']) / 300 + (puede(m, 'caraDePiedra') ? DESTREZA.cara : 0) - 0.4 * malPulso(m)));

export function accionMesa(m: Mundo): AccionPosible | null {
  if (montado(m)) return null;
  const q = mesaCerca(m, MESA.radio);
  return q && presentes(m, q.id).length ? { tipo: 'verMesa', lugar: q.id } : null;
}
/** Debe de juego y ya se le pasó la hora, o dijo que no paga. */
export const noPagaElJuego = (m: Mundo): boolean => m.deudas.some((d) => d.clase === 'juego' && apuro(m, d) > 0 && seSabe(m, d));
/** Lo que vale una cosa arriba de la mesa, por unidad: lo que daría un pulpero, o la mitad de lo que la cobra. */
export const valeEnMesa = (b: Pick<Bulto, 'articulo' | 'calidad'>): number =>
  valeEnPago(b.articulo, b.calidad) || Math.floor(((PRECIOS.venta as Partial<Record<Articulo, number>>)[b.articulo] ?? 0) / 2);
const tuyo = (m: Mundo, id: number): Caballo | undefined => m.caballos.find((c) => c.id === id && c.dueno === 'mio' && !c.robado && c.estado !== 'enlazado');
export const ponchoPuesto = (m: Mundo): boolean => m.aspecto.prenda === 0 && m.jugador.ropa.torso.donde === 'puesta';
/** La bolsa sin esas cosas, o null si no están todas. */
function bolsaSin(m: Mundo, cosas: readonly Bulto[]): Bulto[] | null {
  const queda = m.jugador.bolsa.map((b) => ({ ...b }));
  for (const c of cosas) {
    const b = queda.find((q) => q.articulo === c.articulo && q.nacio === c.nacio && q.calidad === c.calidad && q.cantidad >= c.cantidad);
    if (!b || !Number.isInteger(c.cantidad) || c.cantidad < 1) return null;
    b.cantidad -= c.cantidad;
  }
  return queda.filter((b) => b.cantidad > 0);
}
const sumaLote = (a: Extract<Apuesta, { clase: 'lote' }>): number =>
  a.plata + a.palabra + a.cosas.reduce((s, b) => s + valeEnMesa(b) * b.cantidad, 0) + (a.caballo ? FIADO.caballo : 0) + (a.poncho ? MESA.poncho : 0);
function valeLote(m: Mundo, a: Extract<Apuesta, { clase: 'lote' }>, con: readonly string[]): number {
  if (!Array.isArray(a.cosas) || ![a.plata, a.palabra].every((n) => Number.isInteger(n) && n >= 0)) return 0;
  if (a.plata > m.jugador.plata || (a.palabra > 0 && !valeApuesta(m, { clase: 'palabra', cuanto: a.palabra }, con))) return 0;
  if ((a.caballo && !tuyo(m, a.caballo)) || (a.poncho && !ponchoPuesto(m))) return 0;
  return a.cosas.every((b) => valeEnMesa(b) > 0) && bolsaSin(m, a.cosas) ? sumaLote(a) : 0;
}
/** Por qué ese no se sienta, o null si acepta. */
export function seNiega(m: Mundo, id: string, vale: number): string | null {
  if (m.deudas.some((d) => d.con === id)) return 'Primero lo que le debés.';
  if (noPagaElJuego(m)) return 'Con deudas de juego sin pagar no se sienta nadie.';
  const c = conocido(m, id);
  if (c.aprecio < MESA.aprecio) return 'Con vos no quiere saber nada.';
  if (m.deben.some((d) => d.quien === id)) return 'Todavía te debe de la otra vez.';
  return vale > Math.max(2, c.plata * MESA.estira) ? 'Es mucho para lo que trae hoy.' : null;
}
/** Lo que vale una apuesta hoy, o 0 si no se puede hacer. */
export function valeApuesta(m: Mundo, a: Apuesta, con: readonly string[]): number {
  if (a.clase === 'plata') return Number.isInteger(a.cuanto) && a.cuanto > 0 && a.cuanto <= m.jugador.plata ? a.cuanto : 0;
  if (a.clase === 'palabra') return Number.isInteger(a.cuanto) && a.cuanto > 0 && con.length > 0 && con.every((id) => credito(m, id) >= a.cuanto) ? a.cuanto : 0;
  if (a.clase === 'caballo') return tuyo(m, a.caballo) ? FIADO.caballo : 0;
  if (a.clase === 'lote') return valeLote(m, a, con);
  if (a.clase !== 'bulto') return 0;
  const b = m.jugador.bolsa.find((q) => q.articulo === a.articulo && q.cantidad >= a.cantidad);
  return b && Number.isInteger(a.cantidad) && a.cantidad > 0 ? valeEnPago(b.articulo, b.calidad) * a.cantidad : 0;
}
export function sentarse(m: Mundo, p: Extract<Pedido, { tipo: 'sentarse' }>): boolean {
  const donde = mesaCerca(m, MESA.radio + 8);
  if (!donde || (m.mesa && !m.mesa.fin) || m.pinas || montado(m)) return false;
  m.mesa = null;
  const estan = presentes(m, donde.id).map((q) => q.quien.id);
  const con = Array.isArray(p.con) ? p.con : [];
  if (new Set(con).size !== con.length || !con.every((id) => estan.includes(id))) return no(m, 'Alguno ya se fue.');
  const n = con.length + 1;
  if (p.juego === 'truco' ? n !== 2 && n !== 4 && n !== 6 : n < 2 || n > 4) return false;
  if (p.juego === 'taba' && p.apuesta.clase !== 'plata') return no(m, 'A la taba se juega con la plata en el suelo.');
  const vale = valeApuesta(m, p.apuesta, con);
  if (!vale) return no(m, 'Eso no lo podés apostar.');
  for (const id of con) { const por = seNiega(m, id, vale); if (por) return no(m, `${elParroquiano(id)!.nombre}: ${por.charAt(0).toLowerCase()}${por.slice(1)}`); }
  // La plata y las cosas quedan arriba de la mesa. El caballo y la palabra se cobran al final.
  const a = p.apuesta;
  if (p.juego !== 'taba') {
    if (a.clase === 'plata') m.jugador.plata -= vale;
    else if (a.clase === 'bulto') {
      const i = m.jugador.bolsa.findIndex((q) => q.articulo === a.articulo && q.cantidad >= a.cantidad);
      const b = m.jugador.bolsa[i]!;
      if ((b.cantidad -= a.cantidad) <= 0) m.jugador.bolsa.splice(i, 1);
    }
  }
  if (a.clase === 'lote') { m.jugador.plata -= a.plata; m.jugador.bolsa = bolsaSin(m, a.cosas)!; }
  const semilla = Math.floor(azar(m) * 0xffffffff);
  const comun = { lugar: donde.id, sillas: ['', ...con], apuesta: { ...a, cuanto: vale }, vale, pozo: 0, fin: null };
  if (p.juego === 'truco') m.mesa = { ...comun, juego: 'truco', partida: trucoNuevo({ sillas: n as 2 | 4 | 6, hasta: p.hasta === 40 ? 40 : 30, semilla, cara: cara(m) }) };
  else if (p.juego === 'conga') m.mesa = { ...comun, juego: 'conga', partida: congaNueva({ sillas: n as 2 | 3 | 4, semilla, ...reglasConga(donde.id) }) };
  else {
    const duena = con.findIndex((id) => elParroquiano(id)!.manera.trampa > 0.3) + 1;
    m.mesa = { ...comun, juego: 'taba', partida: tabaNueva({ sillas: n as 2 | 3 | 4, semilla, cargada: duena > 0, duena: duena || -1 }) };
  }
  sucesosMesa(m).length = 0;
  // La primera mano también se lleva su rato; las que siguen, cuando se reparten.
  if (p.juego !== 'taba') correr(m, MESA.minutos[p.juego]);
  return true;
}

/** Pagar algo que se perdió fuera de lo apostado: con plata y, si no alcanza, queda debiendo. */
function perderPlata(m: Mundo, con: string, cuanto: number): void {
  const van = Math.min(m.jugador.plata, cuanto);
  m.jugador.plata -= van;
  conocido(m, con).plata += van;
  if (van < cuanto) { deber(m, con, cuanto - van, 'juego'); cartel(m, `Quedaste debiendo ${reales(cuanto - van)}. La deuda de juego es la peor.`); }
}
function ganarDe(m: Mundo, id: string, cuanto: number): number {
  // Directo de su tirador: lo que ya te debía de antes se sigue debiendo.
  const c = conocido(m, id);
  const van = Math.min(c.plata, cuanto, TOPES.plata - m.jugador.plata);
  c.plata -= van;
  m.jugador.plata += van;
  if (van < cuanto) { anotarQueDebe(m, id, cuanto - van); cartel(m, `${elParroquiano(id)!.nombre} no tiene todo: te queda debiendo ${cuanto - van}.`); }
  return van;
}
function quedarDebiendo(m: Mundo, con: string, cuanto: number): void {
  deber(m, con, cuanto, 'juego');
  cartel(m, `Le quedás debiendo ${reales(cuanto)} a ${elParroquiano(con)!.nombre}.`);
}
function entregarCaballo(m: Mundo, con: string, id: number): void {
  const c = m.caballos.find((x) => x.id === id && x.dueno === 'mio');
  if (!c) { deber(m, con, FIADO.caballo, 'juego'); return; }
  m.caballos = m.caballos.filter((x) => x !== c);
  cartel(m, `${elParroquiano(con)!.nombre} se llevó ${c.nombre ? 'a ' + c.nombre : 'el caballo'}.`);
}
/** Vuelve a la bolsa tal como salió; si ya no entra, en plata. */
function guardarBulto(m: Mundo, b: Bulto): void {
  const { bolsa } = m.jugador;
  const igual = bolsa.find((q) => q.articulo === b.articulo && q.nacio === b.nacio && q.calidad === b.calidad && q.cantidad + b.cantidad <= TOPES.cantidad);
  if (igual) igual.cantidad += b.cantidad;
  else if (bolsa.length < TOPES.bultos) bolsa.push({ ...b });
  else m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + valeEnMesa(b) * b.cantidad);
}
/** Se terminó: vuelve lo apostado con lo ganado, o se lo llevan. */
function liquidar(m: Mundo, gano: boolean): void {
  const q = m.mesa!;
  if (q.fin) return;
  q.fin = gano ? 'gano' : 'perdio';
  const a = q.apuesta;
  const rivales = q.juego === 'truco' ? q.sillas.filter((_, i) => i % 2 === 1) : q.sillas.slice(1);
  for (const id of q.sillas.slice(1)) { const c = conocido(m, id); c.jugadas++; if (gano) c.ganadas++; quererMas(m, id, MESA.gana); }
  aprendeVos(m, 'mañas', gano ? 1.5 : 0.8);
  if (gano) {
    if (a.clase === 'plata') m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + a.cuanto);
    else if (a.clase === 'bulto') devolver(m, a);
    else if (a.clase === 'lote') { m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + a.plata); for (const b of a.cosas) guardarBulto(m, b); }
    // En el truco cada uno cobra de quien tiene enfrente; en la conga, el que gana se lleva todo.
    const total = q.juego === 'truco' ? ganarDe(m, rivales[0]!, q.vale)
      : rivales.reduce((s, id) => s + ganarDe(m, id, q.vale), 0) + q.pozo;
    if (q.juego === 'conga') m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + q.pozo);
    sucesosMesa(m).push({ de: 'mesa', que: { tipo: 'paga', cuanto: total } });
    return;
  }
  const gana = q.juego === 'conga' && q.partida.gana > 0 ? q.sillas[q.partida.gana]! : rivales[0]!;
  if (a.clase === 'palabra') quedarDebiendo(m, gana, a.cuanto);
  else if (a.clase === 'caballo') entregarCaballo(m, gana, a.caballo);
  else if (a.clase === 'lote') {
    if (a.poncho) {
      // Si en el medio se lo sacó, lo debe igual.
      if (ponchoPuesto(m)) { m.jugador.ropa.torso = { donde: 'perdida', agua: 0, lugar: null }; cartel(m, `${elParroquiano(gana)!.nombre} se fue con tu poncho puesto.`); } else quedarDebiendo(m, gana, MESA.poncho);
    }
    if (a.caballo) entregarCaballo(m, gana, a.caballo);
    if (a.palabra) quedarDebiendo(m, gana, a.palabra);
    conocido(m, gana).plata += a.plata + a.cosas.reduce((s, b) => s + valeEnMesa(b) * b.cantidad, 0);
  } else conocido(m, gana).plata += a.cuanto;
  // El pozo de los reenganches es de quien gana, se haya apostado lo que se haya apostado.
  conocido(m, gana).plata += q.pozo;
  sucesosMesa(m).push({ de: 'mesa', que: { tipo: 'paga', cuanto: -q.vale } });
}
/** Lo apostado se guardó por lo que vale: si no entra en la bolsa, va en plata. */
function devolver(m: Mundo, a: Extract<Apuesta, { clase: 'bulto' }>): void {
  const base = valeEnPago(a.articulo, 1) * a.cantidad;
  const calidad = base ? Math.max(0, Math.min(1, a.cuanto / base)) : 1;
  const igual = m.jugador.bolsa.find((b) => b.articulo === a.articulo && b.cantidad + a.cantidad <= TOPES.cantidad);
  if (igual) igual.cantidad += a.cantidad;
  else if (m.jugador.bolsa.length < TOPES.bultos) m.jugador.bolsa.push({ articulo: a.articulo, cantidad: a.cantidad, nacio: Math.floor(m.minuto), calidad });
  else m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + a.cuanto);
}

const alcanza = (m: Mundo, q: Mesa, silla: number): boolean => (silla === 0 ? m.jugador.plata : conocido(m, q.sillas[silla]!).plata) >= q.vale;
function hacer(m: Mundo, silla: number, jugada: JugadaTruco | JugadaConga | JugadaTaba): boolean {
  const q = m.mesa!;
  const cola = sucesosMesa(m);
  if (q.juego === 'truco') {
    const van = jugarTruco(q.partida, silla, jugada as JugadaTruco);
    for (const que of van) {
      cola.push({ de: 'truco', que });
      if (que.tipo === 'reparte') correr(m, MESA.minutos.truco);
      if (que.tipo === 'pescado' && que.silla === 0) for (const id of q.sillas.filter((_, i) => i % 2 === 1)) conocido(m, id).pesco++;
      if (que.tipo === 'termino') liquidar(m, que.gana === 0);
    }
    return van.length > 0;
  }
  if (q.juego === 'conga') {
    const j = jugada as JugadaConga;
    // El reenganche se pone en la mesa, en plata.
    if (j.tipo === 'reenganchar' && j.quiere === true && !alcanza(m, q, silla)) return no(m, 'No te alcanza para reengancharte.');
    const van = jugarConga(q.partida, silla, jugada as JugadaConga);
    for (const que of van) {
      cola.push({ de: 'conga', que });
      if (que.tipo === 'reparte') correr(m, MESA.minutos.conga);
      if (que.tipo === 'reengancha') {
        q.pozo += q.vale;
        if (que.silla === 0) m.jugador.plata -= q.vale;
        else conocido(m, q.sillas[que.silla]!).plata -= q.vale;
      }
      if (que.tipo === 'termino') liquidar(m, que.gana === 0);
    }
    return van.length > 0;
  }
  let j = jugada as JugadaTaba;
  if (silla === 0 && j.tipo === 'tirar') {
    if (m.jugador.plata < q.vale * (q.sillas.length - 1)) return no(m, 'No te alcanza para cubrir el tiro.');
    j = { tipo: 'tirar', pulso: Math.max(0, Math.min(1, Number(j.pulso) || 0)) * (1 - 0.5 * malPulso(m)) };
  }
  const debia = deudaDeJuego(m);
  const van = jugarTaba(q.partida, silla, j);
  const tramposo = q.sillas[q.partida.duena];
  for (const que of van) {
    cola.push({ de: 'taba', que });
    if (que.tipo === 'cae') correr(m, MESA.minutos.taba);
    if (que.tipo === 'gana') {
      if (que.silla === 0) {
        const pagan = que.paga === undefined ? q.sillas.slice(1) : [q.sillas[que.paga]!];
        for (const id of pagan) ganarDe(m, id, q.vale * que.veces);
      } else if (que.paga === 0 || que.paga === undefined) perderPlata(m, q.sillas[que.silla]!, q.vale * que.veces);
    }
    if (que.tipo === 'revisada') {
      if (que.cargada && tramposo) {
        // Se junta la rueda y el tramposo devuelve.
        ganarDe(m, tramposo, q.vale * MESA.devuelve);
        quererMas(m, tramposo, -20);
        if (silla === 0) { m.fama = Math.min(100, m.fama + 2); aprendeVos(m, 'mañas', 3); }
        cartel(m, `La taba tenía plomo. ${elParroquiano(tramposo)!.nombre} devuelve ${reales(q.vale * MESA.devuelve)} y mira para otro lado.`);
      } else if (silla === 0 && tramposo) { quererMas(m, tramposo, MESA.ofende); cartel(m, 'No le encontraste nada raro.'); }
    }
  }
  // Quien se quedó seco no puede seguir.
  if (van.length && deudaDeJuego(m) > debia) q.fin = 'perdio';
  return van.length > 0;
}
/** Juega el que sigue, si no es quien juega. La pantalla lo pide de a uno, con su pausa. */
function turno(m: Mundo): boolean {
  const q = m.mesa;
  if (!q) return false;
  const s = turnoDe(q);
  if (q.juego === 'taba' && s >= 0) {
    // Alguno de la rueda puede pedir la taba para mirarla, aunque no le toque.
    for (let k = 1; k < q.sillas.length; k++) {
      if (k === s) continue;
      const d = decideTaba(q.partida, k, elParroquiano(q.sillas[k]!)!.manera);
      if (d.jugada.tipo === 'revisar') { hablar(m, k, d); return hacer(m, k, d.jugada); }
    }
  }
  if (s <= 0) return false;
  const { manera } = elParroquiano(q.sillas[s]!)!;
  if (q.juego === 'truco') q.partida.cara = cara(m);
  let d = q.juego === 'truco' ? decideTruco(q.partida, s, manera) : q.juego === 'conga' ? decideConga(q.partida, s, manera) : decideTaba(q.partida, s, manera);
  if (d.jugada.tipo === 'reenganchar' && d.jugada.quiere && !alcanza(m, q, s)) d = { jugada: { tipo: 'reenganchar', quiere: false }, gesto: null, frase: 'No me queda ni para eso.' };
  hablar(m, s, d);
  return hacer(m, s, d.jugada);
}
function hablar(m: Mundo, silla: number, d: { frase: string; gesto: Gesto | null }): void {
  if (d.frase || d.gesto) sucesosMesa(m).push({ de: 'mesa', que: { tipo: 'habla', silla, frase: d.frase, gesto: d.gesto } });
}
export function pedidoMesa(m: Mundo, p: Pedido): boolean | null {
  switch (p.tipo) {
    case 'sentarse': return sentarse(m, p);
    case 'turno': return turno(m);
    case 'jugada': return !!m.mesa && !m.mesa.fin && !!p.jugada && typeof p.jugada === 'object' && hacer(m, 0, p.jugada);
    case 'levantarse': return dejar(m);
    default: return null;
  }
}
/** Irse antes del final es perder lo apostado. La taba se deja cuando se quiere. */
export function dejar(m: Mundo): boolean {
  const q = m.mesa;
  if (!q) return false;
  if (!q.fin && q.juego !== 'taba') liquidar(m, false);
  m.mesa = null;
  sucesosMesa(m).length = 0;
  return true;
}
/** Cada cuadro: quien se fue lejos dejó la partida. */
export function moverMesa(m: Mundo): void {
  const q = m.mesa;
  const donde = q && MESAS.find((x) => x.id === q.lugar);
  if (q && (!donde || dist(donde.pos, m.jugador.pos) > MESA.deja)) dejar(m);
}

function leerLote(a: unknown, cuanto: number, m: Mundo): Apuesta | null {
  const l = { clase: 'lote' as const, plata: entero(propio(a, 'plata'), 0, TOPES.plata, 0), palabra: entero(propio(a, 'palabra'), 0, TOPES.plata, 0),
    cosas: bolsa(propio(a, 'cosas'), m.minuto), poncho: propio(a, 'poncho') === true, caballo: entero(propio(a, 'caballo'), 0, 1e9, 0), cuanto };
  return sumaLote(l) === cuanto ? l : null;
}
export function validarMesa(dato: unknown, m: Mundo): void {
  m.mesa = null;
  const d = propio(dato, 'mesa');
  const lugar = MESAS.find((x) => x.id === propio(d, 'lugar'));
  const sillas = lista(propio(d, 'sillas'), 7);
  const vale = entero(propio(d, 'vale'), 1, TOPES.plata, 0);
  if (!lugar || !vale || sillas[0] !== '' || new Set(sillas).size !== sillas.length || !sillas.slice(1).every((s) => typeof s === 'string' && elParroquiano(s))) return;
  const a = propio(d, 'apuesta');
  const cuanto = entero(propio(a, 'cuanto'), 1, TOPES.plata, 0);
  const clase = uno(propio(a, 'clase'), ['plata', 'palabra', 'bulto', 'caballo', 'lote', 'nada'] as const, 'nada');
  const articulo = ARTICULOS.find((x) => x === propio(a, 'articulo'));
  const cantidad = entero(propio(a, 'cantidad'), 1, TOPES.cantidad, 0);
  const caballo = entero(propio(a, 'caballo'), 1, 1e9, 0);
  const apuesta: Apuesta | null = !cuanto || clase === 'nada' ? null : clase === 'bulto' ? (articulo && cantidad && valeEnPago(articulo, 1) * cantidad >= cuanto ? { clase, articulo, cantidad, cuanto } : null)
    : clase === 'lote' ? leerLote(a, cuanto, m) : clase === 'caballo' ? (caballo ? { clase, caballo, cuanto } : null) : { clase, cuanto };
  const p = propio(d, 'partida');
  const juego = propio(d, 'juego');
  if (!apuesta || vale !== cuanto || (juego === 'taba' && clase !== 'plata')) return;
  const comun = { lugar: lugar.id, sillas: sillas as string[], apuesta, vale, pozo: juego === 'conga' ? entero(propio(d, 'pozo'), 0, TOPES.plata, 0) : 0, fin: propio(d, 'fin') === 'gano' ? 'gano' as const : propio(d, 'fin') === 'perdio' ? 'perdio' as const : null };
  const truco = juego === 'truco' ? validarTruco(p) : null;
  const conga = juego === 'conga' ? validarConga(p) : null;
  const taba = juego === 'taba' ? validarTaba(p) : null;
  if ((truco ?? conga ?? taba)?.sillas !== sillas.length) return;
  // Truco y conga se pagan justo cuando terminan; una cosa sin la otra deja la mesa trabada o paga dos veces.
  const gano = truco ? (truco.fase === 'terminado' ? truco.gana : null) : conga && conga.fase === 'termino' ? conga.gana : null;
  if (taba ? comun.fin === 'gano' : comun.fin !== (gano === null ? null : gano === 0 ? 'gano' : 'perdio')) return;
  m.mesa = truco ? { ...comun, juego: 'truco', partida: truco } : conga ? { ...comun, juego: 'conga', partida: conga } : { ...comun, juego: 'taba', partida: taba! };
}
