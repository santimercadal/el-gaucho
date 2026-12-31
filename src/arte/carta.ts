/**
 * El mapa de papel: una carta de fines del 1700, en tinta sepia sobre papel viejo. Sin Phaser ni DOM.
 * Lo que no se anduvo ni se contó queda en blanco; los nombres los escribe la escena.
 */
import { Lienzo, azar, ruido } from './lienzo.ts';
import { P } from './paleta.ts';
import { AGUAS, CAMINOS_PAGO, CAMINOS_REALES, COSTA, PUEBLOS, enMapa, tierraEn, type Punto } from '../sim/pais.ts';
import { SITIOS, abierto, type Sitio } from '../sim/sitios.ts';

/** Píxeles de mundo por píxel de carta en la vista general. */
export const ESCALA_CARTA = 420;
/** Margen que se calcula de más, para que el rayado de la costa no dependa del borde. */
const M = 10;
const RIOS = new Set(AGUAS.filter((a) => !a.baja && !a.nombre.startsWith('Arroyo ') && a.nombre !== 'Arroyo del Pago').map((a) => a.nombre));

export type PedidoCarta = {
  escala: number;
  /** Esquina en coordenadas del mundo. */
  x0: number; y0: number; an: number; al: number;
  visto: (x: number, y: number) => boolean;
  /** Los sitios que se dibujan. */
  sabe: ReadonlySet<string>;
  anio: number;
  /** Lo que se anotó encima: rastros y pasos. */
  marcas?: readonly { pos: Punto; signo: keyof typeof SIGNOS_MARCA }[];
};

export function dibujarCarta(o: PedidoCarta): Lienzo {
  const { escala, an, al, visto } = o;
  const l = new Lienzo(an, al);
  // Todo se mide en píxeles de carta desde el origen del mundo: al correr la vista, el papel no nada.
  const cx0 = Math.round(o.x0 / escala);
  const cy0 = Math.round(o.y0 / escala);
  const w = an + M * 2;
  const h = al + M * 2;

  // Tierra o agua, por renglones: los cruces con la costa de cada fila.
  const tierra = new Uint8Array(w * h);
  const cruces: number[] = [];
  for (let j = 0; j < h; j++) {
    const y = (cy0 + j - M + 0.5) * escala;
    cruces.length = 0;
    for (let k = 1; k < COSTA.length; k++) {
      const a = COSTA[k - 1]!;
      const b = COSTA[k]!;
      if (a.y > y !== b.y > y) cruces.push(a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y));
    }
    cruces.sort((a, b) => a - b);
    for (let k = 0; k + 1 < cruces.length; k += 2) {
      const desde = Math.max(0, Math.ceil(cruces[k]! / escala - 0.5) - cx0 + M);
      const hasta = Math.min(w, Math.ceil(cruces[k + 1]! / escala - 0.5) - cx0 + M);
      if (hasta > desde) tierra.fill(1, j * w + desde, j * w + hasta);
    }
  }
  // Cuánto falta hasta la tierra, para rayar el agua.
  const lejos = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) lejos[i] = tierra[i] ? 0 : 60;
  for (const paso of [1, -1]) {
    for (let k = 0; k < w * h; k++) {
      const i = paso > 0 ? k : w * h - 1 - k;
      if (!lejos[i]) continue;
      const x = i % w;
      let d = lejos[i]!;
      const mirar = (j: number, cuesta: number): void => { if (j >= 0 && j < w * h && lejos[j]! + cuesta < d) d = lejos[j]! + cuesta; };
      if (x - paso >= 0 && x - paso < w) mirar(i - paso, 2);
      mirar(i - paso * w, 2);
      if (x > 0) mirar(i - paso * w - 1, 3);
      if (x < w - 1) mirar(i - paso * w + 1, 3);
      lejos[i] = d;
    }
  }

  // Lo conocido, con el borde de mancha.
  const sabido = new Uint8Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const cx = cx0 + i - M;
      const cy = cy0 + j - M;
      const dx = (ruido(cx, cy, 9, 301) - 0.5) * 9 + (ruido(cx, cy, 3, 302) - 0.5) * 2.5;
      const dy = (ruido(cx, cy, 9, 303) - 0.5) * 9 + (ruido(cx, cy, 3, 304) - 0.5) * 2.5;
      if (visto((cx + 0.5 + dx) * escala, (cy + 0.5 + dy) * escala)) sabido[j * w + i] = 1;
    }
  const se = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < an && y < al && sabido[(y + M) * w + x + M] === 1;
  const seco = (x: number, y: number): boolean => x >= -M && y >= -M && x < an + M && y < al + M && tierra[(y + M) * w + x + M] === 1;

  // El papel, y sobre él la costa.
  for (let y = 0; y < al; y++)
    for (let x = 0; x < an; x++) {
      const i = (y + M) * w + x + M;
      const cx = cx0 + x;
      const cy = cy0 + y;
      const grano = azar(cx, cy, 311);
      const mancha = ruido(cx, cy, 38, 312) * 0.75 + ruido(cx, cy, 11, 313) * 0.25 + (grano - 0.5) * 0.09;
      // En blanco, el papel es más claro; lo conocido lleva una aguada encima.
      let q: number = sabido[i]
        ? mancha < 0.27 ? P.papelSombra : mancha > 0.7 ? P.papelLuz : P.papel
        : mancha < 0.24 ? P.papel : P.papelLuz;
      // Fibras y pecas de humedad
      if (azar(cx >> 2, cy, 314) < 0.012) q = q === P.papelLuz ? P.papel : P.papelSombra;
      if (grano < 0.0012) q = P.papelHondo;
      const orilla = tierra[i] ? !tierra[i - 1] || !tierra[i + 1] || !tierra[i - w] || !tierra[i + w] : false;
      if (sabido[i]) {
        if (!tierra[i]) {
          const d = lejos[i]! / 2;
          q = P.papelMar;
          // Rayado de agua: líneas que copian la costa, cada vez más cortadas.
          if (d > 1.5 && d <= 2.5) q = P.tintaAzulSuave;
          else if (d > 4 && d <= 5 && (cx + cy) % 5 < 3) q = P.tintaAzulSuave;
          else if (d > 7.5 && d <= 8.5 && (cx + cy * 2) % 7 < 2) q = P.tintaAzulSuave;
          else if (d > 11 && cy % 7 === 0 && azar(Math.floor((cx + cy * 3) / 6), cy, 315) < 0.14) q = P.tintaAzulSuave;
        } else if (orilla) q = P.tinta;
        // La tinta se corre hacia adentro de la tierra.
        else if (seco(x - 1, y - 1) !== seco(x + 1, y + 1) || !tierra[i - 2] || !tierra[i + 2] || !tierra[i - 2 * w] || !tierra[i + 2 * w]) q = P.papelSombra;
        // Matitas de pasto, a pluma.
        else if (azar(cx >> 2, cy >> 2, 316) < 0.07 && (cy & 3) === 1 && (cx & 3) !== 3 && ((cx & 1) === 0)) q = P.papelHondo;
      } else if (orilla && (cx + cy) % 4 !== 0) q = P.papelHondo;
      // El borde de la mancha: la aguada se junta y se corre un poco hacia el blanco.
      const junto = (d: number): boolean => sabido[i - d] === 1 || sabido[i + d] === 1 || sabido[i - d * w] === 1 || sabido[i + d * w] === 1;
      const borde = sabido[i] ? !sabido[i - 2] || !sabido[i + 2] || !sabido[i - 2 * w] || !sabido[i + 2 * w] : false;
      if (borde && !orilla) q = P.papelSombra;
      else if (!sabido[i] && !orilla && (junto(1) || (junto(3) && grano < 0.45))) q = P.papelSombra;
      l.px[y * an + x] = q;
    }

  // Meridianos y paralelos, apenas.
  const origen = enMapa(-57, -33);
  for (let k = -3; k <= 6; k++) {
    const x = Math.round((origen.x + k * 22458) / escala) - cx0;
    const y = Math.round((origen.y + k * 26640) / escala) - cy0;
    for (let j = 0; j < al; j++) if ((cy0 + j) % 4 === 0 && x >= 0 && x < an) l.punto(x, j, P.papelHondo);
    for (let i = 0; i < an; i++) if ((cx0 + i) % 4 === 0 && y >= 0 && y < al) l.punto(i, y, P.papelHondo);
  }

  /** Recorre una línea del mundo píxel a píxel de carta. s: cuánto lleva andado, para los punteados. */
  const trazar = (linea: readonly Punto[], fn: (x: number, y: number, s: number, dx: number, dy: number) => void): void => {
    let andado = 0;
    for (let k = 1; k < linea.length; k++) {
      const ax = linea[k - 1]!.x / escala - cx0;
      const ay = linea[k - 1]!.y / escala - cy0;
      const bx = linea[k]!.x / escala - cx0;
      const by = linea[k]!.y / escala - cy0;
      const largo = Math.hypot(bx - ax, by - ay);
      if (Math.max(ax, bx) >= -3 && Math.min(ax, bx) <= an + 3 && Math.max(ay, by) >= -3 && Math.min(ay, by) <= al + 3) {
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
        for (let t = 0; t < n; t++) fn(Math.floor(ax + ((bx - ax) * t) / n), Math.floor(ay + ((by - ay) * t) / n), andado + (largo * t) / n, bx - ax, by - ay);
      }
      andado += largo;
    }
  };

  // El agua dulce, en tinta azulada. Los ríos grandes se insinúan aunque no se hayan visto.
  const cerca = escala < 260;
  for (const a of AGUAS) {
    if (a.baja && !cerca) continue;
    const grande = RIOS.has(a.nombre) && a.ancho >= 24;
    if (!grande && !cerca && a.ancho < 16) continue;
    const grueso = grande ? Math.max(a.ancho >= 38 ? 2 : 1, Math.round((a.ancho * 2) / escala)) + (cerca && a.ancho >= 30 ? 1 : 0) : 1;
    trazar(a.l, (x, y, s, dx, dy) => {
      for (let k = 0; k < grueso; k++) {
        const px = x + (Math.abs(dy) > Math.abs(dx) ? k : 0);
        const py = y + (Math.abs(dy) > Math.abs(dx) ? 0 : k);
        if (!seco(px, py) || px < 0 || py < 0 || px >= an || py >= al) continue;
        if (se(px, py)) {
          if (a.baja) { if (Math.floor(s) % 4 < 2) l.punto(px, py, P.tintaAzulSuave); }
          else l.punto(px, py, grande || cerca ? P.tintaAzul : P.tintaAzulSuave);
        } else if (grande && k === 0 && Math.floor(s) % 3 === 0) l.punto(px, py, P.tintaAzulSuave);
      }
    });
  }

  // Sierras, palmares y bañados: cada uno con su signo, en una grilla corrida.
  const chico = !cerca;
  const gx = chico ? 10 : 17;
  const gy = chico ? 7 : 12;
  for (let fila = Math.floor((cy0 - gy) / gy); fila * gy < cy0 + al + gy; fila++)
    for (let col = Math.floor((cx0 - gx * 2) / gx); col * gx < cx0 + an + gx; col++) {
      const x = col * gx + (fila & 1) * (gx >> 1) + Math.floor(azar(col, fila, 321) * (gx / 3)) - cx0;
      const y = fila * gy + Math.floor(azar(col, fila, 322) * (gy / 3)) - cy0;
      const t = tierraEn((x + cx0) * escala, (y + cy0) * escala);
      if (t.sierra < 0.3 && t.banado < 0.45 && t.palmar < 0.4) continue;
      if (!se(x, y) || !seco(x - 4, y) || !seco(x + 4, y)) continue;
      const poner = (i: number, j: number, q: number): void => { if (se(x + i, y + j) && seco(x + i, y + j)) l.punto(x + i, y + j, q); };
      if (t.sierra >= 0.3) {
        if (t.sierra < 0.55 && azar(col, fila, 323) < 0.45) continue;
        monte(poner, (chico ? 4 : 7) + (t.sierra > 0.75 && azar(col, fila, 324) < 0.5 ? 1 : 0) - (t.sierra < 0.5 ? 1 : 0));
      } else if (t.banado >= 0.45) signo(poner, chico ? BANADO : BANADO_GRANDE);
      else signo(poner, chico ? PALMA : PALMA_GRANDE);
    }

  // Caminos: línea de puntos; de cerca, de rayitas. Los no andados, en tinta suave.
  for (const c of [...CAMINOS_REALES, ...CAMINOS_PAGO.slice(0, 1)])
    trazar(c, (x, y, s) => {
      if (seco(x, y) && x >= 0 && y >= 0 && x < an && y < al && (cerca ? Math.floor(s) % 5 < 3 : Math.floor(s) % 3 === 0)) l.punto(x, y, se(x, y) ? P.tinta : P.tintaSuave);
    });

  // Los lugares. Primero los chicos, para que los pueblos queden encima.
  const lugares = SITIOS.filter((s) => o.sabe.has(s.id) && abierto(s, o.anio)).sort((a, b) => peso(a) - peso(b) || a.pos.y - b.pos.y);
  for (const s of lugares) {
    const x = Math.floor(s.pos.x / escala) - cx0;
    const y = Math.floor(s.pos.y / escala) - cy0;
    if (x < -12 || y < -12 || x > an + 12 || y > al + 12) continue;
    estampar(l, x, y, filasDe(s, cerca));
  }
  // Lo anotado a mano va antes que los lugares: un pueblo no se tapa.
  // De lejos sería un borrón: solo de cerca.
  const poner = (casas: boolean): void => { for (const q of o.marcas ?? []) if ((q.signo === 'rancho' || q.signo === 'hogar') === casas) estampar(l, Math.floor(q.pos.x / escala) - cx0, Math.floor(q.pos.y / escala) - cy0, SIGNOS_MARCA[q.signo]); };
  if (cerca) poner(false);
  // El pago propio.
  estampar(l, Math.floor(1024 / escala) - cx0, Math.floor(768 / escala) - cy0, cerca ? PAGO_GRANDE : PAGO);
  // Tus ranchos se ven siempre: son a donde se vuelve.
  poner(true);
  return l;
}

/** Un cerro a pluma: la ladera de luz limpia y la otra rayada. */
function monte(poner: (i: number, j: number, q: number) => void, alto: number): void {
  for (let j = 0; j < alto; j++) {
    const m = j + Math.floor(j / 3);
    for (let i = -m + 1; i < m; i++) poner(i, j - alto + 2, i > 0 && (i + j) % 2 === 0 ? P.tintaSuave : P.papelLuz);
    poner(-m, j - alto + 2, P.tintaSuave);
    poner(m, j - alto + 2, P.tinta);
    if (j > 1) poner(m - 1, j - alto + 2, P.tintaSuave);
  }
}
const BANADO = ['..s....', '.s.s.s.', 'aaaaaaa', '.......', '..aaaa.'];
const BANADO_GRANDE = ['...s.......', '.s.s.s.....', '..sss...s..', 'aaaaaaasss.', '.....aaaaaa', '..aaaa.....'];
const PALMA = ['.s.s.', 's.s.s', '..t..', '..t..', '.ttt.'];
const PALMA_GRANDE = ['.ss...ss.', 's..sss..s', '..ss.ss..', '.s..t..s.', '....t....', '....t....', '....t....', '..ttttt..'];
function signo(poner: (i: number, j: number, q: number) => void, filas: string[]): void {
  const col: Record<string, number> = { s: P.tintaSuave, t: P.tinta, a: P.tintaAzul };
  filas.forEach((f, j) => { for (let i = 0; i < f.length; i++) if (f[i] !== '.') poner(i - (f.length >> 1), j - (filas.length >> 1), col[f[i]!]!); });
}

// Signos de lugares: t tinta, r teja, c claro, s sepia.
/** Cuernos, herradura, las dos orillas con las piedras del paso, y la cruz del que no se pasa. */
const SIGNOS_MARCA = {
  tropa: ['t.....t', 't.....t', '.t...t.', '..ttt..', '..tst..', '...t...'],
  baguales: ['.ttt.', 't...t', 't...t', 't...t', 's...s'],
  paso: ['ttttttt', '.......', '.s.s.s.', '.......', 'ttttttt'],
  cerrado: ['rr...rr', '.rr.rr.', '..rrr..', '.rr.rr.', 'rr...rr'],
  // Tus ranchos. Donde vivís, con humo y el techo pintado.
  rancho: ['....t....', '..ttctt..', '.tccccct.', 'ttttttttt', '.tcctcct.', '.tcctcct.', '.ttttttt.'],
  hogar: ['......s..', '.......s.', '....t.s..', '..ttrtt..', '.trrrrrt.', 'ttttttttt', '.tcctcct.', '.tcctcct.', '.ttttttt.'],
};
const PLAZA_FUERTE = [
  '....t....',
  'tt.trt.tt',
  'trttrttrt',
  '.trrcrrt.',
  '.trcccrt.',
  'ttrcccrtt',
  '.trrrrrt.',
  'trttttrrt',
  'tt.....tt',
];
const PLAZA_FUERTE_GRANDE = [
  '......t......',
  '......t......',
  'tt...ttt...tt',
  'trtttrrrtttrt',
  '.trrrrtrrrrt.',
  '.trcctrtcctt.',
  '.trcccccccrt.',
  'ttrcrrcrrcrtt',
  '.trccccccert.',
  '.trrrrrrrrrt.',
  'trtttttttttrt',
  'tt.........tt',
];
const VILLA = ['...t...', '..ttt..', '...t...', '..trt..', '.trrrtt', 'tcccctr', 'tctcttc', 'ttttttt'];
const VILLA_GRANDE = ['....t......', '...ttt.....', '....t......', '...trt.....', '..trrrt....', '.trrrrrt.t.', '.tccccct.tt', '.tcctcctrrr', 'ttcctcctccc', 'ttttttttttt'];
const CASERIO = ['..t....', '.trt...', 'trrrtt.', 'tccctrt', 'tctctct', 'ttttttt'];
const CASERIO_GRANDE = ['...t.......', '...tt......', '...t.......', '..trt......', '.trrrt..t..', 'trrrrrttrt.', 'tcccccrrrrt', 'tctcctcctct', 'ttttttttttt'];
const POSTA = ['.trr.', '.trr.', '.t...', 'ttt..'];
const POSTA_GRANDE = ['..trrrr', '..trrr.', '..trrrr', '..t....', '..t....', '.ttt...', 'ttttt..'];
const ESTANCIA = ['..t....', '.trt...', 'tcccts.', 'ttttt.s', '.s.s.s.'];
const ESTANCIA_GRANDE = ['...t.......', '..trt......', '.trrrt.....', 'trrrrrt....', '.tctct.s.s.', '.tttttssss.', '.......s.s.', '.....s.s.s.'];
const TOLDOS = ['...tt....', '..tsst...', '.ttsstt..', 'tsstttsst', 'tsstttsst'];
const TOLDOS_GRANDE = ['.....ttt.....', '....tssst....', '...tsssst....', '...tsttsst...', '.ttttttsttt..', 'tsssttttssst.', 'tsttst.tsttst', 'tsttst.tsttst'];
const PAGO = ['..t..', '.ttt.', 'ttttt', '.tct.', '.ttt.'];
const PAGO_GRANDE = ['....t....', '...trt...', '..trrrt..', '.trrrrrt.', 'ttcccccct', '.tcctcct.', '.tcctcct.', '.ttttttt.'];

const talle = (s: Sitio): number => PUEBLOS.find((p) => p.id === s.id)?.talle ?? 0;
/** Cuánto importa un lugar: las plazas grandes arriba de todo. */
export const peso = (s: Sitio): number => (s.clase === 'pueblo' ? 3 + talle(s) : s.clase === 'toldos' ? 2 : s.clase === 'posta' ? 1 : 0);
function filasDe(s: Sitio, grande: boolean): string[] {
  if (s.clase === 'posta') return grande ? POSTA_GRANDE : POSTA;
  if (s.clase === 'estancia') return grande ? ESTANCIA_GRANDE : ESTANCIA;
  if (s.clase === 'toldos') return grande ? TOLDOS_GRANDE : TOLDOS;
  const t = talle(s);
  if (t === 3) return grande ? PLAZA_FUERTE_GRANDE : PLAZA_FUERTE;
  if (t === 2) return grande ? VILLA_GRANDE : VILLA;
  return grande ? CASERIO_GRANDE : CASERIO;
}
/** Un signo centrado en (x, y), con un halo de papel para que se despegue de ríos y caminos. */
function estampar(l: Lienzo, x: number, y: number, filas: string[]): void {
  const col: Record<string, number> = { t: P.tinta, s: P.tintaSuave, r: P.teja, c: P.papelLuz, e: P.papelLuz };
  const an = filas[0]!.length;
  const x0 = x - (an >> 1);
  const y0 = y - (filas.length >> 1);
  const lleno = (i: number, j: number): boolean => (filas[j]?.[i] ?? '.') !== '.';
  for (let j = -1; j <= filas.length; j++)
    for (let i = -1; i <= an; i++)
      if (lleno(i, j)) l.punto(x0 + i, y0 + j, col[filas[j]![i]!]!);
      else if (lleno(i - 1, j) || lleno(i + 1, j) || lleno(i, j - 1) || lleno(i, j + 1)) l.punto(x0 + i, y0 + j, P.papelLuz);
}

/** La rosa de los vientos, con el norte marcado. Fondo transparente. */
export function rosaDeLosVientos(): Lienzo {
  const L = 49;
  const c = 24;
  const l = new Lienzo(L, L);
  const cy = c + 2;
  // Aros
  for (let y = 0; y < L; y++)
    for (let x = 0; x < L; x++) {
      const d = Math.hypot(x - c, y - cy);
      if (d <= 17.5) l.punto(x, y, d > 16.5 ? P.tinta : d > 14.5 ? (Math.floor((Math.atan2(y - cy, x - c) / Math.PI) * 16 + 32) % 2 ? P.tintaSuave : P.papelLuz) : d > 13.5 ? P.tinta : P.papel);
    }
  /** Una punta partida al medio: una mitad en tinta y la otra clara. */
  const punta = (ang: number, largo: number, ancho: number): void => {
    const ux = Math.cos(ang);
    const uy = Math.sin(ang);
    for (let y = 0; y < L; y++)
      for (let x = 0; x < L; x++) {
        const a = (x - c) * ux + (y - cy) * uy;
        const b = (y - cy) * ux - (x - c) * uy;
        if (a < 0 || a > largo) continue;
        const medio = ancho * (1 - a / largo);
        if (Math.abs(b) > medio + 0.3) continue;
        l.punto(x, y, Math.abs(b) > medio - 0.8 ? P.tinta : b > 0 ? P.tintaSuave : P.papelLuz);
      }
  };
  for (let k = 0; k < 4; k++) punta(Math.PI / 4 + (k * Math.PI) / 2, 17, 4);
  for (let k = 0; k < 4; k++) punta((k * Math.PI) / 2, 21, 5);
  l.elipse(c - 3, cy - 3, 7, 7, P.tinta);
  l.elipse(c - 2, cy - 2, 5, 5, P.teja);
  l.punto(c - 1, cy - 1, P.papelLuz);
  // La N sobre la punta del norte
  ['t...t', 'tt..t', 't.t.t', 't..tt', 't...t'].forEach((f, j) => { for (let i = 0; i < f.length; i++) if (f[i] === 't') l.punto(c - 2 + i, j, P.tinta); });
  return l;
}

/** El marco: filete doble con la graduación en blanco y negro y los esquineros. El centro queda transparente. */
export function marcoDeCarta(an: number, al: number): Lienzo {
  const l = new Lienzo(an, al);
  const G = 9;
  for (let y = 0; y < al; y++)
    for (let x = 0; x < an; x++) {
      const d = Math.min(x, y, an - 1 - x, al - 1 - y);
      if (d >= G) continue;
      // A lo largo del lado se alternan los tramos de la graduación.
      const largo = Math.min(x, an - 1 - x) === d ? y : x;
      let q: number = P.papel;
      if (d === 0) q = P.tinta;
      else if (d === 1) q = P.papelLuz;
      else if (d === 2 || d === 6) q = P.tinta;
      else if (d > 2 && d < 6) q = Math.floor(largo / 12) % 2 ? P.tintaSuave : P.papelLuz;
      else if (d === 7) q = P.papelSombra;
      else if (d === 8) q = P.tintaSuave;
      l.punto(x, y, q);
    }
  for (const [x, y] of [[0, 0], [an - G, 0], [0, al - G], [an - G, al - G]] as [number, number][]) {
    l.rect(x, y, G, G, P.tinta);
    l.rect(x + 1, y + 1, G - 2, G - 2, P.papelLuz);
    l.elipse(x + 2, y + 2, 5, 5, P.tinta);
    l.punto(x + 4, y + 4, P.teja);
  }
  return l;
}
