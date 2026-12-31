/**
 * Pieza «hechos» de las campañas: los ingleses, el Éxodo, la tierra, la Agraciada, las Misiones, la paz y las noticias.
 * Contrato en docs/etapa-9.md. Todo sale del reloj; en m.gesta queda solo lo que hiciste y lo que sabés.
 */
import { cartel } from './avisos.ts';
import { apuntar } from './salud.ts';
import { anotarUtileria } from './campana-cajas.ts';
import { EXODO, batallaDelMes, minutoDelMes } from './campanas.ts';
import { laNoticia, llegaA, noticiasEn, type Noticia } from './charla-hechos.ts';
import { hacerCruce } from './cruces.ts';
import { enBatalla } from './guerra.ts';
import { bool, coordenada, entero, lista, num, propio, uno } from './guardado.ts';
import { dist, seco } from './hechos-comun.ts';
import { aguaDeLosIngleses, ayudarFamilia, comprarGenero, correrFamilias, correrIngleses, correrPlaya, darCaballo, familiaCerca, hastaElDesembarco, hayIngleses, hombreDeLaPlaya, nocheDeLaPlaya, PUESTOS_INGLESES, vistaFamilias, vistaIngleses, vistaPlaya } from './hechos-escenas.ts';
import { correrExodo, cumplirSituacion, enMarcha, guiaColumna, hastaElFogon, llegarAlFogon, pedidoExodo, vistaExodo } from './hechos-exodo.ts';
import { hayGuerra } from './hechos-pais.ts';
import { correrTierra, pedirProrroga, pedirTierra, revalidar } from './hechos-tierra.ts';
import { BAJADA, CHASQUE_PAZ, SITUACION } from './numeros-hechos.ts';
import { sitiosCerca, elSitio } from './sitios.ts';
import { MINUTOS_DIA, azar, mes, mesDe } from './tiempo.ts';
import { ESTADOS_TIERRA, SITUACIONES, type Hechos } from './tipos-hechos.ts';
import type { AccionCampana, Figurante, PedidoCampana, Utileria } from './tipos-campana.ts';
import type { Mundo, Orden, Pedido, QuienVecino } from './tipos.ts';
import { QUIENES } from './vecinos.ts';
import { cambioEn } from './vivo.ts';

export { tierraDada } from './hechos-pais.ts';

const gestaNueva = (): Hechos => ({
  version: 1, sabe: [], exodo: { va: false, hechas: [], ahora: null, proxima: 0, ayudas: 0 }, pago: null,
  tierra: { estado: 'no', vence: 0, prorroga: false, anulada: false }, hizo: [],
});
export const hechosNuevo = (): { gesta: Hechos } => ({ gesta: gestaNueva() });

// ---------- El botón ----------
const manos = new WeakMap<Mundo, number>();
const ver = (vista: string, rotulo: string): AccionCampana => ({ tipo: 'verCampana', de: 'hechos', vista, rotulo });

/** Lo que ofrece el botón, a pie o a caballo. */
export function accionHechos(m: Mundo): AccionCampana | null {
  const { pos } = m.jugador;
  const q = m.gesta.exodo.ahora;
  if (q) {
    const s = SITUACION[q.que];
    if (dist(pos, q.pos) < 44) return s.segundos ? { tipo: 'gesta', de: 'hechos', rotulo: s.rotulo, avance: (manos.get(m) ?? 0) || null } : ver(q.que, s.rotulo);
  }
  if (enMarcha(m.minuto) && dist(pos, guiaColumna(m.minuto)) < 36) return ver('columna', 'La columna');
  if (nocheDeLaPlaya(m.minuto) && dist(pos, hombreDeLaPlaya()) < 44) return ver('playa', 'La playa');
  const f = familiaCerca(m, 60);
  if (f && !m.gesta.hizo.includes(`familia-${f.grupo}`)) return ver('familias', 'La familia');
  if (hayIngleses(m.minuto) && mesDe(m.minuto) < mes(1807, 9)) {
    if (dist(pos, PUESTOS_INGLESES.generos) < 30) return ver('generos', 'Los géneros');
    if (dist(pos, PUESTOS_INGLESES.diario) < 30) return ver('diario', 'El diario');
  }
  return null;
}
/** Con la gesta a la vista, cada cuadro: nueva es el toque recién hecho. true: las manos están ocupadas y no se anda. */
export function gestarHechos(m: Mundo, orden: Orden, _nueva: boolean, dt: number): boolean {
  const q = m.gesta.exodo.ahora;
  if (!orden.accion || !q || !SITUACION[q.que].segundos) { manos.delete(m); return false; }
  const va = (manos.get(m) ?? 0) + dt / SITUACION[q.que].segundos;
  if (va < 1) manos.set(m, va);
  else { manos.delete(m); cumplirSituacion(m); }
  return true;
}

// ---------- Lo que se dibuja ----------
/** Carretas rotas al lado de algunas estancias: la guerra se nota sin ir. */
function taperas(m: Mundo): Utileria[] {
  const k = mesDe(m.minuto);
  if (k < mes(1812, 1) || k >= mes(1832, 1)) return [];
  const { pos } = m.jugador;
  return sitiosCerca(pos.x, pos.y)
    .filter((s) => s.clase === 'estancia' && Number(s.id.split('-')[1]) % 3 === 0 && dist(s.pos, pos) < 900)
    .map((s) => ({ s, p: { x: s.pos.x - 300, y: s.pos.y - 70 } }))
    .filter(({ p }) => seco(p))
    .map(({ s, p }) => ({ id: `hechos-tapera-${s.id}`, cuadro: 'carreta-rota', pos: p, espejo: false, base: [20, 10] as const }));
}

function vistas(m: Mundo): { figurantes: Figurante[]; utileria: Utileria[] } {
  const partes = [vistaExodo(m), vistaIngleses(m), vistaPlaya(m), vistaFamilias(m)];
  return { figurantes: partes.flatMap((p) => p.figurantes), utileria: [...partes.flatMap((p) => p.utileria), ...taperas(m)] };
}
/** Lo que hay que dibujar cerca de quien juega. */
export const figurantesHechos = (m: Mundo): readonly Figurante[] => vistas(m).figurantes;
export const utileriaHechos = (m: Mundo): readonly Utileria[] => vistas(m).utileria;

const frenan = new WeakMap<Mundo, string>();
/** Cuando cambia lo que está quieto y estorba, se avisa a los choques y a los caminos. */
function anotar(m: Mundo): void {
  const cosas = vistas(m).utileria.filter((u) => u.base);
  const clave = cosas.map((u) => `${u.id}@${Math.round(u.pos.x)},${Math.round(u.pos.y)}`).join('|');
  if (clave === (frenan.get(m) ?? '')) return;
  frenan.set(m, clave);
  anotarUtileria(m, 'hechos', cosas);
  cambioEn(m, m.jugador.pos, 420);
}

/** Con guerra, en las estancias no queda el mozo: solo quien las lleva. */
function faltanHombres(m: Mundo): void {
  if (!hayGuerra(m.minuto)) return;
  // En su lugar, sin cambiar la lista: la gente del país la rearma solo al moverse.
  for (let i = m.gente.length - 1; i >= 0; i--) if (m.gente[i]!.oficio === 'vecino' && m.gente[i]!.sitio.startsWith('estancia-')) m.gente.splice(i, 1);
}

export function moverHechos(m: Mundo, _dt: number): void {
  faltanHombres(m);
  anotar(m);
}

// ---------- El pago ----------
/** Quiénes se van con la columna. Cada casa decide por su cuenta; el pulpero se queda: alguien tiene que cobrar. */
const SE_VAN: readonly { quienes: QuienVecino[]; chance: number }[] = [
  { quienes: ['chacarera', 'chacarero'], chance: 0.8 }, { quienes: ['paisano'], chance: 0.7 }, { quienes: ['puestero'], chance: 0.5 },
  { quienes: ['carneador', 'carneadora'], chance: 0.5 }, { quienes: ['curandera'], chance: 0.2 },
];
const enElPago = (m: Mundo): boolean => m.jugador.pos.x > -400 && m.jugador.pos.y > -400 && m.jugador.pos.x < 2448 && m.jugador.pos.y < 1936;

function correrPagoVacio(m: Mundo): void {
  const g = m.gesta;
  const vuelve = minutoDelMes(EXODO.vuelve);
  if (!g.pago) {
    if (m.minuto < minutoDelMes(EXODO.sale) || m.minuto >= vuelve) return;
    const seVan = SE_VAN.filter((q) => azar(m) < q.chance).flatMap((q) => q.quienes);
    // El que se va por último es el que tarda un año en volver.
    g.pago = seVan.map((quien, i) => ({ quien, vuelve: vuelve + (i === seVan.length - 1 && seVan.length > 2 ? 12 * MINUTOS_DIA : 0) }));
    if (seVan.length && enElPago(m)) {
      apuntar(m, 'En el pago, varios cargaron la carreta y se fueron.');
      cartel(m, 'En el pago, varios cargaron la carreta y se fueron.');
    }
  } else if (g.pago.length && m.minuto >= vuelve && m.minuto < vuelve + 24 * MINUTOS_DIA && !g.hizo.includes('pagoVolvio')) {
    g.hizo.push('pagoVolvio');
    if (enElPago(m)) cartel(m, 'Los que se fueron van volviendo. Más flacos, y no todos.');
  }
}

// ---------- Las noticias ----------
const saber = (m: Mundo, q: Noticia): void => {
  if (m.gesta.sabe.includes(q.id)) return;
  m.gesta.sabe.push(q.id);
  apuntarHecho(m, q.apunte, false);
};

/** La paz llega en un chasque, estés donde estés. */
function chasqueDeLaPaz(m: Mundo): void {
  const paz = laNoticia('paz')!;
  const k = mesDe(m.minuto);
  if (k < paz.mes || k > paz.mes + CHASQUE_PAZ.meses || m.cruce || m.jugador.durmiendo || m.gesta.sabe.includes('paz') || m.gesta.hizo.includes('chasquePaz')) return;
  if (llegaA(paz, m.jugador.pos) > m.minuto || !hacerCruce(m, 'chasque')) return;
  m.gesta.hizo.push('chasquePaz');
  cartel(m, 'Un chasque viene al galope, revoleando el sombrero.');
}

/** Con el reloj, también durmiendo. */
export function correrHechos(m: Mundo, antes: number): void {
  if (enBatalla(m)) { const q = batallaDelMes(m.minuto); if (q && !m.gesta.sabe.includes(q.id)) m.gesta.sabe.push(q.id); }
  correrExodo(m, antes);
  correrPagoVacio(m);
  correrTierra(m);
  correrIngleses(m);
  correrPlaya(m);
  const k = mesDe(m.minuto);
  if (k >= BAJADA.desde && k < BAJADA.hasta) correrFamilias(m);
  chasqueDeLaPaz(m);
}

// ---------- Pedidos ----------
export function pedidoHechos(m: Mundo, p: PedidoCampana): boolean {
  if (m.jugador.durmiendo || m.cabildo.preso) return false;
  switch (p.que) {
    case 'seguir': case 'volver': case 'darComida': case 'convencer': case 'despedir': case 'noDar': return pedidoExodo(m, p.que);
    case 'marchar': return m.gesta.exodo.va && hastaElFogon(m.minuto) > 0 && dist(m.jugador.pos, guiaColumna(m.minuto)) < 90;
    case 'esperarPlaya': return hastaElDesembarco(m.minuto) > 0 && dist(m.jugador.pos, hombreDeLaPlaya()) < 90;
    case 'darCaballo': return darCaballo(m);
    case 'tierra': return pedirTierra(m);
    case 'prorroga': return pedirProrroga(m);
    case 'revalidar': return revalidar(m);
    case 'comprar': return comprarGenero(m, String(p.dato));
    case 'venderAgua': return aguaDeLosIngleses(m, true);
    case 'negarAgua': return aguaDeLosIngleses(m, false);
    case 'ayudarFamilia': return ayudarFamilia(m);
    default: return false;
  }
}

/** Lo que lleva tiempo, y lo que queda anotado de lo que te contaron. */
export function trasHechos(m: Mundo, p: Pedido, pasar: (m: Mundo, minutos: number) => void): void {
  if (p.tipo === 'preguntarA' && p.tema === 'noticias') {
    const g = m.gente.find((q) => q.quien === p.quien);
    if (g) for (const q of noticiasEn(m.minuto, elSitio(g.sitio)?.pos ?? g.pos)) saber(m, q);
  } else if (p.tipo === 'cruce' && p.que === 'hablar' && (m.cruce?.clase === 'chasque' || m.cruce?.clase === 'partida')) {
    saber(m, noticiasEn(m.minuto, m.cruce.pos)[0]!);
  } else if (p.tipo === 'campana' && p.de === 'hechos') {
    if (p.que === 'marchar') {
      pasar(m, hastaElFogon(m.minuto));
      if (!m.muerte) llegarAlFogon(m);
    } else if (p.que === 'esperarPlaya') pasar(m, hastaElDesembarco(m.minuto));
  }
}

/** Quien sigue en la familia conserva la tierra, lo que se sabe y lo que ya pasó. */
export function heredarHechos(m: Mundo, sigue: boolean): void {
  const { sabe, tierra, hizo, pago } = m.gesta;
  m.gesta = { ...gestaNueva(), ...(sigue ? { sabe, tierra, hizo, pago } : {}) };
  manos.delete(m);
}

const HIZO = ['vioExodo', 'revalido', 'aguaInglesa', 'vioSalida', 'vioIngleses', 'caballoPlaya', 'agraciada', 'vioFamilias', 'familia-0', 'familia-1', 'familia-2', 'chasquePaz', 'pagoVolvio'];

export function validarHechos(dato: unknown, m: Mundo): void {
  const g = propio(dato, 'gesta');
  const e = propio(g, 'exodo');
  const a = propio(e, 'ahora');
  const t = propio(g, 'tierra');
  const pos = coordenada(propio(a, 'pos'));
  const que = propio(a, 'que') as Hechos['exodo']['hechas'][number];
  const pago = propio(g, 'pago');
  const unicos = <T extends string>(v: unknown, validos: (s: T) => boolean): T[] => [...new Set(lista(v, 80).filter((s): s is T => typeof s === 'string' && validos(s as T)))];
  m.gesta = {
    version: 1,
    sabe: unicos<string>(propio(g, 'sabe'), (s) => !!laNoticia(s)),
    exodo: {
      va: bool(propio(e, 'va')),
      hechas: unicos(propio(e, 'hechas'), (s) => SITUACIONES.includes(s)),
      ahora: SITUACIONES.includes(que) && pos ? { que, pos, desde: num(propio(a, 'desde'), 0, m.minuto, m.minuto) } : null,
      proxima: num(propio(e, 'proxima'), 0, m.minuto + MINUTOS_DIA, 0),
      ayudas: entero(propio(e, 'ayudas'), 0, 999, 0),
    },
    pago: Array.isArray(pago) ? unicos<QuienVecino>(pago.map((q) => propio(q, 'quien')), (s) => QUIENES.includes(s)).map((quien) => ({
      quien, vuelve: num(propio(pago.find((q) => propio(q, 'quien') === quien), 'vuelve'), 0, minutoDelMes(EXODO.vuelve) + 12 * MINUTOS_DIA, 0),
    })) : null,
    tierra: {
      estado: uno(propio(t, 'estado'), ESTADOS_TIERRA, 'no'), vence: num(propio(t, 'vence'), 0, m.minuto + 100 * MINUTOS_DIA, 0),
      prorroga: bool(propio(t, 'prorroga')), anulada: bool(propio(t, 'anulada')),
    },
    hizo: unicos<string>(propio(g, 'hizo'), (s) => HIZO.includes(s)),
  };
}

// ---------- Lo que usan las otras piezas (firmas fijas) ----------
/** Al almanaque. vivido: estabas ahí; si no, te lo contaron. */
export function apuntarHecho(m: Mundo, texto: string, vivido: boolean): void {
  apuntar(m, vivido ? texto : `Te contaron: ${texto}`);
}
