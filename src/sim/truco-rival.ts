/**
 * La cabeza de los rivales del truco, y del compañero. Trabaja sobre `vistaDe`: sus cartas y lo que está sobre la mesa, nada más.
 * Hace cuentas imaginando manos posibles; la manera de cada uno las tuerce.
 */
import { tirar, type Naipe } from './naipes.ts';
import type { CantoEnvido, CantoFlor, CantoTruco, Gesto, JugadaTruco, Manera } from './tipos-juegos.ts';
import { aQuien, contaronMal, equipoDe, ganaMano, jugadasDe, situacion, SITUACIONES, vaGanando, valeEnvido, valeFlor, vistaDe, type Equipo, type Situacion, type Truco, type Vista } from './truco.ts';
import { calzaSena, florDe, fuerzaDe, senaDe, tantosDe } from './truco-tantos.ts';

type Cabeza = {
  v: Vista; yo: number; e: Equipo; m: Manera; azar: () => number;
  /** Las que le quedan en la mano. */ mias: Naipe[];
  /** Cuánto mata cada una de las 40. */ F: number[];
  /** Un número fijo para toda la mano: el que se olvidó de la flor, se olvidó. */ despiste: number;
  legales: JugadaTruco[];
};
/** La jugada, y qué tan bien se siente con lo que tiene, de 0 a 1. */
type Idea = { jugada: JugadaTruco; animo: number };

const acotar = (n: number): number => Math.max(0, Math.min(1, n));
const canto = (que: CantoTruco | CantoEnvido | CantoFlor): JugadaTruco => ({ tipo: 'canto', que });
const responde = (quiere: boolean): JugadaTruco => ({ tipo: 'responder', quiere });
const puede = (c: Cabeza, que: string): boolean => c.legales.some((j) => j.tipo === 'canto' && j.que === que);

/** Lo que conviene una apuesta de x con chance p. Más de lo que falta para llegar no vale nada. */
function conviene(c: Cabeza, p: number, x: number): number {
  const { puntos, hasta } = c.v;
  return p * Math.min(x, hasta - puntos[c.e]) - (1 - p) * Math.min(x, hasta - puntos[1 - c.e]!);
}
/** El que juega mal calcula mal. */
const errar = (c: Cabeza, p: number): number => acotar(p + (c.azar() - 0.5) * (1 - c.m.juega) * 0.8);
/** Cuánto le cree a quien cantó, de 0 a 1. Se acuerda del que mintió, y a veces huele algo. */
function creer(c: Cabeza, silla: number): number {
  return acotar(0.8 - (c.v.fama[silla]! > 0 ? 0.4 : 0) - (silla === 0 && c.v.tufo ? 0.45 : 0));
}

// --- Imaginar manos ---

/** Una mano posible: las tres de cada uno, respetando lo jugado y, hasta donde se puede, lo que cantaron, dijeron y se vio en las señas. */
function imaginar(c: Cabeza, mazo: Naipe[], por: 'truco' | 'envido'): Naipe[][] {
  const { v } = c;
  let quedan = mazo.length;
  /** Saca una carta del mazo y la deja al fondo, por si hay que devolverla. */
  const sacar = (i = Math.floor(c.azar() * quedan)): Naipe => {
    quedan--;
    const n = mazo[i]!;
    mazo[i] = mazo[quedan]!;
    mazo[quedan] = n;
    return n;
  };
  const ultimo = por === 'truco' ? v.cantos.findLast((q) => q.que === 'truco' || q.que === 'retruco' || q.que === 'valeCuatro') : v.cantos.findLast((q) => q.que === 'envido' || q.que === 'realEnvido' || q.que === 'faltaEnvido');
  const manos: Naipe[][] = [];
  for (let s = 0; s < v.sillas; s++) {
    if (s === c.yo) { manos.push(v.cartas[s]!); continue; }
    const puestas = v.mesa[s]!, mano = [...puestas];
    const sena = v.senas.find((q) => q.silla === s);
    // La seña del compañero casi siempre es cierta; la pescada, vaya a saber.
    if (sena && mano.length < 3 && !mano.some((n) => calzaSena(sena.que, n, v.muestra)) && c.azar() < (equipoDe(s) === c.e ? 0.9 : 0.6)) {
      const i = mazo.findIndex((n, k) => k < quedan && calzaSena(sena.que, n, v.muestra));
      if (i >= 0) mano.push(sacar(i));
    }
    const fijas = mano.length;
    while (mano.length < 3) mano.push(sacar());
    const dijo = v.tantos?.por === 'envido' ? v.tantos.dichos.find((d) => d.silla === s)?.dice : undefined;
    const pesa = (m: Naipe[]): number => (por === 'envido' ? tantosDe(m, v.muestra) : m.reduce((a, n, i) => (i < puestas.length ? a : a + c.F[n]! ** 2), 0));
    const fuerte = ultimo?.silla === s && fijas < 3 && c.azar() < creer(c, s);
    const intentos = fijas === 3 ? 0 : dijo != null && c.m.juega > 0.4 ? 6 : fuerte ? 1 : 0;
    for (let i = 0; i < intentos; i++) {
      if (dijo != null && tantosDe(mano, v.muestra) === dijo) break;
      quedan += 3 - fijas;
      const otra = mano.slice(0, fijas);
      while (otra.length < 3) otra.push(sacar());
      if (dijo != null || pesa(otra) > pesa(mano)) { mano.length = 0; mano.push(...otra); continue; }
      // Se queda con la primera: la vuelve a apartar.
      quedan += 3 - fijas;
      for (const n of mano.slice(fijas)) sacar(mazo.indexOf(n));
    }
    manos.push(mano);
  }
  return manos;
}
function imaginarVarias(c: Cabeza, por: 'truco' | 'envido', cuantas: number): Naipe[][][] {
  const { v } = c;
  const vistas = new Set([v.muestra, ...v.cartas[c.yo]!, ...v.mesa.flat()]);
  const mazo = Array.from({ length: 40 }, (_, i) => i).filter((n) => !vistas.has(n));
  return Array.from({ length: cuantas }, () => imaginar(c, mazo, por));
}

/** La carta que pondría cualquiera con dos dedos de frente. `mano` va de menor a mayor. */
function ponerAlgo(mano: number[], mejor: number, vaMio: boolean, primeraMia: boolean): number {
  let i = 0;
  if (mejor < 0) i = primeraMia ? 0 : mano.length - 1;
  else if (!vaMio) i = Math.max(0, mano.findIndex((f) => (primeraMia ? f >= mejor : f > mejor)));
  return mano.splice(i, 1)[0]!;
}
/** Juega lo que falta de la mano con esas cartas y dice quién la gana. */
function terminar(c: Cabeza, manos: readonly Naipe[][], primera: Naipe | null): Equipo {
  const { v, F } = c, n = v.sillas;
  const quedan = manos.map((m, s) => m.slice(v.mesa[s]!.length).map((q) => F[q]!).sort((a, b) => a - b));
  quedan[c.yo] = c.mias.map((q) => F[q]!).sort((a, b) => a - b);
  const vueltas = v.ganadas.map((g) => (g === null ? null : equipoDe(g)));
  let abre = v.abre, mia = primera;
  for (;;) {
    const k = vueltas.length;
    let mejor = -1, gana: Equipo | null = null, quien = -1;
    for (let i = 0; i < n; i++) {
      const s = (abre + i) % n, e = equipoDe(s), puesta = v.mesa[s]![k];
      let f: number;
      if (puesta !== undefined) f = F[puesta]!;
      else if (v.afuera[s]) continue;
      else if (s === c.yo && mia !== null) { f = F[mia]!; quedan[s]!.splice(quedan[s]!.indexOf(f), 1); mia = null; }
      else f = ponerAlgo(quedan[s]!, mejor, gana === e, vueltas[0] === e);
      if (f > mejor) [mejor, gana, quien] = [f, e, s];
      else if (f === mejor && gana !== e) { gana = null; quien = -1; }
    }
    vueltas.push(gana);
    const r = ganaMano(vueltas, equipoDe(v.mano));
    if (r !== null) return r;
    abre = quien < 0 ? v.mano : quien;
  }
}
const cuantas = (c: Cabeza): number => 16 + Math.round(24 * c.m.juega);

/** Chance de ganar la mano, y con qué carta seguir si le toca. */
function chanceTruco(c: Cabeza, meToca: boolean): { p: number; carta: Naipe | null } {
  const manos = imaginarVarias(c, 'truco', cuantas(c));
  const con = (carta: Naipe | null): number => manos.reduce((s, m) => s + (terminar(c, m, carta) === c.e ? 1 : 0), 0) / manos.length;
  if (!meToca) return { p: con(null), carta: null };
  let p = -1, carta: Naipe | null = null;
  // De menor a mayor: si da lo mismo, se guarda la buena.
  for (const n of [...c.mias].sort((a, b) => c.F[a]! - c.F[b]!)) {
    const q = con(n);
    if (q > p + 0.001) [p, carta] = [q, n];
  }
  return { p, carta };
}
/** Chance de que el envido quede en su equipo. */
function chanceEnvido(c: Cabeza): number {
  const { v } = c;
  const orden = Array.from({ length: v.sillas }, (_, i) => (v.mano + i) % v.sillas).filter((s) => !v.afuera[s]);
  const manos = imaginarVarias(c, 'envido', cuantas(c) * 2);
  let van = 0;
  for (const m of manos) {
    let mejor = -1, gana: Equipo = 0;
    for (const s of orden) { const q = tantosDe(m[s]!, v.muestra); if (q > mejor) [mejor, gana] = [q, equipoDe(s)]; }
    if (gana === c.e) van++;
  }
  return van / manos.length;
}
/** Chance de que su flor sea la mayor, contra las flores que puede haber. */
function chanceFlor(c: Cabeza, tengo: number): number {
  const { v } = c, contraria = v.flor.quien[1 - c.e] ?? (c.yo + 1) % v.sillas;
  let van = 1, hay = 2;
  for (const m of imaginarVarias(c, 'envido', 120)) {
    const suya = florDe(m[contraria]!, v.muestra);
    if (suya === null) continue;
    hay++;
    if (tengo > suya || (tengo === suya && (c.yo - v.mano + v.sillas) % v.sillas < (contraria - v.mano + v.sillas) % v.sillas)) van++;
  }
  return van / hay;
}

// --- Decidir ---

/** Querer cuesta menos cuanto más `quiere`. */
const ganas = (c: Cabeza): number => (c.m.quiere - 0.5) * 1.3;
/**
 * Qué deja cantar: a veces no quieren, y si quieren es porque algo tienen. Al que pescaron mintiendo le quieren todo;
 * el que ya había cantado se achica menos.
 */
const rinde = (c: Cabeza, p: number, no: number, si: number, yaCanto: boolean): number => {
  const f = (c.v.fama[c.yo]! > 0 ? 0.1 : 0.35) * (yaCanto ? 0.6 : 1);
  return f * conviene(c, 1, no) + (1 - f) * conviene(c, p * (1 - (yaCanto ? 0.6 : 0.35) * (1 - p)), si);
};

function pensarFlor(c: Cabeza): Idea {
  const { v } = c;
  const tengo = c.despiste < (1 - c.m.juega) * 0.25 ? null : florDe(v.cartas[c.yo]!, v.muestra);
  if (tengo === null) return { jugada: responde(false), animo: 0.2 };
  const p = errar(c, chanceFlor(c, tengo));
  const sube = v.flor.estado === 'sube';
  const hay = sube ? valeFlor(v, v.flor.que) : 3;
  const seguro = sube ? -v.flor.antes : -Infinity;
  // Le subieron: algo tendrá.
  const mio = sube ? Math.max(0, p - 0.1) : p;
  let mejor: Idea = { jugada: sube ? responde(true) : canto('flor'), animo: p }, vale = conviene(c, mio, hay);
  if (vale + ganas(c) < seguro) [mejor, vale] = [{ jugada: responde(false), animo: p }, seguro];
  for (const que of ['conFlorEnvido', 'conFlorRealEnvido', 'contraflorAlResto'] as const) {
    if (!puede(c, que) || p < (que === 'contraflorAlResto' ? 0.9 : 0.6)) continue;
    const r = rinde(c, p, hay, valeFlor(v, que), sube);
    if (r > vale + 0.2) [mejor, vale] = [{ jugada: canto(que), animo: p }, r];
  }
  return mejor;
}
/** El canto de envido que más rinde, si rinde. */
function subirEnvido(c: Cabeza, p: number, piso: number): JugadaTruco | null {
  let mejor: JugadaTruco | null = null, vale = piso;
  for (const que of ['envido', 'realEnvido', 'faltaEnvido'] as const) {
    if (!puede(c, que) || p < { envido: 0.52, realEnvido: 0.68, faltaEnvido: 0.88 }[que]) continue;
    const { si, no } = valeEnvido(c.v, [...c.v.envido.cantos, que]);
    const r = rinde(c, p, no, si, c.v.envido.cantos.length > 0);
    if (r > vale + 0.1) [mejor, vale] = [canto(que), r];
  }
  return mejor;
}
function responderEnvido(c: Cabeza): Idea {
  const p = errar(c, chanceEnvido(c));
  const { si, no } = valeEnvido(c.v);
  const quiero = conviene(c, p, si), nada = conviene(c, 0, no);
  const sube = subirEnvido(c, p, Math.max(quiero, nada));
  if (sube) return { jugada: sube, animo: p };
  return { jugada: responde(quiero + ganas(c) > nada + 0.1), animo: p };
}
function decirTantos(c: Cabeza): Idea {
  const { v } = c, q = v.tantos!;
  const real = q.por === 'flor' ? florDe(v.cartas[c.yo]!, v.muestra) : tantosDe(v.cartas[c.yo]!, v.muestra);
  const numeros = c.legales.flatMap((j) => (j.tipo === 'tantos' ? [j.dice] : []));
  const lider = vaGanando(v);
  const decir = (dice: number): Idea => ({ jugada: { tipo: 'tantos', dice }, animo: acotar(dice / 34) });
  let digo = real ?? numeros[3]!;
  // Cuenta mal con los dedos.
  if (real !== null && c.azar() < (1 - c.m.juega) * 0.15) digo = numeros[Math.max(0, Math.min(3, numeros.indexOf(real) + (c.azar() < 0.5 ? 1 : -1)))]!;
  if (!lider) return decir(digo);
  if (digo > lider.dice) return decir(digo);
  const pasa = numeros.find((n) => n > lider.dice);
  if (pasa !== undefined && equipoDe(lider.silla) !== c.e && c.azar() < c.m.trampa * 0.3 + c.m.miente * 0.05) return { ...decir(pasa), animo: 0.1 };
  return { jugada: { tipo: 'sonBuenas' }, animo: 0.2 };
}
const SUBE: readonly CantoTruco[] = ['truco', 'retruco', 'valeCuatro'];
/** ¿Canta truco, o sube? Si no tiene con qué, según cuánto miente. */
function subirTruco(c: Cabeza, p: number, hay: number, piso: number): JugadaTruco | null {
  const que = SUBE.find((q) => puede(c, q));
  if (!que) return null;
  const { puntos, hasta } = c.v;
  // Con lo que hay ya gana el partido: no arriesga.
  if (puntos[c.e] + hay >= hasta && c.m.juega > 0.3) return null;
  const miente = p < 0.4 && c.azar() < c.m.miente * (que === 'truco' ? 0.3 : 0.12);
  return miente || (p > 0.5 && rinde(c, p, hay, hay + 1, c.v.truco.pide !== null) > piso + 0.1) ? canto(que) : null;
}
function responderTruco(c: Cabeza): Idea {
  const hay = c.v.truco.nivel + 1;
  const p = errar(c, chanceTruco(c, false).p);
  const quiero = conviene(c, p, hay + 1), nada = conviene(c, 0, hay);
  const sube = subirTruco(c, p, hay + 1, Math.max(quiero, nada));
  if (sube) return { jugada: sube, animo: p };
  return { jugada: responde(quiero + ganas(c) > nada + 0.25), animo: p };
}

function pensar(c: Cabeza): Idea {
  const { v, m } = c;
  const quieto = (jugada: JugadaTruco): Idea => ({ jugada, animo: 0.5 });
  if (v.fase === 'cuentas') {
    const claro = c.legales.some((j) => j.tipo === 'reclamar') && contaronMal(v, (1 - c.e) as Equipo).length > 0;
    return quieto(claro && c.azar() < 0.35 + 0.65 * m.juega ? { tipo: 'reclamar' } : { tipo: 'seguir' });
  }
  if (c.legales.some((j) => j.tipo === 'sena')) return quieto({ tipo: 'sena', que: c.azar() < m.miente * 0.15 ? 'dos' : senaDe(c.mias, v.muestra) });
  if (v.flor.estado === 'pregunta' || v.flor.estado === 'sube') return pensarFlor(c);
  if (puede(c, 'flor') && florDe(v.cartas[c.yo]!, v.muestra) !== null && c.despiste >= (1 - m.juega) * 0.25) return { jugada: canto('flor'), animo: 0.9 };
  if (v.envido.estado === 'canto') return responderEnvido(c);
  if (v.tantos?.faltan.length) return decirTantos(c);
  if (puede(c, 'envido')) {
    const p = errar(c, chanceEnvido(c));
    if (p < 0.4 && c.azar() < m.miente * 0.25) return { jugada: canto('envido'), animo: p };
    const sube = subirEnvido(c, p, 0);
    if (sube) return { jugada: sube, animo: p };
  }
  if (v.truco.pide) return responderTruco(c);
  const { p: real, carta } = chanceTruco(c, true);
  const p = errar(c, real), hay = v.truco.nivel + 1;
  const sube = subirTruco(c, p, hay, conviene(c, p, hay));
  if (sube) return { jugada: sube, animo: p };
  if (real === 0 && v.sillas === 2 && v.ganadas.length && c.azar() < 0.5) return { jugada: { tipo: 'mazo' }, animo: 0 };
  // El que recién aprende tira la que tiene a mano.
  const naipe = c.azar() < (1 - m.juega) * 0.4 ? c.mias[Math.floor(c.azar() * c.mias.length)]! : carta!;
  return { jugada: { tipo: 'carta', naipe }, animo: p };
}

/** Lo que dicen. {n} son los tantos. Las listas tienen de cinco a ocho, para que la vuelta cierre pareja. */
export const FRASES: Readonly<Record<Situacion, readonly string[]>> = {
  truco: [
    '¡Truco! Y no me mire las cartas, míreme a mí.', 'Truco, dijo el tuerto, y vio más que todos.', '¡Truco, canejo!', 'Truco. Bajito, para no despertar al perro.',
    'Con permiso de la concurrencia: ¡truco!', 'Truco. Piénselo tranquilo, que la noche es larga.', '¡Truco! Si no llueve hoy, llueve mañana.', 'Truco le canto, y sin guitarra.',
  ],
  retruco: [
    '¡Quiero retruco! ¿O pensaba que venía solo?', 'Retruco, y arrímese al fogón que va a hacer frío.', '¡Retruco! Ahora sí empezó a gustarme.', 'Retruco. Lo suyo fue un saludo, lo mío es la visita.',
    '¡Quiero retruco, y que traigan otra caña!', 'Retruco. A caballo flaco, rebenque corto.',
  ],
  valeCuatro: [
    '¡Quiero vale cuatro! Agárrese del banco.', 'Vale cuatro, y que Dios reparta.', '¡Vale cuatro! Ya que estamos en el baile, zapateemos.', 'Vale cuatro. Hasta acá llegó la picada.',
    '¡Quiero vale cuatro, y que lo oigan en Maldonado!',
  ],
  envido: [
    'Envido, para ir entrando en calor.', '¡Envido! El que no envida no convida.', 'Envido. Es una pregunta, nomás.', 'Envido, y no es por molestar.',
    'Envido. Cuente despacio, que le presto los dedos.', '¡Envido, que para eso hay porotos!', 'Envido, como quien pide fuego.',
  ],
  realEnvido: [
    '¡Real envido! Con corona y todo.', 'Real envido, que de a poco me aburro.', 'Real envido. Ahora sí, saque la cuenta.', '¡Real envido, y el rey ni se entera!', 'Real envido. No se me ponga pálido.',
  ],
  faltaEnvido: [
    '¡Falta envido! Y que se apague el candil.', 'Falta envido. De una vez, como sacarse una muela.', '¡La falta! ¿Para qué vamos a andar con vueltas?', 'Falta envido. Rece, si sabe.',
    '¡Falta envido! O cruzo el arroyo o me lleva.',
  ],
  flor: [
    '¡Flor! Y sin haber regado.', 'Flor tengo, y no es de cardo.', '¡Flor! Mire qué linda primavera.', 'Flor en el ojal, señores.', '¡Flor! Huela, huela.', 'Flor. Se la cambiaría por un beso, pero acá no hay a quién.',
  ],
  conFlorEnvido: ['¡Con flor envido!', 'Con flor envido, que la mía tiene perfume.', 'Con flor envido. Una sola no hace jardín.', '¡Con flor envido, compadre!', 'Con flor envido. A ver cuál se marchita.'],
  conFlorRealEnvido: ['¡Con flor real envido!', 'Con flor real envido, y cuide los pétalos.', 'Con flor real envido. La mía es de quinta.', '¡Con flor real envido, que hoy ando rumboso!', 'Con flor real envido. No es yuyo lo que traigo.'],
  contraflorAlResto: [
    '¡Contraflor al resto! Y apaguen la guitarra.', 'Contraflor al resto. Todo o nada, como en el vado.', '¡Contraflor al resto! Que nadie respire.', 'Contraflor al resto, y después vemos quién paga la vuelta.',
    '¡Contraflor al resto! Hoy vuelvo rico o a pie.',
  ],
  quiero: [
    'Quiero.', '¡Quiero! ¿Cómo no voy a querer?', 'Quiero, y mire que soy delicado.', 'Quiero. Más feo es disparar.', 'Quiero, que para mirar me quedaba en casa.', '¡Quiero! Muestre, muestre.', 'Quiero. Mi abuela también quiso, y así le fue.',
    'Quiero, aunque me lo cobren.',
  ],
  noQuiero: [
    'No quiero.', 'No quiero. Guárdela para otro zonzo.', 'Paso de largo, como el tero.', 'No quiero. Por esta vez, coma tranquilo.', 'No quiero. Con esa cara no se juega.', 'No quiero. Soy pobre pero no apurado.',
    'Lléveselo, que por eso no me hago mala sangre.', 'No quiero. El que huye sirve para otra mano.',
  ],
  sinFlor: ['Acá, puro yuyo.', 'Linda flor. Yo ando de seca.', 'Flor no tengo. Abrojos, los que quiera.', 'Es suya. A mí no me floreció nada.', 'Siga, que mi quinta está pelada.'],
  tantos: ['{n}.', '{n}, y contados dos veces.', '{n} tengo. Anote.', '{n}, si no me fallan los dedos.', 'Van {n}.', '{n}. No es la muerte de nadie, pero son míos.'],
  sonBuenas: ['Son buenas.', 'Son buenas, qué se le va a hacer.', 'Buenas son. Las mías no salen de casa.', 'Son buenas. Disfrútelas, que duran poco.', 'Son buenas, y no pregunte.'],
  mazo: ['Me voy al mazo.', 'Al mazo. Con esto no se tapa ni un pozo.', 'Me voy al mazo, que ahí hace menos frío.', 'Al mazo, y que barajen mejor.', 'Me voy al mazo. Estas cartas las repartió un enemigo.'],
  pesca: [
    '¡Epa! Esas cartas no dicen lo que usted dijo.', 'Lo pesqué, compadre. Y sin carnada.', '¿Con eso cantaba? Cara de piedra, tiene.', 'Mentiroso y con sombrero. Ya me voy a acordar.', '¡Ahí está la hilacha! La vi clarita.',
    'Mintió. Linda voz, pobre carta.', 'Lo agarré con la mano en el tarro.',
  ],
  gana: [
    'Anote, que a mí me tiembla la mano de contento.', 'Así, despacito, se amansa el potro.', 'No es suerte. Bueno, un poco.', 'Otra para el rancho.', 'Le juego otra, para que no se vaya triste.', '¿Vio? Y eso que venía dormido.',
    'Perdone, es que me salen solas.',
  ],
  pierde: [
    'Bien jugada. No la repita.', 'A mí me echaron el mal de ojo.', 'Ría, ría, que la noche es larga.', 'Con esas cartas ganaba hasta mi suegra.', 'La próxima barajo yo.', 'Perdí el poroto, no la paciencia.', 'Se dio vuelta la taba. Ya va a volver.',
  ],
};

const DELATAN = { bien: ['sonrie', 'tamborilea'], mal: ['traga', 'rasca'], duda: ['miraCartas', 'quieto'] } as const;
const GESTOS: readonly Gesto[] = ['traga', 'miraCartas', 'sonrie', 'rasca', 'quieto', 'tamborilea'];
/** Antes de cantar o de contestar se le puede escapar algo. Uno de cada cuatro no quiere decir nada. */
function gestoDe(c: Cabeza, { jugada, animo }: Idea): Gesto | null {
  if (jugada.tipo !== 'canto' && jugada.tipo !== 'responder') return null;
  if (c.azar() > 0.12 + 0.68 * c.m.gestos) return null;
  if (c.azar() < 0.25) return GESTOS[Math.floor(c.azar() * GESTOS.length)]!;
  return DELATAN[animo > 0.6 ? 'bien' : animo < 0.4 ? 'mal' : 'duda'][c.azar() < 0.5 ? 0 : 1];
}
/** Da la vuelta entera a las frases de cada situación antes de repetir una. */
function fraseDe(v: Vista, silla: number, j: JugadaTruco): string {
  const cual = situacion(v, silla, j);
  if (!cual) return '';
  const lista = FRASES[cual];
  return lista[(v.veces[silla]![SITUACIONES.indexOf(cual)]! + silla * 3) % lista.length]!.replace('{n}', j.tipo === 'tantos' ? String(j.dice) : '');
}

/** Qué hace esa silla. Si no le toca hablar, solo puede hacer su seña; si ya la hizo, lo que devuelve no es legal y no cambia nada. */
export function decideTruco(t: Truco, silla: number, manera: Manera): { jugada: JugadaTruco; gesto: Gesto | null; frase: string } {
  const v = vistaDe(t, silla);
  // Azar propio de cada decisión: sale de la semilla y de cuánto se jugó, y no gasta la de la mesa.
  let s = (t.semilla ^ Math.imul(silla + 1, 0x9e3779b1) ^ Math.imul(t.log.length + 1, 0x85ebca6b)) >>> 0;
  const azar = (): number => { let r: number; [r, s] = tirar(s); return r; };
  const cartas = v.cartas[silla] ?? [];
  const c: Cabeza = {
    v, yo: silla, e: equipoDe(silla), m: manera, azar, legales: jugadasDe(v, silla),
    mias: cartas.filter((n) => !v.mesa[silla]!.includes(n)), F: Array.from({ length: 40 }, (_, n) => fuerzaDe(n, v.muestra)),
    despiste: tirar(v.numero * 977 + silla * 31 + cartas.reduce((a, n) => a * 40 + n, 0))[0],
  };
  if (!c.legales.length) return { jugada: { tipo: 'seguir' }, gesto: null, frase: '' };
  if (aQuien(v) !== silla) return { jugada: { tipo: 'sena', que: senaDe(c.mias, v.muestra) }, gesto: null, frase: '' };
  const idea = pensar(c);
  return { jugada: idea.jugada, gesto: gestoDe(c, idea), frase: fraseDe(v, silla, idea.jugada) };
}
