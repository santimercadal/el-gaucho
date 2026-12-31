/** Los peones de la estancia: rondan, ven, gritan, persiguen, apuntan y tiran. */
import { elegirCuadro, type Cuadro, CUADRO_INICIAL } from './andar.ts';
import { avisar, cartel } from './avisos.ts';
import { andarHacia, rutaVacia, type Ruta } from './camino.ts';
import { danar, ponerMal } from './cuerpo.ts';
import { acechar, sigilo } from './destrezas.ts';
import { DESTREZA } from './numeros-gente.ts';
import { CASAS, RONDAS, type Punto, type Tipo } from './mapa.ts';
import { cercanos, versionZonas } from './zonas.ts';
import { aRefugio, cercaDeFogon, dist, enPajonal, haciaDonde, miradaDe } from './lugares.ts';
import { BUSCADO, PEON } from './numeros.ts';
import { azar, fecha } from './tiempo.ts';
import type { Mundo, Peon } from './tipos.ts';
import { choque, hecha } from './vivo.ts';

export const peonesNuevos = (): Peon[] => RONDAS.map((r, id) => ({ id, pos: { x: r[0]!.x, y: r[0]!.y }, mirada: miradaDe(), estado: 'ronda', apunta: 0 }));

/** Medio ancho y alto de lo que tapa la vista. */
const TAPAN: Partial<Record<Tipo, [number, number]>> = {
  pulperia: [58, 30], rancho: [42, 26], ombu: [28, 20], tala: [14, 14], espinillo: [11, 12], carreta: [34, 14], sauce: [16, 16], coronilla: [15, 14], lagar: [21, 14],
  ceibo: [15, 14], roca: [24, 14], capilla: [40, 30], iglesia: [64, 40], azotea: [52, 30], toldo: [26, 16], horno: [13, 10], muralla: [32, 14], porton: [48, 16], garita: [13, 12],
  muro: [12, 32], casona: [52, 30], alto: [52, 60], matriz: [80, 60], cabildo: [98, 50], fuerte: [82, 40], comedias: [60, 40], barraca: [68, 34], tendal: [20, 10],
};
const QUE_TAPA = Object.keys(TAPAN) as Tipo[];
const CELDA = 64;
type Pared = { x0: number; x1: number; y0: number; y1: number; id: number };
let paredes = new Map<number, Pared[]>();
let version = -1;
/** Lo que tapa en una celda de 64, armado la primera vez que alguien mira por ahí. */
function paredesEn(cx: number, cy: number): readonly Pared[] {
  if (version !== versionZonas()) { paredes = new Map(); version = versionZonas(); }
  const k = (cy + 4096) * 16384 + cx + 8192;
  let l = paredes.get(k);
  if (l) return l;
  const medio = { x: (cx + 0.5) * CELDA, y: (cy + 0.5) * CELDA };
  l = cercanos(medio, 134, QUE_TAPA).flatMap((o) => {
    const t = TAPAN[o.tipo]!;
    const r = { x0: o.x - t[0], x1: o.x + t[0], y0: o.y - t[1], y1: o.y, id: o.id };
    return r.x1 > cx * CELDA && r.x0 < (cx + 1) * CELDA && r.y1 > cy * CELDA && r.y0 < (cy + 1) * CELDA ? [r] : [];
  });
  paredes.set(k, l);
  return l;
}
/** ¿Hay un árbol o un edificio en el medio? */
export function tapado(a: Punto, b: Punto, m?: Mundo): boolean {
  const n = Math.ceil(dist(a, b) / 5);
  const casas: Punto[] = [...CASAS, ...(m?.obras.filter((o) => o.clase === 'rancho' && hecha(o)).map((o) => o.pos) ?? [])];
  const taladas = m?.arboles.filter((q) => q.estado === 'tocon').map((q) => q.objeto) ?? [];
  for (let i = 1; i < n; i++) {
    const x = a.x + ((b.x - a.x) * i) / n;
    const y = a.y + ((b.y - a.y) * i) / n;
    if (paredesEn(Math.floor(x / CELDA), Math.floor(y / CELDA)).some((r) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1 && !taladas.includes(r.id))) return true;
    if (casas.some((c) => Math.abs(x - c.x) < 56 && y > c.y - 62 && y < c.y)) return true;
  }
  return false;
}

/** ¿Este peón ve al jugador? */
export function ve(m: Mundo, p: Peon): boolean {
  const { jugador: j } = m;
  if (j.durmiendo && aRefugio(m, j.pos)) return false;
  // Con paso callado, agachado se está como más lejos.
  const d = dist(p.pos, j.pos) / sigilo(m);
  if (j.agachado && enPajonal(m, j.pos)) return d <= PEON.agachado;
  if (d <= PEON.pegado) return true;
  const luz = cercaDeFogon(m, j.pos) ? 1 : fecha(m).luz;
  if (d > PEON.verNoche + (PEON.verDia - PEON.verNoche) * luz) return false;
  const mira = haciaDonde(p.mirada);
  if ((mira.x * (j.pos.x - p.pos.x) + mira.y * (j.pos.y - p.pos.y)) / dist(p.pos, j.pos) < PEON.cono) return false;
  return !tapado(p.pos, j.pos, m);
}

/** ¿Hay alguien mirando? Un peón con su vista, o un vecino, que mira para donde estés. */
export function loVen(m: Mundo): boolean {
  const { jugador: j } = m;
  const escondido = j.agachado && enPajonal(m, j.pos);
  const alcance = escondido ? PEON.agachado : cercaDeFogon(m, j.pos) ? PEON.verDia : PEON.verNoche + (PEON.verDia - PEON.verNoche) * fecha(m).luz;
  const hasta = alcance * sigilo(m);
  return m.peones.some((p) => ve(m, p)) || m.vecinos.some((v) => v.presente && dist(v.pos, j.pos) <= hasta && !tapado(v.pos, j.pos, m));
}

type Cabeza = { t: number; sinVer: number; visto: Punto; punto: number; ruta: Ruta; cuadro: Cuadro };
const cabezas = new WeakMap<Peon, Cabeza>();
function cabeza(p: Peon): Cabeza {
  let c = cabezas.get(p);
  if (!c) cabezas.set(p, (c = { t: 0, sinVer: 0, visto: { x: p.pos.x, y: p.pos.y }, punto: 0, ruta: rutaVacia(), cuadro: { ...CUADRO_INICIAL, ...p.mirada, tiempo: 0 } }));
  return c;
}

function pasar(p: Peon, estado: Peon['estado']): void {
  p.estado = estado;
  p.apunta = 0;
  const c = cabeza(p);
  c.t = 0;
  c.sinVer = 0;
  c.ruta = rutaVacia();
}

function mirar(p: Peon, a: Punto): void {
  const c = cabeza(p);
  c.cuadro = elegirCuadro({ ...c.cuadro, tiempo: 0 }, { x: a.x - p.pos.x, y: a.y - p.pos.y }, 0);
  p.mirada = { vista: c.cuadro.vista, espejo: c.cuadro.espejo, paso: 0 };
}

function caminar(m: Mundo, p: Peon, destino: Punto, velocidad: number, dt: number): void {
  const c = cabeza(p);
  const dir = andarHacia(p.pos, destino, velocidad, dt, c.ruta, choque(m));
  c.cuadro = elegirCuadro(c.cuadro, dir, dt);
  p.mirada = miradaDe(c.cuadro);
}

function gritar(m: Mundo, p: Peon): void {
  pasar(p, 'persigue');
  cabeza(p).visto = { x: m.jugador.pos.x, y: m.jugador.pos.y };
  avisar(m, { tipo: 'grito', donde: { x: p.pos.x, y: p.pos.y }, texto: '' });
  m.buscado = Math.min(100, m.buscado + BUSCADO.grito);
  m.fama = Math.max(-100, m.fama - 3);
  for (const otro of m.peones) {
    if (otro === p || dist(otro.pos, p.pos) > PEON.oye || (otro.estado !== 'ronda' && otro.estado !== 'vuelve')) continue;
    pasar(otro, 'busca');
    cabeza(otro).visto = { x: m.jugador.pos.x, y: m.jugador.pos.y };
  }
}

/** Un tiro en el campo se oye lejos: los que rondan se acercan a ver quién fue. */
export function oirTiro(m: Mundo, radio: number): void {
  for (const p of m.peones) {
    if ((p.estado !== 'ronda' && p.estado !== 'vuelve') || dist(p.pos, m.jugador.pos) > radio) continue;
    pasar(p, 'busca');
    cabeza(p).visto = { ...m.jugador.pos };
  }
}

function disparar(m: Mundo, p: Peon, andando: boolean): void {
  const { jugador: j } = m;
  let chance = Math.max(PEON.aciertoMin, Math.min(PEON.aciertoMax, 1 - dist(p.pos, j.pos) / PEON.lejos));
  if (andando) chance *= PEON.movido;
  const acerto = azar(m) < chance;
  avisar(m, { tipo: 'disparo', desde: { x: p.pos.x, y: p.pos.y }, hasta: { x: j.pos.x + (acerto ? 0 : 14), y: j.pos.y + (acerto ? 0 : 6) }, acerto });
  if (!acerto) return;
  avisar(m, { tipo: 'herida' });
  j.durmiendo = false;
  ponerMal(m, 'sangrado', 100);
  cartel(m, 'Te dieron. Vendate con el pañuelo.');
  danar(m, PEON.herida, 'bala');
}

/** motivo: el jugador anda con una vaca de la estancia, la carnea o ya lo buscan demasiado. */
export function moverPeones(m: Mundo, dt: number, motivo: boolean, andando: boolean): void {
  const { pos } = m.jugador;
  for (const p of m.peones) {
    // Con quien juega en la otra punta del país, la estancia no necesita moverse.
    if (dist(p.pos, pos) > PEON.dejan) { if (p.estado !== 'ronda' && p.estado !== 'vuelve') pasar(p, 'vuelve'); continue; }
    const c = cabeza(p);
    const ronda = RONDAS[p.id % RONDAS.length]!;
    const lo = ve(m, p);
    if (!lo && m.jugador.agachado && dist(p.pos, pos) <= DESTREZA.acecho) acechar(m, dt);
    if (lo) c.visto = { x: pos.x, y: pos.y };
    c.t += dt;
    c.sinVer = lo ? 0 : c.sinVer + dt;

    switch (p.estado) {
      case 'ronda': {
        if (lo && motivo) { pasar(p, 'sospecha'); mirar(p, pos); break; }
        const meta = ronda[c.punto % ronda.length]!;
        caminar(m, p, meta, PEON.ronda, dt);
        // Si en un rato no llega, sigue con el que viene.
        if (dist(p.pos, meta) < 8 || c.ruta.quieto > 3 || c.t > 40) { c.punto = (c.punto + 1) % ronda.length; c.t = 0; c.ruta = rutaVacia(); }
        break;
      }
      case 'sospecha':
        if (lo && motivo) {
          mirar(p, pos);
          if (c.t >= PEON.confirma || dist(p.pos, pos) < PEON.seguro) gritar(m, p);
          else if (c.t > PEON.confirma / 2) caminar(m, p, pos, PEON.sospecha, dt);
        } else if (c.sinVer > PEON.olvida || c.t > PEON.olvida * 2) pasar(p, 'vuelve');
        else if (!lo) caminar(m, p, c.visto, PEON.sospecha, dt);
        break;
      case 'persigue':
        if (lo && dist(p.pos, pos) <= PEON.alcance) { pasar(p, 'apunta'); mirar(p, pos); }
        else if (c.sinVer > 0.6) pasar(p, 'busca');
        else caminar(m, p, c.visto, PEON.persigue, dt);
        break;
      case 'apunta':
        if (!lo) { pasar(p, 'busca'); break; }
        mirar(p, pos);
        p.apunta = Math.min(1, p.apunta + dt / PEON.apunta);
        if (p.apunta >= 1) {
          disparar(m, p, andando);
          pasar(p, 'recarga');
        }
        break;
      case 'recarga':
        if (c.t >= PEON.carga) pasar(p, lo ? 'persigue' : 'busca');
        else if (dist(p.pos, c.visto) > 40) caminar(m, p, c.visto, PEON.recarga, dt);
        else mirar(p, c.visto);
        break;
      case 'busca':
        if (lo) { if (motivo || m.buscado > 0) pasar(p, 'persigue'); }
        else if (c.t >= PEON.busca) pasar(p, 'vuelve');
        else if (dist(p.pos, c.visto) > 12 && c.ruta.quieto < 1) caminar(m, p, c.visto, PEON.persigue * 0.7, dt);
        // En el último lugar mira para todos lados.
        else mirar(p, { x: p.pos.x + [1, 0, -1, 0][Math.floor(c.t) % 4]!, y: p.pos.y + [0, 1, 0, -1][Math.floor(c.t) % 4]! });
        break;
      case 'vuelve': {
        if (lo && motivo) { pasar(p, 'sospecha'); mirar(p, pos); break; }
        let cerca = 0;
        ronda.forEach((q, i) => { if (dist(q, p.pos) < dist(ronda[cerca]!, p.pos)) cerca = i; });
        caminar(m, p, ronda[cerca]!, PEON.ronda, dt);
        if (dist(p.pos, ronda[cerca]!) < 8 || c.t > 60) { pasar(p, 'ronda'); c.punto = (cerca + 1) % ronda.length; }
        break;
      }
    }
  }
}
