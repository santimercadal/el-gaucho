/** Los que se cruzan en el camino: uno por vez. Lo que dicen y ofrecen está en charla-pais.ts. */
import { CUADRO_INICIAL, elegirCuadro } from './andar.ts';
import { armaEnMano, hojaPara } from './armas-mano.ts';
import { turna } from './charla-oficios.ts';
import { MATRERO } from './numeros-armas.ts';
import { avisar, cartel, reales } from './avisos.ts';
import { dar, gastar, lugaresBolsa, tiene } from './bolsa.ts';
import { laPartidaEs } from './bandos-base.ts';
import { cuelaPapel, prender, seLoLlevan } from './cabildo.ts';
import { PARTIDA } from './numeros-cabildo.ts';
import { montado, nombreCaballo } from './caballos.ts';
import { andarHacia } from './camino.ts';
import { contar } from './carta.ts';
import { BOLICHE_COMPRA, DATO, MARCADOS, cargos, cuerpoDe, detalleDe, loQueCobra, multa, persona, precioBoliche, precioMercachifle, vistaCruce, type Origen } from './charla-pais.ts';
import { danar } from './cuerpo.ts';
import { enBatalla } from './guerra-estado.ts';
import { aprendeVos, labia, puede, regateo } from './destrezas.ts';
import { DESTREZA } from './numeros-gente.ts';
import { aRefugio, dist, enPajonal, miradaDe } from './lugares.ts';
import type { Punto, Tipo } from './mapa.ts';
import { BUSCADO, CRUCE, TOPES, TRATOS } from './numeros.ts';
import { enMapa } from './pais.ts';
import { VAN } from './numeros-seguidores.ts';
import { CONCHABO } from './numeros-sueltos.ts';
import { darConchabo } from './sueltos-conchabo.ts';
import { ayudan, trasPelea } from './seguidores.ts';
import { abierto, autoridad, sitiosCerca } from './sitios.ts';
import { cobrarVago, mirarConchabo, pedidoVago } from './sueltos-partida.ts';
import { orillaCamino, orillaHonda, pasoEn } from './terreno.ts';
import { alPararLaLeva, llevarPorLeva, pedidoLeva } from './tropa-leva.ts';
import { MINUTOS_POR_SEGUNDO, azar, fechaDe } from './tiempo.ts';
import { PELAJES, type AccionPosible, type ClaseCruce, type Cruce, type Mundo, type Pedido } from './tipos.ts';
import { choque, lugarLibre } from './vivo.ts';
import { gritoCruce } from './voces.ts';
import { cercanos } from './zonas.ts';

const NORTE = enMapa(-56, -32.8).y;
const enElPago = (p: Punto): boolean => p.x > -400 && p.y > -400 && p.x < 2448 && p.y < 1936;

type Viaje = { antes: Punto; andado: number; falta: number };
const viajes = new WeakMap<Mundo, Viaje>();

// ---------- Aparecer ----------
/** Un punto fuera de la vista, mejor sobre el camino. */
function lugarDeAparecer(m: Mundo): Punto | null {
  const { pos } = m.jugador;
  const libre = choque(m);
  let campo: Punto | null = null;
  const enCamino = orillaCamino(pos.x, pos.y) < 40;
  const giro = azar(m) * Math.PI * 2;
  for (let i = 0; i < 48; i++) {
    const a = giro + (i * Math.PI) / 24;
    const r = CRUCE.desde + 10 + (CRUCE.hasta - CRUCE.desde - 20) * azar(m);
    const p = { x: Math.round(pos.x + Math.cos(a) * r), y: Math.round(pos.y + Math.sin(a) * r) };
    if (!libre(p.x, p.y) || orillaHonda(p.x, p.y) <= 0) continue;
    if (!enCamino || orillaCamino(p.x, p.y) < 4) return p;
    campo ??= p;
  }
  return campo;
}

function clasePosible(m: Mundo): ClaseCruce {
  const { pos } = m.jugador;
  const { anio } = fechaDe(m.minuto);
  const manda = autoridad(pos, anio);
  // Después de Salsipuedes quedan pocos en los caminos, y ya no solo en el norte.
  const charruas = anio >= 1832 ? 2 : pos.y < NORTE ? 18 : 2;
  const pesos: Record<ClaseCruce, number> = {
    tropero: 18, chasque: 12, mercachifle: 16, familia: 16, matrero: 16 * (1.2 - manda), partida: 8 + 16 * manda + m.buscado / 8, charruas,
  };
  const clases = Object.keys(pesos) as ClaseCruce[];
  let t = azar(m) * clases.reduce((s, c) => s + pesos[c], 0);
  return clases.find((c) => (t -= pesos[c]) < 0) ?? 'tropero';
}

/** Pone a alguien en el camino. Devuelve null si ya hay uno o no hay lugar. */
export function hacerCruce(m: Mundo, clase: ClaseCruce = clasePosible(m), donde: Punto | null = null): Cruce | null {
  if (m.cruce) return null;
  const pos = donde ?? lugarDeAparecer(m);
  if (!pos) return null;
  const semilla = Math.floor(azar(m) * 999983);
  const variante = azar(m) < 0.5 ? 1 : 0;
  const t = azar(m);
  const origen: Origen = clase === 'charruas' ? 'charrua' : clase === 'familia' ? (variante ? 'guarani' : 'canario')
    : clase === 'mercachifle' && t < 0.2 ? 'portugues' : t < 0.55 ? 'criollo' : t < 0.75 ? 'africano' : t < 0.9 ? 'guarani' : 'canario';
  const p = persona(semilla, origen, clase === 'familia' && azar(m) < 0.5);
  if (clase === 'partida') Object.assign(p.aspecto, { prenda: 2, tela: 3, guarda: 1, sombrero: 1, colorSombrero: 6 });
  const d = dist(pos, m.jugador.pos) || 1;
  const pide = clase === 'tropero' ? 6 + Math.floor(azar(m) * 7) : clase === 'matrero' ? 4 + Math.floor(azar(m) * 9) : clase === 'familia' && azar(m) < 0.6 ? 2 + Math.floor(azar(m) * 4) : 0;
  const c: Cruce = {
    clase, nombre: clase === 'partida' ? `El cabo ${p.nombre.split(' ').pop()!}` : p.nombre, pos: { ...pos },
    rumbo: { x: (m.jugador.pos.x - pos.x) / d, y: (m.jugador.pos.y - pos.y) / d }, mirada: miradaDe(CUADRO_INICIAL), aspecto: p.aspecto,
    pelaje: Math.floor(azar(m) * PELAJES.length), estado: 'viene', cuantos: clase === 'chasque' || clase === 'matrero' ? 1 : 2 + Math.floor(azar(m) * 3), pide, hasta: m.minuto + 100 * MINUTOS_POR_SEGUNDO,
  };
  detalleDe(c).variante = variante;
  m.cruce = c;
  return c;
}

/** Un soldado dio la voz: la partida sale de ahí atrás tuyo. */
export function alarma(m: Mundo, desde: Punto): boolean {
  if (m.cruce && m.cruce.clase !== 'partida') m.cruce = null;
  const c = m.cruce ?? hacerCruce(m, 'partida', desde);
  if (!c || c.estado === 'persigue') return false;
  perseguir(c);
  return true;
}

/** Con el reloj, sin contar lo que se duerme: puede aparecer alguien. antes: minuto previo. */
export function correrCruces(m: Mundo, antes: number): void {
  const { pos } = m.jugador;
  let v = viajes.get(m);
  if (!v) viajes.set(m, (v = { antes: { ...pos }, andado: 0, falta: 0 }));
  const anduvo = pos.x !== v.antes.x || pos.y !== v.antes.y;
  v.antes = { x: pos.x, y: pos.y };
  if (!anduvo || m.cruce || enElPago(pos) || enBatalla(m)) return;
  const { anio } = fechaDe(m.minuto);
  if (sitiosCerca(pos.x, pos.y).some((s) => abierto(s, anio) && dist(s.pos, pos) < s.radio)) return;
  if (!v.falta) v.falta = CRUCE.cada[0]! + azar(m) * (CRUCE.cada[1]! - CRUCE.cada[0]!);
  v.andado += ((m.minuto - antes) / MINUTOS_POR_SEGUNDO) * (orillaCamino(pos.x, pos.y) < 40 ? 1 : CRUCE.campo);
  if (v.andado < v.falta || !hacerCruce(m)) return;
  v.andado = 0;
  v.falta = 0;
}

// ---------- Andar ----------
function irse(c: Cruce): void {
  c.estado = 'seVa';
  Object.assign(detalleDe(c), { t: 0, ruta: { puntos: [], destino: { x: -1e6, y: -1e6 }, espera: 0, quieto: 0 } });
}
function esperar(m: Mundo, c: Cruce): void {
  c.estado = 'espera';
  c.hasta = m.minuto + (c.clase === 'matrero' || c.clase === 'partida' ? CRUCE.paciencia : CRUCE.paciencia * 3) * MINUTOS_POR_SEGUNDO;
  detalleDe(c).t = 0;
}
function perseguir(c: Cruce): void {
  c.estado = 'persigue';
  Object.assign(detalleDe(c), { t: 0, corrido: 0, final: [] });
}
/** ¿Hay agua honda entre los dos? Por un paso no cuenta. */
function aguaEnElMedio(a: Punto, b: Punto): boolean {
  const n = Math.ceil(dist(a, b) / 6);
  for (let i = 1; i < n; i++) {
    const x = a.x + ((b.x - a.x) * i) / n;
    const y = a.y + ((b.y - a.y) * i) / n;
    if (orillaHonda(x, y) < 0 && !pasoEn(x, y)) return true;
  }
  return false;
}
const MONTE: readonly Tipo[] = ['tala', 'espinillo', 'coronilla', 'sauce', 'ceibo', 'palmera', 'ombu'];
const escondido = (m: Mundo, p: Punto): boolean => cercanos(p, 46, MONTE).filter((o) => dist(o, p) < 46).length >= 3 || (m.jugador.agachado && enPajonal(m, p));

/** Cada cuadro: lo que hace el que viene, espera, se va o persigue. */
export function moverCruce(m: Mundo, dt: number): void {
  const c = m.cruce;
  if (!c) return;
  const j = m.jugador;
  const det = detalleDe(c);
  det.t += dt;
  const d = dist(c.pos, j.pos);
  if (j.durmiendo) {
    // Dormido en el monte, sabiendo dónde, no te encuentra nadie.
    if (aRefugio(m, j.pos)) { m.cruce = null; return; }
    // Al que persiguen no lo salva la siesta.
    if (c.estado === 'persigue' || (c.clase === 'partida' && c.estado === 'espera' && (multa(m) || det.leva || det.vago))) cobrar(m, c);
    m.cruce = null;
    return;
  }
  if (c.estado !== 'persigue' && d > 1400) { m.cruce = null; return; }
  const libre = choque(m);
  const antes = { x: c.pos.x, y: c.pos.y };

  if (c.estado === 'viene') {
    andarHacia(c.pos, j.pos, CRUCE.andar, dt, det.ruta, libre);
    if (d <= CRUCE.llega && c.clase === 'matrero' && puede(m, 'respeto')) {
      cartel(m, `${c.nombre} te midió de arriba abajo, se tocó el ala y siguió de largo.`);
      irse(c);
    } else if (d <= CRUCE.llega) {
      esperar(m, c);
      const voz = gritoCruce(m, c);
      if (voz) avisar(m, { tipo: 'grito', donde: { ...c.pos }, texto: voz });
      if (c.clase === 'partida') { avisar(m, { tipo: 'grito', donde: { ...c.pos }, texto: '¡Alto ahí!' }); mirarPapeleta(m); }
      else cartel(m, c.clase === 'matrero' ? `${c.nombre} te corta el paso.` : c.clase === 'charruas' ? `${c.nombre} levanta la mano: quieren tratar.` : `${c.nombre} te saluda.`);
    } else if (m.minuto > c.hasta || d > 900) irse(c);
  } else if (c.estado === 'espera') {
    const debe = c.clase === 'partida' && !det.final.length && (multa(m) > 0 || !!det.leva || !!det.vago);
    const asalta = c.clase === 'matrero' && !det.final.length;
    if (d > 120) {
      if (debe) { perseguir(c); cartel(m, `¡Te corren los ${cuerpoDe(fechaDe(m.minuto).anio)}!`); }
      else { if (asalta) cartel(m, 'Lo dejaste atrás, puteando.'); irse(c); }
    } else if ((debe || asalta) && !det.avisado && m.minuto > c.hasta - (CRUCE.paciencia / 2) * MINUTOS_POR_SEGUNDO) {
      det.avisado = true;
      cartel(m, asalta ? turna(m, c.nombre, ['«Contestá, que no tengo todo el día.»', '«¿Te comió la lengua el gato? La bolsa, dale.»']) : turna(m, c.nombre, ['«O pagás o te lo sacamos.»', '«Callado también se paga. ¿Y?»']));
    } else if (m.minuto > c.hasta) {
      if (debe) cobrar(m, c);
      else if (asalta) pelear(m, c);
      else irse(c);
    }
  } else if (c.estado === 'seVa') {
    const lejos = d || 1;
    const meta = { x: c.pos.x + ((c.pos.x - j.pos.x) / lejos) * 90, y: c.pos.y + ((c.pos.y - j.pos.y) / lejos) * 90 };
    andarHacia(c.pos, meta, CRUCE.andar, dt, det.ruta, libre);
    if (d > 640 || det.t > 14) { m.cruce = null; return; }
  } else {
    const rapidez = det.t < CRUCE.aguante ? CRUCE.persigue : CRUCE.cansada;
    andarHacia(c.pos, j.pos, rapidez, dt, det.ruta, libre);
    det.corrido += dist(c.pos, antes);
    const ganas = puede(m, 'hacerseHumo') ? DESTREZA.humo : 1;
    const perdio = d > CRUCE.pierde * ganas || det.t > CRUCE.tope * ganas || det.corrido > CRUCE.persigue * CRUCE.tope * ganas
      || (d > 70 && (aguaEnElMedio(c.pos, j.pos) || escondido(m, j.pos)));
    if (perdio) {
      m.buscado = Math.min(100, m.buscado + BUSCADO.venta);
      cartel(m, 'Los perdiste. Van a acordarse de tu cara.');
      aprendeVos(m, 'monte', DESTREZA.sube.zafar);
      irse(c);
    } else if (dist(c.pos, j.pos) < 28) {
      det.alcanzado = true;
      det.factor = 2;
      esperar(m, c);
      cartel(m, 'Te alcanzaron.');
    }
  }
  const dir = { x: c.pos.x - antes.x, y: c.pos.y - antes.y };
  const largo = Math.hypot(dir.x, dir.y);
  if (largo > 0.01) {
    c.rumbo = { x: dir.x / largo, y: dir.y / largo };
    det.cuadro = elegirCuadro(det.cuadro, dir, dt);
  } else det.cuadro = elegirCuadro(det.cuadro, { x: 0, y: 0 }, dt);
  c.mirada = miradaDe(det.cuadro);
}

/** El botón: atender a quien se cruzó, a pie o montado. */
export function accionCruce(m: Mundo): AccionPosible | null {
  const c = m.cruce;
  return c && (c.estado === 'viene' || c.estado === 'espera') && dist(c.pos, m.jugador.pos) <= CRUCE.alcance ? { tipo: 'verCruce' } : null;
}

// ---------- Cómo termina ----------
const perder = (m: Mundo, cuanto: number): void => { m.jugador.plata = Math.max(0, m.jugador.plata - cuanto); };
const ganar = (m: Mundo, cuanto: number): void => { m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + cuanto); };
const fama = (m: Mundo, cuanto: number): void => { m.fama = Math.max(-100, Math.min(100, m.fama + cuanto)); };

/** La partida cobra: multa, cueros marcados y caballo ajeno. */
function cobrar(m: Mundo, c: Cruce): void {
  const det = detalleDe(c);
  // La leva no se arregla con la multa: te llevan.
  if (det.leva) { llevarPorLeva(m, det.leva); return; }
  if (det.vago) { cobrarVago(m, c); return; }
  const k = cargos(m);
  const debe = loQueCobra(m, det.factor);
  const alcanza = m.jugador.plata >= debe;
  const queda = alcanza ? 0 : Math.min(TOPES.plata, debe - m.jugador.plata);
  const preso = seLoLlevan(m, { alcanza, alcanzado: det.alcanzado, cueros: k.cueros, debe: queda, enemiga: laPartidaEs(m) === 'enemiga' });
  m.cabildo.multa = queda;
  perder(m, debe);
  const sinMarca = (b: { articulo: (typeof MARCADOS)[number] }): boolean => !MARCADOS.includes(b.articulo);
  m.jugador.bolsa = m.jugador.bolsa.filter(sinMarca);
  for (const q of m.caballos) q.carga = q.carga.filter(sinMarca);
  if (k.caballo) {
    const arriba = k.caballo.estado === 'montado';
    m.caballos.splice(m.caballos.indexOf(k.caballo), 1);
    if (arriba) m.jugador.pos = lugarLibre(m.jugador.pos, choque(m));
    cartel(m, `Se llevaron ${nombreCaballo(k.caballo)}${k.caballo.alforjas || k.caballo.carga.length ? ' con todo lo que llevaba' : ''}.`);
  }
  m.buscado = Math.max(0, m.buscado - (alcanza ? 60 : 30));
  det.final = [alcanza ? turna(m, c.nombre, ['«Cuentas claras. Y la próxima, con los papeles en regla.»', '«Cobrado. Seguí, y conseguite un papel que diga quién sos.»']) : turna(m, c.nombre, ['«No alcanza. Nos llevamos lo que hay y la deuda queda anotada.»', '«Con esto no cubrís. Dame lo que tengas; lo que falta, lo apunto.»'])];
  cartel(m, det.final[0]!);
  if (preso) prender(m, preso);
}

/** La partida mira la papeleta apenas te para. Una falsa que no cuela es para adentro. */
function mirarPapeleta(m: Mundo): void {
  if (laPartidaEs(m) === 'tuya') return;
  if (cuelaPapel(m, 'papeleta')) { alPararLaLeva(m); mirarConchabo(m); return; }
  m.cabildo.multa = Math.min(TOPES.plata, m.cabildo.multa + PARTIDA.falso);
  cartel(m, '«Esta firma la hizo un zapatero.» La papeleta era falsa.');
  prender(m, 'papelFalso');
}

/** Del apuro se le cae algo: los matreros andaban con trabuco. */
function dejoAlgo(m: Mundo, dice: string[]): void {
  const suerte = azar(m);
  const [articulo, cantidad, texto] = suerte < 0.55 ? ['polvora', 3, 'Se le cayó la bolsita de la pólvora.'] as const : suerte < 0.8 ? ['caronero', 1, 'Se le cayó el facón caronero.'] as const : ['trabuco', 1, 'Dejó el trabuco tirado en el pasto.'] as const;
  if (!dar(m, articulo, cantidad)) return;
  avisar(m, { tipo: 'consiguio', articulo, cantidad });
  dice.push(texto);
}

/** Corta y a la vista: nunca deja a nadie muerto. */
function pelear(m: Mundo, c: Cruce): void {
  const det = detalleDe(c);
  aprendeVos(m, 'pelea', DESTREZA.sube.asalto);
  // El trabuco solo si se lleva en la mano y cargado: el tiro se gasta igual.
  const conTiro = armaEnMano(m) === 'trabuco' && m.armas.cargado;
  if (conTiro) { m.armas.cargado = false; avisar(m, { tipo: 'disparo', desde: { ...m.jugador.pos }, hasta: { ...c.pos }, acerto: false }); }
  const hoja = hojaPara(m, false);
  const gano = azar(m) < Math.min(0.95, MATRERO[conTiro ? 'trabuco' : hoja ?? 'nada'] + VAN.asalto * ayudan(m));
  if (gano) {
    fama(m, 3);
    det.final = [conTiro ? 'El tiro le voló el sombrero. No volvió a buscarlo.' : 'Volaron dos ponchazos y un insulto. El matrero se acordó de que tenía algo que hacer en otro lado.'];
    if (azar(m) < MATRERO.deja) dejoAlgo(m, det.final);
  } else {
    const atajado = puede(m, 'ponchoAlBrazo') && tiene(m, 'facon') && m.aspecto.prenda === 0 && m.jugador.ropa.torso.donde === 'puesta';
    danar(m, Math.max(0, Math.min(CRUCE.pelea * (atajado ? DESTREZA.poncho : 1), m.jugador.cuerpo.salud - CRUCE.piso)), 'sangrado');
    perder(m, c.pide);
    avisar(m, { tipo: 'herida' });
    det.final = ['Te dio con el cabo del rebenque, te sacó lo que pedía y se fue silbando.'];
  }
  cartel(m, det.final[0]!);
  trasPelea(m, gano);
  irse(c);
}

/** null: ese pedido no es de acá. */
export function pedidoCruce(m: Mundo, p: Pedido): boolean | null {
  if (p.tipo !== 'cruce') return null;
  const c = m.cruce;
  const j = m.jugador;
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (!c || j.durmiendo || c.estado === 'seVa' || c.estado === 'persigue') return false;
  if (dist(c.pos, j.pos) > CRUCE.alcance) return no('Quedó lejos para conversar.');
  // Solo vale lo que el panel ofrece en este momento.
  if (!vistaCruce(m)?.opciones.some((o) => o.que === p.que && o.articulo === p.articulo)) return false;
  if (c.estado === 'viene') {
    esperar(m, c);
    if (c.clase === 'partida') mirarPapeleta(m);
    if (m.cruce !== c) return true;
  }
  const det = detalleDe(c);
  const saber = (): void => {
    const nuevos = contar(m, c.pos);
    if (nuevos.length) cartel(m, `Anotaste en la carta: ${nuevos.slice(0, 4).join(', ')}.`);
  };
  if (p.que === 'seguir') {
    if (c.clase === 'matrero' && !det.final.length) cartel(m, 'Picaste y lo dejaste atrás, puteando.');
    irse(c);
    return true;
  }
  switch (c.clase) {
    case 'tropero':
      if (p.que === 'hablar') { det.hablado = true; saber(); return true; }
      {
        const arriba = montado(m);
        if (arriba) arriba.fondo = Math.max(0, arriba.fondo - 25);
        else { j.cuerpo.comida = Math.max(1, j.cuerpo.comida - 10); j.cuerpo.agua = Math.max(1, j.cuerpo.agua - 10); }
        const paga = arriba ? c.pide : Math.ceil(c.pide / 2);
        ganar(m, paga);
        fama(m, 2);
        darConchabo(m, CONCHABO.tropa, c.nombre);
        det.final = [`Juntaron la tropa entre gritos. «Tomá tus ${reales(paga)}, que te los ganaste.»`];
        return true;
      }
    case 'chasque':
      det.hablado = true;
      return true;
    case 'mercachifle': {
      const a = p.articulo!;
      if (BOLICHE_COMPRA[a]) {
        const i = j.bolsa.findIndex((b) => b.articulo === a);
        if (i < 0) return false;
        ganar(m, precioBoliche(a, j.bolsa[i]!.calidad, regateo(m).cobra));
        gastar(m, i);
        return true;
      }
      const precio = precioMercachifle(m, a);
      if (j.plata < precio) return no('No te alcanza la plata.');
      if (!dar(m, a, 1)) return no('No entra más en la bolsa.');
      perder(m, precio);
      avisar(m, { tipo: 'consiguio', articulo: a, cantidad: 1 });
      return true;
    }
    case 'familia':
      if (p.que === 'hablar') {
        det.hablado = true;
        saber();
        if (dar(m, 'galleta', 2)) avisar(m, { tipo: 'consiguio', articulo: 'galleta', cantidad: 2 });
        return true;
      }
      if (p.que === 'negarse') { det.final = [turna(m, c.nombre, ['«Está bien. Nadie está obligado.» Siguen despacio.', '«No es nada. Ya venimos acostumbrados.» Uno de los chicos se queda mirándote.'])]; return true; }
      if (p.que === 'pagar') {
        if (j.plata < c.pide) return no('No te alcanza la plata.');
        perder(m, c.pide);
      } else gastar(m, j.bolsa.findIndex((b) => b.articulo === 'galleta'));
      fama(m, 4);
      det.final = [turna(m, c.nombre, ['«Dios te lo pague, porque nosotros no vamos a poder.»', '«Gracias. El más chico va a preguntar tu nombre. Decímelo.»'])];
      return true;
    case 'matrero':
      if (p.que === 'negarse') { pelear(m, c); return true; }
      perder(m, c.pide);
      det.final = [j.plata > 0 ? turna(m, c.nombre, ['«Un gusto. Volvé cuando quieras.»', '«Así da gusto. Sin gritos y sin sangre.»']) : turna(m, c.nombre, ['«¿Esto es todo? Me das lástima. Andá.»', '«Con esto no como ni yo. Andate antes que te dé algo.»'])];
      return true;
    case 'charruas':
      if (p.que === 'hablar') { det.hablado = true; saber(); return true; }
      if (p.articulo === 'damajuana') {
        const i = j.bolsa.findIndex((b) => b.articulo === 'damajuana');
        if (i < 0) return false;
        if (j.bolsa.length + 2 > lugaresBolsa(m)) return no('No entra más en la bolsa.');
        gastar(m, i);
        dar(m, 'yuyos', 3);
        dar(m, 'lazo', 1);
        avisar(m, { tipo: 'consiguio', articulo: 'lazo', cantidad: 1 });
        return true;
      }
      if (!dar(m, 'lazo', 1)) return no('No entra más en la bolsa.');
      perder(m, TRATOS.toldos.venta.lazo);
      avisar(m, { tipo: 'consiguio', articulo: 'lazo', cantidad: 1 });
      return true;
    case 'partida': {
      if (det.leva) return pedidoLeva(m, c, p.que, perseguir);
      if (det.vago) return pedidoVago(m, c, p.que, perseguir);
      const debe = multa(m);
      if (!debe) {
        if (p.que === 'hablar') { det.hablado = true; saber(); return true; }
        ganar(m, 5);
        m.sabidos.push(DATO);
        if (m.sabidos.length > TOPES.sabidos) m.sabidos.shift();
        m.buscado = Math.max(0, m.buscado - 10);
        det.final = ['Les señalaste un rumbo. Anotan, pagan y no dan las gracias. Eso se va a saber.'];
        return true;
      }
      if (p.que === 'pagar') { cobrar(m, c); return true; }
      if (p.que === 'negarse') {
        perseguir(c);
        cartel(m, `¡Te corren los ${cuerpoDe(fechaDe(m.minuto).anio)}!`);
        return true;
      }
      det.hablado = true;
      det.factor = azar(m) < 0.35 + m.fama / 250 + labia(m) ? 0.5 : 2;
      cartel(m, det.factor < 1 ? turna(m, c.nombre, ['«Bueno. Por ser vos, la mitad.»', '«Me hiciste reír, que hacía días. Dejá la mitad.»']) : turna(m, c.nombre, ['«¿Y además charlatán? Entonces, el doble.»', '«Cada palabra te sale más cara. Van el doble.»']));
      return true;
    }
  }
}
