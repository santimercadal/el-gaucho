/** El caballo en isométrico: los pelajes, las marchas, lo que lleva encima y quien lo monta. */
import { c } from '../lienzo.ts';
import { P } from '../paleta.ts';
import type { Aspecto, Figura } from '../personaje.ts';
import { armarPersona, giroDe, type Talle, TALLES } from './persona.ts';
import { Modelo, matriz, type Cuadro, type Material, type Toque, type V3 } from './solido.ts';
import { liso } from './telas.ts';

export type Montura = 'pelo' | 'recado' | 'cargado';
export type Marcha = 'quieto' | 'paso1' | 'paso2' | 'galope1' | 'galope2' | 'galope3' | 'pasta' | 'corcovo1' | 'corcovo2';
export const MARCHAS: Marcha[] = ['quieto', 'paso1', 'paso2', 'galope1', 'galope2', 'galope3', 'pasta', 'corcovo1', 'corcovo2'];

type Tres = { base: number; sombra: number; luz: number };
type Pelaje = { pelo: Tres; crin: Tres; cana: Tres; cara?: Tres; morro: number; vaso: number };
const tres = (base: number, sombra: number, luz: number): Tres => ({ base: c(base), sombra: c(sombra), luz: c(luz) });
const NEGRO = tres(0x44363f, 0x352a35, 0x604e5a);
const BLANCO = tres(0xeee4cf, 0xc9b99f, 0xfaf4e4);
const VASO = P.maderaHonda;
const HOCICO = c(0x4a3038);
// En el orden de PELAJES de sim/tipos.ts.
const TONOS: Pelaje[] = [
  { pelo: tres(0x6a3c2a, 0x4c2b27, 0x8a5234), crin: NEGRO, cana: NEGRO, morro: HOCICO, vaso: VASO }, // zaino
  { pelo: tres(0xbc6530, 0x8f4428, 0xdc8a48), crin: tres(0xd08a44, 0xa25a32, 0xecae64), cana: tres(0xa4542c, 0x7c3a26, 0xbc6530), morro: c(0x7a4034), vaso: VASO }, // alazán
  { pelo: tres(0xdcb466, 0xb0884a, 0xf2d68c), crin: NEGRO, cana: NEGRO, morro: c(0x5c4438), vaso: VASO }, // bayo
  { pelo: tres(0xac8658, 0x84623f, 0xc6a574), crin: NEGRO, cana: NEGRO, morro: c(0x54403a), vaso: VASO }, // gateado
  { pelo: tres(0x8c817c, 0x6a6064, 0xaca298), crin: NEGRO, cana: NEGRO, morro: c(0x46404a), vaso: VASO }, // lobuno
  { pelo: tres(0xc3c2c8, 0x96949f, 0xe4e3e6), crin: tres(0xe6e2dc, 0xb6b2b6, 0xf8f4ec), cana: tres(0x8c8894, 0x6c6874, 0xaaa7b0), morro: c(0x6a5c64), vaso: c(0x57505a) }, // tordillo
  { pelo: tres(0x5d6478, 0x46495c, 0x838a9c), crin: NEGRO, cana: NEGRO, cara: tres(0x42404e, 0x35323f, 0x595766), morro: c(0x322a36), vaso: VASO }, // moro
  { pelo: tres(0xbf8a80, 0x9a6660, 0xddb6aa), crin: tres(0x8c4a38, 0x6a3430, 0xaa6448), cana: tres(0x8c4a38, 0x6a3430, 0xaa6448), cara: tres(0x94503c, 0x703832, 0xb0684a), morro: c(0x5a3236), vaso: VASO }, // rosillo
  { pelo: tres(0x93482e, 0x6c3228, 0xb46440), crin: tres(0x553430, 0x40272c, 0x74483a), cana: BLANCO, morro: P.rosado, vaso: c(0x8a7460) }, // overo
  { pelo: tres(0x453641, 0x352936, 0x635060), crin: NEGRO, cana: BLANCO, morro: HOCICO, vaso: c(0x8a7460) }, // tobiano
];
/** Todos los colores de los pelajes: tienen su propia tabla porque no se usan en otra cosa. */
export const COLORES_PELAJE: readonly number[] = TONOS.flatMap((q) => [q.pelo, q.crin, q.cana, q.cara ?? q.pelo].flatMap((t) => [t.base, t.sombra, t.luz]).concat(q.morro, q.vaso));
const GATEADO = 3, TORDILLO = 5, ROSILLO = 7, OVERO = 8, TOBIANO = 9;

const ramp = (t: Tres, hondo: number = P.linea): number[] => [hondo, t.sombra, t.base, t.luz];
/** El pelo con sus manchas, su lomo y su panza. */
function pelo(k: number, t: Tres): Material {
  const blanco = (n: V3): number => (-0.45 * n[0] + 0.34 * n[1] + 0.85 * n[2] > 0.15 ? P.hueso : P.calSombra);
  const textura = (q: Toque): number => {
    const { p, n } = q;
    if (k === TOBIANO) return Math.sin(p[0] * 0.42 + 1) + Math.cos(p[2] * 0.5 + p[1] * 0.35) < 0.1 ? blanco(n) : 0;
    if (k === OVERO) return n[2] < 0.72 && Math.sin(p[0] * 0.6 + 2.2) + Math.cos(p[2] * 0.7 + p[1] * 0.5) > 0.75 ? blanco(n) : 0;
    if (k === ROSILLO) return (Math.floor(q.u) * 7 + Math.floor(q.v) * 5) % 9 === 0 ? 1 : 0;
    if (k === TORDILLO) return Math.sin(p[0] * 1.5) + Math.cos(p[2] * 1.6 + p[1]) > 1.35 ? 1 : 0;
    if (k === GATEADO) return n[2] > 0.93 && Math.abs(p[1]) < 0.9 ? -2 : 0;
    return 0;
  };
  return { rampa: ramp(t, t.sombra), textura };
}

/** Cómo va cada marcha: por pata (mano izquierda, derecha, pata izquierda, derecha) cuánto adelanta y cuánto sube; y cómo se inclina todo. */
type Andar = { patas: [number, number][]; cabeceo?: number; sube?: number; cogote?: number };
const ANDARES: Record<Marcha, Andar> = {
  quieto: { patas: [[0, 0], [0, 0], [0, 0], [0, 0]] },
  paso1: { patas: [[4, 0.3], [-3.4, 0], [-3.4, 0], [3.6, 0.6]] },
  paso2: { patas: [[-3.4, 0], [4, 0.3], [3.6, 0.6], [-3.4, 0]] },
  galope1: { patas: [[8, 3.4], [6.6, 2.6], [-7, 1.6], [-8.4, 2.4]], sube: 1.6, cogote: 3 },
  galope2: { patas: [[2.6, 0.2], [5.6, 1.4], [3, 2.4], [1.4, 1.8]], cabeceo: -0.07, sube: 0.4, cogote: 2.4 },
  galope3: { patas: [[-3.4, 3], [-1.6, 3.6], [4.6, 0], [2.6, 0.3]], cabeceo: 0.09, sube: 0.9, cogote: 2 },
  pasta: { patas: [[1.6, 0], [-1.4, 0], [0, 0], [-1, 0]] },
  corcovo1: { patas: [[2, 5], [3.4, 6], [1.6, 0], [0.6, 0]], cabeceo: 0.42, sube: 1.2, cogote: 1 },
  corcovo2: { patas: [[1.8, 0], [0.6, 0], [-7.4, 6], [-8.4, 7]], cabeceo: -0.3, sube: 1.6, cogote: 4.6 },
};
const CUERO = liso(P.maderaHonda, P.maderaSombra, P.madera, P.maderaLuz);

/** Mira para +x, con el suelo en z = 0. encima: lo que va sentado, que acompaña el corcovo. */
export function armarCaballo(m: Modelo, k: number, marcha: Marcha, montura: Montura, encima?: () => void): void {
  const t = TONOS[k] ?? TONOS[0]!, cuerpo = pelo(k, t.pelo), crin = liso(...ramp(t.crin, t.crin.sombra)), cana = liso(...ramp(t.cana, t.cana.sombra));
  const cara = liso(...ramp(t.cara ?? t.pelo, (t.cara ?? t.pelo).sombra)), vaso = liso(P.linea, t.vaso, t.vaso), morro = liso(t.morro);
  const a = ANDARES[marcha], cab = a.cabeceo ?? 0, sube = a.sube ?? 0;
  const [sc, cc] = [Math.sin(cab), Math.cos(cab)];
  /** Un punto del cuerpo, ya inclinado: gira a la altura del lomo. */
  const inclinar = (x: number, z: number): [number, number] => [x * cc - (z - 10) * sc, x * sc + (z - 10) * cc + 10 + sube];
  const PATAS: [number, number][] = [[7.6, -2.7], [7.6, 2.7], [-8.4, -2.8], [-8.4, 2.8]];
  PATAS.forEach(([x0, y], i) => {
    const [va, alza] = a.patas[i]!, atras = x0 < 0;
    const [x, z] = inclinar(x0, 10.5);
    const pie: V3 = [x + va + (atras ? -0.6 : 0.1), y, 1.7 + alza];
    // La rodilla va para adelante y el garrón para atrás.
    const medio: V3 = [(x + pie[0]) / 2 + (atras ? -1 - alza * 0.3 : 0.2 + alza * 0.45), y, (z + pie[2]) / 2 + 0.2];
    m.juntas(() => { m.hueso(cuerpo, [x, y, z], medio, atras ? 2.9 : 2.3, 1.45); m.hueso(cana, medio, pie, 1.25, 1.1); });
    m.tronco(vaso, [pie[0] + 0.3, y, alza], 1.7, 1.3, 1.7, 8);
  });
  m.en([-10 * sc * -1, 0, 10 - 10 * cc + sube], matriz(0, cab), () => {
    const vuela = marcha.startsWith('galope') ? 1 : marcha === 'corcovo2' ? 1.4 : 0;
    m.hueso(crin, [-12.2, 0, 15], [-14.6 - vuela * 1.4, 0, 11.4 + vuela * 2.6], 1.5, 1.9);
    m.juntas(() => m.hueso(crin, [-14.6 - vuela * 1.4, 0, 11.4 + vuela * 2.6], [-15 - vuela * 5, 0, 4.4 + vuela * 6], 1.9, 0.8));
    m.juntas(() => { m.hueso(cuerpo, [-7.6, 0, 12.7], [6.6, 0, 12.4], 4.9, 4.6); m.elipsoide(cuerpo, [-8.4, 0, 13], [4.6, 4.6, 4.7]); m.elipsoide(cuerpo, [8, 0, 12.6], [4.2, 4.1, 4.7]); });
    // El cogote: arriba, estirado al galope, o abajo si pasta.
    const pasta = marcha === 'pasta', baja = a.cogote ?? 0;
    const nuca: V3 = pasta ? [15.6, 0, 6.6] : [13.4 + baja * 0.7, 0, 21.4 - baja];
    const gira = pasta ? -0.75 : baja * 0.03;
    m.juntas(() => m.hueso(cuerpo, [8.8, 0, 14.4], nuca, 3.8, 2.4));
    m.juntas(() => { for (const j of [0, 0.34, 0.68]) { const f = (q: number): V3 => [8 + (nuca[0] - 8) * q - 1.8 + (pasta ? 2.2 : 0), 0, 17 + (nuca[2] + 2.6 - 17) * q + (pasta ? 1.4 : 0)]; m.hueso(crin, f(j), f(j + 0.32), 1.4, 1.6); } });
    m.en(nuca, matriz(0, gira), () => {
      m.juntas(() => { m.hueso(cara, [0.2, 0, 0.6], [2.6, 0, -1], 2.5, 2.1); m.hueso(cara, [2.6, 0, -1], [5.6, 0, -3.6], 2, 1.5); m.elipsoide(morro, [6.2, 0, -4.2], [1.35, 1.35, 1.3]); });
      for (const s of [-1, 1]) m.hueso(cara, [-0.8, s * 1.4, 2.2], [-0.7, s * 1.7, 4.6], 0.9, 0.35);
      m.hueso(crin, [-1.4, 0, 2.6], [1.4, 0, 2.4], 1.2, 0.8);
      if (t.cara === undefined && k !== TORDILLO) m.hueso({ ...liso(P.calSombra, P.hueso), blando: true }, [3.4, 0, 0.7], [4.6, 0, -0.5], 0.65);
      for (const s of [-1, 1]) m.marca(P.linea, [1.8, s * 2, -0.4], [0.35, s, 0], 1, 0.3);
      if (montura !== 'pelo') { m.hueso(CUERO, [2.2, -2, -0.6], [2.2, 2, -0.6], 0.8); for (const s of [-1, 1]) if (!pasta) m.hueso(CUERO, [4, s * 1.7, -2.8], [4.2 - nuca[0], s * 1.8, 18.8 - nuca[2]], 0.4); }
    });
    if (montura !== 'pelo') {
      // El recado: matra, bastos y cojinillo, con la cincha y los estribos.
      m.elipsoide(liso(P.rojoSombra, P.rojoSombra, P.rojo, P.rojoLuz), [-0.6, 0, 13.4], [5.4, 5.3, 5]);
      m.elipsoide({ ...liso(P.calHonda, P.calSombra, P.cal, P.hueso), textura: ({ u, v }) => ((u * 7 + v * 5) % 6 < 1 ? -1 : 0) }, [-0.6, 0, 15.6], [4.6, 4.7, 3.7]);
      if (!encima) for (const s of [-1, 1]) { m.hueso(CUERO, [1.8, s * 5.2, 13], [1.9, s * 5.3, 7.8], 0.45); m.elipsoide(liso(P.piedraSombra, P.piedra, P.piedraLuz, P.piedraLuz), [1.9, s * 5.3, 7], [1.3, 0.7, 1]); }
    }
    if (montura === 'cargado') {
      // Cueros arrollados en las ancas y las árganas a los lados.
      const arg = { ...liso(P.pajaHonda, P.pajaSombra, P.paja, P.pajaLuz), textura: ({ p }: Toque) => (Math.floor(p[2]) % 2 ? -1 : 0) };
      for (const s of [-1, 1]) m.tronco(arg, [-6, s * 6, 8.6], 2.6, 3.1, 5.4, 10);
      m.hueso(liso(P.tierraHonda, P.tierraSombra, P.tierra, P.tierraLuz), [-6.4, -5, 18.4], [-6.4, 5, 18.4], 2.3);
      for (const y of [-2.6, 2.6]) m.elipsoide(CUERO, [-6.4, y, 18.4], [2.5, 0.5, 2.5]);
    }
    encima?.();
  });
}
export type Jinete = { aspecto: Aspecto; figura: Figura; talle?: Talle; /** Quien va en ancas. */ ancas?: { aspecto: Aspecto; figura: Figura; talle?: Talle } };
/** corte: hasta dónde lo tapa el agua. */
export function dibujarCaballoIso(pelaje: number, rumbo: number, marcha: Marcha, montura: Montura, jinete?: Jinete, corte?: number): Cuadro {
  const m = new Modelo();
  const encima = jinete ? (): void => {
    const poner = (q: Pick<Jinete, 'aspecto' | 'figura' | 'talle'>, x: number): void => { m.en([x, 0, 0], matriz(0), () => armarPersona(m, q.aspecto, 0, { ...q.figura, postura: 'montado' }, q.talle ?? TALLES.grande)); };
    poner(jinete, 0);
    if (jinete.ancas) poner(jinete.ancas, -6.6);
  } : undefined;
  m.en([0, 0, 0], matriz(giroDe(rumbo)), () => armarCaballo(m, pelaje, marcha, montura, encima));
  return m.retrato({ propia: false, ...(corte === undefined ? {} : { corte, sombra: false }) });
}
