/** El cimarrón: se gana con carne y paciencia, sigue o se queda, avisa y come. */
import { avisar, cartel } from './avisos.ts';
import { andarHacia, rutaVacia, type Ruta } from './camino.ts';
import { gastar, pasada, esCarne } from './bolsa.ts';
import { bool, entero, limpiarNombre, num, propio, punto, uno } from './guardado.ts';
import { dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { PERRO, RADIO } from './numeros.ts';
import { tapado } from './peones.ts';
import { MINUTOS_DIA, azar } from './tiempo.ts';
import type { AccionPosible, Mundo, Perro } from './tipos.ts';
import { choque, lugarLibre } from './vivo.ts';

export const GUARIDA: Punto = { x: 640, y: 940 };
export const tuyo = (p: Perro): boolean => p.estado === 'sigue' || p.estado === 'queda' || p.estado === 'ladra';

type Animo = { ruta: Ruta; andado: number; rumbo: Punto; resto: number; espera: number; ladra: number; dura: number };
const animos = new WeakMap<Mundo, Animo>();
function animo(m: Mundo): Animo {
  let a = animos.get(m);
  if (!a) animos.set(m, (a = { ruta: rutaVacia(), andado: 0, rumbo: { x: 0, y: 0 }, resto: 0, espera: 2, ladra: 0, dura: 0 }));
  return a;
}

const carneEnBolsa = (m: Mundo): number => m.jugador.bolsa.findIndex((b) => esCarne(b.articulo));
const yaComio = (m: Mundo): boolean => m.perro.confianza > 0 && Math.floor(m.perro.comio / MINUTOS_DIA) >= Math.floor(m.minuto / MINUTOS_DIA);

export function accionPerro(m: Mundo): AccionPosible | null {
  const p = m.perro;
  const d = dist(p.pos, m.jugador.pos);
  if (p.estado === 'cimarron') return d <= PERRO.radio && !yaComio(m) && carneEnBolsa(m) >= 0 ? { tipo: 'convidarPerro' } : null;
  // Al tuyo hay que arrimarse bien, y no le saca el lugar a la gente.
  if (!tuyo(p) || d > PERRO.cerca || m.vecinos.some((v) => v.presente && dist(v.pos, m.jugador.pos) <= RADIO.hablar)) return null;
  return { tipo: 'verPerro' };
}

export function convidar(m: Mundo): void {
  const p = m.perro;
  const i = carneEnBolsa(m);
  if (p.estado !== 'cimarron' || i < 0 || yaComio(m) || dist(p.pos, m.jugador.pos) > PERRO.radio) return;
  gastar(m, i);
  p.confianza = Math.min(PERRO.confianza, p.confianza + 1);
  p.comio = m.minuto;
  if (p.confianza < PERRO.confianza) { cartel(m, p.confianza === 1 ? 'Comió sin sacarte el ojo de encima.' : 'Comió y movió la cola, apenas.'); return; }
  p.estado = 'sigue';
  p.casa = null;
  cartel(m, 'Ya es tuyo. Ponele nombre.');
}

export function nombrar(m: Mundo, nombre: string): boolean {
  const limpio = typeof nombre === 'string' ? limpiarNombre(nombre) : '';
  if (!tuyo(m.perro) || !limpio) return false;
  m.perro.nombre = limpio;
  return true;
}
export function mandar(m: Mundo, que: 'seguir' | 'quedarse'): boolean {
  const p = m.perro;
  if (!tuyo(p) || (que !== 'seguir' && que !== 'quedarse') || dist(p.pos, m.jugador.pos) > PERRO.huye) return false;
  p.estado = que === 'seguir' ? 'sigue' : 'queda';
  p.casa = que === 'seguir' ? null : { x: p.pos.x, y: p.pos.y };
  cartel(m, que === 'seguir' ? 'Te sigue.' : 'Se echa a esperarte.');
  return true;
}

/** Un paso derecho, si entra. */
function empujar(m: Mundo, dir: Punto, velocidad: number, dt: number): boolean {
  const x = m.perro.pos.x + dir.x * velocidad * dt;
  const y = m.perro.pos.y + dir.y * velocidad * dt;
  if (!choque(m)(x, y)) return false;
  m.perro.pos.x = x;
  m.perro.pos.y = y;
  return true;
}

function amenaza(m: Mundo): boolean {
  const p = m.perro.pos;
  return m.visita !== null && m.visita.estado !== 'seVa' && dist(m.visita.pos, p) < PERRO.oye
    || m.viboras.some((v) => (v.estado === 'alerta' || v.estado === 'ataca') && dist(v.pos, p) < PERRO.oye)
    || m.peones.some((q) => dist(q.pos, p) < PERRO.oye
      && (q.estado === 'persigue' || q.estado === 'apunta' || q.estado === 'busca' || q.estado === 'sospecha' || q.estado === 'recarga' || tapado(m.jugador.pos, q.pos, m)));
}

export function moverPerro(m: Mundo, dt: number, andando: boolean): void {
  const p = m.perro;
  const j = m.jugador;
  if (p.estado === 'seFue') return;
  const a = animo(m);
  const d = dist(p.pos, j.pos);
  const antes = { x: p.pos.x, y: p.pos.y };
  if (p.estado === 'cimarron') {
    // Lejos de todo, no hace falta moverlo.
    if (d > 500) return;
    if (d < PERRO.huye && andando && !j.agachado) {
      const u = { x: (p.pos.x - j.pos.x) / (d || 1), y: (p.pos.y - j.pos.y) / (d || 1) };
      if (!empujar(m, u, PERRO.andar * 1.5, dt) && !empujar(m, { x: -u.y, y: u.x }, PERRO.andar, dt)) empujar(m, { x: u.y, y: -u.x }, PERRO.andar, dt);
    } else if (d > PERRO.huye * 2) {
      if (dist(p.pos, GUARIDA) > 90) andarHacia(p.pos, GUARIDA, PERRO.andar / 2, dt, a.ruta, choque(m));
      else if (a.resto > 0) { a.resto -= dt; if (!empujar(m, a.rumbo, PERRO.andar / 3, dt)) a.resto = 0; }
      else if ((a.espera -= dt) <= 0) {
        const r = azar(m) * Math.PI * 2;
        a.rumbo = { x: Math.cos(r), y: Math.sin(r) };
        a.resto = 0.5 + azar(m);
        a.espera = 2 + azar(m) * 5;
      }
    }
  } else {
    if (p.estado === 'queda' && !p.casa && d < 80) p.estado = 'sigue';
    a.ladra -= dt;
    a.dura -= dt;
    if (p.estado === 'ladra' && a.dura <= 0) p.estado = p.casa ? 'queda' : 'sigue';
    if (a.ladra <= 0) {
      a.ladra = 1;
      if (amenaza(m)) {
        a.ladra = PERRO.cadaLadrido;
        a.dura = 1.5;
        p.estado = 'ladra';
        avisar(m, { tipo: 'ladrido', donde: { x: p.pos.x, y: p.pos.y } });
      }
    }
    if (!p.casa && p.estado === 'sigue' && d > PERRO.radio + 6) {
      // Atrás del caballo corre; si un arroyo lo cortó, da la vuelta y aparece.
      andarHacia(p.pos, j.pos, Math.max(PERRO.seguir, Math.min(PERRO.corre, d * 1.5)), dt, a.ruta, choque(m));
      if (d > PERRO.aparece && (d > PERRO.aparece * 1.5 || a.ruta.quieto > 1.5)) {
        const q = lugarLibre({ x: j.pos.x + ((p.pos.x - j.pos.x) / d) * PERRO.aparece * 0.85, y: j.pos.y + ((p.pos.y - j.pos.y) / d) * PERRO.aparece * 0.85 }, choque(m));
        if (choque(m)(q.x, q.y)) { p.pos = q; a.ruta = rutaVacia(); }
      }
    }
    else if (p.casa && dist(p.pos, p.casa) > 6) andarHacia(p.pos, p.casa, PERRO.andar, dt, a.ruta, choque(m));
  }
  const dx = p.pos.x - antes.x;
  const andado = Math.hypot(dx, p.pos.y - antes.y);
  if (Math.abs(dx) > 0.02) p.mirada.espejo = dx < 0;
  a.andado = andado ? a.andado + andado : 0;
  p.mirada.paso = andado ? ([1, 0, 2, 0] as const)[Math.floor(a.andado / 4) % 4]! : 0;
}

/** Saca una carne de tu bolsa o de un montón tuyo que tenga cerca. */
function comer(m: Mundo): boolean {
  const p = m.perro;
  const i = carneEnBolsa(m);
  if (i >= 0 && dist(p.pos, m.jugador.pos) <= PERRO.oye) { gastar(m, i); return true; }
  for (const q of m.montones) {
    if (q.clase === 'escondite' || q.casa || Math.min(dist(q.pos, p.pos), p.casa ? dist(q.pos, p.casa) : Infinity) > PERRO.come) continue;
    const k = q.bolsa.findIndex((b) => esCarne(b.articulo) && !pasada(b, m.minuto));
    if (k < 0) continue;
    if (--q.bolsa[k]!.cantidad <= 0) q.bolsa.splice(k, 1);
    return true;
  }
  return false;
}

export function correrPerro(m: Mundo, antes: number): void {
  const p = m.perro;
  if (p.estado === 'seFue') {
    if (m.minuto - p.comio < MINUTOS_DIA || dist(m.jugador.pos, GUARIDA) < 200) return;
    p.estado = 'cimarron';
    p.pos = { x: GUARIDA.x, y: GUARIDA.y };
    return;
  }
  if (!tuyo(p)) return;
  const sin = m.minuto - p.comio;
  if (sin < PERRO.hambre) return;
  if (comer(m)) { p.comio = m.minuto; return; }
  if (sin >= PERRO.seVa) {
    cartel(m, `${p.nombre || 'El perro'} se fue a buscar de comer por su cuenta.`);
    Object.assign(p, { estado: 'seFue', confianza: 0, nombre: '', casa: null, comio: m.minuto });
  } else if (antes - p.comio < PERRO.hambre) cartel(m, `${p.nombre || 'El perro'} anda con hambre.`);
}

export function validarPerro(dato: unknown, m: Mundo): void {
  const d = propio(dato, 'perro');
  const libre = choque(m);
  const casa = propio(d, 'casa');
  const mirada = propio(d, 'mirada');
  const nombre = propio(d, 'nombre');
  const pos = punto(propio(d, 'pos'), GUARIDA, libre);
  m.perro = {
    pos, mirada: { espejo: bool(propio(mirada, 'espejo')), paso: entero(propio(mirada, 'paso'), 0, 2, 0) as 0 | 1 | 2 },
    estado: uno(propio(d, 'estado'), ['cimarron', 'sigue', 'queda', 'ladra', 'seFue'] as const, 'cimarron'),
    nombre: typeof nombre === 'string' ? limpiarNombre(nombre) : '',
    confianza: entero(propio(d, 'confianza'), 0, PERRO.confianza, 0), comio: num(propio(d, 'comio'), 0, m.minuto, 0),
    casa: casa ? punto(casa, pos, libre) : null,
  };
}
