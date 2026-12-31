/** La tierra del rancho cuando llega el alambre: el medianero si hay papel; si no, el mayordomo y sus cuatro maneras de decir lo mismo. */
import { PRIMER_ALAMBRE, anioAlambre, esAlambre } from './alambre-traza.ts';
import { papelDeTierra } from './anos.ts';
import { cartel, reales } from './avisos.ts';
import { sacarHoja } from './cueros.ts';
import { dist } from './lugares.ts';
import { dejarEn, soltarContenido } from './montones.ts';
import { CAMPO } from './numeros-alambre.ts';
import { TOPES } from './numeros.ts';
import type { Punto } from './pais.ts';
import { apuntar } from './salud.ts';
import { darConchabo } from './sueltos.ts';
import { MINUTOS_DIA, azar, fecha } from './tiempo.ts';
import type { EstadoCampo } from './tipos-alambre.ts';
import type { Mundo, Obra, Vaca } from './tipos.ts';
import { cambioEn, choque, hecha, lugarLibre, sacarDeEncima } from './vivo.ts';
import { cercanos } from './zonas.ts';

export const elRancho = (m: Mundo): Obra | undefined => m.obras.find((o) => o.id === m.alambre.campo.rancho && o.clase === 'rancho') ?? m.obras.find((o) => o.clase === 'rancho' && hecha(o));
const hora = (m: Mundo): number => (m.minuto % MINUTOS_DIA) / 60;
const meses = (m: Mundo): number => Math.floor((m.minuto - m.alambre.campo.desde) / MINUTOS_DIA);
/** Hay algo que contestarle. */
export const esperaRespuesta = (m: Mundo): boolean => ['medianero', 'oferta', 'plantado'].includes(m.alambre.campo.estado);
/** El mayordomo, al costado de la puerta, de día y mientras espere respuesta. */
export function lugarDelMayordomo(m: Mundo): Punto | null {
  if (!esperaRespuesta(m) || hora(m) < 8 || hora(m) > 18) return null;
  const o = elRancho(m);
  if (!o || dist(o.pos, m.jugador.pos) > CAMPO.cerca) return null;
  // Plantado, viene una vez por mes: los primeros días, antes del mediodía.
  return m.alambre.campo.estado === 'plantado' && hora(m) > 13 ? null : { x: o.pos.x + 40, y: o.pos.y + 26 };
}
export const precioCampo = (m: Mundo): number => Math.round((tienePapelViejo(m) ? CAMPO.conPapelViejo : CAMPO.compra) * (m.alambre.campo.rebaja ? CAMPO.rebaja + 0.2 : 1));
export const precioMedianero = (m: Mundo): number => Math.round(CAMPO.medianero * (m.alambre.campo.rebaja ? CAMPO.rebaja : 1));
/** Lo de 1815 que se perdió o se anuló: no manda, pero incomoda. */
export const tienePapelViejo = (m: Mundo): boolean => !papelDeTierra(m) && m.gesta.tierra.estado !== 'no';
export const vacasPropias = (m: Mundo): Vaca[] => m.vacas.filter((v) => v.mia && v.estado !== 'muerta' && v.estado !== 'osamenta');

function pasarA(m: Mundo, estado: EstadoCampo): void {
  Object.assign(m.alambre.campo, { estado, desde: Math.floor(m.minuto), mes: 0, cuenta: 0, corte: -1 });
}
/** La mitad del saber de palabra decide; se discute una sola vez. */
function discutir(m: Mundo): boolean {
  const c = m.alambre.campo;
  if (c.discutio) { cartel(m, '«Ya lo hablamos.»'); return false; }
  c.discutio = true;
  c.rebaja = azar(m) < 0.25 + m.yo.sabe.palabra / 130 + (tienePapelViejo(m) ? 0.2 : 0);
  cartel(m, c.rebaja ? '«Está bien. Pero no lo ande contando.»' : '«El número no lo pongo yo. Y si lo pusiera, sería el mismo.»');
  return true;
}
function cobrar(m: Mundo, cuanto: number): boolean {
  if (m.jugador.plata < cuanto) { cartel(m, 'No te alcanza la plata.'); return false; }
  m.jugador.plata -= cuanto;
  return true;
}
function llevarse(m: Mundo, cuantas: number): number {
  const van = vacasPropias(m).slice(0, cuantas);
  m.vacas = m.vacas.filter((v) => !van.includes(v));
  return van.length;
}

/** Lo que se contesta en el panel del mayordomo. */
export function gestionar(m: Mundo, que: string): boolean {
  const c = m.alambre.campo;
  if (!esperaRespuesta(m)) return false;
  if (que === 'discutir') return discutir(m);
  if (c.estado === 'medianero') {
    if (que === 'pagar' && cobrar(m, precioMedianero(m))) { pasarA(m, 'arreglado'); cartel(m, '«Mitad y mitad. Mañana empiezan a cavar de su lado.»'); return true; }
    if (que === 'vacas' && vacasPropias(m).length >= CAMPO.vacas) { llevarse(m, CAMPO.vacas); pasarA(m, 'arreglado'); cartel(m, 'Se llevó dos vacas. Las eligió bien.'); return true; }
    return false;
  }
  if (que === 'comprar' && cobrar(m, precioCampo(m))) { pasarA(m, 'comprado'); apuntar(m, 'Compraste el campo del rancho. Ahora hay papel.'); cartel(m, '«Firme acá.» El campo del rancho es tuyo, con papel y todo.'); return true; }
  if (que === 'puestero') { pasarA(m, 'puestero'); apuntar(m, 'Quedaste de puestero en tu propio rancho.'); cartel(m, '«Se queda. Recorre el alambre una vez por mes y no me falta ninguna.»'); return true; }
  if (que === 'irse') {
    pasarA(m, 'yendose');
    m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + CAMPO.irse);
    cartel(m, `${reales(CAMPO.irse)} en la mano y dos meses para irte.`);
    return true;
  }
  if (que === 'plantarse' && c.estado === 'oferta') { pasarA(m, 'plantado'); apuntar(m, 'Le dijiste que no al mayordomo.'); cartel(m, '«Usted sabrá. Yo cumplí con avisar.»'); return true; }
  return false;
}

/** Se levanta todo: lo que había queda en el suelo, y el rancho en el recuerdo. */
export function desalojar(m: Mundo): void {
  const o = elRancho(m);
  if (o) {
    const van = m.obras.filter((q) => dist(q.pos, o.pos) < CAMPO.desaloja);
    m.obras = m.obras.filter((q) => !van.includes(q));
    cambioEn(m, o.pos, CAMPO.desaloja + 120);
    for (const q of van) {
      soltarContenido(m, q);
      if (q.cueros.length) dejarEn(m, lugarLibre(q.pos, choque(m)), q.cueros.map(sacarHoja), 0);
    }
    sacarDeEncima(m);
    apuntar(m, 'Te echaron del rancho. Le pegaron fuego a la paja.');
    cartel(m, 'Ya no hay rancho. Quemaron la paja y dejaron tus cosas en el pasto.');
  }
  Object.assign(m.alambre.campo, { estado: 'libre', rancho: -1, corte: -1, cuenta: 0, discutio: false, rebaja: false, desde: Math.floor(m.minuto) });
}

/** El corte del mes: algo que hizo otro, a tiro del rancho. */
function mandarRecorrida(m: Mundo, o: Obra): void {
  const l = cercanos(o.pos, CAMPO.cerca, ['alambre', 'alambreV']).filter((q) => dist(q, o.pos) > 260 && esAlambre(q) && !m.alambre.cortes.some((k) => k.objeto === q.id));
  const q = l[Math.floor(azar(m) * l.length)];
  if (!q) return;
  m.alambre.cortes.push({ objeto: q.id, desde: Math.floor(m.minuto) });
  m.alambre.campo.corte = q.id;
  cambioEn(m, q, 60);
}

/** Con el reloj: cuándo aparece el mayordomo y lo que pasa cada mes. */
export function correrCampo(m: Mundo): void {
  const c = m.alambre.campo;
  if (fecha(m).anio < PRIMER_ALAMBRE || m.muerte) return;
  if (c.estado === 'libre') {
    const o = m.obras.find((q) => q.clase === 'rancho' && hecha(q));
    // Hasta que no estás ahí, no hay con quién hablar.
    if (!o || fecha(m).anio < anioAlambre(o.pos.x, o.pos.y) || dist(o.pos, m.jugador.pos) > CAMPO.visita || hora(m) < 8 || hora(m) > 17) return;
    c.rancho = o.id;
    pasarA(m, papelDeTierra(m) ? 'medianero' : 'oferta');
    cartel(m, 'Hay un hombre de chaleco en la puerta de tu rancho.');
    return;
  }
  if (!m.obras.some((o) => o.id === c.rancho && o.clase === 'rancho')) { Object.assign(c, { estado: 'libre', rancho: -1, corte: -1, cuenta: 0, discutio: false, rebaja: false }); return; }
  if (meses(m) <= c.mes) return;
  c.mes = meses(m);
  switch (c.estado) {
    case 'medianero':
      // Antes del Código Rural te lo pueden pedir, no cobrar.
      if (meses(m) < CAMPO.espera || fecha(m).anio < CAMPO.codigo) return;
      cartel(m, llevarse(m, CAMPO.vacas) ? 'Se cobraron tu parte del alambre en vacas.' : 'Te hicieron el alambre igual. Lo que debés, lo saben todos.');
      if (!vacasPropias(m).length) m.fama = Math.max(-100, m.fama - 6);
      pasarA(m, 'arreglado');
      return;
    case 'oferta':
      if (meses(m) >= CAMPO.espera) { pasarA(m, 'plantado'); cartel(m, 'No contestaste. El mayordomo lo tomó como un no.'); }
      return;
    case 'puestero': return mesDePuestero(m);
    case 'plantado': return mesPlantado(m);
    case 'yendose': if (meses(m) >= CAMPO.plazo) desalojar(m); return;
    default: return;
  }
}
function mesDePuestero(m: Mundo): void {
  const c = m.alambre.campo;
  const o = elRancho(m)!;
  if (c.corte >= 0) {
    c.cuenta++;
    if (c.cuenta >= CAMPO.faltas) { pasarA(m, 'yendose'); cartel(m, '«Tres meses sin recorrer. Junte sus cosas: tiene dos para irse.»'); return; }
    cartel(m, 'Hay un corte en el alambre sin arreglar. Este mes no hay paga.');
    return;
  }
  m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + CAMPO.puestero);
  darConchabo(m, 2, 'la estancia');
  mandarRecorrida(m, o);
  cartel(m, c.corte >= 0 ? `${reales(CAMPO.puestero)} de puestero. Y hay un tramo cortado cerca: te toca.` : `${reales(CAMPO.puestero)} de puestero. Este mes, el alambre está sano.`);
}
/** Cada mes una menos: primero las vacas, después la paciencia. */
function mesPlantado(m: Mundo): void {
  const c = m.alambre.campo;
  if (meses(m) >= CAMPO.aguanta) {
    m.buscado = Math.min(100, m.buscado + CAMPO.buscado);
    desalojar(m);
    return;
  }
  c.cuenta = meses(m);
  cartel(m, llevarse(m, 1) ? 'Falta una vaca. El alambre está cortado del lado de ellos.' : ['Amaneció el pozo tapado con tierra.', 'Pasaron tres de a caballo, despacio, mirando.', 'Te dejaron el alambre a diez pasos de la puerta.'][c.cuenta % 3]!);
}
