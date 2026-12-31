/** Juntarse, casarse y vivir de a dos: lo que contesta, lo que hace por horas en la casa y cuándo se va. */
import { azar as deCelda } from '../arte/lienzo.ts';
import { cartel } from './avisos.ts';
import { agregar, pasada, tiene } from './bolsa.ts';
import { rancho } from './casas.ts';
import { PLANES_DICE, di, diNo, type Razon } from './charla-familia.ts';
import { llueve } from './clima.ts';
import { opcionesDeTenerHijos, ofrecerHuerfano } from './hijos.ts';
import { cercaDeFogon, dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { dejarEn, montonesDe } from './montones.ts';
import { ANIO, APRECIO, CASA_DE_DOS, CURA_PASA, EDADES, EMBARAZO, HIJOS, JUNTARSE } from './numeros-familia.ts';
import { BAILE, COMIDA, DESGASTE, FUEGO, TRATO } from './numeros.ts';
import { DESGASTA } from './obras.ts';
import { CENTRO, alArbol, andarNuevo, caminar, casaPara, charlar, diaDe, edadDe, esAdulto, hace, junto, mirarA, nombreDeCasa, opcionBailar, opcionPerdon, opcionRegalar, opina, padresDe, parientes, querer, ruedaDeBaile, vivencias, vivir, type Andar, type Opcion } from './personas.ts';
import { anotar } from './recuerdos.ts';
import { apuntar } from './salud.ts';
import { SITIOS, abierto, type Sitio } from './sitios.ts';
import { MINUTOS_DIA, azar, fecha } from './tiempo.ts';
import type { Articulo, Bulto, Mundo, Obra, Pareja, Persona } from './tipos.ts';
import { QUIENES } from './vecinos.ts';
import { choque, hecha, lugarLibre } from './vivo.ts';

export const laPareja = (m: Mundo): Persona | null => (m.pareja && m.personas.find((p) => p.id === m.pareja!.persona)) || null;
/** Está en el rancho ahora, no en el pueblo ni de paseo. */
export const enCasa = (m: Mundo): boolean => { const p = laPareja(m); return !!p && p.casa === 'rancho' && m.pareja!.hace !== 'salio' && rancho(m) !== undefined; };

// ---------- La despensa ----------
const COMESTIBLE: readonly Articulo[] = ['carneAsada', 'leche', 'queso', 'pan', 'galleta', 'charque'];
const guardado = (m: Mundo): Bulto[][] => { const casa = rancho(m); return casa ? montonesDe(m, casa).map((q) => q.bolsa) : []; };
const cuenta = (m: Mundo, cuales: readonly Articulo[]): number => guardado(m).reduce((s, b) => s + b.reduce((t, q) => t + (cuales.includes(q.articulo) && !pasada(q, m.minuto) ? q.cantidad : 0), 0), 0);
/** Lo que hay para comer guardado en la casa, contando lo crudo que se puede cocinar. */
export const despensa = (m: Mundo): number => cuenta(m, [...COMESTIBLE, 'carneCruda']);
function sacarUno(m: Mundo, articulo: Articulo): Bulto | null {
  for (const bolsa of guardado(m)) {
    const i = bolsa.findIndex((b) => b.articulo === articulo && !pasada(b, m.minuto));
    if (i < 0) continue;
    const b = { ...bolsa[i]!, cantidad: 1 };
    if (--bolsa[i]!.cantidad <= 0) bolsa.splice(i, 1);
    return b;
  }
  return null;
}

// ---------- Que quiera ----------
const tieneObra = (m: Mundo, ...clases: Obra['clase'][]): boolean => m.obras.some((o) => hecha(o) && clases.includes(o.clase));
/** Lo que necesita ver para que su plan entre en tu casa. */
function entraSuPlan(m: Mundo, p: Persona): boolean {
  if (p.aprecio >= JUNTARSE.cambia) return true;
  switch (p.plan) {
    case 'tierra': return m.tierra.arreglada || tieneObra(m, 'corral', 'pozo', 'parral');
    case 'familia': return tieneObra(m, 'arcon', 'mesa') && despensa(m) > 0;
    case 'taller': return tieneObra(m, 'mesa', 'enramada');
    case 'suelta': return p.recuerdos.some((r) => r.que === 'cumplio');
    case 'pueblo': return false;
  }
}
/** Por qué no se junta con vos. null: quiere. */
export function razonPara(m: Mundo, p: Persona): Razon | 'plan' | null {
  const recientes = (que: Persona['recuerdos'][number]['que']): number => p.recuerdos.filter((r) => r.que === que).length;
  if (m.pareja) return 'otra';
  if (hace(m, p, 'no', JUNTARSE.insiste)) return 'insiste';
  if (Math.abs(m.yo.nacio - p.nacio) > JUNTARSE.edad * ANIO) return 'edad';
  if (!rancho(m)) return 'techo';
  if (m.buscado >= JUNTARSE.buscado) return 'buscado';
  if (recientes('robo')) return 'robo';
  if (m.fama <= JUNTARSE.fama) return 'fama';
  if (recientes('fallo') > recientes('cumplio')) return 'fallo';
  // Lo vivido antes de los 18 de quien juega fue amistad: no cuenta para esto.
  const desde = Math.max(p.conocio, m.yo.nacio + EDADES.adulto * ANIO);
  const juntos = vivencias(p, desde, m.minuto);
  if (m.minuto - desde < JUNTARSE.dias * MINUTOS_DIA || juntos.length < JUNTARSE.vivencias || new Set(juntos.map((r) => r.que)).size < JUNTARSE.clases) return 'poco';
  if (p.aprecio < JUNTARSE.aprecio) return 'aprecio';
  return entraSuPlan(m, p) ? null : 'plan';
}
const decirNo = (m: Mundo, p: Persona, r: Razon | 'plan'): string => (r === 'plan' ? PLANES_DICE[p.plan].no : diNo(m, p, r));
/** La última puerta: nadie de menos de 18 ni de la familia, venga el pedido de donde venga. */
export const puedenSerPareja = (m: Mundo, p: Persona): boolean => esAdulto(m.yo.nacio, m.minuto) && esAdulto(p.nacio, m.minuto) && !parientes(m, m.yo.id, p.id);

export function juntarse(m: Mundo, p: Persona): boolean {
  if (m.pareja || p.estado !== 'libre' || !rancho(m) || !puedenSerPareja(m, p)) return false;
  const ahora = Math.floor(m.minuto);
  p.estado = 'conmigo';
  p.casa = 'rancho';
  p.pos = null;
  // Lo que estaba pendiente entre dos que vivían lejos ya no hace falta.
  p.recuerdos = p.recuerdos.filter((r) => r.que !== 'promesa' && r.minuto <= m.minuto);
  m.pareja = { persona: p.id, desde: ahora, casados: false, visto: ahora, embarazo: null, hace: 'descansa' };
  for (const h of m.hijos) if (h.estado === 'seFue' && h.rumbo === 'familia' && h.padres.includes(p.id)) { h.estado = 'casa'; h.rumbo = ''; }
  apuntar(m, `${p.nombre} se vino a vivir al rancho.`);
  cartel(m, `${p.nombre} se viene a vivir con vos.`);
  return true;
}

// ---------- El cura y el casorio ----------
export const curaCerca = (m: Mundo): boolean => {
  const casa = rancho(m);
  return (m.cura.esta && (dist(m.jugador.pos, CENTRO) < CURA_PASA.pago || (!!casa && dist(m.jugador.pos, casa.pos) < 400)))
    || m.gente.some((g) => g.oficio === 'cura' && dist(g.pos, m.jugador.pos) < CURA_PASA.pueblo);
};
/** A las 8: llega, o sigue viaje. minuto: el de esa hora. */
export function pasaElCura(m: Mundo, minuto: number): void {
  const dia = diaDe(minuto);
  if (m.cura.esta) { m.cura.esta = false; return; }
  const ultimo = diaDe(m.cura.paso);
  if (dia < ultimo + CURA_PASA.cada + Math.floor(deCelda(ultimo, 5, 951) * CURA_PASA.mas)) return;
  m.cura = { paso: Math.floor(minuto), esta: true };
  if (dist(m.jugador.pos, CENTRO) < CURA_PASA.pago) cartel(m, 'Pasó el cura por el pago. Se queda hasta mañana.');
}

/** La fiesta la arma quien te quiere. false: no hubo a quién convidar. */
function festejar(m: Mundo): boolean {
  const casa = rancho(m);
  const invitados = QUIENES.filter((q) => m.trato[q] >= BAILE.trato);
  if (!casa || !invitados.length) return false;
  if (!m.baile) m.baile = { obra: casa.id, hasta: m.minuto + BAILE.minutos, invitados, pelea: 'no' };
  for (const q of invitados) anotar(m, q, 'casorio', TRATO.minga);
  cartel(m, 'Vinieron a festejar el casorio, y nadie llegó con las manos vacías.');
  return true;
}
const PLAZO = 6;
function casarse(m: Mundo, p: Persona): void {
  if (!m.pareja && !juntarse(m, p)) return;
  m.pareja!.casados = true;
  if (p.casa !== 'rancho') { p.casa = 'rancho'; p.pos = null; }
  p.recuerdos = p.recuerdos.filter((r) => r.que !== 'promesa');
  querer(p, APRECIO.cumplio);
  apuntar(m, `Te casaste con ${p.nombre}.`);
  cartel(m, `${p.nombre} y vos: casados.`);
  const casa = rancho(m);
  if (casa && dist(casa.pos, m.jugador.pos) > 400) { vivir(m, p, 'promesa', (diaDe(m.minuto) + PLAZO) * MINUTOS_DIA); cartel(m, 'La fiesta queda para cuando vuelvas al rancho.'); }
  else if (!festejar(m)) cartel(m, 'Hubo dos testigos y un asado chico. Alcanzó.');
}
const pendiente = (p: Persona) => p.recuerdos.find((r) => r.que === 'promesa');

/** El pueblo con cura más cercano. */
function puebloConCura(m: Mundo): Sitio | null {
  const casa = rancho(m);
  if (!casa) return null;
  const { anio } = fecha(m);
  let mejor: Sitio | null = null;
  for (const s of SITIOS) if (s.gente.some((g) => g.oficio === 'cura') && abierto(s, anio) && (!mejor || dist(s.pos, casa.pos) < dist(mejor.pos, casa.pos))) mejor = s;
  return mejor;
}

// ---------- Lo que se le puede decir ----------
/** Con alguien suelto y sin parentesco: ya lo miró personas.ts, y se vuelve a mirar acá. */
export function opcionesDeNoviazgo(m: Mundo, p: Persona): Opcion[] {
  // Se ofrece cuando ya se trataron un poco, sea cual sea la respuesta: que la opción esté no dice nada.
  if (!puedenSerPareja(m, p) || p.estado !== 'libre' || m.minuto - p.conocio < 2 * MINUTOS_DIA) return [];
  const opcion = (id: string, rotulo: string, si: () => void, dice: () => string): Opcion => ({
    id, rotulo, activo: true, decide: () => {
      const r = razonPara(m, p);
      if (!r) return { dice: [dice()], hace: si };
      return { dice: [decirNo(m, p, r)], hace: () => { vivir(m, p, 'no'); querer(p, r === 'insiste' ? APRECIO.insiste : APRECIO.no); } };
    },
  });
  const r = [opcion('juntarse', 'Proponerle vivir juntos', () => { juntarse(m, p); }, () => di(m, p, 'si'))];
  if (curaCerca(m)) r.push(opcion('casarse', 'Proponerle casamiento', () => casarse(m, p), () => di(m, p, 'casaSi')));
  return r;
}

/** La última vez que les robaron, para comentarlo. No se guarda. */
const entraron = new WeakMap<Mundo, number>();
/** Lo que tiene para decir hoy, de lo más urgente a lo de todos los días. */
export function queOpina(m: Mundo, p: Persona): string[] {
  const u = m.pareja!;
  const casa = rancho(m);
  const r: string[] = [];
  if (p.recuerdos.some((q) => q.que === 'duelo' && m.minuto - q.minuto < 6 * MINUTOS_DIA)) r.push(di(m, p, 'duelo'));
  if (hace(m, p, 'ausencia', 2)) r.push(di(m, p, 'ausencia'));
  if (m.minuto - (entraron.get(m) ?? -1e9) < 3 * MINUTOS_DIA) r.push(di(m, p, 'robaron'));
  if (casa && !despensa(m)) r.push(di(m, p, 'sinComida'));
  if (casa && casa.estado < DESGASTE.gotea) r.push(di(m, p, 'gotea'));
  if (u.embarazo?.lleva === 'pareja' && m.minuto - u.embarazo.desde > 4 * MINUTOS_DIA) r.push(di(m, p, 'mama'));
  const como = opina(m, p);
  if (como) r.push(como);
  if (r.length > 1) return r.slice(0, 2);
  if (p.aprecio < 25) return [...r, di(m, p, 'frio')];
  const de = u.hace === 'duerme' || u.hace === 'salio' ? 'descansa' : u.hace;
  return [...r, di(m, p, Math.floor(m.minuto / 240) % 3 === 0 ? 'calido' : de)];
}

export function opcionesDePareja(m: Mundo, p: Persona): Opcion[] {
  const u = m.pareja;
  if (!u || u.persona !== p.id) return [];
  const r: Opcion[] = [
    charlar(m, p, 'charlar:dia', 'Conversar', () => queOpina(m, p)),
    charlar(m, p, 'charlar:plan', 'Hablar de lo que quiere', () => [PLANES_DICE[p.plan].dice[2]]),
    opcionRegalar(m, p), ...opcionPerdon(m, p), ...opcionBailar(m, p),
  ];
  if (!u.casados) {
    if (curaCerca(m)) r.push({ id: 'casarse', rotulo: 'Casarse', activo: true, decide: () => (p.aprecio < JUNTARSE.casarse || (p.plan === 'suelta' && p.aprecio < JUNTARSE.cambia)
      ? { dice: [di(m, p, 'casaNo')], hace: () => vivir(m, p, 'no') } : { dice: [di(m, p, 'casaSi')], hace: () => casarse(m, p) }) });
    else if (p.casa === 'rancho') {
      const s = puebloConCura(m);
      if (s) r.push({ id: 'cita', rotulo: `Quedar en ${s.nombre} para casarse`, activo: !u.embarazo, decide: () => (p.aprecio < JUNTARSE.casarse || (p.plan === 'suelta' && p.aprecio < JUNTARSE.cambia)
        ? { dice: [di(m, p, 'casaNo')], hace: () => vivir(m, p, 'no') }
        : { dice: [di(m, p, 'casaSi'), `Te va a esperar allá ${PLAZO} días.`], hace: () => { p.casa = s.id; p.pos = null; u.hace = 'salio'; vivir(m, p, 'promesa', (diaDe(m.minuto) + PLAZO) * MINUTOS_DIA); } }) });
    }
  }
  r.push(...opcionesDeTenerHijos(m, p), ...ofrecerHuerfano(m, p));
  r.push({ id: 'separarse', rotulo: 'Decirle que cada cual por su lado', activo: !u.embarazo, decide: () => ({ dice: [di(m, p, 'adios')], hace: () => seVa(m, 'pelea') }) });
  return r;
}

/** Junta sus cosas y se va, con los hijos chicos que son suyos. */
export function seVa(m: Mundo, porque: 'ausencia' | 'pelea'): void {
  const p = laPareja(m);
  if (!p) { m.pareja = null; return; }
  const casa = rancho(m);
  const cerca = !!casa && dist(casa.pos, m.jugador.pos) < 400;
  p.estado = 'libre';
  p.casa = casaPara(m.minuto, p.id + diaDe(m.minuto), p.id % 2 === 0);
  p.pos = null;
  p.aprecio = Math.min(p.aprecio, 20);
  p.recuerdos = p.recuerdos.filter((r) => r.que !== 'promesa');
  vivir(m, p, porque);
  m.pareja = null;
  const van = m.hijos.filter((h) => (h.estado === 'casa' || h.estado === 'sigue') && h.padres.includes(p.id) && edadDe(h.nacio, m.minuto) < EDADES.chico);
  for (const h of van) { h.estado = 'seFue'; h.rumbo = 'familia'; h.pos = null; }
  const con = van.length ? ` con ${van.map((h) => h.nombre).join(' y ')}` : '';
  apuntar(m, `${p.nombre} se fue del rancho${con}. Está por ${nombreDeCasa(p.casa)}.`);
  cartel(m, cerca ? `${p.nombre} juntó sus cosas y se fue${con}.` : `Te alcanzó la noticia: ${p.nombre} se fue del rancho${con}.`);
}

/** Se despide a quien vivía con vos. Queda en el árbol, al costado del rancho. */
export function despedir(m: Mundo, p: Persona, causa: string): void {
  const u = m.pareja?.persona === p.id ? m.pareja : null;
  m.personas.splice(m.personas.indexOf(p), 1);
  alArbol(m, { id: p.id, nombre: p.nombre, aspecto: p.aspecto, nacio: p.nacio, murio: Math.floor(m.minuto), causa, padres: padresDe(p), pareja: u ? m.nombre : '',
    vida: u ? `Vivió con ${m.nombre} desde ${fechaTexto(u.desde)}.` : 'Terminó sus días en el rancho.', tumba: junto(m), genero: p.genero });
  if (u) m.pareja = null;
  apuntar(m, `Murió ${p.nombre}.`);
}
const fechaTexto = (minuto: number): string => `${1797 + Math.floor((2 + diaDe(minuto)) / 12)}`;

// ---------- La casa por horas ----------
function quehacer(m: Mundo, p: Persona, hora: number, dia: number): Pareja['hace'] {
  const u = m.pareja!;
  if (p.casa !== 'rancho') return 'salio';
  if (hora < 6 || hora >= 21) return 'duerme';
  const pesado = u.embarazo?.lleva === 'pareja' && m.minuto - u.embarazo.desde >= EMBARAZO.avanzado;
  if (hora >= 9 && hora < 17 && !u.embarazo && deCelda(p.id * 131 + dia, p.nacio % 100003, 952) < CASA_DE_DOS.sale) return 'salio';
  if (hora === 12 || hora === 19) return 'cocina';
  if (hora === 6 || hora === 11 || hora === 18) return 'fuego';
  if (hora === 13 || hora === 20 || pesado || llueve(m.clima)) return 'descansa';
  return hora === 7 || hora === 17 ? 'agua' : 'huerta';
}
const fogonPropio = (m: Mundo, casa: Obra): Obra | undefined => m.obras.find((o) => o.clase === 'fogon' && hecha(o) && dist(o.pos, casa.pos) <= CASA_DE_DOS.cerca);

/** La mesa del mediodía: come quien esté. */
function comer(m: Mundo, p: Persona | null): void {
  const gurises = m.hijos.filter((h) => h.estado === 'casa' && edadDe(h.nacio, m.minuto) >= EDADES.brazos);
  const bocas = (p ? 1 : 0) + Math.ceil(gurises.length / 2);
  for (let i = 0; i < bocas; i++) {
    if (COMESTIBLE.some((a) => sacarUno(m, a))) continue;
    if (p) querer(p, CASA_DE_DOS.hambre);
    for (const h of gurises) h.carino = Math.max(0, h.carino - 1);
    return;
  }
}
/** Lo que se hace en la casa al dar cada hora. */
export function horaEnCasa(m: Mundo, hora: number, dia: number): void {
  const p = laPareja(m);
  const u = m.pareja;
  const casa = rancho(m);
  if (u && p) u.hace = quehacer(m, p, hora, dia);
  if (!casa) return;
  if (hora === 3 && Object.keys(m.falta).length) entraron.set(m, m.minuto);
  const esta = u && p && enCasa(m) ? u : null;
  // También cuando el rato pasa de una vez, sin cuadros: estabas ahí.
  if (esta && dist(casa.pos, m.jugador.pos) <= CASA_DE_DOS.juntos) esta.visto = Math.floor(m.minuto);
  if (hora === 12) comer(m, esta ? p : null);
  // Los gurises arriman leña; la pareja, dos veces.
  if (hora === 8) {
    const ayudan = m.hijos.filter((h) => h.estado === 'casa' && edadDe(h.nacio, m.minuto) >= EDADES.aprende).length;
    juntarLena(m, casa, (esta ? 2 : 0) + Math.min(2, ayudan));
  }
  const grandes = m.hijos.filter((h) => h.estado === 'casa' && edadDe(h.nacio, m.minuto) >= EDADES.grande).length;
  if (hora === 10 && grandes) arreglar(m, casa, grandes * CASA_DE_DOS.arregla);
  if (!esta || !p) return;
  if (esta.hace === 'fuego' || esta.hace === 'cocina') {
    const f = fogonPropio(m, casa);
    if (f && f.hasta - m.minuto < CASA_DE_DOS.fuego && sacarUno(m, 'lena')) f.hasta = Math.min(m.minuto + FUEGO.tope, Math.max(m.minuto, f.hasta) + FUEGO.carga);
  }
  if (esta.hace === 'cocina' && cercaDeFogon(m, casa.pos, CASA_DE_DOS.cerca)) for (const bolsa of guardado(m)) {
    for (let i = 0, n = 4; i < n; i++) {
      const k = bolsa.findIndex((b) => b.articulo === 'carneCruda' && !pasada(b, m.minuto));
      if (k < 0) break;
      const cruda = bolsa[k]!;
      if (!agregar(bolsa, { ...cruda, articulo: 'carneAsada', cantidad: 1 })) break;
      if (--cruda.cantidad <= 0) bolsa.splice(k, 1);
    }
  }
  if (esta.hace === 'huerta') arreglar(m, casa, CASA_DE_DOS.arregla);
  if (esta.hace === 'agua' && tiene(m, 'chifle') && m.jugador.chifle < COMIDA.sorbos && dist(casa.pos, m.jugador.pos) < CASA_DE_DOS.cerca) { m.jugador.chifle = COMIDA.sorbos; cartel(m, `${p.nombre} te llenó el chifle.`); }
}
function juntarLena(m: Mundo, casa: Obra, cuanta: number): void {
  const falta = CASA_DE_DOS.lena - cuenta(m, ['lena']);
  // Sin lugar para otro montón no se tira nada de lo que ya estaba.
  if (cuanta <= 0 || falta <= 0 || m.montones.length > 50) return;
  dejarEn(m, { x: casa.pos.x + 72, y: casa.pos.y + 4 }, [{ articulo: 'lena', cantidad: Math.min(cuanta, falta), nacio: Math.floor(m.minuto), calidad: 1 }], 0);
}
function arreglar(m: Mundo, casa: Obra, cuanto: number): void {
  let peor: Obra | null = null;
  for (const o of m.obras) if (hecha(o) && DESGASTA.includes(o.clase) && o.estado < 90 && dist(o.pos, casa.pos) < 300 && (!peor || o.estado < peor.estado)) peor = o;
  if (peor) peor.estado = Math.min(100, peor.estado + cuanto);
}

/** Una vez por día: cómo va la cosa, y si se queda. */
export function diaDePareja(m: Mundo): void {
  const u = m.pareja;
  const p = laPareja(m);
  if (!u || !p) return;
  const dia = diaDe(m.minuto);
  const q = pendiente(p);
  if (q && dia > diaDe(q.minuto)) {
    p.recuerdos.splice(p.recuerdos.indexOf(q), 1);
    vivir(m, p, 'fallo');
    querer(p, APRECIO.fallo);
    if (p.casa !== 'rancho') { p.casa = 'rancho'; p.pos = null; cartel(m, `${p.nombre} se cansó de esperarte en el pueblo y volvió al rancho.`); }
  }
  // Mientras espera en el pueblo sabe que estás en camino.
  const falta = p.casa === 'rancho' ? dia - diaDe(u.visto) : 1;
  if (falta <= 1) querer(p, CASA_DE_DOS.porDia);
  else if (falta >= CASA_DE_DOS.enfria) querer(p, CASA_DE_DOS.frio);
  if (falta === CASA_DE_DOS.enfria) vivir(m, p, 'ausencia');
  if (falta === CASA_DE_DOS.recado) cartel(m, `Te llegó recado de ${p.nombre}: ${di(m, p, 'recado')}.`);
  if (!rancho(m)) querer(p, CASA_DE_DOS.sinTecho);
  if (m.buscado >= 60) querer(p, CASA_DE_DOS.buscado);
  // Con una criatura en camino, nadie se va.
  if (u.embarazo) return;
  if (falta >= CASA_DE_DOS.seVa) { if (p.aprecio < 10 || azar(m) < CASA_DE_DOS.chanceAusente) seVa(m, 'ausencia'); }
  else if (p.aprecio < CASA_DE_DOS.harta) { if (azar(m) < CASA_DE_DOS.chanceHarta) seVa(m, 'pelea'); }
  else if (edadDe(p.nacio, m.minuto) > 65 && azar(m) < 0.01) { cartel(m, `${p.nombre} se durmió anoche y no despertó.`); despedir(m, p, 'Por los años'); }
}
/** La fiesta que quedó debiéndose, al volver al rancho. */
export function fiestaPendiente(m: Mundo): void {
  const p = laPareja(m);
  const casa = rancho(m);
  if (!p || !casa || !m.pareja!.casados || m.baile || dist(casa.pos, m.jugador.pos) > 200) return;
  const q = pendiente(p);
  if (!q) return;
  p.recuerdos.splice(p.recuerdos.indexOf(q), 1);
  vivir(m, p, 'cumplio');
  if (!festejar(m)) cartel(m, 'No vino nadie a la fiesta. Comieron ustedes, y quedó para mañana.');
}

/** Lo que multiplica la chance de que entren ladrones. Lo pide casas.ts. */
export const cuidaLaCasa = (m: Mundo): number =>
  enCasa(m) ? CASA_DE_DOS.cuida : m.hijos.some((h) => h.estado === 'casa' && edadDe(h.nacio, m.minuto) >= 14) ? CASA_DE_DOS.cuidaHijo : 1;

// ---------- Moverse en la casa ----------
/** Quién duerme no conversa. */
export const deNoche = (m: Mundo): boolean => { const h = fecha(m).hora; return h < 6 || h >= 21; };
/** Dónde está haciendo lo suyo alguien de la casa. null: salió. */
function lugarEnCasa(m: Mundo, p: Persona, casa: Obra): Punto | null {
  if (m.baile) return ruedaDeBaile(m, m.personas.indexOf(p));
  const { x, y } = casa.pos;
  const que = m.pareja?.persona === p.id ? m.pareja.hace : deNoche(m) ? 'duerme' : (['descansa', 'huerta', 'fuego'] as const)[Math.floor(m.minuto / 240) % 3]!;
  if (que === 'salio') return null;
  if (que === 'duerme' || m.clima === 'tormenta') return { x: x - 22 - (p.id % 2) * 14, y: y - 30 };
  const f = fogonPropio(m, casa);
  const pozo = m.obras.find((o) => o.clase === 'pozo' && hecha(o) && dist(o.pos, casa.pos) < 300);
  if (que === 'fuego' || que === 'cocina') return f ? { x: f.pos.x + 18, y: f.pos.y + 8 } : { x: x + 36, y: y + 28 };
  if (que === 'agua') return pozo ? { x: pozo.pos.x + 20, y: pozo.pos.y + 10 } : { x: x - 78, y: y + 34 };
  if (que === 'huerta') return { x: x - 66 + (Math.floor(m.minuto / 60) % 3) * 12, y: y + 30 };
  return { x: x + 26 + (p.id % 2) * 16, y: y + 30 };
}
type Paso = Andar & { meta: Punto | null };
const pasos = new WeakMap<Persona, Paso>();
/** Al cambiar la hora o la casa: adónde va cada uno. */
export function repartir(m: Mundo): void {
  const casa = rancho(m);
  for (const p of m.personas) {
    if (p.casa !== 'rancho') continue;
    // A quien está sentado a la puerta lo pone anos.ts.
    if (p.id === m.anos.viejo?.id) { p.pos = null; continue; }
    const s = casa && dist(casa.pos, m.jugador.pos) < 1100 ? lugarEnCasa(m, p, casa) : null;
    const meta = s && lugarLibre(s, choque(m));
    let a = pasos.get(p);
    if (!a) pasos.set(p, (a = { ...andarNuevo(), meta }));
    a.meta = meta;
    if (!meta) p.pos = null;
    else if (!p.pos) p.pos = { ...meta };
  }
}
export function moverEnCasa(m: Mundo, dt: number): void {
  for (const p of m.personas) {
    if (!p.pos) continue;
    const d = dist(p.pos, m.jugador.pos);
    if (p.estado === 'conmigo' && d <= CASA_DE_DOS.juntos) m.pareja!.visto = Math.floor(m.minuto);
    const a = p.casa === 'rancho' ? pasos.get(p) : undefined;
    if (a?.meta && dist(p.pos, a.meta) > 3) caminar(m, p, a.meta, HIJOS.andar, dt, a);
    // Si te arrimás, te mira.
    else if (d < 90) caraA(m, p);
    else if (p.mirada.paso) p.mirada = { ...p.mirada, paso: 0 };
  }
}
function caraA(m: Mundo, p: Persona): void {
  if (p.casa === 'rancho' && deNoche(m)) return;
  mirarA(p, m.jugador.pos);
}
