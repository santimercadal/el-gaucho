/** La luz mala: aparece de noche, se corre, se apaga y deja un lugar para cavar. */
import { cartel } from './avisos.ts';
import { num, propio, uno } from './guardado.ts';
import { cercaDeFogon, dist } from './lugares.ts';
import { MUNDO_AL, MUNDO_AN, type Punto } from './mapa.ts';
import { LUZ, TOPES } from './numeros.ts';
import { MINUTOS_DIA, azar } from './tiempo.ts';
import type { AccionPosible, Mundo } from './tipos.ts';
import { choque } from './vivo.ts';

const HORA = 22 * 60;
const FIN = 5 * 60;
const dentro = (p: Punto): Punto => ({ x: Math.max(16, Math.min(MUNDO_AN - 16, p.x)), y: Math.max(28, Math.min(MUNDO_AL - 8, p.y)) });

/** A las diez de la noche, algunas veces, y lejos de los fuegos. */
function encender(m: Mundo): void {
  if (azar(m) >= LUZ.probabilidad) return;
  for (let i = 0; i < 12; i++) {
    const a = azar(m) * Math.PI * 2;
    const p = dentro({ x: m.jugador.pos.x + Math.cos(a) * LUZ.ve * 0.7, y: m.jugador.pos.y + Math.sin(a) * LUZ.ve * 0.7 });
    if (!choque(m)(p.x, p.y) || cercaDeFogon(m, p, 150)) continue;
    const manana = (Math.floor(m.minuto / MINUTOS_DIA) + 1) * MINUTOS_DIA + FIN;
    m.luz = { pos: p, origen: { x: p.x, y: p.y }, estado: 'ronda', hasta: manana };
    return;
  }
}

export function correrLuz(m: Mundo, antes: number): void {
  if (m.luz && m.minuto >= m.luz.hasta) m.luz = null;
  const cruzo = Math.floor((m.minuto - HORA) / MINUTOS_DIA) > Math.floor((antes - HORA) / MINUTOS_DIA);
  const delDia = m.minuto % MINUTOS_DIA;
  if (!m.luz && cruzo && (delDia >= HORA || delDia < FIN)) encender(m);
}

const giros = new WeakMap<Mundo, number>();
export function moverLuz(m: Mundo, dt: number): void {
  const l = m.luz;
  if (!l || l.estado !== 'ronda') return;
  const j = m.jugador;
  const d = dist(l.pos, j.pos);
  if (d < LUZ.apaga) {
    l.estado = 'apagada';
    l.pos = { x: j.pos.x, y: j.pos.y };
    cartel(m, 'La luz se apagó. Quedó el lugar.');
  } else if (d < LUZ.huye) {
    const v = LUZ.velocidad * (j.agachado ? LUZ.agachado : 1) * dt;
    l.pos = dentro({ x: l.pos.x + ((l.pos.x - j.pos.x) / d) * v, y: l.pos.y + ((l.pos.y - j.pos.y) / d) * v });
    l.origen = { x: l.pos.x, y: l.pos.y };
  } else {
    const g = (giros.get(m) ?? 0) + dt * 0.8;
    giros.set(m, g);
    const meta = { x: l.origen.x + Math.cos(g) * 14, y: l.origen.y + Math.sin(g * 1.7) * 8 };
    l.pos = dentro({ x: l.pos.x + (meta.x - l.pos.x) * Math.min(1, dt * 2), y: l.pos.y + (meta.y - l.pos.y) * Math.min(1, dt * 2) });
  }
}

const hoyos = new WeakMap<Mundo, number>();
export function accionLuz(m: Mundo): AccionPosible | null {
  const l = m.luz;
  if (!l || l.estado !== 'apagada' || dist(l.pos, m.jugador.pos) > LUZ.apaga) return null;
  return { tipo: 'trabajar', tarea: 'cavarLuz', id: 0, avance: Math.min(1, (hoyos.get(m) ?? 0) / LUZ.cavar) };
}

export function cavarLuz(m: Mundo, dt: number): boolean {
  if (!m.luz || m.luz.estado !== 'apagada') return true;
  const t = (hoyos.get(m) ?? 0) + dt;
  hoyos.set(m, t);
  if (t < LUZ.cavar - 1e-6) return false;
  hoyos.delete(m);
  m.luz = null;
  const suerte = azar(m);
  const [conPlata, conHueso] = LUZ.hallazgo as [number, number];
  if (suerte < conPlata) {
    const [min, max] = LUZ.plata as [number, number];
    const plata = min + Math.floor(azar(m) * (max - min + 1));
    m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + plata);
    cartel(m, `Había plata enterrada: ${plata} reales.`);
  } else if (suerte < conPlata + conHueso) {
    m.fama = Math.min(100, m.fama + LUZ.fama);
    cartel(m, 'Un hueso de cristiano. Lo enterraste como se debe.');
  } else cartel(m, 'Tierra y raíces. Nada más.');
  return true;
}

export function validarLuz(dato: unknown, m: Mundo): void {
  const d = propio(dato, 'luz');
  const leer = (p: unknown): Punto | null => {
    const x = num(propio(p, 'x'), 0, MUNDO_AN, -1);
    const y = num(propio(p, 'y'), 0, MUNDO_AL, -1);
    return x >= 0 && y >= 0 ? { x, y } : null;
  };
  const pos = leer(propio(d, 'pos'));
  const hasta = num(propio(d, 'hasta'), 0, m.minuto + MINUTOS_DIA * 2, -1);
  m.luz = pos && hasta >= 0 ? { pos, origen: leer(propio(d, 'origen')) ?? { ...pos }, estado: uno(propio(d, 'estado'), ['ronda', 'apagada'] as const, 'ronda'), hasta } : null;
}
