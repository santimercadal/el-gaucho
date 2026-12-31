/** Las boleadoras: se mantiene para revolear y se suelta cuando la distancia da. Sirven para jinetes, baguales, ñandúes y venados. */
import { armaEnMano } from './armas-mano.ts';
import { avisar, cartel } from './avisos.ts';
import { gastar, tiene } from './bolsa.ts';
import { bolear, montado } from './caballos.ts';
import { aprendeVos } from './destrezas.ts';
import { accionCaza, voltearBicho } from './caza.ts';
import { encarar, seEntierra } from './fauna-bichos.ts';
import { CHANCHO } from './numeros-caza.ts';
import { cabeza, rato } from './guerra-rato.ts';
import { dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { BOLAS } from './numeros-guerra.ts';
import { CABALLO } from './numeros.ts';
import { azar } from './tiempo.ts';
import type { AccionCampana } from './tipos-campana.ts';
import type { Bicho, Caballo, Mundo } from './tipos.ts';
import type { Soldado } from './tipos-guerra.ts';

export type Blanco = { pos: Punto; caballo?: Caballo; bicho?: Bicho; jinete?: Soldado };
/** En el campo: el bagual que el lazo no alcanza y el bicho que dispara. A pie, solo agachado: si no, el botón no haría otra cosa. */
export function blancoEnCampo(m: Mundo): Blanco | null {
  const j = m.jugador;
  const arriba = montado(m);
  if (!tiene(m, 'boleadoras') || (!arriba && !j.agachado && armaEnMano(m) !== 'boleadoras') || m.caballos.some((c) => c.estado === 'enlazado') || m.vacas.some((v) => v.estado === 'enlazada')) return null;
  const alLazo = tiene(m, 'lazo') ? (arriba ? CABALLO.enlazarMontado : CABALLO.enlazar) : 0;
  let mejor: Blanco | null = null;
  let cerca: number = BOLAS.max;
  for (const c of m.caballos) {
    const d = c.dueno === 'nadie' && (c.estado === 'suelto' || c.estado === 'asustado') && !boleado(c) ? dist(c.pos, j.pos) : Infinity;
    if (d < cerca && (d > alLazo || c.estado === 'asustado')) { cerca = d; mejor = { pos: c.pos, caballo: c }; }
  }
  // Al que se agarra con la mano no se le tira, ni al que ya está en el suelo.
  if (accionCaza(m)) return null;
  for (const b of m.bichos) { const d = b.estado || seEntierra(b.clase) || b.clase === 'oveja' || b.humor === 'cansado' ? Infinity : dist(b.pos, j.pos); if (d < cerca) { cerca = d; mejor = { pos: b.pos, bicho: b }; } }
  return mejor;
}
const hasta = new WeakMap<Caballo, number>();
const boleado = (c: Caballo): boolean => (hasta.get(c) ?? 0) > 0;

/** Hasta dónde llega el tiro con lo que se lleva revoleado. */
const llega = (t: number): number => BOLAS.min + (BOLAS.max - BOLAS.min) * Math.min(1, t / BOLAS.sube);
const justo = (t: number, d: number): boolean => Math.abs(llega(t) - Math.max(BOLAS.min, d)) <= BOLAS.max * BOLAS.franja;
/** Segundos que van de revoleo, o -1. */
export const revoleo = (m: Mundo): number => { const s = rato(m).sosten; return s?.clave === 'bolas' ? s.t : -1; };
export function accionBolas(m: Mundo, b: Blanco | null): AccionCampana | null {
  const t = revoleo(m);
  if (!b && t < 0) return null;
  const rotulo = t < 0 ? 'Revolear las boleadoras' : b && justo(t, dist(b.pos, m.jugador.pos)) ? '¡Soltá ahora!' : 'Todavía no…';
  return { tipo: 'gesta', de: 'guerra', rotulo, avance: t < 0 ? null : Math.min(1, t / BOLAS.sube) };
}
/** Un cuadro con el botón. Devuelve a quién le pegó, si le pegó. */
export function gestarBolas(m: Mundo, b: Blanco | null, aprieta: boolean, nueva: boolean, dt: number): Blanco | null {
  const r = rato(m);
  if (r.sosten?.clave !== 'bolas') {
    if (aprieta && nueva && b) r.sosten = { clave: 'bolas', t: 0 };
    return null;
  }
  if (aprieta) { r.sosten.t += dt; return null; }
  const { t } = r.sosten;
  r.sosten = null;
  const j = m.jugador;
  if (!b) { cartel(m, 'Se te fue. Guardaste las boleadoras.'); return null; }
  const d = dist(b.pos, j.pos);
  const acierto = justo(t, d);
  const largo = llega(t) / (d || 1);
  avisar(m, { tipo: 'golpe', donde: acierto ? { ...b.pos } : { x: j.pos.x + (b.pos.x - j.pos.x) * largo, y: j.pos.y + (b.pos.y - j.pos.y) * largo } });
  if (azar(m) < BOLAS.pierde) {
    gastar(m, j.bolsa.findIndex((q) => q.articulo === 'boleadoras'));
    cartel(m, acierto ? 'Se cortó el tiento: esas boleadoras no van más.' : 'Las boleadoras se perdieron en el pasto.');
  }
  if (!acierto) { cartel(m, llega(t) < d ? 'Cortas. Aguantá un poco más antes de soltar.' : 'Largas. Soltá antes.'); return null; }
  aprendeVos(m, 'lazo', BOLAS.saber);
  if (b.bicho) {
    const { bicho } = b;
    if (bicho.clase === 'chancho') { encarar(bicho, 'cansado', CHANCHO.boleado); cartel(m, 'Boleaste al chancho. Entrale antes de que se zafe.'); } else {
      voltearBicho(m, bicho);
      cartel(m, `Boleaste ${bicho.clase === 'nandu' ? 'un ñandú' : 'un venado'}. Está en el suelo: hay que carnearlo.`);
    }
  } else if (b.caballo) {
    hasta.set(b.caballo, BOLAS.ata);
    bolear(b.caballo, BOLAS.ata);
    cartel(m, 'Boleado. Está en el suelo: llegá antes de que se zafe.');
  } else if (b.jinete) {
    b.jinete.aPie = true;
    Object.assign(cabeza(b.jinete), { aturdido: BOLAS.aturde, aviso: 0, contra: null, modo: 'avanza' });
  }
  return b;
}
/** El tiempo que le queda al que está en el suelo. */
export function correrBolas(m: Mundo, dt: number): void {
  for (const c of m.caballos) { const t = hasta.get(c); if (t) { if (t > dt) hasta.set(c, t - dt); else hasta.delete(c); } }
}
