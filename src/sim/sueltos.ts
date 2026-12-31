/** Pieza «sueltos» del epílogo: la gente que sobra. Contrato en docs/etapa-10.md. */
import { cortarAlambre, hiloCerca } from './alambre.ts';
import { avisar, cartel, reales } from './avisos.ts';
import { dar, gastar, pasada } from './bolsa.ts';
import { anotarUtileria } from './campana-cajas.ts';
import { montado } from './caballos.ts';
import { prender } from './cabildo-preso.ts';
import { rancho } from './casas.ts';
import { ALCAHUETE, GENTE, NEGADO, TRAMA } from './charla-sueltos.ts';
import { hacerCruce } from './cruces.ts';
import { bool, entero, lista, num, propio } from './guardado.ts';
import type { Punto } from './mapa.ts';
import { CUATRERO, DAR, DESDE, FOGON, RANCHERIO, VAGO } from './numeros-sueltos.ts';
import { CRUCE, TOPES } from './numeros.ts';
import { apuntar } from './salud.ts';
import { porQueNo, proponer } from './seguidores.ts';
import { idRancherio, sueltoDe, type Suelto } from './sueltos-gente.ts';
import { LUGARES, rancherios } from './sueltos-lugares.ts';
import { enLatorre, pasarObra } from './sueltos-partida.ts';
import { orillaCamino } from './terreno.ts';
import { MINUTOS_DIA, azar, fechaDe, mesDe } from './tiempo.ts';
import type { AccionCampana, Figurante, PedidoCampana, Utileria } from './tipos-campana.ts';
import type { Sueltos } from './tipos-sueltos.ts';
import { ARTICULOS, type Articulo, type Mirada, type Mundo, type Orden, type Pedido } from './tipos.ts';
import { cambioEn } from './vivo.ts';

export { darConchabo, tieneConchabo } from './sueltos-conchabo.ts';

const nuevos = (): Sueltos => ({ version: 1, conchabo: null, avisado: false, trato: {}, dados: {}, delatados: [], salida: null });
export const sueltosNuevo = (): { sueltos: Sueltos } => ({ sueltos: nuevos() });

// ---------- Cuánto hay y quién está ----------
export const hayRancherios = (minuto: number): boolean => mesDe(minuto) >= DESDE.rancherios;
/** Crecen de 1876 a 1882: cuántos ranchos y cuánta gente tiene ese hoy. */
export function tamano(k: number, minuto: number): { ranchos: number; gente: number } {
  const [de, a] = DESDE.crecen;
  const f = fechaDe(minuto);
  const t = Math.max(0, Math.min(1, (f.anio + f.mes / 12 - de) / (a - de)));
  const va = (min: number, max: number): number => Math.round(min + (max - min) * t);
  return { ranchos: va(RANCHERIO.ranchos[0], 5 + (k % 3)), gente: va(RANCHERIO.gente[0], 8 + ((k + 1) % 3)) };
}
/** El del pago está como en la lista; los demás, cada uno con su mezcla. */
const orden = (k: number, i: number): number => (k ? (i * 5 + k) % GENTE.length : i);
const companero = (m: Mundo, id: string): boolean => m.companeros.some((c) => c.id === id && c.hace !== 'seFue');
/** Los que hoy viven en ese rancherío. */
export function vecinosDe(m: Mundo, k: number): Suelto[] {
  if (!hayRancherios(m.minuto)) return [];
  return Array.from({ length: tamano(k, m.minuto).gente }, (_, i) => sueltoDe(`${idRancherio(k)}:${orden(k, i)}`)!).filter((q) => !companero(m, q.id));
}

/** El rancherío que se tiene a la vista, o -1. */
export function rancherioCerca(m: Mundo, d = RANCHERIO.ve): number {
  if (!hayRancherios(m.minuto)) return -1;
  const { x, y } = m.jugador.pos;
  return rancherios().findIndex((c) => Math.abs(c.x - x) < d && Math.abs(c.y - y) < d);
}
const en = (k: number, x: number, y: number): Punto => { const c = rancherios()[k]!; return { x: c.x + x, y: c.y + y }; };

// ---------- Dónde anda cada uno ----------
/** De día, cada cual en lo suyo. Desde el fogón. */
const DIA: readonly (readonly [number, number])[] = [[-20, -8], [-78, 56], [62, -12], [-62, -18], [96, 20], [-96, 8], [24, -40], [116, 70], [-36, 70], [52, 40], [-4, 56], [86, -52]];
/** Alrededor del fuego. */
const RONDA: readonly (readonly [number, number])[] = [[-28, 4], [28, 6], [-18, -18], [18, -18], [-22, 22], [22, 24], [0, 32], [-44, -4], [44, -8], [2, -28], [-40, 34], [40, 36]];
const mirar = (dx: number, dy: number): Mirada => (Math.abs(dx) > Math.abs(dy) ? { vista: 'costado', espejo: dx < 0, paso: 0 } : { vista: dy < 0 ? 'espalda' : 'frente', espejo: false, paso: 0 });
const horaDe = (minuto: number): number => Math.floor((minuto % MINUTOS_DIA) / 60);
export const esNoche = (minuto: number): boolean => { const h = minuto % MINUTOS_DIA; return h >= CUATRERO.desde || h < CUATRERO.hasta; };

export function figuraDe(m: Mundo, q: Suelto, i: number): Figurante {
  const h = horaDe(m.minuto);
  const fuego = h >= 19 || h < 6;
  const duerme = (h >= 23 || h < 5) && i % 3 !== 2;
  const [dx, dy] = fuego ? RONDA[i % RONDA.length]! : DIA[i % DIA.length]!;
  return {
    id: `sueltos:${q.id}`, aspecto: q.aspecto, pos: en(q.k, dx, dy), mirada: fuego ? mirar(-dx, -dy) : mirar(i % 2 ? 1 : -1, i % 3 ? 2 : 0),
    caballo: -1, marcha: 'quieto', arma: 'nada', postura: duerme ? 'acostado' : fuego || i % 4 === 3 ? 'agachado' : 'parado',
  };
}
/** El que sale con vos de noche: un paso atrás. */
function compinche(m: Mundo): Figurante | null {
  const s = m.sueltos.salida;
  const q = s && sueltoDe(s.quien);
  if (!q) return null;
  const { pos, mirada } = m.jugador;
  return {
    id: `sueltos:salida:${q.id}`, aspecto: q.aspecto, pos: { x: pos.x + (mirada.espejo ? 22 : -22), y: pos.y + 8 }, mirada: { ...mirada },
    caballo: -1, marcha: 'quieto', arma: 'facon', postura: 'parado',
  };
}

const NADA: readonly never[] = [];
/** Lo que hay que dibujar cerca de quien juega. */
export function figurantesSueltos(m: Mundo): readonly Figurante[] {
  const k = rancherioCerca(m);
  const va = m.sueltos.salida ? compinche(m) : null;
  if (k < 0) return va ? [va] : NADA;
  const r = vecinosDe(m, k).filter((q) => q.id !== m.sueltos.salida?.quien).map((q, i) => figuraDe(m, q, i));
  return va ? [...r, va] : r;
}

/** Ranchos, tendal, fogón, trastos y perro, sin lo que caiga encima de algo tuyo. */
export function cosasDe(m: Mundo, k: number): Utileria[] {
  const cosa = (i: string, cuadro: string, [x, y]: readonly [number, number], mas: Partial<Utileria> = {}): Utileria =>
    ({ id: `sueltos:${k}:${i}`, cuadro, pos: en(k, x, y), espejo: false, ...mas });
  const r = [
    ...LUGARES.ranchos.slice(0, tamano(k, m.minuto).ranchos).map((p, i) => cosa(`r${i}`, `rancho-lata-${(i + k) % 2}`, p, { base: [26, 14], espejo: p[0] > 40 })),
    cosa('tendal', 'tendal-pobre', LUGARES.tendal, { base: [22, 4] }),
    cosa('fogata', 'fogata', LUGARES.fogon, { cuadros: 3, base: [8, 6] }),
    cosa('trastos', 'trastos', LUGARES.trastos, { base: [10, 6] }),
    cosa('perro', 'perro-flaco', LUGARES.perro),
  ];
  return m.obras.length ? r.filter((u) => !m.obras.some((o) => Math.abs(o.pos.x - u.pos.x) < 90 && Math.abs(o.pos.y - u.pos.y) < 90)) : r;
}
export function utileriaSueltos(m: Mundo): readonly Utileria[] {
  const k = rancherioCerca(m);
  return k < 0 ? NADA : cosasDe(m, k);
}

// ---------- El botón ----------
const manos = new WeakMap<Mundo, number>();
const ver = (vista: string, rotulo: string, dato?: string): AccionCampana => ({ tipo: 'verCampana', de: 'sueltos', vista, rotulo, ...(dato ? { dato } : {}) });

/** Con quién se puede conversar desde donde se está. */
export function cercaDe(m: Mundo, k: number): Suelto | null {
  let mejor: Suelto | null = null;
  let d: number = RANCHERIO.hablar;
  vecinosDe(m, k).filter((q) => q.id !== m.sueltos.salida?.quien).forEach((q, i) => {
    const p = figuraDe(m, q, i).pos;
    const e = Math.hypot(p.x - m.jugador.pos.x, p.y - m.jugador.pos.y);
    if (e <= d) { d = e; mejor = q; }
  });
  return mejor;
}
const lejosDeCasa = (m: Mundo): boolean => {
  const c = rancherios()[sueltoDe(m.sueltos.salida!.quien)!.k]!;
  return Math.hypot(c.x - m.jugador.pos.x, c.y - m.jugador.pos.y) > CUATRERO.lejos;
};
/** Lo que ofrece el botón, a pie o a caballo. */
export function accionSueltos(m: Mundo): AccionCampana | null {
  if (m.cabildo.preso) return null;
  // A la partida se la atiende primero.
  if (m.cruce && Math.hypot(m.cruce.pos.x - m.jugador.pos.x, m.cruce.pos.y - m.jugador.pos.y) <= CRUCE.alcance) return null;
  if (m.sueltos.salida && !montado(m) && lejosDeCasa(m) && hiloCerca(m, m.jugador.pos)) return { tipo: 'gesta', de: 'sueltos', rotulo: 'Cortar el hilo', avance: manos.get(m) ?? null };
  const k = rancherioCerca(m, 260);
  if (k < 0) return null;
  const q = cercaDe(m, k);
  if (q) return ver('gente', q.nombre, q.id);
  const c = rancherios()[k]!;
  return Math.hypot(c.x - m.jugador.pos.x, c.y - m.jugador.pos.y) < RANCHERIO.fogon ? ver('fogon', 'El fogón', idRancherio(k)) : null;
}

// ---------- Cuatrerear ----------
/** Si se oye, cuesta. */
function oido(m: Mundo): void {
  m.buscado = Math.min(100, m.buscado + CUATRERO.buscado);
  m.fama = Math.max(-100, m.fama + CUATRERO.fama);
  cartel(m, TRAMA.oido);
  if (azar(m) < CUATRERO.preso) prender(m, 'cuero');
}
/** El hilo, la vaca y el reparto. cortar: quien corta el alambre. false: no había qué cortar. */
export function cuatrerear(m: Mundo, cortar: (m: Mundo, cerca: Punto) => boolean = (w, p) => cortarAlambre(w, p, true)): boolean {
  const s = m.sueltos.salida;
  const q = s && sueltoDe(s.quien);
  if (!q) return false;
  if (!cortar(m, m.jugador.pos)) { cartel(m, TRAMA.sinHilo); return false; }
  m.sueltos.salida = null;
  // La más a mano que tenga dueño; si no se ve ninguna, es una del otro lado.
  const { x, y } = m.jugador.pos;
  const i = m.vacas.findIndex((v) => v.conDueno && !v.mia && v.estado === 'suelta' && Math.hypot(v.pos.x - x, v.pos.y - y) < 500);
  if (i >= 0) m.vacas.splice(i, 1);
  if (dar(m, 'carneCruda', CUATRERO.carne)) avisar(m, { tipo: 'consiguio', articulo: 'carneCruda', cantidad: CUATRERO.carne });
  querer(m, idRancherio(q.k), CUATRERO.trato);
  m.vida.robos++;
  cartel(m, TRAMA.limpio);
  apuntar(m, `Sacaste una vaca ajena con ${q.nombre}.`);
  if (azar(m) < CUATRERO.oida) oido(m);
  return true;
}
/** Con la gesta a la vista, cada cuadro: nueva es el toque recién hecho. true: las manos están ocupadas y no se anda. */
export function gestarSueltos(m: Mundo, orden: Orden, nueva: boolean, dt: number): boolean {
  // Un apretón que ya falló no vuelve a empezar solo.
  if (!orden.accion || !m.sueltos.salida || (!nueva && !manos.has(m))) { manos.delete(m); return false; }
  const va = (manos.get(m) ?? 0) + dt / CUATRERO.cortar;
  if (va < 1) manos.set(m, va);
  else { manos.delete(m); cuatrerear(m); }
  return true;
}

// ---------- Cada cuadro y con el reloj ----------
const frenan = new WeakMap<Mundo, { clave: string; donde: Punto }>();
/** Cuando cambia lo que está quieto y estorba, se avisa a los choques y a los caminos. */
function anotar(m: Mundo): void {
  const k = rancherioCerca(m);
  const antes = frenan.get(m);
  if (k < 0 && !antes) return;
  const cosas = k < 0 ? [] : cosasDe(m, k).filter((u) => u.base);
  const clave = cosas.length ? `${k}:${cosas.map((u) => u.id).join('|')}` : '';
  if (clave === (antes?.clave ?? '')) return;
  anotarUtileria(m, 'sueltos', cosas);
  if (antes) { cambioEn(m, antes.donde, 320); frenan.delete(m); }
  if (!clave) return;
  const donde = rancherios()[k]!;
  frenan.set(m, { clave, donde });
  cambioEn(m, donde, 320);
}

const andar = new WeakMap<Mundo, { pos: Punto; llevo: number; minuto: number }>();
/** El gobierno de Latorre recorre más seguido: el que anda por el campo se los cruza. */
function recorrer(m: Mundo, dt: number): void {
  if (!enLatorre(m.minuto) || m.cruce || m.jugador.durmiendo || m.cabildo.preso) return;
  const { x, y } = m.jugador.pos;
  let v = andar.get(m);
  if (!v) andar.set(m, (v = { pos: { x, y }, llevo: 0, minuto: m.minuto }));
  const anduvo = x !== v.pos.x || y !== v.pos.y;
  v.pos = { x, y };
  const enElPago = x > -400 && y > -400 && x < 2448 && y < 1936;
  if (!anduvo || enElPago || rancherioCerca(m, 300) >= 0) return;
  v.llevo += dt * (orillaCamino(x, y) < 40 ? 1 : CRUCE.campo);
  if (v.llevo >= VAGO.cada && hacerCruce(m, 'partida')) v.llevo = 0;
}
export function moverSueltos(m: Mundo, dt: number): void {
  anotar(m);
  recorrer(m, dt);
}
export function correrSueltos(m: Mundo, _antes: number): void {
  const s = m.sueltos;
  if (s.conchabo && s.conchabo.hasta <= m.minuto) s.conchabo = null;
  if (s.salida && (m.minuto >= s.salida.hasta || m.cabildo.preso)) {
    s.salida = null;
    if (!m.cabildo.preso) cartel(m, TRAMA.amanece);
  }
}

// ---------- Pedidos ----------
function querer(m: Mundo, id: string, cuanto: number): void {
  m.sueltos.trato[id] = Math.max(-100, Math.min(100, (m.sueltos.trato[id] ?? 0) + cuanto));
}
export const delatado = (m: Mundo, k: number): boolean => m.sueltos.delatados.includes(idRancherio(k));

/** Lo primero que se puede convidar, lo que se pasa antes. */
const SE_DA: readonly Articulo[] = ['carneAsada', 'carneCruda', 'leche', 'pan', 'queso', 'galleta', 'charque'].filter((a): a is Articulo => (ARTICULOS as readonly string[]).includes(a));
export function comidaQueDar(m: Mundo): number {
  for (const a of SE_DA) {
    const i = m.jugador.bolsa.findIndex((b) => b.articulo === a && !pasada(b, m.minuto));
    if (i >= 0) return i;
  }
  return -1;
}
function recibir(m: Mundo, q: Suelto, cuanto: number): boolean {
  m.sueltos.dados[q.id] = Math.min(99, (m.sueltos.dados[q.id] ?? 0) + 1);
  querer(m, idRancherio(q.k), cuanto);
  cartel(m, q.que.gracias);
  return true;
}
export function porQueNoFogon(m: Mundo, k: number): string | null {
  if (delatado(m, k) || (m.sueltos.trato[idRancherio(k)] ?? 0) < DAR.fogon) return NEGADO;
  const h = m.minuto % MINUTOS_DIA;
  return h >= FOGON.desde || h < FOGON.amanece ? null : '«Es temprano. Volvé cuando baje el sol.»';
}
/** El que está a mano y todavía vive ahí. */
function deFrente(m: Mundo, id: string): Suelto | null {
  const k = rancherioCerca(m, 260);
  const q = sueltoDe(id);
  if (!q || q.k !== k) return null;
  const i = vecinosDe(m, k).findIndex((v) => v.id === id);
  if (i < 0) return null;
  const p = figuraDe(m, q, i).pos;
  return Math.hypot(p.x - m.jugador.pos.x, p.y - m.jugador.pos.y) <= RANCHERIO.hablar * 2 ? q : null;
}

const fogon = new WeakSet<Mundo>();
export function pedidoSueltos(m: Mundo, p: PedidoCampana): boolean {
  if (m.jugador.durmiendo || m.cabildo.preso || m.muerte || !hayRancherios(m.minuto)) return false;
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  const dato = String(p.dato ?? '');
  if (p.que === 'fogon') {
    const k = rancherioCerca(m, 260);
    if (k < 0 || dato !== idRancherio(k)) return false;
    const porQue = porQueNoFogon(m, k);
    if (porQue) return no(porQue);
    fogon.add(m);
    return true;
  }
  const q = deFrente(m, dato);
  if (!q) return false;
  if (delatado(m, q.k)) return no(ALCAHUETE[q.n % ALCAHUETE.length]!);
  switch (p.que) {
    case 'comida': {
      const i = comidaQueDar(m);
      if (i < 0) return no('No tenés comida que dar.');
      gastar(m, i);
      return recibir(m, q, DAR.comida);
    }
    case 'plata': case 'mucha': {
      const i = p.que === 'plata' ? 0 : 1;
      const cuanto = DAR.reales[i]!;
      if (m.jugador.plata < cuanto) return no(`No te alcanza: son ${reales(cuanto)}.`);
      m.jugador.plata -= cuanto;
      return recibir(m, q, DAR.plata[i]!);
    }
    case 'sumar': {
      if (!q.que.suma) return false;
      if (!rancho(m)) return no('«¿A qué rancho? Primero tené uno.»');
      const porQue = porQueNo(m, q.id);
      if (porQue) return no(porQue);
      return proponer(m, q.id);
    }
    case 'voy': case 'negar': case 'soplar': {
      if (!q.que.cuatrea || !esNoche(m.minuto) || m.sueltos.salida) return false;
      if (p.que === 'negar') { cartel(m, TRAMA.no); return true; }
      if (p.que === 'soplar') {
        const id = idRancherio(q.k);
        m.sueltos.delatados.push(id);
        m.sueltos.trato[id] = -100;
        m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + CUATRERO.soplo);
        m.buscado = Math.max(0, m.buscado - CUATRERO.olvida);
        cartel(m, TRAMA.soplo);
        apuntar(m, `Fuiste a la partida con el cuento de ${q.nombre}.`);
        return true;
      }
      const hoy = Math.floor(m.minuto / MINUTOS_DIA) * MINUTOS_DIA;
      const h = m.minuto - hoy;
      m.sueltos.salida = { quien: q.id, hasta: hoy + (h >= CUATRERO.desde ? MINUTOS_DIA : 0) + CUATRERO.hasta + 60 };
      cartel(m, TRAMA.va);
      return true;
    }
    default: return false;
  }
}

/** Lo que lleva tiempo: la noche en el fogón y el mes de obra pública. */
export function trasSueltos(m: Mundo, p: Pedido, pasar: (m: Mundo, minutos: number) => void): void {
  if (p.tipo === 'cruce') pasarObra(m, pasar);
  if (p.tipo !== 'campana' || p.de !== 'sueltos' || !fogon.delete(m)) return;
  const h = m.minuto % MINUTOS_DIA;
  m.jugador.durmiendo = true;
  pasar(m, (FOGON.amanece - h + MINUTOS_DIA) % MINUTOS_DIA);
  m.jugador.durmiendo = false;
  const c = m.jugador.cuerpo;
  c.comida = Math.min(100, c.comida + FOGON.comida);
  c.sueno = Math.max(c.sueno, 90);
  c.calor = Math.max(c.calor, 80);
  cartel(m, 'Dormiste junto al fogón. Te tocó un guiso y la mitad de un cuero para taparte.');
}

/** Quien sigue en la familia hereda cómo lo tienen, para bien y para mal. */
export function heredarSueltos(m: Mundo, sigue: boolean): void {
  const { trato, delatados } = m.sueltos;
  m.sueltos = { ...nuevos(), ...(sigue ? { trato, delatados } : {}) };
  manos.delete(m);
}

export function validarSueltos(dato: unknown, m: Mundo): void {
  const s = propio(dato, 'sueltos');
  const c = propio(s, 'conchabo');
  const patron = propio(c, 'patron');
  const v = propio(s, 'salida');
  const quien = propio(v, 'quien');
  const ids = Array.from({ length: RANCHERIO.cuantos }, (_, k) => idRancherio(k));
  const trato: Record<string, number> = {};
  const dados: Record<string, number> = {};
  for (const id of ids) {
    const t = entero(propio(propio(s, 'trato'), id), -100, 100, 0);
    if (t) trato[id] = t;
    for (let n = 0; n < GENTE.length; n++) {
      const d = entero(propio(propio(s, 'dados'), `${id}:${n}`), 1, 99, 0);
      if (d) dados[`${id}:${n}`] = d;
    }
  }
  const hasta = num(propio(c, 'hasta'), 0, m.minuto + 100 * MINUTOS_DIA, 0);
  const sale = num(propio(v, 'hasta'), 0, m.minuto + MINUTOS_DIA, 0);
  m.sueltos = {
    version: 1,
    conchabo: hasta > m.minuto && typeof patron === 'string' ? { hasta, patron: patron.slice(0, 40) } : null,
    avisado: bool(propio(s, 'avisado')),
    trato, dados,
    delatados: [...new Set(lista(propio(s, 'delatados'), RANCHERIO.cuantos).filter((d): d is string => ids.includes(d as string)))],
    salida: sale > m.minuto && typeof quien === 'string' && sueltoDe(quien)?.que.cuatrea ? { quien, hasta: sale } : null,
  };
}
