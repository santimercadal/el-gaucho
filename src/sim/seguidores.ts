/** Los que te siguen: por qué vienen, qué hacen, qué comen y por qué se van. El núcleo llama solo a esto. Contrato en docs/etapa-7.md. */
import type { Aspecto } from '../arte/personaje.ts';
import { azar as deCelda } from '../arte/lienzo.ts';
import { elegirCuadro } from './andar.ts';
import { cartel, reales } from './avisos.ts';
import { dar, gastar, pasada } from './bolsa.ts';
import { nombreCaballo, tirarAlforjas } from './caballos.ts';
import { noTeSigue } from './charla-bandos.ts';
import { andarHacia, rutaVacia } from './camino.ts';
import { turna } from './charla-oficios.ts';
import { BANDO } from './numeros-bandos.ts';
import { contar } from './carta.ts';
import { rancho } from './casas.ts';
import { renombreDe, semillaDe } from './charla-pais.ts';
import { CUMPLIDO, MANDADO, esSoldado, fichaDe, loDe, nombreDeCompanero, oa, pagoDe, retratoDe, saberDe } from './charla-seguidores.ts';
import { ensenar, puede } from './destrezas.ts';
import { bool, coordenada, entero, lista, mirada, num, propio, uno } from './guardado.ts';
import { dist } from './lugares.ts';
import type { Punto } from './mapa.ts';
import { dejarEn, montonesDe } from './montones.ts';
import { COMIDA, FUEGO, TOPES } from './numeros.ts';
import { ENSENA } from './numeros-gente.ts';
import { ENSENARLE, HERIDA, LABOR, LEALTAD, PLATA_PEDIDA, REPARTO, SIGUEN, VAN } from './numeros-seguidores.ts';
import { DESGASTA } from './obras.ts';
import { cupoGuardado, cupoPorGrado } from './guerra-grado.ts';
import { conocido, elParroquiano, enLaMesa, mesaCerca, quererMas } from './parroquia.ts';
import { andarNuevo, caminar, mirarA, type Andar } from './personas.ts';
import { apuntar } from './salud.ts';
import { sueltoDe } from './sueltos-gente.ts';
import { SITIOS, abierto, elSitio } from './sitios.ts';
import { MINUTOS_DIA, azar, fecha } from './tiempo.ts';
import { ANHELOS, LABORES, SABERES, type AccionPosible, type Articulo, type Companero, type Labor, type Mundo, type Obra, type Pedido, type Saber, type Sucesor } from './tipos.ts';
import { choque, choqueNado, hecha, lugarLibre } from './vivo.ts';

export const seguidoresNuevos = (): Pick<Mundo, 'companeros' | 'reparto'> => ({ companeros: [], reparto: { minuto: 0, plata: 0, dio: -1 } });
const activo = (c: Companero): boolean => c.hace !== 'falta' && c.hace !== 'seFue';
/** Los que hoy son de los tuyos. */
export const tuGente = (m: Mundo): Companero[] => m.companeros.filter(activo);
export const companero = (m: Mundo, id: string): Companero | undefined => m.companeros.find((c) => c.id === id && activo(c));
export const cupoDeGente = (m: Mundo): number => SIGUEN.cupo + (puede(m, 'mandar') ? SIGUEN.mandar : 0) + (m.bandos.mio?.cual === 'propio' ? BANDO.cupoPropio : 0) + cupoPorGrado(m);
export const enElRancho = (c: Companero): boolean => c.hace === 'rancho' || c.hace === 'lena' || c.hace === 'animales';
export const herido = (m: Mundo, c: Companero): boolean => c.herido > m.minuto;
/** Con vos y a un paso, sentados a la mesa o de pie. */
const alLado = (m: Mundo, c: Companero): boolean => c.hace === 'sigue' && (enLaMesa(m, c.id) || (!!c.pos && dist(c.pos, m.jugador.pos) <= VAN.junto));
const aMano = (m: Mundo, c: Companero): boolean => alLado(m, c) || (!!c.pos && dist(c.pos, m.jugador.pos) <= VAN.junto);
/** Los que te dan una mano en este momento. A un herido no se le pide. */
export const ayudan = (m: Mundo): number => (m.companeros.length ? m.companeros.filter((c) => aMano(m, c) && !herido(m, c)).length : 0);
const querer = (c: Companero, cuanto: number): void => { c.lealtad = Math.round(Math.max(0, Math.min(100, c.lealtad + cuanto)) * 100) / 100; };

// ---------- Sumarse ----------
/** Por qué no viene, o null si viene. */
export function porQueNo(m: Mundo, id: string): string | null {
  if (!fichaDe(id)) return id === 'cosme' ? '«Yo ya seguí a uno. Todavía me duele la espalda.»' : '«Tengo a quién atender. Pero gracias por pensar en mí.»';
  if (companero(m, id)) return 'Ya va con vos.';
  const antes = m.companeros.find((c) => c.id === id);
  if (antes?.hace === 'falta') return 'Ya no está.';
  if (antes && m.minuto - antes.desde < SIGUEN.vuelve) return turna(m, id, ['«Con vos ya anduve. Dejame pensarlo un par de años.»', '«Una vez ya te seguí. Las botas no se me secaron todavía.»']);
  if (m.deudas.some((d) => d.con === id || d.clase === 'juego')) return '«Primero pagá lo que debés del juego. Después hablamos de ir a algún lado.»';
  const bando = noTeSigue(m, id);
  if (bando) return bando;
  if (m.fama < SIGUEN.fama) return turna(m, id, ['«Escuché cosas de vos. Ninguna me dio ganas de ensillar.»', '«Mi madre me preguntó por vos, y no de buena manera. No.»']);
  const pide = SIGUEN.aprecio - (puede(m, 'labia') ? SIGUEN.labia : 0);
  const casa = id.split(':')[0]!;
  const quiere = elParroquiano(id) ? conocido(m, id).aprecio : sueltoDe(id) ? (m.sueltos.trato[casa] ?? 0) : renombreDe(m, casa);
  if (quiere < pide) return turna(m, id, ['«Todavía no te conozco tanto.»', '«Yo a vos no te conozco ni la risa. Hay tiempo.»']);
  if (tuGente(m).length >= cupoDeGente(m)) return turna(m, id, [`«Ya sos ${tuGente(m).length + 1}. Para mandar más gente hay que saber mandar.»`, `«Con ${tuGente(m).length + 1} ya es tropa. Aprendé a mandar esos y después me llamás.»`]);
  return null;
}
export function proponer(m: Mundo, id: string): boolean {
  const no = porQueNo(m, id);
  if (no) { cartel(m, no); return false; }
  const f = fichaDe(id)!;
  if (!tuGente(m).length) m.reparto = { minuto: m.minuto, plata: m.jugador.plata, dio: -1 };
  m.companeros = m.companeros.filter((c) => c.id !== id);
  const estaba = m.gente.find((g) => g.quien === id);
  m.companeros.push({
    id, desde: Math.floor(m.minuto), lealtad: SIGUEN.empieza, hace: 'sigue', quiere: f.quiere, cumplido: false, vuelve: 0, hambre: 0, avisado: false, herido: 0,
    caballo: f.caballo, pos: estaba ? { ...estaba.pos } : null, mirada: estaba ? { ...estaba.mirada } : { vista: 'frente', espejo: false, paso: 0 },
  });
  if (estaba) m.gente = m.gente.filter((g) => g !== estaba);
  // Irse con el uniforme puesto tiene un nombre, y lo buscan a él y a quien se lo llevó.
  if (esSoldado(id)) m.buscado = Math.min(100, m.buscado + 20);
  cartel(m, `«${f.viene}»`);
  apuntar(m, `${nombreDeCompanero(id)} se vino con vos.`);
  return true;
}

// ---------- Irse ----------
/** Los que quedan lo comentan. */
const sientenLaFalta = (m: Mundo, sin: Companero, cuanto: number): void => { for (const c of m.companeros) if (c !== sin && activo(c)) querer(c, cuanto); };
function irse(m: Mundo, c: Companero): void {
  const nombre = nombreDeCompanero(c.id);
  const bronca = c.lealtad <= SIGUEN.bronca;
  let lleva = 0;
  const casa = rancho(m);
  if (bronca && enElRancho(c) && casa) for (const q of montonesDe(m, casa)) { const van = Math.min(q.plata, 30 - lleva); q.plata -= van; lleva += van; }
  Object.assign(c, { hace: 'seFue', desde: Math.floor(m.minuto), pos: null, avisado: false, hambre: 0, herido: 0 });
  dolido(m, c.id, bronca ? -40 : -12);
  if (bronca) m.fama = Math.max(-100, m.fama - 4);
  sientenLaFalta(m, c, bronca ? -6 : -3);
  cartel(m, lleva ? `${nombre} se fue enojad${oa(c.id)}, y con ${reales(lleva)} del arcón.` : bronca ? `${nombre} se fue sin saludar.` : `${nombre} se fue. Dejó el mate lavado.`);
  apuntar(m, `${nombre} se fue de tu lado.`);
}
/** De dónde vino, te miran distinto. */
function dolido(m: Mundo, id: string, cuanto: number): void {
  if (elParroquiano(id)) { quererMas(m, id, cuanto); return; }
  const s = id.split(':')[0]!;
  const v = Math.max(-100, Math.min(100, renombreDe(m, s) + cuanto / 2));
  if (elSitio(s) && v) m.renombre[s] = v;
}
function morir(m: Mundo, c: Companero, como: string): void {
  const r = retratoDe(c.id);
  const casa = rancho(m);
  const lejos = !c.pos || dist(c.pos, m.jugador.pos) > VAN.ve;
  const pos = c.pos && !lejos ? c.pos : casa ? { x: casa.pos.x + 92, y: casa.pos.y - 10 } : c.pos ?? m.jugador.pos;
  // Si estabas, lo enterrás vos. Si no, lo enterró quien lo encontró.
  m.tumbas.push({ pos: lugarLibre(pos, choque(m)), nombre: r.nombre, minuto: m.minuto, enterrada: lejos, tela: r.aspecto.tela, bolsa: [{ articulo: 'facon', cantidad: 1, nacio: Math.floor(m.minuto), calidad: 1 }], plata: 0 });
  while (m.tumbas.length > (m.anos.salto === null ? TOPES.tumbas : TOPES.cruces)) m.tumbas.shift();
  Object.assign(c, { hace: 'falta', desde: Math.floor(m.minuto), pos: null, herido: 0 });
  sientenLaFalta(m, c, -4);
  cartel(m, `${r.nombre} ${como}.`);
  apuntar(m, `Murió ${r.nombre}, que andaba con vos.`);
}

// ---------- Cumplir ----------
function cumplir(m: Mundo, c: Companero): void {
  c.cumplido = true;
  c.avisado = false;
  querer(c, LEALTAD.cumplir);
  cartel(m, CUMPLIDO[c.quiere]);
  apuntar(m, `Le cumpliste a ${nombreDeCompanero(c.id)}.`);
}
/** Lo mejor que sabés, si alcanza para enseñarlo. */
export function paraEnsenar(m: Mundo): Saber | null {
  const q = SABERES.reduce((a, b) => (m.yo.sabe[b] > m.yo.sabe[a] ? b : a));
  return m.yo.sabe[q] >= ENSENARLE.pide ? q : null;
}
export const caballosParaDar = (m: Mundo): Mundo['caballos'] => m.caballos.filter((q) => q.dueno === 'mio' && q.estado !== 'montado' && !q.carga.length && dist(q.pos, m.jugador.pos) < 420);
const lecciones = new WeakSet<Mundo>();
function darle(m: Mundo, c: Companero, caballo: number | undefined): boolean {
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (caballo !== undefined) {
    const q = caballosParaDar(m).find((k) => k.id === caballo);
    if (!q || c.caballo >= 0) return false;
    m.caballos.splice(m.caballos.indexOf(q), 1);
    // Las alforjas son tuyas: se las sacás antes de dárselo.
    if (q.alforjas && !dar(m, 'alforjas', 1)) tirarAlforjas(m, q);
    c.caballo = q.pelaje;
    if (c.quiere === 'caballo' && !c.cumplido) { cumplir(m, c); return true; }
    querer(c, LEALTAD.cumplir / 2);
    cartel(m, `${nombreDeCompanero(c.id)} ya le está hablando a ${nombreCaballo(q)}.`);
    return true;
  }
  if (c.cumplido) return false;
  if (c.quiere === 'plata') {
    if (m.jugador.plata < PLATA_PEDIDA) return no('No te alcanza la plata.');
    m.jugador.plata -= PLATA_PEDIDA;
    cumplir(m, c);
    return true;
  }
  if (c.quiere !== 'oficio') return false;
  if (!paraEnsenar(m)) return no('Todavía no sabés nada tan bien como para enseñarlo.');
  lecciones.add(m);
  cumplir(m, c);
  return true;
}
function repartir(m: Mundo, cuanto: number): boolean {
  const van = m.companeros.filter((c) => activo(c) && aMano(m, c));
  if (!van.length || !REPARTO.opciones.includes(cuanto)) return false;
  if (m.jugador.plata < cuanto) { cartel(m, 'No te alcanza la plata.'); return false; }
  const cada = cuanto / van.length;
  // Dos repartos el mismo día no valen el doble.
  const hoy = m.reparto.dio >= 0 && m.minuto - m.reparto.dio < MINUTOS_DIA ? 0.25 : 1;
  m.jugador.plata -= cuanto;
  for (const c of van) querer(c, Math.min(REPARTO.topeCada, 2 + cada * 0.6) * hoy);
  m.reparto = { minuto: m.minuto, plata: m.jugador.plata, dio: m.minuto };
  if (hoy === 1) m.fama = Math.min(100, m.fama + 1);
  cartel(m, van.length === 1 ? `${nombreDeCompanero(van[0]!.id)} lo contó dos veces y se lo guardó.` : 'Se repartió parejo. Nadie contó en voz alta, pero contaron.');
  return true;
}

// ---------- Mandar ----------
const casaDe = (m: Mundo): Labor => (rancho(m) ? 'rancho' : 'sigue');
function mandar(m: Mundo, c: Companero, que: 'sigue' | 'rancho' | 'lena' | 'animales' | 'pregunta'): boolean {
  if (!(que in MANDADO) || c.hace === que) return false;
  const nombre = nombreDeCompanero(c.id);
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (que !== 'sigue' && que !== 'pregunta' && !rancho(m)) return no('Primero hay que tener un rancho.');
  if (herido(m, c) && que !== 'rancho') return no(`${nombre} está herid${oa(c.id)}. Que descanse.`);
  c.hace = que;
  if (que === 'pregunta') { c.vuelve = Math.floor(m.minuto) + MINUTOS_DIA; c.pos = null; }
  cartel(m, MANDADO[que]);
  return true;
}
/** Vuelve con algo que sirve: quién te busca, un lugar, o que no pasa nada. */
function volver(m: Mundo, c: Companero): void {
  c.hace = casaDe(m);
  c.pos = null;
  const nombre = nombreDeCompanero(c.id);
  if (m.buscado >= 25) {
    m.buscado = Math.max(0, m.buscado - 18);
    cartel(m, turna(m, c.id, [`${nombre} volvió: «Andan preguntando por vos. Les dije que te vi para el norte.»`, `${nombre} volvió: «Te buscan. Les di tus señas: petiso, rubio y tuerto.»`]));
    return;
  }
  const { anio } = fecha(m);
  const nuevo = SITIOS.filter((s) => abierto(s, anio) && !m.sabe.includes(s.id)).sort((a, b) => dist(a.pos, m.jugador.pos) - dist(b.pos, m.jugador.pos))[0];
  if (nuevo) { contar(m, nuevo.pos, 1200); cartel(m, turna(m, c.id, [`${nombre} volvió: «Encontré ${nuevo.nombre}. Te lo marco en la carta.»`, `${nombre} volvió: «Di con ${nuevo.nombre}. Traé la carta, que te digo dónde.»`])); return; }
  cartel(m, turna(m, c.id, [`${nombre} volvió: «No pasa nada en ningún lado. Eso también es noticia.»`, `${nombre} volvió: «Dos días de camino para saber que está todo igual. De nada.»`]));
}
function curar(m: Mundo, c: Companero): boolean {
  if (!herido(m, c)) return false;
  const i = m.jugador.bolsa.findIndex((b) => b.articulo === 'yuyos' && !pasada(b, m.minuto));
  if (i < 0) { cartel(m, 'Hacen falta yuyos.'); return false; }
  gastar(m, i);
  const falta = (c.herido - m.minuto) * 0.4;
  c.herido = falta < 600 ? 0 : Math.floor(m.minuto + falta);
  querer(c, LEALTAD.curar);
  cartel(m, c.herido ? 'Ardió. Con unos días quieto, cierra.' : `${nombreDeCompanero(c.id)} ya puede andar.`);
  return true;
}

/** Uno de los tuyos enseña aquello en lo que más te lleva. */
function queEnsene(m: Mundo, c: Companero): boolean {
  const sabe = saberDe(c.id);
  const saber = SABERES.reduce((a, b) => (sabe[b] - m.yo.sabe[b] > sabe[a] - m.yo.sabe[a] ? b : a));
  return ensenar(m, c.id, aMano(m, c) ? { saber, hasta: sabe[saber], amigo: c.lealtad >= ENSENA.lealtad } : null);
}
const DESPIERTO: readonly Pedido['tipo'][] = ['proponer', 'mandar', 'cumplir', 'repartir', 'despedir', 'curarA'];
/** null: ese pedido no es de acá. */
export function pedidoSeguidores(m: Mundo, p: Pedido): boolean | null {
  if (p.tipo === 'aprenderDe') { const c = companero(m, p.quien); return c ? queEnsene(m, c) : null; }
  if (!DESPIERTO.includes(p.tipo)) return null;
  if (m.jugador.durmiendo || m.pinas || m.mesa) { cartel(m, m.jugador.durmiendo ? 'Dormido no se puede.' : 'Ahora no.'); return false; }
  if (p.tipo === 'repartir') return repartir(m, p.cuanto);
  if (p.tipo === 'proponer') {
    // De frente: en su lugar o sentado a la mesa.
    const esta = m.gente.some((g) => g.quien === p.quien && dist(g.pos, m.jugador.pos) <= 60) || (!!elParroquiano(p.quien) && !!mesaCerca(m, 120));
    return esta && proponer(m, p.quien);
  }
  if (p.tipo !== 'mandar' && p.tipo !== 'cumplir' && p.tipo !== 'despedir' && p.tipo !== 'curarA') return null;
  const c = companero(m, p.quien);
  if (!c) return false;
  if (!aMano(m, c)) { cartel(m, 'Está lejos. Hay que decírselo de frente.'); return false; }
  if (p.tipo === 'mandar') return mandar(m, c, p.que);
  if (p.tipo === 'cumplir') return darle(m, c, p.caballo);
  if (p.tipo === 'curarA') return curar(m, c);
  // Despedir bien no deja rencor.
  Object.assign(c, { hace: 'seFue', desde: Math.floor(m.minuto), pos: null, avisado: false, hambre: 0, herido: 0 });
  cartel(m, turna(m, c.id, ['«Bueno. Fue un gusto, casi siempre.»', '«Me llevo lo mío. Si pasás por mi pago, hay mate.»', '«Está bien. El caballo te va a extrañar más que yo. Capaz que no.»']));
  apuntar(m, `Te despediste de ${nombreDeCompanero(c.id)}.`);
  return true;
}
/** Lo que un pedido llevó de reloj, que solo el núcleo puede correr. */
export function trasSeguidores(m: Mundo, p: Pedido, pasar: (m: Mundo, minutos: number) => void): void {
  if (lecciones.delete(m)) pasar(m, ENSENARLE.minutos);
  else if (p.tipo === 'curarA') pasar(m, 20);
}

// ---------- El día ----------
/** De lo que se pasa primero a lo que aguanta. */
const COMEN: readonly Articulo[] = ['carneAsada', 'carneCruda', 'leche', 'pan', 'queso', 'galleta', 'charque'].filter((a) => a in COMIDA) as Articulo[];
type Olla = Mundo['jugador']['bolsa'];
function ollas(m: Mundo, c: Companero, casa: Obra | undefined): Olla[] {
  const delRancho = casa ? montonesDe(m, casa).map((q) => q.bolsa) : [];
  if (enElRancho(c)) return delRancho;
  return casa && dist(casa.pos, m.jugador.pos) < 400 ? [...delRancho, m.jugador.bolsa] : [m.jugador.bolsa];
}
function comer(m: Mundo, de: Olla[]): boolean {
  for (const a of COMEN) for (const bolsa of de) {
    const i = bolsa.findIndex((b) => b.articulo === a && !pasada(b, m.minuto));
    if (i < 0) continue;
    if (!--bolsa[i]!.cantidad) bolsa.splice(i, 1);
    return true;
  }
  return false;
}
function unaComida(m: Mundo): void {
  const casa = rancho(m);
  const sin: Companero[] = [];
  for (const c of m.companeros) {
    if (!activo(c) || c.hace === 'pregunta') continue;
    if (comer(m, ollas(m, c, casa))) c.hambre = 0;
    else { c.hambre = Math.min(99, c.hambre + 1); querer(c, LEALTAD.hambre); sin.push(c); }
  }
  if (sin.length) cartel(m, sin.length === 1 ? `Hoy no hubo comida para ${nombreDeCompanero(sin[0]!.id)}.` : `Hoy ${sin.length} de los tuyos se durmieron sin comer.`);

  const aguanta = SIGUEN.hambre + (puede(m, 'mandar') ? SIGUEN.aguante : 0);
  const { plata } = m.jugador;
  m.reparto.plata = Math.min(m.reparto.plata, plata);
  const tacano = plata - m.reparto.plata >= REPARTO.plata && m.minuto - m.reparto.minuto >= REPARTO.dias * MINUTOS_DIA;
  let hablo = false;
  for (const c of [...m.companeros]) {
    if (!activo(c)) continue;
    if (!c.hambre) querer(c, c.cumplido ? LEALTAD.dia : m.minuto - c.desde > SIGUEN.paciencia * MINUTOS_DIA ? LEALTAD.cansado : LEALTAD.sinCumplir);
    if (tacano) {
      querer(c, LEALTAD.tacano);
      if (!hablo && c.hace === 'sigue') { hablo = true; cartel(m, turna(m, c.id, [`${nombreDeCompanero(c.id)}: «Linda bolsa. Debe pesar, llevarla uno solo.»`, `${nombreDeCompanero(c.id)}: «Yo no pido nada. Cuento, nomás. Y sé contar.»`])); }
    }
    if (c.herido && !herido(m, c)) { c.herido = 0; cartel(m, `${nombreDeCompanero(c.id)} se curó.`); }
    if (herido(m, c) && azar(m) < (c.hace === 'sigue' ? HERIDA.andando : 0) + (c.hambre ? HERIDA.sinComer : 0)) { morir(m, c, 'no aguantó la herida'); continue; }
    if (c.hace === 'pregunta') continue;
    if (c.hambre >= aguanta || (c.avisado && c.lealtad < SIGUEN.avisa)) { irse(m, c); continue; }
    if (c.lealtad < SIGUEN.avisa) { c.avisado = true; cartel(m, `${nombreDeCompanero(c.id)} anda juntando sus cosas.`); } else c.avisado = false;
  }
  if (tacano) m.reparto.minuto = m.minuto;
  if (casa && m.obras.some((o) => o.clase === 'catre' && hecha(o) && dist(o.pos, casa.pos) < 90))
    for (const c of m.companeros) if (activo(c) && c.quiere === 'techo' && !c.cumplido) cumplir(m, c);
}
const cuantoHay = (m: Mundo, casa: Obra, a: Articulo): number => montonesDe(m, casa).reduce((s, q) => s + q.bolsa.reduce((t, b) => t + (b.articulo === a ? b.cantidad : 0), 0), 0);
/** Al terminar la jornada queda lo hecho. */
function unaJornada(m: Mundo): void {
  const casa = rancho(m);
  if (!casa) { for (const c of m.companeros) if (enElRancho(c)) c.hace = 'sigue'; return; }
  const traer = (dx: number, cosas: [Articulo, number][]): void => {
    const van = cosas.filter(([a, n]) => n > 0 && cuantoHay(m, casa, a) < LABOR.sobra).map(([articulo, cantidad]) => ({ articulo, cantidad, nacio: Math.floor(m.minuto), calidad: 1 }));
    if (van.length) dejarEn(m, { x: casa.pos.x + dx, y: casa.pos.y + 6 }, van, 0);
  };
  for (const c of m.companeros) {
    if (!enElRancho(c) || herido(m, c)) continue;
    if (c.hace === 'lena') traer(70, [['lena', LABOR.lena], ['paja', LABOR.paja], ['vara', LABOR.vara]]);
    if (c.hace === 'animales') {
      if (m.vacas.some((v) => v.mia && v.estado === 'suelta')) traer(-70, [['leche', LABOR.leche]]);
      for (const k of m.caballos) if (k.dueno === 'mio' && k.estado === 'queda' && dist(k.pos, casa.pos) < 320) k.mansedumbre = Math.min(100, k.mansedumbre + LABOR.manso);
    }
    if (c.hace !== 'rancho') continue;
    for (const o of m.obras) if (hecha(o) && DESGASTA.includes(o.clase) && dist(o.pos, casa.pos) < 320) o.estado = Math.min(100, o.estado + LABOR.techo);
    const f = m.obras.find((o) => o.clase === 'fogon' && hecha(o) && dist(o.pos, casa.pos) < 160);
    if (!f || f.hasta > m.minuto + FUEGO.carga) continue;
    for (let n = LABOR.fuego; n > 0; n--) {
      const q = montonesDe(m, casa).find((k) => k.bolsa.some((b) => b.articulo === 'lena'));
      if (!q) break;
      const b = q.bolsa.find((k) => k.articulo === 'lena')!;
      if (!--b.cantidad) q.bolsa.splice(q.bolsa.indexOf(b), 1);
      f.hasta = Math.min(m.minuto + FUEGO.tope, Math.max(f.hasta, m.minuto) + FUEGO.carga);
    }
  }
}
/** Con el reloj, también durmiendo. antes: minuto previo. */
export function correrSeguidores(m: Mundo, antes: number): void {
  if (m.muerte || !m.companeros.length) return;
  for (const c of m.companeros) if (c.hace === 'pregunta' && m.minuto >= c.vuelve) volver(m, c);
  const veces = (hora: number): number => Math.floor((m.minuto - hora) / MINUTOS_DIA) - Math.floor((antes - hora) / MINUTOS_DIA);
  for (let n = veces(SIGUEN.trabaja); n > 0; n--) unaJornada(m);
  for (let n = veces(SIGUEN.come); n > 0; n--) unaComida(m);
}

// ---------- Lo que pesan ----------
/** Lo que multiplica la chance de que entren ladrones. Lo pide casas.ts. */
export const cuidaTuGente = (m: Mundo): number => m.companeros.reduce((v, c) => (enElRancho(c) ? v * LABOR.cuida : v), 1);
/** Cuánto más rápido se levanta una obra con ellos al lado. */
export const entreVarios = (m: Mundo): number => 1 + LABOR.obra * ayudan(m);
/** Te fuiste a las manos con uno de los tuyos: ahí se termina. */
export function enContra(m: Mundo, id: string): void {
  const c = companero(m, id);
  if (!c) return;
  c.lealtad = 0;
  irse(m, c);
}
/** Pelearon con vos. Si se perdió, alguno la liga. */
export function trasPelea(m: Mundo, gano: boolean): void {
  for (const c of [...m.companeros]) {
    if (!alLado(m, c)) continue;
    querer(c, LEALTAD.pelea);
    if (gano) continue;
    if (herido(m, c)) { if (azar(m) < HERIDA.mata) morir(m, c, 'cayó a tu lado'); continue; }
    if (azar(m) >= HERIDA.lastima) continue;
    c.herido = Math.floor(m.minuto) + HERIDA.dura;
    cartel(m, `${nombreDeCompanero(c.id)} quedó herid${oa(c.id)}. Que descanse en el rancho, o curá${loDe(c.id)} con yuyos.`);
  }
}
/** Cayó en una batalla: herido, o muerto si ya venía mal. pos: donde quedó. */
export function caeCompanero(m: Mundo, c: Companero, muere: boolean): void {
  if (muere) morir(m, c, 'cayó en la pelea');
  else c.herido = Math.floor(m.minuto) + HERIDA.dura;
}
export const quererCompanero = querer;

// ---------- Dónde andan ----------
type Paso = Andar & { meta: Punto | null };
const pasos = new WeakMap<Companero, Paso>();
const pasoDe = (c: Companero): Paso => { let a = pasos.get(c); if (!a) pasos.set(c, (a = { ...andarNuevo(), meta: null })); return a; };
const ATRAS: readonly Punto[] = [{ x: -26, y: 8 }, { x: 26, y: 10 }, { x: -10, y: 26 }, { x: 14, y: 30 }, { x: -44, y: 22 }];
const RINCON: Record<'rancho' | 'lena' | 'animales', Punto> = { rancho: { x: 44, y: 26 }, lena: { x: 86, y: 14 }, animales: { x: -92, y: 28 } };
const repartidos = new WeakMap<Mundo, string>();
/** A los del rancho: quién está a la vista y dónde. Solo cuando cambia algo. */
function acomodar(m: Mundo): void {
  const casa = rancho(m);
  const cerca = !!casa && dist(casa.pos, m.jugador.pos) < VAN.ve;
  const { hora } = fecha(m);
  const clave = `${cerca}|${hora}|${m.companeros.map((c) => c.hace[0]).join('')}|${casa?.id ?? 0}`;
  if (repartidos.get(m) === clave) return;
  repartidos.set(m, clave);
  const noche = hora < 6 || hora >= 21 || m.clima === 'tormenta';
  m.companeros.forEach((c, i) => {
    if (!enElRancho(c)) return;
    const a = pasoDe(c);
    const r = RINCON[c.hace as 'rancho'];
    a.meta = !cerca ? null : lugarLibre(noche || herido(m, c) ? { x: casa.pos.x - 6 + (i % 4) * 11, y: casa.pos.y - 26 - (i % 2) * 9 } : { x: casa.pos.x + r.x + (i % 3) * 16, y: casa.pos.y + r.y + (hora % 3) * 7 }, choque(m));
    if (!a.meta) c.pos = null;
    else c.pos ??= { ...a.meta };
  });
}
/** Va montado: vos a caballo, y él tiene. */
export const aCaballo = (m: Mundo, c: Companero): boolean => c.caballo >= 0 && c.hace === 'sigue' && m.caballos.some((q) => q.estado === 'montado');
function galopar(m: Mundo, c: Companero, meta: Punto, velocidad: number, dt: number, a: Paso): void {
  const rumbo = andarHacia(c.pos!, meta, velocidad, dt, a.ruta, choqueNado(m));
  if (a.ruta.quieto > 2) { c.pos = lugarLibre(meta, choqueNado(m)); a.ruta = rutaVacia(); return; }
  a.cuadro = elegirCuadro(a.cuadro, rumbo, dt);
  c.mirada = { vista: a.cuadro.vista, espejo: a.cuadro.espejo, paso: a.cuadro.paso };
}
export function moverSeguidores(m: Mundo, dt: number): void {
  if (!m.companeros.length) return;
  acomodar(m);
  const j = m.jugador.pos;
  const montas = m.caballos.some((q) => q.estado === 'montado');
  let fila = 0;
  for (const c of m.companeros) {
    if (enElRancho(c)) {
      if (!c.pos) continue;
      const a = pasoDe(c);
      if (a.meta && dist(c.pos, a.meta) > 3) caminar(m, c, a.meta, 28, dt, a);
      else if (dist(c.pos, j) < 60) mirarA(c, j);
      else if (c.mirada.paso) c.mirada = { ...c.mirada, paso: 0 };
      continue;
    }
    if (c.hace !== 'sigue') continue;
    // En el suelo, en medio de una batalla: lo lleva guerra.ts hasta que lo levantes.
    if (m.guerra.batalla?.tuyos.some((t) => t.id === c.id)) { c.pos = null; continue; }
    const lugar = ATRAS[fila++ % ATRAS.length]!;
    if (enLaMesa(m, c.id)) { c.pos = null; continue; }
    const a = pasoDe(c);
    const pisa = montas && c.caballo >= 0 ? choqueNado(m) : choque(m);
    const meta = { x: j.x + lugar.x, y: j.y + lugar.y };
    if (!c.pos) { const mesa = mesaCerca(m, 400); c.pos = lugarLibre(mesa ? { x: mesa.pos.x + lugar.x, y: mesa.pos.y + 26 } : meta, pisa); }
    // Se bajó en el agua o quedó encima de algo.
    if (!pisa(c.pos.x, c.pos.y)) c.pos = lugarLibre(c.pos, pisa);
    const d = dist(c.pos, j);
    if (montas && c.caballo < 0) {
      if (d > VAN.pierde && rancho(m)) { c.hace = 'rancho'; c.pos = null; cartel(m, `${nombreDeCompanero(c.id)} se vuelve al rancho, a pie.`); continue; }
      if (d > VAN.pierde) { if (c.mirada.paso) c.mirada = { ...c.mirada, paso: 0 }; continue; }
    } else if (d > VAN.aparece && (montas || d < 6000)) {
      c.pos = lugarLibre({ x: j.x + ((c.pos.x - j.x) / d) * 230, y: j.y + ((c.pos.y - j.y) / d) * 170 }, pisa);
      a.ruta = rutaVacia();
    }
    if (d > VAN.atras + (montas ? 24 : 0)) {
      const v = Math.max(VAN.sigue, Math.min(VAN.corre, d * 1.5));
      if (montas && c.caballo >= 0) galopar(m, c, meta, v, dt, a);
      else caminar(m, c, meta, montas ? Math.min(v, 100) : v, dt, a);
    } else if (c.mirada.paso) c.mirada = { ...c.mirada, paso: 0 };
    if (c.quiere === 'vuelta' && !c.cumplido) { const s = pagoDe(c.id); if (dist(s.pos, j) < s.radio) cumplir(m, c); }
  }
}
/** Para hablarle a uno. Va al final de todo: siempre andan cerca, y no le tienen que sacar el lugar a nada. */
export function accionSeguidores(m: Mundo): AccionPosible | null {
  let mejor: Companero | undefined;
  for (const c of m.companeros) if (activo(c) && c.pos && dist(c.pos, m.jugador.pos) <= VAN.hablar && (!mejor || dist(c.pos, m.jugador.pos) < dist(mejor.pos!, m.jugador.pos))) mejor = c;
  return mejor ? { tipo: 'verCompanero', quien: mejor.id } : null;
}

// ---------- Después de vos ----------
/** El que puede seguir por vos: leal, vivo y sin una herida encima. */
export const puedenSeguir = (m: Mundo): { quien: Sucesor; nombre: string; aspecto: Aspecto; detalle: string }[] =>
  m.companeros.filter((c) => activo(c) && c.lealtad >= SIGUEN.hereda).map((c) => {
    const r = retratoDe(c.id);
    return { quien: `companero:${c.id}` as const, nombre: r.nombre, aspecto: { ...r.aspecto }, detalle: `Andaba con vos. ${r.que[0]!.toUpperCase()}${r.que.slice(1)}.` };
  });
export const idDeSucesor = (quien: Sucesor): string | null => (typeof quien === 'string' && quien.startsWith('companero:') ? quien.slice(10) : null);
/** Quién es ahora quien se juega. edad: en años. */
export const yoDeCompanero = (id: string): { sabe: Record<Saber, number>; edad: number; genero: 'ella' | 'el' } =>
  ({ sabe: saberDe(id), edad: 24 + Math.floor(deCelda(semillaDe(id), 5, 951) * 20), genero: retratoDe(id).mujer ? 'ella' : 'el' });
/** Pasaron dos años. Con un desconocido no se queda nadie. */
export function heredarSeguidores(m: Mundo, quien: Sucesor | null): void {
  const es = quien === null ? null : idDeSucesor(quien);
  const quedan: Companero[] = [];
  for (const c of m.companeros) {
    c.pos = null;
    if (c.hace === 'falta' || c.id === es) { quedan.push({ ...c, hace: 'falta' }); continue; }
    if (quien === null) continue;
    const sigue = activo(c) && c.lealtad >= SIGUEN.queda;
    quedan.push({ ...c, hace: sigue ? casaDe(m) : 'seFue', desde: Math.floor(m.minuto), lealtad: Math.round(c.lealtad * 0.8), hambre: 0, avisado: false, herido: 0, vuelve: 0 });
  }
  m.companeros = quedan.slice(-SIGUEN.tope);
  m.reparto = { minuto: m.minuto, plata: 0, dio: -1 };
}

export function validarSeguidores(dato: unknown, m: Mundo): void {
  m.companeros = [];
  let van = 0;
  const conBando = propio(propio(propio(dato, 'bandos'), 'mio'), 'cual') === 'propio' ? BANDO.cupoPropio : 0;
  const deGrado = cupoGuardado(dato);
  for (const d of lista(propio(dato, 'companeros'), SIGUEN.tope)) {
    const id = propio(d, 'id');
    if (typeof id !== 'string' || id.length > 40 || !fichaDe(id) || m.companeros.some((c) => c.id === id)) continue;
    const c: Companero = {
      id, desde: num(propio(d, 'desde'), 0, m.minuto, 0), lealtad: num(propio(d, 'lealtad'), 0, 100, 0), hace: uno(propio(d, 'hace'), LABORES, 'seFue'),
      quiere: uno(propio(d, 'quiere'), ANHELOS, fichaDe(id)!.quiere), cumplido: bool(propio(d, 'cumplido')), vuelve: num(propio(d, 'vuelve'), 0, m.minuto + MINUTOS_DIA, 0),
      hambre: entero(propio(d, 'hambre'), 0, 99, 0), avisado: bool(propio(d, 'avisado')), herido: num(propio(d, 'herido'), 0, m.minuto + HERIDA.dura, 0),
      caballo: entero(propio(d, 'caballo'), -1, 9, -1), pos: coordenada(propio(d, 'pos')) ?? null, mirada: mirada(propio(d, 'mirada')),
    };
    if (activo(c) && ++van > SIGUEN.cupo + SIGUEN.mandar + conBando + deGrado) c.hace = 'seFue';
    if (!activo(c) || c.hace === 'pregunta') c.pos = null;
    m.companeros.push(c);
  }
  const r = propio(dato, 'reparto');
  m.reparto = { minuto: num(propio(r, 'minuto'), 0, m.minuto, 0), plata: entero(propio(r, 'plata'), 0, TOPES.plata, 0), dio: num(propio(r, 'dio'), 0, m.minuto, -1) };
}
