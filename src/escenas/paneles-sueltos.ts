/** Paneles de la pieza «sueltos»: la gente del rancherío y su fogón. */
import { cuanto, haciaDonde } from '../sim/charla-pais.ts';
import { ALCAHUETE, TRAMA } from '../sim/charla-sueltos.ts';
import { rancho } from '../sim/casas.ts';
import { DAR } from '../sim/numeros-sueltos.ts';
import { SITIOS, abierto, nombreSitio } from '../sim/sitios.ts';
import { comidaQueDar, delatado, esNoche, porQueNoFogon, rancherioCerca, vecinosDe } from '../sim/sueltos.ts';
import { sueltoDe, type Suelto } from '../sim/sueltos-gente.ts';
import { MINUTOS_DIA, fechaDe } from '../sim/tiempo.ts';
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import { mensaje, reales } from './paneles-comun.ts';
import type { Opcion, Panel, Parrafo } from './paneles.ts';

const p = (texto: string, tono?: Parrafo['tono']): Parrafo => (tono ? { texto, tono } : { texto });
const si = (id: string, rotulo: string, detalle = '', puede = true): Opcion => ({ id, rotulo, detalle, tenue: !puede });
const de = (e: EstadoCampana, titulo: string, parrafos: Parrafo[], lista: Opcion[] = [], volver = false): Panel =>
  ({ titulo, parrafos: [...parrafos, ...mensaje(e.mensaje)], lista, pie: volver ? [{ id: 'volver', rotulo: 'Volver' }] : [], cerrar: true });

export const edadDe = (m: Mundo, q: Suelto): number => q.que.edad + Math.max(0, fechaDe(m.minuto).anio - 1876);

/** Lo que se oye: la faena de la temporada y la estancia más a mano. */
export function dondeHayTrabajo(m: Mundo): string {
  const { mes, anio } = fechaDe(m.minuto);
  const faena = mes === 9 || mes === 10 ? 'Se está esquilando.' : mes === 3 || mes === 4 || mes === 8 ? 'Andan en la yerra.' : mes === 11 || mes === 0 ? 'Están cortando trigo.' : 'Ahora, faena de estancia, poca. Preguntale al que arrea por el camino.';
  const { pos } = m.jugador;
  const lejos = (q: { pos: { x: number; y: number } }): number => Math.hypot(q.pos.x - pos.x, q.pos.y - pos.y);
  const s = SITIOS.filter((q) => q.clase === 'estancia' && abierto(q, anio)).sort((a, b) => lejos(a) - lejos(b))[0];
  return `«${faena}${s ? ` Probá en ${nombreSitio(s, anio)}, para el ${haciaDonde(pos, s.pos)}, ${cuanto(pos, s.pos)}.` : ''} Con eso tenés papel por un tiempo.»`;
}

const gente = (m: Mundo, e: EstadoCampana): Panel => {
  const q = sueltoDe(e.dato ?? '');
  if (!q || rancherioCerca(m, 260) !== q.k || !vecinosDe(m, q.k).some((v) => v.id === q.id)) return de(e, 'El rancherío', [p('Ya no está por acá.')]);
  if (delatado(m, q.k)) return de(e, q.nombre, [p(ALCAHUETE[q.n % ALCAHUETE.length]!)]);
  if (e.vista === 'trabajo') return de(e, q.nombre, [p(dondeHayTrabajo(m))], [], true);
  if (e.vista === 'trama') {
    return de(e, q.nombre, [p(TRAMA.propone), p('Si se oye, te lo cobran.', 'tenue')], m.sueltos.salida ? [] : [
      si('voy', 'Vamos'), si('negar', 'Ni loco'), si('soplar', 'Contárselo a la partida', 'no se olvidan'),
    ], true);
  }
  const dia = Math.floor(m.minuto / MINUTOS_DIA) + Math.floor((m.minuto % MINUTOS_DIA) / 240);
  const lista = [
    si('comida', 'Convidar comida', '', comidaQueDar(m) >= 0),
    si('plata', `Darle ${reales(DAR.reales[0])}`, '', m.jugador.plata >= DAR.reales[0]),
    si('mucha', `Darle ${reales(DAR.reales[1])}`, '', m.jugador.plata >= DAR.reales[1]),
    si('ver-trabajo', '¿Dónde hay trabajo?'),
    ...(q.que.cuatrea && esNoche(m.minuto) && !m.sueltos.salida ? [si('ver-trama', '¿Qué andan tramando?')] : []),
    ...(q.que.suma ? [si('sumar', 'Que se venga a tu rancho', rancho(m) ? '' : 'no tenés rancho', !!rancho(m))] : []),
  ];
  return de(e, q.nombre, [
    p(`${edadDe(m, q)} años. Fue ${q.que.fuiste}.`, 'tenue'),
    p(q.que.dice[(dia + q.k) % 3]!),
    ...(m.sueltos.dados[q.id] ? [p('Se acuerda de lo que le diste.', 'tenue')] : []),
    p(`Quedó afuera: ${q.que.porQue}`, 'tenue'),
    p(`Quiere: ${q.que.quiere}`, 'tenue'),
  ], lista);
};

const fogon = (m: Mundo, e: EstadoCampana): Panel => {
  const k = rancherioCerca(m, 260);
  if (k < 0) return de(e, 'El fogón', [p('Quedó atrás.')]);
  const no = porQueNoFogon(m, k);
  return de(e, 'El fogón', [p('Latas, barro, cuero viejo y una olla que no se apaga. Los perros son flacos; el humor, no tanto.'), ...(no ? [p(no)] : [])],
    [si('fogon', 'Pedir lugar para la noche', '', !no)]);
};

export const deSueltos = (m: Mundo, e: EstadoCampana): Panel => (e.vista === 'fogon' ? fogon(m, e) : gente(m, e));
/** Botones que se suman a la charla con quien: la gente del rancherío tiene su propio panel. */
export const botonesSueltos = (_m: Mundo, _quien: string): Opcion[] => [];
