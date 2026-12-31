/** La caza a mano: agarrar, sacar de la cueva, el puntazo al chancho, y carnear lo que cayó. */
import { avisar, cartel } from './avisos.ts';
import { hojaPara } from './armas-mano.ts';
import { dar, tieneCuchillo } from './bolsa.ts';
import { montado } from './caballos.ts';
import { aprendeVos } from './destrezas.ts';
import { encarar, seEntierra, zafar } from './fauna-bichos.ts';
import { tomar } from './fauna.ts';
import { sumar } from './gente.ts';
import { dist } from './lugares.ts';
import { HOJA } from './numeros-armas.ts';
import { CAZA, CHANCHO, SACA } from './numeros-caza.ts';
import { PAISANOS, RADIO, RENOMBRE } from './numeros.ts';
import { azar } from './tiempo.ts';
import type { AccionPosible, Articulo, Bicho, ClaseBicho, Mundo } from './tipos.ts';

export type AccionCaza = Extract<AccionPosible, { tipo: 'cazar' }>;
export const EL_BICHO: Record<ClaseBicho, string> = { nandu: 'el ñandú', venado: 'el venado', tatu: 'el tatú', mulita: 'la mulita', peludo: 'el peludo', chancho: 'el chancho', oveja: 'la oveja' };

/** Quedó en el suelo. No vuelve hasta que la zona se repone. */
export function voltearBicho(m: Mundo, b: Bicho): void {
  Object.assign(b, { estado: 'caido', corre: false, paso: 0, faena: 0 });
  delete b.humor;
  tomar(m, b.id);
}
export function accionCaza(m: Mundo): AccionCaza | null {
  const { pos } = m.jugador;
  const arriba = montado(m) !== null;
  const facon = tieneCuchillo(m);
  const hoja = hojaPara(m, arriba);
  let mejor: AccionCaza | null = null;
  let cerca = Infinity;
  for (const b of m.bichos) {
    const d = dist(b.pos, pos);
    if (d >= cerca || d > 48) continue;
    let que: AccionCaza['que'] | null = null;
    if (b.estado === 'caido') que = !arriba && facon && d <= RADIO.carnear ? 'carnear' : null;
    else if (b.estado === 'cueva') que = !arriba && facon && d <= CAZA.cueva ? 'cavar' : null;
    else if (b.clase === 'chancho') que = hoja && d <= HOJA[hoja].caza && (hoja === 'lanza' || arriba || !b.humor || b.humor === 'cansado') ? 'herir' : null;
    else if (seEntierra(b.clase) || b.clase === 'oveja') que = !arriba && d <= CAZA.mano ? 'agarrar' : null;
    if (que) { cerca = d; mejor = { tipo: 'cazar', que, bicho: b.id, avance: b.faena ?? 0 }; }
  }
  return mejor;
}

/** Lo que se saca, y a la bolsa lo que entre. */
function repartir(m: Mundo, b: Bicho): void {
  let entro = true;
  for (const [articulo, cantidad] of Object.entries(SACA[b.clase]) as [Articulo, number][]) {
    if (dar(m, articulo, cantidad)) avisar(m, { tipo: 'consiguio', articulo, cantidad });
    else entro = false;
  }
  if (b.flechas && dar(m, 'flecha', b.flechas)) avisar(m, { tipo: 'consiguio', articulo: 'flecha', cantidad: b.flechas });
  if (!entro) cartel(m, 'No entra más en la bolsa.');
  m.bichos = m.bichos.filter((q) => q !== b);
  aprendeVos(m, 'campo', CAZA.saber);
  if (!b.conDueno) return;
  const testigo = m.gente.find((g) => dist(g.pos, b.pos) < PAISANOS.testigo);
  if (testigo) { sumar(m, testigo.sitio, RENOMBRE.robo / 2); cartel(m, 'Te vieron carnear oveja ajena.'); }
}

/** Un cuadro con el botón apretado. Devuelve si las manos están ocupadas. */
export function cazar(m: Mundo, a: AccionCaza, nueva: boolean, dt: number): boolean {
  const b = m.bichos.find((q) => q.id === a.bicho);
  if (!b) return false;
  if (a.que === 'carnear' || a.que === 'cavar') {
    b.faena = Math.min(1, (b.faena ?? 0) + dt / (a.que === 'cavar' ? CAZA.cavar : CAZA.carnear[b.clase]));
    if (b.faena < 1) return true;
    if (a.que === 'carnear') repartir(m, b);
    else { voltearBicho(m, b); cartel(m, `Sacaste ${EL_BICHO[b.clase]} de la cola.`); }
    return true;
  }
  if (!nueva) return false;
  if (a.que === 'agarrar') {
    if (!tieneCuchillo(m)) { cartel(m, 'Sin facón no hay con qué carnear.'); return false; }
    if (b.corre && azar(m) < CAZA.zafa) { zafar(m, b); cartel(m, 'Se te zafó de las manos.'); return false; }
    voltearBicho(m, b);
    cartel(m, `Agarraste ${EL_BICHO[b.clase]}.`);
    return false;
  }
  const hoja = hojaPara(m, montado(m) !== null) ?? 'facon';
  b.golpes = (b.golpes ?? 0) + HOJA[hoja].chancho * (b.humor ? 1 : 2);
  avisar(m, { tipo: 'golpe', donde: { ...b.pos } });
  if (b.golpes >= CHANCHO.aguanta) { voltearBicho(m, b); cartel(m, 'Cayó el chancho.'); } else { encarar(b, 'bufa', CHANCHO.bufa); cartel(m, 'Le entró, pero sigue parado. Guarda.'); }
  return false;
}
/** Está carneando, o por carnear, una oveja con dueño. */
export const conOvejaAjena = (m: Mundo): boolean => m.bichos.some((b) => b.conDueno && b.estado === 'caido' && dist(b.pos, m.jugador.pos) <= RADIO.carnear);
