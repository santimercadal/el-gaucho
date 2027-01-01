/** Las casas: la gente y el perro de las ajenas, lo que les saques, y lo que te saquen de la tuya. */
import { azar as deCelda } from '../arte/lienzo.ts';
import { acomodar } from './bolsa.ts';
import { cuidaLaCasa } from './familia.ts';
import { avisar, cartel, reales } from './avisos.ts';
import { entero, num, propio } from './guardado.ts';
import { dist } from './lugares.ts';
import { CASAS, PUESTOS, adentroDe, type IdCasa, type Punto } from './mapa.ts';
import { hacerLugar, montonesDe } from './montones.ts';
import { CASA, LADRONES, PEON, PERRO, TOPES, TRATO } from './numeros.ts';
import { cuidaTuGente } from './seguidores.ts';
import { tapado, ve } from './peones.ts';
import { tuyo } from './perro.ts';
import { anotar, correrVoz } from './recuerdos.ts';
import { MINUTOS_DIA, azar, fecha } from './tiempo.ts';
import { ARTICULOS, type Articulo, type Bulto, type Mundo, type QuienVecino } from './tipos.ts';
import { elHogar as rancho, ranchosDe } from './vivo.ts';

export const DUENOS: Record<IdCasa, readonly QuienVecino[]> = { chacra: ['chacarera', 'chacarero'], puesto: ['puestero'] };
/** Dónde trabaja cada uno de día, lejos de la puerta. */
const TRABAJO: Partial<Record<QuienVecino, Punto>> = { chacarera: { x: 450, y: 1312 }, chacarero: PUESTOS.chacarero, puestero: { x: 1910, y: 900 } };
const casaDe = (quien: QuienVecino): (typeof CASAS)[number] | undefined => CASAS.find((c) => DUENOS[c.id].includes(quien));
const deDia = (m: Mundo): boolean => { const h = fecha(m).hora; return h >= CASA.salen[0]! && h < CASA.salen[1]!; };
export const alerta = (m: Mundo, casa: IdCasa): boolean => m.casas[casa].alerta > m.minuto;

/** Alerta: en la puerta. De noche: adentro. De día: en lo suyo. */
export function puestoDeDueno(m: Mundo, quien: QuienVecino): Punto | null {
  const casa = casaDe(quien);
  if (!casa) return null;
  const lado = DUENOS[casa.id].indexOf(quien) ? 1 : -1;
  if (alerta(m, casa.id)) return { x: casa.x + lado * 22, y: casa.y + 14 };
  return deDia(m) ? TRABAJO[quien]! : { x: casa.x + lado * 16, y: casa.y - 24 };
}

const ladridos = new WeakMap<Mundo, Partial<Record<IdCasa, number>>>();
/** El perro de la puerta. */
export function guardianes(m: Mundo, dt: number): void {
  let e = ladridos.get(m);
  if (!e) ladridos.set(m, (e = {}));
  const j = m.jugador;
  for (const c of CASAS) {
    e[c.id] = Math.max(0, (e[c.id] ?? 0) - dt);
    if (e[c.id]! > 0 || j.agachado || j.durmiendo || dist(c, j.pos) >= CASA.ladra) continue;
    // A los amigos de la casa ya los conoce.
    if (DUENOS[c.id].some((q) => m.trato[q] >= TRATO.amigo)) continue;
    e[c.id] = CASA.cadaLadrido;
    if (!alerta(m, c.id)) cartel(m, 'El perro de la casa dio el aviso.');
    m.casas[c.id].alerta = Math.max(m.casas[c.id].alerta, m.minuto + CASA.aviso);
    avisar(m, { tipo: 'ladrido', donde: { x: c.x, y: c.y } });
  }
}

function surtido(m: Mundo, casa: number): { bolsa: Bulto[]; plata: number } {
  const nacio = Math.floor(m.minuto);
  const hay = (articulo: Articulo, cantidad: number): Bulto => ({ articulo, cantidad, nacio, calidad: 1 });
  const bolsa = [hay('galleta', 2 + Math.floor(azar(m) * 3)), hay('carneAsada', 1 + Math.floor(azar(m) * 2))];
  bolsa.push(hay('yerba', 2));
  if (azar(m) < CASA.alhaja) bolsa.push(hay('alhaja', 1));
  const plata = 2 + Math.floor(azar(m) * 9);
  // A veces hay una maleta o unas alforjas. Sale de la casa y de la vez, sin gastar el azar de la partida.
  const vez = Math.floor(m.minuto / CASA.repone);
  if (deCelda(casa, vez, m.semilla) < CASA.maleta) bolsa.push(hay('maleta', 1));
  if (deCelda(casa + 7, vez, m.semilla) < CASA.alforjas) bolsa.push(hay('alforjas', 1));
  acomodar(bolsa, TOPES.bultos);
  return { bolsa, plata };
}

/** El arcón se arma y se repone recién cuando alguien anda cerca. */
export function surtirCasas(m: Mundo): void {
  for (const c of CASAS) {
    if (dist(c, m.jugador.pos) > 400) continue;
    const estado = m.casas[c.id];
    let arcon = m.montones.find((q) => q.casa === c.id);
    if (arcon && estado.repuso && (m.minuto - estado.repuso < CASA.repone || dist(c, m.jugador.pos) < 120)) continue;
    if (!arcon) {
      if (!hacerLugar(m)) continue;
      m.montones.push((arcon = { id: m.serie++, clase: 'arcon', pos: { x: c.arcon.x, y: c.arcon.y }, bolsa: [], plata: 0, obra: null, casa: c.id, desde: m.minuto }));
    }
    Object.assign(arcon, surtido(m, CASAS.indexOf(c)));
    estado.repuso = m.minuto;
  }
}

/** ¿Alguien te está viendo sacar de esa casa? */
function teVen(m: Mundo, casa: (typeof CASAS)[number]): boolean {
  const j = m.jugador;
  const adentro = adentroDe(casa, j.pos);
  return m.vecinos.some((v) => {
    if (!v.presente || dist(v.pos, j.pos) > PEON.verDia) return false;
    // De noche los dueños duermen: agachado, no se enteran.
    if (DUENOS[casa.id].includes(v.quien)) {
      if (!deDia(m)) return !j.agachado;
      if (adentro && (adentroDe(casa, v.pos) || dist(v.pos, casa) < 40)) return true;
    }
    return !tapado(v.pos, j.pos, m);
  }) || m.peones.some((p) => ve(m, p));
}

/** Después de sacar algo de un arcón ajeno. */
export function alSacarDeCasa(m: Mundo, id: IdCasa): void {
  const casa = CASAS.find((c) => c.id === id);
  if (!casa || (!alerta(m, id) && !teVen(m, casa))) return;
  const duenos = DUENOS[id];
  // Una visita, un reproche: no uno por cada cosa que te llevás.
  if (m.hechos.some((h) => h.que === 'robo' && duenos.includes(h.quien) && m.minuto - h.minuto < MINUTOS_DIA)) return;
  const v = m.vecinos.find((q) => q.quien === duenos[0]);
  avisar(m, { tipo: 'grito', donde: { x: v?.pos.x ?? casa.x, y: v?.pos.y ?? casa.y }, texto: '¡Ladrón! ¡Dejá eso!' });
  cartel(m, 'Te vieron. Esto se va a saber.');
  m.fama = Math.max(-100, m.fama - CASA.fama);
  m.buscado = Math.min(100, m.buscado + CASA.buscado);
  for (const q of duenos) anotar(m, q, 'robo', TRATO.robo);
  correrVoz(m, duenos, TRATO.robo);
  m.casas[id].alerta = m.minuto + CASA.alerta;
  m.vida.robos++;
}

/** El rancho donde se vive. */
export { rancho };

/** De noche y con vos lejos, lo que dejaste en un rancho se puede ir. A los que quedan solos no los cuida tu gente. */
export function ladrones(m: Mundo, antes: number): void {
  if (Math.floor((m.minuto - LADRONES.hora) / MINUTOS_DIA) <= Math.floor((antes - LADRONES.hora) / MINUTOS_DIA)) return;
  const solos = ranchosDe(m).filter((o) => dist(o.pos, m.jugador.pos) > LADRONES.lejos && montonesDe(m, o).some((q) => q.clase !== 'escondite' && !q.casa && (q.bolsa.length || q.plata)));
  // Hasta que no se vuelve a contar lo que falta, no tocan otro.
  const casa = Object.keys(m.falta).length ? solos.find((o) => o.id === m.robado) : solos[solos.length > 1 ? Math.floor(azar(m) * solos.length) : 0];
  if (!casa) return;
  const montones = montonesDe(m, casa).filter((q) => q.clase !== 'escondite' && !q.casa);
  let unidades = montones.reduce((s, q) => s + q.bolsa.reduce((t, b) => t + b.cantidad, 0), 0);
  const plata = montones.reduce((s, q) => s + q.plata, 0);
  if (!unidades && !plata) return;
  m.ronda = m.minuto;
  const vivis = casa === rancho(m);
  const cuida = (tuyo(m.perro) && dist(m.perro.pos, casa.pos) < 160 ? PERRO.cuida : 1) * (vivis ? cuidaLaCasa(m) * cuidaTuGente(m) : 1);
  if (azar(m) >= LADRONES.probabilidad * cuida) return;
  m.robado = casa.id;
  // Hasta un tercio de las cosas y de la plata.
  for (let n = Math.floor(unidades * LADRONES.parte); n > 0; n--, unidades--) {
    let k = Math.floor(azar(m) * unidades);
    for (const q of montones) {
      const i = q.bolsa.findIndex((b) => (k -= b.cantidad) < 0);
      if (i < 0) continue;
      const b = q.bolsa[i]!;
      m.falta[b.articulo] = (m.falta[b.articulo] ?? 0) + 1;
      if (!--b.cantidad) q.bolsa.splice(i, 1);
      break;
    }
  }
  let llevan = Math.floor(plata * LADRONES.parte);
  if (llevan) m.falta.plata = (m.falta.plata ?? 0) + llevan;
  for (const q of montones) { const van = Math.min(q.plata, llevan); q.plata -= van; llevan -= van; }
}

const NOMBRES: Partial<Record<Articulo, string>> = {
  carneCruda: 'carne cruda', carneAsada: 'carne asada', cueroMarcado: 'cuero marcado', cueroSeco: 'cuero seco', cueroSecoMarcado: 'cuero marcado',
  lena: 'leña', damajuana: 'damajuana',
};
/** Al volver se cuenta lo que falta. */
export function avisarFalta(m: Mundo): void {
  const claves = Object.keys(m.falta) as (Articulo | 'plata')[];
  if (!claves.length) return;
  const casa = m.obras.find((o) => o.id === m.robado) ?? rancho(m);
  if (casa && dist(casa.pos, m.jugador.pos) > 160) return;
  const que = claves.map((k) => (k === 'plata' ? `${reales(m.falta[k]!)}` : `${m.falta[k]} de ${NOMBRES[k] ?? k}`));
  cartel(m, `Te robaron. Falta: ${que.slice(0, 4).join(', ')}${que.length > 4 ? ' y más' : ''}.`);
  m.falta = {};
}

export function validarCasas(dato: unknown, m: Mundo): void {
  for (const c of CASAS) {
    const d = propio(propio(dato, 'casas'), c.id);
    m.casas[c.id] = { alerta: num(propio(d, 'alerta'), 0, m.minuto + CASA.alerta, 0), repuso: num(propio(d, 'repuso'), 0, m.minuto, 0) };
  }
  m.ronda = num(propio(dato, 'ronda'), 0, m.minuto, 0);
  m.robado = entero(propio(dato, 'robado'), 0, 1e9, 0);
  m.falta = {};
  for (const k of [...ARTICULOS, 'plata'] as const) {
    const n = entero(propio(propio(dato, 'falta'), k), 1, TOPES.plata, 0);
    if (n) m.falta[k] = n;
  }
}
