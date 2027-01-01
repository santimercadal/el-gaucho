/** Los parroquianos: quién juega, cómo es, dónde hay mesa y quién está a cada hora. */
import type { Aspecto } from '../arte/personaje.ts';
import { azar as deCelda } from '../arte/lienzo.ts';
import { habitante, persona, semillaDe, type Origen } from './charla-pais.ts';
import { otraGente } from './epoca.ts';
import { entero, num, propio } from './guardado.ts';
import { dist } from './lugares.ts';
import { MESA_PAGO, type Punto } from './mapa.ts';
import { VAN } from './numeros-seguidores.ts';
import { SITIOS, abierto, elSitio } from './sitios.ts';
import { MINUTOS_DIA, fechaDe } from './tiempo.ts';
import type { Conocido, Mundo } from './tipos.ts';
import type { Manera } from './tipos-juegos.ts';

export type Parroquiano = {
  id: string; nombre: string; origen: Origen; mujer: boolean; manera: Manera;
  /** Del pago: casi siempre está en lo de Mosquera. */ delPago: boolean;
  /** Reales que trae cada día. */ trae: number; /** Qué se dice de su juego. */ dicen: string;
};
const DE_ANTES: readonly Parroquiano[] = [
  { id: 'cosme', nombre: 'Don Cosme', origen: 'canario', mujer: false, delPago: true, trae: 14, dicen: 'Juega de memoria. De memoria de otro.', manera: { miente: 0.05, quiere: 0.45, juega: 0.45, gestos: 0.6, trampa: 0 } },
  { id: 'zurdo', nombre: 'El Zurdo Funes', origen: 'criollo', mujer: false, delPago: true, trae: 18, dicen: 'Miente siempre. A veces, por costumbre, dice la verdad.', manera: { miente: 0.8, quiere: 0.5, juega: 0.55, gestos: 0.45, trampa: 0.05 } },
  { id: 'gervasia', nombre: 'Ña Gervasia', origen: 'criollo', mujer: true, delPago: true, trae: 24, dicen: 'No quiere nunca. Cuando quiere, andate.', manera: { miente: 0.1, quiere: 0.12, juega: 0.8, gestos: 0.08, trampa: 0 } },
  { id: 'benito', nombre: 'Benito Mina', origen: 'africano', mujer: false, delPago: true, trae: 30, dicen: 'Compró su libertad con plata del tropeo. La del truco la guarda.', manera: { miente: 0.35, quiere: 0.4, juega: 0.92, gestos: 0.1, trampa: 0 } },
  { id: 'pancho', nombre: 'Pancho Luna', origen: 'criollo', mujer: false, delPago: true, trae: 10, dicen: 'Quiere todo. Algún día va a acertar.', manera: { miente: 0.25, quiere: 0.9, juega: 0.15, gestos: 0.95, trampa: 0 } },
  { id: 'ignacio', nombre: 'Ignacio Cuyá', origen: 'guarani', mujer: false, delPago: false, trae: 20, dicen: 'Carpintero de las Misiones. Cuenta las cartas como cuenta los clavos.', manera: { miente: 0.3, quiere: 0.45, juega: 0.78, gestos: 0.18, trampa: 0 } },
  { id: 'rosario', nombre: 'Rosario Techera', origen: 'criollo', mujer: true, delPago: false, trae: 26, dicen: 'Doma potros y sonríe igual con todo y con nada.', manera: { miente: 0.6, quiere: 0.6, juega: 0.7, gestos: 0.25, trampa: 0 } },
  { id: 'fagundes', nombre: 'Fagundes', origen: 'portugues', mujer: false, delPago: false, trae: 34, dicen: 'Gana mucho. La taba es de él, los porotos los cuenta él.', manera: { miente: 0.5, quiere: 0.5, juega: 0.62, gestos: 0.35, trampa: 0.6 } },
];
/** Después de 1850 los bancos son los mismos y los que se sientan, no: heredaron la manera de jugar, que es lo que se hereda siempre. */
const DE_DESPUES: Record<string, { nombre: string; dicen: string }> = {
  cosme: { nombre: 'Don Fermín', dicen: 'Canta lo que tiene. Cuando no tiene, carraspea.' },
  zurdo: { nombre: 'El Zurdo Arrúa', dicen: 'Es derecho. Lo de zurdo también es mentira.' },
  gervasia: { nombre: 'Ña Ramona', dicen: 'Se va al mazo nueve veces. A la décima te quedás sin poncho.' },
  benito: { nombre: 'Julián Mina', dicen: 'Volvió del Paraguay sin dos dedos. Con los que quedan, orejea mejor que vos.' },
  pancho: { nombre: 'Lucho Luna', dicen: 'Quiere todo. Es de familia.' },
  ignacio: { nombre: 'Crisanto Cuyá', dicen: 'Carpintero, como el padre. Mide dos veces y canta una.' },
  rosario: { nombre: 'Delia Techera', dicen: 'Cuida parejeros. A las cartas también las ve venir de lejos.' },
  fagundes: { nombre: 'Moreira', dicen: 'Presta plata para que le sigan jugando. Fijate en la taba.' },
};
export const PARROQUIANOS: readonly Parroquiano[] = DE_ANTES.map((p) => ({
  ...p,
  get nombre() { return otraGente() ? DE_DESPUES[p.id]!.nombre : p.nombre; },
  get dicen() { return otraGente() ? DE_DESPUES[p.id]!.dicen : p.dicen; },
}));
export const elParroquiano = (id: string): Parroquiano | undefined => PARROQUIANOS.find((p) => p.id === id);
const aspectos = new Map<string, Aspecto>();
export function aspectoParroquiano(p: Parroquiano): Aspecto {
  const clave = otraGente() ? `${p.id}:despues` : p.id;
  let a = aspectos.get(clave);
  if (!a) {
    a = persona(semillaDe(`mesa:${clave}`), p.origen, p.mujer).aspecto;
    // Canosos los que tienen años.
    if (p.id === 'cosme' || p.id === 'gervasia') a.pelo = Math.max(a.pelo, 4);
    aspectos.set(clave, a);
  }
  return a;
}
/** El nombre de quien fía, cobra o juega. */
export function nombreCon(con: string): string {
  if (con === 'pulpero') return otraGente() ? 'Etchart' : 'Mosquera';
  const p = elParroquiano(con);
  if (p) return p.nombre;
  const [sitio, n] = con.split(':');
  const s = elSitio(sitio!);
  return s?.gente[Number(n)] ? habitante(s, Number(n)).nombre : 'el pulpero';
}

// ---------- Las mesas ----------
/** id: 'pago' o el del pueblo. */
export type LugarMesa = { id: string; pos: Punto };
export const MESAS: readonly LugarMesa[] = [{ id: 'pago', pos: MESA_PAGO },
  ...SITIOS.filter((s) => s.clase === 'pueblo' || s.clase === 'ciudad').flatMap((s) => {
    const p = s.objetos.find((o) => o.tipo === 'mesita');
    return p ? [{ id: s.id, pos: { x: p.x, y: p.y } }] : [];
  })];
export const HORA_MESA = [10, 22] as const;
export const mesaAbierta = (m: Mundo, lugar: string): boolean => {
  const { anio, hora } = fechaDe(m.minuto);
  const s = lugar === 'pago' ? null : elSitio(lugar);
  return hora >= HORA_MESA[0] && hora < HORA_MESA[1] && m.clima !== 'tormenta' && (lugar === 'pago' || (!!s && abierto(s, anio)));
};
export const mesaCerca = (m: Mundo, radio: number): LugarMesa | null => MESAS.find((q) => dist(q.pos, m.jugador.pos) <= radio) ?? null;

/** Es de los tuyos, o ya no está: no se lo encuentra donde vivía. */
export const noEstaEnLoSuyo = (m: Mundo, id: string): boolean => m.companeros.some((c) => c.id === id && c.hace !== 'seFue');
/** El que va con vos se sienta en la mesa a la que te arrimás. lugar: solo en esa. */
export function enLaMesa(m: Mundo, id: string, lugar?: string): boolean {
  if (!elParroquiano(id) || !m.companeros.some((c) => c.id === id && c.hace === 'sigue')) return false;
  const q = mesaCerca(m, VAN.mesa);
  return !!q && (lugar === undefined || q.id === lugar) && mesaAbierta(m, q.id);
}

/** Alrededor de la mesa, sin tapar el lado de adelante, donde se arrima quien juega. */
const PUESTOS: readonly Punto[] = [{ x: -35, y: -5 }, { x: 35, y: -4 }, { x: -12, y: -20 }, { x: 13, y: -21 }, { x: -56, y: 8 }, { x: 57, y: 10 }];
export type Sentado = { quien: Parroquiano; pos: Punto };
/** El pueblo abierto que tiene más cerca quien juega: ahí van a parar los que hoy no están en el pago. */
function puebloDeHoy(m: Mundo): string | undefined {
  const { anio } = fechaDe(m.minuto);
  let mejor: LugarMesa | undefined;
  for (const q of MESAS) {
    if (q.id !== 'pago' && abierto(elSitio(q.id)!, anio) && (!mejor || dist(q.pos, m.jugador.pos) < dist(mejor.pos, m.jugador.pos))) mejor = q;
  }
  return mejor?.id;
}
/** Quiénes están hoy a esta hora. Los de la partida en curso no se van, y nadie está en dos lugares. */
export function presentes(m: Mundo, lugar: string): Sentado[] {
  const mesa = MESAS.find((q) => q.id === lugar);
  const partida = m.mesa && !m.mesa.fin ? m.mesa : null;
  const abierta = !!mesa && mesaAbierta(m, lugar);
  if (!mesa || (!abierta && partida?.lugar !== lugar)) return [];
  const dia = Math.floor(m.minuto / MINUTOS_DIA);
  // De tarde, cuando se termina el trabajo, se llena.
  const noche = fechaDe(m.minuto).hora >= 17;
  // Quien salió a cobrar no está en ninguna mesa.
  const cobra = m.cobrador?.con;
  // Don Cosme no tiene otra cosa que hacer. Si le toca salir a cobrar, se queda Ña Gervasia.
  const fijo = ['cosme', 'gervasia', ...PARROQUIANOS.map((p) => p.id)].find((id) => id !== cobra && !noEstaEnLoSuyo(m, id)) ?? 'cosme';
  const afuera = lugar === 'pago' ? undefined : puebloDeHoy(m);
  const van = PARROQUIANOS.filter((p, i) => {
    if (partida?.sillas.includes(p.id)) return partida.lugar === lugar;
    if (!abierta || p.id === cobra) return false;
    if (noEstaEnLoSuyo(m, p.id)) return enLaMesa(m, p.id, lugar);
    const enPago = p.id === fijo || deCelda(dia, i, 811) < (p.delPago ? 0.8 : 0.35);
    if (lugar === 'pago' ? !enPago : enPago || lugar !== afuera) return false;
    const pasa = deCelda(dia * 7 + semillaDe(lugar), i, 812);
    return pasa < (noche ? 0.95 : 0.6);
  });
  if (!van.length && lugar === 'pago') van.push(elParroquiano(fijo)!);
  // Los de la partida primero: que no queden afuera por falta de banco.
  const antes = (p: Parroquiano): number => (partida?.sillas.includes(p.id) ? 2 : 0) + (noEstaEnLoSuyo(m, p.id) ? 1 : 0);
  if (partida || m.companeros.length) van.sort((a, b) => antes(b) - antes(a));
  return van.slice(0, PUESTOS.length).map((quien, i) => ({ quien, pos: { x: mesa.pos.x + PUESTOS[i]!.x, y: mesa.pos.y + PUESTOS[i]!.y } }));
}

// ---------- Lo que se acuerdan ----------
/** La cuenta de cada uno, con la plata de hoy. */
export function conocido(m: Mundo, id: string): Conocido {
  const p = elParroquiano(id)!;
  const dia = Math.floor(m.minuto / MINUTOS_DIA);
  const c = (m.parroquia[id] ??= { jugadas: 0, ganadas: 0, pesco: 0, aprecio: 0, plata: p.trae, dia });
  if (c.dia !== dia) { c.dia = dia; c.plata = Math.max(c.plata, Math.round(p.trae * (0.7 + 0.6 * deCelda(dia, semillaDe(id), 813)))); }
  return c;
}
export function quererMas(m: Mundo, id: string, cuanto: number): void {
  const c = conocido(m, id);
  c.aprecio = Math.max(-100, Math.min(100, c.aprecio + cuanto));
}
export function validarParroquia(dato: unknown, m: Mundo): void {
  m.parroquia = {};
  for (const p of PARROQUIANOS) {
    const c = propio(propio(dato, 'parroquia'), p.id);
    if (!c) continue;
    m.parroquia[p.id] = {
      jugadas: entero(propio(c, 'jugadas'), 0, 1e6, 0), ganadas: entero(propio(c, 'ganadas'), 0, 1e6, 0), pesco: entero(propio(c, 'pesco'), 0, 1e6, 0),
      aprecio: num(propio(c, 'aprecio'), -100, 100, 0), plata: entero(propio(c, 'plata'), 0, 9999, p.trae), dia: entero(propio(c, 'dia'), 0, 1e6, 0),
    };
  }
}
