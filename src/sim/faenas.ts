/** Entrada de las faenas por estación. El núcleo llama solo a esto. Contrato en docs/etapa-5.md. */
import { avisar, cartel } from './avisos.ts';
import { lugaresBolsa, traspasar } from './bolsa.ts';
import { bajarse, montado } from './caballos.ts';
import { turna } from './charla-oficios.ts';
import { ESQUILA } from './faena-esquila.ts';
import { TAMBO } from './faena-tambo.ts';
import { TRIGO } from './faena-trigo.ts';
import { YERRA } from './faena-yerra.ts';
import { dist } from './lugares.ts';
import { OBJETOS, PUESTOS, type Punto, type Tipo } from './mapa.ts';
import { dejarEn } from './montones.ts';
import { RADIO, RENOMBRE, TOPES, TRATO } from './numeros.ts';
import { CALENDARIO, CORRAL, FAENAS_COMUN, PAGA } from './numeros-faenas.ts';
import { coordenada, propio } from './guardado.ts';
import { CONCHABO } from './numeros-sueltos.ts';
import { darConchabo } from './sueltos-conchabo.ts';
import { anotar, recordar } from './recuerdos.ts';
import { apuntar } from './salud.ts';
import { elSitio } from './sitios.ts';
import { MINUTOS_DIA, fecha, fechaDe } from './tiempo.ts';
import { FAENAS, type AccionPosible, type Articulo, type Bestia, type ClaseFaena, type Faena, type Mundo, type Orden, type Pedido, type QuienVecino } from './tipos.ts';
import { choque, choqueVaca, lugarLibre } from './vivo.ts';
import { cercanos } from './zonas.ts';

export type Puesto = { cuadro: string; x: number; y: number; piso?: boolean };
export type Caja = { x0: number; x1: number; y0: number; y1: number };
/** Lo que se ofrece apretando: qué hacer, cuánto va y, si hay algo que medir, la aguja y la franja buena. */
export type Gesto = { rotulo: string; avance: number; pulso?: number; franja?: readonly number[] };
export type Reglas = {
  total: number; pasos: readonly string[]; bestias: readonly Bestia['clase'][];
  /** Lo que ocupa alrededor del centro; todo tiene que quedar libre. */
  caja: Caja;
  armar(pos: Punto): Bestia[];
  accion(m: Mundo, f: Faena): Gesto | null;
  faenar(m: Mundo, f: Faena, orden: Orden, nueva: boolean, dt: number): boolean;
  mover(m: Mundo, f: Faena, dt: number): void;
  puestos(f: Faena): Puesto[];
};
const reglas = (clase: ClaseFaena): Reglas => (clase === 'yerra' ? YERRA : clase === 'trigo' ? TRIGO : clase === 'esquila' ? ESQUILA : TAMBO);

export type EstadoFaenas = Pick<Mundo, 'faena' | 'faenas'>;
export const faenasNuevas = (): EstadoFaenas => ({ faena: null, faenas: {} });

// ---------- Lo común a las cuatro ----------
/** Anota una prueba, bien o mal, en el promedio. */
export function probar(f: Faena, bien: boolean): void {
  f.aciertos = Math.max(0, Math.min(1, (f.aciertos * f.golpes + (bien ? 1 : 0)) / (f.golpes + 1)));
  if (f.golpes < 9999) f.golpes++;
}
/** Se terminó un animal o una tarea. Con la última, se cobra. */
export function unoMas(m: Mundo, f: Faena, paso: string): void {
  f.hechos++;
  f.avance = 0;
  f.fuerza = 0;
  f.paso = paso;
  if (f.hechos >= f.total) terminar(m);
}
const limitar = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const patas = new WeakMap<Bestia, number>();
/** Un animal hacia un punto, sin salirse de su caja (respecto del centro) y esquivando lo que frene. */
export function llevar(m: Mundo, f: Faena, b: Bestia, hasta: Punto, velocidad: number, dt: number, caja: Caja): boolean {
  const dx = hasta.x - b.pos.x;
  const dy = hasta.y - b.pos.y;
  const d = Math.hypot(dx, dy);
  const paso = Math.min(d, velocidad * dt);
  if (d < 0.5 || paso <= 0) { b.paso = 0; return false; }
  const libre = choqueVaca(m);
  const x = limitar(b.pos.x + (dx / d) * paso, f.pos.x + caja.x0, f.pos.x + caja.x1);
  const y = limitar(b.pos.y + (dy / d) * paso, f.pos.y + caja.y0, f.pos.y + caja.y1);
  const antes = { x: b.pos.x, y: b.pos.y };
  if (libre(x, y)) b.pos = { x, y };
  else if (libre(x, antes.y)) b.pos = { x, y: antes.y };
  else if (libre(antes.x, y)) b.pos = { x: antes.x, y };
  const anduvo = Math.hypot(b.pos.x - antes.x, b.pos.y - antes.y);
  if (anduvo < 0.01) { b.paso = 0; return false; }
  if (Math.abs(b.pos.x - antes.x) > 0.05) b.espejo = b.pos.x < antes.x;
  const andado = (patas.get(b) ?? 0) + anduvo;
  patas.set(b, andado);
  b.paso = ([1, 0, 2, 0] as const)[Math.floor(andado / 5) % 4]!;
  return true;
}
export const bestia = (clase: Bestia['clase'], pos: Punto, x: number, y: number, estado: Bestia['estado'] = 'suelta'): Bestia =>
  ({ clase, pos: { x: pos.x + x, y: pos.y + y }, espejo: x > 0, paso: 0, estado });
/** Trozos de cerco cada 16 px alrededor de un rectángulo. */
export function cerco(pos: Punto, ancho: number = CORRAL.ancho, alto: number = CORRAL.alto): Puesto[] {
  const r: Puesto[] = [];
  for (let x = -ancho + 8; x < ancho; x += 16) r.push({ cuadro: 'cerco', x: pos.x + x, y: pos.y - alto }, { cuadro: 'cerco', x: pos.x + x, y: pos.y + alto });
  for (let y = -alto + 16; y < alto; y += 16) r.push({ cuadro: 'cerco-v', x: pos.x - ancho, y: pos.y + y }, { cuadro: 'cerco-v', x: pos.x + ancho, y: pos.y + y });
  return r;
}

const ALTOS: readonly Tipo[] = ['pajonal', 'junco', 'mata', 'cardo'];
/** Un yuyo que estorba en la faena: se corta para armar, y vuelve cuando termina. */
export function cortado(m: Mundo, o: { tipo: Tipo; x: number; y: number }): boolean {
  if (!m.faena || !ALTOS.includes(o.tipo)) return false;
  const { x0, x1, y0, y1 } = reglas(m.faena.clase).caja;
  const x = o.x - m.faena.pos.x;
  const y = o.y - m.faena.pos.y;
  return x > x0 - 8 && x < x1 + 8 && y > y0 && y < y1 + 24;
}
/** El claro libre más a mano de quien la ofrece: siempre el mismo para el mismo mundo. */
function claro(m: Mundo, junto: Punto, caja: Caja): Punto {
  const libre = choque(m);
  const vaca = choqueVaca(m);
  const desde = lugarLibre(junto, libre);
  /** Sin nada en el medio: se llega caminando derecho. */
  const seLlega = (p: Punto): boolean => {
    const n = Math.ceil(dist(desde, p) / 4);
    for (let i = 1; i <= n; i++) if (!libre(desde.x + ((p.x - desde.x) * i) / n, desde.y + ((p.y - desde.y) * i) / n)) return false;
    return true;
  };
  // El yuyo alto no frena, pero tapa a los animales y esconde víboras: se prefiere el campo limpio.
  const yuyos = [...cercanos(junto, 420, ALTOS), ...OBJETOS.filter((o) => ALTOS.includes(o.tipo) && dist(o, junto) < 420)];
  let mejor = { x: junto.x, y: junto.y + 80 };
  let menos = Infinity;
  for (let r = 80; r <= 300; r += 20)
    for (let i = 0; i < 16; i++) {
      const p = { x: Math.round(junto.x + Math.cos((i * Math.PI) / 8) * r), y: Math.round(junto.y + Math.sin((i * Math.PI) / 8) * r) };
      let ocupado = seLlega(p) ? 0 : 1e4;
      if (ocupado >= menos) continue;
      for (let x = caja.x0; x <= caja.x1 && ocupado < menos; x += 8)
        for (let y = caja.y0; y <= caja.y1; y += 8) if (!libre(p.x + x, p.y + y) || !vaca(p.x + x, p.y + y)) ocupado += 20;
      for (const q of yuyos) if (q.x > p.x + caja.x0 - 8 && q.x < p.x + caja.x1 + 8 && q.y > p.y + caja.y0 && q.y < p.y + caja.y1 + 24) ocupado++;
      if (!ocupado) return p;
      if (ocupado < menos) { menos = ocupado; mejor = p; }
    }
  return mejor;
}

// ---------- Quién la ofrece y cuándo ----------
type Quien = { lugar: string; clases: readonly ClaseFaena[]; pos: Punto; junto: Punto; detesta: boolean; vecino: QuienVecino | null };
function quienEs(m: Mundo, quien: string): Quien | null {
  if (quien === 'puestero' || quien === 'chacarera' || quien === 'chacarero') {
    const v = m.vecinos.find((q) => q.quien === quien);
    if (!v?.presente) return null;
    const puesto = quien === 'puestero';
    return { lugar: puesto ? 'puesto' : 'chacra', clases: puesto ? ['yerra', 'esquila'] : ['trigo', 'tambo'], pos: v.pos, junto: PUESTOS[quien], detesta: m.trato[quien] <= TRATO.niega, vecino: quien };
  }
  const g = m.gente.find((q) => q.quien === quien);
  if (!g || (g.oficio !== 'estanciera' && g.oficio !== 'puestero' && g.oficio !== 'vecino')) return null;
  const s = elSitio(g.sitio);
  if (s?.clase !== 'estancia') return null;
  return { lugar: s.id, clases: ['yerra', 'esquila'], pos: g.pos, junto: s.pos, detesta: (m.renombre[s.id] ?? 0) <= RENOMBRE.niega, vecino: null };
}

/** El mismo número mientras dura una temporada: el día para el tambo; para las otras, el año y la tanda. */
function temporada(clase: ClaseFaena, minuto: number): number {
  if (clase === 'tambo') return Math.floor(minuto / MINUTOS_DIA);
  const { anio, mes } = fechaDe(minuto);
  // El trigo de diciembre es el mismo que el de enero siguiente; la yerra tiene dos tandas.
  return (clase === 'trigo' && mes === 11 ? anio + 1 : anio) * 2 + (clase === 'yerra' && mes >= 6 ? 1 : 0);
}
const clave = (lugar: string, clase: ClaseFaena): string => `${lugar}/${clase}`;
const enHora = (m: Mundo, clase: ClaseFaena): boolean => {
  const { hora } = fecha(m);
  return hora >= CALENDARIO[clase].desde && hora < CALENDARIO[clase].hasta;
};

function motivoDe(m: Mundo, q: Quien, clase: ClaseFaena): string {
  const c = CALENDARIO[clase];
  if (m.muerte) return 'Ya no.';
  if (m.faena) return 'Ya estás en una faena. De a una, que no sos pulpo.';
  if (dist(q.pos, m.jugador.pos) > RADIO.trato) return 'Arrimate, que a los gritos no se trabaja.';
  if (q.detesta) return turna(m, clase, ['«Con vos no. Ni regalado.»', '«Con vos no me arreglo. Lo hago yo, con esta cintura.»']);
  if (!c.meses.includes(fecha(m).mes)) return c.cuando;
  if (!enHora(m, clase)) return clase === 'tambo' ? 'Se ordeña de 4 a 8 de la mañana. Las vacas madrugan.' : `Se trabaja de ${c.desde} a ${c.hasta}. Volvé a horario.`;
  const hecha = m.faenas[clave(q.lugar, clase)];
  if (hecha !== undefined && temporada(clase, hecha) === temporada(clase, m.minuto)) return clase === 'tambo' ? 'Las vacas ya se ordeñaron hoy.' : 'Acá ya se hizo. Hasta la próxima temporada.';
  if (clase === 'yerra' && !m.jugador.bolsa.some((b) => b.articulo === 'lazo')) return turna(m, clase, ['«¿Y con qué vas a enlazar, con las manos?»', '«¿Y el lazo? No me digas que lo dejaste en tu casa.»']);
  return '';
}

/** Las que ofrece hoy esa persona: un vecino o 'idDelSitio:n'. motivo vacío: se puede sumar. */
export function ofertas(m: Mundo, quien: string): { clase: ClaseFaena; motivo: string }[] {
  const q = quienEs(m, quien);
  return q ? q.clases.map((clase) => ({ clase, motivo: motivoDe(m, q, clase) })) : [];
}

const LLAMADO: Record<ClaseFaena, string> = {
  yerra: '«Agarrá el lazo. Los terneros no se marcan solos.»',
  trigo: '«El trigo está de punto. La espalda es tuya.»',
  esquila: '«Cuatro ovejas. Que salgan enteras, en lo posible.»',
  tambo: '«Arrimá el ternero primero, o la vaca no te da ni la hora.»',
};

function empezar(m: Mundo, clase: ClaseFaena, quien: string): boolean {
  const q = quienEs(m, quien);
  if (!q || !q.clases.includes(clase)) return false;
  const motivo = motivoDe(m, q, clase);
  if (motivo) { cartel(m, motivo); return false; }
  if (montado(m)) bajarse(m);
  const r = reglas(clase);
  const pos = claro(m, q.junto, r.caja);
  m.faena = { clase, lugar: q.lugar, pos, paso: r.pasos[0]!, avance: 0, hechos: 0, total: r.total, aciertos: 0, golpes: 0, fuerza: 0, desde: m.minuto, bestias: r.armar(pos) };
  m.faenas[clave(q.lugar, clase)] = m.minuto;
  const claves = Object.keys(m.faenas);
  if (claves.length > FAENAS_COMUN.tope) delete m.faenas[claves.reduce((a, b) => (m.faenas[b]! < m.faenas[a]! ? b : a))];
  cartel(m, LLAMADO[clase]);
  return true;
}

// ---------- Cobrar ----------
function entregar(m: Mundo, articulo: Articulo, cantidad: number): void {
  if (cantidad <= 0) return;
  const falta = [{ articulo, cantidad, nacio: Math.floor(m.minuto), calidad: 1 }];
  const van = traspasar(falta, falta[0]!, m.jugador.bolsa, TOPES.peso, lugaresBolsa(m));
  if (van) avisar(m, { tipo: 'consiguio', articulo, cantidad: van });
  if (falta.length && dejarEn(m, m.jugador.pos, falta, 0)) cartel(m, 'No te entra todo: quedó en el suelo.');
}

const NOMBRES: Record<ClaseFaena, string> = { yerra: 'la yerra', trigo: 'el trigo', esquila: 'la esquila', tambo: 'el tambo' };
function famaDe(m: Mundo, lugar: string, cuanto: number): void {
  if (lugar === 'puesto') recordar(m, 'puestero', 'faena', cuanto);
  else if (lugar === 'chacra') {
    recordar(m, 'chacarera', 'faena', cuanto);
    anotar(m, 'chacarero', 'faena', cuanto);
  } else {
    const v = limitar((m.renombre[lugar] ?? 0) + cuanto, -100, 100);
    if (!v) delete m.renombre[lugar];
    else if (lugar in m.renombre || Object.keys(m.renombre).length < TOPES.sitios) m.renombre[lugar] = v;
  }
}

/** Se cierra la faena, entera o a medias: se paga lo hecho. */
function terminar(m: Mundo): void {
  const f = m.faena!;
  m.faena = null;
  const hecho = limitar((f.hechos + f.avance) / f.total, 0, 1);
  const entera = f.hechos >= f.total;
  const rinde = hecho * (0.3 + 0.7 * f.aciertos);
  const c = m.jugador.cuerpo;
  c.sueno = Math.max(0, c.sueno - FAENAS_COMUN.sueno * hecho);
  c.agua = Math.max(0, c.agua - FAENAS_COMUN.agua * hecho);
  const paga: Partial<Record<Articulo | 'plata', number>> = PAGA[f.clase];
  for (const [que, max] of Object.entries(paga) as [Articulo | 'plata', number][]) {
    // El queso sale solo de un tambo bien llevado.
    if (que === 'queso' && f.aciertos < FAENAS_COMUN.buena) continue;
    const cuanto = Math.round(max * rinde);
    if (que === 'plata') m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + cuanto);
    else entregar(m, que, cuanto);
  }
  // Trabajar para otro vale como papel por un tiempo.
  if (hecho >= 0.5) darConchabo(m, CONCHABO.faena, NOMBRES[f.clase]);
  const bien = entera && f.aciertos >= FAENAS_COMUN.buena;
  const floja = entera && f.aciertos < FAENAS_COMUN.floja;
  if (bien) famaDe(m, f.lugar, FAENAS_COMUN.bien);
  else if (floja) famaDe(m, f.lugar, FAENAS_COMUN.mal);
  else if (entera) famaDe(m, f.lugar, FAENAS_COMUN.bien / 2);
  else famaDe(m, f.lugar, FAENAS_COMUN.cortada);
  const plata = Math.round((paga.plata ?? 0) * rinde);
  const cobro = plata ? ` Te pagan ${plata} ${plata === 1 ? 'real' : 'reales'}.` : '';
  cartel(m, (!entera ? 'Quedó por la mitad.' : bien ? turna(m, f.clase, ['«Así da gusto. Volvé cuando quieras.»', '«Buen trabajo. No lo digo dos veces por día.»', '«¿Quién te enseñó? Traelo también.»']) : floja ? turna(m, f.clase, ['«Muy voluntarioso. Lástima las manos.»', '«Gracias por venir. Mañana lo arreglo yo.»']) : turna(m, f.clase, ['«Pasable. He visto peores, pocos.»', '«Hecho está. Lindo, no.»'])) + cobro);
  apuntar(m, `${entera ? (bien ? 'Hiciste bien' : 'Terminaste') : 'Dejaste a medias'} ${NOMBRES[f.clase]}.`);
}

// ---------- Las entradas ----------
export function accionFaena(m: Mundo): AccionPosible | null {
  const f = m.faena;
  if (!f || dist(m.jugador.pos, f.pos) > FAENAS_COMUN.mano) return null;
  let g = reglas(f.clase).accion(m, f);
  const dx = f.pos.x - m.jugador.pos.x;
  const dy = f.pos.y - m.jugador.pos.y;
  if (g && Math.hypot(dx, dy) > FAENAS_COMUN.lugar) g = { rotulo: `La faena es para el ${Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'este' : 'oeste') : dy > 0 ? 'sur' : 'norte'}`, avance: g.avance };
  return g && { tipo: 'faena', rotulo: g.rotulo, avance: limitar(g.avance, 0, 1), pulso: g.pulso === undefined ? null : limitar(g.pulso, 0, 1), franja: [g.franja?.[0] ?? 0, g.franja?.[1] ?? 1] };
}
/** Un cuadro con la acción de la faena a mano. nueva: el botón se acaba de apretar. true: las manos ocupadas, no se anda. */
export function faenar(m: Mundo, orden: Orden, nueva: boolean, dt: number): boolean {
  const f = m.faena;
  return f ? reglas(f.clase).faenar(m, f, orden, nueva, dt) : false;
}
/** Cada cuadro: los animales y el viento. */
export function moverFaenas(m: Mundo, dt: number): void {
  const f = m.faena;
  if (!f) return;
  if (dist(m.jugador.pos, f.pos) > FAENAS_COMUN.lejos) { cartel(m, 'Te fuiste. Siguieron sin vos.'); terminar(m); return; }
  reglas(f.clase).mover(m, f, dt);
}
/** Con el reloj: la que quedó fuera de hora se corta. */
export function correrFaenas(m: Mundo, _antes: number): void {
  const f = m.faena;
  if (!f || (enHora(m, f.clase) && m.minuto - f.desde < MINUTOS_DIA / 2)) return;
  cartel(m, f.clase === 'tambo' ? 'Ya es de día: las vacas se fueron al campo.' : 'Se hizo la hora. Se levanta todo.');
  terminar(m);
}
/** null: ese pedido no es de acá. */
export function pedidoFaenas(m: Mundo, p: Pedido): boolean | null {
  if (p.tipo === 'sumarseFaena') return typeof p.quien === 'string' && empezar(m, p.clase, p.quien);
  if (p.tipo !== 'dejarFaena') return null;
  if (!m.faena) return false;
  terminar(m);
  return true;
}
/** Lo que hay que dibujar de la faena en curso, además de los animales. x, y: punto de apoyo (abajo al centro). */
export function puestosDe(m: Mundo): Puesto[] {
  const f = m.faena;
  return f ? reglas(f.clase).puestos(f) : [];
}
export function heredarFaenas(m: Mundo): void { Object.assign(m, faenasNuevas()); }

const entre = (v: unknown, a: number, b: number): v is number => typeof v === 'number' && v >= a && v <= b;
function lugarValido(lugar: unknown, clase: ClaseFaena): lugar is string {
  const delCampo = clase === 'yerra' || clase === 'esquila';
  if (lugar === 'puesto') return delCampo;
  if (lugar === 'chacra') return !delCampo;
  return delCampo && typeof lugar === 'string' && elSitio(lugar)?.clase === 'estancia';
}
/** Entera y sana, o nada. */
function leerFaena(d: unknown, m: Mundo): Faena | null {
  const clase = propio(d, 'clase') as ClaseFaena;
  if (!FAENAS.includes(clase)) return null;
  const r = reglas(clase);
  const lugar = propio(d, 'lugar');
  const pos = coordenada(propio(d, 'pos'));
  const [paso, avance, hechos, total, aciertos, golpes, fuerza, desde, datos] = ['paso', 'avance', 'hechos', 'total', 'aciertos', 'golpes', 'fuerza', 'desde', 'bestias'].map((k) => propio(d, k));
  if (!lugarValido(lugar, clase) || !pos || !r.pasos.includes(paso as string) || !entre(avance, 0, 1) || total !== r.total || !entre(hechos, 0, r.total - 1) || !Number.isInteger(hechos)
    || !entre(aciertos, 0, 1) || !entre(golpes, 0, 9999) || !Number.isInteger(golpes) || !entre(fuerza, 0, 1) || !entre(desde, 0, m.minuto)
    || !Array.isArray(datos) || datos.length !== r.bestias.length) return null;
  const bestias: Bestia[] = [];
  for (let i = 0; i < datos.length; i++) {
    const b: unknown = datos[i];
    const p = coordenada(propio(b, 'pos'));
    const espejo = propio(b, 'espejo');
    const anda = propio(b, 'paso');
    const estado = propio(b, 'estado');
    if (propio(b, 'clase') !== r.bestias[i] || !p || dist(p, pos) > FAENAS_COMUN.mano || typeof espejo !== 'boolean'
      || (anda !== 0 && anda !== 1 && anda !== 2) || (estado !== 'suelta' && estado !== 'sujeta' && estado !== 'lista')) return null;
    bestias.push({ clase: r.bestias[i]!, pos: p, espejo, paso: anda, estado });
  }
  return { clase, lugar, pos, paso: paso as string, avance, hechos, total: r.total, aciertos, golpes, fuerza, desde, bestias };
}
export function validarFaenas(dato: unknown, m: Mundo): void {
  m.faena = leerFaena(propio(dato, 'faena'), m);
  m.faenas = {};
  const d = propio(dato, 'faenas');
  if (typeof d !== 'object' || d === null || Array.isArray(d)) return;
  let van = 0;
  for (const k of Object.keys(d).slice(0, FAENAS_COMUN.tope * 2)) {
    if (van >= FAENAS_COMUN.tope || k.length > FAENAS_COMUN.clave) continue;
    const [lugar, clase, sobra] = k.split('/');
    const v = propio(d, k);
    if (sobra !== undefined || !FAENAS.includes(clase as ClaseFaena) || !lugarValido(lugar, clase as ClaseFaena) || !entre(v, 0, m.minuto)) continue;
    m.faenas[k] = v;
    van++;
  }
}
