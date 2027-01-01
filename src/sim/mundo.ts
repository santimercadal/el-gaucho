/** La simulación: crear la partida, avanzarla y heredarla. Sin Phaser, sin reloj y con el azar de la semilla. */
import type { Aspecto } from '../arte/personaje.ts';
import { accionPosible, actuar, gesto, robando, soltarGestos } from './acciones.ts';
import { CUADRO_INICIAL, PASO_MAXIMO, elegirCuadro, mover, type Cuadro } from './andar.ts';
import { saltaron } from './anos.ts';
import { LLEGA, asentar, candidatos, recordar } from './anos-salto.ts';
import { corriendo, respirar } from './aguante.ts';
import { armasNuevas, correrArmas } from './armas.ts';
import { avisosDe, cartel } from './avisos.ts';
import { acomodar, agregar, dar, peso } from './bolsa.ts';
import { cupo, prepararCaminos } from './camino.ts';
import { cambiarClima } from './clima.ts';
import { envejecerCuerpo } from './cuerpo.ts';
import { pideGalope, sinCreciente } from './caballos.ts';
import { DE_LEJOS, moverGanado, vacasNuevas } from './ganado.ts';
import { bajoTecho, dist, miradaDe } from './lugares.ts';
import { LUGARES_CUERPO } from './guardado.ts';
import { CASAS, INICIO, adentroDe, type Punto } from './mapa.ts';
import { SALTO } from './numeros-anos.ts';
import { correrMate, mateNuevo, moverMate } from './mate.ts';
import { AGUANTE, BUSCADO, CARNEADAS, CLIMA, COMIDA, DORMIR, ENTIERRO, HERENCIA, MATE, MINGA, MONTON, MUDANZA, NECESIDAD, PASOS, PEON, TOPES } from './numeros.ts';
import { correrFaenas, faenasNuevas, heredarFaenas, moverFaenas } from './faenas.ts';
import { correrFamilia, familiaNueva, heredarFamilia, moverFamilia, quienSigue } from './familia.ts';
import { correrOficio, heredarOficio, moverOficio, oficioNuevo } from './oficio.ts';
import { correrPago, heredarPago, moverPago, pagoNuevo, torcer } from './pago.ts';
import { moverPeones, peonesNuevos } from './peones.ts';
import { correrPulperia, heredarPulperia, moverPulperia, pulperiaNueva, trasPulperia } from './pulperia.ts';
import { lastreGuerra } from './guerra.ts';
import { bandosNuevo, correrBandos, heredarBandos, moverBandos, trasBandos } from './bandos.ts';
import { campanaNueva, correrCampana, heredarCampana, moverCampana, trasCampana } from './campana.ts';
import { heredarTropa } from './tropa.ts';
import { cabildoNuevo, correrCabildo, heredarCabildo, moverCabildo, trasCabildo } from './cabildo.ts';
import { ciudadNuevo, correrCiudad, heredarCiudad, lastreCiudad, moverCiudad, trasCiudad } from './ciudad.ts';
import { mojarYSecar } from './ropa.ts';
import { correrSeguidores, heredarSeguidores, moverSeguidores, seguidoresNuevos, trasSeguidores, tuGente } from './seguidores.ts';
import { correrSalud, dejarPasar, heredarSalud, moverSalud, saludNueva } from './salud.ts';
import { MINUTOS_DIA, MINUTOS_POR_SEGUNDO, fecha, mesDe } from './tiempo.ts';
import { hacerPedido, precios } from './trato.ts';
import { PRENDAS_CUERPO, type Articulo, type Aviso, type EstadoPrenda, type Jugador, type Mundo, type Orden, type Pedido, type PrendaCuerpo, type Sucesor, type Vida } from './tipos.ts';
import { atender, empezarCarneada, terminarCarneada, vecinosNuevos } from './vecinos.ts';
import { moverViboras, sembrarViboras } from './viboras.ts';
import { cabalgar, correrViaje, heredarViaje, montado, moverViaje, prepararMapa, viajeNuevo } from './viaje.ts';
import { cambioTodo, choque, choqueVaca, elHogar, lugarLibre } from './vivo.ts';
import { anioDelMapa } from './zonas.ts';

export { accionPosible, avisosDe, fecha, precios };
export { mojado } from './ropa.ts';
export { pasada, peso } from './bolsa.ts';

const prenda = (donde: EstadoPrenda['donde']): EstadoPrenda => ({ donde, agua: 0, lugar: null });

function jugadorNuevo(aspecto: Aspecto): Jugador {
  const ropa = Object.fromEntries(PRENDAS_CUERPO.map((p) => [p, prenda(p === 'sombrero' && aspecto.sombrero === 0 ? 'perdida' : 'puesta')])) as Record<PrendaCuerpo, EstadoPrenda>;
  return {
    pos: { x: INICIO.x, y: INICIO.y }, mirada: miradaDe(), agachado: false, durmiendo: false, corre: false, aire: 100,
    cuerpo: { salud: 100, comida: 100, agua: 100, sueno: 100, calor: 100 }, males: {}, ropa,
    bolsa: [], plata: 0, chifle: COMIDA.sorbos, maleta: false,
  };
}

const vidaNueva = (nacio: number): Vida => ({ cueros: 0, vacas: 0, ayudas: 0, viboras: 0, nacio, arboles: 0, obras: 0, vendimias: 0, robos: 0, bailes: 0 });

function equipar(m: Mundo): void {
  for (const a of ['facon', 'lazo', 'chifle', 'galleta'] as const) dar(m, a, 1);
}

export function crearMundo(semilla: number, nombre: string, aspecto: Aspecto): Mundo {
  const m: Mundo = {
    semilla: semilla >>> 0, minuto: 7 * 60, clima: 'despejado', nombre, aspecto: { ...aspecto },
    jugador: jugadorNuevo(aspecto), vacas: vacasNuevas(), peones: peonesNuevos(), viboras: [], vecinos: vecinosNuevos(), tumbas: [],
    buscado: 0, fama: 0, sabidos: [], carneada: { activa: false, avance: 0, ayudaste: false },
    vida: vidaNueva(7 * 60), muerte: null, ...oficioNuevo(), ...pagoNuevo(), ...viajeNuevo(),
    ...saludNueva(), ...faenasNuevas(), ...familiaNueva(), ...pulperiaNueva(), ...seguidoresNuevos(),
    ...ciudadNuevo(), ...cabildoNuevo(), ...bandosNuevo(), ...campanaNueva(), ...mateNuevo(), ...armasNuevas(),
  };
  anioDelMapa(fecha(m).anio, mesDe(m.minuto));
  prepararCaminos();
  equipar(m);
  sembrarViboras(m);
  atender(m);
  return m;
}

/** Lo que aguanta dos años a la intemperie. La comida ya no existe y los cueros y yuyos se arruinan. */
const PERDURA: readonly Articulo[] = ['facon', 'lazo', 'chifle', 'mate', 'caldera', 'caronero', 'sable', 'trabuco', 'maleta', 'alforjas'];

/**
 * Pasan dos años y sigue otra persona en el mismo pago. De quien murió queda la cruz, si había gente
 * que lo enterrara, o el cuerpo donde cayó; las dos cosas guardan lo que no se echó a perder.
 */
export function heredar(m: Mundo, nombre: string, aspecto: Aspecto, quien: Sucesor = 'nadie'): void {
  if (!m.muerte) return;
  // Antes de tocar nada: quién era, para el árbol, y si quien se eligió puede seguir.
  const sigue = quienSigue(m, quien);
  const j = m.jugador;
  // Se decide con el mundo tal como quedó al morir. La curandera siempre está en su rancho.
  const enterrada = [...m.peones, ...m.gente, ...tuGente(m), ...m.vecinos.filter((v) => v.presente)].some((q) => q.pos && dist(q.pos, j.pos) < ENTIERRO.cerca) || bajoTecho(m, j.pos);
  // A nadie se lo entierra en el piso de una casa: la fosa va afuera, al costado.
  const casa = [...CASAS, ...m.obras.filter((o) => o.clase === 'rancho').map((o) => o.pos)].find((c) => adentroDe(c, j.pos));
  const pos = enterrada && casa ? lugarLibre({ x: casa.x + 76, y: casa.y - 6 }, choque(m)) : { x: j.pos.x, y: j.pos.y };
  const cuerpo = j.bolsa.filter((b) => PERDURA.includes(b.articulo)).map((b) => ({ ...b }));
  // La maleta que llevaba puesta queda con el cuerpo, como cualquier otra cosa.
  if (j.maleta) agregar(cuerpo, { articulo: 'maleta', cantidad: 1, nacio: Math.floor(m.minuto), calidad: 1 }, LUGARES_CUERPO);
  acomodar(cuerpo, LUGARES_CUERPO);
  m.tumbas.push({ pos, nombre: m.nombre, minuto: m.muerte.minuto, enterrada, tela: m.aspecto.tela, bolsa: cuerpo, plata: j.plata });
  while (m.tumbas.length > (saltaron(m) ? TOPES.cruces : TOPES.tumbas)) m.tumbas.shift();
  const minuto = (Math.floor(m.minuto / MINUTOS_DIA) + HERENCIA.dias) * MINUTOS_DIA + HERENCIA.hora * 60;
  relevar(m, { nombre: sigue?.nombre ?? nombre, aspecto: sigue?.aspecto ?? aspecto, minuto, familia: !!sigue, quien: sigue?.quien ?? null, asentar: () => heredarFamilia(m, sigue), cartel: 'Pasaron dos años.' });
}

/** Los años hasta 1872, con todo lo que se llevan. Llega ya aceptado por pedidoAnos. */
function saltarAnos(m: Mundo, clave: string): void {
  const c = candidatos(m).find((q) => q.clave === clave);
  if (!c) return;
  const antes = recordar(m);
  // Los animales no viven tanto: quedan unas pocas vacas, hijas de las tuyas.
  m.caballos = [];
  m.companeros = [];
  m.perro = pagoNuevo().perro;
  m.deudas = [];
  m.cabildo.conocidos = [];
  let quedan = SALTO.vacas;
  m.vacas = m.vacas.filter((v) => !v.mia || quedan-- > 0);
  for (const o of m.obras) if (o.clase === 'noque') o.cueros = [];
  relevar(m, { nombre: c.nombre, aspecto: c.aspecto, minuto: LLEGA, familia: true, quien: null, cartel: '', asentar: () => {
    // La gente nueva se busca en el país como es ahora.
    anioDelMapa(SALTO.anio);
    cambioTodo(m);
    // De los bandos y la tropa de antes no queda ni el vale.
    heredarBandos(m, false);
    heredarTropa(m, false);
    asentar(m, c, antes);
    // La puerta queda despejada: ahí está el banco.
    const casa = antes.lugar;
    for (const v of m.vacas) if (v.estado === 'suelta' && Math.hypot(v.pos.x - casa.x, v.pos.y - casa.y) < 110) {
      v.pos = lugarLibre({ x: casa.x + (v.pos.x < casa.x ? -170 : 170), y: v.pos.y + 40 }, choqueVaca(m));
      v.casa = { ...v.pos };
    }
  } });
}

type Relevo = { nombre: string; aspecto: Aspecto; /** Cuándo se despierta. */ minuto: number; /** Sigue alguien de la casa. */ familia: boolean; quien: Sucesor | null; /** Lo último: qué fue de la gente y quién es quien sigue. */ asentar: () => void; cartel: string };
/** Empieza otra vida en el mismo mundo: lo comparten la herencia de dos años y el salto a 1872. El orden importa: gasta el azar de la partida. */
function relevar(m: Mundo, r: Relevo): void {
  m.nombre = r.nombre;
  m.aspecto = { ...r.aspecto };
  m.jugador = jugadorNuevo(m.aspecto);
  equipar(m);
  m.muerte = null;
  m.buscado = 0;
  m.fama = 0;
  m.sabidos = [];
  m.minuto = r.minuto;
  m.clima = 'despejado';
  m.carneada = { activa: false, avance: 0, ayudaste: false };
  // Las tuyas siguen en el pago; las demás se repusieron.
  m.vacas = vacasNuevas().map((v) => { const antes = m.vacas.find((q) => q.id === v.id); return antes?.mia && antes.estado !== 'osamenta' && antes.estado !== 'muerta' ? { ...antes, estado: 'suelta' as const, paso: 0 as const } : v; })
    .concat(m.vacas.filter((v) => v.id >= DE_LEJOS && v.mia && v.estado !== 'osamenta' && v.estado !== 'muerta').map((v) => ({ ...v, estado: 'suelta' as const, paso: 0 as const })));
  m.peones = peonesNuevos();
  m.viboras = [];
  sembrarViboras(m);
  m.vida = vidaNueva(Math.floor(m.minuto));
  Object.assign(m, mateNuevo(), armasNuevas());
  heredarOficio(m);
  heredarPago(m);
  heredarViaje(m);
  heredarSalud(m);
  heredarFaenas(m);
  heredarPulperia(m, r.familia);
  heredarSeguidores(m, r.quien);
  heredarCiudad(m, r.familia);
  heredarCabildo(m, r.familia);
  heredarBandos(m, r.familia);
  heredarCampana(m, r.familia);
  // Al final: devuelve a quien sigue lo que conserva de trato, renombre y mapa.
  r.asentar();
  anioDelMapa(fecha(m).anio, mesDe(m.minuto));
  cambioTodo(m);
  soltarGestos(m);
  pasos.delete(m);
  avisosDe(m).length = 0;
  // Quien es de la familia amanece en la puerta de su rancho.
  const rancho = r.familia && elHogar(m);
  if (rancho) m.jugador.pos = lugarLibre({ x: rancho.pos.x, y: rancho.pos.y + 18 }, choque(m));
  if (r.cartel) cartel(m, r.cartel);
  atender(m);
}

/** Pedidos desde los paneles. Los avisos que generan salen en el próximo avanzar. */
export function pedir(m: Mundo, pedido: Pedido): boolean {
  const hecho = hacerPedido(m, pedido);
  // Enterrar desde el panel lleva media hora, y en esa media hora pasa todo lo demás.
  if (hecho && pedido.tipo === 'enterrar') {
    pasarMinutos(m, ENTIERRO.minutos);
  }
  // Cavar, sea para esconder o para buscar, también lleva su rato.
  if (hecho && (pedido.tipo === 'esconder' || pedido.tipo === 'cavar')) pasarMinutos(m, MONTON.cavarMinutos);
  if (hecho && pedido.tipo === 'mate' && pedido.que === 'cebar') pasarMinutos(m, MATE.minutos);
  if (hecho && pedido.tipo === 'mudarse') pasarMinutos(m, MUDANZA.minutos);
  if (hecho && pedido.tipo === 'llamarGente') pasarMinutos(m, MINGA.minutos);
  if (hecho && pedido.tipo === 'pasarEstacion') dejarPasar(m, pasarMinutos);
  if (hecho && pedido.tipo === 'campana' && pedido.de === 'anos' && pedido.que === 'saltar') { saltarAnos(m, String(pedido.dato)); return true; }
  if (hecho) { trasPulperia(m, pedido, pasarMinutos); trasSeguidores(m, pedido, pasarMinutos); trasCiudad(m, pedido, pasarMinutos); trasCabildo(m, pedido, pasarMinutos); trasBandos(m, pedido, pasarMinutos); trasCampana(m, pedido, pasarMinutos); }
  return hecho;
}

/** Corre un rato entero de una vez (un entierro, una minga). */
export function pasarMinutos(m: Mundo, minutos: number): void {
  pasarTiempo(m, minutos / MINUTOS_POR_SEGUNDO, false);
  atender(m);
}

/** Corre el reloj y lo que le pasa a quien juega durante "largo" segundos. */
function pasarTiempo(m: Mundo, largo: number, andando: boolean): void {
  const antes = m.minuto;
  m.minuto += largo * MINUTOS_POR_SEGUNDO;
  relojear(m, antes);
  m.buscado = Math.max(0, m.buscado - (BUSCADO.porDia * largo * MINUTOS_POR_SEGUNDO) / MINUTOS_DIA);
  mojarYSecar(m, largo);
  envejecerCuerpo(m, largo, andando);
  correrOficio(m, antes);
  correrPago(m, antes);
  correrViaje(m, antes);
  correrSalud(m, antes);
  correrFaenas(m, antes);
  correrFamilia(m, antes);
  correrPulperia(m, antes);
  correrSeguidores(m, antes);
  correrCiudad(m, antes);
  correrCabildo(m, antes);
  correrBandos(m, antes);
  correrCampana(m, antes);
  correrMate(m);
  correrArmas(m);
}

const pasos = new WeakMap<Mundo, Cuadro>();

/** El pie choca con las vacas, salvo la que viene enlazada y la que ya se tiene encima. */
function chocaCon(m: Mundo, desde: Punto): (x: number, y: number) => boolean {
  const pisa = (p: Punto, x: number, y: number): boolean => x + 5 > p.x - 12 && x - 5 < p.x + 12 && y > p.y - 6 && y - 5 < p.y;
  const vacas = m.vacas.filter((v) => v.estado !== 'enlazada' && v.estado !== 'osamenta' && !pisa(v.pos, desde.x, desde.y));
  const esLibre = sinCreciente(m, desde, choque(m));
  return (x, y) => esLibre(x, y) && !vacas.some((v) => pisa(v.pos, x, y));
}

function velocidad(m: Mundo): number {
  const c = m.jugador.cuerpo;
  let v = 1;
  if (Math.min(c.comida, c.agua, c.sueno, c.calor, c.salud) < NECESIDAD.aviso) v *= PASOS.flojo;
  if (m.jugador.agachado) v *= PASOS.agachado;
  v *= lastreCiudad(m) * lastreGuerra(m);
  v *= Math.max(PASOS.minimo, 1 - Math.max(0, peso(m) - PASOS.pesoLibre) * PASOS.porKilo);
  return v;
}

function hayPeligro(m: Mundo): boolean {
  const { pos } = m.jugador;
  return m.peones.some((p) => (p.estado === 'persigue' || p.estado === 'apunta' || p.estado === 'sospecha') && dist(p.pos, pos) < 180)
    || m.viboras.some((v) => (v.estado === 'alerta' || v.estado === 'ataca') && dist(v.pos, pos) < 40)
    || m.bichos.some((b) => b.humor && dist(b.pos, pos) < 150);
}

/** Lo que pasa a una hora fija, al cruzarla el reloj. */
function relojear(m: Mundo, antes: number): void {
  const cruzo = (hora: number, cada: number): boolean => Math.floor((m.minuto - hora) / cada) > Math.floor((antes - hora) / cada);
  if (cruzo(0, CLIMA.tramo)) cambiarClima(m);
  if (cruzo(CARNEADAS.desde, MINUTOS_DIA)) empezarCarneada(m);
  if (cruzo(CARNEADAS.hasta, MINUTOS_DIA)) terminarCarneada(m);
  if (cruzo(0, MINUTOS_DIA)) sembrarViboras(m);
}

/** Un paso de juego. dt en segundos, con tope PASO_MAXIMO. */
export function avanzar(m: Mundo, orden: Orden, dt: number): Aviso[] {
  const paso = dt > 0 ? Math.min(dt, PASO_MAXIMO) : 0;
  if (!m.muerte && paso) simular(m, orden, paso);
  return avisosDe(m).splice(0);
}

function simular(m: Mundo, pedida: Orden, dt: number): void {
  const j = m.jugador;
  // Preso no se camina ni se toca nada: lo que se haga adentro va por el panel.
  const orden: Orden = m.cabildo.preso || m.guerra.preso ? { dir: { x: 0, y: 0 }, accion: false, agachado: false } : pedida;
  cupo.busquedas = 1;
  prepararMapa(m);
  const { x, y } = orden.dir;
  const quiere = Number.isFinite(x) && Number.isFinite(y) && (x !== 0 || y !== 0);

  if (j.durmiendo && j.cuerpo.sueno >= DORMIR.minimo && (quiere || hayPeligro(m))) {
    j.durmiendo = false;
    if (!quiere) cartel(m, '¡Arriba! Algo anda cerca.');
  }
  const dormia = j.durmiendo;
  // Dormido no se hace nada, pero el botón se sigue mirando para no tomarlo como nuevo al despertar.
  if (dormia) gesto(m).apretaba = orden.accion === true;
  const ocupado = !dormia && actuar(m, orden, dt);

  const caballo = montado(m);
  j.agachado = !caballo && orden.agachado === true && !j.durmiendo;
  const dir = quiere && !ocupado && !j.durmiendo ? torcer(m, orden.dir) : { x: 0, y: 0 };
  let andando = false;
  const corre = !caballo && corriendo(m, orden.corre === true && (dir.x !== 0 || dir.y !== 0));
  if (caballo && !j.durmiendo) andando = cabalgar(m, caballo, dir, pideGalope(orden), dt);
  else {
    const antes = j.pos;
    if (dir.x || dir.y) j.pos = mover(j.pos, dir, dt * velocidad(m), chocaCon(m, j.pos), corre ? AGUANTE.veces : 1);
    andando = j.pos.x !== antes.x || j.pos.y !== antes.y;
    const cuadro = elegirCuadro(pasos.get(m) ?? { ...CUADRO_INICIAL, ...j.mirada, tiempo: 0 }, dir, corre ? dt * AGUANTE.veces : dt);
    pasos.set(m, cuadro);
    j.mirada = miradaDe(cuadro);
  }
  respirar(m, corre, andando && !caballo, dt);
  // Una caída puede matar.
  if (m.muerte) return;

  // Durmiendo, el tiempo corre; los que andan por ahí se mueven a su paso.
  const largo = j.durmiendo ? dt * DORMIR.ritmo : dt;
  const { comida, agua, calor } = j.cuerpo;
  pasarTiempo(m, largo, andando);
  if (j.durmiendo) {
    const c = j.cuerpo;
    const apura = ([[comida, c.comida], [agua, c.agua], [calor, c.calor]] as const).some(([a, b]) => a >= NECESIDAD.aviso && b < NECESIDAD.aviso);
    const descansado = c.sueno >= 100 && fecha(m).luz >= 0.5;
    if (apura || descansado) {
      j.durmiendo = false;
      cartel(m, descansado ? 'Dormiste bien.' : 'Te despertaste.');
    }
  }
  if (m.muerte) return;

  moverViaje(m, dt, gesto(m).sujeta);
  if (m.muerte) return;
  moverGanado(m, dt, gesto(m).sujeta);
  moverPeones(m, dt, robando(m) || m.buscado > PEON.buscadoBasta, andando);
  moverViboras(m, dt);
  moverOficio(m, dt);
  moverPago(m, dt, andando);
  moverSalud(m, dt);
  moverFaenas(m, dt);
  moverFamilia(m, dt);
  moverPulperia(m, dt);
  moverSeguidores(m, dt);
  moverCiudad(m, dt);
  moverCabildo(m, dt);
  moverBandos(m, dt);
  moverCampana(m, dt);
  moverMate(m);
  atender(m);
}
