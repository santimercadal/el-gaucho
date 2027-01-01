/** Presentarse, irse y la cuenta de cómo te fue. */
import { hojaPara } from './armas-mano.ts';
import { cartel } from './avisos.ts';
import { enemigosDe } from './bandos-base.ts';
import { tratarBando } from './bandos.ts';
import { dar, tiene } from './bolsa.ts';
import { ladoDe, type Batalla0 } from './campanas.ts';
import { montado } from './caballos.ts';
import { BANDO_PELEA, NOMBRE_PAPEL, YA_FORMADO, vistoEn } from './charla-guerra.ts';
import { turna } from './charla-oficios.ts';
import { papelesDe, type Momento } from './guerra-campo.ts';
import { batallaNueva } from './guerra-estado.ts';
import { sumarMerito } from './guerra-grado.ts';
import { rato } from './guerra-rato.ts';
import { dejarTuyos, pagarTuyos, quienVa } from './guerra-tuyos.ts';
import { apuntarHecho } from './hechos.ts';
import { embarazoAvanzado } from './hijos.ts';
import { dist } from './lugares.ts';
import { BANDO } from './numeros-bandos.ts';
import { MERITO } from './numeros-guerra.ts';
import { desertar, enganchado, faltar } from './tropa.ts';
import type { Como, Cual, EnCurso, Fase, Papel } from './tipos-guerra.ts';
import type { Mundo } from './tipos.ts';

const fama = (m: Mundo, n: number): void => { m.fama = Math.max(-100, Math.min(100, m.fama + n)); };
/** Con quién se anota lo que hagas de ese lado. null: los ingleses no llevan cuenta. */
export function cuentaDe(m: Mundo, q: Batalla0, lado: 0 | 1): Cual | null {
  const mio = m.bandos.mio?.cual;
  if (mio === 'propio' || (mio && ladoDe(q, mio) === lado)) return mio;
  const suyo = q.lados[lado];
  return suyo === 'ingles' ? null : suyo;
}
/** Por qué el oficial no te toma, o null. */
export function porQueNoEntrar(m: Mundo, { q, fase }: Momento, lado: 0 | 1): string | null {
  const b = m.guerra.batalla;
  const con = q.lados[lado];
  if (fase === 'desbande' || fase === 'despues') return '«Llegás tarde. O temprano, para la próxima.»';
  if (b?.cerrada) return turna(m, 'fila', ['«Ya te vi correr una vez hoy.»', '«Te fuiste cuando quemaba. Ahora mirá de lejos.»']);
  if (b?.lado === 1 - lado) return '«Vos sos de los de enfrente. Volvé, que te van a extrañar.»';
  if (con === 'ingles') return null;
  const palabra = enganchado(m);
  if (palabra && ladoDe(q, palabra) !== lado) return '«Diste la palabra en otro lado. Andá y cumplila.»';
  const mio = m.bandos.mio?.cual;
  if (mio && mio !== 'propio' && ladoDe(q, mio) !== lado && (ladoDe(q, mio) !== null || enemigosDe(mio, m.minuto).includes(con))) return '«Con esa cinta, tu lugar está enfrente.»';
  return m.bandos.trato[con] <= BANDO.enemigo ? '«A vos te conocemos. Andate antes de que me acuerde bien.»' : null;
}
/** Por qué no podés estar así, o null. */
export function porQueNoPapel(m: Mundo, papel: Papel): string | null {
  if ((papel === 'lanza' || papel === 'pie') && embarazoAvanzado(m)) return '«Con esa panza, a la fila no. Con los heridos hacés falta.»';
  const caballo = montado(m) ?? m.caballos.find((c) => c.dueno === 'mio' && dist(c.pos, m.jugador.pos) < 320);
  return papel === 'lanza' && !caballo ? '«¿Con la lanza y a pie? Traé un caballo.»' : null;
}
/** Te presentás, o cambiás de lugar mientras se pueda. Devuelve lo que se contesta. */
export function presentarse(m: Mundo, k: Momento, lado: 0 | 1, papel: Papel): { ok: boolean; dicho: string } {
  const b = m.guerra.batalla ?? (m.guerra.batalla = batallaNueva(k.q));
  const no = porQueNoEntrar(m, k, lado) ?? (papelesDe(k.q.lados[lado]).includes(papel) ? porQueNoPapel(m, papel) : '«No guns for you.» Y la mano abierta, por si no sabés inglés.');
  if (no) return { ok: false, dicho: no };
  if (b.papel === papel) return { ok: false, dicho: '«Ya sé. Quedate donde estás.»' };
  const presta = (papel === 'lanza' || (papel === 'pie' && !hojaPara(m, false))) && !tiene(m, 'lanza');
  if (presta && !dar(m, 'lanza', 1)) return { ok: false, dicho: 'No te entra la lanza en la bolsa. Dejá algo.' };
  const nuevo = b.lado === null;
  b.lado = lado;
  b.papel = papel;
  const otro = nuevo ? quienVa(m, k, lado) : '';
  return { ok: true, dicho: [YA_FORMADO[papel], presta ? 'Te dan una lanza.' : '', otro].filter(Boolean).join(' ') };
}

export const puntosDe = (b: EnCurso): number =>
  Math.max(-MERITO.tope, Math.min(MERITO.tope, (['derribos', 'vendas', 'salvo', 'calma', 'remonta', 'espanto', 'perdono', 'remato'] as const).reduce((s, h) => s + b.hizo[h] * MERITO[h], 0)));

/** Se hace una sola vez: cuando termina, cuando te vas o cuando te agarran. */
export function cerrar(m: Mundo, q: Batalla0, como: Como, fase: Fase): void {
  const b = m.guerra.batalla;
  if (!b || b.cerrada) return;
  b.cerrada = true;
  const { lado } = b;
  m.guerra.hechas = [...m.guerra.hechas.filter((h) => h.id !== q.id), { id: q.id, lado, como: lado === null ? 'miro' : como }];
  if (lado === null) { apuntarHecho(m, `Viste lo de ${q.nombre}. ${vistoEn(q.id)}`.replace('de el ', 'del '), true); return; }
  const cuenta = cuentaDe(m, q, lado);
  const con = q.lados[lado];
  const puntos = puntosDe(b);
  const anotar = (merito: number, trato: number): void => { if (cuenta) sumarMerito(m, cuenta, merito); if (con !== 'ingles') tratarBando(m, con, trato); };
  const van = BANDO_PELEA(con, q.mes);
  if (como === 'huyo') {
    // Irse antes de que empiece es una cosa. En lo peor, es otra.
    const peor = fase === 'choque';
    anotar(peor ? MERITO.huir : MERITO.miedo, peor ? MERITO.huirTrato : MERITO.huirTrato / 2);
    fama(m, peor ? MERITO.huirFama : -1);
    cartel(m, peor ? 'Te fuiste en lo peor. Te vieron, y no van a decir nada. Es peor.' : 'Te fuiste a tiempo. Eso, según quién lo cuente.');
    if (enganchado(m)) { if (peor) desertar(m); else faltar(m); }
    apuntarHecho(m, `Te fuiste de ${q.nombre} antes del final.`.replace('de el ', 'del '), true);
    dejarTuyos(m);
    return;
  }
  if (como === 'preso') { anotar(MERITO.preso + Math.max(0, puntos), 2); return; }
  pagarTuyos(m);
  anotar(MERITO.firme + (q.gana === lado ? MERITO.gana : 0) + puntos, MERITO.trato + (puntos >= MERITO.bastante ? 4 : 0));
  fama(m, puntos >= MERITO.bastante ? MERITO.fama : MERITO.fama / 2);
  apuntarHecho(m, `Estuviste en ${q.nombre}, ${NOMBRE_PAPEL[b.papel!]}, con ${van}. ${vistoEn(q.id)}`, true);
  cartel(m, q.gana === lado ? (puntos >= MERITO.bastante ? 'Ganaron, y se notó que estabas.' : 'Ganaron. Vos saliste con vida.') : 'Se perdió. Saliste con vida, que hoy es bastante.');
  rato(m).rendite = 0;
}
