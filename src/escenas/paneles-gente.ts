/** Los que te siguen: la lista, cada uno, y cómo se les manda, se les cumple y se les reparte. Sin Phaser. */
import { conHabla } from './habla.ts';
import { nombreCaballo } from '../sim/caballos.ts';
import { HACE, animoDe, fichaDe, nombreDeCompanero, oa, quiereDicho, retratoDe, saberDe } from '../sim/charla-seguidores.ts';
import { PLATA_PEDIDA, REPARTO } from '../sim/numeros-seguidores.ts';
import { caballosParaDar, companero, cupoDeGente, herido, paraEnsenar, porQueNo, tuGente } from '../sim/seguidores.ts';
import { dist } from '../sim/lugares.ts';
import { SABERES, type Companero, type Mundo, type Saber } from '../sim/tipos.ts';
import { enMano, mensaje, reales } from './paneles-comun.ts';
import type { Estado, Opcion, Panel, Parrafo } from './paneles.ts';

type De<T extends Estado['tipo']> = Extract<Estado, { tipo: T }>;
const VOLVER: Opcion = { id: 'volver', rotulo: 'Volver' };

const SABE_DE: Record<Saber, string> = {
  campo: 'de carnear y cuerear', lazo: 'de enlazar', caballo: 'de caballos', manos: 'de trabajar con las manos', palabra: 'de hablar con la gente', 'mañas': 'de mañas', pelea: 'de pelear', monte: 'de monte',
};
function loQueSabe(id: string): string {
  const s = saberDe(id);
  const q = SABERES.filter((k) => s[k] >= 30).sort((a, b) => s[b] - s[a]).slice(0, 2);
  return q.length ? `Sabe ${q.map((k) => SABE_DE[k]).join(' y ')}.` : '';
}
const cerca = (m: Mundo, c: Companero): boolean => c.hace === 'sigue' ? !c.pos || dist(c.pos, m.jugador.pos) < 260 : !!c.pos && dist(c.pos, m.jugador.pos) < 260;

/** El botón para proponérselo, en la mesa o en su lugar. Sin botón, si es de los que no se mueven. */
export const invitar = (m: Mundo, id: string): Opcion[] =>
  (fichaDe(id) || id === 'cosme') && !companero(m, id) ? [{ id: 'proponer', rotulo: 'Venite conmigo', tenue: porQueNo(m, id) !== null }] : [];

const LABORES: readonly [id: 'sigue' | 'rancho' | 'lena' | 'animales' | 'pregunta', rotulo: string, detalle: string][] = [
  ['sigue', 'Vení conmigo', 'ayuda a pelear y a levantar'],
  ['rancho', 'Cuidá el rancho', 'techo, fuego y ladrones'],
  ['lena', 'Traé leña y paja', 'la deja al lado del rancho'],
  ['animales', 'Cuidá los animales', 'amansa y ordeña'],
  ['pregunta', 'Andá a averiguar', 'vuelve mañana'],
];

function uno(m: Mundo, e: De<'tuGente'>, c: Companero): Panel {
  const p = conUno(m, e, c);
  return e.vista === 'mandar' || e.vista === 'caballos' ? p : conHabla(m, { tipo: 'tuyo', id: c.id }, p);
}
function conUno(m: Mundo, e: De<'tuGente'>, c: Companero): Panel {
  const r = retratoDe(c.id);
  const base = { titulo: r.nombre, retrato: true, cara: { aspecto: r.aspecto }, cerrar: true };
  const aca = cerca(m, c);
  if (e.vista === 'mandar') return {
    ...base, parrafos: [{ texto: `${HACE[c.hace]}.`, tono: 'tenue' }, ...mensaje(e.mensaje)],
    lista: LABORES.map(([id, rotulo, detalle]) => ({ id: `m:${id}`, rotulo, detalle, destacado: c.hace === id, activo: c.hace !== id })), pie: [VOLVER],
  };
  if (e.vista === 'caballos') {
    const hay = caballosParaDar(m);
    return {
      ...base, parrafos: [{ texto: hay.length ? '¿Cuál le das? No vuelve.' : 'No tenés ninguno cerca, suelto y sin carga.' }, ...mensaje(e.mensaje)],
      lista: hay.map((q) => ({ id: `k:${q.id}`, rotulo: nombreCaballo(q), detalle: q.mansedumbre >= 100 ? 'manso' : 'redomón' })), pie: [VOLVER],
    };
  }
  if (e.vista === 'despedir') return {
    ...base, parrafos: [{ texto: `¿Que ${r.nombre} siga su camino? Por un par de años no vuelve.`, tono: 'alerta' }, ...mensaje(e.mensaje)],
    lista: [], pie: [{ id: 'no', rotulo: 'No, volver' }, { id: 'despedir-si', rotulo: 'Sí, despedir', destacado: true }],
  };
  const pie: Opcion[] = [];
  if (aca) {
    pie.push({ id: 'mandar', rotulo: 'Pedirle algo' });
    if (herido(m, c)) pie.push({ id: 'curar', rotulo: 'Curar con yuyos', destacado: true });
    if (!c.cumplido && c.quiere === 'plata') pie.push({ id: 'cumplir', rotulo: `Darle ${reales(PLATA_PEDIDA)}`, tenue: m.jugador.plata < PLATA_PEDIDA });
    if (!c.cumplido && c.quiere === 'oficio') pie.push({ id: 'cumplir', rotulo: 'Enseñarle', tenue: !paraEnsenar(m) });
    if (c.caballo < 0) pie.push({ id: 'caballos', rotulo: 'Darle un caballo' });
    pie.push({ id: 'aprender', rotulo: 'Que te enseñe' }, { id: 'despedir', rotulo: 'Despedir' });
  }
  pie.push(VOLVER);
  const estado = [`${HACE[c.hace]}${c.hace === 'sigue' && c.caballo < 0 ? ', a pie' : ''}.`, herido(m, c) ? `Está herid${oa(c.id)}.` : ''].filter(Boolean).join(' ');
  return {
    ...base, lista: [], pie,
    parrafos: [
      { texto: animoDe(c) },
      { texto: `${r.que[0]!.toUpperCase()}${r.que.slice(1)}. ${loQueSabe(c.id)}`, tono: 'tenue' },
      { texto: c.cumplido ? 'Le cumpliste.' : quiereDicho(c) },
      { texto: aca ? estado : `${estado} Está lejos: hay que decírselo de frente.`, tono: herido(m, c) ? 'alerta' : 'tenue' },
      ...mensaje(e.mensaje),
    ],
  };
}

export function deTuGente(m: Mundo, e: De<'tuGente'>): Panel {
  const c = e.quien === undefined ? undefined : companero(m, e.quien);
  if (c) return uno(m, e, c);
  const van = tuGente(m);
  if (e.vista === 'repartir') return {
    titulo: 'Repartir', cerrar: true, lista: [],
    parrafos: [{ texto: `Entre los que están acá, en partes iguales. ${enMano(m)}` }, ...mensaje(e.mensaje)],
    pie: [...REPARTO.opciones.map((n) => ({ id: `r:${n}`, rotulo: reales(n), tenue: m.jugador.plata < n })), VOLVER],
  };
  const parrafos: Parrafo[] = van.length
    ? [{ texto: `${van.length} de ${cupoDeGente(m)}. Comen una vez por día, a la noche: de tu bolsa si van con vos, del rancho si se quedan.`, tono: 'tenue' }]
    : [{ texto: 'Por ahora no te sigue nadie.' }, { texto: 'La gente se suma cuando te quiere bien. Se propone en la mesa de la pulpería, o en los pueblos y estancias donde ya te conocen.', tono: 'tenue' }];
  return {
    titulo: 'Tu gente', cerrar: true, parrafos: [...parrafos, ...mensaje(e.mensaje)],
    lista: van.map((q) => ({ id: `c:${q.id}`, rotulo: nombreDeCompanero(q.id), detalle: herido(m, q) ? `herid${oa(q.id)}` : HACE[q.hace].toLowerCase(), destacado: herido(m, q) || q.avisado || q.hambre > 0 })),
    pie: [...(van.some((q) => cerca(m, q)) ? [{ id: 'repartir', rotulo: 'Repartir plata' }] : []), { id: 'bando', rotulo: 'Tu bando' }, { id: 'familia', rotulo: 'La familia' }],
  };
}
