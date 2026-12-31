/** Las armas: cuál se lleva en la mano, el arco, la honda y el trabuco. Lo histórico, en docs/armas.md. */
import { avisar, cartel } from './avisos.ts';
import { gastar, tiene } from './bolsa.ts';
import { montado } from './caballos.ts';
import { accionCaza, EL_BICHO, voltearBicho } from './caza.ts';
import { aprendeVos } from './destrezas.ts';
import { encarar, zafar } from './fauna-bichos.ts';
import { bool, propio } from './guardado.ts';
import { rato } from './guerra-rato.ts';
import { bajoTecho, dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { AGUANTA, PULSO, TIRO, TRABUCO } from './numeros-armas.ts';
import { CHANCHO } from './numeros-caza.ts';
import { oirTiro } from './peones.ts';
import { azar } from './tiempo.ts';
import type { AccionCampana } from './tipos-campana.ts';
import { ARMAS, type Arma, type Articulo, type Bicho, type Mundo } from './tipos.ts';
import type { Soldado } from './tipos-guerra.ts';
import { armaEnMano, esDeTiro, type DeTiro } from './armas-mano.ts';

export const armasNuevas = (): Pick<Mundo, 'armas'> => ({ armas: { mano: null, cargado: false } });
export const armasQueLleva = (m: Mundo): Arma[] => ARMAS.filter((a) => tiene(m, a));
export const MUNICION: Record<DeTiro, Articulo> = { arco: 'flecha', honda: 'piedra', trabuco: 'polvora' };
export const cuantasTira = (m: Mundo, arma: DeTiro): number => m.jugador.bolsa.reduce((s, b) => s + (b.articulo === MUNICION[arma] ? b.cantidad : 0), 0);

const SIN: Record<DeTiro, string> = { arco: 'Pero no tenés flechas.', honda: 'Pero no tenés piedras.', trabuco: 'Pero no tenés pólvora ni plomo.' };
const EN_LA_MANO: Record<Arma, string> = {
  facon: 'El facón en la mano.', caronero: 'El facón caronero en la mano.', sable: 'El sable en la mano.', lanza: 'La lanza en la mano.', boleadoras: 'Las boleadoras en la mano.',
  arco: 'El arco en la mano.', honda: 'La honda en la mano.', trabuco: 'El trabuco en la mano.',
};
/** null: se guarda lo que se llevaba en la mano. */
export function empunar(m: Mundo, arma: Arma | null): boolean {
  if (m.muerte || (arma && !tiene(m, arma))) return false;
  m.armas.mano = arma;
  rato(m).sosten = null;
  const falta = arma && esDeTiro(arma) && !cuantasTira(m, arma) && !(arma === 'trabuco' && m.armas.cargado) ? ` ${SIN[arma]}` : '';
  cartel(m, arma ? EN_LA_MANO[arma] + falta : 'Guardaste el arma.');
  return true;
}
/** La que sigue de las que se llevan; después de la última, ninguna. */
export function siguienteArma(m: Mundo): Arma | null {
  const lleva = armasQueLleva(m);
  const mano = armaEnMano(m);
  return lleva[mano ? lleva.indexOf(mano) + 1 : 0] ?? null;
}
/** Lo que se perdió, se vendió o quedó tirado ya no está en la mano. */
export function correrArmas(m: Mundo): void {
  if (m.armas.mano && !tiene(m, m.armas.mano)) m.armas.mano = null;
  if (m.armas.cargado && !tiene(m, 'trabuco')) m.armas.cargado = false;
}
export function validarArmas(dato: unknown, m: Mundo): void {
  const d = propio(dato, 'armas');
  const mano = propio(d, 'mano') as Arma;
  m.armas = { mano: ARMAS.includes(mano) ? mano : null, cargado: bool(propio(d, 'cargado')) };
  correrArmas(m);
}

// ---------- Tirar ----------
export type BlancoTiro = { pos: Punto; bicho?: Bicho; soldado?: Soldado };
export const alcanceDe = (arma: DeTiro): number => (arma === 'trabuco' ? TRABUCO.alcance : TIRO[arma].max);
/** Se puede tirar ya: hay con qué, y el trabuco está cargado. */
const lista = (m: Mundo, arma: DeTiro): boolean => (arma === 'trabuco' ? m.armas.cargado : cuantasTira(m, arma) > 0);
/** El animal más cercano a tiro. Al que ya está para agarrar o carnear no se le tira. */
export function blancoDeTiro(m: Mundo): BlancoTiro | null {
  const arma = armaEnMano(m);
  if (!arma || !esDeTiro(arma) || !lista(m, arma)) return null;
  const aMano = accionCaza(m);
  if (aMano && aMano.que !== 'herir') return null;
  let mejor: Bicho | null = null;
  let cerca = alcanceDe(arma);
  for (const b of m.bichos) { const d = b.estado || b.clase === 'oveja' ? Infinity : dist(b.pos, m.jugador.pos); if (d < cerca) { cerca = d; mejor = b; } }
  return mejor && { pos: mejor.pos, bicho: mejor };
}
const apuntan = new WeakMap<Mundo, Punto>();
const tiempo = (m: Mundo): number => { const s = rato(m).sosten; return s?.clave === 'tiro' ? s.t : -1; };
/** Para dibujar: si está estirando, revoleando o apuntando, y hacia dónde. */
export const apuntando = (m: Mundo): Punto | null => (tiempo(m) >= 0 ? apuntan.get(m) ?? null : null);

const llega = (arma: 'arco' | 'honda', t: number): number => TIRO[arma].min + (TIRO[arma].max - TIRO[arma].min) * Math.min(1, t / TIRO[arma].sube);
const EMPEZAR: Record<DeTiro, string> = { arco: 'Tensar el arco', honda: 'Revolear la honda', trabuco: 'Apuntar el trabuco' };
export function accionTiro(m: Mundo, b: BlancoTiro | null): AccionCampana | null {
  const arma = armaEnMano(m);
  const t = tiempo(m);
  if (!arma || !esDeTiro(arma) || (!b && t < 0)) return null;
  const gesta = (rotulo: string, avance: number | null): AccionCampana => ({ tipo: 'gesta', de: 'guerra', rotulo, avance });
  if (t < 0) return gesta(EMPEZAR[arma], null);
  if (arma === 'trabuco') return gesta(!b ? 'Se fue: soltá' : t < TRABUCO.apunta ? 'Apuntando…' : '¡Soltá ahora!', Math.min(1, t / TRABUCO.apunta));
  const da = b && llega(arma, t) >= dist(b.pos, m.jugador.pos);
  return gesta(!b ? 'Se fue: soltá' : t > TIRO[arma].tiembla ? 'Te tiembla el pulso' : da ? '¡Soltá ahora!' : 'Todavía no llega…', Math.min(1, t / TIRO[arma].sube));
}
/** Un cuadro con el botón. Devuelve lo que le entró al soldado, si era uno y le dio; de los animales se ocupa acá. */
export function gestarTiro(m: Mundo, b: BlancoTiro | null, aprieta: boolean, nueva: boolean, dt: number): number | null {
  const r = rato(m);
  const arma = armaEnMano(m);
  if (!arma || !esDeTiro(arma)) return null;
  if (b) apuntan.set(m, b.pos);
  if (r.sosten?.clave !== 'tiro') {
    if (aprieta && nueva && b) r.sosten = { clave: 'tiro', t: 0 };
    return null;
  }
  if (aprieta) { r.sosten.t += dt; return null; }
  const { t } = r.sosten;
  r.sosten = null;
  if (!b || !lista(m, arma) || (arma === 'trabuco' && t < TRABUCO.apunta)) { cartel(m, 'Bajaste el arma.'); return null; }
  return arma === 'trabuco' ? trabucazo(m, b) : lanzar(m, arma, b, t);
}
const borracho = (m: Mundo): boolean => m.jugador.males.borracho !== undefined;

function lanzar(m: Mundo, arma: 'arco' | 'honda', b: BlancoTiro, t: number): number | null {
  const n = TIRO[arma];
  const j = m.jugador;
  const d = dist(b.pos, j.pos);
  const largo = llega(arma, t);
  const corta = largo < d;
  const pulso = (t > n.tiembla ? PULSO.cansado : 0) + (borracho(m) ? PULSO.borracho : 0);
  const acerto = !corta && !(pulso && azar(m) < pulso);
  gastar(m, j.bolsa.findIndex((q) => q.articulo === MUNICION[arma]));
  // La que no llega cae en el camino; la que se va de pulso, al costado.
  const k = corta ? largo / d : 1;
  const hasta = acerto ? { ...b.pos } : { x: j.pos.x + (b.pos.x - j.pos.x) * k + (corta ? 0 : 16), y: j.pos.y + (b.pos.y - j.pos.y) * k + (corta ? 0 : 10) };
  avisar(m, { tipo: 'tiro', que: arma === 'arco' ? 'flecha' : 'piedra', desde: { ...j.pos }, hasta });
  if (!acerto) {
    if (b.bicho && b.bicho.clase !== 'chancho') zafar(m, b.bicho);
    cartel(m, corta ? 'Corta. Aguantá un poco más antes de soltar.' : borracho(m) ? 'Con vino encima no se emboca nada.' : 'Se te fue el pulso. No la aguantes tanto.');
    return null;
  }
  if (!b.bicho) return n.saca;
  if (arma === 'arco') b.bicho.flechas = (b.bicho.flechas ?? 0) + 1;
  darle(m, b.bicho, b.bicho.clase === 'chancho' ? n.chancho : n.bicho);
  return null;
}
/** Le entró a un animal: cae, o sigue. */
function darle(m: Mundo, b: Bicho, cuanto: number): void {
  const chancho = b.clase === 'chancho';
  b.golpes = (b.golpes ?? 0) + cuanto * (chancho && !b.humor ? 2 : 1);
  avisar(m, { tipo: 'golpe', donde: { ...b.pos } });
  if (b.golpes >= AGUANTA[b.clase]) {
    voltearBicho(m, b);
    aprendeVos(m, 'campo', 0.6);
    cartel(m, `Cayó ${EL_BICHO[b.clase]}.`);
  } else if (chancho) { encarar(b, 'bufa', CHANCHO.bufa); cartel(m, 'Le entró, pero sigue parado. Guarda.'); } else { zafar(m, b); cartel(m, 'Le diste, pero sigue en pie.'); }
}

/** ¿Está ese punto dentro de la perdigonada que sale hacia el blanco? */
export function enAbanico(de: Punto, hacia: Punto, p: Punto): boolean {
  if (dist(de, p) > TRABUCO.alcance) return false;
  const giro = Math.atan2(p.y - de.y, p.x - de.x) - Math.atan2(hacia.y - de.y, hacia.x - de.x);
  return Math.abs(Math.atan2(Math.sin(giro), Math.cos(giro))) <= TRABUCO.abre;
}
function trabucazo(m: Mundo, b: BlancoTiro): number | null {
  const j = m.jugador;
  m.armas.cargado = false;
  const llueve = (m.clima === 'lluvia' || m.clima === 'tormenta') && !bajoTecho(m, j.pos);
  if (azar(m) < (llueve ? TRABUCO.mojado : TRABUCO.falla)) {
    cartel(m, llueve ? 'Se mojó la pólvora: chispa y nada más.' : 'Prendió la cazoleta y no salió el tiro.');
    return null;
  }
  const d = dist(b.pos, j.pos);
  const chance = 1 - (1 - TRABUCO.lejos) * Math.max(0, Math.min(1, (d - TRABUCO.cerca) / (TRABUCO.alcance - TRABUCO.cerca)));
  const acerto = azar(m) < chance * (borracho(m) ? 1 - PULSO.borracho : 1);
  avisar(m, { tipo: 'disparo', desde: { ...j.pos }, hasta: { x: b.pos.x + (acerto ? 0 : 14), y: b.pos.y + (acerto ? 0 : 6) }, acerto });
  oirTiro(m, TRABUCO.oye);
  for (const q of m.bichos) if (q !== b.bicho && !q.estado && q.clase !== 'chancho' && dist(q.pos, j.pos) < TRABUCO.espanta) zafar(m, q);
  if (!acerto) { if (b.bicho && b.bicho.clase !== 'chancho') zafar(m, b.bicho); cartel(m, 'Mucho ruido y nada. Es arma de cerca.'); return null; }
  if (!b.bicho) return TRABUCO.saca;
  darle(m, b.bicho, TRABUCO.chancho);
  return null;
}

// ---------- Cargar ----------
const tardaEnCargar = (m: Mundo): number => (montado(m) ? TRABUCO.cargaMontado : TRABUCO.carga);
export const puedeCargar = (m: Mundo): boolean => armaEnMano(m) === 'trabuco' && !m.armas.cargado && tiene(m, 'polvora');
export function accionCargar(m: Mundo): AccionCampana | null {
  if (!puedeCargar(m)) return null;
  const s = rato(m).sosten;
  return { tipo: 'gesta', de: 'guerra', rotulo: 'Mantené: cargar el trabuco', avance: s?.clave === 'cargar' ? Math.min(1, s.t / tardaEnCargar(m)) : null };
}
/** A pie hay que quedarse quieto; a caballo se puede seguir andando, y se tarda más. */
export function gestarCargar(m: Mundo, aprieta: boolean, nueva: boolean, dt: number): boolean {
  const r = rato(m);
  if (r.sosten?.clave !== 'cargar') { if (!nueva) return false; r.sosten = { clave: 'cargar', t: 0 }; }
  if (!aprieta) { r.sosten = null; return false; }
  r.sosten!.t += dt;
  if (r.sosten!.t >= tardaEnCargar(m)) {
    r.sosten = null;
    gastar(m, m.jugador.bolsa.findIndex((b) => b.articulo === 'polvora'));
    m.armas.cargado = true;
    cartel(m, 'Pólvora, plomo y taco. Está cargado: hay un tiro solo.');
  }
  return !montado(m);
}
