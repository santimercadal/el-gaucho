/** El botón de acción: qué haría ahora, y hacerlo. */
import { accionCerca } from './alambre.ts';
import { accionCabildo } from './cabildo.ts';
import { accionAlRancho } from './anos.ts';
import { accionCampana, gestar } from './campana.ts';
import { accionCiudad, tocarChanga } from './ciudad.ts';
import { cartel } from './avisos.ts';
import { agregar, lugaresBolsa, pasada, tiene, tieneCuchillo } from './bolsa.ts';
import { accionBagual, accionDoma, accionEnlazado, accionMontar, accionSoltar, alcanceLazo, montado, tirarLazo, tocarCaballo } from './caballos.ts';
import { accionCargar } from './armas.ts';
import { accionCaza, cazar, conOvejaAjena } from './caza.ts';
import { accionCruce } from './cruces.ts';
import { accionFaena, faenar } from './faenas.ts';
import { accionFamilia } from './familia.ts';
import { franjaLazo } from './destrezas.ts';
import { accionGente } from './gente.ts';
import { asustar, carnear, enlazar, tirando } from './ganado.ts';
import { CARNEADA } from './mapa.ts';
import { aRefugio, cercaDeFogon, bajoTecho, dist, hayAgua } from './lugares.ts';
import { COMIDA, DORMIR, ENTIERRO, FAENA, LAZO, RADIO, VINO } from './numeros.ts';
import { sepultar } from './muertos.ts';
import { accionJuntar, accionMonte, accionObra, trabajarOficio } from './oficio.ts';
import { accionPago, tocarPago, trabajarPago } from './pago.ts';
import { accionMesa, accionPulperia } from './pulperia.ts';
import { accionYuyo, juntarYuyo } from './salud.ts';
import { fecha } from './tiempo.ts';
import type { AccionPosible, Mundo, Orden, Tarea, Tumba, Vaca } from './tipos.ts';
import { accionSeguidores } from './seguidores.ts';
import { ayudar } from './vecinos.ts';
import { matar } from './viboras.ts';

type Gesto = { apretaba: boolean; apunta: { vaca: number; caballo: number; t: number } | null; sosten: { tipo: 'carnear'; vaca: number } | { tipo: 'ayudar' } | { tipo: 'enterrar'; tumba: number; t: number } | { tipo: 'trabajar'; tarea: Tarea; id: number } | null; sujeta: boolean };
const gestos = new WeakMap<Mundo, Gesto>();
export function gesto(m: Mundo): Gesto {
  let g = gestos.get(m);
  if (!g) gestos.set(m, (g = { apretaba: false, apunta: null, sosten: null, sujeta: false }));
  return g;
}
export function soltarGestos(m: Mundo): void { gestos.delete(m); }

/** 0 a 1 y vuelta. */
const punteria = (t: number): number => { const f = (t / LAZO.periodo) % 2; return f < 1 ? f : 2 - f; };
const masCerca = <T extends { pos: { x: number; y: number } }>(lista: T[], m: Mundo, radio: number): T | undefined => {
  let mejor: T | undefined;
  let d = radio;
  for (const q of lista) {
    const e = dist(q.pos, m.jugador.pos);
    if (e <= d) { mejor = q; d = e; }
  }
  return mejor;
};
const faenable = (v: Vaca): boolean => v.estado === 'enlazada' || (v.estado === 'muerta' && v.faena < 1);
const asable = (m: Mundo): boolean => m.jugador.bolsa.some((b) => b.articulo === 'carneCruda' && !pasada(b, m.minuto));

const vacaATiro = (m: Mundo): AccionPosible | null => {
  if (!tiene(m, 'lazo') || m.vacas.some((v) => v.estado === 'enlazada') || m.caballos.some((c) => c.estado === 'enlazado')) return null;
  const vaca = masCerca(m.vacas.filter((v) => v.estado === 'suelta'), m, alcanceLazo(m));
  return vaca ? { tipo: 'enlazar', vaca: vaca.id, punteria: 0 } : null;
};
/** Arriba del caballo se saluda y se enlaza; para lo demás hay que bajarse. */
function accionMontado(m: Mundo): AccionPosible {
  return accionCruce(m) ?? accionCaza(m) ?? accionBagual(m) ?? vacaATiro(m) ?? accionCerca(m) ?? accionCargar(m) ?? { tipo: 'bajarse' };
}

export function accionPosible(m: Mundo): AccionPosible | null {
  if (m.muerte || m.jugador.durmiendo) return null;
  const { jugador: j } = m;
  const g = gesto(m);
  const doma = accionDoma(m);
  if (doma) return doma;
  if (g.apunta) return g.apunta.caballo ? { tipo: 'enlazarCaballo', caballo: g.apunta.caballo, punteria: punteria(g.apunta.t) } : { tipo: 'enlazar', vaca: g.apunta.vaca, punteria: punteria(g.apunta.t) };
  // La trilla se hace a caballo: la faena mira antes que el estribo.
  const enCampana = accionCampana(m);
  if (enCampana) return enCampana;
  const enFaena = accionFaena(m);
  if (enFaena) return enFaena;
  if (montado(m)) return accionMontado(m);

  const vibora = masCerca(m.viboras.filter((v) => v.estado !== 'muerta'), m, RADIO.vibora);
  if (vibora && tieneCuchillo(m)) return { tipo: 'matarVibora', vibora: vibora.id };
  const delPago = accionPulperia(m) ?? accionPago(m);
  if (delPago?.tipo === 'trabajar' && delPago.tarea === 'marcar') return delPago;
  const res = tieneCuchillo(m) ? masCerca(m.vacas.filter(faenable), m, RADIO.carnear) : undefined;
  if (res) return { tipo: 'carnear', vaca: res.id, avance: res.faena };
  const caza = accionCaza(m);
  if (caza) return caza;
  const enlazada = m.vacas.find((v) => v.estado === 'enlazada');
  if (enlazada && tirando(enlazada)) return { tipo: 'sujetar', vaca: enlazada.id };
  const alLazo = accionEnlazado(m);
  if (alLazo) return alLazo;

  const junto = (t: Tumba): boolean => dist(t.pos, j.pos) <= RADIO.tumba;
  const conAlgo = (t: Tumba): boolean => t.plata > 0 || t.bolsa.length > 0;
  // El cuerpo a la intemperie va antes que casi todo. 'recoger' solo avisa que hay algo: lo saca el panel.
  const tumba = m.tumbas.findIndex((t) => junto(t) && !t.enterrada && conAlgo(t));
  if (tumba >= 0) return { tipo: 'recoger', tumba };
  const cuerpo = m.tumbas.findIndex((t) => junto(t) && !t.enterrada);
  if (cuerpo >= 0) return { tipo: 'enterrar', tumba: cuerpo, avance: g.sosten?.tipo === 'enterrar' && g.sosten.tumba === cuerpo ? g.sosten.t / ENTIERRO.segundos : 0 };
  if (m.carneada.activa && !m.carneada.ayudaste && dist(CARNEADA, j.pos) <= RADIO.ayudar) return { tipo: 'ayudar', avance: m.carneada.avance };
  if (delPago) return delPago;
  const urbana = accionCiudad(m) ?? accionCabildo(m);
  if (urbana) return urbana;
  const vecino = masCerca(m.vecinos.filter((v) => v.presente), m, RADIO.hablar);
  if (vecino) return { tipo: 'hablar', quien: vecino.quien };
  const mesa = accionMesa(m);
  if (mesa) return mesa;
  const gente = accionCruce(m) ?? accionFamilia(m) ?? accionGente(m);
  if (gente) return gente;
  if (j.agachado) { const ajeno = accionMontar(m); if (ajeno) return ajeno; }
  if (cercaDeFogon(m, j.pos) && asable(m)) return { tipo: 'asar' };
  const obra = accionObra(m);
  if (obra) return obra;
  const lazo = accionBagual(m) ?? vacaATiro(m);
  if (lazo) return lazo;
  const propio = accionMontar(m);
  if (propio) return propio;
  if (hayAgua(m, j.pos)) return { tipo: 'tomarAgua' };
  // Con sueño y bajo techo se duerme, aunque haya un árbol o paja a mano.
  const conSueno = j.cuerpo.sueno < DORMIR.ofrecer || fecha(m).luz < 0.5;
  if (conSueno && (bajoTecho(m, j.pos) || aRefugio(m, j.pos))) return { tipo: 'dormir' };
  const yuyo = accionYuyo(m);
  if (yuyo) return yuyo;
  const monte = accionMonte(m);
  if (monte) return monte;
  if (conSueno && cercaDeFogon(m, j.pos)) return { tipo: 'dormir' };
  // Una tumba ya cerrada no le saca el lugar a nada de lo de arriba.
  const cerrada = m.tumbas.findIndex((t) => junto(t) && t.enterrada && conAlgo(t));
  if (cerrada >= 0) return { tipo: 'recoger', tumba: cerrada };
  if (enlazada) return { tipo: 'soltar', vaca: enlazada.id };
  return accionSoltar(m) ?? accionCerca(m) ?? accionSeguidores(m) ?? accionCargar(m) ?? accionAlRancho(m) ?? accionJuntar(m);
}

/** Devuelve true mientras las manos están ocupadas y no se puede andar. */
export function actuar(m: Mundo, orden: Orden, dt: number): boolean {
  const g = gesto(m);
  const apretando = orden.accion === true;
  const nueva = apretando && !g.apretaba;
  g.apretaba = apretando;
  g.sujeta = false;

  if (g.apunta) {
    if (apretando) { g.apunta.t += dt; return false; }
    const p = punteria(g.apunta.t);
    const { caballo, vaca: id } = g.apunta;
    g.apunta = null;
    if (caballo) { tirarLazo(m, caballo, p); return false; }
    const vaca = m.vacas.find((v) => v.id === id);
    if (vaca?.estado !== 'suelta') return false;
    const mareo = m.jugador.males.borracho === undefined ? 0 : VINO.franja;
    const [desde, hasta] = franjaLazo(m);
    if (p >= desde + mareo && p <= hasta - mareo && dist(vaca.pos, m.jugador.pos) <= LAZO.largo * (montado(m) ? 0.95 : 0.7)) enlazar(m, vaca);
    else { asustar(vaca); cartel(m, 'Erraste el tiro y la vaca disparó.'); }
    return false;
  }

  const posible = accionPosible(m);
  if (g.sosten) {
    const s = g.sosten;
    const sigue = apretando && posible?.tipo === s.tipo
      && (s.tipo !== 'carnear' || (posible as { vaca: number }).vaca === s.vaca)
      && (s.tipo !== 'enterrar' || (posible as { tumba: number }).tumba === s.tumba)
      && (s.tipo !== 'trabajar' || (posible.tipo === 'trabajar' && posible.tarea === s.tarea && posible.id === s.id));
    if (!sigue) {
      if (s.tipo === 'carnear') {
        const v = m.vacas.find((q) => q.id === s.vaca);
        if (v?.estado === 'muerta') { v.cortes = Math.min(99, v.cortes + 1); if (v.cortes === 2) cartel(m, 'Tanto cortar y parar arruina el cuero.'); }
      }
      g.sosten = null;
    }
  }
  // La faena recibe todo, también el botón suelto y el rumbo.
  if (posible?.tipo === 'faena') return faenar(m, orden, nueva, dt);
  if (posible?.tipo === 'gesta') return gestar(m, posible, orden, nueva, dt);
  if (!apretando || !posible) return false;
  if (posible.tipo === 'cazar') return cazar(m, posible, nueva, dt);

  if (posible.tipo === 'sujetar' || posible.tipo === 'sujetarCaballo') { g.sujeta = true; return true; }
  if (nueva) {
    switch (posible.tipo) {
      case 'enlazar': g.apunta = { vaca: posible.vaca, caballo: 0, t: 0 }; break;
      case 'enlazarCaballo': g.apunta = { vaca: 0, caballo: posible.caballo, t: 0 }; break;
      case 'montar': case 'bajarse': case 'soltarCaballo': case 'jineteada': tocarCaballo(m, posible); break;
      case 'carnear': g.sosten = { tipo: 'carnear', vaca: posible.vaca }; break;
      case 'ayudar': g.sosten = { tipo: 'ayudar' }; break;
      case 'enterrar': g.sosten = { tipo: 'enterrar', tumba: posible.tumba, t: 0 }; break;
      case 'soltar': { const v = m.vacas.find((q) => q.id === posible.vaca)!; v.estado = 'suelta'; cartel(m, 'La soltaste.'); break; }
      case 'matarVibora': matar(m, m.viboras.find((v) => v.id === posible.vibora)!); break;
      case 'asar': asar(m); break;
      case 'tomarAgua':
        m.jugador.cuerpo.agua = Math.min(100, m.jugador.cuerpo.agua + COMIDA.beber);
        if (tiene(m, 'chifle')) m.jugador.chifle = COMIDA.sorbos;
        cartel(m, tiene(m, 'chifle') ? 'Tomaste y llenaste el chifle.' : 'Tomaste agua.');
        break;
      case 'dormir': m.jugador.durmiendo = true; cartel(m, 'A dormir.'); break;
      case 'trabajar': g.sosten = { tipo: 'trabajar', tarea: posible.tarea, id: posible.id }; break;
      case 'juntar': juntarYuyo(m, posible); break;
      case 'changa': tocarChanga(m); break;
      case 'compas': case 'canasto': case 'convidarPerro': tocarPago(m, posible); break;
      // Los paneles los abre la escena.
      default: break;
    }
  }

  if (g.sosten?.tipo === 'carnear') {
    const id = g.sosten.vaca;
    const v = m.vacas.find((q) => q.id === id)!;
    if (v.estado === 'enlazada') { v.estado = 'muerta'; v.desde = m.minuto; v.paso = 0; }
    v.faena = Math.min(1, v.faena + dt / FAENA.segundos);
    if (v.faena >= 1) { g.sosten = null; carnear(m, v); }
    return true;
  }
  if (g.sosten?.tipo === 'enterrar') {
    g.sosten.t += dt;
    if (g.sosten.t >= ENTIERRO.segundos - 1e-6) {
      sepultar(m, m.tumbas[g.sosten.tumba]!);
      g.sosten = null;
    }
    return true;
  }
  if (g.sosten?.tipo === 'trabajar') {
    if (posible.tipo === 'trabajar') {
      // Mientras se marca, la vaca está bien sujeta.
      g.sujeta = posible.tarea === 'marcar';
      const hacer = posible.tarea === 'marcar' || posible.tarea === 'cavarLuz' ? trabajarPago : trabajarOficio;
      if (hacer(m, posible, dt)) g.sosten = null;
    }
    return true;
  }
  if (g.sosten?.tipo === 'ayudar') {
    ayudar(m, dt);
    if (m.carneada.ayudaste) g.sosten = null;
    return true;
  }
  return false;
}

function asar(m: Mundo): void {
  const bolsa = m.jugador.bolsa;
  for (let i = bolsa.length - 1; i >= 0; i--) {
    const b = bolsa[i]!;
    if (b.articulo !== 'carneCruda' || pasada(b, m.minuto)) continue;
    bolsa.splice(i, 1);
    agregar(bolsa, { ...b, articulo: 'carneAsada' }, lugaresBolsa(m));
  }
  cartel(m, 'Asaste la carne.');
}

/** Con una vaca ajena encima: lazo o cuchillo. */
export function robando(m: Mundo): boolean {
  const s = gesto(m).sosten;
  return conOvejaAjena(m) || m.vacas.some((v) => v.conDueno && !v.mia && (v.estado === 'enlazada' || (s?.tipo === 'carnear' && s.vaca === v.id)));
}
