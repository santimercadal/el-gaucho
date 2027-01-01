/** El dueño de la tierra: cae con un papel cuando ya hay rancho. */
import { cartel } from './avisos.ts';
import { cuelaPapel, papelDe } from './cabildo-papeles.ts';
import { turna } from './charla-oficios.ts';
import { PARTIDA } from './numeros-cabildo.ts';
import { andarHacia, rutaVacia, type Ruta } from './camino.ts';
import { rancho } from './casas.ts';
import { sinMuros } from './epoca.ts';
import { labia } from './destrezas.ts';
import { bool, coordenada, entero, num, propio, uno } from './guardado.ts';
import { tierraDada } from './hechos-pais.ts';
import { dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { DESGASTE, DUENO, RADIO, TOPES } from './numeros.ts';
import { MINUTOS_DIA, azar } from './tiempo.ts';
import type { AccionPosible, Mundo, Obra } from './tipos.ts';
import { choque, hecha } from './vivo.ts';
import { QUIENES } from './vecinos.ts';

const puerta = (o: Obra): Punto => ({ x: o.pos.x, y: o.pos.y + 18 });
/** Por dónde llega y se va. */
function lejos(m: Mundo, casa: Obra): Punto {
  const esLibre = choque(m);
  for (const [dx, dy] of [[0, 190], [190, 20], [-190, 20], [0, -190], [130, 130], [-130, 130], [0, 90]] as const) {
    const p = { x: casa.pos.x + dx, y: casa.pos.y + dy };
    if (esLibre(p.x, p.y)) return p;
  }
  return puerta(casa);
}

function negar(m: Mundo, texto: string): void {
  m.tierra.negada = true;
  m.tierra.visto = m.minuto;
  if (m.visita) m.visita.estado = 'seVa';
  cartel(m, texto);
}

/** Con título no hay quien te corra. Uno falso puede no colar: entonces hay denuncia. true: el asunto ya se resolvió. */
function mostrarTitulo(m: Mundo): boolean {
  if (!papelDe(m, 'titulo')) return false;
  if (cuelaPapel(m, 'titulo')) {
    Object.assign(m.tierra, { arreglada: true, negada: false, visto: m.minuto });
    cartel(m, 'Vino el del papel. En las casas le mostraron el título y se fue masticando.');
  } else {
    m.cabildo.multa = Math.min(TOPES.plata, m.cabildo.multa + PARTIDA.titulo);
    m.buscado = Math.min(100, m.buscado + PARTIDA.titulo);
    negar(m, `«Este título es falso, y lo voy a denunciar ${sinMuros() ? 'a la Jefatura' : 'al Cabildo'}.»`);
  }
  return true;
}

export function correrVisita(m: Mundo): void {
  const casa = rancho(m);
  if (!casa) { m.visita = null; return; }
  const t = m.tierra;
  // Con la suerte de estancia dada, nadie te corre mientras valga.
  if (tierraDada(m)) {
    t.negada = false;
    if (m.visita && m.visita.estado !== 'seVa') {
      m.visita.estado = 'seVa';
      t.visto = m.minuto;
      cartel(m, 'El del papel leyó el tuyo, saludó y se fue.');
    } else if (m.visita && m.minuto - t.visto >= 240) m.visita = null;
    return;
  }
  if (m.visita) {
    if (m.visita.estado === 'seVa') { if (m.minuto - t.visto >= 240) m.visita = null; }
    else if (m.minuto - t.visto >= MINUTOS_DIA) negar(m, 'El del papel se cansó de esperar. Se fue enojado.');
    return;
  }
  if (t.arreglada) return;
  if (!t.visto) { t.visto = m.minuto; return; }
  if (m.minuto - t.visto >= (t.negada ? DUENO.vuelve : DUENO.aparece) && mostrarTitulo(m)) return;
  if (t.negada) {
    if (m.minuto - t.visto < DUENO.vuelve) return;
    for (const o of m.obras) if (hecha(o) && (o.clase === 'rancho' || o.clase === 'enramada')) o.estado = Math.max(DESGASTE.minimo, o.estado - DUENO.rompe);
    m.visita = { tipo: 'dueno', pos: puerta(casa), estado: 'espera', pide: DUENO.pide };
    t.negada = false;
    t.visto = m.minuto;
    cartel(m, 'Volvió el del papel, con gente, y te rompieron el techo.');
  } else if (m.minuto - t.visto >= DUENO.aparece) {
    m.visita = { tipo: 'dueno', pos: lejos(m, casa), estado: 'viene', pide: DUENO.pide };
    t.visto = m.minuto;
    cartel(m, 'Viene llegando un hombre con un papel en la mano.');
  }
}

const rutas = new WeakMap<Mundo, Ruta>();
export function moverVisita(m: Mundo, dt: number): void {
  const v = m.visita;
  const casa = v && rancho(m);
  if (!v || !casa || v.estado === 'espera') return;
  let ruta = rutas.get(m);
  if (!ruta) rutas.set(m, (ruta = rutaVacia()));
  const meta = v.estado === 'viene' ? puerta(casa) : lejos(m, casa);
  andarHacia(v.pos, meta, 34, dt, ruta, choque(m));
  if (dist(v.pos, meta) > 10) return;
  if (v.estado === 'viene') v.estado = 'espera';
  else m.visita = null;
  rutas.delete(m);
}

export function accionVisita(m: Mundo): AccionPosible | null {
  const v = m.visita;
  return v && v.estado !== 'seVa' && dist(v.pos, m.jugador.pos) <= RADIO.hablar ? { tipo: 'verVisita' } : null;
}

export function responder(m: Mundo, que: 'pagar' | 'hablar' | 'negarse'): boolean {
  const v = m.visita;
  if (!v || v.estado === 'seVa' || dist(v.pos, m.jugador.pos) > RADIO.trato) return false;
  const arreglar = (texto: string): boolean => {
    m.tierra.arreglada = true;
    m.tierra.negada = false;
    m.tierra.visto = m.minuto;
    v.estado = 'seVa';
    cartel(m, texto);
    return true;
  };
  if (que === 'pagar') {
    if (m.jugador.plata < v.pide) { cartel(m, 'No te alcanza la plata.'); return false; }
    m.jugador.plata -= v.pide;
    return arreglar(turna(m, 'papel', ['«Con esto, yo acá no vi ningún rancho.»', '«¿Rancho? Yo lo único que vi fue pasto. Buenas tardes.»']));
  }
  if (que === 'hablar') {
    const trato = QUIENES.reduce((s, q) => s + m.trato[q], 0) / QUIENES.length;
    if (azar(m) < Math.max(0.1, Math.min(0.9, 0.45 + m.fama / 200 + trato / 100 + labia(m)))) return arreglar(turna(m, 'papel', ['«Me hablaron bien de usted. Quédese, nomás.»', '«Tengo tres que dicen que es buena gente. A mí nadie me defiende así. Quédese.»']));
    negar(m, turna(m, 'papel', ['«Las palabras no pagan la tierra. Ya volveré.»', '«Habla bien. El juez también habla bien, y cobra. Hasta pronto.»']));
    return true;
  }
  if (que !== 'negarse') return false;
  negar(m, turna(m, 'papel', ['«Como quiera. Vuelvo, y no vuelvo solo.»', '«Mire bien el techo. Lo digo para que se acuerde.»']));
  return true;
}

export function validarVisita(dato: unknown, m: Mundo): void {
  const t = propio(dato, 'tierra');
  m.tierra = { visto: num(propio(t, 'visto'), 0, m.minuto, 0), arreglada: bool(propio(t, 'arreglada')), negada: bool(propio(t, 'negada')) };
  const v = propio(dato, 'visita');
  const leido = coordenada(propio(v, 'pos'));
  const pos = leido && choque(m)(leido.x, leido.y) ? leido : null;
  m.visita = propio(v, 'tipo') === 'dueno' && pos
    ? { tipo: 'dueno', pos, estado: uno(propio(v, 'estado'), ['viene', 'espera', 'seVa'] as const, 'espera'), pide: entero(propio(v, 'pide'), 0, TOPES.plata, DUENO.pide) }
    : null;
}
