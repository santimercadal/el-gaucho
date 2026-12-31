/** La conga: siete cartas, se levanta, se tira y se corta. Puro: todo el estado es JSON plano, con la semilla adentro. */
import { entero, lista, propio } from './guardado.ts';
import { COMODINES, esComodin, esNaipe, lugarDe, mezclar, paloDe, tirar, type Naipe } from './naipes.ts';
import type { JugadaConga, SucesoConga } from './tipos-juegos.ts';

/** Turnos por silla antes de cerrar la mano sin que nadie corte: así ninguna mano es eterna. */
export const TOPE_TURNOS = 40;
export const CORTE = 5;
/** Lo que cuesta quedarse con un comodín suelto. [a confirmar] */
export const COMODIN_SUELTO = 25;
/** Lo que cambia de un boliche a otro. */
export type ReglasConga = { hasta: 50 | 100; /** Con cuánto suelto se puede cortar. */ corte: 0 | 5; /** 0: una partida guardada de antes. */ comodines: 0 | 1 | 2 };
/** Las reglas de cada mesa, siempre las mismas para el mismo lugar. */
export function reglasConga(lugar: string): ReglasConga {
  if (lugar === 'pago') return { hasta: 100, corte: CORTE, comodines: 1 };
  let n = 0;
  for (const l of lugar) n = (n * 31 + l.charCodeAt(0)) >>> 0;
  return { hasta: n & 1 ? 50 : 100, corte: n % 3 ? CORTE : 0, comodines: n & 4 ? 2 : 1 };
}
const baraja = (comodines: number): Naipe[] => [...Array.from({ length: 40 }, (_, i) => i), ...COMODINES.slice(0, comodines)];
const FASES = ['levantar', 'tirar', 'reenganche', 'muestra', 'termino'] as const;

export type Conga = ReglasConga & {
  sillas: 2 | 3 | 4; semilla: number;
  mano: number; /** Quién abre la mano. */ empieza: number; turno: number; /** Cartas tiradas en la mano. */ turnos: number;
  fase: (typeof FASES)[number];
  manos: Naipe[][]; mazo: Naipe[]; /** La última es la de arriba. */ pozo: Naipe[];
  /** La que el del turno sacó del pozo y no puede devolver, o -1. */ tomada: number;
  puntos: number[]; afuera: boolean[]; enganchado: boolean[]; /** Los que tienen que decir si se reenganchan. */ pendientes: number[];
  /** A la vista de todos: lo que cada uno sacó del pozo y todavía tiene, y lo que tiró en la mano. */
  levantadas: Naipe[][]; tiradas: Naipe[][];
  gana: number;
};

/** Del 1 al 7, su número; el 10 vale 8, el 11 vale 9 y el 12 vale 10. */
export const valorDe = (n: Naipe): number => (esComodin(n) ? COMODIN_SUELTO : lugarDe(n) + 1);

/** Un juego en el orden en que se lee: el comodín, en el hueco que tapa. */
function enOrden(juego: Naipe[]): Naipe[] {
  const van = juego.filter((c) => !esComodin(c)).sort((a, b) => a - b);
  const comodin = juego.find(esComodin);
  if (comodin === undefined) return van;
  if (lugarDe(van[0]!) === lugarDe(van[1]!)) return [...van, comodin];
  const hueco = van.findIndex((c, i) => i > 0 && c !== van[i - 1]! + 1);
  const donde = hueco > 0 ? hueco : lugarDe(van.at(-1)!) < 9 ? van.length : 0;
  return [...van.slice(0, donde), comodin, ...van.slice(donde)];
}

const cuantas = (bits: number): number => { let n = 0; for (let x = bits; x; x &= x - 1) n++; return n; };
/** La mejor forma de ligar hasta 8 cartas sin repetir: la que deja menos puntos sueltos. */
export function mejorJuego(cartas: readonly Naipe[]): { juegos: Naipe[][]; sueltas: Naipe[]; suma: number } {
  const n = cartas.length;
  const juegos: number[] = [];
  const numeros = new Array<number>(10).fill(0);
  const lugares = new Array<number>(40).fill(0);
  const comodines: number[] = [];
  cartas.forEach((c, i) => { if (esComodin(c)) { comodines.push(1 << i); return; } numeros[lugarDe(c)]! |= 1 << i; lugares[c] = 1 << i; });
  for (const m of numeros) {
    const van = cuantas(m);
    // El comodín hace de tercera o de cuarta; con tres de cuatro naturales, de cualquiera de ellas.
    for (const k of van > 1 ? comodines : []) {
      for (let x = m; x; x = (x - 1) & m) { const c = cuantas(x); if (c === 2 || c === 3) juegos.push(x | k); }
    }
    if (van < 3) continue;
    juegos.push(m);
    if (van === 4) for (let x = m; x; x &= x - 1) juegos.push(m & ~(x & -x));
  }
  for (const c of cartas) {
    if (esComodin(c)) continue;
    let m = lugares[c]!;
    for (let k = 1; lugarDe(c) + k < 10; k++) {
      const bit = lugares[c + k]!;
      if (!bit) break;
      m |= bit;
      if (k >= 2) juegos.push(m);
    }
  }
  // Escaleras con el comodín en el medio o en una punta.
  if (comodines.length) for (let palo = 0; palo < 40; palo += 10) for (let a = 0; a < 8; a++) {
    let m = 0;
    let huecos = 0;
    for (let b = a; b < 10; b++) {
      const bit = lugares[palo + b]!;
      if (!bit && ++huecos > 1) break;
      m |= bit;
      if (b - a < 2) continue;
      // Si están todas, el comodín puede reemplazar a cualquiera, que así sirve para otro juego.
      for (const k of comodines) {
        if (huecos) juegos.push(m | k);
        else for (let x = m; x; x &= x - 1) juegos.push((m & ~(x & -x)) | k);
      }
    }
  }
  const resto = new Array<number>(1 << n).fill(0);
  const uso = new Array<number>(1 << n).fill(0);
  for (let m = 1; m < 1 << n; m++) {
    const bajo = m & -m;
    let mejor = resto[m ^ bajo]! + valorDe(cartas[31 - Math.clz32(bajo)]!);
    for (const j of juegos) {
      if (j & bajo && (j & m) === j && resto[m ^ j]! < mejor) { mejor = resto[m ^ j]!; uso[m] = j; }
    }
    resto[m] = mejor;
  }
  const sale: { juegos: Naipe[][]; sueltas: Naipe[]; suma: number } = { juegos: [], sueltas: [], suma: resto[(1 << n) - 1]! };
  for (let m = (1 << n) - 1; m;) {
    const j = uso[m]!;
    if (j) {
      sale.juegos.push(enOrden(cartas.filter((_, i) => j & (1 << i))));
      m ^= j;
    } else {
      sale.sueltas.push(cartas[31 - Math.clz32(m & -m)]!);
      m &= m - 1;
    }
  }
  return sale;
}

/** Escalera de siete del mismo palo, sin comodín: gana la partida. */
export const esConga = (cartas: readonly Naipe[]): boolean =>
  cartas.length === 7 && !cartas.some(esComodin) && cartas.every((c) => paloDe(c) === paloDe(cartas[0]!)) && Math.max(...cartas) - Math.min(...cartas) === 6;

const activas = (c: Conga): number[] => c.puntos.map((_, s) => s).filter((s) => !c.afuera[s]);
const siguiente = (c: Conga, s: number): number => {
  for (let k = 1; k < c.sillas; k++) if (!c.afuera[(s + k) % c.sillas]) return (s + k) % c.sillas;
  return s;
};

function repartir(c: Conga): void {
  const [mazo, semilla] = mezclar(c.semilla, baraja(c.comodines));
  c.semilla = semilla;
  c.manos = c.afuera.map((fuera) => (fuera ? [] : mazo.splice(0, 7)));
  c.pozo = mazo.splice(0, 1);
  c.mazo = mazo;
  c.levantadas = c.afuera.map(() => []);
  c.tiradas = c.afuera.map(() => []);
  c.mano++;
  c.turno = c.empieza;
  c.turnos = 0;
  c.tomada = -1;
  c.fase = 'levantar';
}

export function congaNueva(o: { sillas: 2 | 3 | 4; semilla: number } & Partial<ReglasConga>): Conga {
  const [r, semilla] = tirar(o.semilla >>> 0);
  const nada = (): number[] => new Array<number>(o.sillas).fill(0);
  const no = (): boolean[] => new Array<boolean>(o.sillas).fill(false);
  const c: Conga = {
    sillas: o.sillas, hasta: o.hasta ?? 100, corte: o.corte ?? CORTE, comodines: o.comodines ?? 1, semilla, mano: 0, empieza: Math.floor(r * o.sillas), turno: 0, turnos: 0, fase: 'levantar',
    manos: [], mazo: [], pozo: [], tomada: -1, puntos: nada(), afuera: no(), enganchado: no(), pendientes: [], levantadas: [], tiradas: [], gana: -1,
  };
  repartir(c);
  return c;
}

/** La silla que tiene que hacer algo, o -1 si terminó. Después de cada mano, quien juega da la que sigue. */
export const aQuienConga = (c: Conga): number =>
  c.fase === 'termino' ? -1 : c.fase === 'muestra' ? 0 : c.fase === 'reenganche' ? c.pendientes[0]! : c.turno;

export function jugadasDeConga(c: Conga, silla: number): JugadaConga[] {
  if (silla < 0 || silla !== aQuienConga(c)) return [];
  if (c.fase === 'muestra') return [{ tipo: 'seguir' }];
  if (c.fase === 'reenganche') return [{ tipo: 'reenganchar', quiere: true }, { tipo: 'reenganchar', quiere: false }];
  if (c.fase === 'levantar') return c.pozo.length ? [{ tipo: 'levantar', de: 'mazo' }, { tipo: 'levantar', de: 'pozo' }] : [{ tipo: 'levantar', de: 'mazo' }];
  const mano = c.manos[silla]!;
  const sale: JugadaConga[] = [];
  for (const naipe of mano) {
    if (naipe === c.tomada) continue;
    sale.push({ tipo: 'tirar', naipe });
    if (mejorJuego(mano.filter((x) => x !== naipe)).suma <= c.corte) sale.push({ tipo: 'cortar', naipe });
  }
  return sale;
}

const igual = (a: JugadaConga, b: JugadaConga): boolean =>
  a.tipo === b.tipo && ['de', 'naipe', 'quiere'].every((k) => propio(a, k) === propio(b, k));

function terminar(c: Conga, gana: number, sucesos: SucesoConga[]): void {
  c.fase = 'termino';
  c.gana = gana;
  c.pendientes = [];
  sucesos.push({ tipo: 'termino', gana });
}

function echar(c: Conga, s: number, sucesos: SucesoConga[]): void {
  c.afuera[s] = true;
  sucesos.push({ tipo: 'afuera', silla: s });
}

/** Ya contada la mano: faltan reenganches, quedó uno solo, o se sigue. */
function resolver(c: Conga, sucesos: SucesoConga[]): void {
  const quedan = activas(c);
  if (c.pendientes.length) c.fase = 'reenganche';
  else if (quedan.length === 1) terminar(c, quedan[0]!, sucesos);
  else c.fase = 'muestra';
}

/** Todos suman lo suelto. `corto` es -1 si la mano se cerró por el tope de turnos. */
function contar(c: Conga, corto: number, sucesos: SucesoConga[]): void {
  sucesos.push({ tipo: 'muestran', cartas: c.manos.map((m) => [...m]) });
  for (const s of activas(c)) {
    const { suma } = mejorJuego(c.manos[s]!);
    const antes = c.puntos[s]!;
    c.puntos[s] = Math.max(0, antes + (s === corto && !suma ? -10 : suma));
    sucesos.push({ tipo: 'suma', silla: s, puntos: c.puntos[s]! - antes });
  }
  const pasados = activas(c).filter((s) => c.puntos[s]! >= c.hasta);
  if (pasados.length === activas(c).length) {
    // Se pasaron todos juntos: gana el de menos puntos, y en el empate el que cortó.
    const menos = Math.min(...pasados.map((s) => c.puntos[s]!));
    const gana = pasados.includes(corto) && c.puntos[corto] === menos ? corto : pasados.find((s) => c.puntos[s] === menos)!;
    for (const s of pasados) if (s !== gana) echar(c, s, sucesos);
    terminar(c, gana, sucesos);
    return;
  }
  for (const s of pasados) {
    if (c.enganchado[s]) echar(c, s, sucesos);
    else c.pendientes.push(s);
  }
  resolver(c, sucesos);
}

export function jugarConga(c: Conga, silla: number, jugada: JugadaConga): SucesoConga[] {
  const j = jugadasDeConga(c, silla).find((x) => igual(x, jugada));
  const sucesos: SucesoConga[] = [];
  if (!j) return sucesos;
  if (j.tipo === 'seguir') {
    c.empieza = siguiente(c, c.empieza);
    repartir(c);
    sucesos.push({ tipo: 'reparte', mano: c.mano });
  } else if (j.tipo === 'reenganchar') {
    c.pendientes.shift();
    if (j.quiere) {
      const con = Math.max(...activas(c).map((s) => c.puntos[s]!).filter((p) => p < c.hasta));
      c.puntos[silla] = con;
      c.enganchado[silla] = true;
      sucesos.push({ tipo: 'reengancha', silla, con });
    } else echar(c, silla, sucesos);
    resolver(c, sucesos);
  } else if (j.tipo === 'levantar') {
    let n: Naipe;
    if (j.de === 'mazo') {
      if (!c.mazo.length) {
        const arriba = c.pozo.pop()!;
        [c.mazo, c.semilla] = mezclar(c.semilla, c.pozo);
        c.pozo = [arriba];
      }
      n = c.mazo.shift()!;
      c.tomada = -1;
    } else {
      n = c.pozo.pop()!;
      c.tomada = n;
      c.levantadas[silla]!.push(n);
    }
    c.manos[silla]!.push(n);
    c.fase = 'tirar';
    sucesos.push({ tipo: 'levanta', silla, de: j.de });
  } else {
    const mano = c.manos[silla]!.filter((x) => x !== j.naipe);
    c.manos[silla] = mano;
    c.levantadas[silla] = c.levantadas[silla]!.filter((x) => x !== j.naipe);
    c.pozo.push(j.naipe);
    c.tomada = -1;
    c.turnos++;
    if (j.tipo === 'cortar') {
      const conga = esConga(mano);
      sucesos.push({ tipo: 'corta', silla, conga });
      if (conga) {
        sucesos.push({ tipo: 'muestran', cartas: c.manos.map((m) => [...m]) });
        terminar(c, silla, sucesos);
      } else contar(c, silla, sucesos);
    } else {
      c.tiradas[silla]!.push(j.naipe);
      sucesos.push({ tipo: 'tira', silla, naipe: j.naipe });
      if (c.turnos >= TOPE_TURNOS * activas(c).length) contar(c, -1, sucesos);
      else {
        c.turno = siguiente(c, silla);
        c.fase = 'levantar';
      }
    }
  }
  return sucesos;
}

/** Entera y coherente, o nada: no se arregla lo que viene roto. */
export function validarConga(dato: unknown): Conga | null {
  const de = (k: string): unknown => propio(dato, k);
  const num = (k: string, a: number, b: number): number => entero(de(k), a, b, NaN);
  const sillas = num('sillas', 2, 4) as 2 | 3 | 4;
  const fase = de('fase') as Conga['fase'];
  const hasta = de('hasta') as Conga['hasta'];
  // Las partidas de antes no traían estas dos: se terminan de jugar como empezaron.
  const corte = (de('corte') === undefined ? CORTE : de('corte')) as Conga['corte'];
  const comodines = (de('comodines') === undefined ? 0 : de('comodines')) as Conga['comodines'];
  if (Number.isNaN(sillas) || (hasta !== 50 && hasta !== 100) || (corte !== 0 && corte !== CORTE) || ![0, 1, 2].includes(comodines) || !FASES.includes(fase)) return null;
  const mias = COMODINES.slice(0, comodines);
  const total = 40 + comodines;
  const esCarta = (v: unknown): boolean => esNaipe(v) || mias.includes(v as Naipe);
  const naipes = (v: unknown, tope = total): Naipe[] | null => {
    const l = lista(v, tope + 1);
    return Array.isArray(v) && l.length <= tope && l.every(esCarta) ? (l as Naipe[]) : null;
  };
  const porSilla = <T>(k: string, leer: (v: unknown) => T | null): T[] | null => {
    const l = lista(de(k), sillas + 1);
    if (l.length !== sillas) return null;
    const sale = l.map(leer);
    return sale.includes(null) ? null : (sale as T[]);
  };
  const siNo = (v: unknown): boolean | null => (typeof v === 'boolean' ? v : null);
  const manos = porSilla('manos', (v) => naipes(v, 8));
  const levantadas = porSilla('levantadas', (v) => naipes(v, 8));
  const tiradas = porSilla('tiradas', (v) => naipes(v, TOPE_TURNOS * 4));
  const puntos = porSilla('puntos', (v) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < 1000 ? (v as number) : null));
  const afuera = porSilla('afuera', siNo);
  const enganchado = porSilla('enganchado', siNo);
  const mazo = naipes(de('mazo'));
  const pozo = naipes(de('pozo'));
  const pendientes = de('pendientes') as number[];
  const semilla = num('semilla', 0, 0xffffffff);
  const mano = num('mano', 1, 1e6);
  const empieza = num('empieza', 0, sillas - 1);
  const turno = num('turno', 0, sillas - 1);
  const turnos = num('turnos', 0, TOPE_TURNOS * sillas);
  const tomada = num('tomada', -1, COMODINES.at(-1)!);
  const gana = num('gana', -1, sillas - 1);
  if (!manos || !levantadas || !tiradas || !puntos || !afuera || !enganchado || !mazo || !pozo
    || [semilla, mano, empieza, turno, turnos, tomada, gana].some(Number.isNaN)) return null;
  const todas = [...mazo, ...pozo, ...manos.flat()];
  if (todas.length !== total || new Set(todas).size !== total) return null;
  const jugando = fase === 'levantar' || fase === 'tirar';
  const quedan = afuera.filter((x) => !x).length;
  if ((fase === 'termino') !== (gana >= 0) || (gana >= 0 && afuera[gana]) || (fase !== 'termino' && quedan < 2)) return null;
  if (!Array.isArray(pendientes) || pendientes.length > sillas) return null;
  if ((fase === 'reenganche') !== pendientes.length > 0 || new Set(pendientes).size !== pendientes.length
    || !pendientes.every((s) => Number.isInteger(s) && s >= 0 && s < sillas && !afuera[s] && !enganchado[s] && puntos[s]! >= hasta)) return null;
  if (fase === 'reenganche' && !puntos.some((p, s) => !afuera[s] && p < hasta)) return null;
  if (fase === 'muestra' && puntos.some((p, s) => !afuera[s] && p >= hasta)) return null;
  for (let s = 0; s < sillas; s++) {
    const van = manos[s]!.length;
    if (jugando) {
      if (van !== (afuera[s] ? 0 : fase === 'tirar' && s === turno ? 8 : 7) || (!afuera[s] && puntos[s]! >= hasta)) return null;
      if (!levantadas[s]!.every((n) => manos[s]!.includes(n))) return null;
    } else if (van !== 7 && !(van === 0 && afuera[s])) return null;
  }
  if (jugando && (afuera[turno] || turnos >= TOPE_TURNOS * quedan)) return null;
  if (tomada >= 0 && !(fase === 'tirar' && manos[turno]!.includes(tomada))) return null;
  return {
    sillas, hasta, corte, comodines, semilla, mano, empieza, turno, turnos, fase, manos, mazo, pozo, tomada,
    puntos, afuera, enganchado, pendientes: [...pendientes], levantadas, tiradas, gana,
  };
}
