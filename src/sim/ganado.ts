/** Las vacas: pastan, disparan, siguen enlazadas y terminan en osamenta. */
import { cartel, avisar } from './avisos.ts';
import { dar } from './bolsa.ts';
import { puede } from './destrezas.ts';
import { andarHacia, rutaVacia, type Choque, type Ruta } from './camino.ts';
import { VACAS_INICIALES, type Punto } from './mapa.ts';
import { dist } from './lugares.ts';
import { FAENA, LAZO, VACA } from './numeros.ts';
import { tomar } from './fauna.ts';
import { soltarRaza, valorPorRaza } from './razas-zona.ts';
import { azar, fechaDe } from './tiempo.ts';
import type { Mundo, Vaca } from './tipos.ts';
import { choqueVaca } from './vivo.ts';

export const vacasNuevas = (): Vaca[] => VACAS_INICIALES.map((v, id) => ({
  id, variante: v.variante, pos: { x: v.x, y: v.y }, espejo: v.espejo, paso: 0, estado: 'suelta', conDueno: v.conDueno, faena: 0, cortes: 0, desde: 0, mia: false, casa: null,
}));

/** Las que no son del pago llevan un número desde acá. */
export const DE_LEJOS = 1000;

type Animo = { rumbo: Punto; resto: number; espera: number; susto: number; tiron: number; proxTiron: number; andado: number; ruta: Ruta };
const animos = new WeakMap<Vaca, Animo>();
function animo(v: Vaca): Animo {
  let a = animos.get(v);
  if (!a) animos.set(v, (a = { rumbo: { x: 0, y: 0 }, resto: 0, espera: 1 + (Math.abs(v.id) % 11), susto: 0, tiron: 0, proxTiron: VACA.cadaTiron, andado: 0, ruta: rutaVacia() }));
  return a;
}
const PATAS = [1, 0, 2, 0] as const;

export const tirando = (v: Vaca): boolean => v.estado === 'enlazada' && animo(v).tiron > 0;

export function asustar(v: Vaca): void {
  v.estado = 'asustada';
  animo(v).susto = VACA.susto;
}

export function enlazar(m: Mundo, v: Vaca): void {
  // Una de zona pasa a guardarse con la partida.
  if (v.id < 0) { tomar(m, v.id); v.id = DE_LEJOS + m.serie++; }
  v.estado = 'enlazada';
  const a = animo(v);
  a.tiron = 0;
  a.proxTiron = VACA.cadaTiron + azar(m) * VACA.azarTiron;
  cartel(m, '¡Enlazada!');
}

/** Paso derecho sin camino: solo si entra. */
function empujar(v: Vaca, dir: Punto, velocidad: number, dt: number, jugador: Punto | null, libreVaca: Choque): boolean {
  const x = v.pos.x + dir.x * velocidad * dt;
  const y = v.pos.y + dir.y * velocidad * dt;
  if (!libreVaca(x, y) || (jugador && Math.hypot(x - jugador.x, y - jugador.y) < 16)) return false;
  v.pos.x = x;
  v.pos.y = y;
  return true;
}

export function moverGanado(m: Mundo, dt: number, sujetada: boolean): void {
  const { pos } = m.jugador;
  const libreVaca = choqueVaca(m);
  const sobran: Vaca[] = [];
  const arriba = m.caballos.some((c) => c.estado === 'montado');
  for (const v of m.vacas) {
    const a = animo(v);
    // La de zona, o la tuya que vino de lejos, no tiene lugar de nacimiento en el pago.
    const nacio = VACAS_INICIALES[v.id];
    const casa = v.casa ?? nacio ?? v.pos;
    if (v.estado !== 'enlazada' && dist(v.pos, pos) > VACA.lejos) {
      if (v.estado === 'asustada') v.estado = 'suelta';
      if (v.estado !== 'muerta' && v.estado !== 'osamenta') continue;
    }
    const antes = { x: v.pos.x, y: v.pos.y };
    if (v.estado === 'muerta') {
      if (m.minuto - v.desde >= FAENA.pudre) { v.estado = 'osamenta'; v.desde = m.minuto; }
    } else if (v.estado === 'osamenta') {
      if (m.minuto - v.desde >= FAENA.osamenta && (!nacio ? dist(pos, v.pos) > 700 : dist(pos, nacio) > 300)) {
        if (!nacio) { sobran.push(v); continue; }
        soltarRaza(v);
        Object.assign(v, { pos: { x: nacio.x, y: nacio.y }, estado: 'suelta', faena: 0, cortes: 0, desde: 0, mia: false, casa: null, conDueno: nacio.conDueno });
        continue;
      }
    } else if (v.estado === 'enlazada') {
      const d = dist(v.pos, pos);
      if (d > LAZO.largo) {
        asustar(v);
        cartel(m, 'Se cortó el lazo: la vaca se te fue.');
        continue;
      }
      a.proxTiron -= dt;
      if (a.proxTiron <= 0 && a.tiron <= 0) {
        a.tiron = VACA.tiron;
        a.proxTiron = VACA.cadaTiron + azar(m) * VACA.azarTiron;
        if (!arriba) cartel(m, 'La vaca tira: ¡aguantá!');
      }
      if (a.tiron > 0) {
        a.tiron -= dt;
        // Con el lazo a la cincha, aguanta el caballo.
        if (!sujetada && !arriba) empujar(v, { x: (v.pos.x - pos.x) / (d || 1), y: (v.pos.y - pos.y) / (d || 1) }, VACA.tirar, dt, pos, libreVaca);
      } else if (d > LAZO.sigue) andarHacia(v.pos, pos, VACA.seguir, dt, a.ruta, libreVaca);
    } else if (v.estado === 'asustada') {
      a.susto -= dt;
      const d = dist(v.pos, pos) || 1;
      const huida = { x: (v.pos.x - pos.x) / d, y: (v.pos.y - pos.y) / d };
      // Contra una pared, sale de costado.
      if (!empujar(v, huida, VACA.huir, dt, pos, libreVaca) && !empujar(v, { x: -huida.y, y: huida.x }, VACA.huir, dt, pos, libreVaca)) empujar(v, { x: huida.y, y: -huida.x }, VACA.huir, dt, pos, libreVaca);
      if (a.susto <= 0) v.estado = 'suelta';
    } else if (dist(v.pos, casa) > VACA.querencia * 1.5) {
      andarHacia(v.pos, casa, VACA.andar * 1.5, dt, a.ruta, libreVaca);
    } else {
      if (a.resto <= 0) {
        a.espera -= dt;
        if (a.espera <= 0) {
          const rumbo = azar(m) * Math.PI * 2;
          a.rumbo = { x: Math.cos(rumbo), y: Math.sin(rumbo) * 0.5 };
          a.resto = 0.5 + azar(m);
          a.espera = 2.5 + azar(m) * 6;
        }
      } else {
        a.resto -= dt;
        const siguiente = { x: v.pos.x + a.rumbo.x * VACA.andar * dt, y: v.pos.y + a.rumbo.y * VACA.andar * dt };
        if (dist(siguiente, casa) > VACA.querencia || !empujar(v, a.rumbo, VACA.andar, dt, pos, libreVaca)) a.resto = 0;
      }
    }
    const dx = v.pos.x - antes.x;
    const andado = Math.hypot(dx, v.pos.y - antes.y);
    if (Math.abs(dx) > 0.02) v.espejo = dx < 0;
    a.andado = andado ? a.andado + andado : 0;
    v.paso = andado ? PATAS[Math.floor(a.andado / 4) % PATAS.length]! : 0;
  }
  if (sobran.length) m.vacas = m.vacas.filter((v) => !sobran.includes(v));
}

/** Termina la faena: carne, cuero y queda la osamenta. */
export function carnear(m: Mundo, v: Vaca): void {
  const calidad = puede(m, 'cuchilloParejo') ? 1 : Math.max(FAENA.calidadMinima, 1 - FAENA.porCorte * Math.max(0, v.cortes - 1));
  // La marca propia tapa la ajena: el cuero sale limpio.
  const cuero = v.conDueno && !v.mia ? 'cueroMarcado' : 'cuero';
  for (const [articulo, cantidad, c] of [[cuero, 1, calidad], ['carneCruda', Math.round(FAENA.carne * valorPorRaza(v, fechaDe(m.minuto).anio)), 1]] as const) {
    if (dar(m, articulo, cantidad, c)) avisar(m, { tipo: 'consiguio', articulo, cantidad });
    else cartel(m, 'No entra más en la bolsa.');
  }
  v.estado = 'osamenta';
  v.desde = m.minuto;
  v.faena = 0;
  m.vida.vacas++;
  m.vida.cueros++;
}
