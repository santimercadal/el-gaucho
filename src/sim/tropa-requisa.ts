/** La requisa: la guerra come vacas y caballos, y pasa por la puerta de tu rancho. Nunca se lleva todo. */
import { cartel, reales } from './avisos.ts';
import { mandaEn, losDe } from './bandos-base.ts';
import { tratarBando } from './bandos.ts';
import { montado, tirarAlforjas } from './caballos.ts';
import { rancho } from './casas.ts';
import { labia } from './destrezas.ts';
import { dist } from './lugares.ts';
import { VACAS_INICIALES, type Punto } from './mapa.ts';
import { REQUISA } from './numeros-tropa.ts';
import { soltarRaza, valorPorRaza } from './razas-zona.ts';
import { ayudan, trasPelea } from './seguidores.ts';
import { MINUTOS_DIA, azar, fechaDe, mes, mesDe } from './tiempo.ts';
import { CARAS } from './tropa-campo.ts';
import { enGuerra } from './tropa-leva.ts';
import type { Figurante } from './tipos-campana.ts';
import type { Mundo, Obra, Vaca } from './tipos.ts';

export const puertaDe = (casa: Obra): Punto => ({ x: casa.pos.x, y: casa.pos.y + 20 });
const jefeEn = (casa: Obra): Punto => ({ x: casa.pos.x, y: casa.pos.y + 62 });

const vacasDeCasa = (m: Mundo, casa: Obra): Vaca[] => m.vacas.filter((v) => v.mia && v.estado !== 'muerta' && v.estado !== 'osamenta' && dist(v.pos, casa.pos) <= REQUISA.rancho);
const caballosDeCasa = (m: Mundo, casa: Obra): Mundo['caballos'] =>
  m.caballos.filter((c) => c.dueno === 'mio' && c.estado !== 'montado' && c.id !== m.tropa.reyuno && dist(c.pos, casa.pos) <= REQUISA.rancho);
/** La mitad como mucho, y nunca todo. */
function cuanto(m: Mundo, casa: Obra): { vacas: number; caballos: number } {
  const propios = m.caballos.filter((c) => c.dueno === 'mio').length;
  return {
    vacas: Math.min(REQUISA.topeVacas, Math.floor(vacasDeCasa(m, casa).length / 2)),
    caballos: Math.min(REQUISA.topeCaballos, Math.floor(propios / 2), caballosDeCasa(m, casa).length),
  };
}

/** Se llevan lo pedido (o la parte que se diga). vale: dejan papel. */
function llevarse(m: Mundo, casa: Obra, pide: { vacas: number; caballos: number }, vale: boolean): void {
  const q = m.tropa.requisa!;
  const hay = cuanto(m, casa);
  const vacas = vacasDeCasa(m, casa).slice(0, Math.min(pide.vacas, hay.vacas));
  const caballos = caballosDeCasa(m, casa).slice(0, Math.min(pide.caballos, hay.caballos));
  for (const v of vacas) {
    const nacio = VACAS_INICIALES[v.id];
    // Las del pago vuelven a donde nacieron, ya sin tu marca.
    if (nacio) soltarRaza(v);
    if (nacio) Object.assign(v, { mia: false, casa: null, estado: 'suelta', conDueno: nacio.conDueno, pos: { x: nacio.x, y: nacio.y } });
    else m.vacas = m.vacas.filter((z) => z !== v);
  }
  // Se llevan los animales; la carga y las alforjas quedan.
  const quedo = caballos.map((c) => tirarAlforjas(m, c)).some(Boolean);
  m.caballos = m.caballos.filter((c) => !caballos.includes(c));
  if (quedo) cartel(m, 'Lo que llevaban esos caballos quedó en el suelo.');
  const partes = [vacas.length ? `${vacas.length} ${vacas.length === 1 ? 'vaca' : 'vacas'}` : '', caballos.length ? `${caballos.length} ${caballos.length === 1 ? 'caballo' : 'caballos'}` : ''].filter(Boolean);
  if (!partes.length) { cartel(m, 'No encontraron qué llevarse.'); return; }
  const monto = Math.round(vacas.reduce((s, v) => s + REQUISA.valeVaca * valorPorRaza(v, fechaDe(m.minuto).anio), 0)) + caballos.length * REQUISA.valeCaballo;
  if (vale) {
    m.tropa.vales.push({ bando: q.bando, reales: monto, desde: Math.floor(m.minuto), bueno: azar(m) < REQUISA.bueno });
    while (m.tropa.vales.length > 5) m.tropa.vales.shift();
    cartel(m, `Se llevaron ${partes.join(' y ')}. Dejaron un vale por ${reales(monto)}.`);
  } else cartel(m, `Se llevaron ${partes.join(' y ')}. Sin vale ni gracias.`);
}

function cerrar(m: Mundo): void {
  m.tropa.requisa = null;
  m.tropa.proxRequisa = Math.floor(m.minuto) + REQUISA.cada;
}

/** Llegan y no hay quien conteste, o se cansaron de esperar. */
function sinVos(m: Mundo, casa: Obra): void {
  const q = m.tropa.requisa!;
  if (!q.escondidos) llevarse(m, casa, q, true);
  else if (azar(m) < REQUISA.descubren) {
    cartel(m, 'Dieron con los animales en el monte.');
    llevarse(m, casa, q, false);
    m.buscado = Math.min(100, m.buscado + REQUISA.buscado);
  } else cartel(m, 'La partida no encontró nada y siguió de largo.');
  cerrar(m);
}

/** A las seis de la mañana puede salir una partida; llega unas horas después. */
function avisarRequisa(m: Mundo, antes: number): void {
  const manana = (t: number): number => Math.floor((t - 360) / MINUTOS_DIA);
  if (manana(m.minuto) === manana(antes)) return;
  if (!m.tropa.proxRequisa) { m.tropa.proxRequisa = Math.floor(m.minuto) + REQUISA.cada / 2; return; }
  if (m.minuto < m.tropa.proxRequisa || !enGuerra(m.minuto) || m.cabildo.preso) return;
  const casa = rancho(m);
  const bando = casa && mandaEn(casa.pos, m.minuto);
  if (!casa || !bando || azar(m) >= REQUISA.chance) return;
  const pide = cuanto(m, casa);
  if (!pide.vacas && !pide.caballos) return;
  m.tropa.requisa = { fase: 'aviso', llega: Math.floor(m.minuto) + REQUISA.aviso, bando, escondidos: false, ...pide };
  cartel(m, dist(m.jugador.pos, casa.pos) <= REQUISA.casa
    ? 'Los perros ladran y hay polvo a lo lejos: viene una partida a requisar.'
    : 'Un vecino te manda avisar: va una partida a requisar a tu rancho.');
}

export function correrRequisa(m: Mundo, antes: number): void {
  const q = m.tropa.requisa;
  if (!q) { avisarRequisa(m, antes); return; }
  const casa = rancho(m);
  if (!casa || mesDe(m.minuto) >= mes(1828, 11)) { m.tropa.requisa = null; return; }
  if (m.minuto < q.llega || m.muerte) return;
  const lejos = dist(m.jugador.pos, casa.pos) > REQUISA.casa + (q.fase === 'llego' ? 200 : 0);
  if (lejos || m.cabildo.preso || (q.fase === 'llego' && m.minuto >= q.llega + REQUISA.espera)) { sinVos(m, casa); return; }
  if (q.fase === 'llego') return;
  if (q.escondidos) { sinVos(m, casa); return; }
  q.fase = 'llego';
  m.jugador.durmiendo = false;
  cartel(m, `Llegó la partida de ${losDe(q.bando, m.minuto)}. Piden animales.`);
}

/** Arriar los animales al monte antes de que lleguen: se hace desde la puerta del rancho. */
export function puedeEsconder(m: Mundo): boolean {
  const q = m.tropa.requisa;
  if (!q || q.fase !== 'aviso' || q.escondidos || montado(m)) return false;
  const casa = rancho(m);
  return !!casa && dist(m.jugador.pos, puertaDe(casa)) <= 40;
}

export function estaLaPartida(m: Mundo): boolean {
  const q = m.tropa.requisa;
  const casa = q?.fase === 'llego' ? rancho(m) : null;
  return !!casa && dist(m.jugador.pos, jefeEn(casa)) <= 70;
}

export function responderRequisa(m: Mundo, que: string): boolean {
  const q = m.tropa.requisa;
  if (!q || !estaLaPartida(m)) return false;
  const casa = rancho(m)!;
  const k = ayudan(m);
  if (que === 'dar') {
    llevarse(m, casa, q, true);
  } else if (que === 'discutir') {
    if (azar(m) < REQUISA.discutir + labia(m) + Math.max(0, m.fama) / 250) {
      cartel(m, '«Está bien, está bien. La mitad, y no se hable más.»');
      llevarse(m, casa, { vacas: Math.floor(q.vacas / 2), caballos: Math.floor(q.caballos / 2) }, true);
    } else {
      cartel(m, '«La guerra no discute precios.»');
      llevarse(m, casa, q, true);
    }
  } else if (que === 'plantarse') {
    if (!k) { cartel(m, 'No hay a quién tener al lado.'); return false; }
    const gano = azar(m) < REQUISA.plantarse + REQUISA.porCompanero * k;
    tratarBando(m, q.bando, REQUISA.trato);
    m.buscado = Math.min(100, m.buscado + REQUISA.buscado);
    trasPelea(m, gano);
    if (gano) cartel(m, 'Contaron cuántos eran ustedes y se acordaron de que tenían apuro.');
    else llevarse(m, casa, q, false);
  } else return false;
  cerrar(m);
  return true;
}

/** Los tres que vienen, a caballo. */
export function figurantesRequisa(m: Mundo): Figurante[] {
  const q = m.tropa.requisa;
  const casa = q?.fase === 'llego' ? rancho(m) : null;
  if (!q || !casa || dist(m.jugador.pos, casa.pos) > 700) return [];
  const p = jefeEn(casa);
  const uniforme = q.bando === 'porteno' ? 'porteno' : q.bando === 'portugues' ? (mesDe(m.minuto) < mes(1822, 10) ? 'portugues' : 'imperio') : null;
  return ([[0, 0], [-40, 22], [42, 24]] as const).map(([dx, dy], i) => ({
    id: `tropa:requisa:${i}`, aspecto: i ? CARAS.mozo : CARAS.sargento, ...(uniforme ? { uniforme } : {}), pos: { x: p.x + dx, y: p.y + dy },
    mirada: { vista: 'espalda' as const, espejo: false, paso: 0 as const }, caballo: i + 1, marcha: 'quieto' as const, arma: i ? ('lanza' as const) : ('sable' as const),
    postura: 'parado' as const, ...(i ? {} : { signo: 'manda' as const }),
  }));
}
