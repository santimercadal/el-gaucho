/** Los animales del campo: tropas de vacas y baguales, y bichos que disparan. Nacen con la zona y se olvidan al alejarse. */
import { azar as deCelda } from '../arte/lienzo.ts';
import { caballoNuevo } from './caballos.ts';
import { dist } from './lugares.ts';
import { PALENQUES, type Punto } from './mapa.ts';
import { FAUNA, TOPES } from './numeros.ts';
import { PAIS } from './pais.ts';
import { abierto, autoridad, sitiosCerca } from './sitios.ts';
import { tierraAhi } from './terreno.ts';
import { azar, fechaDe } from './tiempo.ts';
import type { Bicho, Mundo } from './tipos.ts';
import { choqueVaca } from './vivo.ts';

const B = FAUNA.bloque;
const X0 = Math.floor(PAIS.x0 / B);
const Y0 = Math.floor(PAIS.y0 / B);
const AN = Math.ceil(PAIS.x1 / B) - X0 + 1;
const AL = Math.ceil(PAIS.y1 / B) - Y0 + 1;
/** Ids de zona: siempre negativos. Diez lugares por cuadrado y clase; los de los sitios, más abajo. */
const deBloque = (bx: number, by: number, k: number): number => -(1 + ((by - Y0) * AN + bx - X0) * 32 + k);
const DE_SITIOS = -(AN * AL * 32 + 100);
const esPago = (bx: number, by: number): boolean => (bx + 1) * B > -500 && (by + 1) * B > -500 && bx * B < 2548 && by * B < 2036;

export function tomar(m: Mundo, id: number): void {
  if (id >= 0 || m.tomados.some((t) => t.id === id)) return;
  m.tomados.push({ id, desde: m.minuto });
  if (m.tomados.length > TOPES.tomados) m.tomados.shift();
}
const falta = (m: Mundo, id: number): boolean => m.tomados.some((t) => t.id === id && m.minuto - t.desde < FAUNA.vuelve);

/** Lugares alrededor de un centro donde entra un animal. */
function lugares(m: Mundo, c: Punto, cuantos: number, semilla: number): (Punto | null)[] {
  const libre = choqueVaca(m);
  return Array.from({ length: cuantos }, (_, i) => {
    for (let k = 0; k < 4; k++) {
      const a = deCelda(c.x + i, c.y, semilla + k) * Math.PI * 2;
      const r = 30 + deCelda(c.x, c.y + i, semilla + k + 9) * 110;
      const p = { x: Math.round(c.x + Math.cos(a) * r), y: Math.round(c.y + Math.sin(a) * r * 0.7) };
      if (libre(p.x, p.y)) return p;
    }
    return null;
  });
}

function poblar(m: Mundo, bx: number, by: number): void {
  const c = { x: Math.round((bx + 0.2 + deCelda(bx, by, 901) * 0.6) * B), y: Math.round((by + 0.2 + deCelda(bx, by, 902) * 0.6) * B) };
  if (dist(c, m.jugador.pos) > FAUNA.aparece) return;
  const { anio } = fechaDe(m.minuto);
  if (sitiosCerca(c.x, c.y).some((s) => abierto(s, anio) && dist(s.pos, c) < s.radio + 200)) return;
  const que = deCelda(bx, by, 903);
  const manda = autoridad(c, anio);
  const nace = deCelda(bx, by, 904);
  if (que < FAUNA.vacas) {
    lugares(m, c, 3 + Math.floor(nace * 4), 910).forEach((p, i) => {
      const id = deBloque(bx, by, i);
      if (!p || falta(m, id) || m.vacas.some((v) => v.id === id) || m.vacas.length >= TOPES.vacas) return;
      // Cerca de los pueblos casi todo tiene dueño; lejos, casi todo es cimarrón.
      m.vacas.push({ id, variante: (i + bx) & 1 ? 1 : i % 3, pos: p, espejo: i % 2 === 0, paso: 0, estado: 'suelta', conDueno: nace < manda, faena: 0, cortes: 0, desde: 0, mia: false, casa: { ...p } });
    });
  } else if (que < FAUNA.vacas + FAUNA.baguales * (1.4 - manda)) {
    lugares(m, c, 3 + Math.floor(nace * 3), 920).forEach((p, i) => {
      const id = deBloque(bx, by, 10 + i);
      if (!p || falta(m, id) || m.caballos.some((v) => v.id === id)) return;
      m.caballos.push(caballoNuevo({ id, pos: p, semilla: deCelda(bx * 7 + i, by, 921), dueno: 'nadie', manso: 0 }));
    });
  } else if (que > 1 - FAUNA.bichos) {
    const clase = tierraAhi(c.x, c.y).banado > 0.3 || nace < 0.45 ? 'venado' : 'nandu';
    lugares(m, c, 2 + Math.floor(nace * 3), 930).forEach((p, i) => {
      const id = deBloque(bx, by, 20 + i);
      if (p && !m.bichos.some((v) => v.id === id)) m.bichos.push({ id, clase, pos: p, espejo: i % 2 === 0, paso: 0, corre: false });
    });
  }
}

/** Los atados en los palenques de los sitios, que tienen dueño. */
function palenques(m: Mundo): void {
  const { anio } = fechaDe(m.minuto);
  const { pos } = m.jugador;
  const atar = (n: number, i: number, p: Punto): void => {
    const id = DE_SITIOS - n * 8 - i;
    if (falta(m, id) || m.caballos.some((v) => v.id === id) || !choqueVaca(m)(p.x, p.y)) return;
    m.caballos.push(caballoNuevo({ id, pos: p, semilla: deCelda(n, i, 941), dueno: 'ajeno', manso: 100, recado: true }));
  };
  for (const s of sitiosCerca(pos.x, pos.y)) {
    if (!abierto(s, anio) || dist(s.pos, pos) > FAUNA.aparece) continue;
    const n = [...s.id].reduce((h, q) => (h * 31 + q.charCodeAt(0)) % 100_003, 7);
    s.caballos.forEach((d, i) => atar(n, i, { x: s.pos.x + d.x, y: s.pos.y + d.y }));
  }
  // El de la pulpería y el de la estancia del pago.
  PALENQUES.forEach((p, i) => { if (dist(p, pos) <= FAUNA.aparece) atar(100_004, i, p); });
}

type Ronda = { t: number; donde: Punto | null };
const rondas = new WeakMap<Mundo, Ronda>();
type Animo = { x: number; y: number; t: number; andado: number };
const animos = new WeakMap<Bicho, Animo>();
const PATAS = [1, 0, 2, 0] as const;

export function moverFauna(m: Mundo, dt: number): void {
  let r = rondas.get(m);
  if (!r) rondas.set(m, (r = { t: 0, donde: null }));
  r.t -= dt;
  const { pos } = m.jugador;
  if (r.t <= 0 || !r.donde || dist(r.donde, pos) > 200) {
    r.t = 2;
    r.donde = { ...pos };
    const lejos = (p: Punto): boolean => dist(p, pos) > FAUNA.olvida;
    if (m.vacas.some((v) => v.id < 0 && !v.mia && lejos(v.pos))) m.vacas = m.vacas.filter((v) => !(v.id < 0 && !v.mia && v.estado !== 'enlazada' && lejos(v.pos)));
    if (m.caballos.some((c) => c.id < 0 && lejos(c.pos))) m.caballos = m.caballos.filter((c) => !(c.id < 0 && c.dueno !== 'mio' && c.estado !== 'montado' && c.estado !== 'enlazado' && lejos(c.pos)));
    if (m.bichos.some((b) => lejos(b.pos))) m.bichos = m.bichos.filter((b) => !lejos(b.pos));
    for (let by = Math.floor((pos.y - FAUNA.aparece) / B); by <= Math.floor((pos.y + FAUNA.aparece) / B); by++)
      for (let bx = Math.floor((pos.x - FAUNA.aparece) / B); bx <= Math.floor((pos.x + FAUNA.aparece) / B); bx++) if (!esPago(bx, by) && bx >= X0 && by >= Y0 && bx < X0 + AN && by < Y0 + AL) poblar(m, bx, by);
    palenques(m);
  }
  const libre = choqueVaca(m);
  const montado = m.caballos.some((c) => c.estado === 'montado');
  for (const b of m.bichos) {
    const d = dist(b.pos, pos);
    if (d > 700) continue;
    let a = animos.get(b);
    if (!a) animos.set(b, (a = { x: 0, y: 0, t: 1 + (Math.abs(b.id) % 5), andado: 0 }));
    a.t -= dt;
    const huye = m.jugador.agachado && !montado ? FAUNA.huye * 0.5 : FAUNA.huye * (montado ? 1.4 : 1);
    if (d < huye && (!b.corre || a.t <= 0)) {
      const giro = (azar(m) - 0.5) * 0.9 + Math.atan2(b.pos.y - pos.y, b.pos.x - pos.x);
      Object.assign(a, { x: Math.cos(giro), y: Math.sin(giro), t: 1.2 + azar(m) });
      b.corre = true;
    } else if (a.t <= 0) {
      b.corre = false;
      const anda = azar(m) < 0.4;
      const giro = azar(m) * Math.PI * 2;
      Object.assign(a, { x: anda ? Math.cos(giro) : 0, y: anda ? Math.sin(giro) * 0.6 : 0, t: 1 + azar(m) * 4 });
    }
    const v = b.corre ? FAUNA.nandu : 12;
    const x = b.pos.x + a.x * v * dt;
    const y = b.pos.y + a.y * v * dt;
    if ((a.x || a.y) && libre(x, y)) {
      b.pos = { x, y };
      if (Math.abs(a.x) > 0.05) b.espejo = a.x < 0;
      a.andado += v * dt;
      b.paso = PATAS[Math.floor(a.andado / (b.corre ? 9 : 4)) % 4]!;
    } else { b.paso = 0; if (a.x || a.y) a.t = Math.min(a.t, 0.1); }
  }
}
