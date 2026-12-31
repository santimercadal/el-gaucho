/** La minga y el baile: la gente que te quiere viene a tu rancho. */
import { cartel } from './avisos.ts';
import { pasada } from './bolsa.ts';
import { rancho } from './casas.ts';
import { entero, lista, num, propio, uno } from './guardado.ts';
import { FOGONES, dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { montonesDe } from './montones.ts';
import { BAILE, MINGA, PELEA, RADIO, TRATO, loQuePide } from './numeros.ts';
import { terminar } from './obras.ts';
import { anotar } from './recuerdos.ts';
import { azar, fecha } from './tiempo.ts';
import type { AccionPosible, Articulo, Bulto, Mundo, Obra, QuienVecino } from './tipos.ts';
import { QUIENES } from './vecinos.ts';
import { choque, hecha } from './vivo.ts';

/** Lo que se puede usar: la bolsa y los montones que se dan. */
function reunir(m: Mundo, articulo: Articulo, cuanto: number, bolsas: Bulto[][], gastarlo: boolean): boolean {
  let falta = cuanto;
  for (const bolsa of bolsas) {
    for (let i = bolsa.length - 1; i >= 0 && falta > 0; i--) {
      const b = bolsa[i]!;
      if (b.articulo !== articulo || pasada(b, m.minuto)) continue;
      const van = Math.min(falta, b.cantidad);
      falta -= van;
      if (gastarlo && !(b.cantidad -= van)) bolsa.splice(i, 1);
    }
  }
  return falta <= 0;
}

export function llamarGente(m: Mundo, id: number): boolean {
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  const o = m.obras.find((q) => q.id === id);
  if (!o || hecha(o) || dist(o.pos, m.jugador.pos) > 100) return false;
  if (Object.entries(loQuePide(o).cuesta).some(([a, n]) => (o.puesto[a as Articulo] ?? 0) < n!)) return no('Primero hay que juntar todos los materiales.');
  const amigos = QUIENES.filter((q) => m.trato[q] >= TRATO.amigo);
  if (amigos.length < MINGA.amigos) return no('Todavía no tenés quién te dé una mano.');
  const bolsas = [m.jugador.bolsa, ...m.montones.filter((q) => q.clase !== 'escondite' && !q.casa && dist(q.pos, o.pos) <= 100).map((q) => q.bolsa)];
  if (!reunir(m, 'carneAsada', MINGA.carne, bolsas, false)) return no(`Para una minga hacen falta ${MINGA.carne} de carne asada.`);
  reunir(m, 'carneAsada', MINGA.carne, bolsas, true);
  terminar(m, o);
  for (const q of amigos) anotar(m, q, 'minga', TRATO.minga);
  cartel(m, 'Vinieron a darte una mano. Para la tardecita quedó hecho.');
  return true;
}

/** El fuego alrededor del que se baila. */
export function fuegoDe(m: Mundo, casa: Obra): Punto | null {
  return m.obras.find((o) => o.clase === 'fogon' && hecha(o) && o.hasta > m.minuto && dist(o.pos, casa.pos) <= BAILE.fuego)?.pos
    ?? FOGONES.find((f) => dist(f, casa.pos) <= BAILE.fuego) ?? null;
}

export function armarBaile(m: Mundo, id: number): boolean {
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  const casa = rancho(m);
  if (!casa || casa.id !== id || m.baile || dist(casa.pos, m.jugador.pos) > 160) return false;
  if (fecha(m).hora < BAILE.desde) return no('El baile se arma de tardecita, desde las siete.');
  if (casa !== rancho(m)) return no('El baile se hace en la casa donde vivís.');
  if (!fuegoDe(m, casa)) return no('Sin un fogón prendido cerca no hay baile.');
  const invitados = QUIENES.filter((q) => m.trato[q] >= BAILE.trato);
  if (!invitados.length) return no('No hay a quién convidar. Primero hacete querer.');
  const bolsas = [m.jugador.bolsa, ...montonesDe(m, casa).filter((q) => q.clase !== 'escondite').map((q) => q.bolsa)];
  if (!reunir(m, 'damajuana', BAILE.damajuanas, bolsas, false) || !reunir(m, 'carneAsada', BAILE.carne, bolsas, false))
    return no(`Falta: ${BAILE.damajuanas} damajuana y ${BAILE.carne} de carne asada.`);
  reunir(m, 'damajuana', BAILE.damajuanas, bolsas, true);
  reunir(m, 'carneAsada', BAILE.carne, bolsas, true);
  m.baile = { obra: casa.id, hasta: m.minuto + BAILE.minutos, invitados, pelea: 'no' };
  cartel(m, 'Se corrió la voz: hay baile en tu rancho.');
  return true;
}

/** En rueda alrededor del fuego, donde haya lugar. */
export function puestoEnBaile(m: Mundo, quien: QuienVecino): Punto | null {
  const b = m.baile;
  const i = b?.invitados.indexOf(quien) ?? -1;
  if (!b || i < 0) return null;
  const casa = m.obras.find((o) => o.id === b.obra);
  const fuego = casa && (fuegoDe(m, casa) ?? casa.pos);
  if (!fuego) return null;
  const esLibre = choque(m);
  const a = (i / b.invitados.length) * Math.PI * 2 + 0.4;
  // Cuantos más vienen, más ancha la rueda.
  const cerca = 30 + Math.max(0, b.invitados.length - 4) * 4;
  for (let r = cerca; r <= cerca + 32; r += 8)
    for (const giro of [0, 0.3, -0.3]) {
      const p = { x: Math.round(fuego.x + Math.cos(a + giro) * r), y: Math.round(fuego.y + Math.sin(a + giro) * r * 0.7) };
      if (esLibre(p.x, p.y)) return p;
    }
  return { x: fuego.x, y: fuego.y + 30 };
}

export function accionPelea(m: Mundo): AccionPosible | null {
  const b = m.baile;
  if (!b || b.pelea !== 'ahora') return null;
  const p = puestoEnBaile(m, b.invitados[0]!);
  return p && dist(p, m.jugador.pos) <= RADIO.fogon ? { tipo: 'verPelea' } : null;
}

export function resolverPelea(m: Mundo, que: 'separar' | 'dejar'): boolean {
  const b = m.baile;
  if (!b || b.pelea !== 'ahora' || (que !== 'separar' && que !== 'dejar')) return false;
  b.pelea = 'paso';
  for (const q of b.invitados.slice(0, 2)) anotar(m, q, 'pelea', que === 'separar' ? PELEA.separar : PELEA.dejar);
  m.fama = Math.max(-100, Math.min(100, m.fama + (que === 'separar' ? PELEA.fama : -PELEA.fama)));
  cartel(m, que === 'separar' ? 'Los separaste. Quedaron refunfuñando y agradecidos.' : 'Se pegaron hasta cansarse. Nadie quedó contento.');
  return true;
}

export function correrBaile(m: Mundo, antes: number): void {
  const b = m.baile;
  if (!b) return;
  const medio = b.hasta - BAILE.minutos / 2;
  if (b.pelea === 'no' && antes < medio && m.minuto >= medio && m.minuto < b.hasta && b.invitados.length > 1 && azar(m) < BAILE.pelea) {
    b.pelea = 'ahora';
    cartel(m, '¡Se armó una pelea en el baile!');
    return;
  }
  if (b.pelea === 'ahora' && m.minuto >= b.hasta - PELEA.margen) resolverPelea(m, 'dejar');
  if (m.minuto < b.hasta) return;
  for (const q of b.invitados) anotar(m, q, 'baile', TRATO.baile);
  m.fama = Math.min(100, m.fama + BAILE.fama);
  m.vida.bailes++;
  m.baile = null;
  cartel(m, 'Se terminó el baile. Se va a hablar de este.');
}

export function validarBaile(dato: unknown, m: Mundo): void {
  const d = propio(dato, 'baile');
  const obra = entero(propio(d, 'obra'), 0, 1e9, -1);
  const hasta = num(propio(d, 'hasta'), 0, m.minuto + BAILE.minutos, -1);
  const invitados = [...new Set(lista(propio(d, 'invitados'), QUIENES.length).filter((q): q is QuienVecino => QUIENES.includes(q as QuienVecino)))];
  m.baile = hasta >= 0 && invitados.length && m.obras.some((o) => o.id === obra && o.clase === 'rancho' && hecha(o))
    ? { obra, hasta, invitados, pelea: uno(propio(d, 'pelea'), ['no', 'ahora', 'paso'] as const, 'paso') } : null;
}
