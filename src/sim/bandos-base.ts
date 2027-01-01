/**
 * Lo de los bandos que se consulta desde abajo (precios, saludos, dibujo): fechas, quién manda, quién habla por cada uno.
 * No importa nada pesado a propósito: charla-pais.ts lo usa y no puede arrastrar medio juego. Todo se reexporta desde bandos.ts.
 */
import { azar as deCelda } from '../arte/lienzo.ts';
import { turna } from './charla-oficios.ts';
import { renombreDe, semillaDe } from './charla-pais.ts';
import { BANDO } from './numeros-bandos.ts';
import { RENOMBRE } from './numeros.ts';
import { enMapa, type Punto } from './pais.ts';
import { elSitio } from './sitios.ts';
import { MINUTOS_DIA, mes, mesDe } from './tiempo.ts';
import { CENTRO_CIUDAD, MURO_X } from './traza.ts';
import type { Forastero, Mundo } from './tipos.ts';
import { BANDOS, type IdBando } from './tipos-bandos.ts';

// ---------- Las fechas ----------
export { mes, mesDe };
/** Firmada la paz ya no hay bandos de la patria vieja: nadie recluta, ni patrulla, ni toma juramento. */
const PAZ = mes(1829, 1);
export const enPaz = (minuto: number): boolean => mesDe(minuto) >= PAZ;
/** Quién manda en Montevideo en ese minuto. null: el gobierno propio, que no es de ningún bando. */
export const mandaEnMontevideo = (minuto: number): IdBando | 'ingles' | null => {
  const k = mesDe(minuto);
  return k >= PAZ ? null : k >= mes(1807, 2) && k < mes(1807, 9) ? 'ingles' : k < mes(1814, 7) ? 'realista' : k < mes(1815, 3) ? 'porteno' : k < mes(1817, 2) ? 'artiguista' : 'portugues';
};
/** Los dos sitios: mayo a octubre de 1811, y octubre de 1812 a junio de 1814. Los portones no se abren para el campo. */
export const sitiada = (minuto: number): boolean => {
  const k = mesDe(minuto);
  return (k >= mes(1811, 5) && k <= mes(1811, 10)) || (k >= mes(1812, 10) && k <= mes(1814, 6));
};
/** La bandera del mástil: 0 España, 1 artiguista, 2 porteña, 3 Portugal, 4 inglesa, 5 Imperio del Brasil, 6 la de la República. La mira el dibujo. */
export const banderaEn = (minuto: number): number => {
  const q = mandaEnMontevideo(minuto);
  return q === null ? 6 : q === 'realista' ? 0 : q === 'artiguista' ? 1 : q === 'porteno' ? 2 : q === 'ingles' ? 4 : mesDe(minuto) < mes(1824, 3) ? 3 : 5;
};

/** Desde qué mes y hasta cuál (sin incluirlo) existe cada uno. Las fechas finas: [a verificar] en docs/etapa-8.md. */
const EPOCAS: Record<IdBando, readonly (readonly [number, number])[]> = {
  artiguista: [[mes(1811, 2), mes(1820, 9)], [mes(1825, 4), PAZ]],
  realista: [[0, mes(1814, 7)]],
  porteno: [[mes(1810, 6), mes(1815, 3)], [mes(1825, 10), PAZ]],
  portugues: [[mes(1816, 8), PAZ]],
};
export const vigente = (cual: IdBando, minuto: number): boolean => { const k = mesDe(minuto); return EPOCAS[cual].some(([a, b]) => k >= a && k < b); };
export const vigentes = (minuto: number): IdBando[] => BANDOS.filter((b) => vigente(b, minuto));
export function nombreBando(cual: IdBando, minuto: number): string {
  if (cual === 'artiguista') return mesDe(minuto) < mes(1825, 1) ? 'Artiguistas' : 'Orientales';
  if (cual === 'portugues') return mesDe(minuto) < mes(1822, 10) ? 'Portugueses' : 'Imperio del Brasil';
  return cual === 'realista' ? 'Realistas' : 'Porteños';
}
/** Con artículo, para el medio de una frase: «los artiguistas», «el Imperio del Brasil». */
export function losDe(cual: IdBando, minuto: number): string {
  const n = nombreBando(cual, minuto);
  return n.startsWith('Imperio') ? `el ${n}` : `los ${n.toLowerCase()}`;
}
/** A quién tiene enfrente hoy. Solo los que existen. */
export function enemigosDe(cual: IdBando, minuto: number): IdBando[] {
  if (!vigente(cual, minuto)) return [];
  const k = mesDe(minuto);
  const peleados = (a: IdBando, b: IdBando): boolean => {
    const par = [a, b].sort().join('/');
    if (par === 'artiguista/realista' || par === 'porteno/realista' || par === 'artiguista/portugues') return true;
    if (par === 'artiguista/porteno') return k >= mes(1814, 1) && k < mes(1821, 1);
    return par === 'porteno/portugues' && k >= mes(1825, 1);
  };
  return vigentes(minuto).filter((b) => b !== cual && peleados(cual, b));
}

// ---------- Quién manda dónde ----------
/** El río Negro parte la campaña: al norte resisten más. */
let rioNegro: number | null = null;
/** Quién manda en ese punto. null: los ingleses, o nadie que te pida juramento. */
export function mandaEn(p: Punto, minuto: number): IdBando | null {
  const k = mesDe(minuto);
  if (k >= PAZ) return null;
  if (Math.hypot(p.x - CENTRO_CIUDAD.x, p.y - CENTRO_CIUDAD.y) < 1500) {
    // Fuera del muro, durante los sitios, manda el que sitia.
    if (p.x > MURO_X && sitiada(minuto)) return k < mes(1812, 1) ? 'artiguista' : 'porteno';
    const q = mandaEnMontevideo(minuto);
    return q === 'ingles' ? null : q;
  }
  rioNegro ??= enMapa(-56, -32.8).y;
  if (k < mes(1811, 2) || (k > mes(1811, 10) && k < mes(1812, 10))) return 'realista';
  if (k < mes(1816, 8)) return 'artiguista';
  if (k < mes(1820, 9)) return p.y < rioNegro ? 'artiguista' : 'portugues';
  return k < mes(1825, 4) ? 'portugues' : 'artiguista';
}

/** Por qué bando habla esa persona hoy, o null. Fija por persona: con los años cambia quién manda, no quién es. */
export function representa(m: Mundo, g: Forastero): IdBando | null {
  const s = elSitio(g.sitio);
  if (!s || s.clase === 'toldos') return null;
  const local = mandaEn(g.pos, m.minuto);
  const k = mesDe(m.minuto);
  const al = (n: number): number => deCelda(semillaDe(g.quien), n, 971);
  const hay = (b: IdBando): boolean => vigente(b, m.minuto);
  switch (g.oficio) {
    case 'alcalde': case 'oficial': case 'soldado': return local;
    // Antes de 1810 nadie más habla de bandos: está el Rey.
    case 'cura': return k < mes(1810, 6) ? null : hay('artiguista') && al(1) < 0.65 ? 'artiguista' : local;
    case 'posta': case 'vecino': case 'herrero': {
      if (k < mes(1810, 6) || s.clase === 'ciudad') return null;
      if (hay('porteno') && al(2) < 0.3) return 'porteno';
      return hay('artiguista') && al(3) < 0.75 ? 'artiguista' : local;
    }
    default: return null;
  }
}

// ---------- Lo que te conocen ----------
export function puntos(m: Mundo, cual: IdBando, sitio: string): number {
  const b = m.bandos;
  const marca = b.dejados.length > 1 ? BANDO.marcaDos : b.dejados.length ? BANDO.marcaUno : 0;
  return b.trato[cual] + m.fama / 2 + b.cumplidos[cual] * BANDO.porEncargo + Math.max(0, renombreDe(m, sitio)) / 4 - marca;
}
/** Por qué no te toma juramento, o null si sí. */
export function porQueNoJurar(m: Mundo, cual: IdBando, sitio: string): string | null {
  const b = m.bandos;
  if (!vigente(cual, m.minuto)) return 'Eso ya no existe.';
  if (b.mio?.cual === cual) return 'Ya sos de los nuestros.';
  if (b.trato[cual] <= BANDO.enemigo) return turna(m, `no-${cual}`, ['«Con vos, ni el saludo. Menos un juramento.»', '«¿Jurar vos? Antes le tomo juramento al perro.»']);
  const se = b.dejados.findLast((d) => d.cual === cual);
  if (se && m.minuto - se.minuto < BANDO.vuelve * MINUTOS_DIA) return turna(m, `no-${cual}`, ['«Te fuiste hace nada. Dejanos pensarlo.»', '«Todavía está tibio el lugar que dejaste. Esperá.»']);
  const no = b.negado[cual];
  if (no !== undefined && m.minuto - no < BANDO.preguntan * MINUTOS_DIA) return turna(m, `no-${cual}`, ['«Ya me dijiste que no. Pensalo, y volvé otro día.»', '«Hace nada era no. Dormilo unas noches.»']);
  if (puntos(m, cual, sitio) < BANDO.conocido) return turna(m, `no-${cual}`, ['«Todavía no te conozco. Hacé algo por nosotros y hablamos.»', '«Palabras trae cualquiera. Haceme un encargo y después jurás.»']);
  return null;
}
/** Ya te creen: quien viene de otro bando tarda. */
export const seFia = (m: Mundo): boolean => !!m.bandos.mio && (!m.bandos.dejados.length || m.minuto - m.bandos.mio.desde >= BANDO.creer * MINUTOS_DIA);

// ---------- Lo que se nota ----------
const contraEse = (m: Mundo, local: IdBando): 'tuya' | 'enemiga' | 'ninguna' => {
  const q = m.bandos.mio;
  if (q?.cual === local) return seFia(m) ? 'tuya' : 'ninguna';
  if (m.bandos.trato[local] <= BANDO.enemigo) return 'enemiga';
  if (q?.cual === 'propio') return m.bandos.trato[local] <= -10 ? 'enemiga' : 'ninguna';
  return q && enemigosDe(q.cual, m.minuto).includes(local) ? 'enemiga' : 'ninguna';
};
/** La partida que anda por donde estás: de las tuyas, enemiga o una más. */
export function laPartidaEs(m: Mundo): 'tuya' | 'enemiga' | 'ninguna' {
  const local = mandaEn(m.jugador.pos, m.minuto);
  return local ? contraEse(m, local) : 'ninguna';
}
/** Sos de los que mandan en Montevideo, y te creen. Para la guardia del portón. */
export const esDeLosQueMandan = (m: Mundo): boolean => m.bandos.mio?.cual === mandaEnMontevideo(m.minuto) && seFia(m);
/** Lo que multiplica lo que te cobran ahí; lo que te pagan se divide. */
export function precioBando(m: Mundo, sitio: string): number {
  const s = elSitio(sitio);
  if (!s) return 1;
  if (m.bandos.mio?.cual === 'propio' && s.clase === 'pueblo') return BANDO.propio;
  const local = mandaEn(s.pos, m.minuto);
  const como = local ? contraEse(m, local) : 'ninguna';
  return como === 'tuya' ? BANDO.amigo : como === 'enemiga' ? BANDO.contrario : 1;
}
/** El saludo de quien tiene algo que decirte por el bando, o null. */
export function saludoBandos(m: Mundo, g: Forastero): string | null {
  if (m.buscado >= 40 || renombreDe(m, g.sitio) <= RENOMBRE.niega) return null;
  const q = representa(m, g);
  if (!q) return null;
  const mio = m.bandos.mio;
  if (mio?.cual === q) return seFia(m) ? turna(m, g.quien, ['«Compañero. Arrimate, que acá estás entre los tuyos.»', '«Llegaste. Ya puedo hablar sin mirar la puerta.»', '«Sentate, que con vos no hace falta bajar la voz.»']) : turna(m, g.quien, ['«Así que ahora sos de los nuestros. Ya veremos.»', '«La cinta la tenés. Lo demás se ve con el tiempo.»']);
  if (mio?.cual === 'propio') return turna(m, g.quien, [`«Así que vos sos el de ${mio.nombre}. Se habla, se habla.»`, `«¿${mio.nombre}? Mi compadre ya preguntó si dan de comer.»`]);
  if (mio && enemigosDe(mio.cual, m.minuto).includes(q)) return turna(m, g.quien, ['«Sé con quién andás. Hablá poco.»', '«Esa cinta acá molesta. Hacé lo tuyo y seguí.»']);
  if (m.bandos.trato[q] <= BANDO.enemigo) return turna(m, g.quien, ['«A vos te tenemos anotado, y no para bien.»', '«Se acuerdan de vos, acá. Yo que vos no dormía cerca.»']);
  return !mio && !porQueNoJurar(m, q, g.sitio) ? turna(m, g.quien, [`«${m.nombre}. Te quería hablar de una cosa, sin apuro.»`, `«${m.nombre}, arrimate. Lo que te voy a decir no es para gritarlo.»`]) : null;
}

// ---------- La cinta ----------
/** Los seis colores de divisa, como índices de TELAS. */
export const DIVISAS: readonly number[] = [0, 1, 2, 3, 4, 6];
export const NOMBRE_DIVISA = ['Blanca', 'Punzó', 'Amarilla', 'Azul', 'Verde', 'Negra'] as const;
/** Qué color lleva cada bando. Históricamente hubo de todo: [a verificar]. */
const CINTA: Record<IdBando, number> = { artiguista: 1, realista: 2, porteno: 3, portugues: 4 };
/** El color (índice de TELAS) de tu cinta, o undefined. */
export function divisaDe(m: Mundo): number | undefined {
  const q = m.bandos.mio;
  return !q ? undefined : q.cual === 'propio' ? DIVISAS[q.divisa] : CINTA[q.cual];
}
