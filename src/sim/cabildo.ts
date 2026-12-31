/** Los papeles, la ley y el calabozo: el alcalde, el escribano, el letrado y cómo se sale de preso. */
import { reales } from './avisos.ts';
import { dar, tiene } from './bolsa.ts';
import { montado } from './caballos.ts';
import { enPaz, mandaEnMontevideo, tratarBando } from './bandos.ts';
import { Autoridad } from './ciudad-despues.ts';
import { cuelaPapel, papelDe } from './cabildo-papeles.ts';
import { contar, correrPreso, cumplirFavor, esDeNoche, pasarPendiente, pedidoPreso, prender, tardar } from './cabildo-preso.ts';
import { clavadoHoy, NOMBRE_PAPEL } from './charla-cabildo.ts';
import { nombreDe } from './charla.ts';
import { bool, entero, lista, num, propio, uno } from './guardado.ts';
import { dist } from './lugares.ts';
import { AUDIENCIA, CALABOZO, HORAS, LETRADO, PAPEL, PAPELES, PASQUIN, PELEA } from './numeros-cabildo.ts';
import { RADIO, TOPES, TRATO } from './numeros.ts';
import { mojado } from './ropa.ts';
import { elSitio, type OficioSitio } from './sitios.ts';
import { MINUTOS_DIA, azar, fechaDe } from './tiempo.ts';
import { LUGARES_CIUDAD, enCiudad } from './traza.ts';
import type { Articulo, Mundo, Pedido } from './tipos.ts';
import { CELDAS, CLASES_PAPEL, FALTAS, PASQUINES, type AccionCabildo, type Cabildo, type ClasePapel, type ClasePasquin } from './tipos-cabildo.ts';

export { papeleta, cuelaPapel, papelDe } from './cabildo-papeles.ts';
export { dichoCabildo, prender, seLoLlevan } from './cabildo-preso.ts';

export const cabildoNuevo = (): { cabildo: Cabildo } => ({
  cabildo: { papeles: {}, preso: null, multa: 0, conocidos: [], letras: 0, pasquin: null, favor: null, presentado: 0, pedida: -1, audiencia: -1, clavado: -1, denuncio: -1 },
});

const diaDe = (minuto: number): number => Math.floor(minuto / MINUTOS_DIA);
const entre = (horas: readonly [number, number], minuto: number): boolean => { const { hora } = fechaDe(minuto); return hora >= horas[0] && hora < horas[1]; };
const fama = (m: Mundo, cuanto: number): void => { m.fama = Math.max(-100, Math.min(100, m.fama + cuanto)); };
const renombre = (m: Mundo, cuanto: number): void => { m.renombre['intramuros'] = Math.max(-100, Math.min(100, (m.renombre['intramuros'] ?? 0) + cuanto)); };

// ---------- Lo que se sabe de cada trámite (lo miran los paneles) ----------
export const sabeLetras = (m: Mundo): boolean => m.cabildo.letras >= LETRADO.lecciones || m.yo.sabe.palabra >= LETRADO.palabra;

/** Quién firma que trabajás para él, o null. */
export function patron(m: Mundo): string | null {
  const v = m.vecinos.find((q) => m.trato[q.quien] >= TRATO.amigo);
  if (v) return nombreDe(v.quien);
  const s = Object.entries(m.renombre).find(([id, r]) => r >= PAPELES.patron && elSitio(id));
  return s ? `un patrón de ${elSitio(s[0])!.nombre}` : null;
}
/** Por qué el escribano no hace ese papel de ley, o null si lo hace. */
export function faltaPara(m: Mundo, clase: ClasePapel, falso: boolean): string | null {
  if (papelDe(m, clase) === 'buena' || (falso && papelDe(m, clase) === 'falsa')) return 'Ya lo tenés.';
  if (clase === 'titulo' && !m.obras.some((o) => o.clase === 'rancho' && o.avance >= 1)) return '«¿Título de qué tierra? Primero levante un rancho.»';
  if (falso) return null;
  if (clase === 'papeleta' && !patron(m)) return '«La papeleta dice quién es su patrón. Vuelva cuando alguien lo quiera tener.»';
  if (clase === 'carta' && m.fama < PAPELES.fama) return '«Nadie firma por un nombre que no suena bien. Hágase conocer.»';
  return null;
}

/** Cómo te ven al entrar a la audiencia. */
/** Lo que se le ve encima a quien va a pedir audiencia. */
export const EL_ARMA = { facon: 'el facón', caronero: 'el facón', sable: 'el sable', trabuco: 'el trabuco' } as const;
export const armaALaVista = (m: Mundo): keyof typeof EL_ARMA | null => (Object.keys(EL_ARMA) as (keyof typeof EL_ARMA)[]).find((a) => tiene(m, a)) ?? null;
export function presencia(m: Mundo, armado: boolean): number {
  const r = m.jugador.ropa;
  const A = AUDIENCIA;
  let p = r.torso.donde === 'puesta' && r.chiripa.donde === 'puesta' ? A.ropa : A.sinRopa;
  if (r.botas.donde !== 'puesta') p += A.botas;
  if (m.aspecto.prenda === 2 && r.torso.donde === 'puesta') p += A.chaleco;
  if (mojado(m)) p += A.mojado;
  p += Math.trunc(m.fama / A.porFama);
  if (papelDe(m, 'carta')) p += A.carta;
  if (m.cabildo.presentado > m.minuto) p += A.letrado;
  return armado ? p + A.armado : p;
}
export const atiendeAlcalde = (m: Mundo): boolean => entre(HORAS.alcalde, m.minuto);
export const atiendeEscribano = (m: Mundo): boolean => entre(HORAS.escribano, m.minuto);
export const conAudiencia = (m: Mundo): boolean => m.cabildo.audiencia === diaDe(m.minuto) && atiendeAlcalde(m);
export const pidioHoy = (m: Mundo): boolean => m.cabildo.pedida === diaDe(m.minuto);
export const precioCausa = (m: Mundo): number => AUDIENCIA.causa.base + Math.ceil(m.buscado / AUDIENCIA.causa.porBuscado);
/** A la guardia se le paga con recargo. */
export const multaEnGuardia = (m: Mundo): number => Math.ceil(m.cabildo.multa * 1.25);
export const puedeDenunciar = (m: Mundo): boolean => m.cabildo.denuncio < 0 || m.minuto - m.cabildo.denuncio >= AUDIENCIA.denuncia.cada;

/** Los pasquines que tienen sentido hoy. */
export function pasquinesDe(minuto: number): ClasePasquin[] {
  const { anio } = fechaDe(minuto);
  // Hecha la paz, lo único que queda para discutir es quién gobierna acá.
  if (enPaz(minuto)) return ['alcalde'];
  return PASQUINES.filter((p) => p === 'alcalde' || (p === 'realista' ? anio <= 1814 : p === 'artiguista' ? (anio >= 1811 && anio <= 1820) || anio >= 1825
    : p === 'porteno' ? (anio >= 1810 && anio <= 1815) || anio >= 1825 : anio >= 1816));
}
export const enLaPlaza = (m: Mundo): boolean => enCiudad(m.jugador.pos.x, m.jugador.pos.y) && dist(m.jugador.pos, LUGARES_CIUDAD.plaza) <= PASQUIN.radio;
export const puedeClavar = (m: Mundo): boolean => !!m.cabildo.pasquin && !m.cabildo.preso && !m.muerte && !m.jugador.durmiendo && !montado(m)
  && esDeNoche(m.minuto) && enLaPlaza(m) && m.cabildo.clavado !== diaDe(m.minuto - HORAS.noche[1] * 60);

/** Lo que ofrece el botón de acción acá, o null. */
export const accionCabildo = (m: Mundo): AccionCabildo | null => (puedeClavar(m) ? { tipo: 'verCabildo', donde: 'Clavar el pasquín' } : null);
/** Cada cuadro. dt en segundos. */
export function moverCabildo(_m: Mundo, _dt: number): void {}
/** Al correr el reloj, de antes a m.minuto. */
export function correrCabildo(m: Mundo, antes: number): void {
  const p = m.cabildo.papeles.papeleta;
  if (p && p.hasta > antes && p.hasta <= m.minuto) {
    delete m.cabildo.papeles.papeleta;
    contar(m, 'Se te venció la papeleta.');
  }
  correrPreso(m);
}

// ---------- Pedidos ----------
const no = (m: Mundo, texto: string): boolean => { contar(m, texto); return false; };
function pagar(m: Mundo, cuanto: number): boolean {
  if (m.jugador.plata < cuanto) return no(m, 'No te alcanza la plata.');
  m.jugador.plata -= cuanto;
  return true;
}
/** De frente y a pie. */
const con = (m: Mundo, ...oficios: OficioSitio[]): boolean =>
  !montado(m) && m.gente.some((g) => oficios.includes(g.oficio) && dist(g.pos, m.jugador.pos) <= RADIO.trato);

function hacerPapel(m: Mundo, dato: string): boolean {
  const [clase, como] = dato.split(':') as [ClasePapel, string?];
  const falso = como === 'falsa';
  if (!CLASES_PAPEL.includes(clase)) return false;
  if (!atiendeEscribano(m)) return no(m, 'La escribanía está cerrada. Atiende de día.');
  const falta = faltaPara(m, clase, falso);
  if (falta) return no(m, falta);
  if (!pagar(m, falso ? PAPEL[clase].falso : PAPEL[clase].buena)) return false;
  m.cabildo.papeles[clase] = { falso, hasta: clase === 'papeleta' ? Math.floor(m.minuto) + PAPELES.vence : 0 };
  if (clase === 'titulo' && !falso) {
    Object.assign(m.tierra, { arreglada: true, negada: false, visto: Math.floor(m.minuto) });
    if (m.visita) m.visita.estado = 'seVa';
  }
  contar(m, falso ? `Ahí tenés ${NOMBRE_PAPEL[clase]}. «Parece de ley. Parece.»` : `Firmado y sellado: ${NOMBRE_PAPEL[clase]}.`);
  tardar(m, { minutos: PAPELES.minutos });
  return true;
}

function audiencia(m: Mundo, dato: string): boolean {
  const c = m.cabildo;
  if (!atiendeAlcalde(m)) return no(m, `${Autoridad()} da audiencia de mañana.`);
  if (conAudiencia(m)) return true;
  if (pidioHoy(m)) return no(m, '«Ya lo vi hoy. Vuelva otro día.»');
  const arma = armaALaVista(m);
  const armado = !!arma && dato !== 'sin';
  c.pedida = diaDe(m.minuto);
  const puntos = presencia(m, armado);
  if (!cuelaPapel(m, 'carta')) { prender(m, 'papelFalso'); return true; }
  let perdido = '';
  if (arma && !armado && azar(m) < AUDIENCIA.faconPerdido) {
    m.jugador.bolsa.splice(m.jugador.bolsa.findIndex((b) => b.articulo === arma), 1);
    perdido = ` Al salir, ${EL_ARMA[arma]} no estaba donde lo dejaste.`;
  }
  tardar(m, { minutos: AUDIENCIA.minutos });
  if (puntos < AUDIENCIA.pide) {
    contar(m, `${arma && armado ? `«¿Con ${EL_ARMA[arma]} a mi mesa?` : '«Así no se viene ante la autoridad.'} Otro día.»${perdido}`);
    return true;
  }
  c.audiencia = c.pedida;
  contar(m, `«Pase. Sea breve.»${perdido}`);
  return true;
}

function causa(m: Mundo): boolean {
  if (!conAudiencia(m) || !m.buscado) return no(m, '«No tengo nada que tratar de eso.»');
  if (!pagar(m, precioCausa(m))) return false;
  const K = AUDIENCIA.causa;
  const chance = K.chance + presencia(m, false) * K.punto + (m.cabildo.presentado > m.minuto ? K.letrado : 0);
  if (azar(m) < chance) { m.buscado = 0; contar(m, '«Se archiva. Que no vuelva a oír su nombre.»'); }
  else { m.buscado /= 2; contar(m, '«Algo se puede aflojar. Archivar, no.»'); }
  return true;
}

function denunciar(m: Mundo, que: string): boolean {
  if (!conAudiencia(m)) return no(m, '«Eso se denuncia en audiencia.»');
  const D = AUDIENCIA.denuncia;
  if (que === 'robo') {
    const falta = Object.entries(m.falta) as [Articulo | 'plata', number][];
    if (!falta.length) return no(m, 'No te falta nada que denunciar.');
    m.falta = {};
    if (azar(m) >= D.recupera) { contar(m, '«Se averiguará.» No se averiguó nada.'); return true; }
    for (const [a, n] of falta) {
      if (a === 'plata') m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + Math.ceil(n / 2));
      else dar(m, a, Math.ceil(n / 2));
    }
    contar(m, 'El alguacil dio con parte de lo tuyo. La otra parte ya se había comido o vendido.');
    return true;
  }
  if (que !== 'contrabando' || !puedeDenunciar(m)) return no(m, '«Con una denuncia por mes me alcanza.»');
  m.cabildo.denuncio = Math.floor(m.minuto);
  m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + D.premio);
  fama(m, D.fama);
  renombre(m, D.renombre);
  const manda = mandaEnMontevideo(m.minuto);
  if (manda && manda !== 'ingles') tratarBando(m, manda, D.bando);
  contar(m, `Diste dos nombres del puerto. ${reales(D.premio)}, y en el muelle ya no te saludan.`);
  return true;
}

function presentar(m: Mundo, como: string): boolean {
  const c = m.cabildo;
  if (c.presentado > m.minuto) return no(m, '«Ya está hecho. Vaya de mañana.»');
  if (como === 'favor') {
    if (c.favor !== null) return no(m, '«Primero cumplí con el favor que me debés.»');
    c.favor = Math.floor(azar(m) * LETRADO.favores.length);
  } else if (!pagar(m, LETRADO.presentar)) return false;
  c.presentado = Math.floor(m.minuto) + LETRADO.vale;
  c.pedida = -1;
  contar(m, '«Mañana o pasado no, dentro del día: vaya de mañana y diga que va de mi parte.»');
  return true;
}

function letras(m: Mundo): boolean {
  if (sabeLetras(m)) return no(m, '«Ya te defendés solo con las letras.»');
  if (!pagar(m, LETRADO.leccion)) return false;
  m.cabildo.letras += 1;
  contar(m, sabeLetras(m) ? 'Leíste un bando entero, de arriba abajo. Ya sabés letras.' : 'Una hora de palotes. La hache no sirve para nada y hay que ponerla igual.');
  tardar(m, { minutos: 120 });
  return true;
}

function escribir(m: Mundo, dato: string): boolean {
  const [clase, como] = dato.split(':') as [ClasePasquin, string?];
  if (!pasquinesDe(m.minuto).includes(clase)) return false;
  const solo = como !== 'letrado';
  if (solo && !sabeLetras(m)) return no(m, 'No sabés letras. Alguien te lo tiene que escribir.');
  if (!pagar(m, solo ? PASQUIN.papel : LETRADO.escribir)) return false;
  m.cabildo.pasquin = clase;
  contar(m, 'Pasquín escrito y doblado. Se clava de noche, en la plaza.');
  tardar(m, { minutos: PASQUIN.minutos });
  return true;
}

export function chanceDeQueTeVean(m: Mundo): number {
  const claro = m.clima === 'despejado' ? PASQUIN.claro : 0;
  return PASQUIN.visto + claro + (m.jugador.agachado ? PASQUIN.agachado : 0) + (m.yo.sabe['mañas'] / 100) * PASQUIN.mañas;
}
function clavar(m: Mundo): boolean {
  if (!puedeClavar(m)) return no(m, 'Acá y a esta hora no.');
  const clase = m.cabildo.pasquin!;
  m.cabildo.clavado = diaDe(m.minuto - HORAS.noche[1] * 60);
  if (azar(m) < chanceDeQueTeVean(m)) { m.cabildo.pasquin = null; prender(m, 'pasquin'); return true; }
  m.cabildo.pasquin = null;
  const manda = mandaEnMontevideo(m.minuto);
  if (clase === 'alcalde') {
    fama(m, PASQUIN.alcalde);
    if (manda && manda !== 'ingles') tratarBando(m, manda, -PASQUIN.bando / 2);
  } else {
    fama(m, PASQUIN.fama);
    tratarBando(m, clase, PASQUIN.bando);
    if (manda && manda !== 'ingles' && manda !== clase) tratarBando(m, manda, -PASQUIN.bando);
  }
  renombre(m, PASQUIN.renombre);
  contar(m, `Clavado, y nadie te vio. ${clavadoHoy(clase)}`);
  return true;
}

function pagarMulta(m: Mundo, enGuardia: boolean): boolean {
  if (!m.cabildo.multa) return no(m, 'No debés ninguna multa.');
  if (!enGuardia && !conAudiencia(m)) return no(m, '«La multa se paga en audiencia.»');
  if (!pagar(m, enGuardia ? multaEnGuardia(m) : m.cabildo.multa)) return false;
  m.cabildo.multa = 0;
  contar(m, 'Multa pagada. Te tachan del libro.');
  return true;
}

/** null: ese pedido no es de acá. */
export function pedidoCabildo(m: Mundo, p: Pedido): boolean | null {
  if (p.tipo !== 'cabildo') return null;
  const dato = String(p.dato ?? '');
  if (m.muerte || m.jugador.durmiendo) return no(m, 'Ahora no.');
  const adentro = pedidoPreso(m, p.que, dato);
  if (adentro !== null) return adentro;
  if (m.cabildo.preso) return no(m, 'Desde el calabozo no se puede.');
  const lejos = (): boolean => no(m, 'No está acá para atenderte.');
  switch (p.que) {
    case 'papel': return con(m, 'escribano') ? hacerPapel(m, dato) : lejos();
    case 'audiencia': return con(m, 'alcalde') ? audiencia(m, dato) : lejos();
    case 'pagarMulta': return con(m, 'alcalde') ? pagarMulta(m, false) : lejos();
    case 'pagarGuardia': return con(m, 'oficial', 'soldado') ? pagarMulta(m, true) : lejos();
    case 'causa': return con(m, 'alcalde') ? causa(m) : lejos();
    case 'denunciar': return con(m, 'alcalde') ? denunciar(m, dato) : lejos();
    case 'presentar': return con(m, 'letrado') ? presentar(m, dato) : lejos();
    case 'favor': return con(m, 'letrado') ? cumplirFavor(m) : lejos();
    case 'letras': return con(m, 'letrado') ? letras(m) : lejos();
    case 'escribir': return dato.endsWith(':letrado') ? (con(m, 'letrado') ? escribir(m, dato) : lejos()) : con(m, 'escribano', 'letrado') ? escribir(m, dato) : lejos();
    case 'clavar': return clavar(m);
    default: return false;
  }
}
/** Lo que lleva tiempo después de un pedido hecho. También: las piñas en la ciudad pueden terminar mal. */
export function trasCabildo(m: Mundo, p: Pedido, pasar: (m: Mundo, minutos: number) => void): void {
  pasarPendiente(m, pasar);
  if (p.tipo === 'pina' && p.que !== 'correr' && !m.pinas && !m.muerte && enCiudad(m.jugador.pos.x, m.jugador.pos.y) && azar(m) < PELEA.preso) prender(m, 'pelea');
}

/** Con la familia quedan el título y los conocidos; lo demás se fue con quien murió. */
export function heredarCabildo(m: Mundo, sigue: boolean): void {
  const { papeles, conocidos } = m.cabildo;
  Object.assign(m, cabildoNuevo());
  if (!sigue) return;
  if (papeles.titulo) m.cabildo.papeles.titulo = { ...papeles.titulo };
  m.cabildo.conocidos = [...conocidos];
}

export function validarCabildo(dato: unknown, m: Mundo): void {
  const nuevo = cabildoNuevo().cabildo;
  m.cabildo = nuevo;
  const d = propio(dato, 'cabildo');
  const despues = m.minuto + CALABOZO.tope;
  for (const clase of CLASES_PAPEL) {
    const p = propio(propio(d, 'papeles'), clase);
    const falso = propio(p, 'falso');
    if (typeof falso === 'boolean') nuevo.papeles[clase] = { falso, hasta: num(propio(p, 'hasta'), 0, despues + PAPELES.vence, clase === 'papeleta' ? m.minuto : 0) };
  }
  nuevo.multa = entero(propio(d, 'multa'), 0, TOPES.plata, 0);
  nuevo.conocidos = CELDAS.filter((c) => lista(propio(d, 'conocidos'), CELDAS.length * 2).includes(c));
  nuevo.letras = entero(propio(d, 'letras'), 0, LETRADO.lecciones, 0);
  const pasquin = propio(d, 'pasquin');
  nuevo.pasquin = PASQUINES.find((p) => p === pasquin) ?? null;
  const favor = propio(d, 'favor');
  nuevo.favor = Number.isInteger(favor) && (favor as number) >= 0 && (favor as number) < LETRADO.favores.length ? (favor as number) : null;
  nuevo.presentado = num(propio(d, 'presentado'), 0, despues, 0);
  const hoy = diaDe(m.minuto);
  for (const k of ['pedida', 'audiencia', 'clavado'] as const) nuevo[k] = entero(propio(d, k), -1, hoy, -1);
  nuevo.denuncio = num(propio(d, 'denuncio'), -1, m.minuto, -1);
  const p = propio(d, 'preso');
  const por = FALTAS.find((f) => f === propio(p, 'por'));
  if (!por) return;
  const desde = num(propio(p, 'desde'), 0, m.minuto, m.minuto);
  nuevo.preso = {
    por, desde, hasta: num(propio(p, 'hasta'), desde, desde + CALABOZO.tope, m.minuto + MINUTOS_DIA),
    celda: uno(propio(p, 'celda'), CELDAS, 'gaucho'), charlas: entero(propio(p, 'charlas'), 0, 99, 0), aprendio: bool(propio(p, 'aprendio')),
    amigo: bool(propio(p, 'amigo')), letrado: bool(propio(p, 'letrado')), fuga: entero(propio(p, 'fuga'), -1, hoy, -1),
  };
}
