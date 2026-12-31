/** La gente con vida propia: quiénes son, dónde están a cada hora, qué les pasa con los años y cómo se los trata. */
import { azar as deCelda } from '../arte/lienzo.ts';
import type { Aspecto } from '../arte/personaje.ts';
import { CUADRO_INICIAL, elegirCuadro, type Cuadro } from './andar.ts';
import { cartel } from './avisos.ts';
import { gastar, pasada } from './bolsa.ts';
import { andarHacia, rutaVacia, type Ruta } from './camino.ts';
import { rancho } from './casas.ts';
import { PLANES_DICE, di, diVida } from './charla-familia.ts';
import { habitante, persona as retrato, type Origen } from './charla-pais.ts';
import { fuegoDe } from './fiesta.ts';
import { ofrecerHuerfano } from './hijos.ts';
import { dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { ANIO, APRECIO, EDADES, GENTE, LEGADO } from './numeros-familia.ts';
import { OTRA_GENTE } from './numeros-anos.ts';
import { RADIO } from './numeros.ts';
import { opcionesDeNoviazgo } from './pareja.ts';
import { apuntar } from './salud.ts';
import { SITIOS, abierto, elSitio, nombreSitio } from './sitios.ts';
import { anioActual } from './zonas.ts';
import { MINUTOS_DIA, fecha, fechaDe } from './tiempo.ts';
import { CARACTERES, PLANES, type Ancestro, type Articulo, type Mundo, type Persona, type Vivido } from './tipos.ts';
import { choque, lugarLibre } from './vivo.ts';

// ---------- Edad y parentesco ----------
/** Años cumplidos. */
export const edadDe = (nacio: number, minuto: number): number => Math.max(0, Math.floor((minuto - nacio) / ANIO));
export const esAdulto = (nacio: number, minuto: number): boolean => minuto - nacio >= EDADES.adulto * ANIO;
export const diaDe = (minuto: number): number => Math.floor(minuto / MINUTOS_DIA);

/** De algunos se sabe de quién son: los hijos que quedaron en el pago después de otra vida. */
export const padresDe = (p: Persona): number[] => p.padres ?? [];

/** Todos los que tiene para arriba, también los que ya no están, y uno mismo. */
export function linaje(m: Mundo, id: number): Set<number> {
  const todos = [m.yo, ...m.hijos, ...m.arbol, ...m.personas.map((p) => ({ id: p.id, padres: padresDe(p) }))];
  const r = new Set([id]);
  for (const uno of r) for (const q of todos) if (q.id === uno) for (const p of q.padres) r.add(p);
  return r;
}
/** Comparten sangre o crianza en cualquier grado. */
export function parientes(m: Mundo, a: number, b: number): boolean {
  if (a === b) return true;
  const de = linaje(m, a);
  for (const q of linaje(m, b)) if (de.has(q)) return true;
  return false;
}
/** Un número que no usa ni usó nadie que todavía se nombre. */
export const idNuevo = (m: Mundo): number =>
  1 + Math.max(m.yo.id, ...m.yo.padres, ...[...m.hijos, ...m.arbol].flatMap((q) => [q.id, ...q.padres]), ...m.personas.flatMap((p) => [p.id, ...padresDe(p)]));

/** Se sacó de su lista a alguien del que nadie vivo es hijo: que no quede nombrado. */
export function olvidar(m: Mundo, id: number): void {
  for (const q of [m.yo, ...m.hijos, ...m.arbol, ...m.personas]) if (q.padres?.includes(id)) q.padres = q.padres.filter((p) => p !== id);
}
/** De quien se jugó no siempre se sabe si fue ella o él: solo se anota cuando se sabe. */
/** Quien ya no está pasa al árbol. Cuando no entran más, salen los más viejos de los que ya no queda nadie. */
export function alArbol(m: Mundo, quien: Ancestro): void {
  if (m.arbol.some((q) => q.id === quien.id)) return;
  m.arbol.push(quien);
  while (m.arbol.length > LEGADO.ancestros) {
    const nombrados = new Set([...m.yo.padres, ...m.hijos.flatMap((h) => h.padres), ...m.personas.flatMap(padresDe)]);
    const i = Math.max(0, m.arbol.findIndex((q) => !nombrados.has(q.id) && q !== quien));
    const [fuera] = m.arbol.splice(i, 1);
    olvidar(m, fuera!.id);
  }
}
/** Donde se entierra a los de la casa: a un costado del rancho. */
export function junto(m: Mundo): Punto | null {
  const casa = rancho(m);
  return casa ? { x: casa.pos.x + 90, y: casa.pos.y - 20 } : null;
}

// ---------- Quiénes son ----------
/** Los del pago: que nadie se llame igual. */
const DEL_PAGO = ['Sabina', 'Mosquera', 'Eusebio', 'Rosa', 'Candelaria', 'Domingo', 'Anselmo'];
const DEL_PAGO_DESPUES = ['Braulia', 'Etchart', 'Goyo', 'Liborio', 'Nemesia', 'Ceferino', 'Assunta', 'Bautista'];
const primero = (nombre: string): string => nombre.split(' ')[0]!;
export const nombresUsados = (m: Mundo): string[] => [...(fecha(m).anio >= OTRA_GENTE ? DEL_PAGO_DESPUES : DEL_PAGO), primero(m.nombre), ...m.personas.map((p) => primero(p.nombre)), ...m.hijos.map((h) => primero(h.nombre))];
/** Entero si entra en el largo de un nombre; si no, sin el apellido. */
function corto(nombre: string): string {
  const partes = nombre.split(' ');
  while (partes.length > 1 && partes.join(' ').length > 14) partes.pop();
  return partes.join(' ').slice(0, 14);
}
/** Alguien con nombre libre. null: no quedan. origen vacío: según el pago. */
export function alguien(m: Mundo, semilla: number, mujer: boolean, usados: readonly string[] = nombresUsados(m)): { nombre: string; aspecto: Aspecto } | null {
  for (let i = 0; i < 40; i++) {
    const s = semilla + i * 7919;
    const t = deCelda(s, 0, 942);
    const origen: Origen = t < 0.38 ? 'criollo' : t < 0.58 ? 'guarani' : t < 0.78 ? 'africano' : t < 0.88 ? 'canario' : t < 0.95 ? 'charrua' : 'portugues';
    const q = retrato(s, origen, mujer);
    // «Ña» es trato de señora mayor.
    if (q.nombre.startsWith('Ña') || usados.includes(primero(q.nombre))) continue;
    if (q.aspecto.pelo === 4) q.aspecto.pelo = Math.floor(deCelda(s, 3, 942) * 2);
    return { nombre: corto(q.nombre), aspecto: q.aspecto };
  }
  return null;
}

const DEL_LUGAR = ['pulperia', 'chacra', 'puesto'] as const;
export const CENTRO: Punto = { x: 1024, y: 768 };
const CERCANOS = SITIOS.filter((s) => s.clase !== 'toldos' && Math.hypot(s.pos.x - CENTRO.x, s.pos.y - CENTRO.y) < GENTE.lejos);
export const casaPara = (minuto: number, semilla: number, enPago: boolean): string => {
  if (enPago) return DEL_LUGAR[Math.floor(deCelda(semilla, 1, 943) * 3)]!;
  const abiertos = CERCANOS.filter((s) => abierto(s, fechaDe(minuto).anio));
  return abiertos[Math.floor(deCelda(semilla, 2, 943) * abiertos.length)]!.id;
};
/** Azar propio de cada uno, sin gastar el de la partida: las partidas de antes siguen igual. */
const suerte = (p: { id: number; nacio: number }, dia: number, que: number): number => deCelda(p.id * 131 + dia, p.nacio % 100003, 900 + que);

function llega(m: Mundo, semilla: number, minuto: number, enPago: boolean, mujer: boolean, turno: number): void {
  const casa = casaPara(minuto, semilla, enPago);
  const s = elSitio(casa);
  const vecinos = s ? s.gente.map((_, n) => primero(habitante(s, n).nombre)) : [];
  const q = alguien(m, semilla, mujer, [...nombresUsados(m), ...vecinos]);
  if (!q) return;
  const [desde, mas] = GENTE.edad as [number, number];
  m.personas.push({
    id: idNuevo(m), nombre: q.nombre, genero: mujer ? 'ella' : 'el', aspecto: q.aspecto, nacio: Math.floor(minuto - (desde + deCelda(semilla, 3, 943) * mas) * ANIO),
    caracter: CARACTERES[(turno + Math.floor(deCelda(semilla, 4, 943) * 2)) % CARACTERES.length]!, plan: PLANES[Math.floor(deCelda(semilla, 5, 943) * PLANES.length)]!,
    casa, aprecio: 0, recuerdos: [], conocio: -1, estado: 'libre', murio: 0, pos: null, mirada: { vista: 'frente', espejo: false, paso: 0 },
  });
}
/** Las primeras, con la semilla de la partida. Una partida vieja las recibe al abrirse. ademas: aunque ya esté la familia. */
export function sembrar(m: Mundo, ademas = false): void {
  const ya = m.personas.length;
  if (ya && !ademas) return;
  const base = m.semilla % 1_000_003;
  for (let i = 0; m.personas.length - ya < GENTE.solteras && i < 24; i++) llega(m, base + i * 977, m.minuto, m.personas.length - ya < GENTE.pago, i % 2 === 0, i);
}

export function nombreDeCasa(casa: string): string {
  if (casa === 'rancho') return 'tu rancho';
  const s = elSitio(casa);
  return { pulperia: 'la pulpería', chacra: 'la chacra', puesto: 'el puesto del este' }[casa] ?? (s ? nombreSitio(s, anioActual()) : 'el pago');
}

// ---------- Lo que se acuerdan ----------
const SUMAN: readonly Vivido['que'][] = ['charla', 'regalo', 'baile', 'faena', 'ayuda', 'cumplio'];
const DUELEN: readonly Vivido['que'][] = ['fallo', 'robo', 'ausencia', 'pelea'];
/** promesa y ayuda pueden ser para más adelante: el día en que quedaron. */
export function vivir(m: Mundo, p: Persona, que: Vivido['que'], minuto = m.minuto): void {
  p.recuerdos.push({ que, minuto: Math.floor(minuto) });
  const sobra = (de: readonly Vivido['que'][]): number => p.recuerdos.findIndex((r) => de.includes(r.que) && r.minuto <= m.minuto);
  if (p.recuerdos.filter((r) => r.que === 'charla').length > GENTE.charlas) p.recuerdos.splice(sobra(['charla']), 1);
  while (p.recuerdos.length > GENTE.recuerdos) {
    // Primero se olvida lo repetido y lo que ya no pesa; lo que dolió queda, y lo de hoy no se borra: a la tarde se pregunta si charlaron.
    const viejo = (cual: (r: Vivido) => boolean): number => p.recuerdos.findIndex((r) => diaDe(r.minuto) < diaDe(m.minuto) && cual(r));
    const i = [
      viejo((r) => SUMAN.includes(r.que) && p.recuerdos.filter((q) => q.que === r.que).length > 1),
      viejo((r) => r.que === 'no' || r.que === 'perdon'), viejo((r) => SUMAN.includes(r.que)), viejo(() => true), 0,
    ].find((q) => q >= 0)!;
    p.recuerdos.splice(i, 1);
  }
}
export function querer(p: Persona, cuanto: number): void {
  const v = p.aprecio + (cuanto > 0 && p.aprecio > APRECIO.cuesta ? cuanto / 2 : cuanto);
  p.aprecio = Math.round(Math.max(-100, Math.min(100, v)) * 10) / 10;
}
export const hoy = (m: Mundo, p: Persona, que: Vivido['que']): boolean => p.recuerdos.some((r) => r.que === que && diaDe(r.minuto) === diaDe(m.minuto));
export const hace = (m: Mundo, p: Persona, que: Vivido['que'], dias: number): boolean => p.recuerdos.some((r) => r.que === que && r.minuto <= m.minuto && m.minuto - r.minuto < dias * MINUTOS_DIA);
/** Lo bueno vivido juntos desde ese minuto. */
export const vivencias = (p: Persona, desde: number, hasta: number): Vivido[] => p.recuerdos.filter((r) => SUMAN.includes(r.que) && r.minuto >= desde && r.minuto <= hasta);
const promesa = (p: Persona): Vivido | undefined => p.recuerdos.find((r) => r.que === 'promesa');
/** El día prometido o el siguiente. */
const esElDia = (m: Mundo, p: Persona): boolean => { const q = promesa(p); return !!q && p.estado === 'libre' && diaDe(m.minuto) >= diaDe(q.minuto) && diaDe(m.minuto) <= diaDe(q.minuto) + 1; };
/** Hora en que llegan las visitas, en minutos del día. */
const VISITA = 9 * 60;
const visitaDeHoy = (m: Mundo, p: Persona): Vivido | undefined => p.recuerdos.find((r) => r.que === 'ayuda' && r.minuto % MINUTOS_DIA === VISITA && diaDe(r.minuto) === diaDe(m.minuto));
const visitaHoy = (m: Mundo, p: Persona): boolean => { const h = fecha(m).hora; return p.estado === 'libre' && h >= 9 && h < 18 && visitaDeHoy(m, p) !== undefined; };

// ---------- Dónde están ----------
const SALEN: Record<Persona['caracter'], [number, number]> = { calma: [7, 19], camino: [6, 21], orgullo: [8, 19], fiesta: [9, 23], recelo: [7, 18], trabajo: [5, 20] };
const PUERTA: Record<string, Punto> = { pulperia: { x: 500, y: 668 }, chacra: { x: 345, y: 1300 }, puesto: { x: 1760, y: 895 } };
const AL_LADO: Punto[] = [{ x: 0, y: 0 }, { x: 46, y: 12 }, { x: -46, y: 14 }, { x: 24, y: 48 }, { x: -24, y: 50 }, { x: 74, y: 40 }];
export const lugarDeCasa = (casa: string): Punto | null => { const s = elSitio(casa); return PUERTA[casa] ?? (s ? { x: s.pos.x + 10, y: s.pos.y + 150 } : null); };
const enPago = (casa: string): boolean => (DEL_LUGAR as readonly string[]).includes(casa);
/** Va al baile de tu rancho si te conoce, o si vive cerca y no le caés mal. */
const vaAlBaile = (p: Persona): boolean => p.aprecio > -10 && (enPago(p.casa) ? p.conocio >= 0 || p.id % 2 === 0 : p.aprecio >= 25);

/** Un lugar en la rueda de afuera, detrás de los vecinos. */
export function ruedaDeBaile(m: Mundo, i: number): Punto | null {
  const casa = rancho(m);
  if (!casa) return null;
  const fuego = fuegoDe(m, casa) ?? casa.pos;
  const a = i * 2.4 + 1;
  return { x: Math.round(fuego.x + Math.cos(a) * 62), y: Math.round(fuego.y + Math.sin(a) * 46) };
}
/** Dónde habría que verlo ahora, sin mirar choques. null: no anda afuera. */
function sitioDe(m: Mundo, p: Persona, i: number): Punto | null {
  if (p.estado === 'seFue' || p.estado === 'murio') return null;
  const casa = rancho(m);
  if (m.baile && casa && p.estado !== 'conmigo' && vaAlBaile(p)) return ruedaDeBaile(m, i);
  if (casa && visitaHoy(m, p)) return { x: casa.pos.x + 44, y: casa.pos.y + 40 };
  if (m.clima === 'tormenta') return null;
  if (m.faena && (m.faena.lugar === p.casa || (enPago(p.casa) && enPago(m.faena.lugar)))) return { x: m.faena.pos.x + 52 + (i % 3) * 22, y: m.faena.pos.y + 34 + (i % 2) * 18 };
  const { hora } = fecha(m);
  const [desde, hasta] = SALEN[p.caracter];
  const base = lugarDeCasa(p.casa);
  if (!base || hora < desde || hora >= hasta) return null;
  const turno = m.personas.filter((q) => q.casa === p.casa && q.estado !== 'seFue' && q.estado !== 'murio').indexOf(p);
  const al = AL_LADO[turno % AL_LADO.length]!;
  return { x: base.x + al.x, y: base.y + al.y };
}
/** Rehace quién está a la vista. Se llama al cambiar la hora, el lugar o la fiesta; no en cada cuadro. */
export function ubicar(m: Mundo): void {
  m.personas.forEach((p, i) => {
    // Los de la casa andan caminando: los lleva pareja.ts.
    if (p.casa === 'rancho') return;
    const s = sitioDe(m, p, i);
    const pos = s && dist(s, m.jugador.pos) < GENTE.aparece ? lugarLibre(s, choque(m)) : null;
    if (!pos || !p.pos || pos.x !== p.pos.x || pos.y !== p.pos.y) p.pos = pos;
  });
}
export function mirarA(q: { pos: Punto | null; mirada: Persona['mirada'] }, a: Punto): void {
  if (!q.pos) return;
  const dx = a.x - q.pos.x;
  const dy = a.y - q.pos.y;
  const vista = Math.abs(dx) > Math.abs(dy) ? 'costado' : dy > 0 ? 'frente' : 'espalda';
  const espejo = vista === 'costado' && dx < 0;
  if (q.mirada.vista !== vista || q.mirada.espejo !== espejo || q.mirada.paso) q.mirada = { vista, espejo, paso: 0 };
}

export type Andar = { ruta: Ruta; cuadro: Cuadro };
export const andarNuevo = (): Andar => ({ ruta: rutaVacia(), cuadro: { ...CUADRO_INICIAL, tiempo: 0 } });
/** Un cuadro caminando hasta ahí. Si no encuentra cómo, aparece: nadie se queda trabado contra una pared. */
export function caminar(m: Mundo, q: { pos: Punto | null; mirada: Persona['mirada'] }, meta: Punto, velocidad: number, dt: number, a: Andar): void {
  if (!q.pos) return;
  if (dist(q.pos, meta) <= 3) { if (q.mirada.paso) q.mirada = { ...q.mirada, paso: 0 }; return; }
  const rumbo = andarHacia(q.pos, meta, velocidad, dt, a.ruta, choque(m));
  if (a.ruta.quieto > 3) { q.pos = lugarLibre(meta, choque(m)); a.ruta = rutaVacia(); return; }
  a.cuadro = elegirCuadro(a.cuadro, rumbo, dt);
  const { vista, espejo, paso } = a.cuadro;
  if (q.mirada.vista !== vista || q.mirada.espejo !== espejo || q.mirada.paso !== paso) q.mirada = { vista, espejo, paso };
}

// ---------- Los años ----------
/** Los que no se pueden olvidar: la pareja, los de la casa y quien tiene hijos con la familia. */
export const deLaFamilia = (m: Mundo, p: Persona): boolean =>
  p.estado === 'conmigo' || p.casa === 'rancho' || m.yo.padres.includes(p.id) || m.hijos.some((h) => h.padres.includes(p.id));

/** Un día en la vida de todos: se comprometen, se van, llegan otros. callado: nadie se entera. */
export function unDia(m: Mundo, minuto: number, callado = false): void {
  const dia = diaDe(minuto);
  const { anio } = fechaDe(minuto);
  const noticia = (p: Persona, texto: string): void => { if (!callado && p.conocio >= 0) apuntar(m, texto); };
  for (const p of [...m.personas]) {
    const s = elSitio(p.casa);
    if (s && !abierto(s, anio)) p.casa = casaPara(minuto, p.id + dia, false);
    if (p.estado === 'conmigo') continue;
    if (deLaFamilia(m, p)) continue;
    if (p.estado !== 'libre') {
      if (suerte(p, dia, 1) < GENTE.limpia) { m.personas.splice(m.personas.indexOf(p), 1); olvidar(m, p.id); }
      continue;
    }
    if (!callado) cuentas(m, p, minuto);
    const freno = p.aprecio >= GENTE.espera ? 0.2 : 1;
    if (edadDe(p.nacio, minuto) > 60 || suerte(p, dia, 2) < GENTE.seVa * freno) { p.estado = 'seFue'; noticia(p, `${p.nombre} se fue del lugar. Nadie supo bien adónde.`); }
    else if (suerte(p, dia, 3) < GENTE.compromete * freno) { p.estado = 'comprometida'; noticia(p, `${p.nombre} se comprometió con otra persona.`); }
  }
  const libres = m.personas.filter((p) => p.estado === 'libre').length;
  const semilla = (dia * 977 + m.personas.reduce((a, p) => a + p.id * 31 + (Math.abs(p.nacio) % 9973), 7)) % 1_000_003;
  if (libres < GENTE.solteras && m.personas.length < GENTE.tope && deCelda(semilla, 6, 943) < GENTE.llega)
    llega(m, semilla, minuto, m.personas.filter((p) => p.estado === 'libre' && enPago(p.casa)).length < GENTE.pago, m.personas.filter((p) => p.estado === 'libre' && p.genero === 'ella').length * 2 <= libres, dia);
}
/** Lo que pasó desde ayer: promesas vencidas, robos que se saben, ausencias. */
function cuentas(m: Mundo, p: Persona, minuto: number): void {
  const dia = diaDe(minuto);
  const q = promesa(p);
  if (q && dia > diaDe(q.minuto) + 1) { p.recuerdos.splice(p.recuerdos.indexOf(q), 1); vivir(m, p, 'fallo'); querer(p, APRECIO.fallo); }
  if (p.conocio < 0) return;
  const cerca = enPago(p.casa);
  if (m.hechos.some((h) => h.que === 'robo' && minuto - h.minuto <= MINUTOS_DIA && h.minuto <= minuto)) {
    querer(p, cerca ? APRECIO.robo * (p.caracter === 'recelo' ? 1.5 : 1) : APRECIO.robado);
    if (cerca) vivir(m, p, 'robo');
  }
  const ultimo = Math.max(p.conocio, ...p.recuerdos.filter((r) => r.minuto <= minuto).map((r) => r.minuto));
  if (p.aprecio >= 20 && dia - diaDe(ultimo) > APRECIO.extrana) querer(p, APRECIO.ausencia);
}
/** A las 18: quien vino de visita, ¿te encontró? */
export function cierraVisitas(m: Mundo): void {
  for (const p of m.personas) {
    const v = visitaDeHoy(m, p);
    if (!v || p.estado !== 'libre') continue;
    if (hoy(m, p, 'charla')) { querer(p, APRECIO.visita); continue; }
    p.recuerdos.splice(p.recuerdos.indexOf(v), 1);
    vivir(m, p, 'fallo');
    querer(p, APRECIO.plantada);
    cartel(m, `${p.nombre} fue a tu rancho y no te encontró.`);
  }
}
// ---------- El trato ----------
/** Una opción sabe lo que va a contestar y lo que va a pasar: el panel, la respuesta y el pedido salen de acá. */
export type Decision = { dice: string[]; hace?: () => void };
export type Opcion = { id: string; rotulo: string; activo: boolean; bulto?: true; nombre?: true; decide: (con: { bulto?: number; nombre?: string }) => Decision | null };

const GUSTOS: Record<Persona['caracter'], readonly Articulo[]> = {
  calma: ['yuyos', 'marcela', 'guaco', 'queso', 'leche', 'pan'], camino: ['lazo', 'recado', 'chifle', 'charque', 'galleta', 'suela'], orgullo: ['alhaja', 'facon', 'suela', 'cueroSeco', 'lana'],
  fiesta: ['damajuana', 'alhaja', 'pan', 'queso', 'carneAsada'], recelo: ['lena', 'charque', 'hacha', 'facon', 'yuyos'], trabajo: ['lana', 'hacha', 'suela', 'palo', 'vara', 'lazo', 'cueroSeco'],
};
/** Hablar en serio, regalar y pedir perdón: vale para cualquiera que se conozca, también la pareja. */
export function opcionRegalar(m: Mundo, p: Persona): Opcion {
  return {
    id: 'regalar', rotulo: 'Darle algo', bulto: true, activo: !hoy(m, p, 'regalo') && m.jugador.bolsa.length > 0,
    decide: ({ bulto }) => {
      const b = Number.isInteger(bulto) ? m.jugador.bolsa[bulto!] : undefined;
      if (!b) return null;
      if (b.articulo === 'cueroMarcado' || b.articulo === 'cueroSecoMarcado') return { dice: [di(m, p, 'marcado')], hace: () => { querer(p, APRECIO.marcado); vivir(m, p, 'pelea'); } };
      if (pasada(b, m.minuto)) return { dice: [di(m, p, 'pasado')] };
      const muchos = p.recuerdos.filter((r) => r.que === 'regalo' && m.minuto - r.minuto < 6 * MINUTOS_DIA).length >= 2;
      const gusta = GUSTOS[p.caracter].includes(b.articulo);
      return {
        dice: [di(m, p, muchos ? 'mucho' : gusta ? 'gusta' : 'igual')],
        hace: () => { gastar(m, bulto!); vivir(m, p, 'regalo'); querer(p, muchos ? 0 : gusta ? APRECIO.gusta : APRECIO.regalo); },
      };
    },
  };
}
export function opcionPerdon(m: Mundo, p: Persona): Opcion[] {
  const mal = p.recuerdos.filter((r) => DUELEN.includes(r.que));
  if (!mal.length) return [];
  const ultimo = mal[mal.length - 1]!;
  const espera = p.caracter === 'orgullo' || p.caracter === 'recelo' ? 3 : 1;
  return [{
    id: 'perdon', rotulo: 'Pedirle perdón', activo: !hace(m, p, 'perdon', 1),
    decide: () => (m.minuto - ultimo.minuto < espera * MINUTOS_DIA && ultimo.que !== 'ausencia'
      ? { dice: [di(m, p, 'perdonNo')], hace: () => vivir(m, p, 'perdon') }
      : { dice: [di(m, p, 'perdonSi')], hace: () => { p.recuerdos.splice(p.recuerdos.indexOf(ultimo), 1); vivir(m, p, 'perdon'); querer(p, APRECIO.perdon); } }),
  }];
}
/** Lo que piensa de cómo andás, si hay algo que decir. */
export function opina(m: Mundo, p: Persona): string | null {
  if (m.buscado >= 40) return di(m, p, 'buscado');
  if (p.recuerdos.some((r) => r.que === 'robo')) return di(m, p, 'robo');
  if (m.fama <= -20) return di(m, p, 'famaMala');
  return m.fama >= 30 ? di(m, p, 'famaBuena') : null;
}
/** Hablar se puede siempre; lo que acerca es verse otro día, no repetir. */
export function charlar(m: Mundo, p: Persona, id: string, rotulo: string, dice: () => string[]): Opcion {
  return { id, rotulo, activo: true, decide: () => ({ dice: dice(), hace: () => { if (hoy(m, p, 'charla')) return; vivir(m, p, 'charla'); querer(p, APRECIO.charla); } }) };
}
const confianza = (p: Persona): 0 | 1 | 2 => (p.aprecio >= 34 ? 2 : p.aprecio >= 12 ? 1 : 0);

export function enBaile(m: Mundo, p: Persona): boolean {
  const casa = m.baile && rancho(m);
  const fuego = casa && (fuegoDe(m, casa) ?? casa.pos);
  return !!fuego && !!p.pos && dist(p.pos, fuego) < 130;
}
export function opcionBailar(m: Mundo, p: Persona): Opcion[] {
  if (!enBaile(m, p)) return [];
  return [{ id: 'bailar', rotulo: 'Bailar una pieza', activo: !hoy(m, p, 'baile'), decide: () => (p.aprecio < -5 ? { dice: [di(m, p, 'frio')], hace: () => vivir(m, p, 'baile') }
    : { dice: [di(m, p, 'baila')], hace: () => { vivir(m, p, 'baile'); querer(p, APRECIO.baile + (p.caracter === 'fiesta' ? 3 : p.caracter === 'recelo' ? -3 : 0)); } }) }];
}

/** Todo lo que se puede con alguien suelto, comprometido o de la familia. La pareja va en pareja.ts. */
export function opcionesDe(m: Mundo, p: Persona): Opcion[] {
  if (p.conocio < 0) return [{ id: 'saludar', rotulo: 'Presentarte', activo: true, decide: () => ({ dice: [di(m, p, 'nuevo'), `Me llamo ${p.nombre}.`], hace: () => { p.conocio = Math.floor(m.minuto); vivir(m, p, 'charla'); querer(p, APRECIO.saludo); } }) }];
  const r: Opcion[] = [
    charlar(m, p, 'charlar:vida', 'Preguntarle por su vida', () => [diVida(m, p, confianza(p))]),
    charlar(m, p, 'charlar:plan', 'Preguntarle qué piensa hacer', () => [p.estado === 'comprometida' && p.casa !== 'rancho' ? di(m, p, 'ajeno') : PLANES_DICE[p.plan].dice[confianza(p)]]),
    charlar(m, p, 'charlar:dia', 'Hablar del día', () => [opina(m, p) ?? di(m, p, 'dia')]),
    opcionRegalar(m, p), ...opcionPerdon(m, p),
  ];
  const suelta = p.estado === 'libre' && esAdulto(m.yo.nacio, m.minuto) && esAdulto(p.nacio, m.minuto) && !parientes(m, m.yo.id, p.id);
  if (suelta) {
    r.push(...opcionBailar(m, p));
    if (!promesa(p)) for (const n of [2, 5]) r.push({ id: `promesa:${n}`, rotulo: `Prometerle volver en ${n === 2 ? 'dos' : 'cinco'} días`, activo: true,
      decide: () => ({ dice: [di(m, p, 'promesa')], hace: () => vivir(m, p, 'promesa', (diaDe(m.minuto) + n) * MINUTOS_DIA) }) });
    const casa = rancho(m);
    if (casa && !hace(m, p, 'ayuda', 4) && !p.recuerdos.some((q) => q.que === 'ayuda' && q.minuto > m.minuto)) {
      const donde = lugarDeCasa(p.casa);
      r.push({ id: 'convidar', rotulo: 'Convidar a tu rancho', activo: true, decide: () => {
        if (!donde || dist(donde, casa.pos) > 13000) return { dice: [di(m, p, 'lejos')] };
        if (p.aprecio < 14) return { dice: [di(m, p, 'convidaNo')] };
        return { dice: [di(m, p, 'convidaSi')], hace: () => vivir(m, p, 'ayuda', (diaDe(m.minuto) + 1) * MINUTOS_DIA + VISITA) };
      } });
    }
    r.push(...opcionesDeNoviazgo(m, p));
  }
  r.push(...ofrecerHuerfano(m, p));
  if (!esElDia(m, p)) return r;
  // Volviste el día que dijiste: se nota en lo primero que hablen, sea lo que sea.
  return r.map((o) => ({ ...o, decide: (con) => {
    const d = o.decide(con);
    return d && { dice: [di(m, p, 'cumplio'), ...d.dice], hace: () => { const q = promesa(p); if (q) p.recuerdos.splice(p.recuerdos.indexOf(q), 1); vivir(m, p, 'cumplio'); querer(p, APRECIO.cumplio); d.hace?.(); } };
  } }));
}
export function parrafosDe(m: Mundo, p: Persona): string[] {
  if (p.conocio < 0) return [`${p.genero === 'ella' ? 'Una mujer' : 'Un hombre'} de unos ${Math.round(edadDe(p.nacio, m.minuto) / 5) * 5} años. Te mira esperando que digas algo.`];
  const falto = p.recuerdos.some((r) => r.que === 'fallo' && m.minuto - r.minuto < 6 * MINUTOS_DIA);
  const ultimo = Math.max(p.conocio, ...p.recuerdos.filter((r) => r.minuto <= m.minuto).map((r) => r.minuto));
  if (falto) return [di(m, p, 'fallo')];
  if (visitaHoy(m, p)) return [di(m, p, 'visita')];
  if (p.aprecio < -10) return [di(m, p, 'frio')];
  if (p.aprecio >= 20 && m.minuto - ultimo > APRECIO.extrana * MINUTOS_DIA) return [di(m, p, 'ausencia')];
  return [di(m, p, p.aprecio >= 40 ? 'calido' : 'saludo')];
}
/** Se está al lado y se puede hablar. */
export const aMano = (m: Mundo, q: { pos: Punto | null }): boolean => !!q.pos && !m.jugador.durmiendo && dist(q.pos, m.jugador.pos) <= RADIO.trato;
