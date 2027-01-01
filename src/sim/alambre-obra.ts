/** Alambrar por cuadra: el pozo, el poste, el tirón y las ataduras. El trabajo a medio hacer no se guarda; lo clavado, sí. */
import { FRENTE, cuadrillasCerca, tramoDe, type Cuadrilla } from './alambre-traza.ts';
import { avisar, cartel, reales } from './avisos.ts';
import { montado } from './caballos.ts';
import { DE_OBRA, caras } from './charla-alambre.ts';
import { turna } from './charla-oficios.ts';
import { danar } from './cuerpo.ts';
import { aprendeVos } from './destrezas.ts';
import { dist } from './lugares.ts';
import { OBRA } from './numeros-alambre.ts';
import { TOPES } from './numeros.ts';
import type { Punto } from './pais.ts';
import { darConchabo } from './sueltos.ts';
import { MINUTOS_DIA, fecha } from './tiempo.ts';
import type { Figurante } from './tipos-campana.ts';
import type { Mundo, Orden } from './tipos.ts';
import { cercanos } from './zonas.ts';

const PASOS = ['pozo', 'poste', 'estirar', 'atar'] as const;
type Paso = (typeof PASOS)[number];
const ROTULO: Record<Paso, string> = { pozo: 'Cavar el pozo', poste: 'Plantar el poste', estirar: 'Estirar los hilos', atar: 'Atar los piques' };
type Trabajo = { c: Cuadrilla; /** Postes hechos de esta cuadra. */ hechos: number; paso: Paso; t: number; tramo: number };
const trabajos = new WeakMap<Mundo, Trabajo>();
export const trabajando = (m: Mundo): boolean => trabajos.has(m);

// ---------- La cuadrilla ----------
const vistas = new WeakMap<Mundo, { clave: string; l: Cuadrilla[] }>();
/** Se recalcula recién al moverse un trecho. */
export function cuadrillas(m: Mundo): Cuadrilla[] {
  const { pos } = m.jugador;
  const f = fecha(m);
  const clave = `${Math.floor(pos.x / 128)},${Math.floor(pos.y / 128)},${f.anio}`;
  let v = vistas.get(m);
  if (v?.clave !== clave) vistas.set(m, (v = { clave, l: cuadrillasCerca(pos, OBRA.ve, f.anio) }));
  return v.l;
}
const hora = (m: Mundo): number => (m.minuto % MINUTOS_DIA) / 60;
export const seTrabaja = (m: Mundo): boolean => hora(m) >= OBRA.desde && hora(m) < OBRA.hasta && m.clima !== 'lluvia' && m.clima !== 'tormenta';
/** El capataz se para del lado de abajo de la línea, o a la derecha si va de punta. */
export const lugarCapataz = (c: Cuadrilla): Punto => (c.s === 'h' ? { x: c.pos.x - 26, y: c.pos.y + 26 } : { x: c.pos.x + 30, y: c.pos.y - 20 });
export function capatazCerca(m: Mundo): Cuadrilla | null {
  if (!seTrabaja(m)) return null;
  return cuadrillas(m).find((c) => dist(lugarCapataz(c), m.jugador.pos) < OBRA.habla) ?? null;
}
const deLado = (c: Cuadrilla, i: number, lado: number): Punto => { const p = tramoDe(c, i); return c.s === 'h' ? { x: p.x, y: p.y + lado } : { x: p.x + lado, y: p.y - 14 }; };
export function figurantesObra(m: Mundo): Figurante[] {
  if (!seTrabaja(m)) return [];
  const golpe = Math.floor(m.minuto / 3) % 2;
  return cuadrillas(m).flatMap((c): Figurante[] => {
    const [jefe, uno, otro] = caras(c.id);
    const base = { caballo: -1, marcha: 'quieto', arma: 'nada' } as const;
    const mira = c.s === 'h' ? ({ vista: 'espalda', espejo: false } as const) : ({ vista: 'costado', espejo: true } as const);
    return [
      { ...base, id: `alambre-${c.id}-0`, aspecto: jefe, pos: lugarCapataz(c), mirada: { vista: 'frente', espejo: false, paso: 0 }, postura: 'parado' },
      { ...base, id: `alambre-${c.id}-1`, aspecto: uno, pos: deLado(c, FRENTE - 3, 12), mirada: { ...mira, paso: 0 }, postura: golpe ? 'agachado' : 'parado' },
      { ...base, id: `alambre-${c.id}-2`, aspecto: otro, pos: deLado(c, FRENTE - 1, 12), mirada: { ...mira, paso: golpe ? 1 : 0 }, postura: 'parado' },
    ];
  });
}

// ---------- El trabajo ----------
const hoy = (m: Mundo): number => Math.floor(m.minuto / MINUTOS_DIA);
/** El primer tramo sin clavar por vos, o -1: ese frente ya está. */
function proximo(m: Mundo, c: Cuadrilla): number {
  for (let i = 0; i < FRENTE - 3; i++) { const o = objetoEn(tramoDe(c, i)); if (o >= 0 && !m.alambre.clavados.includes(o)) return i; }
  return -1;
}
const objetoEn = (p: Punto): number => cercanos(p, 4, ['alambreObra']).find((o) => o.x === p.x && o.y === p.y)?.id ?? -1;
export function porQueNoContratar(m: Mundo): string | null {
  const c = capatazCerca(m);
  if (!c) return 'A esta hora no hay nadie trabajando.';
  if (m.alambre.debe) return '«Usted es el de las porteras. Primero pague.»';
  if (m.alambre.dia === hoy(m) && m.alambre.hoy >= OBRA.porDia) return turna(m, 'obra', ['«Por hoy está. Las manos también se gastan.»', '«Basta por hoy. Muestre las manos. ¿Ve? Basta.»']);
  return proximo(m, c) < 0 ? '«Este tramo ya está. Busque a los otros, más allá.»' : null;
}
export function contratar(m: Mundo): boolean {
  const c = capatazCerca(m);
  const no = porQueNoContratar(m);
  if (!c || no) { if (no) cartel(m, no); return false; }
  trabajos.set(m, { c, hechos: 0, paso: 'pozo', t: 0, tramo: proximo(m, c) });
  cartel(m, turna(m, 'obra', ['«Empiece por el pozo. Hondo, que el poste no es de adorno.»', '«El pozo, hasta el codo. Después hablamos del poste.»']));
  return true;
}
/** Dónde hay que pararse. */
export const lugarDeTrabajo = (m: Mundo): Punto | null => { const w = trabajos.get(m); return w ? tramoDe(w.c, w.tramo) : null; };
/** Si te vas o se hace la noche, se corta. */
export function soltarObra(m: Mundo): void {
  const w = trabajos.get(m);
  if (!w) return;
  const lejos = dist(m.jugador.pos, tramoDe(w.c, w.tramo)) > 260;
  if (!lejos && seTrabaja(m) && !m.muerte) return;
  trabajos.delete(m);
  if (!m.muerte) cartel(m, lejos ? 'Dejaste la cuadra a medio hacer. No se paga.' : turna(m, 'obra', ['«Hasta acá llegamos. Mañana se sigue.»', '«No se ve el hilo. Mañana.»']));
}
export function rotuloObra(m: Mundo): { rotulo: string; avance: number | null } | null {
  const w = trabajos.get(m);
  if (!w || montado(m) || dist(m.jugador.pos, tramoDe(w.c, w.tramo)) > 34) return null;
  return { rotulo: ROTULO[w.paso], avance: w.t > 0 ? Math.min(1, w.t / OBRA[w.paso]) : null };
}
export function gestarObra(m: Mundo, orden: Orden, nueva: boolean, dt: number): boolean {
  const w = trabajos.get(m);
  if (!w) return false;
  if (w.paso === 'estirar') return tirar(m, w, orden, nueva, dt);
  if (!orden.accion) { w.t = Math.max(0, w.t - dt * 2); return false; }
  if (nueva && w.t === 0) w.t = 0.01;
  if (w.t === 0) return false;
  w.t += dt;
  if (w.t >= OBRA[w.paso]) avanzar(m, w);
  return true;
}
/** La máquina de estirar: se afloja a tiempo. Corto queda flojo; de más, el hilo salta. */
function tirar(m: Mundo, w: Trabajo, orden: Orden, nueva: boolean, dt: number): boolean {
  if (orden.accion) {
    if (nueva) w.t = 0.01;
    if (w.t === 0) return false;
    w.t += dt;
    if (w.t < OBRA.estirar) return true;
    w.t = 0;
    m.jugador.plata = Math.max(0, m.jugador.plata - OBRA.multa);
    avisar(m, { tipo: 'rompio', donde: { ...m.jugador.pos } });
    cartel(m, `¡Saltó el hilo! Te descuentan ${reales(OBRA.multa)}, y agradecé la cara.`);
    danar(m, OBRA.golpe, 'caida');
    return true;
  }
  if (w.t === 0) return false;
  const f = w.t / OBRA.estirar;
  w.t = 0;
  if (f < OBRA.bien[0]) { cartel(m, 'Quedó flojo: por ahí pasa una vaca saludando. Otra vez.'); return false; }
  if (f > OBRA.bien[1]) cartel(m, 'Al límite. Canta como guitarra.');
  avanzar(m, w);
  return false;
}
function avanzar(m: Mundo, w: Trabajo): void {
  w.t = 0;
  const i = PASOS.indexOf(w.paso);
  if (i < PASOS.length - 1) { w.paso = PASOS[i + 1]!; if (w.paso === 'estirar') decirUna(m, 'estirar', 'Mantené, y soltá cuando la barra pase los dos tercios.'); return; }
  const a = m.alambre;
  const id = objetoEn(tramoDe(w.c, w.tramo));
  if (id >= 0 && !a.clavados.includes(id)) a.clavados.push(id);
  while (a.clavados.length > 60) a.clavados.shift();
  aprendeVos(m, 'manos', OBRA.oficio);
  w.hechos++;
  w.paso = 'pozo';
  const sigue = proximo(m, w.c);
  if (w.hechos >= OBRA.postes || sigue < 0) return pagar(m, w);
  w.tramo = sigue;
}
function pagar(m: Mundo, w: Trabajo): void {
  const a = m.alambre;
  trabajos.delete(m);
  const paga = Math.max(1, Math.round((OBRA.paga * w.hechos) / OBRA.postes));
  m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + paga);
  if (a.dia !== hoy(m)) { a.dia = hoy(m); a.hoy = 0; }
  a.hoy++;
  a.cuadras++;
  darConchabo(m, OBRA.papel, 'el alambrador');
  cartel(m, `«Cuadra terminada.» ${reales(paga)}. ${DE_OBRA[a.cuadras % DE_OBRA.length]!}`);
}
function decirUna(m: Mundo, que: string, texto: string): void {
  if (m.alambre.hizo.includes(que)) return;
  m.alambre.hizo.push(que);
  cartel(m, texto);
}
