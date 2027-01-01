/**
 * El suelo en isométrico, píxel por píxel: a cada punto del mundo le toca uno de pantalla, u = x − y, v = (x + y) / 2,
 * y los trozos vecinos calzan sin costura. Lo que tiene rumbo (surcos, calles, tablas) sigue los ejes del mundo; el grano,
 * los reflejos y las matas van derechos en pantalla.
 * Todo sale de funciones del punto; lo que se calcula por bloques son cotas, nunca valores aproximados.
 */
import { Lienzo, azar, ruido } from './lienzo.ts';
import { CAMPO_DE, P } from './paleta.ts';
import { TIPOS } from '../sim/cosas.ts';
import { CASAS, OBJETOS, PASO, RADIO_PASO, espesura, orillaAgua, orillaCamino } from '../sim/mapa.ts';
import { CAMINOS_REALES, PASOS_RIO, enMapa, type Paso } from '../sim/pais.ts';
import { CALLES, FILAS, MUELLE, MURO_X, PLAZA, PORTONES, enCiudad, enCiudadela, enMuelle } from '../sim/traza.ts';
import { SITIOS, abierto, type Sitio } from '../sim/sitios.ts';
import { LEJOS, hondoEnPaso, orillaCosta, orillaHonda, tierraAhi } from '../sim/terreno.ts';

const M = 8; // margen para mirar vecinos
const B = 16; // lado del bloque para las cotas, alineado al mundo

// ───────────────────────── Ruido ─────────────────────────

/** El mismo ruido() de lienzo, recordando la última celda: bit por bit igual y mucho más barato de a filas. */
function ondas(escala: number, semilla: number): (x: number, y: number) => number {
  let ci = NaN;
  let cj = NaN;
  let p = 0, q = 0, r = 0, t = 0;
  return (x, y) => {
    const u = x / escala;
    const v = y / escala;
    const i = Math.floor(u);
    const j = Math.floor(v);
    if (i !== ci || j !== cj) {
      ci = i; cj = j;
      p = azar(i, j, semilla); q = azar(i + 1, j, semilla); r = azar(i, j + 1, semilla); t = azar(i + 1, j + 1, semilla);
    }
    const du = u - i;
    const dv = v - j;
    const a = du * du * (3 - 2 * du);
    const b = dv * dv * (3 - 2 * dv);
    const arriba = p + (q - p) * a;
    return arriba + (r + (t - r) * a - arriba) * b;
  };
}

/** Mínimo y máximo exactos del ruido en un rectángulo: dentro de cada celda los extremos están en las esquinas. */
function cotas(x0: number, y0: number, x1: number, y1: number, escala: number, semilla: number): [number, number] {
  let min = 1;
  let max = 0;
  for (let y = y0; ; y = Math.min(y1, (Math.floor(y / escala) + 1) * escala)) {
    for (let x = x0; ; x = Math.min(x1, (Math.floor(x / escala) + 1) * escala)) {
      const v = ruido(x, y, escala, semilla);
      if (v < min) min = v;
      if (v > max) max = v;
      if (x >= x1) break;
    }
    if (y >= y1) break;
  }
  return [min, max];
}

/** Ruido de manchas con las coordenadas torcidas: bordes orgánicos, sin lados rectos. */
function manchas(escala: number, semilla: number): (x: number, y: number) => number {
  const tx = ondas(17, semilla + 100);
  const ty = ondas(17, semilla + 101);
  const gruesa = ondas(escala, semilla);
  const fina = ondas(19, semilla + 1);
  return (x, y) => gruesa(x + (tx(x, y) - 0.5) * 22, y + (ty(x, y) - 0.5) * 22) * 0.8 + fina(x, y) * 0.2;
}
/** Cotas de una mancha en un bloque de B×B que empieza en (x, y). */
function cotasMancha(x: number, y: number, escala: number, semilla: number): [number, number] {
  const [a, b] = cotas(x - 11, y - 11, x + B + 10, y + B + 10, escala, semilla);
  const [c, d] = cotas(x, y, x + B - 1, y + B - 1, 19, semilla + 1);
  return [a * 0.8 + c * 0.2, b * 0.8 + d * 0.2];
}

const loma = manchas(40, 45);
const pelado = manchas(24, 47);
const manchaSeca = manchas(120, 13);
const manchaClara = manchas(56, 11);
const manchaOscura = manchas(72, 15);
const manchaSierra = manchas(90, 31);
const manchaBanado = manchas(70, 35);
const manchaPalmar = manchas(80, 39);
const charco = manchas(46, 37);
const anchoPlaya = manchas(70, 41);
const esSeco = (x: number, y: number): boolean => manchaSeca(x, y) > 0.69;
const esClaro = (x: number, y: number): boolean => manchaClara(x, y) > 0.69;
const esOscuro = (x: number, y: number): boolean => manchaOscura(x, y) < 0.25;

const bordeVado = ondas(9, 61);
const quiebre = ondas(27, 85);
const deshilado = ondas(13, 71);
const bordePisado = ondas(11, 74);
const tonoPisado = ondas(14, 81);
const costaX = ondas(40, 7);
const costaY = ondas(40, 8);
const ondaVado = ondas(11, 62);
const arenaVado = ondas(8, 64);
const hondura = ondas(16, 56);
const camLuz = ondas(30, 21);
const camSurco = ondas(9, 22);
const bordeCamino = ondas(7, 517);
const camPasto = ondas(17, 23);
const ola = ondas(26, 43);
const cresta = ondas(34, 44);

/** La distancia a la costa con la misma torcedura que orillaAgua. */
const costa = (x: number, y: number): number => orillaCosta(x + (costaX(x, y) - 0.5) * 26, y + (costaY(x, y) - 0.5) * 26);
/** Cuánto entra la arena tierra adentro: de 40 a 100 px, sin línea derecha. */
const playa = (x: number, y: number): number => 30 + anchoPlaya(x, y) * 80;
const PLAYA_MAX = 112;

/** Cuánto monte hay, con el borde deshilachado: de ahí para arriba el piso se oscurece. */
const bajoMonte = (x: number, y: number): number => espesura(x, y) + (deshilado(x, y) - 0.5) * 0.22 + (azar((x - y) >> 1, (x + y) >> 2, 72) - 0.5) * 0.06;

/** Las hileras de la viña y dónde hay tierra pisada: delante de cada casa. */
const HILERAS = [...new Set(OBJETOS.filter((o) => o.tipo === 'parra').map((o) => o.y))].map((y) => {
  const xs = OBJETOS.filter((o) => o.tipo === 'parra' && o.y === y).map((o) => o.x);
  return { y, x0: Math.min(...xs) - 26, x1: Math.max(...xs) + 26 };
});
const labrado = (x: number, y: number): number => {
  for (const h of HILERAS) {
    if (y < h.y - 12 || y > h.y + 11 || x < h.x0 - 8 || x > h.x1 + 8) continue;
    const corre = Math.floor(ruido(x, y, 8, 73) * 5) - 2;
    const d = y - h.y + corre;
    if (x < h.x0 + corre * 3 || x > h.x1 + corre * 3 || d < -9 || d > 7) continue;
    // Tierra carpida: terrones sueltos y un surco cortado al pie de las cepas
    const n = azar((x - y) >> 1, (x + y) >> 1, 82);
    if ((d < -6 || d > 4) && n < 0.4) return 0;
    if (d >= -2 && d <= 0 && n < 0.7) return P.tierraHonda;
    return n < 0.22 ? P.tierraHonda : n > 0.88 ? P.tierraLuz : n > 0.6 ? P.tierra : P.tierraSombra;
  }
  return 0;
};
const pisado = (x: number, y: number): boolean =>
  CASAS.some((c) => Math.abs(x - c.x) < 72 && Math.abs(y - c.y - 10) < 31 && Math.hypot((x - c.x) / 52, (y - c.y - 10) / 22) + (bordePisado(x, y) - 0.5) * 0.7 < 1);

/** Piso del monte: hoja caída, palitos y manchas de sombra. */
const sombraMonte = manchas(34, 75);
function pisoDeMonte(x: number, y: number, cuanto: number): number {
  const sombra = sombraMonte(x, y);
  let q: number = cuanto > 0.3 ? (sombra < 0.42 ? P.hojaHonda : P.pastoHondo) : sombra < 0.45 ? P.pastoHondo : P.pastoSombra;
  // Hojas: rombitos de 2 o 3 px en una grilla corrida
  const u = x - y;
  const v = (x + y) >> 1;
  const cy = Math.floor(v / 4);
  const cx = Math.floor((u + cy * 3) / 5);
  if (azar(cx, cy, 76) < 0.2 + cuanto * 0.35) {
    const dx = u + cy * 3 - cx * 5 - 1;
    const dy = v - cy * 4 - 1;
    const hoja = [P.secoSombra, P.tierraSombra, P.hojaSombra, P.tierraHonda, P.maderaSombra, P.hojaSombra][Math.floor(azar(cx, cy, 77) * 6)]!;
    if ((dy === 0 && dx >= 0 && dx <= 2) || (dy === 1 && dx >= 1 && dx <= (azar(cx, cy, 78) < 0.5 ? 3 : 2))) q = hoja;
  }
  if (azar(x, y, 79) < 0.008) q = P.seco;
  return q;
}

// ───────────────────────── La tierra pisada de los lugares ─────────────────────────

/** Un óvalo (o un cuadro de puntas redondas, si es plaza) o una senda con medio ancho rx. */
type Huella = { x: number; y: number; rx: number; ry: number; plaza?: boolean; bx?: number; by?: number };

const PISAN: Partial<Record<keyof typeof TIPOS, [number, number, number]>> = {
  // medio ancho, medio alto, corrimiento hacia abajo
  rancho: [52, 24, 6], azotea: [60, 26, 6], pulperia: [74, 30, 8], capilla: [52, 30, 6], iglesia: [82, 36, 8], toldo: [40, 20, 4],
  horno: [24, 14, 4], pozo: [24, 14, 2], palenque: [34, 16, 6], fogon: [22, 14, 2], estaqueado: [26, 16, 0], porton: [60, 34, 14], carreta: [46, 18, 2], ombu: [30, 14, 2], corral: [15, 12, 2], garita: [20, 12, 4],
};

function puntoDelCamino(x: number, y: number, hasta: number): [number, number] | null {
  let mejor = hasta;
  let r: [number, number] | null = null;
  for (const l of CAMINOS_REALES)
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1]!;
      const b = l[i]!;
      if (Math.min(a.x, b.x) - mejor > x || Math.max(a.x, b.x) + mejor < x || Math.min(a.y, b.y) - mejor > y || Math.max(a.y, b.y) + mejor < y) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const s = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(x - a.x - dx * s, y - a.y - dy * s);
      if (d < mejor) { mejor = d; r = [a.x + dx * s, a.y + dy * s]; }
    }
  return r;
}

// ───────────────────────── Montevideo adentro de los muros ─────────────────────────

const manchaCalle = manchas(34, 131);
/** La vereda: lajas gastadas, cada una de su tono, y el cordón de piedra con su canto en sombra. */
function vereda(u: number, v: number, alto: number): number {
  if (v === alto - 1) return P.lineaSuave;
  if (v === alto - 2) return (((u % 11) + 11) % 11) === 0 ? P.lineaSuave : P.piedraSombra;
  if (v === alto - 3) return (((u % 11) + 11) % 11) === 0 ? P.piedraSombra : P.hueso;
  const largo = 13, n = Math.floor(u / largo);
  const k = u - n * largo;
  const tono = azar(n, Math.floor(v / alto), 132);
  const base = tono < 0.18 ? P.piedra : tono < 0.34 ? P.calHonda : P.piedraLuz;
  if (k === 0) return P.piedraSombra;
  // La esquina saltada, la rajadura, el brillo de tanto pisar.
  if (k <= 2 && v >= alto - 5 && azar(n, 1, 133) < 0.3) return P.piedraSombra;
  if (azar(n, 2, 133) < 0.22 && k === 5 + ((v >> 1) & 1)) return P.piedraSombra;
  if (v === 0 || k === 1) return P.hueso;
  return azar(u >> 1, v >> 1, 134) < 0.07 ? (base === P.piedraLuz ? P.cal : P.piedraLuz) : base;
}
/** Empedrado de canto rodado: piedras redondeadas de 7×5 trabadas, con luz arriba y sombra abajo; ralean donde pasa la carreta. */
function empedrado(x: number, y: number): number {
  const fila = Math.floor(y / 5);
  const a = x + (fila & 1) * 3 + Math.floor(azar(fila, 3, 130) * 3);
  const col = Math.floor(a / 7);
  const u = a - col * 7, v = y - fila * 5;
  const tierra = azar((x - y) >> 1, (x + y) >> 2, 134) < 0.12 ? P.tierraSombra : P.tierra;
  if (azar(col, fila, 133) < 0.07 + Math.max(0, manchaCalle(x, y) - 0.55) * 4) return tierra;
  // La junta, con las cuatro puntas redondeadas.
  const chica = azar(col, fila, 131) < 0.3 ? 1 : 0;
  if (v === 4 || u >= 6 - chica || ((u === 0 || u === 5 - chica) && (v === 0 || v === 3))) {
    return manchaCalle(x, y) < 0.4 && azar((x - y) >> 1, (x + y) >> 1, 554) < 0.22 ? P.pastoSombra : P.tierraSombra;
  }
  const t = azar(col, fila, 135);
  const [sombra, base, luz] = t < 0.24 ? [P.lineaSuave, P.piedraSombra, P.piedra] : t < 0.84 ? [P.piedraSombra, P.piedra, P.piedraLuz] : t < 0.92 ? [P.piedra, P.piedraLuz, P.calSombra] : [P.tierraHonda, P.tierraSombra, P.tierra];
  // El brillo, solo en el lomo de arriba a la izquierda; la sombra, en el canto de abajo.
  return v === 0 && u <= 2 ? luz : v === 3 ? sombra : base;
}
/** La tierra de las calles: manchas de barro seco, cascotes, briznas de paja caídas de las carretas. */
function tierraCalle(x: number, y: number): number {
  const u = x - y, v = (x + y) >> 1;
  const m = manchaCalle(x, y) + (azar(u >> 1, v >> 1, 550) - 0.5) * 0.04;
  const piedra = azar(u >> 1, v, 551);
  if (piedra < 0.004) return P.piedra;
  if (azar(u >> 1, v - 1, 551) < 0.004) return P.tierraHonda;
  // Paja suelta, de a dos o tres hebras.
  if (azar((u + v * 2) >> 2, v >> 2, 552) < 0.035 && (u + v * 2) % 4 < 3 && v % 4 === 1) return P.paja;
  // Lo pisado se marca con alguna piedrita, sin tramas oscuras: parecerían mugre.
  if (azar(u >> 1, v, 136) < (m < 0.34 ? 0.07 : 0.025)) return P.tierraSombra;
  return m > 0.6 ? P.tierraLuz : P.tierra;
}
/** Yuyos que salen al pie de las veredas y entre las piedras: matitas de cinco píxeles. */
function yuyal(x: number, y: number): number {
  const u = x - y, v = (x + y) >> 1, cx = Math.floor(u / 9), cy = Math.floor(v / 6);
  if (azar(cx, cy, 553) > 0.3) return 0;
  const i = u - cx * 9 - 2, j = v - cy * 6 - 1;
  if (j === 3 && i >= 0 && i <= 4) return P.pastoHondo;
  if ((j === 2 && i >= 0 && i <= 4 && i !== 1) || (j === 1 && (i === 0 || i === 2 || i === 4))) return P.pastoSombra;
  return j === 0 && i === 2 ? P.pasto : 0;
}
/** El tablado del muelle: tablas atravesadas, con el borde y los pilotes. */
function tablado(x: number, y: number): number {
  const [u, v] = [x - MUELLE.x0, y - MUELLE.y0];
  const an = MUELLE.x1 - MUELLE.x0;
  if (v === 0 || u === 0 || u === an - 1) return P.maderaHonda;
  if ((u < 4 || u > an - 5) && v % 36 < 5) return v % 36 === 0 ? P.maderaLuz : P.maderaSombra;
  const k = v % 6;
  if (k === 5) return P.maderaHonda;
  const tabla = Math.floor(v / 6);
  if (azar(tabla, u >> 3, 137) < 0.06) return P.maderaSombra;
  return k === 0 ? P.maderaLuz : azar(tabla, 1, 138) < 0.35 ? P.maderaSombra : P.madera;
}
/** La sombra del muelle en el agua y los pilotes que lo tienen, del lado que se ve. 0: agua como siempre. */
function bajoMuelle(x: number, y: number): number {
  if (x < MUELLE.x0 || y < MUELLE.y0 || x > MUELLE.x1 + 12 || y > MUELLE.y1 + 12 || enMuelle(x, y)) return 0;
  let k = 1;
  while (k <= 12 && !enMuelle(x - k, y - k)) k++;
  if (k > 12) return 0;
  // Un pilote cada 22 píxeles de borde, con su anillo de espuma.
  const borde = x - k >= MUELLE.x1 - 2 ? y - k - MUELLE.y0 : x - k - MUELLE.x0;
  const en = ((borde % 22) + 22) % 22;
  if (en < 3) return k > 10 ? P.espuma : en === 0 ? P.madera : en === 1 ? P.maderaSombra : P.maderaHonda;
  return k <= 3 ? P.maderaHonda : k <= 8 ? P.marHondo : 0;
}
/** Las calles, la plaza y las veredas. 0: ahí el suelo es el de siempre. */
function pisoDeCiudad(x: number, y: number, dm: number): number {
  if (enMuelle(x, y)) return tablado(x, y);
  if (enCiudadela(x, y)) return x > 9142 && x < 9406 && y > 37112 && y < 37334 ? (manchaCalle(x, y) > 0.7 ? 0 : tierraCalle(x, y)) : 0;
  if (!enCiudad(x, y) || dm < 26) return 0;
  const primera = FILAS[0], ultima = FILAS[FILAS.length - 1]!;
  if (x > 9096 || x < 8158 || y > ultima + 40 || y < primera - 84) {
    // Junto al muro y en la punta: pasto pelado por el uso.
    return manchaCalle(x, y) > 0.52 + (y > ultima + 40 ? 0.1 : 0) ? 0 : tierraCalle(x, y);
  }
  if (y < primera - 34) return tierraCalle(x, y);
  const { x0, y0, x1, y1 } = PLAZA;
  const plaza = x >= x0 && x < x1 && y >= y0 && y < y1;
  if (plaza) {
    // Vereda alrededor y dos sendas cruzadas; el resto, tierra apisonada.
    const borde = Math.min(x - x0, x1 - 1 - x);
    if (y - y0 < 9) return vereda(x, y - y0, 9);
    if (borde < 8) return borde === 7 || y % 14 === 0 ? P.piedraSombra : borde === 0 ? P.hueso : P.piedraLuz;
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2 + 8];
    const d = Math.abs(Math.abs(x - cx) * ((y1 - y0) / (x1 - x0)) - Math.abs(y - cy));
    if (d < 7 || Math.hypot((x - cx) / 1.5, y - cy) < 26) return empedrado(x, y);
    // Contra las veredas y las sendas crecen yuyos.
    if (borde < 17 || y - y0 < 18 || d < 15) { const q = yuyal(x, y); if (q) return q; }
    // Las huellas de las carretas, que cruzan la plaza como les viene.
    const rueda = y - cy - 46 - Math.round(Math.sin(x / 70) * 14);
    if ((rueda === 0 || rueda === 17) && azar(x >> 3, 1, 555) < 0.8) return P.tierraSombra;
    if ((rueda === 1 || rueda === 18) && azar(x >> 3, 2, 555) < 0.7) return P.tierraLuz;
    return tierraCalle(x, y);
  }
  const calle = CALLES.reduce((d, c) => Math.min(d, Math.abs(x + 0.5 - c)), 999);
  if (calle < 16) return calle < 11 && calle > 9.4 ? P.tierraSombra : empedrado(x, y);
  let fila = 0;
  for (const f of FILAS) if (y >= f) fila = f;
  const v = y - fila;
  if (calle < 23) return v >= 9 && v < 46 ? empedrado(x, y) : calle > 22 || y % 14 === 0 ? P.piedraSombra : P.piedraLuz;
  if (v < 9) return vereda(x, v, 9);
  if (v < 15 || (v > 52 && calle < 34)) { const q = yuyal(x, y); if (q) return q; }
  return v < 52 ? (Math.abs(v - 24) < 1 || Math.abs(v - 38) < 1 ? P.tierraSombra : empedrado(x, y)) : tierraCalle(x, y);
}

const PORTON = SITIOS.find((s) => s.id === 'montevideo')!.pos;
const huellasDe = new Map<string, Huella[]>();
/** Lo que se pisa en un lugar: alrededor de cada cosa, la plaza y las sendas. */
function huellas(s: Sitio): Huella[] {
  let r = huellasDe.get(s.id);
  if (r) return r;
  r = [];
  const { x, y } = s.pos;
  const senda = (ax: number, ay: number, bx: number, by: number, ancho: number): void => { r!.push({ x: ax, y: ay, bx, by, rx: ancho, ry: ancho }); };
  const centro: [number, number] = s.id === 'montevideo' ? [x + 170, y + 390] : s.clase === 'pueblo' ? [x, y + 40] : s.clase === 'toldos' ? [x, y + 50] : [x + 20, y + 34];
  if (s.id === 'intramuros') { huellasDe.set(s.id, r); return r; }
  if (s.id === 'montevideo') {
    // La explanada de los portones y la calle ancha que los junta con el camino.
    for (const p of PORTONES) r.push({ x: MURO_X + 40, y: (p.y0 + p.y1) / 2, rx: 74, ry: 50 });
    senda(MURO_X + 60, 37012, x, y, 24);
    senda(MURO_X + 60, 37417, x + 150, y + 400, 20);
    senda(x + 150, y + 400, x, y, 18);
    senda(MURO_X + 60, 37012, x + 200, y + 370, 16);
  }
  else if (s.clase === 'pueblo') r.push({ x, y: y + 44, rx: s.radio > 450 ? 190 : 140, ry: s.radio > 450 ? 112 : 84, plaza: true });
  else r.push({ x: centro[0], y: centro[1], rx: s.clase === 'toldos' ? 110 : 78, ry: s.clase === 'toldos' ? 56 : 34 });
  for (const o of s.objetos) {
    const p = PISAN[o.tipo];
    if (!p) continue;
    r.push({ x: o.x, y: o.y + p[2], rx: p[0], ry: p[1] });
    if (o.tipo === 'rancho' || o.tipo === 'azotea' || o.tipo === 'pulperia' || o.tipo === 'toldo' || o.tipo === 'capilla' || o.tipo === 'iglesia') senda(o.x, o.y + 8, centro[0], centro[1], 8);
  }
  if (s.id !== 'montevideo') {
    const c = puntoDelCamino(centro[0], centro[1], 700);
    if (c) senda(centro[0], centro[1], c[0], c[1], s.clase === 'pueblo' ? 14 : 9);
  }
  huellasDe.set(s.id, r);
  return r;
}

/** Caja de una huella, con el margen que suma el borde irregular. */
const cajaDe = (h: Huella): [number, number, number, number] => h.bx === undefined
  ? [h.x - h.rx * 1.6, h.y - h.ry * 1.6, h.x + h.rx * 1.6, h.y + h.ry * 1.6]
  : [Math.min(h.x, h.bx) - h.rx * 1.8, Math.min(h.y, h.by!) - h.ry * 1.8, Math.max(h.x, h.bx) + h.rx * 1.8, Math.max(h.y, h.by!) + h.ry * 1.8];

/** Menos de 1 adentro de la huella. */
function enHuella(h: Huella, x: number, y: number): number {
  if (h.bx !== undefined) {
    const dx = h.bx - h.x;
    const dy = h.by! - h.y;
    const s = Math.max(0, Math.min(1, ((x - h.x) * dx + (y - h.y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - h.x - dx * s, y - h.y - dy * s) / h.rx;
  }
  const u = (x - h.x) / h.rx;
  const v = (y - h.y) / h.ry;
  return h.plaza ? Math.sqrt(Math.sqrt(u * u * u * u + v * v * v * v)) : Math.hypot(u, v);
}

// ───────────────────────── Sierra, bañado y palmar ─────────────────────────

/** Cuánto hay de cada uno, con el borde roto por manchas. Pasando 0,45 manda. */
const cuantaSierra = (s: number, x: number, y: number): number => (s > 0.04 ? s + (manchaSierra(x, y) - 0.5) * 0.9 : 0);
const cuantoBanado = (b: number, x: number, y: number): number => (b > 0.04 ? b + (manchaBanado(x, y) - 0.5) * 0.9 : 0);
const cuantoPalmar = (p: number, x: number, y: number): number => (p > 0.04 ? p + (manchaPalmar(x, y) - 0.5) * 0.9 : 0);
/** Cuánto pasa de charco: 0 o menos es pasto. */
const enCharco = (x: number, y: number, b: number): number => charco(x, y) - (0.73 - Math.min(1, b) * 0.13);

function pisoDeSierra(x: number, y: number): number {
  const n = loma(x, y);
  let q: number = n < 0.3 ? P.secoSombra : n > 0.7 && esClaro(x, y) ? P.secoLuz : P.seco;
  const calvo = pelado(x, y);
  // Pasto ralo: asoman la tierra y el pedregullo.
  if (calvo > 0.76) {
    q = calvo > 0.82 ? P.tierraSombra : azar((x - y) >> 1, (x + y) >> 2, 48) < 0.5 ? P.tierraSombra : P.secoSombra;
    const g = azar((x - y) >> 1, (x + y) >> 2, 49);
    if (g < 0.06) q = P.piedra;
    else if (g < 0.085) q = P.piedraLuz;
    else if (g < 0.13) q = P.tierra;
  } else {
    const g = azar((x - y) >> 1, (x + y) >> 2, 50);
    if (g < 0.005) q = P.piedraLuz;
    else if (azar((x - y) >> 1, ((x + y) >> 2) - 1, 50) < 0.005) q = P.secoSombra;
  }
  return q;
}
function pisoDeBanado(x: number, y: number, b: number): [number, boolean] {
  const c = enCharco(x, y, b);
  if (c > 0) {
    if (c < 0.022) return [azar((x - y) >> 1, (x + y) >> 1, 52) < 0.6 ? P.tierraHonda : P.hojaHonda, false];
    // El borde de arriba refleja el pasto; adentro, rayas de cielo.
    if (enCharco(x - 3, y - 3, b) < 0.01) return [P.hojaSombra, false];
    if (c < 0.045) return [P.aguaHonda, false];
    const v = (x + y) >> 1;
    const fila = Math.floor(v / 4);
    const raya = v - fila * 4 === 1 && azar(Math.floor((x - y + fila * 7) / 9), fila, 53) < 0.28;
    return [raya ? P.aguaLuz : P.agua, false];
  }
  if (c > -0.03) return [azar((x - y) >> 1, (x + y) >> 2, 54) < 0.45 ? P.tierraHonda : P.pastoHondo, false];
  const n = loma(x, y);
  let q: number = n < 0.42 ? P.pastoHondo : n > 0.74 ? P.pasto : P.pastoSombra;
  const g = azar((x - y) >> 1, (x + y) >> 3, 55);
  if (g < 0.02) q = P.hojaHonda;
  else if (g < 0.035) q = P.pastoLuz;
  return [q, true];
}
function pisoDePalmar(x: number, y: number): number {
  const n = loma(x, y);
  let q: number = n < 0.34 ? P.seco : n > 0.66 ? P.pajaLuz : P.secoLuz;
  const g = azar(x - y, (x + y) >> 3, 57);
  if (g < 0.035) q = P.paja;
  else if (g < 0.055) q = P.secoSombra;
  return q;
}
function pisoDeArena(x: number, y: number, d: number): number {
  if (d < 9) {
    // Franja mojada: oscura, con el brillo que dejó la última ola.
    if (d < 3) return azar((x - y) >> 1, (x + y) >> 1, 58) < 0.18 ? P.espuma : P.arenaSombra;
    return azar((x - y) >> 2, (x + y) >> 1, 59) < 0.07 ? P.tierraSombra : azar(x - y, (x + y) >> 2, 59) > 0.93 ? P.arena : P.arenaSombra;
  }
  const n = tonoPisado(x, y);
  let q: number = n > 0.68 ? P.arenaLuz : P.arena;
  if (d < 14 && azar((x - y) >> 1, (x + y) >> 2, 60) < (14 - d) / 6) q = P.arenaSombra;
  // Rizos del viento
  if ((((x + y) >> 1) + Math.floor(ondaVado(x, y) * 7)) % 9 === 0 && azar(Math.floor((x - y) / 6), (x + y) >> 4, 65) < 0.4) q = n > 0.68 ? P.arena : P.arenaSombra;
  // La línea de resaca: lo que dejó la marea, en una franja cortada.
  const marea = d - 16 - (ondaVado(x, y) - 0.5) * 12;
  if (marea > -2.5 && marea < 2.5 && azar(Math.floor((x - y) / 7), (x + y) >> 3, 560) < 0.6) {
    const r = azar((x - y) >> 1, (x + y) >> 1, 561);
    if (r < 0.34) return r < 0.1 ? P.hojaSombra : r < 0.2 ? P.maderaSombra : P.tierraSombra;
    if (r > 0.94) return P.hueso;
  }
  // Caracoles en grupitos.
  const cu = (x - y) >> 1, cv = (x + y) >> 1;
  if (azar(cu >> 3, cv >> 3, 562) < 0.12 && azar(cu, cv, 563) < 0.07) return azar(cu, cv, 564) < 0.5 ? P.hueso : P.rosado;
  const g = azar(x, y, 66);
  if (g < 0.0016) q = P.hueso;
  else if (g < 0.006) q = P.tierraSombra;
  else if (g > 0.985) q = P.arenaLuz;
  return q;
}
/** El mar, el Plata, la laguna y los ríos del borde. oleaje: 0 manso, 1 océano abierto. */
const ESTE = enMapa(-55.0, -35).x;
function colorMar(x: number, y: number, d: number): number {
  const oleaje = Math.max(0, Math.min(1, (x - ESTE) / 9000 + 0.3));
  if (d > -2) return P.espuma;
  if (d > -45) {
    const w = d + (ola(x, y) - 0.5) * 16;
    // La rompiente y, en el océano, una segunda ola más adentro.
    const c = cresta(x, y);
    if (w < -11 && w > -14.5 && c > 0.56 - oleaje * 0.2) return P.espuma;
    if (w <= -14.5 && w > -17 && c > 0.56 - oleaje * 0.2) return P.agua;
    if (oleaje > 0.4) {
      if (w < -30 && w > -32.5 && c < 0.55) return P.espuma;
      if (w <= -32.5 && w > -35 && c < 0.55) return P.aguaHonda;
    }
  }
  if (d > -7) return azar((x - y) >> 1, (x + y) >> 2, 67) < (d + 7) / 9 ? P.arenaSombra : P.aguaLuz;
  // El fondo se trasluce: toscas sumergidas y la arena en ondas.
  if (d > -34) {
    const u = x - y, w = (x + y) >> 1, cy = Math.floor(w / 6), cx = Math.floor((u + cy * 7) / 13);
    if (azar(cx, cy, 565) < 0.14 * (1 + d / 40)) {
      const i = u + cy * 7 - cx * 13 - 3, j = w - cy * 6 - 1, ancho = 3 + Math.floor(azar(cx, cy, 566) * 4);
      if (j === 0 && i >= 1 && i < ancho - 1) return d > -18 ? P.tierraSombra : P.agua;
      if ((j === 1 || j === 2) && i >= 0 && i < ancho) return d > -18 ? (j === 2 ? P.aguaHonda : P.agua) : P.aguaHonda;
    }
    if (d > -20 && (w + Math.floor(ondaVado(x, y) * 5)) % 5 === 0 && azar(Math.floor(u / 6), w >> 3, 567) < 0.5 + d / 50) return d > -13 ? P.arenaSombra : P.aguaLuz;
  }
  const h = d + (hondura(x, y) - 0.5) * 14;
  const v = (x + y) >> 1;
  const fila = Math.floor(v / 7);
  const celda = Math.floor((x - y + fila * 13) / 23);
  const dentro = x - y + fila * 13 - celda * 23;
  const largo = 5 + Math.floor(azar(celda, fila, 68) * 10);
  const raya = v - fila * 7 === 3 && dentro < largo && azar(celda, fila, 69) < 0.3 + oleaje * 0.15;
  // Las puntas de la raya bajan un píxel: se lee como onda.
  const punta = v - fila * 7 === 4 && (dentro === 0 || dentro === largo - 1) && azar(celda, fila, 69) < 0.3 + oleaje * 0.15;
  if (h > -22) return raya || punta ? P.espuma : P.aguaLuz;
  if (h > -55) return raya || punta ? P.aguaLuz : P.agua;
  if (h > -104) return raya || punta ? P.agua : P.aguaHonda;
  return raya || punta ? P.aguaHonda : P.marHondo;
}
/** La cañada: un hilo de agua playa sobre barro y piedritas. Se cruza por cualquier lado. */
function colorCanada(x: number, y: number, da: number): number {
  if (da > -2.2) return azar((x - y) >> 1, (x + y) >> 1, 70) < 0.25 ? P.tierraHonda : P.tierraSombra;
  const g = azar((x - y) >> 1, (x + y) >> 2, 83);
  if (g < 0.045) return P.piedra;
  if (azar((x - y) >> 1, ((x + y) >> 2) - 1, 83) < 0.045) return P.aguaHonda;
  const fila = ((x + y) >> 1) + Math.floor(ondaVado(x, y) * 3);
  if (fila % 5 === 0 && azar(Math.floor((x - y) / 5), Math.floor(fila / 5), 84) < 0.4) return P.espuma;
  const n = arenaVado(x, y);
  return n > 0.72 ? P.tierra : n > 0.62 ? P.tierraSombra : da < -6 ? P.agua : P.aguaLuz;
}

// Matitas de 3 a 5 px: 'o' sombra, 'l' luz.
const MATITAS = [
  ['l...l', 'o.l.o', '.ooo.'],
  ['..l..', 'l.o.l', 'o.o.o'],
  ['l..', 'o.l', '.o.'],
  ['.l.l.', '.o.o.'],
];
/** Qué tono de brizna va sobre cada color de suelo: [pie, punta]. */
const BRIZNAS = new Map<number, readonly [number, number]>([
  [P.pasto, [P.pastoSombra, P.pastoLuz]], [P.pastoLuz, [P.pasto, P.secoLuz]], [P.pastoSombra, [P.pastoHondo, P.pasto]],
  [P.seco, [P.secoSombra, P.secoLuz]], [P.secoLuz, [P.seco, P.pajaLuz]],
]);
const FLECOS = [['l...l', '.o.l.', '.ooo.'], ['..l..', 'l.o..', '.ooh.'], ['.l..l', '.o.o.', 'hooh.']];

// Matas del palmar y del bañado, más altas.
const ALTAS = [
  ['..l....', 'l.l..l.', 'l.m.l..', '.ml.m.l', '.mm.mm.', '..omo..'],
  ['...l..', '.l.l.l', '.m.m.l', 'l.mm.m', '.ommm.', '..oo..'],
  ['l...l', 'm.l.m', '.mlm.', '.omo.'],
];
// El pasto del palmar: macollas que llegan a la cintura.
const PAJONES = [
  ['....l....', '.l..l..l.', '.l..m..l.', '..l.m.l..', 'l.m.m.m.l', '.m.mmm.m.', '.mm.m.mm.', '..mmmmm..', '..oomoo..'],
  ['..l...l..', '..m..l...', 'l.m..m..l', '.lm.lm.m.', '.mm.mm.m.', '..mmmmm..', '...ooo...'],
  ['.l...l.', 'l.m.l..', '.ml.m.l', '.mm.mm.', '..omo..'],
];
const JUNCOS = [
  ['..l...', '..h.l.', 'l.h.h.', 'h.h.h.', 'h.hhh.', '.ohho.'],
  ['.b....', '.b..l.', '.h.lh.', 'lh.h..', '.hhh..', '.oho..'],
  ['l...', 'h.l.', 'h.h.', 'ohho'],
];

/** El pedazo de mundo que asoma en una ventana de pantalla: el rectángulo que lo encierra y qué bloques la tocan. */
type Ventana = { u0: number; v0: number; an: number; al: number; x0: number; y0: number; x1: number; y1: number };
function ventana(u0: number, v0: number, an: number, al: number): Ventana {
  const u1 = u0 + an - 1;
  return { u0, v0, an, al, x0: v0 + Math.ceil(u0 / 2), y0: v0 - Math.floor(u1 / 2), x1: v0 + al + Math.ceil(u1 / 2), y1: v0 + al - Math.floor(u0 / 2) };
}
const tocan = (q: Ventana, bx: number, by: number, aire: number): boolean =>
  bx + B - by > q.u0 - aire && bx - by - B < q.u0 + q.an + aire && (bx + by) / 2 + B > q.v0 - aire && (bx + by) / 2 < q.v0 + q.al + aire;
/** Las celdas de lado C que pueden asomar, con aire para lo que se dibuja más grande que la celda. */
function porCeldas(q: Ventana, C: number, aire: number, hacer: (cx: number, cy: number) => void): void {
  for (let cy = Math.floor((q.y0 - aire) / C); cy * C < q.y1 + aire; cy++)
    for (let cx = Math.floor((q.x0 - aire) / C); cx * C < q.x1 + aire; cx++) {
      const u = (cx - cy) * C;
      const v = ((cx + cy) * C) / 2;
      if (u + C > q.u0 - aire && u - C < q.u0 + q.an + aire && v + C > q.v0 - aire && v < q.v0 + q.al + aire) hacer(cx, cy);
    }
}
/** Dónde cae en la ventana un punto del mundo. */
const enVentana = (q: Ventana, x: number, y: number): [number, number] => [x - y - q.u0, ((x + y) >> 1) - q.v0];

/** El año con la estación (0 a 3) adentro, para pedir el suelo de ese momento. */
export const estacionado = (anio: number, estacion: number): number => anio + (estacion + 1) * 10000;

/**
 * El suelo de la ventana (u0, v0, an, al) de pantalla. anio: los pueblos todavía sin fundar no dejan marca.
 */
export function dibujarSuelo(u0: number, v0: number, an: number, al: number, cuando = 1797): Lienzo {
  // La estación viaja con el año: estacionado(anio, estacion). Sin estación, los colores de siempre.
  const anio = cuando % 10000;
  const estacion = Math.floor(cuando / 10000) - 1;
  const l = new Lienzo(an, al);
  const px = l.px;
  const q0 = ventana(u0, v0, an, al);
  const { x0, y0 } = q0;
  const wan = q0.x1 - x0;
  const wal = q0.y1 - y0;
  const w = wan + M * 2;
  const agua = new Float32Array(w * (wal + M * 2));
  // Agua, por bloques: lejos de la orilla alcanza con saber de qué lado se está.
  // La torcedura corre la orilla menos de 19 px y el centro está a menos de 12 de cualquier punto del bloque:
  // ninguno puede diferir en más de 50 de lo que se mide en el centro.
  for (let by = Math.floor((y0 - M) / B) * B; by < y0 + wal + M; by += B)
    for (let bx = Math.floor((x0 - M) / B) * B; bx < x0 + wan + M; bx += B) {
      if (!tocan(q0, bx, by, M * 2)) continue;
      const d = orillaAgua(bx + B / 2, by + B / 2);
      const todo = d > 60 ? LEJOS : d < -72 ? -LEJOS : 0;
      for (let y = Math.max(by, y0 - M); y < Math.min(by + B, y0 + wal + M); y++)
        for (let x = Math.max(bx, x0 - M); x < Math.min(bx + B, x0 + wan + M); x++) agua[(y - y0 + M) * w + (x - x0 + M)] = todo || orillaAgua(x, y);
    }
  /** Distancia a la orilla, en coordenadas del mundo (dentro del trozo y su margen). */
  const A = (x: number, y: number): number => agua[(y - y0 + M) * w + (x - x0 + M)]!;
  const pasto = new Uint8Array(an * al); // en pantalla. 1 = pasto verde, 2 = seco, 3 = sierra, 4 = palmar, 5 = bañado, 6 = médano

  const pasos = PASOS_RIO.filter((p) => p.pos !== PASO && cerca(p, x0, y0, wan, wal));
  /** Qué tan adentro de un vado está el agua: menos de RADIO_PASO es vado. */
  const enVado = (x: number, y: number): number => {
    let r = LEJOS;
    for (let i = 0; i < pasos.length; i++) r = Math.min(r, hondoEnPaso(pasos[i]!, x, y));
    return r === LEJOS ? r : r + (bordeVado(x, y) - 0.5) * 9 + (quiebre(x, y) - 0.5) * 12;
  };

  // La tierra pisada de los lugares que caen en la ventana: el menor valor de todas sus huellas.
  let pisadas: Float32Array | null = null;
  const lugares = SITIOS.filter((s) => abierto(s, anio) && s.pos.x > x0 - 1100 && s.pos.x < x0 + wan + 1100 && s.pos.y > y0 - 1100 && s.pos.y < y0 + wal + 1100);
  for (const s of lugares)
    for (const h of huellas(s)) {
      const [a, b, c, d] = cajaDe(h);
      for (let y = Math.max(y0, Math.floor(b)); y < Math.min(y0 + wal, d); y++)
        for (let x = Math.max(x0, Math.floor(a)); x < Math.min(x0 + wan, c); x++) {
          const [eu, ev] = [x - y - u0, ((x + y) >> 1) - v0];
          if (eu < 0 || ev < 0 || eu >= an || ev >= al) continue;
          pisadas ??= new Float32Array(an * al).fill(9);
          const i = ev * an + eu;
          const v = enHuella(h, x, y);
          if (v < pisadas[i]!) pisadas[i] = v;
        }
    }

  for (let by = Math.floor(y0 / B) * B; by < y0 + wal; by += B)
    for (let bx = Math.floor(x0 / B) * B; bx < x0 + wan; bx += B) {
      if (!tocan(q0, bx, by, 1)) continue;
      // Cotas del bloque: en la mayoría se sabe de entrada qué no puede haber.
      const [secoMin, secoMax] = cotasMancha(bx, by, 120, 13);
      const [claroMin, claroMax] = cotasMancha(bx, by, 56, 11);
      const [oscMin, oscMax] = cotasMancha(bx, by, 72, 15);
      const seco0 = secoMin > 0.72 ? 1 : secoMax < 0.66 ? 0 : 2;
      const claro0 = claroMin > 0.67 ? 1 : claroMax < 0.61 ? 0 : 2;
      const oscuro0 = oscMax < 0.28 ? 1 : oscMin > 0.34 ? 0 : 2;
      // Monte: el del pago, o las motas sueltas que dejan los picos del ruido.
      const hayMonte = Math.hypot((bx - 1190) / 340, (by - 1290) / 190) < 1.35 || cotas(bx, by, bx + B - 1, by + B - 1, 13, 71)[1] > 0.81;
      const hayLabor = HILERAS.some((h) => by + B > h.y - 12 && by < h.y + 12 && bx + B > h.x0 - 8 && bx < h.x1 + 8);
      const hayCasa = CASAS.some((c) => Math.abs(bx + B / 2 - c.x) < 80 && Math.abs(by + B / 2 - c.y - 10) < 40);
      const hayCamino = orillaCamino(bx + B / 2, by + B / 2) < 38;
      const dCosta = orillaCosta(bx + B / 2, by + B / 2);
      const hayCosta = dCosta > -140 && dCosta < PLAYA_MAX + 45;
      const marAdentro = dCosta <= -140;
      const urbano = enCiudad(bx + B / 2, by + B / 2) || enMuelle(bx + B / 2, by + B / 2) || enCiudad(bx - 1, by + B / 2) || enCiudadela(bx + B / 2, by + B / 2);
      // Es bilineal por celdas de 512: con las esquinas de un bloque alineado sale exacto.
      const t00 = tierraAhi(bx, by), t10 = tierraAhi(bx + B, by), t01 = tierraAhi(bx, by + B), t11 = tierraAhi(bx + B, by + B);
      const haySierra = Math.max(t00.sierra, t10.sierra, t01.sierra, t11.sierra) > 0.04;
      const hayBanado = Math.max(t00.banado, t10.banado, t01.banado, t11.banado) > 0.04;
      const hayPalmar = Math.max(t00.palmar, t10.palmar, t01.palmar, t11.palmar) > 0.04;

      for (let y = by; y < by + B; y++)
        for (let x = bx; x < bx + B; x++) {
          const eu = x - y - u0;
          const ev = ((x + y) >> 1) - v0;
          if (eu < 0 || ev < 0 || eu >= an || ev >= al) continue;
          const i = ev * an + eu;
          const da = A(x, y);
          let q: number;
          const dm = marAdentro ? -LEJOS : hayCosta ? costa(x, y) : LEJOS;
          if (da < 0) {
            if (dm < 0) q = bajoMuelle(x, y) || colorMar(x, y, dm);
            else {
              const vado = enVado(x, y);
              if (vado >= RADIO_PASO && da > -LEJOS && !enPasoPago(x, y) && orillaHonda(x, y) >= 0) q = colorCanada(x, y, da);
              else q = colorAgua(x, y, da, A, vado);
            }
          } else {
            let dc = hayCamino ? orillaCamino(x, y) : LEJOS;
            // Ante el portón las huellas se pierden en la tierra de la explanada.
            if (dc < 1.6 && pisadas && pisadas[i]! < 1 && Math.hypot(x - PORTON.x, y - PORTON.y - 30) < 130 + (bordePisado(x, y) - 0.5) * 30) dc = LEJOS;
            // El borde del camino va mordido, no de regla.
            const dj = dc < 12 ? dc + (bordeCamino(x, y) - 0.5) * 7 : dc;
            if (dj < 0) {
              // Camino: borde oscuro, dos huellas de carreta y lomo al medio.
              const eje = dc + 11;
              q = P.tierra;
              if (camLuz(x, y) > 0.66) q = P.tierraLuz;
              if (dj > -3 && azar((x - y) >> 1, (x + y) >> 1, 514) < 0.35 + (dj + 3) * 0.16) q = P.tierraSombra;
              else if (eje > 4 && eje < 6.6) q = camSurco(x, y) > 0.25 ? P.tierraSombra : P.tierra;
              else if (eje >= 6.6 && eje < 7.8) q = P.tierraLuz;
              else if (eje < 1.8 && camPasto(x, y) > 0.62) q = azar((x - y) >> 1, (x + y) >> 1, 24) < 0.5 ? P.seco : q;
              const g = azar((x - y) >> 1, (x + y) >> 2, 25);
              if (dj < -2 && g < 0.008) q = y & 1 ? P.tierraSombra : P.tierraLuz;
              if (dj > -5 && g > 0.975) q = (x + y) & 2 ? P.piedra : P.tierraHonda;
            } else {
              // Una mancha no termina en una línea: las dos se meten una en otra en puntas de pasto.
              const filo = (azar((x - y) >> 1, (x + y) >> 2, 510) - 0.5) * 0.028;
              const seco = seco0 === 2 ? manchaSeca(x, y) + filo > 0.69 : seco0 === 1;
              if (seco) {
                q = P.seco;
                if (claro0 === 2 ? manchaClara(x, y) + filo > 0.64 : claro0 === 1) q = P.secoLuz;
              } else {
                q = P.pasto;
                if (claro0 === 2 ? manchaClara(x, y) + filo > 0.64 : claro0 === 1) q = P.pastoLuz;
                else if (oscuro0 === 2 ? manchaOscura(x, y) + filo < 0.31 : oscuro0 === 1) q = P.pastoSombra;
              }
              let clase = seco ? 2 : 1;
              let arena = false;
              if (haySierra || hayBanado || hayPalmar) {
                const u = (x - bx) / B;
                const v = (y - by) / B;
                const de = (k: 'sierra' | 'banado' | 'palmar'): number => (t00[k] * (1 - u) + t10[k] * u) * (1 - v) + (t01[k] * (1 - u) + t11[k] * u) * v;
                const b = hayBanado ? cuantoBanado(de('banado'), x, y) : 0;
                const s = haySierra ? cuantaSierra(de('sierra'), x, y) : 0;
                const p = hayPalmar ? cuantoPalmar(de('palmar'), x, y) : 0;
                if (b > 0.45) {
                  const [color, firme] = pisoDeBanado(x, y, b);
                  q = color;
                  clase = firme ? 5 : 0;
                } else if (s > 0.45) { q = pisoDeSierra(x, y); clase = 3; }
                else if (p > 0.45) { q = pisoDePalmar(x, y); clase = 4; }
                // Antes de entrar del todo, el campo ya se va poniendo de ese color, salpicado.
                else if (b > 0.3 && azar((x - y) >> 2, (x + y) >> 2, 91) < (b - 0.3) * 4) { q = P.pastoSombra; clase = 1; }
                else if (s > 0.28 && azar((x - y) >> 2, (x + y) >> 2, 92) < (s - 0.28) * 4) { q = P.seco; clase = 2; }
                else if (p > 0.28 && azar((x - y) >> 2, (x + y) >> 2, 93) < (p - 0.28) * 4) { q = P.seco; clase = 2; }
              }
              if (dm < PLAYA_MAX + 16) {
                const borde = playa(x, y);
                const n = azar((x - y) >> 1, (x + y) >> 2, 94);
                // El pasto entra en la arena en lenguas salpicadas.
                if (dm < borde - 14 || (dm < borde && n > (dm - borde + 14) / 14)) {
                  q = pisoDeArena(x, y, dm);
                  clase = dm > 34 && dm > borde - 34 ? 6 : 0;
                  arena = true;
                } else if (dm < borde + 16 && n < (borde + 16 - dm) / 40) q = n < 0.1 ? P.arenaSombra : P.arena;
              }
              pasto[i] = clase;
              const monte = hayMonte ? bajoMonte(x, y) : 0;
              const surco = hayLabor ? labrado(x, y) : 0;
              let dura = surco !== 0 || (hayCasa && pisado(x, y));
              let orla = 0;
              if (pisadas && pisadas[i]! < 1.6) {
                const v = pisadas[i]! + (bordePisado(x, y) - 0.5) * 0.7;
                if (v < 1) dura = true;
                else if (v < 1.22 && azar((x - y) >> 1, (x + y) >> 2, 95) < (1.22 - v) * 3.2) orla = azar((x - y) >> 1, (x + y) >> 2, 96) < 0.5 ? P.tierraSombra : P.tierra;
              }
              if (orla && !arena) { q = orla; pasto[i] = 0; }
              if (dura || (monte > 0.1 && !arena)) {
                q = surco || (monte > 0.1 ? pisoDeMonte(x, y, monte) : azar((x - y) >> 1, (x + y) >> 1, 80) < 0.03 ? P.tierraSombra : tonoPisado(x, y) > 0.6 ? P.tierraLuz : P.tierra);
                pasto[i] = 0;
              }
              if (dj < 6 && !urbano) {
                // De un lado el pasto pisado, del otro la tierra que se desparrama, con piedritas.
                const g = azar((x - y) >> 1, (x + y) >> 1, 511);
                if (dj < 1.4 && g < 0.55) q = monte > 0.1 ? P.pastoHondo : seco ? P.secoSombra : arena ? P.arenaSombra : P.pastoSombra;
                else if (g > 0.45 + dj * 0.09) { q = g > 0.9 ? P.tierra : P.tierraSombra; pasto[i] = 0; }
                const piedra = azar((x - y) >> 1, (x + y) >> 1, 512);
                if (piedra < 0.016) q = (x - y) & 1 ? P.piedra : P.piedraLuz;
              }
              // Ribera: barro y pasto hondo junto al agua.
              const barro = da < 10 ? da + (azar((x - y) >> 1, (x + y) >> 2, 515) - 0.5) * 4 : da;
              if (barro < 6 && !(dm < 9)) {
                const g = azar((x - y) >> 1, (x + y) >> 1, 516);
                q = barro < 2.4 ? (g < 0.3 ? P.tierraHonda : P.tierraSombra) : arena ? P.arenaSombra : g < 0.28 ? P.pastoSombra : P.pastoHondo;
                if (dc < 3 || enPasoPago(x, y) || enVado(x, y) < RADIO_PASO) q = da < 2.2 ? P.tierraSombra : P.tierra;
                if (g > 0.955) q = g > 0.98 ? P.piedraLuz : P.piedra;
                pasto[i] = 0;
              }
            }
          }
          if (urbano) { const piso = pisoDeCiudad(x, y, dm); if (piso) { q = piso; pasto[i] = 0; } }
          px[i] = q;
        }
    }

  /** La clase de suelo en un píxel de la ventana. */
  const sobre = (u: number, v: number): number => (u < 0 || v < 0 || u >= an || v >= al ? 0 : pasto[v * an + u]!);
  const libreDeBorde = (x: number, y: number): boolean => orillaAgua(x, y) > 8 && orillaCamino(x, y) > 5;

  // Matitas, una como mucho por celda: quedan con aire entre ellas.
  const C = 17;
  porCeldas(q0, C, 8, (cx, cy) => {
      const x = cx * C + Math.floor(azar(cx, cy, 31) * (C - 5));
      const y = cy * C + Math.floor(azar(cx, cy, 32) * (C - 3));
      const tupido = ruido(x, y, 90, 34);
      if (azar(cx, cy, 33) > 0.12 + tupido * 0.55 || !libreDeBorde(x + 2, y + 1)) return;
      const [u, v] = enVentana(q0, x, y);
      const forma = MATITAS[Math.floor(azar(cx, cy, 35) * MATITAS.length)]!;
      const seco = esSeco(x + 2, y + 1);
      const oscuro = !seco && esOscuro(x + 2, y + 1);
      const sombra = seco ? P.secoSombra : oscuro ? P.pastoHondo : P.pastoSombra;
      const luz = seco ? P.secoLuz : oscuro ? P.pasto : esClaro(x + 2, y + 1) ? P.pasto : P.pastoLuz;
      forma.forEach((f, j) => {
        for (let i = 0; i < f.length; i++) {
          const clase = sobre(u + i, v + j);
          if (f[i] !== '.' && clase > 0 && clase < 3) l.punto(u + i, v + j, f[i] === 'l' ? luz : sombra);
        }
      });
    });

  // La textura del pasto: briznas cortas en tapices, del tono de abajo. Donde no hay, queda liso y descansa la vista.
  porCeldas(q0, 6, 6, (cx, cy) => {
    const x = cx * 6 + Math.floor(azar(cx, cy, 520) * 5);
    const y = cy * 6 + Math.floor(azar(cx, cy, 521) * 5);
    const tapiz = ruido(x, y, 75, 522);
    if (azar(cx, cy, 523) > (tapiz > 0.56 ? 0.55 : 0.05)) return;
    const [u, v] = enVentana(q0, x, y);
    const forma = azar(cx, cy, 524);
    // El tono sale de cada píxel y no del pie: así una brizna partida por el borde del trozo calza con el vecino.
    const poner = (i: number, j: number, punta: 0 | 1): void => {
      const k = sobre(u + i, v + j);
      if (k !== 1 && k !== 2) return;
      const tonos = BRIZNAS.get(px[(v + j) * an + u + i]!);
      if (tonos) l.punto(u + i, v + j, tonos[punta]);
    };
    poner(0, 0, 0); poner(0, -1, 1);
    if (forma < 0.6) { poner(2, 0, 0); poner(2, -1, 1); poner(1, 1, 0); }
    if (forma < 0.25) { poner(-1, -2, 1); poner(2, -2, 1); }
  });

  // Flecos de pasto que se asoman sobre el camino y sobre la barranca.
  porCeldas(q0, 6, 8, (cx, cy) => {
    const x = cx * 6 + Math.floor(azar(cx, cy, 530) * 5);
    const y = cy * 6 + Math.floor(azar(cx, cy, 531) * 5);
    const suerte = azar(cx, cy, 532);
    if (suerte > 0.6) return;
    const dc = orillaCamino(x, y);
    const camino = dc > -3 && dc < 3 && suerte < 0.38;
    if (!camino && dc < 4) return;
    if (!camino) { const da = orillaAgua(x, y); if (da < 2 || da > 8) return; }
    if (enCiudad(x, y) || enMuelle(x, y) || orillaCosta(x, y) < 110 || enLoPisado(lugares, x, y)) return;
    const [u, v] = enVentana(q0, x, y);
    FLECOS[Math.floor(azar(cx, cy, 533) * FLECOS.length)]!.forEach((f, j) => {
      for (let i = 0; i < f.length; i++) if (f[i] !== '.') l.punto(u + i - 2, v + j - 2, f[i] === 'l' ? P.pasto : f[i] === 'o' ? P.pastoSombra : P.pastoHondo);
    });
  });

  // Flores en grupitos, solo donde el ruido dice que hay manchón.
  const F = 11;
  porCeldas(q0, F, 8, (cx, cy) => {
      const x = cx * F + Math.floor(azar(cx, cy, 41) * (F - 3));
      const y = cy * F + Math.floor(azar(cx, cy, 42) * (F - 3));
      const manchon = ruido(x, y, 70, 43) > 0.7;
      // En primavera revienta de flores; en invierno casi no queda ninguna.
      const cuantas = estacion === 3 ? 1.6 : estacion === 2 ? 0.15 : 1;
      if (azar(cx, cy, 44) > (manchon ? 0.4 : 0.008) * cuantas || !libreDeBorde(x, y) || esSeco(x, y)) return;
      const [u, v] = enVentana(q0, x, y);
      const color = [P.flor, P.hueso, P.florVioleta][Math.floor(ruido(x, y, 160, 45) * 2.999)]!;
      const poner = (i: number, j: number, q: number) => { const k = sobre(u + i, v + j); if (k > 0 && k < 3) l.punto(u + i, v + j, q); };
      poner(1, 0, color); poner(0, 1, color); poner(2, 1, color); poner(1, 2, color);
      poner(1, 1, color === P.flor ? P.fuego : P.flor);
      poner(1, 3, P.pastoHondo); poner(2, 3, P.pastoHondo);
    });

  matas(l, q0, lugares);
  lajas(l, q0, lugares);
  if (cerca({ pos: PASO, largo: 34 } as Paso, x0, y0, wan, wal)) piedrasDelPaso(l, q0);
  for (const p of pasos) if (p.camino) piedrasDeVado(l, p, q0);
  const verdes = CAMPO_DE[estacion];
  if (verdes) for (let i = 0; i < px.length; i++) { const q = verdes.get(px[i]!); if (q !== undefined) px[i] = q; }
  return l;
}

const cerca = (p: Paso, x0: number, y0: number, an: number, al: number): boolean => {
  const r = p.largo + 80;
  return p.pos.x > x0 - r && p.pos.x < x0 + an + r && p.pos.y > y0 - r && p.pos.y < y0 + al + r;
};
/** El vado del pago, con su borde de siempre. */
const enPaso = (x: number, y: number): boolean => Math.hypot(x - PASO.x, (y - PASO.y) * 1.3) < RADIO_PASO;
/** Borde irregular del vado, para que no sea una elipse de compás. */
const hondoPago = (x: number, y: number): number => Math.hypot(x - PASO.x, (y - PASO.y) * 1.3) + (bordeVado(x, y) - 0.5) * 9;
const enPasoPago = (x: number, y: number): boolean => Math.abs(x - PASO.x) < 45 && Math.abs(y - PASO.y) < 36 && enPaso(x, y);

/** Matas altas del palmar y el médano, y juncos del bañado: enteras, si el pie cae en su terreno. */
function matas(l: Lienzo, q0: Ventana, lugares: readonly Sitio[]): void {
  const C = 11;
  porCeldas(q0, C, 12, (cx, cy) => {
      const x = cx * C + Math.floor(azar(cx, cy, 101) * (C - 3));
      const y = cy * C + Math.floor(azar(cx, cy, 102) * (C - 2));
      // Se decide con funciones del punto, no con lo pintado: la ventana vecina dibuja la otra mitad.
      const clase = claseEn(x, y);
      if (clase < 3) return;
      const suerte = azar(cx, cy, 103);
      let formas: string[][] = ALTAS;
      let col: Record<string, number>;
      if (clase === 4) {
        if (suerte > 0.7) return;
        formas = PAJONES;
        col = suerte < 0.18 ? { l: P.pajaLuz, m: P.paja, o: P.pajaHonda } : suerte < 0.45 ? { l: P.secoLuz, m: P.paja, o: P.pajaSombra } : { l: P.pajaLuz, m: P.seco, o: P.secoSombra };
      } else if (clase === 5) {
        if (suerte > 0.34) return;
        formas = JUNCOS;
        col = { l: P.hojaLuz, h: P.hojaSombra, b: P.tierraHonda, o: P.hojaHonda };
      } else if (clase === 6) {
        if (suerte > 0.16) return;
        col = { l: P.pajaLuz, m: P.paja, o: P.arenaSombra };
      } else {
        // En la sierra, matas duras y ralas de paja brava.
        if (suerte > 0.11) return;
        col = { l: P.secoLuz, m: P.secoSombra, o: P.tierraSombra };
      }
      if (orillaAgua(x, y) < 8 || orillaCamino(x, y) < 5 || enLoPisado(lugares, x, y)) return;
      const forma = formas[Math.floor(azar(cx, cy, 104) * formas.length)]!;
      const [u, v] = enVentana(q0, x, y);
      forma.forEach((f, j) => {
        for (let i = 0; i < f.length; i++) if (f[i] !== '.') l.punto(u + i - (f.length >> 1), v + j - forma.length + 1, col[f[i]!]!);
      });
    });
}
const enLoPisado = (lugares: readonly Sitio[], x: number, y: number): boolean =>
  lugares.some((q) => Math.hypot(q.pos.x - x, q.pos.y - y) < 1100 && huellas(q).some((h) => enHuella(h, x, y) < 1.5));
/**
 * Qué hay en un punto, para saber qué planta va: 'agua', nada (camino, tierra pisada, calle, arena) o el pasto que sea.
 * hondo: cuánto adentro del agua.
 */
export type Piso = 'agua' | 'nada' | 'orilla' | 'humedo' | 'claro' | 'pasto' | 'oscuro' | 'seco' | 'sierra' | 'paja';
export function pisoEn(x: number, y: number, anio: number): Piso {
  const da = orillaAgua(x, y);
  if (da < 0) return 'agua';
  if (enCiudad(x, y) || enMuelle(x, y) || enCiudadela(x, y) || da < 3 || orillaCamino(x, y) < 5 || pisado(x, y) || labrado(x, y) !== 0) return 'nada';
  if (enPasoPago(x, y) || bajoMonte(x, y) > 0.1) return 'nada';
  const t = tierraAhi(x, y);
  const costa_ = orillaCosta(x, y);
  const clase = claseEn(x, y);
  if (costa_ < playa(x, y) + 8) return clase === 6 ? 'paja' : 'nada';
  const lugares = SITIOS.filter((s) => abierto(s, anio) && Math.abs(s.pos.x - x) < 1100 && Math.abs(s.pos.y - y) < 1100);
  if (lugares.some((s) => huellas(s).some((h) => enHuella(h, x, y) < 1.35))) return 'nada';
  if (clase === 5) return 'humedo';
  if (da < 26) return 'orilla';
  if (clase === 3) return 'sierra';
  if (clase === 4) return 'paja';
  if (da < 80 || cuantoBanado(t.banado, x, y) > 0.3) return 'humedo';
  return esSeco(x, y) ? 'seco' : esClaro(x, y) ? 'claro' : esOscuro(x, y) ? 'oscuro' : 'pasto';
}

/** La clase de piso de un punto, con las mismas reglas del bucle. */
function claseEn(x: number, y: number): number {
  const t = tierraAhi(x, y);
  const enLaCosta = Math.abs(orillaCosta(x, y)) < PLAYA_MAX + 45;
  if (!enLaCosta && t.sierra <= 0.04 && t.banado <= 0.04 && t.palmar <= 0.04) return 0;
  const dm = enLaCosta ? costa(x, y) : LEJOS;
  if (dm < PLAYA_MAX + 16) {
    const borde = playa(x, y);
    if (dm < borde - 14 || (dm < borde && azar((x - y) >> 1, (x + y) >> 2, 94) > (dm - borde + 14) / 14)) return dm > 34 && dm > borde - 34 ? 6 : 0;
  }
  if (cuantoBanado(t.banado, x, y) > 0.45) return enCharco(x, y, cuantoBanado(t.banado, x, y)) > -0.03 ? 0 : 5;
  if (cuantaSierra(t.sierra, x, y) > 0.45) return 3;
  return cuantoPalmar(t.palmar, x, y) > 0.45 ? 4 : 0;
}

/** Lajas que asoman en la sierra, con su sombra. */
function lajas(l: Lienzo, q0: Ventana, lugares: readonly Sitio[]): void {
  const C = 31;
  porCeldas(q0, C, 34, (cx, cy) => {
      const x = cx * C + Math.floor(azar(cx, cy, 111) * (C - 8));
      const y = cy * C + Math.floor(azar(cx, cy, 112) * (C - 6));
      const s = tierraAhi(x, y).sierra;
      if (s <= 0.04 || azar(cx, cy, 113) > s * 0.36 || cuantaSierra(s, x, y) <= 0.5) return;
      if (cuantoBanado(tierraAhi(x, y).banado, x, y) > 0.3 || orillaAgua(x, y) < 24 || orillaCamino(x, y) < 18 || orillaCosta(x, y) < 130) return;
      if (enLoPisado(lugares, x, y)) return;
      const [u, v] = enVentana(q0, x, y);
      laja(l, u, v, cx, cy);
    });
}
function laja(l: Lienzo, x: number, y: number, cx: number, cy: number): void {
  const grande = azar(cx, cy, 114);
  const an = 7 + Math.floor(grande * grande * 16);
  const al = 4 + Math.floor(an / 4);
  const t = new Lienzo(an + 8, al + 7);
  const losa = (dx: number, dy: number, a: number, h: number, semilla: number): void => {
    for (let j = 0; j < h; j++) {
      // Cantos quebrados: cada fila entra lo suyo de cada lado.
      const punta = Math.abs((j + 0.5) / h - 0.5) * 2;
      const izq = Math.floor(punta * punta * a * 0.3 + azar(j >> 1, semilla, 115) * 2);
      const der = Math.floor(punta * punta * a * 0.22 + azar(j >> 1, semilla, 116) * 3);
      for (let i = izq; i < a - der; i++) t.punto(dx + i, dy + j, j >= h - 2 ? P.piedraSombra : j <= 1 && i < a * 0.6 ? P.piedraLuz : P.piedra);
    }
  };
  losa(2, 2, an, al, cx * 7 + cy);
  if (grande > 0.45) losa(an - 4, al - 1, 7, 4, cx + cy * 5);
  for (let k = 0; k < an / 5; k++) {
    const i = 4 + Math.floor(azar(k, cx + cy, 117) * (an - 5));
    if (t.leer(i, 3) === P.piedra) { t.punto(i, 3, P.piedraSombra); t.punto(i, 4, P.piedraSombra); t.punto(i + 1, 5, P.piedraSombra); }
  }
  t.contorno(P.lineaSuave);
  for (let i = 3; i < an + 3; i++) if (!t.leer(i, al + 3)) t.punto(i, al + 3, P.secoSombra);
  l.pegar(t, x, y);
}

function colorAgua(x: number, y: number, da: number, A: (x: number, y: number) => number, vadoLejos: number): number {
  // Barranca: hay tierra a pocos píxeles hacia arriba.
  let k = 1;
  while (k <= M - 1 && A(x - k, y - k) < 0) k++;
  const su = x - y;
  const sv = (x + y) >> 1;
  const pago = Math.abs(x - PASO.x) < 50 && Math.abs(y - PASO.y) < 42 && (enPaso(x, y) || hondoPago(x, y) < RADIO_PASO);
  if (pago || vadoLejos < RADIO_PASO) {
    const hondo = pago ? hondoPago(x, y) : vadoLejos;
    if (k <= 1) return P.tierra;
    if (hondo > RADIO_PASO - 4) return P.aguaLuz;
    // Fondo de arena que se trasluce y ondas cortas: agua playa.
    const corre = sv + Math.floor(ondaVado(x, y) * 3);
    const onda = Math.floor(corre / 4);
    const trazo = corre % 4 === 0 && azar(Math.floor((su + onda * 5) / 7), onda, 63) < 0.45;
    if (trazo) return P.espuma;
    const arena = arenaVado(x, y);
    const banco = pago ? 0 : 0.07;
    return arena > 0.74 + banco ? P.tierraLuz : arena > 0.66 + banco ? P.tierra : P.aguaLuz;
  }
  if (k <= 2) return P.tierra;
  if (k <= 4) return (su + Math.floor(azar(su >> 2, 0, 51) * 3)) % 5 === 0 ? P.maderaHonda : P.tierraHonda;
  if (k === 5) return P.maderaHonda;
  if (k <= 7) return P.aguaHonda;
  // Orillas de los costados y de abajo
  const roto = azar(su >> 2, sv >> 1, 540);
  if (da > -2.2) return roto < 0.62 ? P.espuma : P.aguaLuz;
  const izquierda = A(x - 2, y + 2) >= 0;
  if (izquierda) return P.aguaHonda;
  // El fondo de la orilla se trasluce: arena, y piedras con el lomo claro.
  if (da > -11) {
    const piedra = azar(su >> 2, (sv + ((su >> 2) & 1)) >> 1, 541);
    if (piedra < 0.1) return (sv + ((su >> 2) & 1)) & 1 ? P.tierraSombra : da > -6 ? P.tierra : P.aguaHonda;
    if (da > -5) return azar(su >> 1, sv, 542) < (da + 5) / 4 ? P.tierra : P.aguaLuz;
    if (azar(su >> 1, sv, 543) < (da + 11) / 9) return P.aguaLuz;
  }
  // Reflejos: rayas horizontales cortas
  const fila = Math.floor(sv / 6);
  const celda = Math.floor((su + fila * 11) / 19);
  const largo = 4 + Math.floor(azar(celda, fila, 52) * 8);
  const desde = Math.floor(azar(celda, fila, 53) * (19 - largo));
  const dentro = (((su + fila * 11) % 19) + 19) % 19;
  if (sv - fila * 6 === 2 && dentro >= desde && dentro < desde + largo && azar(celda, fila, 54) < 0.55) return azar(celda, fila, 55) < 0.25 ? P.espuma : P.aguaLuz;
  return da < -13 + (hondura(x, y) - 0.5) * 6 ? P.aguaHonda : P.agua;
}

/** Una piedra de cruce en el agua, centrada en (cx, cy) del mundo. */
function piedraDeCruce(l: Lienzo, cx: number, cy: number, a: number, h: number, q0: Ventana): void {
  const [u, v] = enVentana(q0, cx, cy);
  const x = u - (a >> 1);
  const y = v - (h >> 1);
  if (x - 2 >= l.an || y - 2 >= l.al || x + a + 2 < 0 || y + h + 4 < 0 || orillaAgua(cx, cy) >= -2) return;
  const t = new Lienzo(a + 4, h + 6);
  t.elipse(2, 2, a, h, P.piedra);
  t.elipse(3, 2, a - 3, h - 3, P.piedraLuz);
  for (let i = 0; i < t.an; i++) for (let j = 2 + h - 2; j < 2 + h; j++) if (t.leer(i, j) === P.piedra) t.punto(i, j, P.piedraSombra);
  t.contorno(P.lineaSuave);
  // Estela: sombra en el agua debajo y espuma a los lados.
  for (let i = 3; i < a + 1; i++) t.punto(i, h + 3, P.aguaHonda);
  for (const [i, j] of [[0, h], [1, h + 2], [2, h + 3], [a + 2, h + 2], [a + 3, h], [a + 1, h + 3]] as [number, number][]) t.punto(i, j, P.espuma);
  l.pegar(t, x - 2, y - 2);
}

/** Piedras de cruce del pago, en dos hileras alternadas siguiendo el camino. */
function piedrasDelPaso(l: Lienzo, q0: Ventana): void {
  const piedras: [number, number, number, number][] = [
    [-27, 1, 9, 6], [-17, -5, 10, 7], [-9, 4, 11, 7], [2, -4, 11, 8], [11, 4, 10, 7], [20, -3, 9, 6], [-20, 11, 6, 4], [8, -14, 6, 4], [27, 5, 7, 5], [-4, 15, 5, 4],
  ];
  for (const [dx, dy, a, h] of piedras) piedraDeCruce(l, PASO.x + dx, PASO.y + dy, a, h, q0);
}
/** Las de los otros pasos de camino: a lo largo del cruce, alternadas, con alguna suelta. */
function piedrasDeVado(l: Lienzo, p: Paso, q0: Ventana): void {
  const n = Math.ceil((p.largo + 6) / 11);
  const lista: [number, number, number, number][] = [];
  for (let i = -n; i <= n; i++) {
    const s = azar(p.pos.x + i, p.pos.y, 121);
    const lado = (i & 1 ? 5 : -5) + Math.floor(azar(p.pos.x, p.pos.y + i, 122) * 5) - 2;
    const a = 9 + Math.floor(s * 3);
    lista.push([Math.round(p.pos.x + p.ux * i * 11 - p.uy * lado), Math.round(p.pos.y + p.uy * i * 11 + p.ux * lado), a, a - 3]);
    if (azar(p.pos.x + i, p.pos.y + i, 123) < 0.3) {
      const otro = -lado * 2.4;
      lista.push([Math.round(p.pos.x + p.ux * (i * 11 + 4) - p.uy * otro), Math.round(p.pos.y + p.uy * (i * 11 + 4) + p.ux * otro), 6, 4]);
    }
  }
  // Las de más abajo tapan a las de arriba.
  lista.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  for (const [x, y, a, h] of lista) piedraDeCruce(l, x, y, a, h, q0);
}
