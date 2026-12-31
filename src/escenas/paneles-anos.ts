/** Paneles de la pieza «anos»: dejar correr los años, quien está a la puerta y el libro. Sin Phaser. */
import { candidatos, elViejo, hayLibro, lugarPara, puedeSaltar, type Candidato } from '../sim/anos.ts';
import { LLEGA } from '../sim/anos-salto.ts';
import { dondeEstoy } from '../sim/carta.ts';
import { SALUDOS_VIEJO, anosEnLetras, tresRenglones } from '../sim/charla-anos.ts';
import { aspectoDeHoy, edadDe } from '../sim/familia.ts';
import { SALTO } from '../sim/numeros-anos.ts';
import { MESES, MINUTOS_DIA, fecha, fechaDe } from '../sim/tiempo.ts';
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import { mayuscula, mensaje } from './paneles-comun.ts';
import type { Opcion, Panel, Parrafo } from './paneles.ts';

type Vista = (m: Mundo, e: EstadoCampana) => Panel;
const p = (texto: string, tono?: Parrafo['tono']): Parrafo => (tono ? { texto, tono } : { texto });
const VOLVER: Opcion = { id: 'volver', rotulo: 'Volver' };
const de = (e: EstadoCampana, titulo: string, parrafos: Parrafo[], lista: Opcion[] = [], pie: Opcion[] = [VOLVER]): Panel =>
  ({ titulo, parrafos: [...parrafos, ...mensaje(e.mensaje)], lista, pie, cerrar: true });
const cuantos = (m: Mundo): string => anosEnLetras(SALTO.anio - fecha(m).anio);
const noSePuede = (e: EstadoCampana): Panel => de(e, 'Dejar correr los años', [p('Hace falta estar en la puerta de tu rancho o al lado de un fogón.')]);

// ---------- El salto ----------
const salto: Vista = (m, e) => (!puedeSaltar(m) ? noSePuede(e) : de(e, 'Dejar correr los años', [
  p(`Hasta marzo de 1872. Son ${cuantos(m)} años, de una vez.`),
  p('Queda', 'titulo'), p('Lo que levantaste, las cruces, lo enterrado, la marca, los papeles de la tierra y el nombre.'),
  p('No queda', 'titulo'), p('Los caballos, el perro, quien te sigue, los bandos, las deudas y lo que llevás encima. De tus vacas, unas pocas.'),
  p('Después no sos vos: sigue alguien de los tuyos.', 'tenue'),
], [], [VOLVER, ...(hayLibro(m) ? [{ id: 'libro', rotulo: 'Lo que quedó' }] : []), { id: 'quien', rotulo: 'Ver quién sigue', destacado: true }]));

const quien: Vista = (m, e) => (!puedeSaltar(m) ? noSePuede(e)
  : de(e, 'Quién sigue', [p('En 1872, en este mismo rancho:')], candidatos(m).map((c) => ({ id: `c:${c.clave}`, rotulo: c.nombre, detalle: `${edadDe(c.nacio, LLEGA)} años` })), [{ id: 'atras', rotulo: 'Volver' }]));

const con = (m: Mundo, e: EstadoCampana): Candidato | undefined => (puedeSaltar(m) ? candidatos(m).find((c) => c.clave === e.dato) : undefined);
const sigue: Vista = (m, e) => {
  const c = con(m, e);
  if (!c) return noSePuede(e);
  return { ...de(e, c.nombre, [p(c.detalle), p(`Te despertás en marzo de 1872, y sos ${c.nombre}.`)], [], [{ id: 'quien', rotulo: 'Ver a los demás' }, { id: 'seguro', rotulo: 'Dejar correr los años', destacado: true }]), retrato: true, cara: { aspecto: c.aspecto } };
};
const seguro: Vista = (m, e) => {
  const c = con(m, e);
  if (!c) return noSePuede(e);
  return de(e, '¿Seguro?', [p(`Van a pasar ${cuantos(m)} años y no hay vuelta.`, 'titulo'), p('Lo que no hiciste con esta vida, queda sin hacer.')], [], [{ id: 'no', rotulo: 'Todavía no' }, { id: 'saltar', rotulo: 'Que pasen', destacado: true }]);
};
const ELLA = { ella: 'nieta', el: 'nieto' } as const;
const llegada: Vista = (m) => {
  const desde = fechaDe(m.anos.salto ?? m.minuto).anio;
  const antes = m.anos.vidas.at(-1);
  const g = m.yo.genero ?? 'el';
  const directo = !!antes && m.yo.padres.includes(antes.id);
  const v = elViejo(m);
  const lazo = directo ? (g === 'ella' ? 'hija' : 'hijo') : ELLA[g];
  const f = fecha(m);
  return {
    titulo: `${mayuscula(MESES[f.mes]!)} de ${f.anio}`,
    parrafos: [
      ...tresRenglones(desde).map((t) => p(t)),
      p(`Sos ${m.nombre}, ${lazo} de ${antes?.nombre ?? 'esta casa'}. Tenés ${edadDe(m.yo.nacio, m.minuto)} años.`, 'titulo'),
      p(antes && antes.murio !== null ? `${antes.nombre} murió en ${fechaDe(antes.murio).anio}. La cruz está al costado del rancho.` : v ? `${v.nombre} está afuera, con el mate.` : 'El rancho sigue en pie.'),
      ...(v && !v.propio ? [p(`${v.nombre}, ${v.genero === 'ella' ? 'tu madre' : 'tu padre'}, está a la puerta con el mate.`)] : []),
    ],
    lista: [], pie: [{ id: 'amanecer', rotulo: 'Salir a la puerta', destacado: true }], cerrar: false,
  };
};

// ---------- A la puerta ----------
/** Cómo se lo nombra. Si no quedó anotado, no se inventa. */
function lazoViejo(m: Mundo): string {
  const v = m.anos.viejo!;
  const s = (ella: string, el: string, otro: string): string => (v.genero === 'ella' ? ella : v.genero === 'el' ? el : otro);
  if (m.yo.padres.includes(v.id)) return s('Tu madre', 'Tu padre', 'Quien te crió');
  return v.propio ? s('Tu abuela', 'Tu abuelo', 'De tus abuelos') : 'De la casa';
}
const viejo: Vista = (m, e) => {
  const v = elViejo(m);
  if (!v || v.fin !== null) return de(e, 'La puerta', [p('No hay nadie en el banco.')]);
  const nacio = m.personas.find((q) => q.id === v.id)!.nacio;
  const saludo = SALUDOS_VIEJO[Math.floor(m.minuto / MINUTOS_DIA) % SALUDOS_VIEJO.length]!;
  return { ...de(e, v.nombre, [p(`${lazoViejo(m)}, ${edadDe(nacio, m.minuto)} años.`, 'tenue'), p(e.dato ?? saludo)], [], [{ id: 'contar', rotulo: e.dato ? 'Que cuente otra' : 'Que cuente algo de antes', destacado: true }, { id: 'volver', rotulo: 'Dejar el mate' }]),
    retrato: true, cara: { aspecto: aspectoDeHoy(v.aspecto, nacio, m.minuto) } };
};
const LUGARES = [['rancho', 'Al costado del rancho', 'Con los demás'], ['arbol', 'Abajo de un árbol', 'Hay sombra'], ['agua', 'Cerca del agua', 'Se oye el arroyo']] as const;
const entierro: Vista = (m, e) => {
  const v = m.anos.viejo;
  if (!v || v.fin === null) return de(e, 'El entierro', [p('Ya está.')]);
  return de(e, v.nombre, [p('No amaneció. El mate está frío y el banco, en su lugar.'), p('¿Dónde le hacés lugar?', 'titulo')], LUGARES.filter(([id]) => lugarPara(m, id)).map(([id, rotulo, detalle]) => ({ id: `en:${id}`, rotulo, detalle })), [{ id: 'volver', rotulo: 'Todavía no' }]);
};

// ---------- El libro ----------
const libro: Vista = (m, e) => {
  const { vidas } = m.anos;
  if (!vidas.length) return de(e, 'Lo que quedó', [p('Está en blanco.')]);
  const i = Math.min(vidas.length - 1, Math.max(0, Number(e.dato) || 0));
  const v = vidas[i]!;
  const anio = (minuto: number): number => fechaDe(minuto).anio;
  const pie: Opcion[] = [...(i > 0 ? [{ id: `hoja:${i - 1}`, rotulo: 'Anterior' }] : []), ...(i < vidas.length - 1 ? [{ id: `hoja:${i + 1}`, rotulo: 'Siguiente' }] : []), VOLVER];
  return { ...de(e, 'Lo que quedó', [
    p(v.nombre, 'titulo'), p(`${anio(v.nacio)} a ${v.murio === null ? 'hoy' : anio(v.murio)}`, 'tenue'), p(v.de), ...(v.vida ? [p(v.vida)] : []),
    ...v.hechos.map((h) => p(`«${h}»`)),
    p(v.murio === null ? 'Está a la puerta, con el mate.' : v.donde ? `Descansa: ${dondeEstoy(m, v.donde)}.` : 'No se sabe dónde quedó.', 'tenue'),
    ...(i === vidas.length - 1 ? [p(`Las hojas que siguen están en blanco. Son para ${m.nombre}.`, 'tenue')] : []),
  ], [], pie), retrato: true, cara: { aspecto: v.murio === null ? aspectoDeHoy(v.aspecto, v.nacio, m.minuto) : aspectoDeHoy(v.aspecto, v.nacio, v.murio) } };
};

const VISTAS: Record<string, Vista> = { salto, quien, sigue, seguro, llegada, viejo, entierro, libro };
export const deAnos = (m: Mundo, e: EstadoCampana): Panel => (Object.hasOwn(VISTAS, e.vista) ? VISTAS[e.vista]!(m, e) : de(e, '…', []));
/** Botones que se suman a la charla con quien: ninguno. El apellido sale solo en lo que dicen. */
export const botonesAnos = (_m: Mundo, _quien: string): Opcion[] => [];
/** Lo que se suma al pie del almanaque. */
export const botonesAlmanaque = (m: Mundo): Opcion[] => [...(puedeSaltar(m) ? [{ id: 'anos-salto', rotulo: 'Dejar correr los años' }] : []), ...(hayLibro(m) ? [{ id: 'anos-libro', rotulo: 'Lo que quedó' }] : [])];
