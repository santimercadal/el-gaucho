/**
 * Los lugares del país donde hay gente: pueblos, postas, estancias, esquinas y tolderías. Todo fijo, con semilla.
 * Cada uno se dibuja con los objetos de siempre, puestos alrededor de su centro.
 */
import { azar } from '../arte/lienzo.ts';
import { TIPOS, type Objeto, type Tipo } from './cosas.ts';
import { CAMINOS_REALES, PAIS, POR_KM, PUEBLOS, elPueblo, enMapa, type Punto } from './pais.ts';
import { orillaAgua, orillaCamino, orillaHonda, tierraAhi } from './terreno.ts';

export type ClaseSitio = 'pueblo' | 'posta' | 'estancia' | 'toldos';
export const OFICIOS = ['posta', 'pulpero', 'puestero', 'estanciera', 'cacique', 'baqueana', 'cura', 'soldado', 'vecina', 'vecino', 'herrero'] as const;
export type OficioSitio = (typeof OFICIOS)[number];
export type Puesto = { oficio: OficioSitio; dx: number; dy: number };
export type Sitio = {
  id: string; clase: ClaseSitio; nombre: string; pos: Punto; desde: number; hasta?: number;
  /** Lo que ocupa: ahí no crece monte. */
  radio: number;
  objetos: Objeto[]; gente: Puesto[];
  /** Caballos atados, como corrimiento desde el centro. */
  caballos: Punto[];
};

type Pieza = [Tipo, number, number, number?, boolean?];
const PRIMER_ID = 90_000_000;
const sitios: Sitio[] = [];
const lejos = (p: Punto, d: number): boolean => sitios.every((s) => Math.hypot(s.pos.x - p.x, s.pos.y - p.y) > d);
const enPago = (p: Punto): boolean => p.x > -1400 && p.y > -1400 && p.x < 3400 && p.y < 2900;
/** El lugar seco más cercano: ni en el agua ni con el agua al lado. */
function enSeco(p: Punto, radio: number): Punto | null {
  for (let r = 0; r <= 1800; r += 90)
    for (let i = 0; i < (r ? 16 : 1); i++) {
      const q = { x: Math.round(p.x + Math.cos((i * Math.PI) / 8) * r), y: Math.round(p.y + Math.sin((i * Math.PI) / 8) * r) };
      let bien = true;
      for (let a = 0; a < 12 && bien; a++) for (const d of [0.5, 1]) if (orillaHonda(q.x + Math.cos((a * Math.PI) / 6) * radio * d, q.y + Math.sin((a * Math.PI) / 6) * radio * 0.75 * d) < 16) { bien = false; break; }
      if (bien && orillaHonda(q.x, q.y) > 16) return q;
    }
  return null;
}
const enFirme = (tipo: Tipo, x: number, y: number): boolean => {
  const [medio, alto] = TIPOS[tipo].base ?? [6, 6];
  return [-medio, 0, medio].every((u) => [0, -alto / 2, -alto].every((v) => orillaAgua(x + u, y + v) >= 6 && (orillaCamino(x + u, y + v) >= 1 || tipo === 'muralla' || tipo === 'porton')));
};
/** Lo que ocupa cada cosa con su gente alrededor, desde el pie: medio ancho, para arriba y para abajo. */
const HOLGURA = { mesita: [66, 44, 30], pulperia: [96, 100, 50] } as const;
/** La pulpería y su mesa no pueden faltar: si su lugar está en el agua o el camino, van al más cercano donde entren. */
function lugarPara(cual: keyof typeof HOLGURA, pos: Punto, { x: dx, y: dy }: Punto, estorban: readonly Pieza[], mudada = false): Punto {
  const [medio, arriba, abajo] = HOLGURA[cual];
  const entra = (x: number, y: number): boolean => [-medio, 0, medio].every((u) => [-24, 0, abajo].every((v) => enFirme(cual, pos.x + x + u, pos.y + y + v)))
    && estorban.every(([tipo, ox, oy]) => Math.abs(ox - x) > TIPOS[tipo].an / 2 + medio || oy < y - arriba || oy - TIPOS[tipo].al > y + abajo);
  if (mudada ? entra(dx, dy) : enFirme(cual, pos.x + dx, pos.y + dy)) return { x: dx, y: dy };
  for (let r = 16; r <= 480; r += 16) for (let k = 0; k < 24; k++) {
    const x = Math.round(dx + Math.cos((k * Math.PI) / 12) * r), y = Math.round(dy + Math.sin((k * Math.PI) / 12) * r);
    if (entra(x, y)) return { x, y };
  }
  return { x: dx, y: dy };
}
/** Arma el lugar. Lo que cae sobre el agua o el camino no se pone. */
function fundar(q: Omit<Sitio, 'objetos'>, piezas: Pieza[]): void {
  const n = sitios.length;
  const objetos = piezas.flatMap(([tipo, dx, dy, variante = 0, espejo = false], i): Objeto[] => {
    const x = q.pos.x + dx;
    const y = q.pos.y + dy;
    if (!enFirme(tipo, x, y)) return [];
    return [{ id: PRIMER_ID + n * 256 + i, tipo, x, y, variante, espejo }];
  });
  sitios.push({ ...q, objetos });
}

// ---------- Pueblos ----------
/** Una manzana: casas a los dos lados de la plaza, con aire para andar. */
function pueblo(id: string, talle: 1 | 2 | 3): { piezas: Pieza[]; gente: Puesto[]; radio: number; caballos: Punto[] } {
  const s = [...id].reduce((h, c) => h * 31 + c.charCodeAt(0), 7) % 9973;
  const al = (k: number): number => azar(k, s, 700);
  const piezas: Pieza[] = [];
  const casa = (dx: number, dy: number, k: number): void => {
    const buena = al(k) < (talle === 1 ? 0.12 : 0.6);
    piezas.push([buena ? 'azotea' : 'rancho', dx + Math.round((al(k + 40) - 0.5) * 16), dy + Math.round((al(k + 80) - 0.5) * 10), Math.floor(al(k + 120) * 2), al(k + 160) < 0.5]);
  };
  piezas.push(talle === 1 ? ['capilla', -10, -96] : ['iglesia', 0, -110], ['pulperia', 190, -90], ['palenque', 200, -58], ['pozo', -70, 6], ['barril', 268, -86], ['barril', 280, -80]);
  const cols = talle === 1 ? [-300, -170, 330] : [-430, -300, -170, 330, 460];
  const filas = talle === 1 ? [-60, 120, 250] : [-200, -60, 120, 260, 400];
  let k = 1;
  for (const y of filas) for (const x of cols) { if (al(k + 200) < (talle === 1 ? 0.62 : 0.85)) casa(x, y, k); k++; }
  for (const x of [-40, 90, 210]) { if (al(k + 200) < 0.8) casa(x, 200 + (k % 2) * 14, k); k++; }
  piezas.push(['ombu', 110, 70], ['horno', -236, 40], ['carreta', 300, 20, 0, al(3) < 0.5], ['fogon', 60, 270], ['estaqueado', -120, 300]);
  piezas.push(['mesita', 112, -22]);
  const gente: Puesto[] = [{ oficio: 'pulpero', dx: 190, dy: -82 }, { oficio: 'cura', dx: -8, dy: -84 }, { oficio: 'vecina', dx: -96, dy: 18 }, { oficio: 'vecino', dx: 90, dy: 96 }, { oficio: 'herrero', dx: 276, dy: 34 }];
  if (talle > 1) gente.push({ oficio: 'soldado', dx: 60, dy: -84 });
  return { piezas, gente, radio: talle === 1 ? 430 : 560, caballos: [{ x: 174, y: -42 }, { x: 226, y: -40 }] };
}
/** Montevideo es plaza amurallada: del lado de tierra se llega hasta el portón de San Pedro. */
function montevideo(): { piezas: Pieza[]; gente: Puesto[]; radio: number; caballos: Punto[] } {
  const piezas: Pieza[] = [['porton', 0, -40]];
  for (let i = 1; i <= 9; i++) for (const lado of [-1, 1]) piezas.push(['muralla', lado * (16 + i * 64), -40, i % 2]);
  piezas.push(['garita', -86, -2], ['garita', 86, -2, 0, true], ['pulperia', 250, 190], ['palenque', 262, 222], ['pozo', -170, 150], ['ombu', -330, 260], ['carreta', -210, 250], ['carreta', -90, 300, 0, true],
    ['rancho', -420, 140], ['rancho', -470, 330, 1], ['azotea', 420, 150], ['rancho', 420, 330, 1, true], ['azotea', 120, 380], ['rancho', -240, 430], ['horno', 340, 300], ['barril', 330, 194], ['barril', 344, 200], ['fogon', -120, 210], ['mesita', 184, 262]);
  return { piezas, radio: 640, caballos: [{ x: 238, y: 238 }, { x: 290, y: 240 }], gente: [
    { oficio: 'soldado', dx: -34, dy: -14 }, { oficio: 'soldado', dx: 34, dy: -14 }, { oficio: 'pulpero', dx: 250, dy: 198 }, { oficio: 'vecina', dx: -190, dy: 168 }, { oficio: 'vecino', dx: -140, dy: 232 }, { oficio: 'herrero', dx: 366, dy: 312 }] };
}
for (const p of PUEBLOS) {
  const { piezas, gente, radio, caballos } = p.id === 'montevideo' ? montevideo() : pueblo(p.id, p.talle);
  // La plaza va al costado del camino, no encima.
  const pos = enSeco(p.id === 'montevideo' ? p.pos : { x: p.pos.x, y: p.pos.y }, radio * 0.6) ?? p.pos;
  const de = piezas.findIndex(([tipo]) => tipo === 'pulperia');
  const [, px, py] = piezas[de]!;
  // El palenque, los barriles, el pulpero, los caballos y la mesa se mudan con ella.
  const suya = ([tipo, x, y]: Pieza): boolean => tipo === 'mesita' || ((tipo === 'palenque' || tipo === 'barril' || tipo === 'pulperia') && Math.hypot(x - px, y - py) < 110);
  const va = lugarPara('pulperia', pos, { x: px, y: py }, piezas.filter((q) => !suya(q)));
  const mx = va.x - px, my = va.y - py;
  for (const q of piezas) if (suya(q)) { q[1] += mx; q[2] += my; }
  for (const c of caballos) { c.x += mx; c.y += my; }
  for (const g of gente) if (g.oficio === 'pulpero') { g.dx += mx; g.dy += my; }
  const mesa = piezas.find(([tipo]) => tipo === 'mesita')!;
  const lugar = lugarPara('mesita', pos, { x: mesa[1], y: mesa[2] }, piezas.filter((q) => q !== mesa), !!(mx || my));
  mesa[1] = lugar.x;
  mesa[2] = lugar.y;
  fundar({ id: p.id, clase: 'pueblo', nombre: p.nombre, pos, desde: p.desde, ...(p.hasta ? { hasta: p.hasta } : {}), radio, gente, caballos }, piezas);
}

// ---------- Postas, cada cinco o seis leguas de camino ----------
const POSTAS = ['del Sauce', 'del Ombú', 'de la Cuchilla', 'del Bajo', 'de los Pozos', 'del Tala', 'de Ña Tomasa', 'del Alto', 'de las Ánimas', 'del Quemado', 'del Portugués', 'de la Cañada', 'de los Cardos', 'del Tuerto', 'de la Loma', 'del Vasco', 'de los Aperos', 'de Juan Soltero', 'del Cerrito', 'de la Horqueta'];
{
  let n = 0;
  for (const camino of CAMINOS_REALES) {
    let falta = 6500;
    for (let i = 1; i < camino.length; i++) {
      const a = camino[i - 1]!;
      const b = camino[i]!;
      falta -= Math.hypot(b.x - a.x, b.y - a.y);
      if (falta > 0) continue;
      const largo = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const lado = azar(b.x, b.y, 710) < 0.5 ? 1 : -1;
      const p = { x: Math.round(b.x - ((b.y - a.y) / largo) * 120 * lado), y: Math.round(b.y + ((b.x - a.x) / largo) * 120 * lado) };
      if (enPago(p) || !lejos(p, 4200)) continue;
      const pos = enSeco(p, 170);
      if (!pos || Math.hypot(pos.x - p.x, pos.y - p.y) > 500) continue;
      const e = azar(b.x, b.y, 711) < 0.5;
      fundar({ id: `posta-${n}`, clase: 'posta', nombre: `Posta ${POSTAS[n % POSTAS.length]!}`, pos, desde: 1797, radio: 200, caballos: [{ x: 58, y: 46 }, { x: 110, y: 48 }, { x: 82, y: 76 }],
        gente: [{ oficio: 'posta', dx: 20, dy: 12 }, ...(n % 3 === 0 ? [{ oficio: 'baqueana' as const, dx: -76, dy: 60 }] : [])] },
      [['rancho', -20, 0, n % 2, e], ['palenque', 62, 28], ['palenque', 108, 28], ['pozo', -110, 10], ['ombu', -150, 90], ['fogon', -70, 76], ['estaqueado', 60, -60], ['barril', 38, 2]]);
      n++;
      falta = 8200 + azar(b.x, b.y, 712) * 2600;
    }
  }
}

// ---------- Estancias, más seguidas cerca de Montevideo ----------
const DUENOS = ['de los Viana', 'de Ramallo', 'del Rincón', 'de la Viuda', 'de Suárez', 'San Miguel', 'de Bustamante', 'de los Curas', 'La Calera', 'de Zamudio', 'del Paso', 'Santa Rosa', 'de Cardozo', 'La Mariscala', 'de Larrea', 'San Ignacio', 'del Alto', 'de Melgarejo'];
{
  const L = 9000;
  const mvd = elPueblo('montevideo').pos;
  let n = 0;
  for (let j = Math.floor(PAIS.y0 / L); j * L < PAIS.y1; j++) for (let i = Math.floor(PAIS.x0 / L); i * L < PAIS.x1; i++) {
    const p = { x: Math.round((i + 0.15 + azar(i, j, 720) * 0.7) * L), y: Math.round((j + 0.15 + azar(i, j, 721) * 0.7) * L) };
    const km = Math.hypot(p.x - mvd.x, p.y - mvd.y) / POR_KM;
    if (azar(i, j, 722) > Math.max(0.16, 0.95 - km / 420) || enPago(p) || orillaCamino(p.x, p.y) < 60 || tierraAhi(p.x, p.y).banado > 0.4 || !lejos(p, 2600)) continue;
    const pos = enSeco(p, 260);
    if (!pos || Math.hypot(pos.x - p.x, pos.y - p.y) > 700) continue;
    const corral: Pieza[] = [];
    for (let x = -240; x <= -80; x += 16) { corral.push(['corral', x, 60, Math.abs(x / 16) % 2]); if (x < -176 || x > -144) corral.push(['corral', x, 156, Math.abs(x / 16) % 2]); }
    for (let y = 76; y < 156; y += 16) corral.push(['corral', -240, y, 2], ['corral', -80, y, 2]);
    fundar({ id: `estancia-${n}`, clase: 'estancia', nombre: `Estancia ${DUENOS[n % DUENOS.length]!}`, pos, desde: 1797, radio: 330, caballos: [{ x: 96, y: 72 }, { x: 148, y: 74 }],
      gente: [{ oficio: n % 2 ? 'estanciera' : 'puestero', dx: 0, dy: 14 }, { oficio: 'vecino', dx: 160, dy: 110 }] },
    [[km < 120 ? 'azotea' : 'rancho', 0, 0, 1], ['rancho', 130, -30, 0, true], ['palenque', 120, 54], ['pozo', -90, -20], ['ombu', 230, 40], ['fogon', 60, 110], ['estaqueado', 200, 130], ['horno', -60, 20], ...corral]);
    n++;
  }
}

// ---------- Tolderías charrúas y minuanes, al norte del Río Negro. Dónde estaban exactamente: [a verificar] ----------
[[-56.95, -31.55, 'del Arapey'], [-56.30, -31.35, 'de Mataojo'], [-57.05, -32.35, 'del Queguay'], [-55.95, -32.35, 'de Tacuarembó'], [-56.55, -30.75, 'del Cuareim'], [-55.10, -31.80, 'de Caraguatá']].forEach(([lon, lat, de], n) => {
  const p = enMapa(lon as number, lat as number);
  const pos = enSeco(p, 260) ?? p;
  // Se fueron corriendo hacia el norte, empujados por las partidas.
  fundar({ id: `toldos-${n}`, clase: 'toldos', nombre: `Toldos ${de as string}`, pos, desde: 1797, radio: 300, caballos: [{ x: -196, y: 86 }, { x: -142, y: 112 }, { x: -210, y: 138 }, { x: 180, y: 120 }],
    gente: [{ oficio: 'cacique', dx: 6, dy: 40 }, { oficio: 'baqueana', dx: -70, dy: 70 }, { oficio: 'vecino', dx: 96, dy: 60 }] },
  [['toldo', 0, 0], ['toldo', -120, 10, 1], ['toldo', 126, 4, 1, true], ['toldo', -60, -90, 0, true], ['toldo', 80, -96], ['toldo', 200, 80, 0, true], ['fogon', 20, 84], ['fogon', -110, 70], ['estaqueado', 150, 110], ['estaqueado', -170, 50], ['estaqueado', 60, 150]]);
});

export const SITIOS: readonly Sitio[] = sitios;
export const elSitio = (id: string): Sitio | undefined => sitios.find((s) => s.id === id);
export const abierto = (s: Sitio, anio: number): boolean => anio >= s.desde && (s.hasta === undefined || anio < s.hasta);

const LADO = 2048;
const mapa = new Map<string, Sitio[]>();
for (const s of sitios)
  for (let i = Math.floor((s.pos.x - 700) / LADO); i <= Math.floor((s.pos.x + 700) / LADO); i++)
    for (let j = Math.floor((s.pos.y - 700) / LADO); j <= Math.floor((s.pos.y + 700) / LADO); j++) (mapa.get(`${i},${j}`) ?? mapa.set(`${i},${j}`, []).get(`${i},${j}`)!).push(s);
/** Los lugares que pueden tocar ese punto (hasta 700 px de su centro). */
export const sitiosCerca = (x: number, y: number): readonly Sitio[] => mapa.get(`${Math.floor(x / LADO)},${Math.floor(y / LADO)}`) ?? [];
/** El lugar en el que se está, si ya existe. */
export const sitioEn = (p: Punto, anio: number): Sitio | null => sitiosCerca(p.x, p.y).find((s) => abierto(s, anio) && Math.hypot(s.pos.x - p.x, s.pos.y - p.y) < s.radio) ?? null;
const objetos = new Map(sitios.flatMap((s) => s.objetos.map((o) => [o.id, o] as const)));
export const objetoDeSitio = (id: number): Objeto | undefined => objetos.get(id);

/** 0 a 1: cuánto alcanza la autoridad ahí. Todo junto a un pueblo, casi nada a cien kilómetros. */
export function autoridad(p: Punto, anio: number): number {
  let r = 0;
  for (const q of PUEBLOS) {
    if (anio < q.desde || (q.hasta !== undefined && anio >= q.hasta)) continue;
    r = Math.max(r, 1 - Math.hypot(q.pos.x - p.x, q.pos.y - p.y) / POR_KM / (q.talle === 1 ? 55 : q.talle === 2 ? 90 : 130));
  }
  return Math.max(0, r);
}
