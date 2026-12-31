/** Paneles de la pieza «guerra»: presentarse, la gente de la fila, los rendidos y el encierro. Sin Phaser. */
import type { Aspecto } from '../arte/personaje.ts';
import { BANDO_PELEA, NOMBRE_PAPEL, ROTULO_PAPEL, diceVoz, nombreDeVoz, parteDe } from '../sim/charla-guerra.ts';
import { CARAS_PELEA, papelesDe, puestoDe, type Momento } from '../sim/guerra-campo.ts';
import { cuentaDe, porQueNoEntrar, porQueNoPapel } from '../sim/guerra-cierre.ts';
import { NOMBRE_GRADO, faltaPalabra, gradoDe } from '../sim/guerra-grado.ts';
import { campoVivo } from '../sim/guerra-mano.ts';
import { chanceFuga, deNoche, dichoPreso, puedeServir, yaProbo } from '../sim/guerra-preso.ts';
import { animoDe } from '../sim/guerra-soldados.ts';
import { dist } from '../sim/lugares.ts';
import { RADIO } from '../sim/numeros.ts';
import { MINUTOS_DIA, mesDe } from '../sim/tiempo.ts';
import type { EstadoCampana } from '../sim/tipos-campana.ts';
import type { EnCurso, Papel, Soldado } from '../sim/tipos-guerra.ts';
import type { Mundo } from '../sim/tipos.ts';
import { mayuscula, mensaje } from './paneles-comun.ts';
import type { Opcion, Panel, Parrafo } from './paneles.ts';

const p = (texto: string, tono?: Parrafo['tono']): Parrafo => (tono ? { texto, tono } : { texto });
const CHAU: Opcion = { id: 'chau', rotulo: 'Chau' };
type Extra = { lista?: Opcion[]; pie?: Opcion[]; retrato?: Aspecto };
const de = (e: EstadoCampana, titulo: string, parrafos: Parrafo[], { lista = [], pie = [CHAU], retrato }: Extra = {}): Panel =>
  ({ titulo, parrafos: [...parrafos, ...mensaje(e.mensaje)], lista, pie, cerrar: true, ...(retrato ? { cara: { aspecto: retrato } } : {}) });

const DETALLE: Record<Papel, string> = { lanza: 'a la carga', pie: 'cuerpo a cuerpo', caballada: 'atrás', heridos: 'con la carreta' };
function oficial(m: Mundo, e: EstadoCampana, k: Momento, b: EnCurso, s: Soldado): Panel {
  const { lado } = puestoDe(k.q.id, s.n)!;
  const titulo = nombreDeVoz(k.q, s.n);
  const retrato = CARAS_PELEA.jefe;
  const van = mayuscula(BANDO_PELEA(k.q.lados[lado], k.q.mes));
  const cuenta = `${van} son ${k.q.hombres[lado]}. Enfrente, ${k.q.hombres[1 - lado]!}.`;
  if (k.fase === 'despues') return de(e, titulo, [p(k.q.gana === lado ? '«Ganamos. Ahora hay que contar, que es la parte larga.»' : '«Se perdió. No me pregunte nada hoy.»')], { retrato });
  const no = porQueNoEntrar(m, k, lado);
  if (no) return de(e, titulo, [p(no)], { retrato });
  const c = cuentaDe(m, k.q, lado);
  const g = c ? gradoDe(m, c) : 0;
  const parrafos = [p(parteDe(k.q, lado)), p(cuenta, 'tenue')];
  if (b.papel) parrafos.push(p(`Estás ${NOMBRE_PAPEL[b.papel]}. Todavía podés cambiar.`, 'tenue'));
  if (k.fase !== 'junta') parrafos.push(p(`Ánimo de los tuyos: ${animoDicho(animoDe(m, k, lado))}.`, 'tenue'));
  if (c && g) parrafos.push(p(`Acá sos ${NOMBRE_GRADO[g]}.${faltaPalabra(m, c) ? ' Para más, te falta saber mandar.' : ''}`, 'tenue'));
  const lista = papelesDe(k.q.lados[lado]).filter((q) => q !== b.papel).map((q): Opcion => ({ id: `presentarse:${s.n}:${q}`, rotulo: ROTULO_PAPEL[q], detalle: !porQueNoPapel(m, q) ? DETALLE[q] : porQueNoPapel(m, 'pie') ? 'así, no' : 'te falta caballo', tenue: porQueNoPapel(m, q) !== null }));
  return de(e, titulo, parrafos, { lista, pie: [{ id: 'chau', rotulo: b.papel ? 'Listo' : 'Mirar de lejos' }], retrato });
}
const animoDicho = (n: number): string => (n >= 70 ? 'firmes' : n >= 50 ? 'aguantan' : n >= 30 ? 'aflojan' : 'por quebrarse');

function voz(e: EstadoCampana, k: Momento, s: Soldado): Panel {
  const q = puestoDe(k.q.id, s.n)!;
  const momento = k.fase !== 'despues' ? 'antes' : k.q.gana === q.lado ? 'gano' : 'perdio';
  const vuelta = Number(e.dato?.split(':')[1] ?? 0) || 0;
  return de(e, nombreDeVoz(k.q, s.n), [p(diceVoz(k.q, s.n, momento, vuelta)), p(`Está con ${BANDO_PELEA(k.q.lados[q.lado], k.q.mes)}.`, 'tenue')],
    { retrato: CARAS_PELEA[q.cara], lista: momento === 'antes' && vuelta < 2 ? [{ id: `mas:${s.n}:${vuelta + 1}`, rotulo: 'Seguir conversando' }] : [] });
}

function rendido(e: EstadoCampana, k: Momento, b: EnCurso, s: Soldado): Panel {
  const q = puestoDe(k.q.id, s.n)!;
  if (s.estado !== 'rendido' || s.atendido) return de(e, 'El rendido', e.mensaje ? [] : [p('Ya está decidido.')], { pie: [{ id: 'chau', rotulo: 'Irte' }] });
  return de(e, 'El rendido', [p('Tiene las manos levantadas. Te mira las manos a vos.'), p('Los de los dos lados están mirando.', 'tenue')], {
    retrato: CARAS_PELEA[q.cara], pie: [{ id: 'chau', rotulo: 'Dejarlo ahí' }],
    lista: [{ id: `rendido:${s.n}:perdonar`, rotulo: 'Que se siente con los otros' }, { id: `rendido:${s.n}:soltar`, rotulo: 'Que se vaya', detalle: b.lado === null ? '' : 'los tuyos lo ven' }, { id: `ver:rematar:${s.n}`, rotulo: 'Rematarlo', tenue: true }],
  });
}

function preso(m: Mundo, e: EstadoCampana): Panel {
  const q = m.guerra.preso;
  if (!q) return de(e, 'Afuera', e.mensaje ? [] : [p('Ya no te tiene nadie.')], { pie: [{ id: 'chau', rotulo: 'Irte' }] });
  const quedan = Math.max(1, Math.ceil((q.hasta - m.minuto) / MINUTOS_DIA));
  const noche = deNoche(m);
  const lista: Opcion[] = [
    { id: 'fugarse', rotulo: 'Escaparte', detalle: !noche ? 'de noche' : yaProbo(m) ? 'hoy ya probaste' : chanceFuga(m) >= 0.6 ? 'se puede' : 'difícil', tenue: !noche || yaProbo(m) },
    ...(noche ? [] : [{ id: 'noche', rotulo: 'Esperar la noche' }]),
    { id: 'conversar', rotulo: 'Hablar con el que te cuida' },
    ...(puedeServir(m) ? [{ id: 'servir', rotulo: 'Servir con ellos', detalle: 'dos meses' }] : []),
    { id: 'esperar', rotulo: 'Esperar el canje', detalle: quedan === 1 ? 'un mes' : `${quedan} meses` },
  ];
  const lugar = `Te tienen ${BANDO_PELEA(q.bando, mesDe(q.desde))}. Un poste, un cuero y un fogón que no es tuyo.`;
  return { titulo: 'Entre los presos', cerrar: false, lista, pie: [{ id: 'menu', rotulo: 'Menú' }], parrafos: [p(lugar), ...mensaje(e.mensaje || dichoPreso(m))] };
}

export function deGuerra(m: Mundo, e: EstadoCampana): Panel {
  if (e.vista === 'preso') return preso(m, e);
  const v = campoVivo(m);
  const s = v?.b.gente[Number(e.dato?.split(':')[0])];
  if (!v || !s || dist(s.pos, m.jugador.pos) > RADIO.trato + 20) return de(e, 'El campo', e.mensaje ? [] : [p('Quedó lejos para conversar.')]);
  if (e.vista === 'rendido') return rendido(e, v.k, v.b, s);
  if (e.vista === 'rematar') return de(e, 'El rendido', [p('Está con las manos levantadas.'), p('No se te va a olvidar, ni a los que miran.', 'alerta')],
    { lista: [{ id: `rendido:${s.n}:rematar`, rotulo: 'Rematarlo' }], pie: [{ id: 'volver', rotulo: 'No' }] });
  return e.vista === 'oficial' ? oficial(m, e, v.k, v.b, s) : voz(e, v.k, s);
}
/** La gente de la pelea tiene su propia charla. */
export const botonesGuerra = (_m: Mundo, _quien: string): Opcion[] => [];
