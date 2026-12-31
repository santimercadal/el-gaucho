/** Lo que se lee en la mesa de juego: qué botones hay, qué está pasando y cómo se cuenta cada jugada. Sin Phaser. */
import { reales } from '../sim/avisos.ts';
import { jugadasDeConga, mejorJuego } from '../sim/conga.ts';
import { sucesosMesa, turnoDe, type SucesoMesa } from '../sim/mesa.ts';
import { TRAGO } from '../sim/numeros-pulperia.ts';
import { jugadasDeTaba } from '../sim/taba.ts';
import { jugadasDe, vaGanando, valeEnvido, valeFlor } from '../sim/truco.ts';
import type { Mesa, Mundo, Pedido } from '../sim/tipos.ts';
import type { CantoEnvido, CantoFlor, CantoTruco, CaraTaba, Gesto, JugadaConga, JugadaTaba, JugadaTruco, Sena, SucesoTaba } from '../sim/tipos-juegos.ts';

export const CANTOS: Record<CantoTruco | CantoEnvido | CantoFlor, string> = {
  truco: 'Truco', retruco: 'Retruco', valeCuatro: 'Vale cuatro', envido: 'Envido', realEnvido: 'Real envido', faltaEnvido: 'Falta envido',
  flor: 'Flor', conFlorEnvido: 'Con flor envido', conFlorRealEnvido: 'Con flor real', contraflorAlResto: 'Contraflor',
};
const SENAS: Record<Sena, { carta: string; cara: string }> = {
  dos: { carta: 'el 2 de la muestra', cara: 'levanta las cejas' }, cuatro: { carta: 'el 4 de la muestra', cara: 'tira un beso' },
  cinco: { carta: 'el 5 de la muestra', cara: 'frunce la nariz' }, once: { carta: 'el 11 de la muestra', cara: 'guiña el ojo derecho' },
  diez: { carta: 'el 10 de la muestra', cara: 'guiña el ojo izquierdo' }, as: { carta: 'un as bravo', cara: 'sonríe para la derecha' },
  siete: { carta: 'un siete bravo', cara: 'sonríe para la izquierda' }, tres: { carta: 'un 3', cara: 'se muerde el labio' },
  dosComun: { carta: 'un 2 común', cara: 'abre la boca' }, nada: { carta: 'nada', cara: 'cierra los ojos' },
};
export const GESTOS: Record<Gesto, string> = {
  traga: 'traga saliva', miraCartas: 'vuelve a mirar las cartas', sonrie: 'sonríe apenas', rasca: 'se rasca la nuca', quieto: 'se queda muy quieto', tamborilea: 'tamborilea los dedos',
};
const CARAS: Record<CaraTaba, string> = { suerte: '¡Suerte!', culo: '¡Culo!', costado: 'De costado: se tira de nuevo.', pinino: '¡Pinino! Vale doble.' };

/** El nombre corto, que entra debajo de un retrato. */
export const corto = (q: Mesa, silla: number): string => {
  const id = q.sillas[silla] ?? '';
  return id ? id.charAt(0).toUpperCase() + id.slice(1) : 'Vos';
};

// ---------- Los botones ----------
export type BotonMesa = { id: string; rotulo: string; jugada?: JugadaTruco | JugadaConga | JugadaTaba; pedido?: Pedido; destacado?: boolean };
/** Lo que la pantalla tiene en la mano además del Mundo. */
export type Modo = 'juego' | 'senas' | 'irse' | 'cortar';

function rotuloTruco(j: JugadaTruco, preguntaFlor: boolean): { id: string; rotulo: string; destacado?: boolean } | null {
  switch (j.tipo) {
    case 'canto': return { id: j.que, rotulo: CANTOS[j.que] };
    case 'responder': return j.quiere ? { id: 'quiero', rotulo: 'Quiero', destacado: true } : { id: 'no', rotulo: preguntaFlor ? 'No tengo flor' : 'No quiero' };
    case 'tantos': return { id: `dice:${j.dice}`, rotulo: `${j.dice}` };
    case 'sonBuenas': return { id: 'buenas', rotulo: 'Son buenas' };
    case 'reclamar': return { id: 'reclamar', rotulo: 'Contó mal', destacado: true };
    case 'mazo': return { id: 'mazo', rotulo: 'Al mazo' };
    case 'seguir': return { id: 'seguir', rotulo: 'Seguir', destacado: true };
    // Las cartas se tocan en la mano y las señas van aparte.
    default: return null;
  }
}
/** Los botones de la derecha, de arriba abajo. Vacío mientras juegan los demás. */
export function botones(m: Mundo, modo: Modo): BotonMesa[] {
  const q = m.mesa;
  if (!q) return [];
  if (q.fin) return [{ id: 'otra', rotulo: 'Jugar otra', destacado: true }, { id: 'irse', rotulo: 'Levantarse' }];
  if (modo === 'irse') return [{ id: 'irse-si', rotulo: 'Me levanto', destacado: true }, { id: 'volver', rotulo: 'Me quedo' }];
  const sale: BotonMesa[] = [];
  if (q.juego === 'truco') {
    const js = jugadasDe(q.partida, 0);
    const senas = js.filter((j): j is Extract<JugadaTruco, { tipo: 'sena' }> => j.tipo === 'sena');
    if (modo === 'senas' && senas.length) return [...senas.map((jugada) => ({ id: `sena:${jugada.que}`, rotulo: senaCorta(jugada.que), jugada })), { id: 'volver', rotulo: 'Ninguna' }];
    if (turnoDe(q) === 0) for (const jugada of js) {
      const r = rotuloTruco(jugada, q.partida.flor.estado === 'pregunta');
      if (r) sale.push({ ...r, jugada });
    }
    if (senas.length) sale.push({ id: 'senas', rotulo: 'Hacer una seña' });
  } else if (q.juego === 'conga') {
    const js = jugadasDeConga(q.partida, 0);
    if (js.some((j) => j.tipo === 'cortar')) sale.push(modo === 'cortar' ? { id: 'volver', rotulo: 'No corto' } : { id: 'cortar', rotulo: 'Cortar', destacado: true });
    for (const jugada of js) {
      if (jugada.tipo === 'levantar') sale.push({ id: jugada.de, rotulo: jugada.de === 'mazo' ? 'Del mazo' : 'Del pozo', jugada });
      if (jugada.tipo === 'reenganchar') sale.push({ id: jugada.quiere ? 'engancho' : 'afuera', rotulo: jugada.quiere ? `Entrar: ${q.vale} r.` : 'Quedar afuera', jugada, destacado: jugada.quiere });
      if (jugada.tipo === 'seguir') sale.push({ id: 'seguir', rotulo: 'Seguir', jugada, destacado: true });
    }
  } else for (const jugada of jugadasDeTaba(q.partida, 0)) {
    if (jugada.tipo === 'tirar') sale.unshift({ id: 'tirar', rotulo: 'Tirar', destacado: true });
    if (jugada.tipo === 'revisar') sale.push({ id: 'revisar', rotulo: 'Mirar la taba', jugada });
  }
  if (turnoDe(q) === 0 && m.jugador.plata >= TRAGO.cana.precio) sale.push({ id: 'cana', rotulo: 'Pedir caña', pedido: { tipo: 'trago', que: 'cana', fiado: false } });
  sale.push({ id: 'irse', rotulo: q.juego === 'taba' ? 'Dejar la taba' : 'Levantarse' });
  return sale;
}
const senaCorta = (s: Sena): string => {
  const carta = SENAS[s].carta.replace(' de la muestra', ' bueno');
  return s === 'nada' ? 'No tengo nada' : carta.charAt(0).toUpperCase() + carta.slice(1);
};

/** Qué carta de la mano se puede jugar ahora, y qué pasa si se toca. */
export function jugadaDeCarta(q: Mesa, naipe: number, modo: Modo): JugadaTruco | JugadaConga | null {
  if (q.fin || turnoDe(q) !== 0) return null;
  if (q.juego === 'truco') return jugadasDe(q.partida, 0).find((j) => j.tipo === 'carta' && j.naipe === naipe) ?? null;
  if (q.juego !== 'conga') return null;
  return jugadasDeConga(q.partida, 0).find((j) => j.tipo === (modo === 'cortar' ? 'cortar' : 'tirar') && 'naipe' in j && j.naipe === naipe) ?? null;
}
/** Una mano de conga con lo ligado primero. */
export function ordenada(cartas: readonly number[]): number[] {
  const { juegos, sueltas } = mejorJuego(cartas);
  return [...juegos.flat(), ...sueltas.sort((a, b) => a - b)];
}
/** Las cartas propias, en el orden en que se muestran. */
export function manoDe(q: Mesa): number[] {
  if (q.juego === 'truco') return q.partida.cartas[0]!.filter((n) => !q.partida.mesa[0]!.includes(n));
  return q.juego === 'taba' ? [] : ordenada(q.partida.manos[0]!);
}

// ---------- Lo que está pasando ----------
const puntos = (n: number): string => `${n} ${n === 1 ? 'punto' : 'puntos'}`;
/** Cuando toca decidir: qué hay en juego. */
export function queDecidir(q: Mesa, modo: Modo): string {
  if (q.fin) return q.fin === 'gano' ? 'Ganaste la partida.' : 'Perdiste. Pasa en las mejores familias.';
  if (modo === 'irse') return q.juego === 'taba' ? 'La taba se deja cuando uno quiere.' : 'Si te levantás ahora, perdés lo apostado.';
  const s = turnoDe(q);
  if (q.juego === 'truco') {
    const t = q.partida;
    if (modo === 'senas') return 'La verdad o la mentira: te mira tu compañero, y capaz que los otros también.';
    if (s !== 0) return `Le toca a ${corto(q, s)}.`;
    if (t.fase === 'cuentas') {
      const dichos = (t.tantos?.dichos ?? []).filter((d) => d.silla % 2 === 1 && d.dice !== null).map((d) => `${corto(q, d.silla)} dijo ${d.dice}`);
      const solos = q.sillas.length === 2;
      const mano = t.gano === null ? 'Mano cortada.' : `La mano fue ${t.gano === 0 ? (solos ? 'tuya' : 'de ustedes') : solos ? `de ${corto(q, 1)}` : 'de ellos'}.`;
      return dichos.length ? `${mano} ${dichos.join(' y ')}. ¿Da la cuenta?` : mano;
    }
    if (t.flor.estado === 'pregunta') return 'Cantaron flor. ¿Tenés vos?';
    if (t.flor.estado === 'sube') return `${CANTOS[t.flor.que]}: si querés van ${valeFlor(t, t.flor.que)}; si no, ${t.flor.antes}.`;
    if (t.envido.estado === 'canto') { const v = valeEnvido(t); return `${CANTOS[t.envido.cantos.at(-1)!]}: si querés van ${v.si}; si no, ${v.no}.`; }
    if (t.tantos?.faltan.length) {
      const va = vaGanando(t);
      return `${va ? `${corto(q, va.silla)} dijo ${va.dice}. ` : ''}Contá tu ${t.tantos.por}: si contás mal, perdés la mano.`;
    }
    if (t.truco.pide) return `Te cantaron ${CANTOS[(['truco', 'retruco', 'valeCuatro'] as const)[t.truco.nivel]!].toLowerCase()}: si querés van ${t.truco.nivel + 2}; si no, ${t.truco.nivel + 1}.`;
    return t.truco.nivel ? `Te toca. La mano vale ${t.truco.nivel + 1}.` : 'Te toca.';
  }
  if (q.juego === 'conga') {
    const c = q.partida;
    if (s !== 0) return `Le toca a ${corto(q, s)}.`;
    if (c.fase === 'muestra') return 'Se cuenta lo suelto.';
    if (c.fase === 'reenganche') return `Llegaste a ${c.hasta}. Podés volver a entrar una vez, pagando.`;
    if (c.fase === 'levantar') return 'Levantá del mazo o del pozo.';
    if (modo === 'cortar') return 'Tocá la carta que dejás boca abajo.';
    return jugadasDeConga(c, 0).some((j) => j.tipo === 'cortar') ? 'Tirá una carta, o cortá.' : 'Tirá una carta.';
  }
  return s === 0 ? `Te toca tirar, a ${q.vale} por cabeza.` : `Tira ${corto(q, s)}.`;
}
/** Lo suelto que queda en la mano de la conga, sin contar la carta que se va. */
export function sueltoDe(q: Mesa): number {
  if (q.juego !== 'conga') return 0;
  const mano = q.partida.manos[0]!;
  return mano.length < 8 ? mejorJuego(mano).suma : Math.min(...mano.map((n) => mejorJuego(mano.filter((x) => x !== n)).suma));
}

// ---------- Lo que se cuenta ----------
/** globo: lo dice esa silla. gesto: se le vio. nota: el renglón del medio. ms: cuánto se deja ver. */
export type Escena = { globo?: { silla: number; texto: string }; gesto?: { silla: number; texto: string }; nota?: string; ms: number };
const RAPIDO = 350, NORMAL = 1000, LENTO = 1700;

/** hablo: esa silla acaba de decir una frase, y no se le pisa. */
export function contar(q: Mesa, s: SucesoMesa, hablo: number): Escena {
  if (s.de === 'taba') return contarTaba(s.que);
  const n = (silla: number): string => corto(q, silla);
  const dice = (silla: number, texto: string, nota: string | undefined, ms: number): Escena => ({ ...(hablo === silla ? {} : { globo: { silla, texto } }), nota, ms });
  if (s.de === 'mesa') {
    if (s.que.tipo === 'paga') {
      const perdido = { plata: `Dejaste ${reales(-s.que.cuanto)} en la mesa.`, palabra: `Quedás debiendo ${reales(-s.que.cuanto)}, de palabra.`, caballo: 'Perdiste el caballo.', bulto: 'Lo que pusiste se queda en la mesa.',
        lote: `Lo que pusiste se queda en la mesa.${q.apuesta.clase === 'lote' && q.apuesta.palabra ? ` Y quedás debiendo ${reales(q.apuesta.palabra)}.` : ''}` }[q.apuesta.clase];
      return { nota: s.que.cuanto >= 0 ? `Te llevás ${reales(s.que.cuanto)}.` : perdido, ms: LENTO };
    }
    const { silla, frase, gesto } = s.que;
    return { ...(frase ? { globo: { silla, texto: frase } } : {}), ...(gesto ? { gesto: { silla, texto: `${n(silla)} ${GESTOS[gesto]}.` } } : {}), ms: frase ? NORMAL : gesto ? 700 : 0 };
  }
  if (s.de === 'truco') {
    const e = s.que;
    const mano = q.sillas.length === 2;
    switch (e.tipo) {
      case 'reparte': return { nota: e.mano === 0 ? 'Sos mano.' : `Es mano ${n(e.mano)}.`, ms: NORMAL };
      case 'carta': return { ms: e.silla === 0 ? RAPIDO : 600 };
      case 'canta': return dice(e.silla, `¡${CANTOS[e.que]}!`, e.silla === 0 ? `Cantaste ${CANTOS[e.que].toLowerCase()}.` : `${n(e.silla)} canta ${CANTOS[e.que].toLowerCase()}.`, NORMAL);
      case 'responde': {
        if (q.juego === 'truco' && q.partida.fase !== 'juega' && !q.partida.vistas.length) return { ms: 0 };
        return dice(e.silla, e.quiere ? 'Quiero.' : 'No quiero.', e.silla === 0 ? undefined : `${n(e.silla)} ${e.quiere ? 'quiere' : 'no quiere'}.`, NORMAL);
      }
      case 'dice': return e.silla === 0 ? { globo: { silla: 0, texto: e.tantos === null ? 'Son buenas.' : `${e.tantos}.` }, ms: 700 }
        : { globo: { silla: e.silla, texto: e.tantos === null ? 'Son buenas.' : `${e.tantos}.` }, nota: e.tantos === null ? `${n(e.silla)} no llega.` : `${n(e.silla)} dice ${e.tantos}.`, ms: LENTO };
      case 'vuelta': return { nota: e.gana === null ? 'Parda.' : e.gana === 0 ? 'La vuelta es tuya.' : `La vuelta es de ${n(e.gana)}.`, ms: NORMAL };
      case 'puntos': {
        const quien = e.equipo === 0 ? (mano ? 'para vos' : 'para ustedes') : mano ? `para ${n(1)}` : 'para ellos';
        const por = { truco: 'La mano', envido: 'El envido', flor: 'La flor', florCallada: 'Flor callada', malContado: 'Cuenta mal hecha', mazo: 'Se fueron al mazo' }[e.por];
        return { nota: e.cuantos < 0 ? `Mal contado: ${puntos(-e.cuantos)} menos ${quien}.` : `${por}: ${puntos(e.cuantos)} ${quien}.`, ms: LENTO };
      }
      case 'reclama': return dice(e.silla, '¡Contaste mal!', e.bien ? 'Y tenía razón: la cuenta no daba.' : 'La cuenta estaba bien.', LENTO);
      case 'muestran': return { ms: NORMAL };
      case 'pescado': return { nota: e.que === 'sena' ? (e.silla === 0 ? 'Te pescaron la seña.' : `Le pescaste la seña a ${n(e.silla)}.`) : e.silla === 0 ? 'Se vio que mentías. Ahora te van a querer todo.' : `${n(e.silla)} cantó sin nada.`, ms: LENTO };
      case 'sena': return e.silla === 0 ? { nota: `Le hiciste la seña: ${SENAS[e.que].carta}.`, ms: NORMAL }
        : e.tapada ? { nota: 'Enfrente hubo una seña y no la viste.', ms: NORMAL }
          : { gesto: { silla: e.silla, texto: `${n(e.silla)} ${SENAS[e.que].cara}: ${SENAS[e.que].carta}.` }, ms: LENTO };
      case 'mazo': return dice(e.silla, 'Me voy al mazo.', undefined, NORMAL);
      case 'termino': return { nota: e.gana === 0 ? '¡Partida!' : 'Se terminó la partida.', ms: NORMAL };
    }
  }
  if (s.de === 'conga') {
    const e = s.que;
    switch (e.tipo) {
      case 'reparte': return { nota: `Mano ${e.mano}.`, ms: 700 };
      case 'levanta': return { nota: e.silla === 0 ? undefined : `${n(e.silla)} levanta del ${e.de}.`, ms: e.silla === 0 ? 100 : 600 };
      case 'tira': return { nota: undefined, ms: e.silla === 0 ? RAPIDO : 700 };
      case 'corta': return dice(e.silla, e.conga ? '¡Conga!' : 'Corto.', e.conga ? 'Siete en escalera: gana la partida.' : undefined, LENTO);
      case 'suma': return { nota: `${n(e.silla)}: ${e.puntos > 0 ? `suma ${e.puntos}` : e.puntos < 0 ? `descuenta ${-e.puntos}` : 'no suma nada'}.`, ms: 900 };
      case 'muestran': return { ms: LENTO };
      case 'afuera': return { nota: e.silla === 0 ? 'Quedaste afuera.' : `${n(e.silla)} queda afuera.`, ms: NORMAL };
      case 'reengancha': return { nota: `${e.silla === 0 ? 'Volvés' : `${n(e.silla)} vuelve`} a entrar con ${e.con}.`, ms: LENTO };
      case 'termino': return { nota: e.gana === 0 ? '¡Ganaste la conga!' : `Gana ${n(e.gana)}.`, ms: NORMAL };
    }
  }
  return { ms: 0 };
}
function contarTaba(e: SucesoTaba): Escena {
  switch (e.tipo) {
    case 'cae': return { nota: CARAS[e.cara], ms: NORMAL };
    case 'gana': return { ms: 0 };
    case 'revisada': return { nota: e.cargada ? '¡Tenía plomo!' : 'La taba está limpia, o eso parece.', ms: LENTO };
    case 'cambia': return { ms: 0 };
  }
}
/** Hay algo todavía por mostrar. */
export const pendiente = (m: Mundo): boolean => sucesosMesa(m).length > 0;
