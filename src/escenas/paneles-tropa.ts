/** Paneles de la pieza «tropa»: la gente del campamento y la partida que requisa. Sin Phaser. */
import { NOMBRE_ROL, ROLES, TAREA_DICHA, loQueDice, type Rol } from '../sim/charla-tropa.ts';
import { ayudan } from '../sim/seguidores.ts';
import { MINUTOS_DIA } from '../sim/tiempo.ts';
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import { PLAZOS_ENGANCHE } from '../sim/tipos-tropa.ts';
import type { Mundo } from '../sim/tipos.ts';
import { campamentoCerca } from '../sim/tropa.ts';
import { cobrable, pagaDelMes, porQueNoEnganchar, porQueNoLicencia } from '../sim/tropa-enganche.ts';
import { mensaje, reales } from './paneles-comun.ts';
import type { Opcion, Panel, Parrafo } from './paneles.ts';

const p = (texto: string, tono?: Parrafo['tono']): Parrafo => (tono ? { texto, tono } : { texto });
const de = (e: EstadoCampana, titulo: string, parrafos: Parrafo[], lista: Opcion[] = [], pie: Opcion[] = [{ id: 'chau', rotulo: 'Chau' }]): Panel =>
  ({ titulo, parrafos: [...parrafos, ...mensaje(e.mensaje)], lista, pie, cerrar: true });
const meses = (n: number): string => `${n} ${n === 1 ? 'mes' : 'meses'}`;

function requisa(m: Mundo, e: EstadoCampana): Panel {
  const q = m.tropa.requisa;
  if (!q) return de(e, 'La partida', [p('Ya se fueron. Quedó el polvo.')]);
  const pide = [q.vacas ? `${q.vacas} ${q.vacas === 1 ? 'vaca' : 'vacas'}` : '', q.caballos ? `${q.caballos} ${q.caballos === 1 ? 'caballo' : 'caballos'}` : ''].filter(Boolean).join(' y ');
  return de(e, 'La partida', [p(`«Por orden superior: ${pide}. Va con vale.»`)], [
    { id: 'requisa:dar', rotulo: 'Darlos', detalle: 'con vale' },
    { id: 'requisa:discutir', rotulo: 'Discutir', detalle: 'quizá la mitad' },
    { id: 'requisa:plantarse', rotulo: 'Plantarte', detalle: ayudan(m) ? 'con tu gente' : 'sin nadie al lado', tenue: !ayudan(m), activo: !!ayudan(m) },
  ], []);
}

function sargento(m: Mundo, e: EstadoCampana): Panel {
  const c = campamentoCerca(m)!;
  const q = m.tropa.enganche;
  if (q?.bando === c.bando) {
    const quedan = Math.max(0, Math.ceil((q.hasta - m.minuto) / MINUTOS_DIA));
    const licencia = porQueNoLicencia(m);
    return de(e, NOMBRE_ROL.sargento, [
      p(q.orden ? TAREA_DICHA[q.orden.clase].orden : '«Por ahora nada. No se acostumbre.»'),
      p(`Te quedan ${meses(quedan)}. Faltas: ${q.faltas}.`, 'tenue'),
    ], [{ id: 'licencia', rotulo: 'Pedir licencia', detalle: licencia ? 'todavía no' : 'ir al rancho', tenue: !!licencia }]);
  }
  const no = porQueNoEnganchar(m, c.bando);
  if (no) return de(e, NOMBRE_ROL.sargento, [p(no)]);
  return de(e, NOMBRE_ROL.sargento, [p('«Ración, lugar en el fogón y paga. La paga, prometida.»')],
    PLAZOS_ENGANCHE.map((n) => ({ id: `enganchar:${n}`, rotulo: n === 6 ? 'Por seis meses' : 'Por un año', detalle: `${reales(pagaDelMes(m, c.bando))} por mes` })));
}

function pagador(m: Mundo, e: EstadoCampana): Panel {
  const c = campamentoCerca(m)!;
  const q = m.tropa.enganche?.bando === c.bando ? m.tropa.enganche : null;
  const vales = m.tropa.vales.filter((v) => v.bando === c.bando);
  const lista: Opcion[] = [];
  if (q) lista.push({ id: 'cobrar', rotulo: 'Cobrar', detalle: cobrable(m) ? reales(cobrable(m)) : 'sin caja', tenue: !cobrable(m) });
  if (vales.length) lista.push({ id: 'vales', rotulo: 'Presentar vales', detalle: reales(vales.reduce((s, v) => s + v.reales, 0)) });
  return de(e, NOMBRE_ROL.pagador, [p(loQueDice(m, 'pagador', c.jefe)[0]!), ...(q ? [p(`Te deben ${reales(q.debe)}.`, 'tenue')] : [])], lista);
}

export function deTropa(m: Mundo, e: EstadoCampana): Panel {
  if (e.vista === 'requisa') return requisa(m, e);
  const c = campamentoCerca(m);
  const rol: Rol = ROLES.find((r) => r === e.dato) ?? 'sargento';
  if (!c) return de(e, 'El campamento', [p('Quedó lejos para conversar.')]);
  if (e.vista === 'irse') return de(e, NOMBRE_ROL.volvedor, [p('«Si nos vamos, no hay vuelta. Van a buscarnos.»'), p('Va a quedar anotado como deserción.', 'alerta')],
    [{ id: 'desertar', rotulo: 'Irte esta noche' }], [{ id: 'volver', rotulo: 'Mejor no' }]);
  if (rol === 'sargento') return sargento(m, e);
  if (rol === 'pagador') return pagador(m, e);
  const titulo = rol === 'jefe' ? c.jefe : NOMBRE_ROL[rol];
  const lista: Opcion[] = rol === 'curandera' ? [{ id: 'curar', rotulo: 'Que te cure' }]
    : rol === 'volvedor' && m.tropa.enganche?.bando === c.bando ? [{ id: 'ver:irse', rotulo: 'Irte con él' }] : [];
  return de(e, titulo, loQueDice(m, rol, c.jefe).map((t) => p(t)), lista);
}

/** Botones que se suman a la charla con quien. La gente del campamento tiene la suya. */
export const botonesTropa = (_m: Mundo, _quien: string): Opcion[] => [];
