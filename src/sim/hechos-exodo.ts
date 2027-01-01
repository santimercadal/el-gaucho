/** 1811: la columna del Cerrito al Ayuí. Dónde está sale del reloj; el recorrido es siempre el mismo, por los caminos reales. */
import { cartel } from './avisos.ts';
import { gastar } from './bolsa.ts';
import { EXODO, minutoDelMes } from './campanas.ts';
import { turna } from './charla-oficios.ts';
import { labia } from './destrezas.ts';
import { lugarLibre, choque } from './vivo.ts';
import { apuntarHecho } from './hechos.ts';
import { ASPECTOS, aLado, alguien, comidaQueDar, cosa, dist, mirarHacia, seco, sumarFama } from './hechos-comun.ts';
import { COLUMNA, SITUACION } from './numeros-hechos.ts';
import { CAMINOS_REALES, elPueblo, type Punto } from './pais.ts';
import { MINUTOS_DIA, azar } from './tiempo.ts';
import { SITUACIONES, type Situacion } from './tipos-hechos.ts';
import type { Figurante, Utileria } from './tipos-campana.ts';
import type { Mundo } from './tipos.ts';

export const CERRITO: Punto = { x: 9670, y: 35000 };
const AYUI: Punto = { x: -30417, y: -58373 };

// ---------- El recorrido ----------
type Ruta = { puntos: Punto[]; hasta: number[]; largo: number };
let ruta: Ruta | null = null;
const cercano = (l: readonly Punto[], p: Punto): number => l.reduce((i, q, j) => (dist(q, p) < dist(l[i]!, p) ? j : i), 0);
/** Del Cerrito por Canelones, San José, Trinidad, Mercedes, Paysandú y Salto. [a verificar: el camino que hizo] */
export function recorrido(): Ruta {
  if (ruta) return ruta;
  const [montevideo, canelones, sur] = [CAMINOS_REALES[0]!, CAMINOS_REALES[2]!, CAMINOS_REALES[5]!];
  const puntos = [
    CERRITO,
    ...montevideo.slice(cercano(montevideo, CERRITO), cercano(montevideo, elPueblo('canelones').pos) + 1),
    ...canelones.slice(1, cercano(canelones, elPueblo('sanjose').pos) + 1),
    ...sur.slice(1, cercano(sur, elPueblo('salto').pos) + 1),
    AYUI,
  ];
  const hasta = [0];
  for (let i = 1; i < puntos.length; i++) hasta.push(hasta[i - 1]! + dist(puntos[i - 1]!, puntos[i]!));
  return (ruta = { puntos, hasta, largo: hasta[hasta.length - 1]! });
}
/** El punto a d píxeles de la salida. */
export function enRuta(d: number): Punto {
  const { puntos, hasta, largo } = recorrido();
  const q = Math.max(0, Math.min(largo, d));
  let a = 0;
  let b = puntos.length - 1;
  while (b - a > 1) { const c = (a + b) >> 1; if (hasta[c]! <= q) a = c; else b = c; }
  const t = (q - hasta[a]!) / (hasta[b]! - hasta[a]! || 1);
  return { x: puntos[a]!.x + (puntos[b]!.x - puntos[a]!.x) * t, y: puntos[a]!.y + (puntos[b]!.y - puntos[a]!.y) * t };
}

// ---------- El reloj ----------
const SALE = minutoDelMes(EXODO.sale);
const DIAS = EXODO.llega - EXODO.sale;
/** Cuando se planta el último fogón. */
export const LLEGA = SALE + (DIAS - 1) * MINUTOS_DIA + COLUMNA.para * 60;
/** Hay columna en el camino. */
export const enMarcha = (minuto: number): boolean => minuto >= SALE && minuto < LLEGA;
const hora = (minuto: number): number => (minuto % MINUTOS_DIA) / 60;
export const andan = (minuto: number): boolean => enMarcha(minuto) && hora(minuto) >= COLUMNA.sale && hora(minuto) < COLUMNA.para;
/** Cuánto anduvo la punta, en píxeles: parejo de día, quieta de noche. */
export function avanceColumna(minuto: number): number {
  if (minuto < SALE) return 0;
  const t = minuto - SALE;
  const dias = Math.floor(t / MINUTOS_DIA);
  const delDia = Math.max(0, Math.min(1, (t / 60 - dias * 24 - COLUMNA.sale) / (COLUMNA.para - COLUMNA.sale)));
  return recorrido().largo * Math.min(1, (dias + delDia) / DIAS);
}
export const puntaColumna = (minuto: number): Punto => enRuta(avanceColumna(minuto));

/** ¿Está a la vista? La punta o la cola. */
export function cercaColumna(m: Mundo, radio: number = COLUMNA.cerca): boolean {
  if (!enMarcha(m.minuto)) return false;
  const s = avanceColumna(m.minuto);
  return dist(enRuta(s), m.jugador.pos) < radio || dist(enRuta(s - 200), m.jugador.pos) < radio;
}

// ---------- Lo que se ve ----------
const PASOS_DE = [0, 1, 0, 2] as const;
const GENTE = ['paisana', 'paisano', 'liberto', 'morena', 'guarani', 'vieja', 'paisana', 'paisano', 'guarani', 'morena', 'liberto', 'paisana', 'vieja', 'paisano', 'guarani'] as const;
/** Hacia dónde va el camino a esa altura. */
const rumbo = (d: number): Punto => { const a = enRuta(d - 6); const b = enRuta(d + 6); const l = dist(a, b) || 1; return { x: (b.x - a.x) / l, y: (b.y - a.y) / l }; };

function marchando(s: number): { figurantes: Figurante[]; utileria: Utileria[] } {
  const figurantes: Figurante[] = [];
  const utileria: Utileria[] = [];
  const paso = (i: number): 0 | 1 | 2 => PASOS_DE[(Math.floor(s / 6) + i) % 4]!;
  const en = (d: number, costado: number): [Punto, Punto] => {
    const r = rumbo(d);
    return [aLado(enRuta(d), -r.y * costado, r.x * costado), r];
  };
  const jinete = (id: string, d: number, costado: number, aspecto: 'paisano' | 'liberto', pelaje: number): void => {
    const [p, r] = en(d, costado);
    figurantes.push(alguien(id, ASPECTOS[aspecto](), p, { mirada: mirarHacia(r.x, r.y), caballo: pelaje, marcha: 'paso' }));
  };
  // Toda la columna mira para el mismo lado, aunque el camino culebree.
  const espejo = enRuta(s + 100).x < enRuta(s - 500).x;
  jinete('guia', s + 30, 0, 'paisano', 0);
  for (let i = 0; i < COLUMNA.carretas; i++) {
    const d = s - 40 - i * COLUMNA.hueco;
    const [p] = en(d, 0);
    utileria.push(cosa(`carreta-${i}`, 'carreta', p, { cuadros: 2, espejo }));
    // La yunta va en la lanza, al costado del dibujo, y no arriba de la carreta.
    utileria.push(cosa(`yunta-${i}`, 'buey', aLado(p, espejo ? -50 : 50, 2), { cuadros: 3, espejo }));
  }
  GENTE.forEach((q, i) => {
    const d = s - 20 - i * 40;
    const [p, r] = en(d, i % 2 ? 56 : -56);
    figurantes.push(alguien(`a-pie-${i}`, ASPECTOS[q](), p, { mirada: mirarHacia(r.x, r.y, paso(i)) }));
  });
  const cola = s - 40 - COLUMNA.carretas * COLUMNA.hueco;
  jinete('arreo-0', cola - 30, -34, 'liberto', 1);
  jinete('arreo-1', cola - 90, 30, 'paisano', 0);
  for (let i = 0; i < 4; i++) utileria.push(cosa(`arreo-${i}`, 'buey', en(cola - 20 - i * 22, i % 2 ? 14 : -10)[0], { cuadros: 3, espejo: rumbo(cola).x < 0 }));
  return { figurantes, utileria };
}

/** El medio del campamento de la noche. */
export const fogonColumna = (minuto: number): Punto => aLado(puntaColumna(minuto), 60, 30);
const CARROS: readonly [number, number][] = [[-130, -50], [-60, -90], [30, -96], [120, -60], [-140, 40], [150, 44]];
function acampando(c: Punto): { figurantes: Figurante[]; utileria: Utileria[] } {
  const utileria: Utileria[] = [
    cosa('fogata-0', 'fogata', c, { cuadros: 3, base: [8, 6] }),
    cosa('fogata-1', 'fogata', aLado(c, 96, 40), { cuadros: 3, base: [8, 6] }),
  ];
  CARROS.forEach(([dx, dy], i) => {
    const p = aLado(c, dx, dy);
    if (p.x !== Math.round(c.x) || p.y !== Math.round(c.y)) utileria.push(cosa(`carreta-${i}`, 'carreta-0', p, { base: [20, 10], espejo: dx > 0 }));
  });
  for (let i = 0; i < 4; i++) utileria.push(cosa(`arreo-${i}`, 'buey-0', aLado(c, -190 - (i % 2) * 24, -20 + i * 22), {}));
  const figurantes = GENTE.map((q, i) => {
    const fuego = i < 10 ? c : { x: c.x + 96, y: c.y + 40 };
    const angulo = ((i % 10) / (i < 10 ? 10 : 5)) * Math.PI * 2;
    const p = aLado(fuego, Math.cos(angulo) * 34, Math.sin(angulo) * 24);
    // La postura va con la cara, para no sumar texturas.
    return alguien(`a-pie-${i}`, ASPECTOS[q](), p, { mirada: mirarHacia(c.x - p.x, c.y - p.y), postura: q === 'paisana' || q === 'liberto' || q === 'vieja' ? 'agachado' : 'parado' });
  });
  figurantes.push(alguien('guia', ASPECTOS.paisano(), aLado(c, -44, 6), { mirada: { vista: 'costado', espejo: false, paso: 0 } }));
  return { figurantes, utileria };
}

function situacionVista(m: Mundo): { figurantes: Figurante[]; utileria: Utileria[] } {
  const q = m.gesta.exodo.ahora;
  const nada = { figurantes: [], utileria: [] };
  if (!q || dist(q.pos, m.jugador.pos) > COLUMNA.cerca) return nada;
  const { pos } = q;
  const junto = (dx: number, dy: number): Punto => aLado(pos, dx, dy);
  switch (q.que) {
    case 'rueda': return { utileria: [cosa('rota', 'carreta-rota', pos, { base: [20, 10] })], figurantes: [alguien('rueda', ASPECTOS.paisano(), junto(28, 6), { postura: 'agachado' })] };
    case 'buey': return { utileria: [cosa('perdido', 'buey-0', pos)], figurantes: [] };
    case 'parto': return { utileria: [cosa('reparo', 'toldito', junto(-6, -10))], figurantes: [alguien('madre', ASPECTOS.paisana(), pos, { postura: 'acostado', signo: 'pide' }), alguien('comadre', ASPECTOS.morena(), junto(22, 4), { postura: 'agachado' })] };
    case 'entierro': return { utileria: [cosa('finado', 'tapado', pos)], figurantes: [alguien('viuda', ASPECTOS.vieja(), junto(22, -6), { postura: 'agachado' }), alguien('hijo', ASPECTOS.guarani(), junto(-24, 2))] };
    case 'vuelve': return { utileria: [cosa('vuelta', 'carreta-0', junto(-34, -6), { base: [20, 10] })], figurantes: [alguien('vuelve', ASPECTOS.canario(), pos, { signo: 'pide' })] };
    default: return { utileria: [], figurantes: [alguien('madre', ASPECTOS.guarania(), pos, { postura: 'agachado', signo: 'pide' }), alguien('padre', ASPECTOS.guarani(), junto(20, -4), { postura: 'agachado' })] };
  }
}

export function vistaExodo(m: Mundo): { figurantes: Figurante[]; utileria: Utileria[] } {
  const suelta = situacionVista(m);
  if (!cercaColumna(m)) return suelta;
  const c = andan(m.minuto) ? marchando(avanceColumna(m.minuto)) : acampando(fogonColumna(m.minuto));
  return { figurantes: [...c.figurantes, ...suelta.figurantes], utileria: [...c.utileria, ...suelta.utileria] };
}

/** A quién se le habla para irse con ellos o dejarlos: el que guía. */
export const guiaColumna = (minuto: number): Punto => (andan(minuto) ? enRuta(avanceColumna(minuto) + 30) : aLado(fogonColumna(minuto), -44, 6));

// ---------- Lo que pasa ----------
function lugarDe(m: Mundo, que: Situacion): Punto {
  const d = avanceColumna(m.minuto) - 200;
  const r = rumbo(d);
  const lejos = que === 'buey' ? 230 : 56;
  const lado = azar(m) < 0.5 ? 1 : -1;
  const base = enRuta(d);
  for (const k of [lado, -lado]) {
    const p = { x: Math.round(base.x - r.y * lejos * k), y: Math.round(base.y + r.x * lejos * k) };
    if (seco(p)) return lugarLibre(p, choque(m));
  }
  return { x: Math.round(base.x), y: Math.round(base.y) };
}

function terminar(m: Mundo): void { m.gesta.exodo.ahora = null; }

export function correrExodo(m: Mundo, antes: number): void {
  const e = m.gesta.exodo;
  if (e.va && m.minuto >= LLEGA) {
    e.va = false;
    if (dist(enRuta(recorrido().largo), m.jugador.pos) < COLUMNA.cerca * 2) {
      apuntarHecho(m, 'Llegaste al Ayuí con la columna.', true);
      cartel(m, 'El río, y del otro lado, nada propio. Acá se acampa.');
    } else cartel(m, 'La columna llegó al Ayuí sin vos.');
  }
  if (antes < SALE && m.minuto >= SALE && dist(CERRITO, m.jugador.pos) < COLUMNA.cerca) apuntarHecho(m, 'Viste salir la columna del Cerrito.', true);
  const q = e.ahora;
  if (q && (m.minuto - q.desde > COLUMNA.espera || dist(q.pos, m.jugador.pos) > COLUMNA.olvida)) terminar(m);
  if (!enMarcha(m.minuto) || !cercaColumna(m)) return;
  if (!m.gesta.hizo.includes('vioExodo')) {
    m.gesta.hizo.push('vioExodo');
    apuntarHecho(m, 'Viste pasar la columna que va con Artigas.', true);
    m.gesta.sabe.push('exodo');
  }
  if (e.ahora || m.jugador.durmiendo || m.minuto < e.proxima || !cercaColumna(m, COLUMNA.situacion)) return;
  const quedan = SITUACIONES.filter((s) => !e.hechas.includes(s));
  if (!quedan.length) return;
  const que = quedan[Math.floor(azar(m) * quedan.length)]!;
  e.hechas.push(que);
  e.ahora = { que, pos: lugarDe(m, que), desde: m.minuto };
  e.proxima = m.minuto + COLUMNA.cada;
  cartel(m, SITUACION[que].empieza);
}

/** Se terminó la tarea de manos. */
export function cumplirSituacion(m: Mundo): void {
  const q = m.gesta.exodo.ahora;
  if (!q || !SITUACION[q.que].segundos) return;
  const s = SITUACION[q.que];
  cartel(m, s.termina);
  sumarFama(m, s.fama);
  m.gesta.exodo.ayudas++;
  if (q.que === 'parto') apuntarHecho(m, 'Ayudaste en un parto, en el Éxodo.', true);
  if (q.que === 'entierro') apuntarHecho(m, 'Enterraste a alguien en el camino del Éxodo.', true);
  terminar(m);
}

export type RespuestaExodo = 'seguir' | 'volver' | 'darComida' | 'convencer' | 'despedir' | 'noDar';
export function pedidoExodo(m: Mundo, que: RespuestaExodo): boolean {
  const e = m.gesta.exodo;
  const q = e.ahora;
  const cerca = (p: Punto): boolean => dist(p, m.jugador.pos) < 90;
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (que === 'seguir' || que === 'volver') {
    if (!enMarcha(m.minuto) || e.va === (que === 'seguir')) return false;
    if (!cerca(guiaColumna(m.minuto))) return no('Arrimate a la columna.');
    e.va = que === 'seguir';
    if (e.va) apuntarHecho(m, 'Te fuiste con la columna de Artigas.', true);
    cartel(m, e.va ? '«Ponete donde quieras. Acá no sobra nada, pero se comparte.»' : '«Andá nomás. Cada cual sabe lo que deja atrás.»');
    return true;
  }
  if (!q || SITUACION[q.que].segundos || !cerca(q.pos)) return false;
  if (que === 'darComida') {
    const i = comidaQueDar(m);
    if (i < 0) return no('No llevás nada de comer.');
    gastar(m, i);
    sumarFama(m, 3);
    e.ayudas++;
    cartel(m, q.que === 'vuelve' ? '«Para el camino. Gracias. No me mire así, que ya me miro yo.»' : turna(m, 'columna', ['«Que no le falte nunca. Los gurises comen primero.»', '«Ayer les dije que hoy comían. Gracias por no dejarme mentir.»']));
    terminar(m);
    return true;
  }
  if (q.que === 'compartir') {
    if (que !== 'noDar') return false;
    cartel(m, '«Está bien. Acá cada cual cuida lo suyo.»');
  } else if (que === 'convencer') {
    const sigue = azar(m) < 0.4 + m.fama / 250 + labia(m);
    if (sigue) { sumarFama(m, 2); e.ayudas++; }
    cartel(m, sigue ? 'Dio vuelta los bueyes otra vez. Sin ganas, pero los dio vuelta.' : '«Tengo la siembra y una madre que no camina. Me vuelvo.»');
  } else if (que === 'despedir') cartel(m, '«Suerte a ustedes, que la van a precisar.»');
  else return false;
  terminar(m);
  return true;
}

/** «Marchar con ellos»: cuántos minutos faltan para el fogón, o 0 si no se puede. */
export function hastaElFogon(minuto: number): number {
  return andan(minuto) ? Math.ceil(minuto - (minuto % MINUTOS_DIA) + COLUMNA.para * 60 - minuto) : 0;
}
/** Te deja junto al fogón, con tu caballo y tu perro. */
export function llegarAlFogon(m: Mundo): void {
  const p = lugarLibre(aLado(fogonColumna(m.minuto), -60, 20), choque(m));
  m.jugador.pos = { ...p };
  for (const c of m.caballos) if (c.estado === 'montado') c.pos = { ...p }; else if (c.estado === 'sigue') c.pos = lugarLibre({ x: p.x - 24, y: p.y + 10 }, choque(m));
  if (m.perro.estado === 'sigue') m.perro.pos = { x: p.x + 12, y: p.y + 8 };
}
