/** Entrada de la salud y el almanaque. El núcleo llama solo a esto. Contrato en docs/etapa-5.md. */
import { despensa, enCasa, esComible, estacionPosible, leQueda, lenaQuePide, racion, type Comible } from './almanaque.ts';
import { avisar, avisosDe, cartel } from './avisos.ts';
import { dar, gastar, pasada } from './bolsa.ts';
import { llueve } from './clima.ts';
import { danar, ponerMal } from './cuerpo.ts';
import { bool, entero, lista, num, propio, uno } from './guardado.ts';
import { dist, hayAgua } from './lugares.ts';
import { orillaAgua } from './mapa.ts';
import { COMIDA, FUEGO, RADIO, TOPES } from './numeros.ts';
import { CASERO, CUIDADO, HERIDA, HONDO, PANZA, PASAR, PECHO, REMEDIO, VIRUELA, YUYO, CORAL } from './numeros-salud.ts';
import { cama } from './obras.ts';
import { SITIOS, abierto, elSitio } from './sitios.ts';
import { tierraAhi } from './terreno.ts';
import { MINUTOS_DIA, azar, fecha } from './tiempo.ts';
import { MALES_HONDOS, type AccionPosible, type Apunte, type Causa, type Mal, type MalHondo, type Mundo, type Pedido, type Receta } from './tipos.ts';
import { hecha } from './vivo.ts';
import { cercanos, objeto as elObjeto } from './zonas.ts';

export type EstadoSalud = Pick<Mundo, 'salud' | 'apuntes'>;
export const saludNueva = (): EstadoSalud => ({ salud: { herida: null, incuba: [], inmune: false, brotes: [], remedios: {} }, apuntes: [] });

const TOPE_APUNTES = 60;
/** Lo importante que pasó, para el almanaque. */
export function apuntar(m: Mundo, texto: string): void {
  m.apuntes.push({ minuto: Math.floor(m.minuto), texto: texto.slice(0, 120) } satisfies Apunte);
  while (m.apuntes.length > TOPE_APUNTES) m.apuntes.shift();
}

// ---------- Lo que se nota ----------
/** Al aparecer, al ponerse serio y al ponerse grave; y cuando se va. */
const TEXTOS: Record<MalHondo, { empieza: string; medio: string; grave: string; sana: string; apunte: string }> = {
  infeccion: { empieza: 'Se te infectó la herida. Tenés fiebre.', medio: 'La fiebre sube. Eso no se va solo.', grave: 'La herida huele mal. Te queda poco margen.', sana: 'La herida cerró limpia.', apunte: 'Se te infectó una herida.' },
  descompostura: { empieza: 'Retortijones. Y una sed que no se va.', medio: 'Te estás secando por dentro.', grave: 'No te queda nada adentro. Hacé algo ya.', sana: 'La panza se acomodó.', apunte: 'Te agarró una descompostura.' },
  pulmonia: { empieza: 'Tos, puntada y fiebre: es pulmonía.', medio: 'Cada vez te cuesta más respirar.', grave: 'Te silba el pecho. Esto no da para más.', sana: 'Volviste a respirar hondo.', apunte: 'Caíste con pulmonía.' },
  viruela: { empieza: 'Fiebre y granos. Es viruela.', medio: 'Los granos te tapan la cara.', grave: 'La fiebre te tiene delirando.', sana: 'Zafaste de la viruela. Quedaron las marcas.', apunte: 'Te agarró la viruela.' },
  coral: { empieza: 'Ves doble. Se te caen los párpados.', medio: 'Te cuesta hablar. Quedate quieto.', grave: 'Te cuesta tragar. No des un paso más.', sana: 'Volviste a ver de a uno.', apunte: 'Te picó una coral.' },
};

function aparece(m: Mundo, mal: MalHondo): void {
  if (m.jugador.males[mal] !== undefined) return;
  m.jugador.males[mal] = HONDO.arranca[mal];
  delete m.salud.remedios[mal];
  m.jugador.durmiendo = false;
  cartel(m, TEXTOS[mal].empieza);
  apuntar(m, TEXTOS[mal].apunte);
}

function sanar(m: Mundo, mal: MalHondo): void {
  delete m.jugador.males[mal];
  delete m.salud.remedios[mal];
  if (mal === 'infeccion') m.salud.herida = null;
  if (mal === 'viruela') m.salud.inmune = true;
  cartel(m, TEXTOS[mal].sana);
  apuntar(m, TEXTOS[mal].sana);
}

/** Suma o resta gravedad; en cero, se curó. */
function mover(m: Mundo, mal: MalHondo, cuanto: number): void {
  const v = m.jugador.males[mal];
  if (v === undefined) return;
  const nuevo = Math.min(100, v + cuanto);
  if (nuevo <= 0) { sanar(m, mal); return; }
  m.jugador.males[mal] = nuevo;
  for (const [corte, que] of [[HONDO.medio, 'medio'], [HONDO.grave, 'grave']] as const) {
    if (v >= corte || nuevo < corte) continue;
    m.jugador.durmiendo = false;
    cartel(m, TEXTOS[mal][que]);
  }
}

const hondos = (m: Mundo): MalHondo[] => MALES_HONDOS.filter((q) => m.jugador.males[q] !== undefined);
const incubando = (m: Mundo, mal: MalHondo): boolean => m.salud.incuba.some((q) => q.mal === mal);
function incubar(m: Mundo, mal: MalHondo, minutos: number): void {
  if (!incubando(m, mal) && m.jugador.males[mal] === undefined) m.salud.incuba.push({ mal, desde: m.minuto + minutos });
}

// ---------- Quién te cuida ----------
/** La pareja en la casa o Sabina, a mano. */
function teCuidan(m: Mundo): boolean {
  const { pos } = m.jugador;
  if (m.vecinos.some((v) => v.quien === 'curandera' && v.presente && dist(v.pos, pos) < CUIDADO.cerca)) return true;
  const persona = m.pareja && m.personas.find((q) => q.id === m.pareja!.persona);
  return !!persona?.pos && dist(persona.pos, pos) < CUIDADO.cerca;
}
/** Para no estar solo alcanza con cualquiera. */
const acompanado = (m: Mundo): boolean => teCuidan(m)
  || [...m.vecinos.filter((v) => v.presente), ...m.gente].some((q) => dist(q.pos, m.jugador.pos) < CUIDADO.compania);

// ---------- Golpes y males ----------
/** Cada vez que danar() saca salud: una herida abre la puerta a la infección. */
export function alDanar(m: Mundo, cuanto: number, causa: Causa): void {
  if ((causa !== 'bala' && causa !== 'caida' && causa !== 'arbol' && causa !== 'lanza' && causa !== 'metralla' && causa !== 'colmillo') || cuanto < HERIDA.golpe) return;
  m.salud.herida = { desde: m.minuto, lavada: false, tapada: false };
}

/** Un tramo corto de un mal. */
function avanzaMal(m: Mundo, mal: MalHondo, dt: number, andando: boolean): void {
  const j = m.jugador;
  const v = j.males[mal];
  if (v === undefined) return;
  const cuidado = teCuidan(m);
  const lecho = j.durmiendo ? cama(m) : 1;
  const apura = (j.durmiendo ? Math.max(lecho, CUIDADO.dormir) : 1) * (cuidado ? CUIDADO.alguien : 1);
  const ultimo = m.salud.remedios[mal] ?? 0;
  const tratado = ultimo > 0 && m.minuto - ultimo < REMEDIO.dura;
  let cambio: number;
  if (mal === 'viruela') {
    if (v >= VIRUELA.crisis && !ultimo) m.salud.remedios.viruela = azar(m) < (cuidado || lecho > 1 ? VIRUELA.conCuidado : VIRUELA.solo) ? m.minuto : -m.minuto;
    cambio = (m.salud.remedios.viruela ?? 0) > 0 ? -HONDO.baja * VIRUELA.mejora * apura : HONDO.crece;
  } else if (mal === 'coral') {
    if (andando) cambio = HONDO.crece;
    else if (!acompanado(m)) cambio = CORAL.solo;
    else {
      cambio = -HONDO.baja * apura;
      if (azar(m) < CORAL.recae * dt) mover(m, mal, CORAL.golpe);
    }
  } else if (tratado) cambio = -HONDO.baja * apura;
  // La panza se arregla sola con cama y agua, pero despacio.
  else if (mal === 'descompostura' && lecho > 1 && j.cuerpo.agua > 60) cambio = -HONDO.baja / 2;
  else cambio = HONDO.crece * (lecho > 1 ? 0.7 : 1);
  if (j.males[mal] === undefined) return;
  mover(m, mal, cambio * dt);
  const ahora = j.males[mal];
  if (ahora === undefined) return;
  if (mal === 'descompostura') j.cuerpo.agua = Math.max(0, j.cuerpo.agua - (HONDO.secar * ahora * dt) / 100);
  let dano = (HONDO.dano[mal] * ahora * dt * (cambio < 0 ? HONDO.alivio : 1)) / 100;
  // Antes de ser grave no mata: siempre queda el segundo aviso.
  if (ahora < HONDO.grave) dano = Math.min(dano, Math.max(0, j.cuerpo.salud - HONDO.piso));
  if (dano > 0) danar(m, dano, mal);
}

/** Con el cuerpo, también durmiendo: los males hondos avanzan o ceden. dt en segundos. */
export function correrMales(m: Mundo, dt: number, andando: boolean): void {
  for (const mal of MALES_HONDOS) {
    if (m.jugador.males[mal] === undefined) continue;
    // De a poco, aunque el reloj salte: si no, los avisos llegan tarde.
    for (let queda = dt; queda > 1e-9 && !m.muerte; queda -= 5) avanzaMal(m, mal, Math.min(5, queda), andando);
  }
}

// ---------- Con el reloj ----------
function herida(m: Mundo, antes: number): void {
  const h = m.salud.herida;
  if (!h || m.jugador.males.infeccion !== undefined) return;
  const cruzo = (t: number): boolean => antes < h.desde + t && m.minuto >= h.desde + t;
  if (cruzo(HERIDA.avisa) && !(h.lavada && h.tapada)) cartel(m, 'La herida está colorada y late.');
  if (!cruzo(HERIDA.infecta)) return;
  const r = HERIDA.riesgo;
  if (azar(m) < (h.lavada ? (h.tapada ? r.cuidada : r.lavada) : h.tapada ? r.tapada : r.sucia)) aparece(m, 'infeccion');
  else m.salud.herida = null;
}

/** El enfriamiento que se deja estar baja al pecho; lo que se incuba, sale. */
function incubados(m: Mundo, antes: number): void {
  const s = m.salud;
  if (m.jugador.males.enfriado === undefined) {
    if (incubando(m, 'pulmonia')) s.incuba = s.incuba.filter((q) => q.mal !== 'pulmonia');
  } else incubar(m, 'pulmonia', PECHO.aguanta);
  for (const q of [...s.incuba]) {
    const cruzo = (t: number): boolean => antes < t && m.minuto >= t;
    if (q.mal === 'pulmonia' && cruzo(q.desde - PECHO.aguanta / 2)) cartel(m, 'Esa tos no me gusta nada.');
    if (q.mal === 'viruela' && cruzo(q.desde - MINUTOS_DIA)) cartel(m, 'Andás molido y te duele la espalda.');
    if (m.minuto < q.desde) continue;
    s.incuba.splice(s.incuba.indexOf(q), 1);
    if (q.mal !== 'pulmonia' || azar(m) < PECHO.riesgo) aparece(m, q.mal);
  }
}

const avisados = new WeakMap<Mundo, string>();
function viruela(m: Mundo, antes: number): void {
  const s = m.salud;
  const cruzo = (cada: number): boolean => Math.floor(m.minuto / cada) > Math.floor(antes / cada);
  if (cruzo(MINUTOS_DIA)) {
    s.brotes = s.brotes.filter((b) => b.hasta > m.minuto);
    if (s.brotes.length < VIRUELA.brotes && azar(m) < VIRUELA.brote) {
      const { anio } = fecha(m);
      const pueblos = SITIOS.filter((q) => q.clase === 'pueblo' && abierto(q, anio) && !s.brotes.some((b) => b.sitio === q.id));
      const p = pueblos[Math.floor(azar(m) * pueblos.length)];
      if (p) {
        s.brotes.push({ sitio: p.id, hasta: m.minuto + (VIRUELA.dura[0]! + Math.floor(azar(m) * VIRUELA.dura[1]!)) * MINUTOS_DIA });
        cartel(m, `Se corre la voz: hay viruela en ${p.nombre}.`);
        apuntar(m, `Hubo viruela en ${p.nombre}.`);
      }
    }
  }
  if (!cruzo(60) || !s.brotes.length) return;
  const cerca = m.gente.find((g) => dist(g.pos, m.jugador.pos) < VIRUELA.cerca && s.brotes.some((b) => b.sitio === g.sitio && b.hasta > m.minuto));
  if (!cerca) { avisados.delete(m); return; }
  if (avisados.get(m) !== cerca.sitio) {
    avisados.set(m, cerca.sitio);
    cartel(m, 'Acá andan con viruela. No conviene quedarse.');
  }
  if (!s.inmune && m.jugador.males.viruela === undefined && !incubando(m, 'viruela') && azar(m) < VIRUELA.contagio)
    incubar(m, 'viruela', (VIRUELA.incuba[0]! + Math.floor(azar(m) * VIRUELA.incuba[1]!)) * MINUTOS_DIA);
}

/** Con el reloj: brotes, lo que se incuba. */
export function correrSalud(m: Mundo, antes: number): void {
  if (m.muerte) return;
  herida(m, antes);
  incubados(m, antes);
  viruela(m, antes);
}

/** La de coral: nada más que un cartel, y horas después se ve doble. */
export function picaCoral(m: Mundo): void {
  cartel(m, 'Algo te picó en el pie. Ni dolió.');
  incubar(m, 'coral', CORAL.tarda[0]! + Math.floor(azar(m) * CORAL.tarda[1]!));
}

// ---------- El agua y la comida ----------
type Antes = { agua: number; chifle: number; empacho: boolean };
const vistos = new WeakMap<Mundo, Antes>();

function tomoMala(m: Mundo): void {
  const { pos } = m.jugador;
  // Lejos de la orilla es un pozo: agua limpia.
  if (orillaAgua(pos.x, pos.y) >= RADIO.agua) return;
  const p = tierraAhi(pos.x, pos.y).banado > PANZA.turba ? PANZA.banado : Math.max(m.crecida.chica, m.crecida.grande) >= PANZA.sucia ? PANZA.creciente : 0;
  if (!p) return;
  cartel(m, 'Esa agua tenía gusto a barro.');
  if (azar(m) < p) incubar(m, 'descompostura', PANZA.tarda);
}

/** Cada cuadro: mira si se tomó agua del suelo o si cayó mal la comida. */
export function moverSalud(m: Mundo, _dt: number): void {
  const { cuerpo, chifle, males } = m.jugador;
  const empacho = males.empacho !== undefined;
  const v = vistos.get(m);
  if (!v) { vistos.set(m, { agua: cuerpo.agua, chifle, empacho }); return; }
  if (cuerpo.agua > v.agua + 0.5 && chifle >= v.chifle && hayAgua(m, m.jugador.pos)) tomoMala(m);
  if (empacho && !v.empacho && azar(m) < PANZA.empacho) incubar(m, 'descompostura', PANZA.tarda);
  v.agua = cuerpo.agua;
  v.chifle = chifle;
  v.empacho = empacho;
}

// ---------- Remedios ----------
const puede = (m: Mundo, mal: Mal): boolean => {
  const ultimo = m.salud.remedios[mal];
  return ultimo === undefined || m.minuto - Math.abs(ultimo) >= REMEDIO.cada;
};
/** Ninguna cura es segura. La toma que no prendió queda anotada en negativo. */
function dosis(m: Mundo, mal: MalHondo, r: { baja: number; prende: number }): boolean {
  const prende = azar(m) < r.prende;
  m.salud.remedios[mal] = prende ? m.minuto : -m.minuto;
  if (prende) mover(m, mal, -r.baja);
  return prende;
}
function empeorar(m: Mundo, mal: MalHondo, texto: string): void {
  cartel(m, texto);
  mover(m, mal, REMEDIO.equivocado);
}

function lavarse(m: Mundo, con: 'agua' | 'vino'): boolean {
  const j = m.jugador;
  const h = m.salud.herida;
  const infectada = j.males.infeccion !== undefined;
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (!infectada && (!h || h.lavada)) return no('No tenés nada que lavar.');
  if (infectada && !puede(m, 'infeccion')) return no('Ya la lavaste. Hay que esperar.');
  if (con === 'vino') {
    const i = j.bolsa.findIndex((b) => b.articulo === 'damajuana');
    if (i < 0) return no('No tenés vino.');
    gastar(m, i);
  } else if (con === 'agua') {
    if (!hayAgua(m, j.pos)) {
      if (j.chifle < 1 || !j.bolsa.some((b) => b.articulo === 'chifle')) return no('No tenés con qué lavar.');
      j.chifle--;
    }
  } else return false;
  if (h) h.lavada = true;
  cartel(m, con === 'vino' ? 'La lavaste con vino. Ardió como el demonio.' : 'Lavaste la herida.');
  if (infectada) dosis(m, 'infeccion', REMEDIO[con]);
  return true;
}

export const hayQueTapar = (m: Mundo): boolean => (!!m.salud.herida && !m.salud.herida.tapada) || m.jugador.males.infeccion !== undefined;
/** La venda del pañuelo también tapa la herida; taparla sucia e infectada es peor. */
export function tapar(m: Mundo): void {
  const h = m.salud.herida;
  if (h) h.tapada = true;
  if (m.jugador.males.infeccion === undefined) return;
  if (h && !h.lavada) empeorar(m, 'infeccion', 'La tapaste sin lavar. Mala idea.');
  else m.salud.remedios.infeccion = m.minuto;
}

function remedio(m: Mundo, que: 'marcela' | 'guaco'): boolean {
  if (que !== 'marcela' && que !== 'guaco') return false;
  const j = m.jugador;
  const i = j.bolsa.findIndex((b) => b.articulo === que);
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (i < 0) return no(`No tenés ${que}.`);
  const para: MalHondo = que === 'marcela' ? 'descompostura' : 'pulmonia';
  const simple = que === 'marcela' ? 'empacho' : 'enfriado';
  if (j.males[para] !== undefined) {
    if (!puede(m, para)) return no('Ya tomaste. Hay que esperar.');
    gastar(m, i);
    cartel(m, dosis(m, para, REMEDIO.yuyo) ? 'El té te asentó.' : 'Esta vez no te hizo nada.');
    return true;
  }
  const flojo = j.males[simple];
  if (flojo !== undefined) {
    gastar(m, i);
    ponerMal(m, simple, flojo / 2);
    cartel(m, 'El té te asentó.');
    return true;
  }
  const otro = hondos(m)[0];
  if (!otro) return no('No te duele nada de eso.');
  gastar(m, i);
  empeorar(m, otro, 'No era para eso. Te cayó mal.');
  return true;
}

/** Los yuyos de Sabina son para el veneno. */
export function yuyosEquivocados(m: Mundo): boolean {
  const mal = hondos(m)[0];
  if (!mal) return false;
  empeorar(m, mal, 'Esos son para el veneno. Te cayeron como plomo.');
  return true;
}

export const paraSabina = (m: Mundo): boolean => hondos(m).length > 0 || (!!m.salud.herida && !(m.salud.herida.lavada && m.salud.herida.tapada));
/** Sabina limpia la herida y atiende lo hondo. true si hubo algo de eso último. */
export function atenderSabina(m: Mundo): boolean {
  const h = m.salud.herida;
  if (h) h.lavada = h.tapada = true;
  const males = hondos(m);
  if (!males.length) return false;
  let sinYuyo = false;
  for (const mal of males) {
    if (mal === 'viruela' || mal === 'coral') sinYuyo = true;
    else if (puede(m, mal)) dosis(m, mal, REMEDIO.sabina);
  }
  cartel(m, sinYuyo ? '«Para eso no hay yuyo. Quieto, y que no quedes solo.»' : '«Te di lo que tenía. Ahora, a la cama.»');
  return true;
}

function vacunarse(m: Mundo): boolean {
  const { anio, mes } = fecha(m);
  const v = VIRUELA.vacuna;
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (anio < v.anio || (anio === v.anio && mes < v.mes)) return no('Todavía no hay vacuna por estos pagos.');
  if (!m.gente.some((g) => g.sitio === v.sitio && dist(g.pos, m.jugador.pos) <= RADIO.trato)) return no('La vacuna la ponen en Montevideo.');
  if (m.salud.inmune) return no('«A usted ya no le agarra.»');
  if (m.jugador.males.viruela !== undefined) return no('«Ya la tiene encima. Es tarde.»');
  m.salud.inmune = true;
  cartel(m, 'Un tajito en el brazo, y vacunado.');
  apuntar(m, 'Te vacunaste contra la viruela.');
  return true;
}

// ---------- Yuyos ----------
/** En m.tomados van en negativo, lejos de los ids de los animales. */
const DE_YUYO = -1e10;
export const juntado = (m: Mundo, objeto: number): boolean => m.tomados.some((t) => t.id === DE_YUYO - objeto && m.minuto - t.desde < YUYO.vuelve);
const esYuyo = (t: string | undefined): t is 'marcela' | 'guaco' => t === 'marcela' || t === 'guaco';

export function accionYuyo(m: Mundo): AccionPosible | null {
  for (const q of cercanos(m.jugador.pos, YUYO.radio, ['marcela', 'guaco']))
    if (esYuyo(q.tipo) && dist(q, m.jugador.pos) <= YUYO.radio && !juntado(m, q.id)) return { tipo: 'juntar', que: q.tipo, objeto: q.id };
  return null;
}

export function juntarYuyo(m: Mundo, a: Extract<AccionPosible, { tipo: 'juntar' }>): void {
  const q = elObjeto(a.objeto);
  if (!q || !esYuyo(q.tipo) || dist(q, m.jugador.pos) > YUYO.radio || juntado(m, q.id)) return;
  const cuanto = fecha(m).estacion === 'otoño' ? YUYO.otono : YUYO.resto;
  if (!dar(m, q.tipo, cuanto)) { cartel(m, 'No entra más en la bolsa.'); return; }
  m.tomados = m.tomados.filter((t) => t.id > DE_YUYO || m.minuto - t.desde < YUYO.vuelve);
  m.tomados.push({ id: DE_YUYO - q.id, desde: m.minuto });
  if (m.tomados.length > TOPES.tomados) m.tomados.shift();
  avisar(m, { tipo: 'consiguio', articulo: q.tipo, cantidad: cuanto });
}

// ---------- Lo que se hace en casa ----------
/** Charque, pañuelo y poncho. */
export function fabricarEnCasa(m: Mundo, que: Extract<Receta, 'charque' | 'panuelo' | 'poncho'>): boolean {
  const j = m.jugador;
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (que === 'charque') {
    if (!m.obras.some((o) => o.clase === 'estaqueadero' && hecha(o) && dist(o.pos, j.pos) <= CASERO.estaqueadero)) return no('Hace falta tu estaqueadero al lado.');
    if (llueve(m.clima) || fecha(m).luz < 0.9) return no('Sin sol no se seca.');
    const i = j.bolsa.findIndex((b) => b.articulo === 'carneCruda' && !pasada(b, m.minuto));
    if (i < 0) return no('Hace falta carne fresca.');
    const antes = j.bolsa.map((b) => ({ ...b }));
    gastar(m, i);
    if (!dar(m, 'charque', CASERO.charque)) { j.bolsa = antes; return no('No entra más en la bolsa.'); }
    cartel(m, 'Salaste la carne y la colgaste al sol. Charque.');
    return true;
  }
  const prenda = que === 'panuelo' ? 'panuelo' : 'torso';
  const pide = CASERO[que];
  if (!enCasa(m)) return no('Eso se teje en tu rancho.');
  if (j.ropa[prenda].donde !== 'perdida') return no('Ese ya lo tenés.');
  if (j.bolsa.reduce((s, b) => s + (b.articulo === 'lana' ? b.cantidad : 0), 0) < pide) return no(`Hace falta ${pide} de lana.`);
  for (let n = 0; n < pide; n++) gastar(m, j.bolsa.findIndex((b) => b.articulo === 'lana'));
  j.ropa[prenda] = { donde: 'puesta', agua: 0, lugar: null };
  cartel(m, que === 'panuelo' ? 'Te tejiste un pañuelo.' : 'Te tejiste un poncho.');
  return true;
}

// ---------- Dejar pasar una estación ----------
/** Saca de la despensa lo que se pasa primero, hasta cubrir lo que se debe. Devuelve lo que quedó sin cubrir. */
function comer(m: Mundo, bolsas: ReturnType<typeof despensa>, debe: number): number {
  while (debe > 0) {
    let mejor: { bolsa: (typeof bolsas)[number]; i: number; queda: number } | null = null;
    for (const bolsa of bolsas) bolsa.forEach((b, i) => {
      if (!esComible(b.articulo) || pasada(b, m.minuto)) return;
      const queda = leQueda(b, m.minuto);
      if (!mejor || queda < mejor.queda) mejor = { bolsa, i, queda };
    });
    if (!mejor) break;
    const { bolsa, i } = mejor as { bolsa: (typeof bolsas)[number]; i: number };
    const b = bolsa[i]!;
    debe -= COMIDA[b.articulo as Comible];
    if (--b.cantidad <= 0) bolsa.splice(i, 1);
  }
  return debe;
}
function quemar(bolsas: ReturnType<typeof despensa>, debe: number): number {
  for (const bolsa of bolsas) for (let i = bolsa.length - 1; i >= 0 && debe > 0; i--) {
    const b = bolsa[i]!;
    while (b.articulo === 'lena' && b.cantidad > 0 && debe > 0) { b.cantidad--; debe--; }
    if (!b.cantidad) bolsa.splice(i, 1);
  }
  return debe;
}

/** Ya aceptado por pedidoSalud: corre la estación de a tramos con pasar(). */
export function dejarPasar(m: Mundo, pasar: (m: Mundo, minutos: number) => void): void {
  const casa = enCasa(m);
  if (!casa) return;
  const j = m.jugador;
  const total = PASAR.dias * MINUTOS_DIA;
  const tramos = Math.ceil(total / PASAR.tramo);
  const [comida, lena] = [racion(m) / tramos, lenaQuePide(m) / tramos];
  const males = { ...j.males };
  const foto = (): string => JSON.stringify([m.pareja?.embarazo ?? null, m.hijos.length, m.falta]);
  const antes = foto();
  const [visita, baile] = [m.visita, m.baile];
  const avisos = avisosDe(m).length;
  let [hambre, frio] = [0, 0];
  let corte = '';
  const grave = (): boolean => (Object.keys(j.males) as Mal[]).some((k) => k !== 'borracho'
    && (males[k] === undefined || ((MALES_HONDOS as readonly string[]).includes(k) && j.males[k]! >= males[k]! + PASAR.agrava)));
  for (let n = 0; n < tramos && !corte; n++) {
    const bolsas = despensa(m, casa);
    hambre = comer(m, bolsas, hambre + comida);
    frio = quemar(bolsas, frio + lena);
    if (hambre > 0) corte = 'Se acabó la comida.';
    else if (frio >= 1) corte = 'Se acabó la leña.';
    if (corte) break;
    const c = j.cuerpo;
    for (const k of ['comida', 'agua', 'sueno', 'calor'] as const) c[k] = Math.max(c[k], PASAR.necesidad);
    for (const o of m.obras) if (o.clase === 'fogon' && hecha(o) && dist(o.pos, casa.pos) <= 130) o.hasta = Math.max(o.hasta, Math.min(m.minuto + FUEGO.carga, o.hasta + PASAR.tramo));
    j.durmiendo = true;
    pasar(m, total / tramos);
    if (m.muerte) return;
    if (grave()) corte = 'Te sentís mal.';
    else if (foto() !== antes || m.visita !== visita || m.baile !== baile) corte = 'Pasó algo en las casas.';
  }
  j.durmiendo = false;
  for (const k of ['comida', 'agua', 'sueno', 'calor'] as const) if (!corte) j.cuerpo[k] = Math.max(j.cuerpo[k], PASAR.necesidad);
  // De tres días de carteles quedan los últimos.
  const lista = avisosDe(m);
  lista.splice(avisos, Math.max(0, lista.length - avisos - 4));
  cartel(m, corte ? `Te despertaron antes de tiempo. ${corte}` : 'Pasaron tres meses.');
  apuntar(m, corte ? `Quisiste dejar pasar la estación. ${corte}` : 'Pasaste una estación en el rancho.');
}

/** null: ese pedido no es de acá. */
export function pedidoSalud(m: Mundo, p: Pedido): boolean | null {
  switch (p.tipo) {
    case 'lavarse': return lavarse(m, p.con);
    case 'remedio': return remedio(m, p.que);
    case 'vacunarse': return vacunarse(m);
    case 'pasarEstacion': {
      const { puede: si, motivo } = estacionPosible(m);
      if (!si) cartel(m, motivo);
      return si;
    }
    default: return null;
  }
}

export function heredarSalud(m: Mundo): void {
  const { apuntes } = m;
  Object.assign(m, saludNueva(), { apuntes });
  vistos.delete(m);
  avisados.delete(m);
}

export function validarSalud(dato: unknown, m: Mundo): void {
  const s = saludNueva().salud;
  const d = propio(dato, 'salud');
  const h = propio(d, 'herida');
  const desde = num(propio(h, 'desde'), 0, m.minuto, -1);
  if (desde >= 0) s.herida = { desde, lavada: bool(propio(h, 'lavada')), tapada: bool(propio(h, 'tapada')) };
  for (const q of lista(propio(d, 'incuba'), 8)) {
    const mal = uno(propio(q, 'mal'), MALES_HONDOS, 'coral');
    const cuando = num(propio(q, 'desde'), 0, m.minuto + 10 * MINUTOS_DIA, -1);
    if (propio(q, 'mal') === mal && cuando >= 0 && !s.incuba.some((x) => x.mal === mal)) s.incuba.push({ mal, desde: cuando });
  }
  s.inmune = bool(propio(d, 'inmune'));
  for (const q of lista(propio(d, 'brotes'), VIRUELA.brotes)) {
    const sitio = propio(q, 'sitio');
    const hasta = num(propio(q, 'hasta'), 0, m.minuto + 10 * MINUTOS_DIA, -1);
    if (typeof sitio === 'string' && elSitio(sitio)?.clase === 'pueblo' && hasta >= 0) s.brotes.push({ sitio, hasta });
  }
  for (const k of ['veneno', 'sangrado', 'empacho', 'enfriado', 'borracho', ...MALES_HONDOS] as const) {
    const v = num(propio(propio(d, 'remedios'), k), -m.minuto, m.minuto, 0);
    if (v) s.remedios[k] = v;
  }
  m.salud = s;
  for (const mal of MALES_HONDOS) if (m.jugador.males[mal] !== undefined) m.jugador.males[mal] = Math.min(100, m.jugador.males[mal]!);
  m.apuntes = lista(propio(dato, 'apuntes'), TOPE_APUNTES).flatMap((q) => {
    const texto = propio(q, 'texto');
    const minuto = entero(propio(q, 'minuto'), 0, Math.floor(m.minuto), -1);
    return typeof texto === 'string' && texto && minuto >= 0 ? [{ minuto, texto: texto.slice(0, 120) }] : [];
  });
}
