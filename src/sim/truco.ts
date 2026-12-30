/**
 * El truco uruguayo: la mesa, los cantos y las cuentas. Reglas en docs/truco-uruguayo.md; contrato en docs/etapa-6.md.
 * El estado es JSON plano. Se guarda cómo arrancó la mano y lo que se fue jugando: validar es volver a jugarla.
 */
import { entero, lista, num, propio } from './guardado.ts';
import { mezclar, tirar, type Naipe } from './naipes.ts';
import type { CantoEnvido, CantoFlor, CantoTruco, JugadaTruco, OpcionesTruco, Sena, SucesoTruco } from './tipos-juegos.ts';
import { FUERZA_TRES, SENAS, florALaVista, florDe, fuerzaDe, opcionesDeTantos, pruebaDe, tantosDe } from './truco-tantos.ts';

export { florDe, tantosDe } from './truco-tantos.ts';

export type Equipo = 0 | 1;
type Canto = CantoTruco | CantoEnvido | CantoFlor;
/** Lo que se dice en la mesa. Se cuenta cuántas veces lo dijo cada uno, para no repetir la frase. */
export const SITUACIONES = [
  'truco', 'retruco', 'valeCuatro', 'envido', 'realEnvido', 'faltaEnvido', 'flor', 'conFlorEnvido', 'conFlorRealEnvido', 'contraflorAlResto',
  'quiero', 'noQuiero', 'sinFlor', 'tantos', 'sonBuenas', 'mazo', 'pesca', 'gana', 'pierde',
] as const;
export type Situacion = (typeof SITUACIONES)[number];
type Cobro = { equipo: Equipo; anoto: number; vale: number; de: 'mano' | 'tantos' | 'callada' | 'reclamo' };
/** Cómo estaba todo antes de repartir. */
type Inicio = { semilla: number; puntos: [number, number]; mano: number; numero: number; fama: number[]; veces: number[][] };

export type Truco = {
  sillas: 2 | 4 | 6; hasta: 30 | 40; cara: number;
  semilla: number; puntos: [number, number];
  /** Silla que es mano, y cuántas manos van. */ mano: number; numero: number;
  /** Por cuántas manos más se acuerdan de que mintió. */ fama: number[];
  /** Por silla y por SITUACIONES. */ veces: number[][];
  inicio: Inicio; /** Silla, jugada y la cara que había en ese momento: puede cambiar en medio de la mano. */ log: [number, JugadaTruco, number][];
  /** 'cuentas': terminó la mano, se ven las cartas y se puede reclamar. */ fase: 'juega' | 'cuentas' | 'terminado'; gana: Equipo | null;
  muestra: Naipe; /** Las tres de cada uno. Lo de los demás no se muestra: ver `vistaDe`. */ cartas: Naipe[][];
  /** Las que cada uno puso, en orden de vuelta. */ mesa: Naipe[][];
  abre: number; turno: number;
  /** Silla que ganó cada vuelta; null si fue parda. */ ganadas: (number | null)[];
  afuera: boolean[];
  /** nivel: lo querido (1 truco, 2 retruco, 3 vale cuatro). puede: el equipo que tiene el quiero. */
  truco: { nivel: number; puede: Equipo | null; pide: { de: number; a: number } | null };
  envido: { estado: 'no' | 'canto' | 'listo'; cantos: CantoEnvido[]; de: number; a: number };
  /** quien: el que la cantó, por equipo. faltan: a quiénes hay que preguntarles. */
  flor: { estado: 'no' | 'pregunta' | 'sube' | 'listo'; que: CantoFlor; antes: number; quien: (number | null)[]; faltan: number[]; de: number; a: number };
  tantos: { por: 'envido' | 'flor'; vale: number; faltan: number[]; dichos: { silla: number; dice: number | null }[]; gana: number | null } | null;
  /** Ya tuvo ocasión de cantar la flor. */ pudo: boolean[];
  /** Todo lo cantado, y cuántas cartas había jugado quien cantó. */ cantos: { silla: number; que: Canto; jugo: number }[];
  /** Al último canto de quien juega se le notó algo. A veces se nota sin que haya nada. */ tufo: boolean;
  senas: { silla: number; que: Sena; vieron: number[] }[];
  cobros: Cobro[]; /** Lo que quedó a la vista al terminar la mano. */ vistas: Naipe[][];
  /** Quién se llevó la mano y cuánto valía. */ gano: Equipo | null; vale: number;
  pescados: number[]; reclamo: boolean[]; /** Quiénes hablan al final, en orden. */ cola: number[];
};
/** Lo que se ve desde una silla. */
export type Vista = Omit<Truco, 'inicio' | 'log' | 'semilla'>;

const TRUCOS: readonly CantoTruco[] = ['truco', 'retruco', 'valeCuatro'];
const FLORES: readonly CantoFlor[] = ['flor', 'conFlorEnvido', 'conFlorRealEnvido', 'contraflorAlResto'];
const FAMA = 4, TOPE_LOG = 150, VUELTA_VECES = 840;
/** Con menos de esto, cantar envido es mentir. */
const ENVIDO_FLOJO = 24;

export const equipoDe = (silla: number): Equipo => (silla % 2) as Equipo;
const otro = (e: Equipo): Equipo => (1 - e) as Equipo;
const desde = (t: Vista, s: number): number[] => Array.from({ length: t.sillas }, (_, i) => (s + i) % t.sillas);
const jugo = (t: Vista, s: number): number => t.mesa[s]!.length;
/** El que sigue del otro equipo. */
const contrario = (t: Vista, s: number): number => desde(t, s).find((q) => equipoDe(q) !== equipoDe(s) && !t.afuera[q])!;

function repartir(t: Truco): void {
  const n = t.sillas;
  t.inicio = { semilla: t.semilla, puntos: [...t.puntos], mano: t.mano, numero: t.numero, fama: [...t.fama], veces: t.veces.map((v) => [...v]) };
  const [mazo, s] = mezclar(t.semilla);
  const cada = <T>(f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));
  Object.assign(t, {
    semilla: s, log: [], fase: 'juega', gana: null, muestra: mazo[n * 3]!,
    cartas: cada((i) => { const k = (i - t.mano + n) % n; return [mazo[k]!, mazo[k + n]!, mazo[k + n * 2]!]; }),
    mesa: cada(() => []), abre: t.mano, turno: t.mano, ganadas: [], afuera: cada(() => false),
    truco: { nivel: 0, puede: null, pide: null }, envido: { estado: 'no', cantos: [], de: 0, a: 0 },
    flor: { estado: 'no', que: 'flor', antes: 0, quien: [null, null], faltan: [], de: 0, a: 0 },
    tantos: null, pudo: cada(() => false), cantos: [], tufo: false, senas: [], cobros: [], vistas: cada(() => []),
    gano: null, vale: 0, pescados: [], reclamo: [false, false], cola: [],
  } satisfies Partial<Truco>);
}

export function trucoNuevo(o: OpcionesTruco): Truco {
  const [r, semilla] = tirar(o.semilla >>> 0);
  const t = {
    sillas: o.sillas, hasta: o.hasta, cara: num(o.cara, 0, 1, 0), semilla, puntos: [0, 0], mano: Math.floor(r * o.sillas), numero: 1,
    fama: Array.from({ length: o.sillas }, () => 0), veces: Array.from({ length: o.sillas }, () => SITUACIONES.map(() => 0)),
  } as unknown as Truco;
  repartir(t);
  return t;
}

/** La silla que tiene que hablar, o -1 si terminó. */
export function aQuien(t: Vista): number {
  if (t.fase === 'terminado') return -1;
  if (t.fase === 'cuentas') return t.cola[0]!;
  if (t.flor.estado === 'pregunta') return t.flor.faltan[0]!;
  if (t.flor.estado === 'sube') return t.flor.a;
  if (t.envido.estado === 'canto') return t.envido.a;
  if (t.tantos?.faltan.length) return t.tantos.faltan[0]!;
  return t.truco.pide?.a ?? t.turno;
}

/** Antes de su primera carta. Si el envido ya se cerró, solo quien no había tenido ocasión. */
function puedeFlor(t: Vista, s: number): boolean {
  if (t.fase !== 'juega' || t.flor.estado !== 'no' || t.afuera[s] || jugo(t, s) > 0) return false;
  return (t.envido.estado !== 'listo' && !t.tantos) || !t.pudo[s];
}
/** Antes de su primera carta, y antes de querer el truco: el envido está primero. */
const puedeEnvido = (t: Vista, s: number): boolean =>
  t.envido.estado === 'no' && t.flor.estado === 'no' && !t.tantos && t.truco.nivel === 0 && jugo(t, s) === 0;
/** Lo que todavía se le puede subir al envido. */
function suben(cantos: readonly CantoEnvido[]): CantoEnvido[] {
  if (cantos.includes('faltaEnvido')) return [];
  if (cantos.includes('realEnvido')) return ['faltaEnvido'];
  return cantos.length < 2 ? ['envido', 'realEnvido', 'faltaEnvido'] : ['realEnvido', 'faltaEnvido'];
}
/** Lo que se juega si se quiere y si no. */
export function valeEnvido(t: Vista, cantos: readonly CantoEnvido[] = t.envido.cantos): { si: number; no: number } {
  const suma = (l: readonly CantoEnvido[]): number => l.reduce((s, c) => s + (c === 'envido' ? 2 : 3), 0);
  const antes = suma(cantos.slice(0, -1));
  return { si: cantos.includes('faltaEnvido') ? t.hasta - Math.max(...t.puntos) : suma(cantos), no: antes || 1 };
}
export const valeFlor = (t: Vista, que: CantoFlor): number => ({ flor: 3, conFlorEnvido: 5, conFlorRealEnvido: 6, contraflorAlResto: t.hasta })[que];
/** Los que dijeron tantos en ese equipo y dejaron las cartas a la vista. */
const revisables = (t: Vista, e: Equipo): number[] => {
  if (!t.tantos) return [];
  const { dichos, gana } = t.tantos;
  const sillas = dichos.filter((d) => d.dice !== null && t.vistas[d.silla]!.length === 3).map((d) => d.silla);
  return [...new Set(gana === null ? sillas : [gana, ...sillas])].filter((s) => equipoDe(s) === e);
};
/** Los de ese equipo que contaron mal, según las cartas que se vieron. */
export const contaronMal = (t: Vista, e: Equipo): number[] => revisables(t, e).filter((s) => {
  if (t.vistas[s]!.length < 3) return false;
  const real = t.tantos!.por === 'flor' ? florDe(t.vistas[s]!, t.muestra) : tantosDe(t.vistas[s]!, t.muestra);
  const dice = t.tantos!.dichos.find((d) => d.silla === s)?.dice ?? null;
  return real === null || (dice !== null && dice !== real);
});

const canto = (que: Canto): JugadaTruco => ({ tipo: 'canto', que });
const QUIERO: JugadaTruco = { tipo: 'responder', quiere: true };
const NO_QUIERO: JugadaTruco = { tipo: 'responder', quiere: false };

/** Todo lo que esa silla puede hacer ahora. La flor se ofrece siempre que se pueda cantar, la tenga o no. */
export function jugadasDe(t: Vista, silla: number): JugadaTruco[] {
  if (t.fase === 'terminado' || !Number.isInteger(silla) || silla < 0 || silla >= t.sillas) return [];
  const es = aQuien(t) === silla;
  if (t.fase === 'cuentas') {
    if (!es) return [];
    const e = equipoDe(silla);
    return [...(!t.reclamo[e] && revisables(t, otro(e)).length ? [{ tipo: 'reclamar' } as const] : []), { tipo: 'seguir' }];
  }
  const senas: JugadaTruco[] = t.sillas > 2 && !t.afuera[silla] && !t.senas.some((s) => s.silla === silla) ? SENAS.map((que) => ({ tipo: 'sena', que })) : [];
  if (!es) return senas;
  if (t.flor.estado === 'pregunta') return [NO_QUIERO, ...FLORES.map(canto), ...senas];
  if (t.flor.estado === 'sube') return [QUIERO, NO_QUIERO, ...FLORES.slice(FLORES.indexOf(t.flor.que) + 1).map(canto), ...senas];
  const flor = puedeFlor(t, silla) ? [canto('flor')] : [];
  if (t.envido.estado === 'canto') return [QUIERO, NO_QUIERO, ...suben(t.envido.cantos).map(canto), ...flor, ...senas];
  if (t.tantos?.faltan.length) {
    const cuatro = opcionesDeTantos(t.cartas[silla]!, t.muestra, t.tantos.por, t.numero * 8 + silla).map((dice): JugadaTruco => ({ tipo: 'tantos', dice }));
    return [...cuatro, ...(t.tantos.dichos.length ? [{ tipo: 'sonBuenas' } as const] : []), ...flor, ...senas];
  }
  const envido = puedeEnvido(t, silla) ? suben([]).map(canto) : [];
  const { nivel, puede, pide } = t.truco;
  if (pide) return [QUIERO, NO_QUIERO, ...TRUCOS.slice(nivel + 1, nivel + 2).map(canto), ...envido, ...flor, ...senas];
  const sube = puede === null || puede === equipoDe(silla) ? TRUCOS.slice(nivel, nivel + 1).map(canto) : [];
  const cartas = t.cartas[silla]!.filter((n) => !t.mesa[silla]!.includes(n)).map((n): JugadaTruco => ({ tipo: 'carta', naipe: n }));
  return [...cartas, ...sube, ...envido, ...flor, ...senas, { tipo: 'mazo' }];
}
const misma = (a: JugadaTruco, b: unknown): boolean => (Object.keys(a) as (keyof JugadaTruco)[]).every((k) => a[k] === propio(b, k));

/** En qué situación se dice esa jugada, o null si se juega callado. */
export function situacion(t: Vista, silla: number, j: JugadaTruco): Situacion | null {
  switch (j.tipo) {
    case 'canto': return j.que;
    case 'responder': return j.quiere ? 'quiero' : t.flor.estado === 'pregunta' ? 'sinFlor' : 'noQuiero';
    case 'tantos': case 'sonBuenas': case 'mazo': return j.tipo;
    case 'reclamar': return 'pesca';
    case 'seguir': return t.pescados.some((s) => equipoDe(s) !== equipoDe(silla)) ? 'pesca' : t.gano === null ? null : t.gano === equipoDe(silla) ? 'gana' : 'pierde';
    default: return null;
  }
}

// --- Las cuentas ---

function anotar(t: Truco, equipo: Equipo, vale: number, por: Extract<SucesoTruco, { tipo: 'puntos' }>['por'], de: Cobro['de'], r: SucesoTruco[]): void {
  if (vale <= 0 || Math.max(...t.puntos) >= t.hasta) return;
  const anoto = Math.min(vale, t.hasta - t.puntos[equipo]);
  t.puntos[equipo] += anoto;
  t.cobros.push({ equipo, anoto, vale, de });
  r.push({ tipo: 'puntos', equipo, cuantos: anoto, por });
}
/** Se anotaron tantos: si alguien llegó, la mano se corta ahí. */
function cobrarTantos(t: Truco, silla: number, vale: number, por: 'envido' | 'flor', r: SucesoTruco[]): void {
  anotar(t, equipoDe(silla), vale, por, 'tantos', r);
  if (Math.max(...t.puntos) >= t.hasta) terminarMano(t, null, 'truco', r);
}
/** Cantó sin cartas, y ahora se ve. */
function mintio(t: Truco, c: Truco['cantos'][number], cartas: readonly Naipe[]): boolean {
  if ((FLORES as readonly Canto[]).includes(c.que)) return florDe(cartas, t.muestra) === null;
  if (!(TRUCOS as readonly Canto[]).includes(c.que)) return tantosDe(cartas, t.muestra) < ENVIDO_FLOJO;
  if (t.ganadas.slice(0, c.jugo).some((g) => g !== null && equipoDe(g) === equipoDe(c.silla))) return false;
  const quedaban = cartas.filter((n) => !t.mesa[c.silla]!.slice(0, c.jugo).includes(n));
  return quedaban.every((n) => fuerzaDe(n, t.muestra) < FUERZA_TRES);
}
function pescar(t: Truco, silla: number, r: SucesoTruco[]): void {
  t.fama[silla] = FAMA;
  if (t.pescados.includes(silla)) return;
  t.pescados.push(silla);
  r.push({ tipo: 'pescado', silla, que: 'mentira' });
}

/** Se ven las jugadas y las que prueban los tantos, se paga la flor callada y se anota la mano. */
function terminarMano(t: Truco, gana: Equipo | null, por: 'truco' | 'mazo', r: SucesoTruco[]): void {
  t.fase = 'cuentas';
  t.vale ||= t.truco.nivel + 1;
  t.truco.pide = null;
  const g = t.tantos?.gana ?? null;
  t.vistas = t.mesa.map((puestas, s) => {
    if (s !== g) return [...puestas];
    const cartas = t.cartas[s]!, dice = t.tantos!.dichos.find((d) => d.silla === s)?.dice;
    const prueba = t.tantos!.por === 'flor' || dice !== tantosDe(cartas, t.muestra) ? cartas : pruebaDe(cartas, t.muestra);
    return [...puestas, ...prueba.filter((n) => !puestas.includes(n))];
  });
  r.push({ tipo: 'muestran', cartas: t.vistas.map((c) => [...c]) });
  // Si además contó mal no se avisa: lo tiene que ver el otro, y reclamar.
  const callan = [...contaronMal(t, 0), ...contaronMal(t, 1)];
  for (const c of t.cantos) if (!callan.includes(c.silla) && t.vistas[c.silla]!.length === 3 && mintio(t, c, t.vistas[c.silla]!)) pescar(t, c.silla, r);

  const orden = [equipoDe(t.mano), otro(equipoDe(t.mano))] as const;
  const callada = [0, 1].map((e) => t.flor.quien[e] === null && t.vistas.some((v, s) => equipoDe(s) === e && t.pudo[s] && florALaVista(v, t.muestra)));
  for (const e of orden) if (callada[otro(e)]) anotar(t, e, 3, 'florCallada', 'callada', r);
  if (gana !== null && callada[0] !== callada[1]) gana = callada[0] ? 1 : 0;
  t.gano = gana;
  if (gana !== null) anotar(t, gana, t.vale, por, 'mano', r);
  // Primero habla uno de los rivales; quien juega cierra.
  t.cola = [1 + 2 * (t.numero % (t.sillas / 2)), 0];
}

/** Contar mal cuesta esos tantos y la mano. */
function reclamar(t: Truco, silla: number, r: SucesoTruco[]): void {
  const e = equipoDe(silla), malo = otro(e), culpables = contaronMal(t, malo);
  t.reclamo[e] = true;
  r.push({ tipo: 'reclama', silla, bien: culpables.length > 0 });
  if (!culpables.length) return;
  for (const s of culpables) pescar(t, s, r);
  const cambian = t.cobros.filter((c) => c.equipo === malo && (c.de === 'tantos' || c.de === 'mano'));
  t.cobros = t.cobros.filter((c) => !cambian.includes(c));
  const saca = cambian.reduce((s, c) => s + c.anoto, 0);
  if (saca) {
    t.puntos[malo] -= saca;
    r.push({ tipo: 'puntos', equipo: malo, cuantos: -saca, por: 'malContado' });
  }
  // Si la mano se cortó por los tantos, igual la pierde.
  const suma = cambian.reduce((s, c) => s + c.vale, 0) + (t.gano === null ? t.vale : 0);
  anotar(t, e, suma, 'malContado', 'reclamo', r);
  t.gano = e;
}

// --- Los tantos ---

function abrirTantos(t: Truco, por: 'envido' | 'flor', vale: number): void {
  const van = desde(t, t.mano).filter((s) => (por === 'envido' ? !t.afuera[s] : t.flor.quien.includes(s)));
  t.tantos = { por, vale, faltan: van, dichos: [], gana: null };
}
/** El que va ganando: el número más alto y, si empatan, el que está más cerca del mano. */
export function vaGanando(t: Vista): { silla: number; dice: number } | null {
  let r: { silla: number; dice: number } | null = null;
  for (const d of t.tantos?.dichos ?? []) if (d.dice !== null && (!r || d.dice > r.dice)) r = { silla: d.silla, dice: d.dice };
  return r;
}
function decir(t: Truco, silla: number, dice: number | null, r: SucesoTruco[]): void {
  const q = t.tantos!;
  q.dichos.push({ silla, dice });
  q.faltan.shift();
  r.push({ tipo: 'dice', silla, tantos: dice });
  const gana = vaGanando(t)!;
  // Si no queda ningún contrario por hablar, ya está.
  if (q.faltan.some((s) => equipoDe(s) !== equipoDe(gana.silla))) return;
  q.faltan = [];
  q.gana = gana.silla;
  if (q.por === 'envido') t.envido.estado = 'listo';
  cobrarTantos(t, gana.silla, q.vale, q.por, r);
}
/** Ganó la flor sin decir los tantos: igual la tiene que mostrar. */
function florSola(t: Truco, silla: number, vale: number, r: SucesoTruco[]): void {
  t.flor.estado = 'listo';
  t.tantos = { por: 'flor', vale, faltan: [], dichos: [], gana: silla };
  cobrarTantos(t, silla, vale, 'flor', r);
}

function cantarFlor(t: Truco, silla: number, que: CantoFlor, r: SucesoTruco[]): void {
  const f = t.flor, e = equipoDe(silla);
  if (f.estado === 'no') {
    // Con flor no hay envido: lo cantado queda en nada.
    t.tantos = null;
    if (t.envido.cantos.length) t.envido.estado = 'listo';
    f.quien[e] = silla;
    f.faltan = desde(t, silla).filter((s) => equipoDe(s) !== e && !t.afuera[s] && jugo(t, s) === 0);
    f.estado = 'pregunta';
    if (!f.faltan.length) florSola(t, silla, 3, r);
    return;
  }
  f.quien[e] = silla;
  f.faltan = [];
  if (que === 'flor') {
    f.estado = 'listo';
    abrirTantos(t, 'flor', 3);
    return;
  }
  f.antes = valeFlor(t, f.que);
  Object.assign(f, { estado: 'sube', que, de: silla, a: f.quien[otro(e)]! });
}

// --- Las vueltas ---

/** Quién se lleva la mano con esas vueltas, o null si falta jugar. */
export function ganaMano(vueltas: readonly (Equipo | null)[], mano: Equipo): Equipo | null {
  const [a, b, c] = vueltas;
  if (a === undefined || b === undefined) return null;
  if (a === null) return b ?? (c === undefined ? null : c ?? mano);
  if (b === null || b === a) return a;
  return c === undefined ? null : c ?? a;
}
/** Le toca al que falta, o se cierra la vuelta. */
function seguirVuelta(t: Truco, r: SucesoTruco[]): void {
  for (;;) {
    const v = t.ganadas.length, orden = desde(t, t.abre);
    const falta = orden.find((s) => !t.afuera[s] && jugo(t, s) <= v);
    if (falta !== undefined) { t.turno = falta; return; }
    let mejor = -1, gana: number | null = null;
    for (const s of orden) {
      const n = t.mesa[s]![v];
      if (n === undefined) continue;
      const f = fuerzaDe(n, t.muestra);
      if (f > mejor) [mejor, gana] = [f, s];
      else if (f === mejor && (gana === null || equipoDe(gana) !== equipoDe(s))) gana = null;
    }
    t.ganadas.push(gana);
    r.push({ tipo: 'vuelta', gana });
    const e = ganaMano(t.ganadas.map((g) => (g === null ? null : equipoDe(g))), equipoDe(t.mano));
    if (e !== null) return terminarMano(t, e, 'truco', r);
    t.abre = gana ?? t.mano;
  }
}

function cantar(t: Truco, silla: number, que: Canto, r: SucesoTruco[]): void {
  const c = { silla, que, jugo: jugo(t, silla) };
  t.cantos.push(c);
  r.push({ tipo: 'canta', silla, que });
  if (silla === 0) {
    let d: number;
    [d, t.semilla] = tirar(t.semilla);
    t.tufo = d < (mintio(t, c, t.cartas[0]!) ? 0.8 * (1 - 0.85 * t.cara) : 0.08);
  }
  if ((FLORES as readonly Canto[]).includes(que)) return cantarFlor(t, silla, que as CantoFlor, r);
  const nivel = (TRUCOS as readonly Canto[]).indexOf(que);
  if (nivel >= 0) {
    // Subir es querer lo anterior.
    const a = t.truco.pide?.de ?? contrario(t, silla);
    t.truco = { nivel, puede: null, pide: { de: silla, a } };
    return;
  }
  const a = t.envido.estado === 'canto' ? t.envido.de : t.truco.pide?.de ?? contrario(t, silla);
  t.envido = { estado: 'canto', cantos: [...t.envido.cantos, que as CantoEnvido], de: silla, a };
}
function responder(t: Truco, silla: number, quiere: boolean, r: SucesoTruco[]): void {
  r.push({ tipo: 'responde', silla, quiere });
  const f = t.flor;
  if (f.estado === 'pregunta') {
    f.faltan.shift();
    if (!f.faltan.length) florSola(t, f.quien[otro(equipoDe(silla))]!, 3, r);
  } else if (f.estado === 'sube') {
    if (!quiere) return florSola(t, f.de, f.antes, r);
    f.estado = 'listo';
    abrirTantos(t, 'flor', valeFlor(t, f.que));
  } else if (t.envido.estado === 'canto') {
    const { si, no } = valeEnvido(t);
    t.envido.estado = 'listo';
    if (quiere) abrirTantos(t, 'envido', si);
    else cobrarTantos(t, t.envido.de, no, 'envido', r);
  } else {
    const de = t.truco.pide!.de;
    if (quiere) t.truco = { nivel: t.truco.nivel + 1, puede: equipoDe(silla), pide: null };
    else { t.vale = t.truco.nivel + 1; terminarMano(t, equipoDe(de), 'truco', r); }
  }
}
function hacerSena(t: Truco, silla: number, que: Sena, r: SucesoTruco[]): void {
  const vieron: number[] = [];
  for (const s of desde(t, silla)) {
    if (equipoDe(s) === equipoDe(silla) || t.afuera[s]) continue;
    let d: number;
    [d, t.semilla] = tirar(t.semilla);
    // Con cara de piedra se disimula mejor la propia y se lee mejor la ajena.
    if (d < (silla === 0 ? 0.35 - 0.2 * t.cara : s === 0 ? 0.2 + 0.35 * t.cara : 0.25)) vieron.push(s);
  }
  t.senas.push({ silla, que, vieron });
  const propia = equipoDe(silla) === 0;
  if (propia || vieron.includes(0)) r.push({ tipo: 'sena', silla, que });
  else r.push({ tipo: 'sena', silla, que: 'nada', tapada: true });
  if (propia ? vieron.length : vieron.includes(0)) r.push({ tipo: 'pescado', silla, que: 'sena' });
}

/** Juega y cuenta lo que pasó, en orden. Si no se puede, devuelve [] y no cambia nada. */
export function jugarTruco(t: Truco, silla: number, jugada: JugadaTruco): SucesoTruco[] {
  const j = jugadasDe(t, silla).find((q) => misma(q, jugada));
  if (!j) return [];
  const r: SucesoTruco[] = [];
  const cual = situacion(t, silla, j);
  if (cual) { const v = t.veces[silla]!, k = SITUACIONES.indexOf(cual); v[k] = (v[k]! + 1) % VUELTA_VECES; }
  t.log.push([silla, j, t.cara]);
  if (j.tipo !== 'sena' && (puedeFlor(t, silla) || t.flor.estado === 'pregunta')) t.pudo[silla] = true;
  switch (j.tipo) {
    case 'carta':
      t.mesa[silla]!.push(j.naipe);
      r.push({ tipo: 'carta', silla, naipe: j.naipe });
      seguirVuelta(t, r);
      break;
    case 'canto': cantar(t, silla, j.que, r); break;
    case 'responder': responder(t, silla, j.quiere, r); break;
    case 'tantos': decir(t, silla, j.dice, r); break;
    case 'sonBuenas': decir(t, silla, null, r); break;
    case 'sena': hacerSena(t, silla, j.que, r); break;
    case 'reclamar': reclamar(t, silla, r); break;
    case 'mazo':
      t.afuera[silla] = true;
      r.push({ tipo: 'mazo', silla });
      if (t.afuera.every((f, s) => f || equipoDe(s) !== equipoDe(silla))) terminarMano(t, otro(equipoDe(silla)), 'mazo', r);
      else seguirVuelta(t, r);
      break;
    case 'seguir':
      t.cola.shift();
      if (t.cola.length) { r.push({ tipo: 'sigue', silla }); break; }
      if (Math.max(...t.puntos) >= t.hasta) {
        t.fase = 'terminado';
        t.gana = t.puntos[0] >= t.hasta ? 0 : 1;
        r.push({ tipo: 'termino', gana: t.gana });
        break;
      }
      t.mano = (t.mano + 1) % t.sillas;
      t.numero++;
      t.fama = t.fama.map((f) => Math.max(0, f - 1));
      repartir(t);
      r.push({ tipo: 'reparte', mano: t.mano, muestra: t.muestra });
  }
  return r;
}

/** Lo que ve esa silla: sus cartas, lo jugado y las señas que le tocan. Lo demás no viaja. */
export function vistaDe(t: Truco, silla: number): Vista {
  const v: Vista & Partial<Truco> = { ...t };
  delete v.inicio;
  delete v.log;
  delete v.semilla;
  const e = equipoDe(silla);
  return {
    ...v, cartas: t.cartas.map((c, s) => (s === silla ? [...c] : [])),
    senas: t.senas.filter((s) => equipoDe(s.silla) === e || s.vieron.includes(silla)),
  };
}

/** Una mesa sana a partir de cualquier cosa, o null. No se cree nada de lo escrito: se reparte de nuevo y se vuelve a jugar la mano. */
export function validarTruco(dato: unknown): Truco | null {
  try {
    const sillas = propio(dato, 'sillas'), hasta = propio(dato, 'hasta'), i = propio(dato, 'inicio'), log = propio(dato, 'log');
    if ((sillas !== 2 && sillas !== 4 && sillas !== 6) || (hasta !== 30 && hasta !== 40)) return null;
    if (!Array.isArray(log) || log.length > TOPE_LOG) return null;
    const semilla = entero(propio(i, 'semilla'), 0, 0xffffffff, -1), mano = entero(propio(i, 'mano'), 0, sillas - 1, -1), numero = entero(propio(i, 'numero'), 1, 1e6, -1);
    const puntos = lista(propio(i, 'puntos'), 2).map((p) => entero(p, 0, hasta - 1, -1));
    const cara = num(propio(dato, 'cara'), 0, 1, -1);
    if (semilla < 0 || mano < 0 || numero < 0 || cara < 0 || puntos.length !== 2 || puntos.includes(-1)) return null;
    const fama = lista(propio(i, 'fama'), sillas), veces = lista(propio(i, 'veces'), sillas);
    const t = trucoNuevo({ sillas, hasta, semilla, cara });
    Object.assign(t, {
      semilla, mano, numero, puntos,
      fama: t.fama.map((_, s) => entero(fama[s], 0, FAMA, 0)),
      veces: t.veces.map((v, s) => { const l = lista(veces[s], v.length); return v.map((_, k) => entero(l[k], 0, VUELTA_VECES - 1, 0)); }),
    });
    repartir(t);
    for (const [k, paso] of log.entries()) {
      // Repartir borra lo jugado: en una mano guardada no puede pasar.
      if (!Array.isArray(paso) || t.log.length !== k) return null;
      t.cara = num(paso[2], 0, 1, cara);
      if (!jugarTruco(t, paso[0] as number, paso[1] as JugadaTruco).length) return null;
    }
    t.cara = cara;
    return t.log.length === log.length ? t : null;
  } catch {
    return null;
  }
}
