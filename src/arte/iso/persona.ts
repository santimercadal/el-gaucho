/** La persona en isométrico: el mismo Aspecto y la misma Figura de siempre, en volumen y mirando para donde sea. */
import { MOJADO, P, PELOS, PIELES, TELAS, type Tono } from '../paleta.ts';
import { COMO_SIEMPRE, type Aspecto, type Figura } from '../personaje.ts';
import { ROPA_UNIFORME, desgaste, type RopaUniforme } from '../uniformes.ts';
import { Modelo, matriz, type Cuadro, type Material, type V3 } from './solido.ts';
import { deTono, liso } from './telas.ts';

const tono = (l: readonly Tono[], i: number): Tono => l[i] ?? l[0]!;
/** Rumbo de 0 a 7, en octavos de vuelta; 0 es el este del mundo: abajo a la derecha en pantalla. */
export const giroDe = (rumbo: number): number => (rumbo * Math.PI) / 4;
export type Paso = 0 | 1 | 2;
/** Cuánto mide el cuerpo y cuánto la cabeza, contra los de un grande. */
export type Talle = { cuerpo: number; cabeza: number };
export const TALLES: Record<'grande' | 'mozo' | 'guri', Talle> = { grande: { cuerpo: 1, cabeza: 1 }, mozo: { cuerpo: 0.78, cabeza: 0.9 }, guri: { cuerpo: 0.56, cabeza: 0.8 } };
/** Dónde va sentado sobre el caballo. */
export const ALTO_MONTADO = 17.6;

const HUESO = liso(P.piedraSombra, P.piedra, P.piedraLuz, P.hueso);
const FIERRO = liso(P.lineaSuave, P.piedraSombra, P.piedra, P.piedraLuz);
const PALO = liso(P.maderaHonda, P.maderaSombra, P.madera, P.maderaLuz);
const CANA = liso(P.pajaHonda, P.pajaSombra, P.paja, P.pajaLuz);

/** El dibujo del poncho, por fila desde el cuello y vuelta alrededor. */
function poncho(a: Aspecto, alto: number, agua: (q: number) => number): Material {
  const tela = tono(TELAS, a.tela), guarda = tono(TELAS, a.guarda), base = deTono(tela, tela.sombra);
  return { rampa: base.rampa.map(agua), textura: ({ p, n }) => {
    const f = Math.floor(alto - p[2]);
    const vuelta = Math.floor((Math.atan2(p[1], p[0]) * 5) / 1.5);
    const hay = a.diseno === 1 ? f === 4 || f === 5 : a.diseno === 2 ? f === 3 || f === 5 : a.diseno === 3 ? f >= 3 && f <= 5 && (f === 4 || vuelta % 2 === 0)
      : a.diseno === 4 ? vuelta % 2 === 0 : a.diseno === 5 ? f >= 6 : false;
    if (!hay) return 0;
    return agua(-0.468 * n[0] + 0.35 * n[1] < -0.25 ? guarda.sombra : guarda.base);
  } };
}
/** La casaca con sus correas cruzadas, el peto y algún remiendo. */
function casaca(u: RopaUniforme, semilla: number, agua: (q: number) => number): Material {
  const base = deTono(u.casaca, u.casaca.sombra);
  const dos = u.cruzado && desgaste(semilla, 1) > 0.18;
  const remiendo = desgaste(semilla, 2) < 0.55 ? 2 + desgaste(semilla, 3) * 2 : -9;
  return { rampa: base.rampa.map(agua), textura: ({ p }) => {
    const h = p[2] - 2.6;
    if (u.peto !== undefined && p[0] > 1.6 && Math.abs(p[1]) < 1.6 && h < 2.6) return agua(u.peto);
    if (Math.abs(p[1] - h * 0.95) < 0.62 || (dos && Math.abs(p[1] + h * 0.95) < 0.62)) return agua(u.correaje);
    if (p[2] > remiendo && p[2] < remiendo + 1.3 && p[1] < -1.4 && p[1] > -3) return agua(P.tierraSombra);
    return 0;
  } };
}

function gorro(m: Modelo, u: RopaUniforme, c: V3, agua: (q: number) => number): void {
  const negro = deTono(TELAS[6]!), banda = liso(agua(u.banda)), pluma = liso(agua(u.pluma));
  if (u.gorro === 'manga') return manga(m, deTono(TELAS[1]!), c);
  m.en([-0.5, 0, c[2] + 2], matriz(0, 0.14), () => {
    if (u.gorro === 'bicornio') {
      m.elipsoide(negro, [0.4, 0, 1.4], [2.3, 5.8, 2.7]);
      m.hueso(pluma, [2, 2.4, 3], [1.6, 2.6, 5.6], 0.7, 0.8);
    } else if (u.gorro === 'galera') {
      m.tronco(negro, [0, 0, 0], 5, 5, 0.7, 16);
      m.tronco(negro, [0, 0, 0.6], 3.4, 3.1, 4.6, 12);
      m.tronco(banda, [0, 0, 0.7], 3.5, 3.45, 1.1, 12);
      m.hueso(pluma, [0.4, 3.2, 2], [0, 3.4, 6.6], 0.7, 1);
    } else {
      m.tronco(negro, [0, 0, 0], 3.7, u.gorro === 'morrion' ? 3.9 : 3.5, u.gorro === 'barretina' ? 4.6 : 5.6, 12);
      if (u.gorro === 'barretina') m.elipsoide(liso(agua(u.chapa ?? P.piedraLuz)), [3.1, 0, 3.4], [0.9, 2.6, 3.4]);
      m.tronco(banda, [0, 0, 0.1], 3.85, 3.85, 1, 12);
      m.elipsoide(liso(P.linea, P.linea, P.lineaSuave, P.lineaSuave), [3.4, 0, 0.1], [2, 2.8, 0.5]);
      if (u.gorro === 'morrion' && u.chapa !== null) m.elipsoide(liso(u.chapa), [3.6, 0, 3], [0.7, 1.2, 1.2]);
      m.hueso(pluma, u.gorro === 'morrion' ? [3, 0, 5.4] : [0, 3.4, 2.4], u.gorro === 'morrion' ? [2.8, 0, 8.6] : [-0.2, 3.8, 6.4], 0.8, 1.05);
    }
  });
}
/** El gorro de manga: la punta cae para un costado. */
function manga(m: Modelo, tela: Material, c: V3): void {
  m.juntas(() => {
    m.elipsoide(tela, [c[0] - 0.7, 0, c[2] + 1.7], [3.7, 3.8, 3.1]);
    m.hueso(tela, [c[0] - 1.4, 0, c[2] + 4], [c[0] - 4.2, -1.8, c[2] + 2.6], 2.1, 1.5);
    m.hueso(tela, [c[0] - 4.2, -1.8, c[2] + 2.6], [c[0] - 5, -2.2, c[2] - 0.8], 1.5, 0.8);
  });
}

type Manos = { der: V3; izq: V3 };
/** Dónde van las manos con cada arma, contando desde la cadera. La derecha es +y. */
function manosCon(f: Figura): Manos | null {
  const montado = f.postura === 'montado', bajo = f.postura === 'agachado';
  const libre: V3 = montado ? [5, -1.6, 1] : [0.8, -4.7, -0.6];
  switch (f.arma) {
    case 'caronero': case 'facon': return { der: [4.4, 4.4, 1.6], izq: [2.6, -4.6, 0.6] };
    case 'sable': return { der: [3.6, 5.2, 3.2], izq: montado ? [5, -1.6, 1] : [0.8, -4.7, -0.6] };
    case 'arco': return { der: montado ? [5, 1.4, 1] : [0.8, 4.7, -0.6], izq: montado ? [4.8, -5.6, 4] : [3.6, -6.4, 1.6] };
    case 'arcoTenso': return { der: [0.6, 3, 7], izq: [7.6, -2, 7] };
    case 'honda': case 'bolas': return { der: [2.4, 5, 1], izq: libre };
    case 'hondaGira': case 'bolasGira': return { der: [1.2, 4, 12.6], izq: libre };
    case 'trabuco': return { der: [2.4, 2.8, 1.4], izq: [5.4, 0.6, 1.8] };
    case 'fusil': return bajo ? { der: [2.8, 2.4, 4], izq: [6.6, 1, 4] } : { der: [3, 3, 0.4], izq: [3.9, -1.6, 4.6] };
    case 'hachaAlta': return { der: [1.4, 3, 8.4], izq: [2.4, 0.8, 7.4] };
    case 'hachaBaja': return { der: [5.6, 1.6, 0.8], izq: [4.6, -0.8, 1.6] };
    case 'lanza': return f.enRistre && montado ? { der: [2.6, 4.8, 1.2], izq: [5, -1.6, 1] } : bajo ? { der: [2.4, 4, 1.4], izq: [6.6, 2.4, 2.8] } : { der: [2.6, 5, 2], izq: montado ? [5, -1.6, 1] : [0.5, -4.7, -0.8] };
    default: return montado ? { der: [5, 1.4, 1], izq: [5, -1.6, 1] } : null;
  }
}
/** El arma, contando desde la cadera. */
function empunar(m: Modelo, f: Figura, { der: d, izq: i }: Manos, alto: number): void {
  const montado = f.postura === 'montado', bajo = f.postura === 'agachado';
  if (f.arma === 'facon') {
    m.hueso(PALO, [d[0] - 0.8, d[1], d[2] - 0.2], [d[0] + 1, d[1], d[2] + 0.2], 0.7);
    m.hueso(HUESO, [d[0] + 1.6, d[1], d[2] + 0.4], [d[0] + 7, d[1] - 0.4, d[2] + 1.6], 0.75, 0.35);
  } else if (f.arma === 'caronero') {
    // El más largo de los facones: hoja de sable, con gavilán.
    m.hueso(PALO, [d[0] - 1.4, d[1], d[2] - 0.4], [d[0] + 1, d[1], d[2] + 0.2], 0.75);
    m.elipsoide(FIERRO, [d[0] + 1.5, d[1], d[2] + 0.4], [0.6, 0.7, 1.7]);
    m.hueso(HUESO, [d[0] + 2, d[1], d[2] + 0.5], [d[0] + 12, d[1] - 0.8, d[2] + 3.4], 0.8, 0.35);
  } else if (f.arma === 'arco' || f.arma === 'arcoTenso') {
    const tenso = f.arma === 'arcoTenso', q = tenso ? 6.4 : 7.4, atras = tenso ? 2.4 : 1.4;
    const arriba: V3 = [i[0] - atras, i[1], i[2] + q], abajo: V3 = [i[0] - atras, i[1], i[2] - q], cuerda: V3 = tenso ? d : [i[0] - atras, i[1], i[2]];
    // Más claro que el chiripá y las botas: si no, de lejos no se ve.
    m.juntas(() => {
      m.hueso(CANA, i, [i[0] - atras * 0.35, i[1], i[2] + q * 0.6], 0.8, 0.65); m.hueso(CANA, [i[0] - atras * 0.35, i[1], i[2] + q * 0.6], arriba, 0.65, 0.5);
      m.hueso(CANA, i, [i[0] - atras * 0.35, i[1], i[2] - q * 0.6], 0.8, 0.65); m.hueso(CANA, [i[0] - atras * 0.35, i[1], i[2] - q * 0.6], abajo, 0.65, 0.5);
    });
    m.hueso(HUESO, arriba, cuerda, 0.32);
    m.hueso(HUESO, cuerda, abajo, 0.32);
    if (tenso) { m.hueso(PALO, d, [i[0] + 3, i[1] - 1.4, i[2] + 0.4], 0.45); m.hueso(HUESO, [i[0] + 3, i[1] - 1.4, i[2] + 0.4], [i[0] + 5, i[1] - 2, i[2] + 0.4], 0.8, 0.3); }
  } else if (f.arma === 'honda' || f.arma === 'bolas') {
    const piedra = (p: V3): void => { m.hueso(PALO, d, p, 0.4); m.elipsoide(f.arma === 'honda' ? FIERRO : PALO, p, [1.4, 1.4, 1.4]); };
    piedra([d[0] + 0.6, d[1] + 0.6, d[2] - 6.4]);
    if (f.arma === 'bolas') { piedra([d[0] + 2.8, d[1] - 0.2, d[2] - 5.2]); piedra([d[0] - 1.8, d[1] + 0.8, d[2] - 4.6]); }
  } else if (f.arma === 'hondaGira' || f.arma === 'bolasGira') {
    const giro = ((f.giro ?? 0) * Math.PI) / 2 + 0.4, largo = f.arma === 'hondaGira' ? 7 : 8;
    const suelta = (mas: number, alto: number): void => {
      const p: V3 = [d[0] + Math.cos(giro + mas) * largo, d[1] + Math.sin(giro + mas) * largo, d[2] + alto];
      m.hueso(PALO, [d[0], d[1], d[2] + 0.6], p, 0.4);
      m.elipsoide(f.arma === 'hondaGira' ? FIERRO : PALO, p, [1.4, 1.4, 1.3]);
    };
    suelta(0, 2);
    if (f.arma === 'bolasGira') { suelta(-0.45, 1.4); suelta(-0.9, 2.6); }
  } else if (f.arma === 'sable') {
    m.elipsoide(liso(P.pajaHonda, P.flor), [d[0], d[1], d[2] + 0.9], [1.5, 1.2, 0.6]);
    m.juntas(() => { m.hueso(HUESO, [d[0], d[1], d[2] + 1], [d[0] + 2.4, d[1] + 0.4, d[2] + 6], 0.6, 0.6); m.hueso(HUESO, [d[0] + 2.4, d[1] + 0.4, d[2] + 6], [d[0] + 2.8, d[1] + 0.6, d[2] + 10.4], 0.6, 0.35); });
  } else if (f.arma === 'trabuco') {
    m.hueso(PALO, [d[0] - 2.6, d[1] + 0.6, d[2] - 1.4], [d[0] + 2, d[1] - 1, d[2] + 0.3], 1.1, 0.9);
    m.hueso(FIERRO, [d[0] + 2, d[1] - 1, d[2] + 0.5], [d[0] + 7, d[1] - 2.6, d[2] + 1.3], 0.8, 1.6);
  } else if (f.arma === 'fusil') {
    const [a, b, c]: [V3, V3, V3] = bajo ? [[0.6, 2.6, 3.6], [7, 1.2, 4.6], [15, 0.2, 5]] : [[2.4, 4.6, -1.6], [3.8, -0.8, 4.2], [4.6, -6.4, 10.4]];
    m.hueso(PALO, a, b, 1.15, 0.75);
    m.hueso(FIERRO, b, c, 0.65, 0.5);
  } else if (f.arma === 'hachaAlta' || f.arma === 'hachaBaja') {
    const alta = f.arma === 'hachaAlta';
    const a: V3 = alta ? [3.2, 0.2, 6.4] : [3.6, -1.6, 2.6], b: V3 = alta ? [-3.4, 4.6, 12.4] : [11, 2.6, -2.4];
    m.hueso(PALO, a, b, 0.65);
    m.elipsoide(FIERRO, alta ? [b[0] - 0.6, b[1], b[2] - 1] : [b[0], b[1], b[2] - 0.8], alta ? [1.2, 1.2, 2.4] : [1.4, 1.1, 2.6]);
  } else if (f.arma === 'lanza') {
    // La tacuara con media tijera de esquilar en la punta.
    const [a, b]: [V3, V3] = f.enRistre && montado ? [[-9, 5.4, 2.2], [25, 3.6, -0.6]] : bajo ? [[-9, 5.6, -1.2], [20, -0.6, 7.6]] : montado ? [[1.6, 5.4, -7], [4.4, 5.4, 24]] : [[2.6, 5.2, -alto + 0.3], [3.4, 5.4, 24]];
    const en = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    m.hueso({ ...CANA, textura: ({ p }) => (Math.floor(Math.hypot(...p)) % 6 === 0 ? -1 : 0) }, a, en(0.84), 0.75, 0.6);
    m.hueso(PALO, en(0.8), en(0.85), 0.9);
    m.hueso(HUESO, en(0.86), en(1), 0.95, 0.3);
    if (f.divisa !== undefined) {
      const tela = deTono(tono(TELAS, f.divisa), tono(TELAS, f.divisa).sombra), c = en(0.77);
      m.hueso({ ...tela, blando: true }, c, [c[0] - 4.6, c[1] - 0.6, c[2] - 1.6], 1.5, 0.7);
    }
  }
}

/** Arma a la persona en el origen, mirando para +x. Montada, el origen es el suelo bajo el caballo. */
export function armarPersona(m: Modelo, a: Aspecto, paso: Paso = 0, f: Figura = COMO_SIEMPRE, talle: Talle = TALLES.grande): void {
  const moja = f.mojado ? MOJADO[f.mojado - 1]! : null;
  const agua = (q: number): number => moja?.get(q) ?? q;
  const mo = (q: Material): Material => (moja ? { ...q, rampa: q.rampa.map(agua) } : q);
  const u = f.uniforme ? ROPA_UNIFORME[f.uniforme] : null;
  const { puesta } = f;
  const piel = deTono(tono(PIELES, a.piel), tono(PIELES, a.piel).sombra), pelo = deTono(tono(PELOS, a.pelo), tono(PELOS, a.pelo).sombra);
  const chir = mo(deTono(u ? u.pantalon : tono(TELAS, a.chiripa))), tela = mo(deTono(u ? u.casaca : tono(TELAS, a.tela))), pan = mo(deTono(tono(TELAS, a.panuelo), tono(TELAS, a.panuelo).sombra));
  const som = mo(deTono(tono(TELAS, a.colorSombrero)));
  const calzon = mo(u ? liso(u.pantalon.sombra, u.pantalon.sombra, u.pantalon.base, u.pantalon.luz) : liso(P.calHonda, P.calSombra, P.hueso, P.hueso));
  const cuero = mo(liso(P.maderaHonda, P.maderaSombra, P.madera, P.maderaLuz));
  const bota = u ? (u.calzado === null ? piel : liso(P.linea, u.calzado, u.calzado, P.lineaSuave)) : puesta.botas ? cuero : piel;
  const cana = u ? mo(liso(u.polaina, u.polaina, u.polaina, u.polaina)) : bota;
  const pollera = a.prenda === 3 && !u;
  const chiripa = u ? u.chiripa : puesta.chiripa;
  const bombacha = !!f.bombacha && !u && !pollera && puesta.chiripa;
  const { postura } = f;
  const montado = postura === 'montado', bajo = postura === 'agachado';
  const k = talle.cuerpo;
  const e = (p: V3, q = k): V3 => [p[0] * q, p[1] * q, p[2] * q];
  const E = (mat: Material, c: V3, r: V3): void => { m.elipsoide(mat, e(c), e(r)); };
  const H = (mat: Material, p: V3, q: V3, ra: number, rb = ra): void => { m.hueso(mat, e(p), e(q), ra * k, rb * k); };
  const T = (mat: Material, c: V3, r0: number, r1: number, alto: number, lados = 10, chato = 1): void => { m.tronco(mat, e(c), r0 * k, r1 * k, alto * k, lados, chato); };

  const z = paso && !montado && !bajo ? 0.5 : 0;
  const cadera = montado ? 0 : bajo ? 4.6 : 7.8 + z;
  const pierna = bombacha ? chir : calzon;
  const corre = !!f.corre && !montado && !bajo;
  m.en([0, 0, montado ? ALTO_MONTADO : 0], matriz(0), () => {
    for (const s of [-1, 1] as const) {
      if (montado) {
        m.juntas(() => { H(chiripa || bombacha ? chir : calzon, [-0.4, s * 2.6, 0.2], [3.4, s * 5.6, -2.8], 2.1, bombacha ? 2.1 : 1.8); H(pierna, [3.4, s * 5.6, -2.8], [2.6, s * 6, -6], 1.7, 1.45); });
        m.juntas(() => { H(cana, [2.6, s * 6, -6], [2.2, s * 6, -9], 1.55, 1.35); E(bota, [3.4, s * 6, -9.8], [2.4, 1.4, 1.1]); });
      } else if (bajo) {
        m.juntas(() => { H(chiripa || bombacha ? chir : calzon, [-1, s * 2, 4.4], [2.6, s * 3, 5.4], 2, 1.7); H(pierna, [2.6, s * 3, 5.4], [0.4, s * 2.8, 2.6], 1.6, 1.4); });
        m.juntas(() => { H(cana, [0.4, s * 2.8, 2.6], [-0.2, s * 2.8, 1.4], 1.5, 1.4); E(bota, [0.8, s * 2.8, 1], [2.4, 1.45, 1.1]); });
      } else {
        // Corriendo la zancada es larga y el pie de atrás se levanta.
        const ab = paso ? (paso === 1 ? s : -s) * (corre ? 3.8 : 2.6) : 0, sube = paso && ab < 0 ? (corre ? 2.6 : 0.9) : 0;
        m.juntas(() => {
          if (!pollera) H(pierna, [0, s * (bombacha ? 2.2 : 1.9), 6.5 + z], [ab * 0.8, s * (bombacha ? 2.2 : 1.9), (bombacha ? 3.6 : 3) + sube], bombacha ? 2.3 : 1.7, bombacha ? 2 : 1.45);
          H(cana, [ab * 0.85, s * 1.9, 3.1 + sube], [ab, s * 1.9, 1.4 + sube], 1.55, 1.4);
          E(bota, [ab + 1.1, s * 1.9, 1 + sube], [2.4, 1.45, 1.1]);
        });
      }
    }
    const falda = puesta.chiripa ? chir : calzon;
    if (pollera) { if (montado) T(falda, [0.6, 0, -5.4], 5.6, 3, 6.6, 14, 1.25); else T(falda, [bajo ? 0.6 : 0, 0, bajo ? 0.4 : 1.6 + z], bajo ? 5.6 : 5, 2.7, bajo ? 5 : 7.6, 14); }
    else if (!montado) T(chiripa || bombacha ? chir : calzon, [bajo ? -0.6 : 0, 0, bajo ? 3 : 4.4 + z], bajo ? 3.2 : 3.4, 2.9, bajo ? 2.6 : 4, 12, 1.1);

    // De la cadera para arriba, todo junto: agachado se echa para adelante.
    m.en([bajo ? -0.6 * k : 0, 0, cadera * k], matriz(0, bajo ? -0.3 : montado && f.enRistre ? -0.16 : corre ? -0.2 : 0), () => {
      const manos = manosCon(f);
      const conPoncho = a.prenda === 0 && puesta.torso && !u;
      if (conPoncho) {
        const alto = montado || bajo ? 6.4 : 6.9;
        m.juntas(() => { T(poncho(a, alto + 0.5, agua), [0, 0, 5.1 - alto], montado ? 5.4 : 4.9, 3.1, alto, 14, 1.18); E(mo(deTono(tono(TELAS, a.tela), tono(TELAS, a.tela).sombra)), [0, 0, 4.8], [3.2, 3.9, 2]); });
      } else {
        const pecho = u ? casaca(u, a.piel * 7 + a.pelo * 13 + a.peinado * 5 + a.barba, agua) : !puesta.torso ? piel : a.prenda === 2 ? mo(deTono(tono(TELAS, a.guarda))) : tela;
        m.juntas(() => { T(pecho, [0, 0, 0], 2.7, 3, 4.6, 12, 1.15); E(u ? tela : pecho, [0, 0, 4.6], [2.9, 3.5, 1.7]); });
        T(u ? mo(liso(P.linea, u.correaje)) : liso(P.maderaHonda, P.maderaSombra, P.madera, P.flor), [0, 0, -0.4], 2.95, 2.95, 1.2, 12, 1.15);
        if (u) T(mo(liso(u.casaca.sombra, u.casaca.sombra, u.casaca.base, u.casaca.base)), [-0.4, 0, -2], 3.3, 3, 1.8, 12, 1.1);
      }
      const manga1 = u || puesta.torso ? tela : piel;
      for (const s of [-1, 1] as const) {
        const va = paso && !montado ? (paso === 1 ? -s : s) : 0;
        const fija = manos ? (s > 0 ? manos.der : manos.izq) : null;
        if (conPoncho && !fija) { E(piel, [1.6 + va * 1.5, s * 5, -1.4], [1.2, 1.2, 1.3]); continue; }
        const mano: V3 = fija ?? (corre ? [1.6 + va * 3, s * 4.5, 1.4 + va * 0.8] : [va * 2.4 + (va ? 0 : 0.5), s * 4.7, -0.6]);
        const codo: V3 = fija ? [mano[0] * 0.42 - 0.6, s * 4.7 + mano[1] * 0.12, (4.6 + mano[2]) / 2 - 0.9] : [va * (corre ? 1.2 : 1.44) + (va ? 0 : 0.3) - (corre ? 1 : 0), s * 4.6, 1.2];
        if (conPoncho) { H(tela, codo, mano, 1.5, 1.2); E(piel, mano, [1.25, 1.25, 1.25]); continue; }
        m.juntas(() => { H(manga1, [0, s * 3.8, 4.6], codo, 1.45, 1.25); if (fija) H(manga1, codo, [codo[0] + (mano[0] - codo[0]) * 0.75, codo[1] + (mano[1] - codo[1]) * 0.75, codo[2] + (mano[2] - codo[2]) * 0.75], 1.25, 1.15); });
        if (u) E(mo(liso(u.vueltas)), fija ? [codo[0] + (mano[0] - codo[0]) * 0.8, codo[1] + (mano[1] - codo[1]) * 0.8, codo[2] + (mano[2] - codo[2]) * 0.8] : [mano[0], mano[1], 0.7], [1.35, 1.35, 0.8]);
        if (fija) E(piel, mano, [1.2, 1.2, 1.2]); else H(piel, [va * 1.92 + (va ? 0 : 0.4), s * 4.7, 0.2], mano, 1.15);
      }
      if (manos) empunar(m, f, manos, (montado ? 0 : cadera) * 1);
      if (u) E(mo(liso(u.vueltas)), [0.3, 0, 5.7], [2.5, 2.5, 1.1]);
      else if (puesta.panuelo) E(pan, [0.3, 0, 6], [2.8, 2.8, 1.1]);
      else E(piel, [0.1, 0, 5.8], [2, 2, 1.4]);
      m.en([0, 0, 6 * k + 3.6 * talle.cabeza], matriz(0), () => cabeza(m, a, f, { piel, pelo, som, pan, u, agua, k: talle.cabeza }));
    });
  });
}

type Colores = { piel: Material; pelo: Material; som: Material; pan: Material; u: RopaUniforme | null; agua: (q: number) => number; k: number };
/** La cabeza, con el centro en el origen. */
function cabeza(m: Modelo, a: Aspecto, f: Figura, { piel, pelo, som, pan, u, agua, k }: Colores): void {
  const c: V3 = [0.4, 0, 0];
  const q = (p: V3): V3 => [p[0] * k, p[1] * k, p[2] * k];
  const E = (mat: Material, p: V3, r: V3): void => { m.elipsoide(mat, q(p), q(r)); };
  const H = (mat: Material, p: V3, h: V3, ra: number, rb = ra): void => { m.hueso(mat, q(p), q(h), ra * k, rb * k); };
  m.juntas(() => { E(piel, c, [3.6, 3.5, 3.7]); E(piel, [c[0] + 3.5, 0, -0.7], [0.8, 0.7, 0.8]); });
  m.juntas(() => {
    E(pelo, [c[0] - 0.95, 0, 0.75], [3.55, 3.75, 3.5]);
    if (a.peinado === 1) H(pelo, [c[0] - 2.2, 0, -1], [-2.6, 0, -5.4], 3, 2.3);
    if (a.peinado === 2) H(pelo, [c[0] - 3.4, 0, -2], [-3.9, 0, -8.4], 1.4, 1);
    if (a.peinado === 3) E(pelo, [c[0] - 3.9, 0, 1.6], [1.8, 1.9, 1.8]);
  });
  if (a.barba === 2) E(pelo, [c[0] + 0.8, 0, -2.9], [2.9, 3, 1.6]);
  if (a.barba >= 1) E({ ...pelo, blando: true }, [c[0] + 3, 0, -2.3], [0.8, 1.9, 0.55]);
  for (const s of [-1, 1]) m.marca(P.linea, q([3.6, s * 1.7, 1.6]), [0.9, s * 0.42, 0], k > 0.85 ? 2 : 1);
  if (u) return gorro(m, u, c, agua);
  if (!f.puesta.sombrero || !a.sombrero) return;
  // Del mismo color que el sombrero se perdería: ahí va un tono más abajo.
  const t = tono(TELAS, f.divisa ?? 0), igual = f.divisa === a.colorSombrero;
  const cinta = f.divisa === undefined ? pan : liso(t.sombra, igual ? t.sombra : t.base, igual ? t.sombra : t.luz);
  if (a.sombrero === 1) {
    // Echado para atrás, así se ve la cara.
    m.en(q([-0.9, 0, 2.5]), matriz(0, 0.36), () => {
      m.tronco(som, [0, 0, 0], 5.2 * k, 5.3 * k, 0.7 * k, 16);
      m.juntas(() => { m.tronco(som, q([0, 0, 1.6]), 3.3 * k, 2.8 * k, 1.8 * k, 12); E(som, [0, 0, 3.3], [2.8, 2.8, 0.9]); });
      m.tronco(cinta, q([0, 0, 0.6]), 3.45 * k, 3.4 * k, 1.1 * k, 12);
    });
  } else if (a.sombrero === 2) {
    m.tronco(f.divisa === undefined ? som : cinta, q([c[0] - 0.4, 0, 1]), 3.95 * k, 3.85 * k, 1.3 * k, 14);
    H(som, [-4, 0, 1.4], [-4.8, 0.6, -2], 0.7, 0.5);
  } else if (a.sombrero === 3) {
    manga(m, som, q(c));
    if (f.divisa !== undefined) m.tronco(cinta, q([c[0] - 0.7, 0, 0.9]), 4 * k, 3.95 * k, 1.3 * k, 14);
  }
  else m.juntas(() => { E(som, [c[0] - 0.8, 0, 1.3], [3.8, 3.9, 3.4]); H(som, [-3.4, 0, -0.6], [-4.4, 0, -4.4], 1.6, 0.7); });
}

/** Acostado: boca arriba, con la cabeza para atrás del rumbo. */
export function posar(m: Modelo, a: Aspecto, rumbo: number, paso: Paso, f: Figura, talle: Talle): void {
  if (f.postura === 'acostado') m.en([0, 0, 3.4 * talle.cuerpo], matriz(giroDe(rumbo), Math.PI / 2), () => m.en([0, 0, -9 * talle.cuerpo], matriz(0), () => armarPersona(m, a, 0, { ...f, postura: 'parado', arma: 'nada' }, talle)));
  else m.en([0, 0, 0], matriz(giroDe(rumbo)), () => armarPersona(m, a, paso, f, talle));
}
/** corte: hasta dónde le llega el agua. */
export function dibujarPersonaIso(a: Aspecto, rumbo: number, paso: Paso = 0, f: Figura = COMO_SIEMPRE, talle: Talle = TALLES.grande, corte?: number): Cuadro {
  const m = new Modelo();
  posar(m, a, rumbo, paso, f, talle);
  return m.retrato({ propia: false, ...(corte === undefined ? {} : { corte, sombra: false }) });
}
/** Un crío envuelto: en brazos o en la cuna. */
export function dibujarCrio(a: Aspecto, rumbo: number): Cuadro {
  const m = new Modelo(), piel = tono(PIELES, a.piel), pelo = tono(PELOS, a.pelo), manta = deTono(tono(TELAS, a.tela), tono(TELAS, a.tela).sombra);
  m.en([0, 0, 2], matriz(giroDe(rumbo)), () => {
    m.hueso(manta, [0, 1.8, 0], [0, -4, 0], 1.9, 1.3);
    m.elipsoide(deTono(piel, piel.sombra), [0.5, 3.6, 0.7], [1.7, 1.7, 1.7]);
    m.elipsoide(deTono(pelo, pelo.sombra), [0, 4.3, 0.9], [1.6, 1.5, 1.6]);
  });
  return m.retrato({ propia: false, sombra: false });
}
