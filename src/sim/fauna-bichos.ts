/** Cómo se mueve cada bicho del campo: el que dispara, el que se entierra y el que embiste. */
import { avisar, cartel } from './avisos.ts';
import { montado } from './caballos.ts';
import { danar, ponerMal } from './cuerpo.ts';
import { sigilo } from './destrezas.ts';
import { AGUANTE } from './numeros.ts';
import { dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { CAZA, CHANCHO } from './numeros-caza.ts';
import { azar } from './tiempo.ts';
import type { Bicho, ClaseBicho, Mundo } from './tipos.ts';
import { choqueVaca } from './vivo.ts';

type Animo = { x: number; y: number; t: number; andado: number; susto: number };
const animos = new WeakMap<Bicho, Animo>();
const PATAS = [1, 0, 2, 0] as const;
export const seEntierra = (c: ClaseBicho): boolean => c === 'tatu' || c === 'mulita' || c === 'peludo';

function animo(b: Bicho): Animo {
  let a = animos.get(b);
  if (!a) animos.set(b, (a = { x: 0, y: 0, t: 1 + (Math.abs(b.id) % 5), andado: 0, susto: 0 }));
  return a;
}
/** Un paso para donde mira. Devuelve si pudo. */
function camina(b: Bicho, a: Animo, v: number, dt: number, libre: (x: number, y: number) => boolean): boolean {
  const x = b.pos.x + a.x * v * dt;
  const y = b.pos.y + a.y * v * dt;
  if ((!a.x && !a.y) || !libre(x, y)) { b.paso = 0; return false; }
  b.pos = { x, y };
  if (Math.abs(a.x) > 0.05) b.espejo = a.x < 0;
  a.andado += v * dt;
  b.paso = PATAS[Math.floor(a.andado / (b.corre ? 9 : 4)) % 4]!;
  return true;
}
const hacia = (de: Punto, a: Punto): Punto => { const d = dist(de, a) || 1; return { x: (a.x - de.x) / d, y: (a.y - de.y) / d }; };

/** El chancho plantado, embistiendo o cansado. Devuelve si está en eso. */
function embestir(m: Mundo, b: Bicho, a: Animo, d: number, dt: number, libre: (x: number, y: number) => boolean): boolean {
  const j = m.jugador;
  a.t -= dt;
  const pasa = (humor: Bicho['humor'], t: number): void => { b.humor = humor; b.corre = humor === 'embiste'; a.t = t; };
  if (!b.humor) {
    if (d > (j.agachado ? CHANCHO.veAgachado * sigilo(m) : CHANCHO.ve)) return false;
    if (!b.golpes) cartel(m, 'El chancho bufa y se te planta. Corréte de costado cuando embista.');
    pasa('bufa', CHANCHO.bufa);
  }
  if (b.humor === 'bufa') {
    b.paso = 0;
    b.espejo = j.pos.x < b.pos.x;
    if (a.t <= 0) { Object.assign(a, hacia(b.pos, j.pos)); pasa('embiste', CHANCHO.embiste); }
  } else if (b.humor === 'embiste') {
    const pudo = camina(b, a, CHANCHO.corre, dt, libre);
    if (dist(b.pos, j.pos) <= CHANCHO.choca) {
      pasa('cansado', CHANCHO.cansado);
      j.durmiendo = false;
      avisar(m, { tipo: 'herida' });
      if (azar(m) < CHANCHO.sangra && j.males.sangrado === undefined) { ponerMal(m, 'sangrado', 100); cartel(m, 'Te abrió con el colmillo. Sangra: vendate.'); } else cartel(m, 'El chancho te llevó por delante.');
      danar(m, Math.round(CHANCHO.saca * (j.ropa.botas.donde === 'puesta' ? CHANCHO.botas : 1)), 'colmillo');
    } else if (!pudo || a.t <= 0) pasa('cansado', CHANCHO.cansado);
  } else {
    b.paso = 0;
    if (a.t <= 0) { if (d < CHANCHO.sigue) pasa('bufa', CHANCHO.bufa); else { pasa(undefined, 1); a.x = a.y = 0; } }
  }
  return true;
}
/** Le dieron y sigue parado: se da vuelta y embiste de nuevo. O quedó boleado un rato. */
export function encarar(b: Bicho, humor: 'bufa' | 'cansado', t: number): void {
  b.humor = humor;
  b.corre = false;
  animo(b).t = t;
}
/** Se zafó de las manos: sale disparado y se entierra más lejos. */
export function zafar(m: Mundo, b: Bicho): void {
  const u = hacia(m.jugador.pos, b.pos);
  Object.assign(animo(b), { ...u, t: 1.4, susto: 0 });
  b.corre = true;
}

export function moverBichos(m: Mundo, dt: number): void {
  const libre = choqueVaca(m);
  const j = m.jugador;
  const arriba = montado(m) !== null;
  const p = m.perro;
  const conPerro = !p.casa && (p.estado === 'sigue' || p.estado === 'ladra');
  for (const b of m.bichos) {
    const d = dist(b.pos, j.pos);
    if (d > 700 || b.estado === 'caido') continue;
    const a = animo(b);
    if (b.estado === 'cueva') {
      a.t -= dt;
      if (a.t <= 0 && d > CAZA.lejos) { delete b.estado; delete b.faena; Object.assign(a, { x: 0, y: 0, t: 2, susto: 0 }); }
      continue;
    }
    if (b.clase === 'chancho' && (!arriba || b.humor) && embestir(m, b, a, d, dt, libre)) continue;
    if (conPerro && seEntierra(b.clase) && dist(p.pos, b.pos) <= CAZA.perro) {
      if (b.corre) cartel(m, `${p.nombre || 'El perro'} lo tiene acorralado.`);
      b.corre = false;
      b.paso = 0;
      a.t = Math.max(a.t, 0.6);
      a.x = a.y = 0;
      continue;
    }
    // Al que anda a pie el chancho lo espera: arriba ya se le descontó el tiempo.
    const planta = b.clase === 'chancho' && !arriba;
    if (!planta) a.t -= dt;
    const base = planta ? 0 : CAZA.huye[b.clase];
    const huye = j.agachado && !arriba ? base * (seEntierra(b.clase) ? CAZA.callado : CAZA.agachado) * sigilo(m) : base * (arriba ? 1.4 : j.corre ? AGUANTE.espanta : 1);
    if (d < huye && (!b.corre || a.t <= 0)) {
      const giro = (azar(m) - 0.5) * 0.9 + Math.atan2(b.pos.y - j.pos.y, b.pos.x - j.pos.x);
      Object.assign(a, { x: Math.cos(giro), y: Math.sin(giro), t: 1.2 + azar(m) });
      b.corre = true;
    } else if (a.t <= 0) {
      b.corre = false;
      const anda = azar(m) < 0.4;
      const giro = azar(m) * Math.PI * 2;
      Object.assign(a, { x: anda ? Math.cos(giro) : 0, y: anda ? Math.sin(giro) * 0.6 : 0, t: 1 + azar(m) * 4 });
    }
    if (seEntierra(b.clase)) {
      a.susto = b.corre ? a.susto + dt : Math.max(0, a.susto - dt);
      if (a.susto >= CAZA.cava) {
        Object.assign(b, { estado: 'cueva', corre: false, paso: 0, faena: 0 });
        a.t = CAZA.sale;
        if (d < CAZA.lejos * 1.5) cartel(m, 'Se enterró. Cavando con el facón se lo saca.');
        continue;
      }
    }
    if (!camina(b, a, b.corre ? CAZA.corre[b.clase] : CAZA.anda, dt, libre) && (a.x || a.y)) a.t = Math.min(a.t, 0.1);
  }
}
