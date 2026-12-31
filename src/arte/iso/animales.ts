/** Los animales en isométrico. Se piden por el nombre de siempre («vaca-durham-1-2», «oveja-esquilada-0») y el rumbo. */
import { azar } from '../lienzo.ts';
import { P } from '../paleta.ts';
import { giroDe } from './persona.ts';
import { Modelo, matriz, type Cuadro, type Material, type Toque, type V3 } from './solido.ts';
import { liso } from './telas.ts';

type Pelo = readonly [hondo: number, sombra: number, base: number, luz: number];
const ROJO: Pelo = [P.maderaHonda, P.maderaSombra, P.tejaSombra, P.teja];
const BLANCO: Pelo = [P.calHonda, P.calSombra, P.cal, P.hueso];
const NEGRO: Pelo = [P.linea, P.linea, P.lineaSuave, P.piedraSombra];
const RETINTO: Pelo = [P.linea, P.linea, P.maderaHonda, P.maderaSombra];
const HOSCO: Pelo = [P.maderaHonda, P.maderaSombra, P.madera, P.maderaLuz];
const BAYO: Pelo = [P.pajaHonda, P.pajaSombra, P.paja, P.pajaLuz];
const CRIOLLAS: Pelo[] = [BLANCO, HOSCO, BAYO];
const GRIS: Pelo = [P.lineaSuave, P.piedraSombra, P.piedra, P.piedraLuz];
const VASO = liso(P.linea, P.linea, P.lineaSuave, P.lineaSuave);
const CUERNO = liso(P.calHonda, P.calSombra, P.hueso, P.hueso);

/** El segundo pelo, donde diga la mancha, con su luz y su sombra. */
type Donde = (q: Toque) => boolean;
const con = (fondo: Pelo, encima?: Pelo, donde?: Donde): Material => ({
  rampa: fondo,
  ...(encima && donde ? { textura: (q: Toque) => (donde(q) ? encima[-0.45 * q.n[0] + 0.34 * q.n[1] + 0.85 * q.n[2] > 0.45 ? 3 : -0.45 * q.n[0] + 0.34 * q.n[1] + 0.85 * q.n[2] > -0.35 ? 2 : 1]! : 0) } : {}),
});
const manchas = (cuanto: number, semilla: number): Donde => ({ p }) => Math.sin(p[0] * 0.5 + semilla) + Math.cos(p[2] * 0.6 + p[1] * 0.45 + semilla * 2) > 2 - cuanto * 4;
const entreverado: Donde = ({ u, v }) => azar(Math.floor(u), Math.floor(v), 41) < 0.42;

type Capa = { cuerpo: Material; cabeza: Material; cana: Material; hocico: number; careta?: boolean };
function capa(clave: string, v: number): Capa {
  const de = (fondo: Pelo, hocico: number, encima?: Pelo, donde?: Donde, cabeza: Pelo = fondo, cana: Pelo = fondo): Capa => ({ cuerpo: con(fondo, encima, donde), cabeza: con(cabeza), cana: con(cana), hocico });
  const careta = (fondo: Pelo): Capa => ({ ...de(fondo, P.rosado, BLANCO, ({ p, n }) => n[2] < -0.45 || (p[0] > 12 && n[0] > 0.2) || (p[0] > 9 && n[2] > 0.8), BLANCO, BLANCO), careta: true });
  switch (clave) {
    case 'criolla': return v === 0 ? de(BLANCO, P.lineaSuave, NEGRO, manchas(0.46, 1.2), NEGRO, BLANCO) : de(CRIOLLAS[v]!, P.lineaSuave);
    case 'durham': return v === 0 ? de(ROJO, P.rosado, BLANCO, manchas(0.24, 2)) : v === 1 ? de(BLANCO, P.rosado, ROJO, (q) => q.p[0] > 9 && entreverado(q)) : de(BLANCO, P.rosado, ROJO, entreverado, ROJO);
    case 'hereford': return careta(ROJO);
    case 'angus': return de(NEGRO, P.piedraSombra);
    case 'mestiza-durham': return v === 0 ? de(BLANCO, P.rosado, ROJO, manchas(0.5, 3.1), ROJO) : v === 1 ? de(ROJO, P.rosado, BLANCO, (q) => q.p[0] < 9 && entreverado(q)) : de(BAYO, P.rosado, ROJO, manchas(0.36, 0.4), ROJO);
    case 'mestiza-hereford': return careta(v === 0 ? NEGRO : CRIOLLAS[v]!);
    default: return v === 0 ? de(NEGRO, P.piedraLuz, BLANCO, manchas(0.26, 2.4)) : v === 1 ? de(RETINTO, P.tierraSombra) : de(NEGRO, P.paja, HOSCO, ({ n }) => n[2] > 0.8);
  }
}

/** Las cuatro patas al paso: 0 quieto, 1 y 2 los dos pasos. */
function patas(m: Modelo, k: number, muslo: Material, cana: Material, x: readonly [adelante: number, atras: number], y: number, alto: number, r: number, paso: number, vaso: Material = VASO): void {
  for (const [i, x0] of x.entries()) for (const s of [-1, 1] as const) {
    const va = paso ? ((i === 0) === (s > 0) === (paso === 1) ? 1 : -1) * alto * 0.3 : 0, alza = va > 0 ? alto * 0.06 : 0;
    m.juntas(() => {
      m.hueso(muslo, [x0 * k, s * y * k, alto * k], [(x0 + va * 0.4 - (i ? 0.6 : 0)) * k, s * y * k, alto * 0.5 * k], r * 1.5 * k, r * k);
      m.hueso(cana, [(x0 + va * 0.4 - (i ? 0.6 : 0)) * k, s * y * k, alto * 0.5 * k], [(x0 + va) * k, s * y * k, (alza + r * 0.9) * k], r * k, r * 0.85 * k);
    });
    m.tronco(vaso, [(x0 + va + 0.2) * k, s * y * k, alza * k], r * 1.15 * k, r * 0.95 * k, r * 1.1 * k, 8);
  }
}

type Vaca = { clave: string; pelo: number; paso: number; cuernos: boolean; k: number; caida?: boolean; buey?: boolean };
function vaca(m: Modelo, q: Vaca): void {
  const c = capa(q.clave, q.pelo), { k } = q;
  const fina = q.clave !== 'criolla' && !q.clave.startsWith('mestiza');
  const alto = fina ? 7.4 : q.clave === 'criolla' ? 9.4 : 8.4, r = fina ? 5.7 : q.clave === 'criolla' ? 4.7 : 5.2, zl = alto + r * 0.55;
  const H = (mat: Material, a: V3, b: V3, ra: number, rb = ra): void => { m.hueso(mat, [a[0] * k, a[1] * k, a[2] * k], [b[0] * k, b[1] * k, b[2] * k], ra * k, rb * k); };
  patas(m, k, c.cuerpo, c.cana, [8.4, -8.6], 2.9, alto, fina ? 1.75 : 1.45, q.paso);
  if (!q.buey && q.k > 0.8) m.elipsoide(liso(P.rojoSombra, P.rosado, P.rosado, P.rosado), [-5.4 * k, 0, (alto - 2.2) * k], [2.6 * k, 2.4 * k, 2.2 * k]);
  // Un solo volumen largo, para que las manchas no se corten.
  m.juntas(() => { H(c.cuerpo, [-9.4, 0, zl], [9, 0, zl - 0.2], r, r * 0.96); H(c.cuerpo, [-9.4, 0, zl + 1.4], [-6, 0, zl + 1.6], r * 0.72); if (q.buey) m.elipsoide(c.cuerpo, [8.4 * k, 0, (zl + 3.6) * k], [3.6 * k, 2.6 * k, 3 * k]); });
  H(c.careta ? liso(...BLANCO) : c.cuerpo, [-14, 0, zl + 2], [-14.8, 0, zl - 5.4], 0.75);
  H(c.careta ? liso(...BLANCO) : liso(...RETINTO), [-14.8, 0, zl - 5.4], [-14.8, 0, zl - 7.6], 1.2, 0.9);
  const z = zl + (q.caida ? -1 : 1.6);
  m.juntas(() => H(c.careta ? c.cabeza : c.cuerpo, [10, 0, zl + 0.6], [14.4, 0, z + 1], r * 0.74, r * 0.56));
  m.juntas(() => { H(c.cabeza, [15.4, 0, z + 1.6], [18.2, 0, z - 1.6], 2.7, 2); });
  m.elipsoide(liso(c.hocico), [19.6 * k, 0, (z - 2.7) * k], [1.6 * k, 1.9 * k, 1.5 * k]);
  for (const s of [-1, 1] as const) {
    H(c.cabeza, [14.6, s * 2.2, z + 2.4], [14, s * 4.8, z + 2], 1.05, 0.8);
    m.marca(P.linea, [17 * k, s * 2.4 * k, (z + 1.4) * k], [0.45, s, 0], 1, 0.3);
    if (!q.cuernos) continue;
    // Los de la criolla son largos y para arriba; los del durham, cortos; los del hereford caen.
    const [a, b]: [V3, V3] = q.clave === 'durham' ? [[16, s * 4.2, z + 4.4], [18, s * 4.4, z + 5]] : q.clave === 'hereford' ? [[15.6, s * 5, z + 3.6], [16.4, s * 5.6, z + 1.2]]
      : q.clave === 'criolla' ? [[15.4, s * 5.8, z + 4.6], [15.8, s * 6.8, z + (q.buey ? 9 : 8.4)]] : [[15.6, s * 4.8, z + 4.4], [16.2, s * 5.2, z + 6.8]];
    m.juntas(() => { H(CUERNO, [15, s * 1.8, z + 3.6], a, 0.95, 0.85); H({ ...CUERNO, textura: ({ p }) => (p[2] > 2.2 * k ? P.tierraSombra : 0) }, a, b, 0.85, 0.5); });
  }
  if (q.buey) H(liso(...HOSCO), [12.6, -6, z + 4.4], [12.6, 6, z + 4.4], 1.1);
}

function oveja(m: Modelo, paso: number, esquilada: boolean, maneada: boolean): void {
  const lana: Material = esquilada ? liso(P.calHonda, P.rosado, P.cal, P.hueso) : { ...liso(P.calHonda, P.calSombra, P.cal, P.hueso), textura: ({ u, v }) => (azar(Math.floor(u / 2), Math.floor(v / 2), 9) < 0.3 ? -1 : 0) };
  const cara = liso(P.maderaHonda, P.calHonda, P.calSombra, P.cal), r = esquilada ? 3 : 4.4;
  if (!maneada) patas(m, 1, cara, liso(P.lineaSuave, P.calHonda, P.calHonda, P.calSombra), [4.2, -4.4], 1.9, 5, 0.95, paso);
  else for (const x of [5, 6.4]) m.hueso(cara, [2, 2, 3], [x, 3, 1.2], 0.9);
  const z = maneada ? 3.4 : 6.6;
  m.juntas(() => { m.hueso(lana, [-4.6, 0, z], [3.8, 0, z], r, r * 0.95); if (!esquilada) m.elipsoide(lana, [4.8, 0, z + 2.4], [2.9, 2.9, 2.9]); });
  m.juntas(() => { m.hueso(cara, [6.4, 0, z + 3.4], [9.2, 0, z + 1.6], 1.8, 1.15); });
  if (maneada) m.hueso(liso(P.madera), [4.8, 1.6, 2.4], [6, 4, 2.4], 0.9);
  for (const s of [-1, 1]) { m.hueso(cara, [6, s * 1.4, z + 4], [5.4, s * 3.4, z + 3.4], 0.7); m.marca(P.linea, [7.4, s * 1.5, z + 3.4], [0.4, s, 0], 1, 0.3); }
}

type Perro = 'quieto' | 'echado' | 'ladra' | '1' | '2';
function perro(m: Modelo, pelo: Pelo, segundo: Pelo | null, como: Perro, flaco = false): void {
  const cuerpo = con(pelo, segundo ?? undefined, segundo ? manchas(0.5, 0.7) : undefined), pata = liso(...(segundo ?? pelo));
  const echado = como === 'echado', z = echado ? 2.6 : 6, r = flaco ? 1.9 : 2.5;
  if (echado) for (const s of [-1, 1]) { m.hueso(pata, [3, s * 1.7, 1], [6.6, s * 1.7, 0.9], 0.9); m.hueso(pata, [-3.4, s * 2.2, 1.6], [-0.6, s * 2.6, 0.9], 1.3, 0.8); }
  else patas(m, 1, cuerpo, pata, [3.6, -4], 1.5, 5, 0.8, como === '1' ? 1 : como === '2' ? 2 : 0, pata);
  m.juntas(() => { m.hueso(cuerpo, [-4, 0, z], [3.4, 0, z + 0.3], r * 0.9, r); });
  m.hueso(cuerpo, [-5.6, 0, z + 0.8], echado ? [-7.6, 2.4, 1.6] : [-8.8, 0, z + (como === 'ladra' ? 4.4 : 3)], 0.95, 0.6);
  const cz = z + (echado ? 2.8 : 4);
  m.juntas(() => m.hueso(cuerpo, [3.8, 0, z + 1.4], [5.6, 0, cz], 1.9, 1.7));
  m.juntas(() => { m.elipsoide(cuerpo, [6, 0, cz + 0.6], [2.4, 2.2, 2.1]); m.hueso(segundo ? liso(...segundo) : cuerpo, [7.4, 0, cz + (como === 'ladra' ? 0.8 : 0.1)], [9.6, 0, cz + (como === 'ladra' ? 1.8 : -0.4)], 1.15, 0.9); });
  if (como === 'ladra') m.hueso(liso(P.rosado), [7.4, 0, cz - 0.6], [9, 0, cz - 0.5], 0.9, 0.6);
  m.marca(P.linea, [10.4, 0, cz + (como === 'ladra' ? 2 : -0.1)], [1, 0, 0], 1, 0);
  for (const s of [-1, 1]) { m.hueso(liso(pelo[0], pelo[0], pelo[1], pelo[2]), [5.4, s * 1.6, cz + 2], [5, s * 2.5, cz + (flaco ? 0.6 : 3.2)], 0.95, 0.6); m.marca(P.linea, [7.6, s * 1.6, cz + 1.2], [0.7, s * 0.7, 0], 1, 0.3); }
}

function nandu(m: Modelo, paso: number): void {
  const pluma: Material = { rampa: GRIS, textura: ({ u, v }) => (azar(Math.floor(u / 2), Math.floor(v), 12) < 0.3 ? -1 : 0) }, pata = liso(P.lineaSuave, P.piedraSombra, P.calHonda, P.calHonda);
  for (const s of [-1, 1]) {
    const va = paso ? (paso === 1 ? s : -s) * 3.4 : 0;
    m.juntas(() => { m.hueso(pluma, [0, s * 1.8, 12], [0.8 + va * 0.4, s * 1.8, 7.6], 2, 1); m.hueso(pata, [0.8 + va * 0.4, s * 1.8, 7.6], [-0.6 + va, s * 1.8, 1 + (va > 0 ? 0.8 : 0)], 0.9, 0.8); m.hueso(pata, [-0.6 + va, s * 1.8, 0.8], [2 + va, s * 1.8, 0.7], 0.9, 0.6); });
  }
  m.juntas(() => { m.elipsoide(pluma, [-0.6, 0, 14.4], [6.4, 4.8, 4.4]); m.elipsoide(pluma, [-5, 0, 13.2], [3.4, 3.4, 3.4]); });
  m.juntas(() => { m.hueso(liso(P.linea, P.lineaSuave, P.piedraSombra, P.piedra), [4.4, 0, 15.6], [6.4, 0, 20], 1.7, 1.1); m.hueso(liso(P.lineaSuave, P.piedraSombra, P.piedra, P.piedraLuz), [6.4, 0, 20], [7, 0, 26], 1.1, 1); });
  m.elipsoide(liso(P.lineaSuave, P.piedraSombra, P.piedra, P.piedraLuz), [7.6, 0, 27], [1.8, 1.3, 1.3]);
  m.hueso(liso(P.calHonda, P.tierraSombra), [9, 0, 26.8], [11, 0, 26.2], 0.8, 0.5);
  for (const s of [-1, 1]) m.marca(P.linea, [8.2, s, 27.4], [0.4, s, 0], 1, 0.3);
}

function venado(m: Modelo, paso: number, caido = false): void {
  const pelo = con([P.maderaSombra, P.tierraHonda, P.tierraSombra, P.tierra], BLANCO, ({ n }) => n[2] < -0.5);
  patas(m, 1, pelo, liso(P.tierraHonda, P.tierraHonda, P.tierraSombra, P.tierra), [5.4, -5.4], 1.7, 8.4, 0.9, paso);
  m.juntas(() => { m.hueso(pelo, [-5.4, 0, 10.6], [5, 0, 10.8], 3, 2.9); });
  m.hueso(liso(...BLANCO), [-8, 0, 11.6], [-8.8, 0, 10], 1.1, 0.8);
  const c: V3 = caido ? [12, 0, 11.6] : [9.8, 0, 17];
  m.juntas(() => m.hueso(pelo, [6, 0, 12], c, 2.2, 1.6));
  m.juntas(() => m.hueso(pelo, [c[0] + 0.4, 0, c[2] + 0.4], [c[0] + 3.8, 0, c[2] - 1.2], 1.8, 1));
  m.marca(P.linea, [c[0] + 4.8, 0, c[2] - 1.2], [1, 0, 0], 1, 0);
  for (const s of [-1, 1]) {
    m.hueso(pelo, [c[0] - 0.4, s * 1.4, c[2] + 1.4], [c[0] - 1.2, s * 3.4, c[2] + 2.4], 0.85, 0.5);
    m.juntas(() => { const asta = liso(P.maderaHonda, P.madera, P.calHonda, P.calSombra); m.hueso(asta, [c[0] - 0.4, s * 0.9, c[2] + 1.6], [c[0] - 1.2, s * 2.2, c[2] + 6.8], 0.7, 0.5); m.hueso(asta, [c[0] - 0.8, s * 1.4, c[2] + 3.6], [c[0] + 1.4, s * 1.8, c[2] + 5.4], 0.55, 0.45); });
    m.marca(P.linea, [c[0] + 1.6, s * 1.5, c[2] + 0.6], [0.4, s, 0], 1, 0.3);
  }
}

/** Tatú, mulita y peludo: el mismo caparazón de fajas, cada uno con lo suyo. */
function acorazado(m: Modelo, cual: 'tatu' | 'mulita' | 'peludo', paso: number): void {
  const k = cual === 'mulita' ? 0.8 : 1, pelo: Pelo = cual === 'peludo' ? [P.maderaHonda, P.maderaSombra, P.madera, P.maderaLuz] : cual === 'tatu' ? GRIS : [P.lineaSuave, P.maderaHonda, P.piedraSombra, P.piedra];
  const casco: Material = { rampa: pelo, textura: ({ p, u, v }) => (Math.abs(p[0]) < 3.2 * k ? (Math.floor((p[0] + 20) / (1.1 * k)) % 2 ? -1 : 0) : (Math.floor(u) + Math.floor(v)) % 3 === 0 ? -1 : 0) };
  const cuero = liso(P.maderaHonda, P.calHonda, P.rosado, P.calSombra);
  for (const x of [3.4, -3.4]) for (const s of [-1, 1]) { const va = paso ? ((x > 0) === (s > 0) === (paso === 1) ? 1 : -1) : 0; m.hueso(cuero, [x * k, s * 2.2 * k, 2 * k], [(x + va) * k, s * 2.5 * k, 0.8 * k], 0.9 * k); }
  m.elipsoide(casco, [0, 0, 2.7 * k], [6.4 * k, (cual === 'peludo' ? 4.4 : 3.6) * k, 3.9 * k]);
  if (cual === 'peludo') for (let i = 0; i < 9; i++) { const a = azar(i, 1, 5) * 9 - 4.5, s = i % 2 ? 1 : -1; m.hueso({ ...liso(P.calSombra), blando: true }, [a, s * 3.6, 3.4], [a - 1, s * 5, 3.2], 0.35); }
  m.juntas(() => m.hueso(cual === 'peludo' ? casco : cuero, [5.6 * k, 0, 2.6 * k], [9.4 * k, 0, 1.7 * k], (cual === 'peludo' ? 2 : 1.6) * k, 0.7 * k));
  for (const s of [-1, 1]) { m.hueso(cuero, [5.8 * k, s * k, 3.8 * k], [5 * k, s * 1.4 * k, (cual === 'mulita' ? 7 : 5.8) * k], 0.75 * k, 0.45 * k); m.marca(P.linea, [7.4 * k, s * 1.2 * k, 2.8 * k], [0.5, s, 0], 1, 0.3); }
  m.hueso(cuero, [-6 * k, 0, 2 * k], [(cual === 'peludo' ? -9 : -11.4) * k, 0, 0.8 * k], 1.1 * k, 0.45 * k);
}
function chancho(m: Modelo, paso: number): void {
  const pelo: Material = { rampa: [P.linea, P.linea, P.lineaSuave, P.maderaSombra], textura: ({ u, v }) => (azar(Math.floor(u), Math.floor(v), 77) < 0.16 ? 1 : 0) };
  patas(m, 1, pelo, liso(P.linea, P.linea, P.lineaSuave, P.lineaSuave), [5.4, -5.6], 2.2, 5.4, 1.15, paso);
  m.juntas(() => { m.hueso(pelo, [-5.4, 0, 7.6], [4.6, 0, 8.4], 3.9, 4.4); m.hueso(pelo, [6, 0, 8.6], [10, 0, 7.4], 3.4, 2.6); });
  // El cerdón del lomo, parado.
  m.juntas(() => { for (let i = 0; i < 6; i++) m.hueso(liso(P.linea, P.lineaSuave), [5 - i * 1.8, 0, 12.4 - i * 0.25], [3.8 - i * 1.8, 0, 14.4 - i * 0.35], 0.7, 0.3); });
  m.hueso(pelo, [10, 0, 7.2], [13.2, 0, 5.8], 1.9, 1.5);
  m.elipsoide(liso(P.maderaHonda, P.rosado), [14.4, 0, 5.5], [0.7, 1.5, 1.4]);
  m.hueso(pelo, [-9, 0, 9], [-10.6, 1, 6], 0.6, 0.45);
  for (const s of [-1, 1]) { m.hueso(pelo, [8.4, s * 2, 10], [7.6, s * 3.2, 12.4], 1.1, 0.4); m.hueso(CUERNO, [12.8, s * 1.4, 5], [13.4, s * 2.3, 7], 0.55, 0.35); m.marca(P.pajaLuz, [10.8, s * 2.1, 8.6], [0.5, s, 0], 1, 0.3); }
}

function vibora(m: Modelo, coral: boolean, como: string): void {
  const muerta = como === 'muerta', n = 13;
  const fase = como === 'anda-2' ? Math.PI : 0, largo = como === 'ataca' ? 22 : muerta ? 18 : 17;
  const rosca = como === 'quieta' || como === 'alerta';
  const en = (i: number): V3 => {
    const t = i / n;
    if (rosca) { const a = t * 11.5, r = 5.6 - t * 4; return [Math.cos(a) * r, Math.sin(a) * r, 0.9 + t * 2.2]; }
    return [(t - 0.5) * largo, Math.sin(t * (como === 'ataca' ? 4 : 9) + fase) * (muerta ? 1.4 : como === 'ataca' ? 1.6 : 2.6), 0.9];
  };
  const tono = (i: number): Material => muerta && i % 3 ? liso(P.calHonda, P.calSombra) : coral ? (i % 3 === 0 ? liso(P.linea) : i % 3 === 1 ? liso(P.hueso) : liso(P.rojoSombra, P.rojo, P.rojoLuz)) : i % 2 ? liso(P.maderaHonda, P.maderaSombra) : liso(P.maderaSombra, P.tierraSombra, P.tierra);
  const cuerpo: V3[] = Array.from({ length: n + 1 }, (_, i) => en(i));
  m.juntas(() => { for (let i = 0; i < n; i++) m.hueso({ ...tono(i), blando: true }, cuerpo[i]!, cuerpo[i + 1]!, rosca ? 0.7 + Math.min(i, 4) * 0.12 : 0.5 + Math.min(i, 5) * 0.12, rosca ? 1.15 : 1.1); });
  const f = cuerpo[n]!, alza = como === 'alerta' ? 6 : como === 'ataca' ? 2.4 : 0.6;
  m.juntas(() => { m.hueso(coral ? liso(P.rojoSombra, P.rojo) : liso(P.maderaSombra, P.tierraSombra, P.tierra), f, [f[0] + 1.4, f[1], f[2] + alza], 1.1, 1); m.elipsoide(coral ? liso(P.linea, P.lineaSuave) : liso(P.maderaHonda, P.madera, P.tierraSombra), [f[0] + 2.8, f[1], f[2] + alza + 0.3], [2, 1.4, 1.1]); });
  if (como === 'alerta' || como === 'ataca') m.hueso(liso(P.rojoLuz), [f[0] + 4.6, f[1], f[2] + alza], [f[0] + 7, f[1], f[2] + alza - 0.4], 0.35);
}

const CAIDO = matriz(0, 0, 1.42);
/** Arma el animal de ese nombre en el origen, mirando para +x. false: no es de acá. */
export function armarAnimal(m: Modelo, nombre: string): boolean {
  const p = nombre.split('-'), num = (s: string | undefined): number => Number.parseInt(s ?? '', 10) || 0;
  switch (p[0]) {
    case 'vaca': case 'ternera': {
      const cayo = p[1] === 'caida', resto = p.slice(cayo ? 2 : 1), mestiza = resto[0] === 'mestiza';
      const clave = mestiza ? `mestiza-${resto[1]}` : /^\d/.test(resto[0]!) ? 'criolla' : resto[0]!;
      const cola = resto.slice(mestiza ? 2 : clave === 'criolla' && /^\d/.test(resto[0]!) ? 0 : 1), chica = p[0] === 'ternera';
      const q: Vaca = { clave, pelo: num(cola[0]), paso: num(cola[1]), k: chica ? 0.68 : 1, caida: cayo, cuernos: !chica && !cola[0]!.endsWith('m') && !clave.endsWith('angus') };
      if (cayo) m.en([0, 0, 4.4], CAIDO, () => m.en([0, 0, -10], matriz(0), () => vaca(m, q))); else vaca(m, q);
      return true;
    }
    case 'ternero': vaca(m, { clave: 'criolla', pelo: 1, paso: num(p[1]), k: 0.58, cuernos: false }); if (p[1] === 'atado') m.hueso(liso(P.pajaSombra, P.paja), [8, 0, 9], [15, 0, 0.5], 0.4); return true;
    case 'buey': vaca(m, { clave: 'criolla', pelo: 1, paso: num(p[1]), k: 1.1, cuernos: true, buey: true }); return true;
    case 'oveja': oveja(m, num(p[p.length - 1]), p[1] === 'esquilada', p[1] === 'maneada'); return true;
    case 'perro': {
      if (p[1] === 'flaco') { perro(m, [P.lineaSuave, P.maderaSombra, P.tierraHonda, P.tierraSombra], null, 'quieto', true); return true; }
      const ajeno = p[1] === 'ajeno', como = (p[ajeno ? 2 : 1] ?? 'quieto') as Perro;
      if (ajeno) perro(m, [P.linea, P.linea, P.lineaSuave, P.piedraSombra], BLANCO, como); else perro(m, BAYO, null, como);
      return true;
    }
    case 'nandu': if (p[1] === 'caido') m.en([0, 0, 3.6], CAIDO, () => m.en([0, 0, -11], matriz(0), () => nandu(m, 0))); else nandu(m, num(p[1])); return true;
    case 'venado': if (p[1] === 'caido') m.en([0, 0, 3], CAIDO, () => m.en([0, 0, -9], matriz(0), () => venado(m, 0))); else venado(m, num(p[1])); return true;
    // Panza arriba, que es como quedan.
    case 'tatu': case 'mulita': case 'peludo': { const cual = p[0]; if (p[1] === 'caido') m.en([0, 0, 5.4], matriz(0, 0, Math.PI), () => acorazado(m, cual, 0)); else acorazado(m, cual, num(p[1])); return true; }
    case 'chancho': if (p[1] === 'caido') m.en([0, 0, 3.4], CAIDO, () => m.en([0, 0, -8], matriz(0), () => chancho(m, 0))); else chancho(m, num(p[1])); return true;
    case 'vibora': case 'coral': vibora(m, p[0] === 'coral', p.slice(1).join('-')); return true;
    default: return false;
  }
}
/** null: ese nombre no es de un animal. corte: hasta dónde lo tapa el agua. */
export function dibujarAnimal(nombre: string, rumbo: number, corte?: number): Cuadro | null {
  const m = new Modelo();
  let hay = false;
  m.en([0, 0, 0], matriz(giroDe(rumbo)), () => { hay = armarAnimal(m, nombre); });
  return hay ? m.retrato({ propia: false, ...(corte === undefined ? {} : { corte, sombra: false }) }) : null;
}
