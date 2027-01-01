/** El caballo: enlazarlo, domarlo, montarlo, cansarlo, cargarlo y que te siga. Contrato en docs/etapa-4.md. */
import { embarazoAvanzado } from './hijos.ts';
import { azar as deCelda } from '../arte/lienzo.ts';
import { CUADRO_INICIAL, elegirCuadro, mover, type Cuadro } from './andar.ts';
import { avisar, cartel } from './avisos.ts';
import { acomodar, dar, gastar, lugaresBolsa, pesoDe, tiene, traspasar } from './bolsa.ts';
import { aguanta, dejarEn } from './montones.ts';
import { andarHacia, rutaVacia, type Choque, type Ruta } from './camino.ts';
import { danar } from './cuerpo.ts';
import { fallasMax, franjaLazo, puede, sigilo } from './destrezas.ts';
import { DESTREZA } from './numeros-gente.ts';
import { tomar } from './fauna.ts';
import { bolsa as leerBolsa, bool, coordenada, entero, limpiarNombre, lista, mirada as leerMirada, num, propio, uno } from './guardado.ts';
import { dist, miradaDe } from './lugares.ts';
import { CASAS, adentroDe, type Punto, type Tipo } from './mapa.ts';
import { ALFORJAS, CABALLO, LAZO, PESO, RADIO, RIO, TOPES, VINO } from './numeros.ts';
import { loVen } from './peones.ts';
import { nivel, pasoCrecido } from './rios.ts';
import { anchoDelAgua, cercaDeAgua, orillaHonda, pasoEn } from './terreno.ts';
import { MINUTOS_DIA, MINUTOS_POR_SEGUNDO, azar } from './tiempo.ts';
import { PELAJES, type AccionPosible, type Caballo, type Mundo, type Orden, type Pedido } from './tipos.ts';
import { choque, choqueAlto, choqueNado, elHogar, hecha, lugarLibre } from './vivo.ts';
import { cercanos } from './zonas.ts';

/** Cómo va, para dibujarlo. */
export type Aire = 'quieto' | 'pasta' | 'paso' | 'trote' | 'galope' | 'nada' | 'corcovo';
type Doma = { t: number; aciertos: number; pide: number; fallas: number; sin: number };
type Animo = { ruta: Ruta; cuadro: Cuadro; rumbo: Punto; resto: number; espera: number; susto: number; /** Segundos que le quedan de boleado: no puede andar. */ atado: number; tiron: number; proxTiron: number; aire: Aire };
const animos = new WeakMap<Caballo, Animo>();
const domas = new WeakMap<Mundo, Doma>();
function animo(c: Caballo): Animo {
  let a = animos.get(c);
  if (!a) animos.set(c, (a = { ruta: rutaVacia(), cuadro: { ...CUADRO_INICIAL, ...c.mirada, tiempo: 0 }, rumbo: { x: 0, y: 0 }, resto: 0, espera: 1 + (Math.abs(c.id) % 5), susto: 0, atado: 0, tiron: 0, proxTiron: 2, aire: 'quieto' }));
  return a;
}
export const aireDe = (c: Caballo): Aire => animo(c).aire;

export const montado = (m: Mundo): Caballo | null => m.caballos.find((c) => c.estado === 'montado') ?? null;
export const elCaballo = (m: Mundo, id: number): Caballo | undefined => m.caballos.find((c) => c.id === id);
export const nombreCaballo = (c: Caballo): string => c.nombre || `el ${PELAJES[c.pelaje]!}`;
const conMayuscula = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export function caballoNuevo(o: { id: number; pos: Punto; semilla: number; dueno: Caballo['dueno']; manso: number; recado?: boolean }): Caballo {
  const al = (k: number): number => deCelda(Math.floor(o.semilla * 65536), k, 951);
  return {
    id: o.id, pelaje: Math.floor(al(1) * PELAJES.length), nombre: '', pos: { x: o.pos.x, y: o.pos.y }, mirada: { vista: 'costado', espejo: al(2) < 0.5, paso: 0 },
    estado: 'suelto', dueno: o.dueno, robado: false, mansedumbre: o.manso, aire: 100, fondo: 100, ligereza: Math.round((0.9 + al(3) * 0.22) * 100) / 100,
    recado: o.recado === true, alforjas: false, carga: [], casa: { x: o.pos.x, y: o.pos.y },
  };
}
const propios = (m: Mundo): Caballo[] => m.caballos.filter((c) => c.dueno === 'mio');
export const hayLugarParaOtro = (m: Mundo): boolean => propios(m).length < TOPES.caballos;

/** Un lugar libre sin otro caballo encima: un caballo ocupa unos 48 por 20. */
function lugarParaCaballo(m: Mundo, p: Punto): Punto {
  const libre = choque(m);
  const tapado = (x: number, y: number): boolean => m.caballos.some((c) => Math.abs(c.pos.x - x) < 48 && Math.abs(c.pos.y - y) < 20);
  for (let r = 0; r <= 120; r += 12) {
    for (let i = 0; i < (r ? 16 : 1); i++) {
      const x = Math.round(p.x + Math.cos((i * Math.PI) / 8) * r);
      const y = Math.round(p.y + Math.sin((i * Math.PI) / 8) * r);
      if (!tapado(x, y) && libre(x, y) && !enHondo(x, y)) return { x, y };
    }
  }
  return lugarLibre(p, libre);
}

/** Suma un caballo tuyo (comprado, cambiado o regalado), que te queda esperando ahí. */
export function sumarCaballo(m: Mundo, o: { pos: Punto; semilla: number; manso?: number; recado?: boolean }): Caballo | null {
  if (!hayLugarParaOtro(m)) return null;
  const c = caballoNuevo({ id: m.serie++, pos: lugarParaCaballo(m, o.pos), semilla: o.semilla, dueno: 'mio', manso: o.manso ?? 100, recado: o.recado ?? false });
  c.estado = 'queda';
  m.caballos.push(c);
  return c;
}
/** Uno que nació con la zona pasa a guardarse con la partida. */
function apropiar(m: Mundo, c: Caballo): void {
  if (c.id < 0) { tomar(m, c.id); c.id = m.serie++; }
  c.dueno = 'mio';
}

// ---------- La carga y el apero ----------
export const lugaresCaballo = (c: Pick<Caballo, 'alforjas'>): number => CABALLO.bultos + (c.alforjas ? ALFORJAS.lugares : 0);
export const kilosCaballo = (c: Pick<Caballo, 'alforjas'>): number => CABALLO.carga + (c.alforjas ? ALFORJAS.kilos : 0);

/** El caballo cambia de manos pero lo tuyo no: la carga y las alforjas quedan en el suelo. Devuelve si había algo. */
export function tirarAlforjas(m: Mundo, c: Caballo): boolean {
  const cosas = [...c.carga, ...(c.alforjas ? [{ articulo: 'alforjas' as const, cantidad: 1, nacio: Math.floor(m.minuto), calidad: 1 }] : [])];
  if (!cosas.length) return false;
  dejarEn(m, c.pos, cosas, 0);
  c.carga = [];
  c.alforjas = false;
  return true;
}

// ---------- Por dónde pasa ----------
/** El agua ahí está crecida: ni a nado. */
const crecida = (m: Mundo, x: number, y: number): boolean => {
  if (m.crecida.chica < RIO.cierra && m.crecida.grande < RIO.cierra) return false;
  return pasoCrecido(m, x, y) !== null || nivel(m, anchoDelAgua(x, y)) >= RIO.cierra;
};
const enHondo = (x: number, y: number): boolean => cercaDeAgua(x, y) && orillaHonda(x, y) < 0;
/** Agua honda y fuera de un paso: se va a nado. */
export const nadando = (p: Punto): boolean => enHondo(p.x, p.y) && pasoEn(p.x, p.y) === null;

/** A pie: con creciente no se entra al paso. El que ya está adentro puede salir. */
export function sinCreciente(m: Mundo, desde: Punto, esLibre: Choque): Choque {
  if ((m.crecida.chica < RIO.cierra && m.crecida.grande < RIO.cierra) || enHondo(desde.x, desde.y)) return esLibre;
  return (x, y) => esLibre(x, y) && !(enHondo(x, y) && crecida(m, x, y));
}
function paraMontado(m: Mundo, desde: Punto): Choque {
  const casas = [...CASAS, ...m.obras.filter((o) => o.clase === 'rancho' && hecha(o)).map((o) => o.pos)].filter((c) => dist(c, desde) < 220 && !adentroDe(c, desde));
  const puede = sinCreciente(m, desde, choqueNado(m));
  // A caballo no se entra a una casa.
  return casas.length ? (x, y) => puede(x, y) && !casas.some((c) => adentroDe(c, { x, y })) : puede;
}

// ---------- Subir y bajar ----------
function subir(m: Mundo, c: Caballo): void {
  const j = m.jugador;
  j.pos = { x: c.pos.x, y: c.pos.y };
  j.agachado = false;
  c.estado = 'montado';
  const a = animo(c);
  a.ruta = rutaVacia();
  a.tiron = 0;
}
export function bajarse(m: Mundo): boolean {
  const c = montado(m);
  if (!c) return false;
  if (domas.has(m)) return false;
  const j = m.jugador;
  if (nadando(j.pos)) { cartel(m, 'En lo hondo no te podés bajar.'); return false; }
  dejar(m, c, 'queda');
  return true;
}
/** Quien monta queda de a pie, al lado. */
function dejar(m: Mundo, c: Caballo, estado: Caballo['estado']): void {
  const j = m.jugador;
  c.pos = { x: j.pos.x, y: j.pos.y };
  c.casa = { ...c.pos };
  c.estado = estado;
  c.mirada = { ...c.mirada, paso: 0 };
  animo(c).aire = 'quieto';
  j.pos = lugarLibre({ x: c.pos.x, y: c.pos.y + 9 }, choque(m));
  domas.delete(m);
}
function caerse(m: Mundo, c: Caballo, texto: string, estado: Caballo['estado']): void {
  dejar(m, c, estado);
  if (estado === 'asustado') animo(c).susto = CABALLO.susto;
  avisar(m, { tipo: 'corcovo', donde: { x: m.jugador.pos.x, y: m.jugador.pos.y } });
  avisar(m, { tipo: 'herida' });
  cartel(m, texto);
  danar(m, CABALLO.caida, 'caida');
}

/** Te sacan de arriba a la fuerza: el caballo queda por ahí. false: no ibas montado. */
export function voltear(m: Mundo, texto: string): boolean {
  const c = montado(m);
  if (c) caerse(m, c, texto, 'queda');
  return c !== null;
}

function subirA(m: Mundo, c: Caballo): boolean {
  const j = m.jugador;
  if (montado(m) || j.durmiendo || dist(c.pos, j.pos) > CABALLO.montar) return false;
  if (c.dueno === 'ajeno') return robar(m, c);
  if (c.estado === 'enlazado') {
    // El bagual enlazado: arriba y a aguantar.
    if (embarazoAvanzado(m)) { cartel(m, 'Con la panza así, a domar no.'); return false; }
    if (!hayLugarParaOtro(m)) { cartel(m, 'No podés tener más caballos.'); return false; }
    subir(m, c);
    domas.set(m, { t: 0, aciertos: 0, pide: CABALLO.aciertos, fallas: 0, sin: 0 });
    avisar(m, { tipo: 'corcovo', donde: { ...c.pos } });
    cartel(m, '¡Aguantá! Apretá cuando la marca pase por la franja.');
    return true;
  }
  if (c.dueno !== 'mio') return false;
  subir(m, c);
  if (c.mansedumbre < 100 && !embarazoAvanzado(m) && azar(m) < CABALLO.corcovea * (1 - c.mansedumbre / 100)) {
    domas.set(m, { t: 0, aciertos: 0, pide: CABALLO.aciertosRedomon, fallas: 0, sin: 0 });
    avisar(m, { tipo: 'corcovo', donde: { ...c.pos } });
    cartel(m, `${conMayuscula(nombreCaballo(c))} corcovea. ¡Aguantá!`);
  }
  return true;
}

/** Llevarse un caballo ajeno: del palenque, y al galope. */
export function robar(m: Mundo, c: Caballo): boolean {
  if (c.dueno !== 'ajeno' || montado(m) || dist(c.pos, m.jugador.pos) > CABALLO.montar) return false;
  if (!hayLugarParaOtro(m)) { cartel(m, 'No podés tener más caballos.'); return false; }
  const visto = loVen(m) || m.gente.some((g) => dist(g.pos, m.jugador.pos) < 260);
  apropiar(m, c);
  c.robado = true;
  subir(m, c);
  if (visto) {
    m.buscado = Math.min(100, m.buscado + CABALLO.robado.buscado);
    m.fama = Math.max(-100, m.fama - CABALLO.robado.fama);
    avisar(m, { tipo: 'grito', donde: { x: c.pos.x, y: c.pos.y }, texto: '¡Ese caballo tiene dueño!' });
    cartel(m, 'Te vieron llevarte el caballo.');
  } else cartel(m, 'Te llevaste un caballo ajeno. Nadie te vio.');
  return true;
}

// ---------- El botón ----------
/** 0 a 1 y vuelta. */
const vaiven = (t: number, periodo: number): number => { const f = (t / periodo) % 2; return f < 1 ? f : 2 - f; };
const cercano = (m: Mundo, radio: number, sirve: (c: Caballo) => boolean): Caballo | undefined => {
  let mejor: Caballo | undefined;
  let d = radio;
  for (const c of m.caballos) {
    const e = c.estado === 'montado' ? Infinity : dist(c.pos, m.jugador.pos);
    if (e <= d && sirve(c)) { mejor = c; d = e; }
  }
  return mejor;
};
const enlazadoDe = (m: Mundo): Caballo | undefined => m.caballos.find((c) => c.estado === 'enlazado');

export function accionDoma(m: Mundo): AccionPosible | null {
  const d = domas.get(m);
  const c = d && montado(m);
  return d && c ? { tipo: 'jineteada', caballo: c.id, pulso: vaiven(d.t, CABALLO.pulso), avance: d.aciertos / d.pide, fallas: d.fallas } : null;
}
/** Lo urgente: el enlazado que tira, o que ya se puede montar. */
export function accionEnlazado(m: Mundo): AccionPosible | null {
  const c = enlazadoDe(m);
  if (!c) return null;
  if (animo(c).tiron > 0 && !montado(m)) return { tipo: 'sujetarCaballo', caballo: c.id };
  return !montado(m) && dist(c.pos, m.jugador.pos) <= CABALLO.montar ? { tipo: 'montar', caballo: c.id } : null;
}
/** Un bagual a tiro de lazo. */
export function accionBagual(m: Mundo): AccionPosible | null {
  if (!tiene(m, 'lazo') || enlazadoDe(m) || m.vacas.some((v) => v.estado === 'enlazada')) return null;
  const c = cercano(m, montado(m) ? CABALLO.enlazarMontado : CABALLO.enlazar, (q) => q.dueno === 'nadie' && q.estado === 'suelto');
  return c ? { tipo: 'enlazarCaballo', caballo: c.id, punteria: 0 } : null;
}
/** Subir al propio, o al ajeno si se anda agachado: así no se roba sin querer. */
export function accionMontar(m: Mundo): AccionPosible | null {
  const c = cercano(m, CABALLO.montar, (q) => q.dueno === 'mio' || (q.dueno === 'ajeno' && m.jugador.agachado));
  return c ? { tipo: 'montar', caballo: c.id } : null;
}
export function accionSoltar(m: Mundo): AccionPosible | null {
  const c = enlazadoDe(m);
  return c ? { tipo: 'soltarCaballo', caballo: c.id } : null;
}
/** Un toque del botón en algo de caballos. */
export function tocarCaballo(m: Mundo, a: AccionPosible): void {
  if (a.tipo === 'montar') { const c = elCaballo(m, a.caballo); if (c) subirA(m, c); }
  else if (a.tipo === 'bajarse') bajarse(m);
  else if (a.tipo === 'soltarCaballo') {
    const c = elCaballo(m, a.caballo);
    if (c?.estado === 'enlazado') { c.estado = 'suelto'; cartel(m, 'Lo soltaste.'); }
  } else if (a.tipo === 'jineteada') {
    const d = domas.get(m);
    if (!d) return;
    d.sin = 0;
    const mareo = m.jugador.males.borracho === undefined ? 0 : VINO.franja;
    if (a.pulso >= CABALLO.franja[0]! + mareo && a.pulso <= CABALLO.franja[1]! - mareo) d.aciertos++;
    else d.fallas++;
  }
}
/** Se soltó el botón con el lazo en el aire. */
export function tirarLazo(m: Mundo, id: number, punteria: number): void {
  const c = elCaballo(m, id);
  if (c?.estado !== 'suelto' || c.dueno !== 'nadie') return;
  const mareo = m.jugador.males.borracho === undefined ? 0 : VINO.franja;
  if (punteria >= franjaLazo(m)[0] + mareo && punteria <= franjaLazo(m)[1] - mareo && dist(c.pos, m.jugador.pos) <= CABALLO.largo * 0.85) {
    c.estado = 'enlazado';
    Object.assign(animo(c), { tiron: 0, proxTiron: 1.2 + azar(m), ruta: rutaVacia() });
    cartel(m, '¡Enlazado! Arrimate y montalo.');
  } else {
    asustar(m, c);
    cartel(m, 'Erraste el tiro y el bagual disparó.');
  }
}
/** Las boleadoras le trabaron las manos: queda en el suelo un rato, y al lado tuyo ya se lo puede montar. */
export function bolear(c: Caballo, segundos: number): void {
  c.estado = 'suelto';
  Object.assign(animo(c), { atado: segundos, susto: 0, resto: 0, aire: 'quieto' });
}
function asustar(m: Mundo, c: Caballo): void {
  c.estado = 'asustado';
  animo(c).susto = CABALLO.susto * (0.8 + azar(m) * 0.5);
}

// ---------- Arriba ----------
/** El buen jinete le devuelve el aire antes a lo suyo. */
const fuelle = (m: Mundo, c: Caballo): number => (c.dueno === 'mio' && puede(m, 'buenJinete') ? DESTREZA.buenJinete : 1);
const MONTE: readonly Tipo[] = ['tala', 'espinillo', 'coronilla', 'sauce', 'ceibo', 'palmera', 'ombu'];
/** Cuánto lo frena lo que tiene alrededor, de CABALLO.monte a 1. */
function freno(m: Mundo, p: Punto): number {
  const n = cercanos(p, 46, MONTE).filter((o) => dist(o, p) < 46 && !m.arboles.some((a) => a.objeto === o.id && a.estado === 'tocon')).length;
  return n < 2 ? 1 : Math.max(CABALLO.monte, 1 - (n - 1) * 0.2);
}

/** Un cuadro a caballo. Devuelve si anduvo. dir ya viene sin rumbo si las manos están ocupadas. */
export function cabalgar(m: Mundo, c: Caballo, dir: Punto, galope: boolean, dt: number): boolean {
  const j = m.jugador;
  const a = animo(c);
  const d = domas.get(m);
  if (d) return corcovear(m, c, a, d, dt);
  const quiere = dir.x !== 0 || dir.y !== 0;
  const nada = nadando(j.pos);
  if (galope && embarazoAvanzado(m)) galope = false;
  if (quiere && galope && !nada && a.aire !== 'galope' && c.aire < CABALLO.minimoAire) galope = false;
  const corre = quiere && galope && !nada && c.aire > 0 && c.fondo > CABALLO.cansado;
  let veces = nada ? CABALLO.trote * CABALLO.nado : corre ? CABALLO.galope : c.fondo > 0 ? CABALLO.trote : CABALLO.paso;
  veces *= c.ligereza;
  if (!nada) veces *= pasoEn(j.pos.x, j.pos.y) && enHondo(j.pos.x, j.pos.y) ? CABALLO.vado : freno(m, j.pos);
  const antes = j.pos;
  if (quiere) j.pos = mover(j.pos, dir, dt, paraMontado(m, j.pos), veces);
  const anduvo = j.pos.x !== antes.x || j.pos.y !== antes.y;
  if (!nada && nadando(j.pos)) { avisar(m, { tipo: 'chapuzon', donde: { ...j.pos } }); cartel(m, 'A nado. Se moja todo.'); }

  const gasto = (CABALLO.aguanta ? 100 / CABALLO.aguanta : 0) * (corre || nada ? CABALLO.exige : 1) * (c.recado || puede(m, 'enPelo') ? 1 : CABALLO.pelo);
  const antesFondo = c.fondo;
  if (anduvo || nada) c.fondo = Math.max(0, c.fondo - gasto * dt);
  if (antesFondo > CABALLO.cansado && c.fondo <= CABALLO.cansado) cartel(m, `${conMayuscula(nombreCaballo(c))} está cansado. Dejalo pastar o cambialo.`);
  c.aire = Math.max(0, Math.min(100, c.aire + (corre && anduvo ? -100 / CABALLO.galopa : (100 / (anduvo ? CABALLO.resuella : CABALLO.descansa)) * fuelle(m, c)) * dt));
  if (anduvo && c.mansedumbre < 100) {
    c.mansedumbre = Math.min(100, c.mansedumbre + (100 / CABALLO.amansa) * dt);
    if (c.mansedumbre >= 100) cartel(m, `${conMayuscula(nombreCaballo(c))} ya es manso.`);
  }
  a.aire = !anduvo ? (nada ? 'nada' : 'quieto') : nada ? 'nada' : corre ? 'galope' : c.fondo > 0 ? 'trote' : 'paso';
  a.cuadro = elegirCuadro(a.cuadro, quiere ? dir : { x: 0, y: 0 }, dt);
  c.mirada = miradaDe(a.cuadro);
  j.mirada = { ...c.mirada, paso: 0 };
  c.pos = { x: j.pos.x, y: j.pos.y };
  c.casa = { ...c.pos };
  return anduvo;
}

function corcovear(m: Mundo, c: Caballo, a: Animo, d: Doma, dt: number): boolean {
  const j = m.jugador;
  a.aire = 'corcovo';
  d.t += dt;
  d.sin += dt;
  if (d.sin >= CABALLO.tiempo) { d.sin = 0; d.fallas++; }
  a.resto -= dt;
  if (a.resto <= 0) {
    const r = azar(m) * Math.PI * 2;
    a.rumbo = { x: Math.cos(r), y: Math.sin(r) * 0.6 };
    a.resto = 0.35 + azar(m) * 0.4;
  }
  j.pos = mover(j.pos, a.rumbo, dt, choqueAlto(m), 0.7);
  if (nadando(j.pos)) j.pos = { ...c.pos };
  if (Math.abs(a.rumbo.x) > 0.1) c.mirada = { vista: 'costado', espejo: a.rumbo.x < 0, paso: Math.floor(d.t * 6) % 2 ? 1 : 2 };
  j.mirada = { ...c.mirada, paso: 0 };
  c.pos = { x: j.pos.x, y: j.pos.y };
  c.casa = { ...c.pos };
  if (d.fallas >= fallasMax(m, CABALLO.fallas)) {
    const bagual = c.dueno !== 'mio';
    caerse(m, c, bagual ? 'Te tiró al suelo y disparó.' : 'Te tiró al suelo.', bagual ? 'asustado' : 'queda');
  } else if (d.aciertos >= d.pide) {
    domas.delete(m);
    a.aire = 'quieto';
    a.resto = 0;
    if (c.dueno === 'mio') { c.mansedumbre = Math.min(100, c.mansedumbre + 6); cartel(m, 'Aflojó. Adelante.'); return false; }
    apropiar(m, c);
    c.mansedumbre = CABALLO.domado;
    c.fondo = Math.min(c.fondo, 60);
    m.fama = Math.min(100, m.fama + 2);
    cartel(m, 'Lo domaste. Es redomón: se amansa andándolo.');
  }
  return false;
}

// ---------- Los demás ----------
function empujar(c: Caballo, dir: Punto, velocidad: number, dt: number, esLibre: Choque): boolean {
  const x = c.pos.x + dir.x * velocidad * dt;
  const y = c.pos.y + dir.y * velocidad * dt;
  if (!esLibre(x, y)) return false;
  c.pos.x = x;
  c.pos.y = y;
  return true;
}

/** Cada cuadro, los que no se montan. sujeta: se está aguantando el tirón. */
export function moverCaballos(m: Mundo, dt: number, sujeta: boolean): void {
  const j = m.jugador;
  const arriba = montado(m);
  if (arriba && j.durmiendo) caerse(m, arriba, 'Te dormiste arriba y te caíste.', 'queda');
  const nado = choqueNado(m);
  const seco = choque(m);
  let fila = 0;
  for (const c of m.caballos) {
    if (c.estado === 'montado') continue;
    const a = animo(c);
    const d = dist(c.pos, j.pos);
    // Lejos de todo no hace falta moverlo.
    if (d > 1500 && c.estado !== 'sigue') { a.aire = 'pasta'; if (c.estado === 'asustado') c.estado = 'suelto'; continue; }
    if (a.atado > 0) {
      a.atado -= dt;
      a.aire = 'quieto';
      c.mirada = { ...c.mirada, paso: 0 };
      if (d <= CABALLO.montar && !arriba) { a.atado = 0; c.estado = 'enlazado'; Object.assign(a, { tiron: 0, proxTiron: 3 }); }
      continue;
    }
    const antes = { x: c.pos.x, y: c.pos.y };
    let dir: Punto = { x: 0, y: 0 };
    let corre = false;
    if (c.estado === 'enlazado') {
      if (d > CABALLO.largo) { asustar(m, c); cartel(m, 'Se cortó el lazo: el bagual se te fue.'); continue; }
      a.proxTiron -= dt;
      if (a.proxTiron <= 0 && a.tiron <= 0) { a.tiron = 1.2; a.proxTiron = 2.6 + azar(m) * 2; if (!arriba) cartel(m, 'El bagual tira: ¡aguantá!'); }
      if (a.tiron > 0) {
        a.tiron -= dt;
        // Montado, el lazo va atado a la cincha: aguanta el caballo.
        if (!sujeta && !arriba) { empujar(c, { x: (c.pos.x - j.pos.x) / (d || 1), y: (c.pos.y - j.pos.y) / (d || 1) }, 58, dt, seco); corre = true; }
      } else if (d > LAZO.sigue) andarHacia(c.pos, j.pos, 70, dt, a.ruta, seco);
    } else if (c.estado === 'asustado') {
      a.susto -= dt;
      corre = true;
      const h = { x: (c.pos.x - j.pos.x) / (d || 1), y: (c.pos.y - j.pos.y) / (d || 1) };
      if (!empujar(c, h, CABALLO.dispara, dt, seco) && !empujar(c, { x: -h.y, y: h.x }, CABALLO.dispara, dt, seco)) empujar(c, { x: h.y, y: -h.x }, CABALLO.dispara, dt, seco);
      if (a.susto <= 0) { c.estado = 'suelto'; if (c.dueno === 'nadie') c.casa = { x: c.pos.x, y: c.pos.y }; }
    } else if (c.estado === 'sigue') {
      if (d > CABALLO.pierde * (puede(m, 'tropillero') ? DESTREZA.tropillero : 1)) { c.estado = 'queda'; c.casa = { x: c.pos.x, y: c.pos.y }; cartel(m, `${conMayuscula(nombreCaballo(c))} quedó atrás.`); continue; }
      const lejos = CABALLO.lejos + 14 * fila++;
      if (d > lejos + (a.aire === 'quieto' || a.aire === 'pasta' ? 14 : 0)) { andarHacia(c.pos, j.pos, Math.min(CABALLO.seguir + 30, 60 + (d - lejos) * 1.6), dt, a.ruta, nado); corre = d > 150; }
    } else {
      if (c.dueno === 'nadie' && d < (arriba ? CABALLO.huyeMontado : j.agachado ? CABALLO.huyeAgachado * sigilo(m) : CABALLO.huye) && dist(c.pos, j.pos) > 0 && (a.cuadro.tiempo > 0 || azar(m) < dt * 1.5)) { asustar(m, c); continue; }
      const radio = c.dueno === 'mio' ? 26 : c.dueno === 'ajeno' ? 3 : 90;
      if (dist(c.pos, c.casa) > radio * 1.6 + 8) andarHacia(c.pos, c.casa, 40, dt, a.ruta, nado);
      else if (a.resto > 0) { a.resto -= dt; if (!empujar(c, a.rumbo, 14, dt, seco)) a.resto = 0; }
      else if ((a.espera -= dt) <= 0) {
        const r = azar(m) * Math.PI * 2;
        a.rumbo = { x: Math.cos(r), y: Math.sin(r) * 0.6 };
        a.resto = c.dueno === 'ajeno' ? 0 : 0.6 + azar(m) * 1.2;
        a.espera = 3 + azar(m) * 7;
      }
    }
    dir = { x: c.pos.x - antes.x, y: c.pos.y - antes.y };
    const largo = Math.hypot(dir.x, dir.y);
    if (largo > 0.01) {
      a.cuadro = elegirCuadro(a.cuadro, dir, dt);
      a.aire = nadando(c.pos) ? 'nada' : corre || largo / dt > 145 ? 'galope' : largo / dt > 50 ? 'trote' : 'paso';
    } else {
      a.cuadro = { ...a.cuadro, paso: 0, tiempo: 0 };
      a.aire = c.estado === 'suelto' || c.estado === 'queda' ? (a.espera > 1.4 && c.dueno !== 'ajeno' ? 'pasta' : 'quieto') : 'quieto';
    }
    c.mirada = miradaDe(a.cuadro);
  }
}

/** Con el reloj, también durmiendo: descansan, y de noche los pueden robar. */
export function correrCaballos(m: Mundo, antes: number): void {
  const seg = (m.minuto - antes) / MINUTOS_POR_SEGUNDO;
  for (const c of m.caballos) {
    if (c.dueno !== 'mio') continue;
    const quieto = aireDe(c) === 'quieto' || aireDe(c) === 'pasta';
    if (c.estado === 'montado') { if (quieto) c.fondo = Math.min(100, c.fondo + (100 / CABALLO.reponeMontado) * seg); continue; }
    if (quieto) c.fondo = Math.min(100, c.fondo + (100 / CABALLO.repone) * seg);
    c.aire = Math.min(100, c.aire + (100 / CABALLO.descansa) * fuelle(m, c) * seg);
  }
  // A las tres de la mañana.
  if (Math.floor((m.minuto - 180) / MINUTOS_DIA) <= Math.floor((antes - 180) / MINUTOS_DIA)) return;
  const chance = CABALLO.roban * (m.jugador.durmiendo && m.jugador.males.borracho !== undefined ? 3 : 1);
  const faltan = m.caballos.filter((c) => c.dueno === 'mio' && c.estado === 'queda' && !cuidado(m, c) && azar(m) < chance);
  if (!faltan.length) return;
  m.caballos = m.caballos.filter((c) => !faltan.includes(c));
  // Se llevan todo lo que tenía puesto, y se dice.
  const puesto = [faltan.some((c) => c.recado) && 'el recado', faltan.some((c) => c.alforjas) && 'las alforjas', faltan.some((c) => c.carga.length) && 'la carga'].filter(Boolean).join(', ');
  cartel(m, (faltan.length === 1 ? `Te robaron ${nombreCaballo(faltan[0]!)}, que había quedado solo.` : `Te robaron ${faltan.length} caballos que habían quedado solos.`)
    + (puesto ? ` Se fueron con ${puesto}.` : ''));
}
/** Cerca tuyo y despierto, o en lo de uno, no lo tocan. */
const cuidado = (m: Mundo, c: Caballo): boolean => (dist(c.pos, m.jugador.pos) < 220 && m.jugador.males.borracho === undefined)
  || m.obras.some((o) => hecha(o) && (o.clase === 'rancho' || o.clase === 'corral' || o.clase === 'enramada') && dist(o.pos, c.pos) < 200);

// ---------- Pedidos ----------
function silbar(m: Mundo): boolean {
  avisar(m, { tipo: 'relincho', donde: { x: m.jugador.pos.x, y: m.jugador.pos.y } });
  const c = cercano(m, CABALLO.silbido * (puede(m, 'tropillero') ? DESTREZA.silbido : 1), (q) => q.dueno === 'mio');
  if (!c) { cartel(m, propios(m).length ? 'Silbaste. Ninguno está tan cerca.' : 'Silbaste, pero no tenés caballo.'); return false; }
  c.estado = 'sigue';
  cartel(m, `Ahí viene ${nombreCaballo(c)}.`);
  return true;
}
/** null: ese pedido no es de acá. */
export function pedidoCaballo(m: Mundo, p: Pedido): boolean | null {
  const j = m.jugador;
  if (p.tipo === 'montar') {
    if (j.durmiendo || domas.has(m)) return false;
    if (montado(m)) return bajarse(m);
    const c = cercano(m, CABALLO.montar, (q) => q.dueno === 'mio' || q.estado === 'enlazado');
    if (c) return subirA(m, c);
    if (cercano(m, CABALLO.montar, (q) => q.dueno === 'ajeno')) { cartel(m, 'Ese caballo tiene dueño.'); return false; }
    return silbar(m);
  }
  if (p.tipo !== 'tomarCaballo' && p.tipo !== 'nombrarCaballo' && p.tipo !== 'caballo' && p.tipo !== 'cargar' && p.tipo !== 'descargar') return null;
  const c = elCaballo(m, p.caballo);
  if (!c) return false;
  if (p.tipo === 'tomarCaballo') return robar(m, c);
  // El panel se abre con el caballo al lado.
  if (c.dueno !== 'mio' || dist(c.pos, j.pos) > CABALLO.montar * 2) return false;
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (p.tipo === 'nombrarCaballo') {
    const limpio = typeof p.nombre === 'string' ? limpiarNombre(p.nombre) : '';
    if (!limpio) return false;
    c.nombre = limpio;
    return true;
  }
  if (p.tipo === 'cargar') {
    const b = j.bolsa[p.bulto];
    if (!b) return false;
    if (!c.recado) return no('Sin recado no hay dónde atar la carga.');
    if (b.articulo === 'recado') return no('El recado va puesto, no cargado.');
    const lleno = pesoDe(c.carga) + PESO[b.articulo] > kilosCaballo(c) ? 'El caballo no puede con más peso.' : 'No entra más arriba del caballo.';
    return traspasar(j.bolsa, b, c.carga, kilosCaballo(c), lugaresCaballo(c)) > 0 || no(lleno);
  }
  if (p.tipo === 'descargar') {
    const b = c.carga[p.bulto];
    return !!b && (traspasar(c.carga, b, j.bolsa, Infinity, lugaresBolsa(m)) > 0 || no('No entra más en la bolsa.'));
  }
  switch (p.que) {
    case 'seguir': if (c.estado === 'montado') return false; c.estado = 'sigue'; return true;
    case 'quedarse': if (c.estado === 'montado') return false; c.estado = 'queda'; c.casa = { x: c.pos.x, y: c.pos.y }; return true;
    case 'soltar':
      if (c.estado === 'montado') return no('Bajate primero.');
      if (c.recado || c.carga.length) return no('Sacale antes la carga y el recado.');
      m.caballos.splice(m.caballos.indexOf(c), 1);
      cartel(m, `Soltaste a ${nombreCaballo(c)}. Se fue sin mirar atrás.`);
      return true;
    case 'ensillar': {
      const i = j.bolsa.findIndex((b) => b.articulo === 'recado');
      if (c.recado) return false;
      if (i < 0) return no('No tenés recado. Se compra en la pulpería o en una posta.');
      gastar(m, i);
      c.recado = true;
      return true;
    }
    case 'desensillar':
      if (!c.recado) return false;
      if (c.carga.length) return no('Primero bajá la carga.');
      if (c.alforjas) return no('Sacale antes las alforjas.');
      if (!dar(m, 'recado', 1)) return no('No entra más en la bolsa.');
      c.recado = false;
      return true;
    case 'alforjas': {
      const i = j.bolsa.findIndex((b) => b.articulo === 'alforjas');
      if (c.alforjas) return false;
      if (i < 0) return no('No tenés alforjas.');
      if (!c.recado) return no('Las alforjas van sobre el recado: ensillalo primero.');
      gastar(m, i);
      c.alforjas = true;
      return true;
    }
    case 'sinAlforjas':
      if (!c.alforjas) return false;
      if (c.carga.length > CABALLO.bultos || pesoDe(c.carga) > CABALLO.carga) return no(`Van llenas: sin ellas no entra la carga. Bajá hasta ${CABALLO.bultos} bultos y ${CABALLO.carga} kg.`);
      if (!dar(m, 'alforjas', 1)) return no('No entran en la bolsa.');
      c.alforjas = false;
      acomodar(c.carga, CABALLO.bultos);
      return true;
    default: return false;
  }
}

// ---------- Guardar y heredar ----------
export function heredarCaballos(m: Mundo): void {
  // Quedan los que estaban en el rancho; los demás se fueron o se los llevaron.
  const casa = elHogar(m);
  const vuelven = casa ? m.caballos.filter((c) => c.dueno === 'mio' && c.estado !== 'montado' && dist(c.pos, casa.pos) < 260) : [];
  // Lo que llevaban los que no volvieron queda donde estaban, si aguanta dos años.
  for (const c of m.caballos) if (c.dueno === 'mio' && !vuelven.includes(c)) {
    c.carga = c.carga.filter((b) => aguanta(b.articulo));
    tirarAlforjas(m, c);
  }
  m.caballos = vuelven;
  for (const c of m.caballos) Object.assign(c, { estado: 'queda', aire: 100, fondo: 100, robado: false, casa: { ...c.pos } });
  domas.delete(m);
}
export function olvidarDoma(m: Mundo): void { domas.delete(m); }

export function validarCaballos(dato: unknown, m: Mundo): void {
  m.caballos = [];
  let hayMontado = false;
  for (const d of lista(propio(dato, 'caballos'), TOPES.caballos * 4)) {
    const id = entero(propio(d, 'id'), 1, 1e9, 0);
    const leido = coordenada(propio(d, 'pos'));
    if (!id || !leido || propio(d, 'dueno') !== 'mio' || m.caballos.length >= TOPES.caballos || m.caballos.some((c) => c.id === id)) continue;
    let estado = uno(propio(d, 'estado'), ['montado', 'sigue', 'queda'] as const, 'queda');
    if (estado === 'montado' && (hayMontado || m.muerte)) estado = 'queda';
    if (estado === 'montado') hayMontado = true;
    const pos = estado === 'montado' ? { ...m.jugador.pos } : lugarLibre(leido, choque(m));
    const nombre = propio(d, 'nombre');
    const recado = bool(propio(d, 'recado'));
    const alforjas = recado && bool(propio(d, 'alforjas'));
    m.caballos.push({
      id, pelaje: entero(propio(d, 'pelaje'), 0, PELAJES.length - 1, 0), nombre: typeof nombre === 'string' ? limpiarNombre(nombre) : '', pos, mirada: leerMirada(propio(d, 'mirada')),
      estado, dueno: 'mio', robado: bool(propio(d, 'robado')), mansedumbre: num(propio(d, 'mansedumbre'), 0, 100, 100), aire: num(propio(d, 'aire'), 0, 100, 100), fondo: num(propio(d, 'fondo'), 0, 100, 100),
      ligereza: num(propio(d, 'ligereza'), 0.9, 1.12, 1), recado, alforjas, carga: recado ? leerBolsa(propio(d, 'carga'), m.minuto, lugaresCaballo({ alforjas })) : [], casa: coordenada(propio(d, 'casa')) ?? { ...pos },
    });
  }
  m.serie = Math.max(m.serie, 1 + Math.max(0, ...m.caballos.map((c) => c.id)));
  m.tomados = lista(propio(dato, 'tomados'), TOPES.tomados).flatMap((t) => {
    const id = entero(propio(t, 'id'), -1e12, -1, 0);
    return id ? [{ id, desde: num(propio(t, 'desde'), 0, m.minuto, 0) }] : [];
  });
}
/** Las órdenes montado: el botón de agacharse es galope. */
export const pideGalope = (orden: Orden): boolean => orden.agachado === true || orden.corre === true;
/** El que está al lado, para abrir su panel. */
export const caballoAlLado = (m: Mundo): Caballo | null => montado(m) ?? cercano(m, CABALLO.montar * 1.4, (c) => c.dueno === 'mio') ?? null;
/** Radio del lazo para las vacas, a pie o montado. */
export const alcanceLazo = (m: Mundo): number => (montado(m) ? CABALLO.enlazarMontado : RADIO.enlazar);
