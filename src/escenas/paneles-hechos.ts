/** Paneles de la pieza «hechos». */
import { haciaDonde, cuanto } from '../sim/charla-pais.ts';
import { comidaQueDar, dist } from '../sim/hechos-comun.ts';
import { caballosEnLaPlaya, hastaElDesembarco, hayIngleses, laPlaya, nocheDeLaPlaya, INGLESES } from '../sim/hechos-escenas.ts';
import { enMarcha, hastaElFogon, puntaColumna } from '../sim/hechos-exodo.ts';
import { corrales, mesesDePlazo, porQueNoPedir, prioridadDe, seRevalida, sePide, tieneRancho, type Prioridad } from '../sim/hechos-tierra.ts';
import { GENEROS, PLAYA, TIERRA } from '../sim/numeros-hechos.ts';
import { mes, mesDe } from '../sim/tiempo.ts';
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Forastero, Mundo } from '../sim/tipos.ts';
import { mensaje, reales } from './paneles-comun.ts';
import type { Opcion, Panel, Parrafo } from './paneles.ts';

type Vista = (m: Mundo, e: EstadoCampana) => Panel;

const p = (texto: string, tono?: Parrafo['tono']): Parrafo => (tono ? { texto, tono } : { texto });
const si = (id: string, rotulo: string, detalle = '', puede = true): Opcion => ({ id, rotulo, detalle, tenue: !puede });
const de = (e: EstadoCampana, titulo: string, parrafos: Parrafo[], lista: Opcion[] = []): Panel =>
  ({ titulo, parrafos: [...parrafos, ...mensaje(e.mensaje)], lista, pie: [{ id: 'volver', rotulo: 'Volver' }], cerrar: true });
const conQuien = (m: Mundo, e: EstadoCampana): Forastero | undefined => m.gente.find((g) => g.quien === e.dato);

// ---------- El Éxodo ----------
/** Lo que dice el que guía, según cuánto se anduvo. */
function guia(m: Mundo): string {
  const k = mesDe(m.minuto);
  if (k <= mes(1811, 11)) return '«Se levantó el sitio. Nos vamos con Artigas: quedarse es esperar al enemigo sentado.»';
  if (k <= mes(1812, 1)) return '«Verano, polvo y gurises llorando. Y nadie pide volver. Bueno, algunos.»';
  if (k <= mes(1812, 3)) return '«Se comen los bueyes flacos y se cuida los gordos. Falta para el Uruguay.»';
  return '«Del otro lado del río hay dónde parar. Eso dicen los que no estuvieron.»';
}

const columna: Vista = (m, e) => {
  if (!enMarcha(m.minuto)) return de(e, 'La columna', [p('Ya no hay columna por acá.')]);
  const va = m.gesta.exodo.va;
  const lista = va
    ? [si('marchar', 'Marchar hasta el fogón', hastaElFogon(m.minuto) ? '' : 'ya pararon', !!hastaElFogon(m.minuto)), si('volver-pago', 'Volverte')]
    : [si('seguir', 'Irte con ellos', 'Hasta el Ayuí')];
  return de(e, 'La columna', [p(guia(m)), p(va ? 'Vas con la columna.' : 'Carretas, familias y arreo, rumbo al norte.', 'tenue')], lista);
};

const vuelve: Vista = (m, e) => (m.gesta.exodo.ahora?.que !== 'vuelve' ? de(e, 'El que se vuelve', [p('Ya siguió su camino.')]) : de(e, 'El que se vuelve', [
  p('«Dejé la siembra y a mi madre, que no camina. Yo me vuelvo. ¿Qué dirán?»'),
], [si('convencer', 'Pedirle que siga'), si('darComida', 'Darle comida', '', comidaQueDar(m) >= 0), si('despedir', 'Desearle suerte')]));

const compartir: Vista = (m, e) => (m.gesta.exodo.ahora?.que !== 'compartir' ? de(e, 'La familia', [p('Ya siguieron.')]) : de(e, 'La familia', [
  p('«Se nos murió el buey y quedó la bolsa allá. Los gurises no comen desde ayer.»'),
], [si('darComida', 'Darles comida', '', comidaQueDar(m) >= 0), si('noDar', 'No te sobra nada')]));

/** Lo que sabe cualquiera de por dónde va. */
const dondeColumna: Vista = (m, e) => {
  const g = conQuien(m, e);
  if (!g || !enMarcha(m.minuto)) return de(e, 'La columna', [p('«No sé nada.»')]);
  const punta = puntaColumna(m.minuto);
  return de(e, 'La columna', [p(dist(g.pos, punta) < 1200 ? '«La columna está acá nomás. Se oyen los ejes.»' : `«Las carretas van para el ${haciaDonde(g.pos, punta)}, ${cuanto(g.pos, punta)}.»`)]);
};

// ---------- La tierra ----------
const ORDEN: Record<Prioridad, string> = {
  viuda: '«Sin pareja y con hijos: pasa primero.»', primero: '«Negros libres, zambos e indios, primero. Así dice el papel.»',
  casado: '«Con familia armada, antes que los solteros.»', comun: '«Criollo pobre: entra. De a uno.»', holgado: '«Con esa bolsa, va a tener que esperar.»',
};
const suerte: Vista = (m, e) => {
  const t = m.gesta.tierra;
  const falta = `Rancho: ${tieneRancho(m) ? 'hecho' : 'falta'}. Corrales: ${corrales(m)} de ${TIERRA.corrales}.`;
  if (seRevalida(m)) return de(e, 'La suerte de estancia', [p('«Ese papel es del tiempo de Artigas. Se puede volver a discutir.»')], [si('revalidar', 'Pedir que valga')]);
  if (t.anulada) return de(e, 'La suerte de estancia', [p('«¿Ese papel? Acá ya no manda quien lo firmó.»')]);
  if (t.estado === 'plazo') {
    const n = mesesDePlazo(m);
    return de(e, 'La suerte de estancia', [p(`«Tiene ${n} ${n === 1 ? 'mes' : 'meses'} para poblar.»`), p(falta, 'tenue')], t.prorroga ? [] : [si('prorroga', 'Pedir más plazo', `${TIERRA.prorroga} meses`)]);
  }
  if (t.estado === 'dada') return de(e, 'La suerte de estancia', [p('«Poblada y a su nombre. No la venda, que no se puede.»')]);
  if (t.estado === 'espera') return de(e, 'La suerte de estancia', [p('«Está en el libro. Primero los que no tienen nada.»')]);
  const no = porQueNoPedir(m);
  if (no) return de(e, 'La suerte de estancia', [p(sePide(m.minuto) ? no : 'Ya no hay quien reparta.')]);
  return de(e, 'La suerte de estancia', [p('«Rancho y dos corrales en dos meses. No se vende.»'), p(ORDEN[prioridadDe(m)])], [si('tierra', 'Pedir la suerte', 'El campo de tu rancho')]);
};

// ---------- Los ingleses ----------
const generos: Vista = (m, e) => (!hayIngleses(m.minuto) ? de(e, 'Los géneros', [p('Ya no queda nada.')]) : de(e, 'Los géneros', [
  p('«Cheap, cheap. Good English iron.»'), p(`Tenés ${reales(m.jugador.plata)}.`, 'tenue'),
], (Object.keys(GENEROS) as (keyof typeof GENEROS)[]).map((a) => si(`comprar:${a}`, { facon: 'Un facón', hacha: 'Un hacha', chifle: 'Un chifle' }[a], reales(GENEROS[a]), m.jugador.plata >= GENEROS[a]))));

const diario: Vista = (m, e) => de(e, 'El diario', [
  p('«The Southern Star / La Estrella del Sur». Media hoja en cada idioma.'),
  p(mesDe(m.minuto) >= mes(1807, 7) ? 'Habla de Buenos Aires con menos ganas que antes.' : 'Promete comercio libre. El tendero de al lado no está tan contento.'),
]);

/** Qué dice cada cual de los que mandan hoy en la ciudad. */
const DE_INGLESES: Partial<Record<Forastero['oficio'], string>> = {
  aguatero: '«¿Agua para ellos? Ni una gota. Que tomen la del río.» Otros sí les venden.',
  tendera: '«Llegaron barcos llenos de género. Barato como nunca. Yo con el mío no sé qué hacer.»',
  pulpero: '«Pagan en plata y rompen vasos. Todavía no saqué la cuenta.»',
  lavandera: '«Lavo casacas coloradas. La plata no tiene bandera; la sangre de la casaca, sí.»',
  barraquero: '«Nunca hubo tantos barcos para llevar cueros. Que no se enteren en el Cabildo.»',
  cura: '«Son herejes. Pagan puntual, que es lo que más confunde a la feligresía.»',
  capataz: '«Descargan y descargan. Dicen que en su tierra no se vende gente. Acá no preguntaron.»',
};
const ingleses: Vista = (m, e) => {
  const g = conQuien(m, e);
  if (!g || !hayIngleses(m.minuto)) return de(e, 'Los ingleses', [p('«¿Qué ingleses?»')]);
  const va = mesDe(m.minuto) >= INGLESES.embarcan;
  const dicho = va ? '«Se embarcan. Perdieron en Buenos Aires, y acá quedan las cuentas.»' : DE_INGLESES[g.oficio] ?? '«De noche se oye cantar en otro idioma. Uno cierra la ventana.»';
  const elegir = g.oficio === 'aguatero' && !va && !m.gesta.hizo.includes('aguaInglesa');
  return de(e, 'Los ingleses', [p(dicho)], elegir ? [si('negarAgua', 'Ni agua'), si('venderAgua', 'Venderles un viaje')] : []);
};

// ---------- La Agraciada ----------
const playa: Vista = (m, e) => {
  if (!nocheDeLaPlaya(m.minuto)) return de(e, 'La playa', [p('En la playa no queda nadie.')]);
  const falta = hastaElDesembarco(m.minuto);
  if (falta) return de(e, 'La playa', [p('«Bajito. Ni fuego ni pitada. Esperamos gente de la otra banda.»')], [si('esperarPlaya', 'Sentarte a esperar')]);
  const dado = m.gesta.hizo.includes('caballoPlaya');
  return de(e, 'La playa', [
    p('«Lavalleja, Oribe, Zufriategui, Freire, Sierra, Joaquín Artigas, Dionisio Oribe y más.»'),
    p('«Treinta y tres, dicen. Contalos vos, de noche.»'),
  ], dado ? [] : [si('darCaballo', 'Dar un caballo', caballosEnLaPlaya(m) ? '' : 'no tenés', caballosEnLaPlaya(m) > 0)]);
};
/** El dato, antes de la noche. */
const dondePlaya: Vista = (m, e) => {
  const g = conQuien(m, e);
  const punto = laPlaya().pos;
  return de(e, 'La playa', [p(g ? `«En la Agraciada van a hacer falta caballos, de noche, en abril. Es para el ${haciaDonde(g.pos, punto)}. Yo no dije nada.»` : '«No sé nada.»')]);
};

// ---------- Las Misiones ----------
const familias: Vista = (m, e) => de(e, 'La familia', [
  p('«Venimos de las Misiones. Trajimos los santos de la iglesia y lo que entró en la carreta.»'),
], [si('ayudarFamilia', 'Darles comida', '', comidaQueDar(m) >= 0)]);

const VISTAS: Record<string, Vista> = { columna, vuelve, compartir, suerte, generos, diario, ingleses, playa, familias, dondeColumna, dondePlaya };

export const deHechos: Vista = (m, e) => (VISTAS[e.vista] ?? columna)(m, e);

/** Botones que se suman a la charla con quien. Los id empiezan con 'hechos-'. */
export function botonesHechos(m: Mundo, quien: string): Opcion[] {
  const g = m.gente.find((q) => q.quien === quien);
  if (!g) return [];
  const r: Opcion[] = [];
  const k = mesDe(m.minuto);
  const reparte = g.oficio === 'alcalde' || g.oficio === 'cura';
  if (reparte && (sePide(m.minuto) || seRevalida(m) || m.gesta.tierra.estado === 'plazo')) r.push({ id: 'hechos-suerte', rotulo: 'La tierra', destacado: true });
  if (hayIngleses(m.minuto) && g.sitio === 'intramuros') r.push({ id: 'hechos-ingleses', rotulo: 'Los ingleses' });
  if (enMarcha(m.minuto)) r.push({ id: 'hechos-dondeColumna', rotulo: 'La columna' });
  // Solo de boca en boca, y solo por la zona.
  if (k >= PLAYA.mes - 1 && k <= PLAYA.mes && dist(g.pos, laPlaya().pos) < 12000 && g.oficio !== 'soldado') r.push({ id: 'hechos-dondePlaya', rotulo: 'La playa' });
  return r;
}
