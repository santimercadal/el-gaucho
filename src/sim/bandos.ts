/** Los bandos: quién manda en cada año, cómo te tiene cada uno, jurar, cambiarse o levantar el tuyo. */
import { DIVISAS, enPaz, enemigosDe, losDe, mandaEn, mesDe, nombreBando, porQueNoJurar, representa, vigente, vigentes } from './bandos-base.ts';
import { correrEncargo, entregar, soltar, tomar, validarEncargo } from './bandos-encargos.ts';
import { cartel } from './avisos.ts';
import { grupoDeCompanero, odiaDe, seVaDicho, gustoDicho } from './charla-bandos.ts';
import { turna } from './charla-oficios.ts';
import { renombreDe } from './charla-pais.ts';
import { nombreDeCompanero } from './charla-seguidores.ts';
import { entero, limpiarNombre, lista, num, propio, uno } from './guardado.ts';
import { dist } from './lugares.ts';
import { BANDO } from './numeros-bandos.ts';
import { RADIO, TOPES } from './numeros.ts';
import { apuntar } from './salud.ts';
import { tuGente } from './seguidores.ts';
import { SITIOS, abierto } from './sitios.ts';
import { MINUTOS_DIA, fechaDe } from './tiempo.ts';
import type { Forastero, Mundo, Pedido } from './tipos.ts';
import { BANDOS, type Bandos, type IdBando } from './tipos-bandos.ts';
export * from './bandos-base.ts';

const cero = (): Record<IdBando, number> => ({ artiguista: 0, realista: 0, porteno: 0, portugues: 0 });
export const bandosNuevo = (): { bandos: Bandos } => ({ bandos: { mio: null, trato: cero(), dejados: [], encargo: null, cumplidos: cero(), negado: {}, descanso: 0 } });

/** Cómo se llama el tuyo, sea el que sea. */
export const nombreMio = (m: Mundo): string => {
  const q = m.bandos.mio;
  return !q ? '' : q.cual === 'propio' ? q.nombre : nombreBando(q.cual, m.minuto);
};
/** Suma o resta en cómo te tiene ese bando, y salpica a los enemigos. */
export function tratarBando(m: Mundo, cual: IdBando, cuanto: number): void {
  if (!vigente(cual, m.minuto) || !Number.isFinite(cuanto)) return;
  const sumar = (b: IdBando, n: number): void => { m.bandos.trato[b] = Math.max(-100, Math.min(100, Math.round((m.bandos.trato[b] + n) * 100) / 100)); };
  sumar(cual, cuanto);
  for (const e of enemigosDe(cual, m.minuto)) sumar(e, -cuanto / 2);
}

// ---------- Jurar, dejar y levantar ----------
const querer = (c: Mundo['companeros'][number], n: number): void => { c.lealtad = Math.max(0, Math.min(100, Math.round((c.lealtad + n) * 100) / 100)); };
function opinaTuGente(m: Mundo, cual: IdBando): void {
  const dichos: string[] = [];
  for (const c of tuGente(m)) {
    if (odiaDe(c.id, m.minuto).includes(cual)) { querer(c, BANDO.odio); dichos.push(`${nombreDeCompanero(c.id)}: ${seVaDicho(grupoDeCompanero(c.id), cual)}`); }
    else if (cual === 'artiguista' && gustoDicho(grupoDeCompanero(c.id))) { querer(c, BANDO.gusto); dichos.push(`${nombreDeCompanero(c.id)}: ${gustoDicho(grupoDeCompanero(c.id))}`); }
  }
  for (const d of dichos.slice(0, 2)) cartel(m, d);
}
/** Los pueblos se enteran. */
function losPueblos(m: Mundo): void {
  const q = m.bandos.mio!.cual;
  const { anio } = fechaDe(m.minuto);
  for (const s of SITIOS) {
    if (s.clase !== 'pueblo' || !abierto(s, anio)) continue;
    const local = mandaEn(s.pos, m.minuto);
    const n = q === 'propio' ? (m.fama > 0 ? BANDO.pueblos : 0) : local === q ? BANDO.pueblos : local && enemigosDe(q, m.minuto).includes(local) ? -BANDO.pueblos : 0;
    const v = Math.max(-100, Math.min(100, renombreDe(m, s.id) + n));
    if (n && v && (s.id in m.renombre || Object.keys(m.renombre).length < TOPES.sitios)) m.renombre[s.id] = v;
  }
}
/** Irse tiene precio: el que dejaste se acuerda. */
function irse(m: Mundo): void {
  const b = m.bandos;
  const q = b.mio?.cual;
  if (!q) return;
  if (q !== 'propio') {
    // Por bien que estuvieras, quedás de enemigo.
    b.trato[q] = Math.max(-100, Math.min(BANDO.enemigo, b.trato[q] + BANDO.alDejar));
    if (mandaEn(m.jugador.pos, m.minuto) === q) m.buscado = Math.min(100, m.buscado + BANDO.buscadoAlDejar);
    if (b.encargo?.bando === q) soltar(m);
  }
  m.fama = Math.max(-100, m.fama + BANDO.famaAlDejar);
  b.dejados.push({ cual: q, minuto: Math.floor(m.minuto) });
  while (b.dejados.length > BANDO.tope) b.dejados.shift();
  if (b.dejados.length === 2) {
    m.fama = Math.max(-100, m.fama + BANDO.marcaFama);
    for (const k of BANDOS) b.trato[k] = Math.max(-100, b.trato[k] + BANDO.marcaTrato);
    cartel(m, 'Ya van dos. En el pago te empiezan a decir el veleta.');
  }
  b.mio = null;
}
function jurar(m: Mundo, cual: IdBando): void {
  const b = m.bandos;
  irse(m);
  b.mio = { cual, desde: Math.floor(m.minuto), nombre: '', divisa: 0 };
  tratarBando(m, cual, BANDO.alJurar);
  if (b.dejados.length) b.trato[cual] = Math.min(b.trato[cual], BANDO.creerTope);
  if (b.encargo && enemigosDe(cual, m.minuto).includes(b.encargo.bando)) soltar(m);
  losPueblos(m);
  cartel(m, `Juraste con ${losDe(cual, m.minuto)}.`);
  apuntar(m, `Juraste: ${nombreBando(cual, m.minuto)}.`);
  opinaTuGente(m, cual);
}
/** Por qué todavía no podés levantar el tuyo, o null. */
export function porQueNoLevantar(m: Mundo): string | null {
  if (enPaz(m.minuto)) return 'Hay paz. Nadie quiere otra cinta.';
  if (m.bandos.mio?.cual === 'propio') return 'Ya tenés el tuyo.';
  if (m.fama < BANDO.fama) return 'Todavía no te sigue nadie por tu nombre: hace falta más fama.';
  return tuGente(m).length < BANDO.gente ? 'Hacen falta tres que te sigan.' : null;
}
function levantar(m: Mundo, nombre: string, divisa: number): boolean {
  const no = porQueNoLevantar(m) ?? (!nombre ? 'Ponele un nombre.' : !Number.isInteger(divisa) || divisa < 0 || divisa >= DIVISAS.length ? 'Elegí un color.' : null);
  if (no) { cartel(m, no); return false; }
  irse(m);
  m.bandos.mio = { cual: 'propio', desde: Math.floor(m.minuto), nombre, divisa };
  for (const c of tuGente(m)) querer(c, BANDO.gusto);
  for (const k of vigentes(m.minuto)) m.bandos.trato[k] = Math.max(-100, m.bandos.trato[k] - 5);
  losPueblos(m);
  cartel(m, `Desde hoy andan con la divisa de ${nombre}. Los demás ya se van a enterar.`);
  apuntar(m, `Levantaste tu bando: ${nombre}.`);
  return true;
}

// ---------- El núcleo ----------
/** Cada cuadro. dt en segundos. */
export function moverBandos(_m: Mundo, _dt: number): void {}
/** Lo que se comenta cuando aparecen o se caen. */
function enterarse(m: Mundo, antes: number): void {
  if (mesDe(antes) === mesDe(m.minuto)) return;
  if (enPaz(m.minuto)) {
    if (enPaz(antes)) return;
    m.bandos.encargo = null;
    cartel(m, 'Con la paz se terminaron los bandos. Cada cual guardó la cinta donde pudo.');
    if (m.bandos.mio) apuntar(m, `Con la paz se deshizo tu bando: ${nombreMio({ ...m, minuto: antes })}.`);
    m.bandos.mio = null;
    return;
  }
  for (const b of BANDOS) {
    const era = vigente(b, antes);
    if (era === vigente(b, m.minuto)) continue;
    if (!era) { cartel(m, `Se empieza a hablar de ${losDe(b, m.minuto)}.`.replace('de el ', 'del ')); continue; }
    const cayo = losDe(b, antes);
    const dicho = cayo.startsWith('el ') ? `Se terminó ${cayo}` : `Se terminaron ${cayo}`;
    if (m.bandos.encargo?.bando === b) { m.bandos.encargo = null; cartel(m, 'Ya no hay a quién cumplirle el encargo.'); }
    if (m.bandos.mio?.cual !== b) { cartel(m, `${dicho}.`); continue; }
    m.bandos.mio = null;
    cartel(m, `${dicho}. Quedás suelto, sin deberle nada a nadie.`);
    apuntar(m, `${dicho}, y quedaste suelto.`);
  }
}
/** Al correr el reloj, de antes a m.minuto. */
export function correrBandos(m: Mundo, antes: number): void {
  if (m.muerte) return;
  enterarse(m, antes);
  // El tuyo tampoco sigue: ya no hay contra quién.
  if (m.bandos.mio && enPaz(m.minuto)) m.bandos.mio = null;
  // Una partida guardada con un bando que ya no está.
  const q = m.bandos.mio?.cual;
  if (q && q !== 'propio' && !vigente(q, m.minuto)) m.bandos.mio = null;
  correrEncargo(m, antes);
  const mio = m.bandos.mio?.cual;
  if (!mio || mio === 'propio' || !m.companeros.length) return;
  const dias = Math.floor(m.minuto / MINUTOS_DIA) - Math.floor(antes / MINUTOS_DIA);
  if (dias > 0) for (const c of tuGente(m)) if (odiaDe(c.id, m.minuto).includes(mio)) querer(c, BANDO.odioDia * dias);
}

/** De frente, a la distancia de un trato. */
export const enFrente = (m: Mundo, quien: string): Forastero | undefined => m.gente.find((g) => g.quien === quien && dist(g.pos, m.jugador.pos) <= RADIO.trato);

/** null: ese pedido no es de acá. */
export function pedidoBandos(m: Mundo, p: Pedido): boolean | null {
  if (p.tipo !== 'bando') return null;
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (m.jugador.durmiendo || m.pinas || m.mesa || m.cabildo.preso) return no(m.jugador.durmiendo ? 'Dormido no se puede.' : 'Ahora no.');
  if (p.que === 'soltar') {
    if (!m.bandos.encargo) return false;
    soltar(m);
    return true;
  }
  if (p.que === 'dejar') {
    if (!m.bandos.mio) return false;
    const nombre = nombreMio(m);
    irse(m);
    cartel(m, `Dejaste a los tuyos: ${nombre}. Eso no se olvida.`);
    apuntar(m, `Dejaste el bando: ${nombre}.`);
    return true;
  }
  if (p.que === 'levantar') return levantar(m, limpiarNombre(p.nombre ?? ''), Number(p.dato));
  if (!['jurar', 'negar', 'tomar', 'entregar'].includes(p.que)) return false;
  const g = enFrente(m, String(p.dato));
  if (!g) return no('Arrimate más, que no te oye.');
  if (p.que === 'tomar') return tomar(m, g);
  if (p.que === 'entregar') return entregar(m, g);
  const q = representa(m, g);
  if (!q) return false;
  const falta = porQueNoJurar(m, q, g.sitio);
  if (falta) return no(falta);
  if (p.que === 'jurar') jurar(m, q);
  else {
    m.bandos.negado[q] = Math.floor(m.minuto);
    tratarBando(m, q, -3);
    cartel(m, turna(m, g.quien, ['«Está bien. No todos nacen para esto.»', '«Como quieras. Cuando te toque elegir, acordate que pregunté.»', '«Mejor un no claro que un sí de noche. Andá tranquilo.»']));
  }
  return true;
}
/** Lo que lleva tiempo después de un pedido hecho. */
export function trasBandos(_m: Mundo, _p: Pedido, _pasar: (m: Mundo, minutos: number) => void): void {}

/** Un hijo (o quien te seguía) puede seguir en lo mismo, pero lo conocen menos. */
export function heredarBandos(m: Mundo, sigue: boolean): void {
  const antes = m.bandos;
  Object.assign(m, bandosNuevo());
  if (!sigue) return;
  for (const k of BANDOS) {
    m.bandos.trato[k] = Math.round(antes.trato[k] / 2);
    m.bandos.cumplidos[k] = Math.floor(antes.cumplidos[k] / 2);
  }
  const q = antes.mio;
  if (q && (q.cual === 'propio' || vigente(q.cual, m.minuto))) m.bandos.mio = { ...q, desde: Math.floor(m.minuto) };
}

export function validarBandos(dato: unknown, m: Mundo): void {
  Object.assign(m, bandosNuevo());
  const d = propio(dato, 'bandos');
  const b = m.bandos;
  for (const k of BANDOS) {
    b.trato[k] = num(propio(propio(d, 'trato'), k), -100, 100, 0);
    b.cumplidos[k] = entero(propio(propio(d, 'cumplidos'), k), 0, 9999, 0);
    const no = num(propio(propio(d, 'negado'), k), 0, m.minuto, -1);
    if (no >= 0) b.negado[k] = no;
  }
  const cuales = [...BANDOS, 'propio'] as const;
  for (const q of lista(propio(d, 'dejados'), BANDO.tope)) {
    const cual = propio(q, 'cual');
    const minuto = num(propio(q, 'minuto'), 0, m.minuto, -1);
    if (cuales.includes(cual as IdBando) && minuto >= 0) b.dejados.push({ cual: cual as IdBando | 'propio', minuto });
  }
  const mio = propio(d, 'mio');
  const cual = uno(propio(mio, 'cual'), [...cuales, ''] as const, '');
  const crudo = propio(mio, 'nombre');
  const nombre = cual === 'propio' && typeof crudo === 'string' ? limpiarNombre(crudo) : '';
  if (cual && (cual !== 'propio' || nombre)) b.mio = { cual, nombre, desde: num(propio(mio, 'desde'), 0, m.minuto, 0), divisa: entero(propio(mio, 'divisa'), 0, DIVISAS.length - 1, 0) };
  b.encargo = validarEncargo(propio(d, 'encargo'), m);
  b.descanso = num(propio(d, 'descanso'), 0, m.minuto + MINUTOS_DIA, 0);
}
