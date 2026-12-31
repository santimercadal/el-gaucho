/** Paneles de la pieza «alambre». */
import { precioCampo, precioMedianero, tienePapelViejo, vacasPropias } from '../sim/alambre-campo.ts';
import { capatazCerca, porQueNoContratar } from '../sim/alambre-obra.ts';
import { capataz, saludo } from '../sim/charla-alambre.ts';
import { CAMPO, OBRA } from '../sim/numeros-alambre.ts';
import { MINUTOS_DIA, fechaDe } from '../sim/tiempo.ts';
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import { mensaje, reales } from './paneles-comun.ts';
import type { Opcion, Panel, Parrafo } from './paneles.ts';

const p = (texto: string, tono?: Parrafo['tono']): Parrafo => (tono ? { texto, tono } : { texto });
const si = (id: string, rotulo: string, detalle = '', puede = true): Opcion => ({ id, rotulo, detalle, tenue: !puede });
const de = (e: EstadoCampana, titulo: string, parrafos: Parrafo[], lista: Opcion[] = []): Panel =>
  ({ titulo, parrafos: [...parrafos, ...mensaje(e.mensaje)], lista, pie: [{ id: 'volver', rotulo: 'Volver' }], cerrar: true });

function cuadrilla(m: Mundo, e: EstadoCampana): Panel {
  const c = capatazCerca(m);
  if (!c) return de(e, 'La cuadrilla', [p('Ya guardaron las palas.')]);
  const no = porQueNoContratar(m);
  return de(e, capataz(c.id), [p(no ?? saludo(c.id, Math.floor(m.minuto / MINUTOS_DIA))), ...(no ? [] : [p('Se mantiene apretado para cada paso. Al estirar, se suelta a tiempo.', 'tenue')])],
    [si('contratar', 'Alambrar una cuadra', reales(OBRA.paga), !no)]);
}

function mayordomo(m: Mundo, e: EstadoCampana): Panel {
  const c = m.alambre.campo;
  const { plata } = m.jugador;
  const tenes = p(`Tenés ${reales(plata)}.`, 'tenue');
  const hablar = c.discutio ? [] : [si('discutir', 'Discutir el precio')];
  if (c.estado === 'medianero') {
    const cuanto = precioMedianero(m);
    return de(e, 'El medianero', [p(fechaDe(m.minuto).anio < CAMPO.codigo ? '«Papel tiene, no se discute. El alambre va por el medio de los dos. Ley que lo obligue no hay: se lo pido como vecino.»' : '«Papel tiene, no se discute. El alambre va por el medio de los dos y se paga a medias. Lo dice el Código Rural.»'), tenes], [
      si('pagar', 'Pagar tu parte', reales(cuanto), plata >= cuanto), si('vacas', 'Pagar con vacas', `${CAMPO.vacas} de las tuyas`, vacasPropias(m).length >= CAMPO.vacas), ...hablar]);
  }
  if (c.estado === 'oferta' || c.estado === 'plantado') {
    const cuanto = precioCampo(m);
    const dice = c.estado === 'plantado' ? '«Sigue acá. El patrón también. Le repito las cuentas.»'
      : tienePapelViejo(m) ? '«Ese papel es de 1815. Muy lindo. El de la estancia es de este año, y tiene sello.»' : '«Este campo tiene dueño, y ahora tiene alambre. A usted lo encontramos del lado de adentro.»';
    return de(e, 'El mayordomo', [p(dice), tenes], [
      si('puestero', 'Quedarte de puestero', `${reales(CAMPO.puestero)} por mes`), si('comprar', 'Comprar el campo', reales(cuanto), plata >= cuanto),
      si('irse', 'Irte con la plata', `${reales(CAMPO.irse)}, dos meses`), ...(c.estado === 'oferta' ? [si('plantarse', 'Plantarte')] : []), ...hablar]);
  }
  return de(e, 'El mayordomo', [p('Se fue. No saludó.')]);
}

export const deAlambre = (m: Mundo, e: EstadoCampana): Panel => (e.vista === 'cuadrilla' ? cuadrilla(m, e) : mayordomo(m, e));
/** Botones que se suman a la charla con quien. Las porteras se pagan en cualquier estancia: se lo cuentan todo. */
export const botonesAlambre = (m: Mundo, quien: string): Opcion[] =>
  (m.alambre.debe > 0 && ['puestero', 'estanciera'].includes(m.gente.find((g) => g.quien === quien)?.oficio ?? '') ? [{ id: 'alambre-porteras', rotulo: 'Pagar las porteras', detalle: reales(m.alambre.debe), tenue: m.jugador.plata < m.alambre.debe }] : []);
