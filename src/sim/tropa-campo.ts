/** El campamento que se ve: las cosas, la gente y lo que hace cada cual según la hora. */
import { ASPECTO_INICIAL, type Aspecto } from '../arte/personaje.ts';
import { CAMPAMENTOS, hayBandera, type Campamento0 } from './campanas.ts';
import type { Rol } from './charla-tropa.ts';
import type { Punto } from './mapa.ts';
import { CAMPO } from './numeros-tropa.ts';
import { MINUTOS_DIA, mes, mesDe } from './tiempo.ts';
import type { Figurante, Uniforme, Utileria } from './tipos-campana.ts';
import type { IdBando } from './tipos-bandos.ts';
import type { Mirada, Mundo } from './tipos.ts';

/** El campamento activo más a mano, hasta esa distancia en cada eje. */
export function campoA(m: Mundo, rx: number, ry: number, bando?: IdBando): Campamento0 | null {
  const { x, y } = m.jugador.pos;
  let k = -1;
  for (const q of CAMPAMENTOS) {
    if (Math.abs(q.pos.x - x) > rx || Math.abs(q.pos.y - y) > ry || (bando && q.bando !== bando)) continue;
    if (k < 0) k = mesDe(m.minuto);
    if (k >= q.desde && k < q.hasta) return q;
  }
  return null;
}
/** El que está levantado hoy para ese bando, esté donde esté. */
export const campoDe = (minuto: number, bando: IdBando): Campamento0 | null => {
  const k = mesDe(minuto);
  return CAMPAMENTOS.find((q) => q.bando === bando && k >= q.desde && k < q.hasta) ?? null;
};

/** Lugares del campamento, desde el centro. */
export const SITIO = {
  guardia: { x: 0, y: -185 }, poste: { x: -60, y: 165 }, lena: { x: -245, y: -130 }, agua: { x: 240, y: -130 },
  fogon: { x: -70, y: 0 }, sogas: { x: 200, y: 30 }, entrada: { x: 0, y: 60 },
} as const;
export const en = (c: Campamento0, p: Punto): Punto => ({ x: c.pos.x + p.x, y: c.pos.y + p.y });

// ---------- Las cosas ----------
type Cosa = [cuadro: string, x: number, y: number, base?: readonly [number, number], cuadros?: number];
const FOGONES: readonly Punto[] = [{ x: -70, y: 0 }, { x: 80, y: 20 }, { x: 10, y: 100 }];
const COSAS: readonly Cosa[] = [
  ['carpa-jefe', 0, -122, [22, 10]], ['mesa-campana', -44, -96, [12, 6]],
  ['carpa-0', -130, -62, [18, 8]], ['carpa-1', -76, -78, [18, 8]], ['carpa-0', 112, -74, [18, 8]], ['carpa-1', 168, -46, [18, 8]],
  ['toldito', -126, 52], ['toldito', 134, 74],
  ['carreta-0', -200, -8, [30, 10]], ['carreta-1', -188, 98, [30, 10]], ['buey-0', -152, -4, [14, 6]], ['buey-0', -142, 102, [14, 6]],
  ['caballada', 200, 26, [30, 5]], ['pabellon', 46, -42, [8, 4]], ['pabellon', -18, 52, [8, 4]],
  ['poste-lanza', SITIO.poste.x, SITIO.poste.y, [3, 3]], ['caido-tala', SITIO.lena.x, SITIO.lena.y], ['pozo-0', SITIO.agua.x, SITIO.agua.y, [12, 8]],
];
const hechas = new Map<string, readonly Utileria[]>();
export function cosasDe(c: Campamento0): readonly Utileria[] {
  let r = hechas.get(c.id);
  if (r) return r;
  const cosa = (i: number, cuadro: string, x: number, y: number, base?: readonly [number, number], cuadros?: number): Utileria =>
    ({ id: `tropa:${c.id}:c${i}`, cuadro, pos: en(c, { x, y }), espejo: x > 0 && !cuadro.startsWith('bandera'), ...(base ? { base } : {}), ...(cuadros ? { cuadros } : {}) });
  const todas: Cosa[] = [
    ...COSAS,
    ...FOGONES.map((p): Cosa => ['fogata', p.x, p.y, [8, 6], 3]),
    ...(hayBandera(c.bando, c.desde) ? [[`bandera-${c.bando}`, 46, -124, [2, 3], 3] as Cosa] : []),
    ['flete-0', 184, 18, [18, 4]], ['flete-1', 224, 21, [18, 4]],
    // Los grandes tienen más carpas y más carretas.
    ...(c.cuantos >= 2000 ? ([['carpa-0', 150, -112, [18, 8]], ['carpa-1', -150, -118, [18, 8]], ['carreta-rota', 232, 112, [30, 10]]] as Cosa[]) : []),
  ];
  hechas.set(c.id, (r = todas.map(([q, x, y, base, cuadros], i) => cosa(i, q, x, y, base, cuadros))));
  return r;
}

// ---------- La gente ----------
const A = (o: Partial<Aspecto>): Aspecto => ({ ...ASPECTO_INICIAL, ...o });
/** Nueve caras para todo el campamento. */
export const CARAS = {
  sargento: A({ barba: 2, sombrero: 1, colorSombrero: 4, prenda: 2, tela: 3 }),
  mozo: A({ barba: 0, sombrero: 2, colorSombrero: 1, prenda: 0, tela: 6, diseno: 1 }),
  viejo: A({ barba: 1, pelo: 1, sombrero: 1, colorSombrero: 5, prenda: 1, tela: 4 }),
  liberto: A({ piel: 4, barba: 0, sombrero: 3, colorSombrero: 1, prenda: 1, tela: 2 }),
  lancera: A({ peinado: 2, barba: 0, sombrero: 2, colorSombrero: 1, prenda: 1, tela: 1 }),
  vecina: A({ peinado: 3, barba: 0, sombrero: 4, colorSombrero: 2, prenda: 3, tela: 3 }),
  paisano: A({ peinado: 1, barba: 2, sombrero: 1, colorSombrero: 2, prenda: 0, tela: 4, diseno: 3 }),
  china: A({ piel: 3, peinado: 2, barba: 0, sombrero: 0, prenda: 3, tela: 5 }),
  jefe: A({ barba: 0, peinado: 1, sombrero: 0, prenda: 2, tela: 5 }),
} as const;

type Quien = {
  rol?: Rol; cara: keyof typeof CARAS; uniforme?: boolean; arma?: Figurante['arma'];
  /** De día: dónde, y hasta dónde va y viene. */ dia: [number, number]; a?: [number, number];
  /** De noche, junto a qué fogón. Los centinelas no se sientan. */ fuego?: number; duerme?: boolean;
};
const G: readonly Quien[] = [
  { rol: 'sargento', cara: 'sargento', uniforme: true, arma: 'sable', dia: [-6, 24], fuego: 0 },
  { rol: 'jefe', cara: 'jefe', dia: [16, -106] },
  { rol: 'pagador', cara: 'viejo', dia: [-56, -82], fuego: 1 },
  { rol: 'cantor', cara: 'paisano', dia: [-96, 16], fuego: 0 },
  { rol: 'jugador', cara: 'viejo', dia: [-44, 18], fuego: 0 },
  { rol: 'curandera', cara: 'vecina', dia: [128, 94], fuego: 2 },
  { rol: 'volvedor', cara: 'paisano', dia: [-122, 68], fuego: 2 },
  { rol: 'liberto', cara: 'liberto', uniforme: true, arma: 'fusil', dia: [104, -22], fuego: 1 },
  { rol: 'lancera', cara: 'lancera', arma: 'lanza', dia: [-28, 130], fuego: 2 },
  { rol: 'cocinera', cara: 'china', dia: [58, 40], fuego: 1 },
  { cara: 'mozo', uniforme: true, arma: 'lanza', dia: [-240, 36], a: [-240, -44] },
  { cara: 'mozo', uniforme: true, arma: 'lanza', dia: [244, 60], a: [244, -20] },
  { cara: 'viejo', uniforme: true, arma: 'fusil', dia: [-74, -172], a: [-24, -172] },
  { cara: 'liberto', uniforme: true, arma: 'fusil', dia: [40, 182], a: [100, 182] },
  { cara: 'vecina', dia: [216, -96], a: [96, 36], fuego: 1 },
  { cara: 'mozo', arma: 'lanza', dia: [164, 62], a: [200, 58], fuego: 1 },
  { cara: 'mozo', dia: [-164, 20], a: [-104, -36], fuego: 0, duerme: true },
  { cara: 'paisano', dia: [34, 112], fuego: 2 },
  { cara: 'china', dia: [-148, 66], fuego: 2, duerme: true },
  { cara: 'viejo', dia: [62, -30], fuego: 1 },
];
/** Alrededor del fuego: a cada uno su lugar. */
const RONDA: readonly (readonly [number, number])[] = [[-26, 4], [26, 6], [-14, -18], [16, -16], [-18, 22], [20, 24], [0, 28], [-34, -8], [34, -10]];
const PASOS = [1, 0, 2, 0] as const;

function uniformeDe(bando: IdBando, minuto: number, q: Quien): Uniforme | undefined {
  if (q.cara === 'liberto') return bando === 'portugues' ? undefined : 'libertos';
  if (!q.uniforme) return undefined;
  // La tropa de Artigas va con lo suyo, salvo unos pocos.
  if (bando === 'artiguista') return q.cara === 'sargento' ? 'blandengue' : undefined;
  return bando === 'porteno' ? 'porteno' : mesDe(minuto) < mes(1822, 10) ? 'portugues' : 'imperio';
}
export const mirar = (dx: number, dy: number, paso: 0 | 1 | 2 = 0): Mirada =>
  Math.abs(dx) > Math.abs(dy) ? { vista: 'costado', espejo: dx < 0, paso } : { vista: dy < 0 ? 'espalda' : 'frente', espejo: false, paso };
/** De 0 (día) a 1 (noche): se arriman al fogón de 19:30 a 20:30 y se levantan de 5:30 a 6:30. */
export function noche(minuto: number): number {
  const h = minuto % MINUTOS_DIA;
  const entre = (de: number): number => Math.max(0, Math.min(1, (h - de) / 60));
  return h > 720 ? entre(1170) : 1 - entre(330);
}
const VUELTA = 90;
/** Ida y vuelta con un descanso en cada punta. t: minutos de juego. */
function recorrido(q: Quien, t: number): { x: number; y: number; dx: number; dy: number; anda: boolean } {
  const [x, y] = q.dia;
  if (!q.a) return { x, y, dx: 0, dy: 1, anda: false };
  const f = (t % VUELTA) / VUELTA;
  const ida = f < 0.5;
  const k = Math.max(0, Math.min(1, ((ida ? f : f - 0.5) * 2 - 0.2) / 0.8));
  const s = ida ? k : 1 - k;
  const signo = ida ? 1 : -1;
  return { x: x + (q.a[0] - x) * s, y: y + (q.a[1] - y) * s, dx: (q.a[0] - x) * signo, dy: (q.a[1] - y) * signo, anda: k > 0 && k < 1 };
}

export type Persona0 = Figurante & { rol?: Rol };
export function genteDe(m: Mundo, c: Campamento0): Persona0[] {
  const n = noche(m.minuto);
  const hora = Math.floor((m.minuto % MINUTOS_DIA) / 60);
  const paso = PASOS[Math.floor(m.minuto * 3) % PASOS.length]!;
  const r: Persona0[] = [];
  G.forEach((q, i) => {
    // El que manda se guarda de noche.
    if (q.rol === 'jefe' && (hora < 7 || hora >= 20)) return;
    let { x, y, dx, dy, anda } = recorrido(q, m.minuto + i * 37);
    let postura: Figurante['postura'] = 'parado';
    if (q.fuego !== undefined && n > 0) {
      const f = FOGONES[q.fuego]!;
      const [rx, ry] = RONDA[i % RONDA.length]!;
      dx = f.x + rx - x;
      dy = f.y + ry - y;
      x += dx * n;
      y += dy * n;
      anda = n < 1;
      if (n === 1) {
        dx = -rx;
        dy = -ry;
        postura = q.duerme && (hora >= 23 || hora < 5) ? 'acostado' : 'agachado';
      }
    }
    const uniforme = uniformeDe(c.bando, m.minuto, q);
    r.push({
      id: `tropa:${c.id}:${i}`, aspecto: CARAS[q.cara], ...(uniforme ? { uniforme } : {}), pos: en(c, { x: Math.round(x), y: Math.round(y) }),
      mirada: mirar(dx, dy, anda ? paso : 0), caballo: -1, marcha: 'quieto', arma: postura === 'parado' ? q.arma ?? 'nada' : 'nada', postura, ...(q.rol ? { rol: q.rol } : {}),
    });
  });
  return r;
}
/** Con quién se puede conversar desde donde se está. */
export function rolCerca(m: Mundo, c: Campamento0, rol?: Rol): Rol | null {
  const { x, y } = m.jugador.pos;
  let d: number = CAMPO.hablar;
  let r: Rol | null = null;
  for (const g of genteDe(m, c)) {
    if (!g.rol || (rol && g.rol !== rol)) continue;
    const e = Math.hypot(g.pos.x - x, g.pos.y - y);
    if (e <= d) { d = e; r = g.rol; }
  }
  return r;
}
