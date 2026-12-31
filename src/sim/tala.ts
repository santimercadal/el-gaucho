/** El monte: talar, los árboles que caen, el monte que vuelve y la paja del pajonal. */
import { avisar, cartel } from './avisos.ts';
import { dar, desgastar, tiene, tieneCuchillo, tieneFilo } from './bolsa.ts';
import { danar } from './cuerpo.ts';
import { aprendeVos } from './destrezas.ts';
import { DESTREZA } from './numeros-gente.ts';
import { entero, lista, num, propio, uno } from './guardado.ts';
import { dist, indiceDe, cortado, pajonalEn } from './lugares.ts';
import { adentroDe, objeto as elObjeto, type Punto } from './mapa.ts';
import { dejarEn } from './montones.ts';
import { PAJA, TALA, TOPES } from './numeros.ts';
import { pisaObra } from './obras.ts';
import { azar } from './tiempo.ts';
import type { AccionPosible, Arbol, Articulo, Bulto, Mundo, Tarea } from './tipos.ts';
import { ULTIMO_ID } from './zonas.ts';
import { cambioEn, choque, lugarLibre, ranchosDe, sacarDeEncima } from './vivo.ts';

/** Con la yarará más cerca que esto, va primero ella que la paja. */
const OJO_VIBORA = 30;
/** De dónde se sacan piedras o varas a mano. */
const esDeJuntar = (tipo: string | undefined): boolean => tipo === 'piedra' || tipo === 'roca' || (ESPECIES as readonly (string | undefined)[]).includes(tipo);
type Especie = keyof typeof TALA.golpes;
const ESPECIES = Object.keys(TALA.golpes) as Especie[];
const arbolesCerca = indiceDe(ESPECIES);
const especie = (objeto: number): Especie | undefined => ESPECIES.find((e) => e === elObjeto(objeto)?.tipo);

/** El rato que se lleva en un trabajo sostenido (hachazo, paja, arreglo, cosecha). No se guarda. */
const trabajos = new WeakMap<Mundo, { clave: string; t: number }>();
export const avanceDe = (m: Mundo, tarea: Tarea, id: number, total: number): number => {
  const w = trabajos.get(m);
  return w?.clave === `${tarea}:${id}` ? Math.min(1, w.t / total) : 0;
};
/** Suma tiempo; true al completar "total" segundos, y vuelve a empezar. */
export function sumarTrabajo(m: Mundo, tarea: Tarea, id: number, dt: number, total: number): boolean {
  const clave = `${tarea}:${id}`;
  let w = trabajos.get(m);
  if (w?.clave !== clave) trabajos.set(m, (w = { clave, t: 0 }));
  w.t += dt;
  if (w.t < total - 1e-6) return false;
  trabajos.delete(m);
  return true;
}
export const soltarTrabajo = (m: Mundo): void => { trabajos.delete(m); };

const arbolDe = (m: Mundo, objeto: number): Arbol | undefined => m.arboles.find((a) => a.objeto === objeto);

function arbolAMano(m: Mundo): number {
  const p = m.jugador.pos;
  let mejor = -1;
  let cerca = TALA.radio;
  for (const i of arbolesCerca(p)) {
    const d = dist(elObjeto(i)!, p);
    if (d > cerca) continue;
    const a = arbolDe(m, i);
    if (a && a.estado !== 'herido') continue;
    mejor = i;
    cerca = d;
  }
  return mejor;
}

export function accionMonte(m: Mundo): AccionPosible | null {
  // Desde adentro no se hacha a través de la pared.
  if ((tiene(m, 'hacha') || tiene(m, 'hachaPiedra')) && !ranchosDe(m).some((o) => adentroDe(o.pos, m.jugador.pos))) {
    const i = arbolAMano(m);
    if (i >= 0) return { tipo: 'trabajar', tarea: 'talar', id: i, avance: (arbolDe(m, i)?.golpes ?? 0) / TALA.golpes[especie(i)!] };
  }
  if (!tieneFilo(m)) return null;
  const i = pajonalEn(m, m.jugador.pos);
  if (i < 0) return null;
  const vibora = m.viboras.find((v) => v.estado !== 'muerta' && dist(v.pos, m.jugador.pos) <= OJO_VIBORA);
  if (vibora && !tieneCuchillo(m)) return null;
  if (vibora) return { tipo: 'matarVibora', vibora: vibora.id };
  return { tipo: 'trabajar', tarea: 'paja', id: i, avance: avanceDe(m, 'paja', i, PAJA.segundos) };
}

/** Un hachazo cada TALA.golpe segundos; con el último, cruje. La de piedra va más lenta y se gasta. */
export function talar(m: Mundo, objeto: number, dt: number): boolean {
  const de = especie(objeto);
  if (!de) return true;
  let a = arbolDe(m, objeto);
  if (a && a.estado !== 'herido') return true;
  const dePiedra = tiene(m, 'hacha') ? -1 : m.jugador.bolsa.findIndex((b) => b.articulo === 'hachaPiedra');
  if (!sumarTrabajo(m, 'talar', objeto, dt, dePiedra < 0 ? TALA.golpe : TALA.golpePiedra)) return false;
  const donde = elObjeto(objeto)!;
  if (!a) {
    if (m.arboles.length >= TOPES.arboles) olvidarUno(m);
    m.arboles.push((a = { objeto, golpes: 0, estado: 'herido', cae: 0, lado: 1, desde: 0 }));
  }
  a.golpes++;
  avisar(m, { tipo: 'golpe', donde: { x: donde.x, y: donde.y } });
  const rota = dePiedra >= 0 && desgastar(m, dePiedra, 1 / TALA.aguanta);
  if (rota) cartel(m, 'Se te partió el hacha de piedra.');
  if (a.golpes < TALA.golpes[de]) return rota;
  a.estado = 'cayendo';
  a.cae = TALA.cruje;
  // Cae para el lado contrario al tuyo, salvo que te toque la mala.
  const lejos: 1 | -1 = m.jugador.pos.x <= donde.x ? 1 : -1;
  a.lado = azar(m) < TALA.encima ? (-lejos as 1 | -1) : lejos;
  avisar(m, { tipo: 'cruje', objeto });
  return true;
}

/** Sin lugar en la lista: se cierran las heridas del más viejo, o vuelve el tocón más viejo. */
function olvidarUno(m: Mundo): void {
  let i = m.arboles.findIndex((a) => a.estado === 'herido');
  if (i < 0) i = m.arboles.findIndex((a) => a.estado === 'tocon');
  if (i < 0) return;
  const [a] = m.arboles.splice(i, 1);
  const arbol = elObjeto(a!.objeto);
  if (a!.estado === 'tocon' && arbol) { cambioEn(m, arbol, 30); sacarDeEncima(m); }
}

function caer(m: Mundo, a: Arbol): void {
  const arbol = elObjeto(a.objeto)!;
  const j = m.jugador;
  const adelante = (j.pos.x - arbol.x) * a.lado;
  if (adelante >= 0 && adelante <= TALA.largo && Math.abs(j.pos.y - arbol.y) <= TALA.ancho) {
    j.durmiendo = false;
    avisar(m, { tipo: 'herida' });
    cartel(m, '¡El árbol te cayó encima!');
    danar(m, TALA.dano, 'arbol');
  }
  Object.assign(a, { estado: 'tocon', cae: 0, golpes: 0, desde: m.minuto });
  m.vida.arboles++;
  aprendeVos(m, 'monte', DESTREZA.sube.talar);
  cambioEn(m, arbol, 30);
  sacarDeEncima(m);
  const da = Object.entries(TALA.da[especie(a.objeto)!]) as [Articulo, number][];
  const lena: Bulto[] = da.map(([articulo, cantidad]) => ({ articulo, cantidad, nacio: Math.floor(m.minuto), calidad: 1 }));
  const esLibre = choque(m);
  let donde: Punto = lugarLibre({ x: arbol.x + a.lado * 22, y: arbol.y }, esLibre);
  if (dist(donde, arbol) > TALA.largo) donde = lugarLibre(arbol, esLibre);
  dejarEn(m, donde, lena, 0);
  avisar(m, { tipo: 'cayo', objeto: a.objeto });
}

/** Cada cuadro: los que crujieron se vienen abajo. */
export function moverArboles(m: Mundo, dt: number): void {
  for (const a of m.arboles) {
    if (a.estado !== 'cayendo') continue;
    a.cae = Math.max(0, a.cae - dt);
    if (a.cae === 0) caer(m, a);
  }
}

export function cortarPaja(m: Mundo, objeto: number, dt: number): boolean {
  if (elObjeto(objeto)?.tipo !== 'pajonal' || cortado(m, objeto)) return true;
  if (!sumarTrabajo(m, 'paja', objeto, dt, PAJA.segundos)) return false;
  m.cortados = m.cortados.filter((c) => c.objeto !== objeto);
  m.cortados.push({ objeto, desde: m.minuto });
  if (m.cortados.length > TOPES.cortados) m.cortados.shift();
  if (dar(m, 'paja', PAJA.da)) avisar(m, { tipo: 'consiguio', articulo: 'paja', cantidad: PAJA.da });
  else dejarEn(m, m.jugador.pos, [{ articulo: 'paja', cantidad: PAJA.da, nacio: Math.floor(m.minuto), calidad: 1 }], 0);
  return true;
}

/** ¿Hay alguien o algo donde volvería a estar ese árbol? */
function ocupado(m: Mundo, p: Punto): boolean {
  const cerca = (q: { pos: Punto }): boolean => Math.abs(q.pos.x - p.x) < 18 && Math.abs(q.pos.y - p.y) < 14;
  return cerca(m.jugador) || cerca(m.perro) || m.vacas.some(cerca) || m.peones.some(cerca) || m.vecinos.some(cerca) || m.viboras.some(cerca) || m.tumbas.some(cerca)
    // El tronco frena unos píxeles alrededor de su pie: que no invada lo que rodea a la obra.
    || m.obras.some((o) => pisaObra(o, p, 12));
}

/** A los dos años el monte vuelve; la paja, a los dos días. */
export function correrMonte(m: Mundo): void {
  for (let i = m.arboles.length - 1; i >= 0; i--) {
    const a = m.arboles[i]!;
    if (a.estado !== 'tocon' || m.minuto - a.desde < TALA.vuelve) continue;
    const arbol = elObjeto(a.objeto);
    // Se fundó un pueblo encima: ese árbol no vuelve más.
    if (!arbol) { m.arboles.splice(i, 1); continue; }
    if (ocupado(m, arbol)) continue;
    m.arboles.splice(i, 1);
    cambioEn(m, arbol, 30);
    const esLibre = choque(m);
    for (const q of m.montones) if (q.clase !== 'escondite' && q.obra === null && q.casa === null) q.pos = lugarLibre(q.pos, esLibre);
    sacarDeEncima(m);
  }
  if (m.cortados.some((c) => m.minuto - c.desde >= PAJA.vuelve)) m.cortados = m.cortados.filter((c) => m.minuto - c.desde < PAJA.vuelve);
}

export function heredarMonte(m: Mundo): void {
  // Las heridas se cerraron; lo que venía cayendo, cayó.
  m.arboles = m.arboles.filter((a) => a.estado !== 'herido');
  for (const a of m.arboles) if (a.estado === 'cayendo') Object.assign(a, { estado: 'tocon', cae: 0, golpes: 0 });
  m.cortados = [];
  soltarTrabajo(m);
}

export function validarMonte(dato: unknown, m: Mundo): void {
  m.arboles = [];
  for (const d of lista(propio(dato, 'arboles'), TOPES.arboles)) {
    const objeto = entero(propio(d, 'objeto'), 0, ULTIMO_ID, -1);
    const de = especie(objeto);
    if (!de || arbolDe(m, objeto)) continue;
    const estado = uno(propio(d, 'estado'), ['herido', 'cayendo', 'tocon'] as const, 'herido');
    m.arboles.push({
      objeto, estado, golpes: entero(propio(d, 'golpes'), 0, TALA.golpes[de], 0), cae: num(propio(d, 'cae'), 0, TALA.cruje, 0),
      lado: propio(d, 'lado') === -1 ? -1 : 1, desde: num(propio(d, 'desde'), 0, m.minuto, 0),
    });
  }
  m.cortados = [];
  for (const d of lista(propio(dato, 'cortados'), TOPES.cortados)) {
    const objeto = entero(propio(d, 'objeto'), 0, ULTIMO_ID, -1);
    const tipo = elObjeto(objeto)?.tipo;
    if ((tipo === 'pajonal' || esDeJuntar(tipo)) && !m.cortados.some((c) => c.objeto === objeto)) m.cortados.push({ objeto, desde: num(propio(d, 'desde'), 0, m.minuto, 0) });
  }
}
