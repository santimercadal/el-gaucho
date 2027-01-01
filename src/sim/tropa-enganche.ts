/** Dar la palabra, cumplirla, faltar a ella e irse. */
import { cartel } from './avisos.ts';
import { agregar, lugaresBolsa, tiene, dar } from './bolsa.ts';
import { turna } from './charla-oficios.ts';
import { dejarEn } from './montones.ts';
import { enemigosDe, losDe, seFia, vigente } from './bandos-base.ts';
import { tratarBando } from './bandos.ts';
import { gradoDe, sumarMerito } from './guerra.ts';
import { apuntarHecho } from './hechos.ts';
import { desertorDe } from './charla-tropa.ts';
import { BANDO } from './numeros-bandos.ts';
import { ENGANCHE, LICENCIA } from './numeros-tropa.ts';
import { MINUTOS_DIA } from './tiempo.ts';
import type { IdBando } from './tipos-bandos.ts';
import type { Mundo } from './tipos.ts';

export const diaDe = (minuto: number): number => Math.floor(minuto / MINUTOS_DIA);
export const famaTropa = (m: Mundo, cuanto: number): void => { m.fama = Math.max(-100, Math.min(100, m.fama + cuanto)); };

/** Con quién diste la palabra, o null. */
export const enganchado = (m: Mundo): IdBando | null => m.tropa.enganche?.bando ?? null;
export const deLicencia = (m: Mundo): boolean => (m.tropa.enganche?.licencia ?? 0) > m.minuto;
export function porQueNoEnganchar(m: Mundo, bando: IdBando): string | null {
  if (!vigente(bando, m.minuto)) return 'Eso ya no existe.';
  if (m.tropa.enganche) return 'Ya diste tu palabra.';
  if (desertorDe(m, bando)) return turna(m, bando, ['«Vos ya te fuiste una vez. Acá no se olvida.»', '«Tu nombre lo tengo en otra lista. Andate antes que la lea.»']);
  const mio = m.bandos.mio?.cual;
  if (m.bandos.trato[bando] <= BANDO.enemigo || (mio && mio !== 'propio' && mio !== bando && enemigosDe(bando, m.minuto).includes(mio) && seFia(m))) return turna(m, bando, ['«Con vos no. Sabemos con quién andás.»', '«¿Para que cuentes cuántos somos? No.»']);
  return null;
}

/** Adentro, por las buenas o por las otras. */
export function meter(m: Mundo, bando: IdBando, meses: number, faltas = 0): void {
  m.tropa.enganche = {
    bando, desde: Math.floor(m.minuto), hasta: Math.floor(m.minuto) + meses * MINUTOS_DIA, debe: 0, caja: 0, faltas, merito: 0, licencia: 0,
    orden: null, ordenes: 0, ordenDia: -1, racionDia: -1, visto: m.minuto, batalla: null,
  };
  if (!tiene(m, 'lanza')) dar(m, 'lanza', 1);
}
export function enganchar(m: Mundo, bando: IdBando, campamento: string, meses: number): boolean {
  const no = porQueNoEnganchar(m, bando);
  if (no) { cartel(m, no); return false; }
  meter(m, bando, meses);
  tratarBando(m, bando, ENGANCHE.trato);
  apuntarHecho(m, `Te enganchaste en ${campamento} por ${meses} meses.`, true);
  return true;
}

export function cumplirOrden(m: Mundo, texto: string, merito = 1): void {
  const e = m.tropa.enganche;
  if (!e) return;
  e.orden = null;
  if (merito > 0) {
    e.merito += merito;
    sumarMerito(m, e.bando, merito);
  }
  cartel(m, texto);
}

/** Se anota una falta: no estuviste donde tenías que estar. */
export function faltar(m: Mundo): void {
  const e = m.tropa.enganche;
  if (!e) return;
  e.faltas++;
  e.merito = Math.max(0, e.merito - 1);
  sumarMerito(m, e.bando, -1);
  if (e.faltas >= ENGANCHE.faltas) desertar(m);
  else cartel(m, e.faltas === ENGANCHE.faltas - 1 ? 'Falta anotada. Una más y es deserción.' : 'Falta anotada.');
}

/** Te fuiste sin permiso: te buscan los tuyos. */
export function desertar(m: Mundo): void {
  const e = m.tropa.enganche;
  if (!e) return;
  m.tropa.desertor[e.bando] = Math.floor(m.minuto);
  m.tropa.enganche = null;
  m.buscado = Math.min(100, m.buscado + ENGANCHE.desertar.buscado);
  tratarBando(m, e.bando, ENGANCHE.desertar.trato);
  famaTropa(m, ENGANCHE.desertar.fama);
  apuntarHecho(m, `Te fuiste sin permiso de ${losDe(e.bando, m.minuto)}.`, true);
  cartel(m, `Quedó anotada tu deserción. ${losDe(e.bando, m.minuto).replace(/^./, (c) => c.toUpperCase())} no se van a olvidar.`);
}

/** Lo que se cobra de la caja que llegó. */
export function cobrable(m: Mundo): number {
  const e = m.tropa.enganche;
  return e ? Math.floor(e.debe * e.caja) : 0;
}

/** Se cumplió el tiempo, o ya no hay a quién servir. */
export function licenciar(m: Mundo, texto: string): void {
  const e = m.tropa.enganche;
  if (!e) return;
  const paga = cobrable(m);
  m.jugador.plata += paga;
  m.tropa.enganche = null;
  cartel(m, texto);
  if (e.debe > paga) cartel(m, 'La paga que faltaba quedó en veremos.');
}

export const porQueNoLicencia = (m: Mundo): string | null => {
  const e = m.tropa.enganche;
  if (!e) return '«¿Licencia de qué? Vos no sos de acá.»';
  if (deLicencia(m)) return turna(m, e.bando, ['«Ya tenés permiso. Andá nomás.»', '«¿Qué hacés todavía acá? Te di los meses.»']);
  if (e.faltas >= LICENCIA.faltas) return turna(m, e.bando, ['«Con esas faltas, ni hasta la esquina.»', '«Cuando te busqué no estabas. Ahora no te encuentro el permiso.»']);
  if (e.merito < LICENCIA.merito) return turna(m, e.bando, ['«Primero ganátela. Cumplí unas órdenes.»', '«Permiso piden todos. Traeme hecho algo y vemos.»']);
  return null;
};
export function darLicencia(m: Mundo): boolean {
  const no = porQueNoLicencia(m);
  if (no) { cartel(m, no); return false; }
  const e = m.tropa.enganche!;
  e.merito -= LICENCIA.merito;
  e.licencia = Math.floor(m.minuto) + LICENCIA.dias * MINUTOS_DIA;
  e.orden = null;
  cartel(m, turna(m, 'licencia', ['«Cuatro meses. Ni uno más. Y el que no vuelve, ya se sabe.»', '«Cuatro meses. Besá a los tuyos y volvé.»']));
  return true;
}
export const pagaDelMes = (m: Mundo, bando: IdBando): number => ENGANCHE.paga + ENGANCHE.porGrado * gradoDe(m, bando);
/** Lo que se devuelve al sacar un caballo prestado con carga. */
export const devolver = (m: Mundo, carga: Mundo['jugador']['bolsa']): void => {
  // Lo que no entra queda en el suelo: no se pierde.
  for (const b of carga) if (!agregar(m.jugador.bolsa, b, lugaresBolsa(m))) dejarEn(m, m.jugador.pos, [b], 0);
};
