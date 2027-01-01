/**
 * Lo que se dice de los bandos: cómo pide cada uno, y qué opinan charrúas, minuanes, guaraníes, africanos y mujeres desde lo suyo.
 * Nadie habla por todos: cada persona tiene su línea. Lo dudoso, en docs/etapa-8.md.
 */
import { azar as deCelda } from '../arte/lienzo.ts';
import { habitante, semillaDe } from './charla-pais.ts';
import { elParroquiano } from './parroquia.ts';
import { elSitio } from './sitios.ts';
import { fechaDe } from './tiempo.ts';
import type { Forastero, Mundo } from './tipos.ts';
import type { IdBando } from './tipos-bandos.ts';

export type Grupo = 'charrua' | 'minuan' | 'guarani' | 'africano' | 'mujer';
type Era = 'rey' | 'grito' | 'artigas' | 'portugues' | 'cruzada';
const eraDe = (minuto: number): Era => {
  const f = fechaDe(minuto);
  const t = f.anio * 12 + f.mes;
  return t < 1811 * 12 + 1 ? 'rey' : t < 1815 * 12 ? 'grito' : t < 1820 * 12 + 8 ? 'artigas' : t < 1825 * 12 + 3 ? 'portugues' : 'cruzada';
};

export function grupoDeCompanero(id: string): Grupo | null {
  const p = elParroquiano(id);
  if (p) return p.origen === 'guarani' || p.origen === 'africano' ? p.origen : p.mujer ? 'mujer' : null;
  const [sitio, n] = id.split(':');
  const s = elSitio(sitio ?? '');
  if (!s?.gente[Number(n)]) return null;
  // Entre los de las tolderías, quién es minuán: [a verificar].
  if (s.clase === 'toldos') return s.gente[Number(n)]!.oficio === 'baqueana' ? 'minuan' : 'charrua';
  const h = habitante(s, Number(n));
  return h.origen === 'guarani' || h.origen === 'africano' ? h.origen : h.mujer ? 'mujer' : null;
}

/** A qué bandos no puede ver. Fijo por persona. */
export function odiaDe(id: string, _minuto: number): readonly IdBando[] {
  const al = deCelda(semillaDe(id), 9, 975);
  switch (grupoDeCompanero(id)) {
    case 'charrua': case 'minuan': return ['portugues', 'realista'];
    case 'guarani': return ['portugues'];
    case 'africano': return al < 0.6 ? ['portugues', 'realista'] : ['portugues', 'porteno'];
    default: {
      const uno = (['artiguista', 'realista', 'porteno', 'portugues'] as const)[Math.floor(al * 6)];
      return uno ? [uno] : [];
    }
  }
}
const CONTRA: Record<IdBando, string> = {
  artiguista: '«¿Con esos? Me carnearon la última lechera y me dejaron un papel. El papel no da leche.»',
  realista: '«¿Con el Rey? El Rey nunca preguntó cómo andaba.»',
  porteno: '«¿Con los porteños? Mandan de lejos y cobran acá.»',
  portugues: '«¿Con esos? Los vi llegar. No me pidas que me quede mirando.»',
};
const CONTRA_DE: Partial<Record<Grupo, Partial<Record<IdBando, string>>>> = {
  charrua: { portugues: '«Esos corren la tierra para su lado, con nosotros encima.»', realista: '«Los del Rey salían a buscarnos. Yo me acuerdo.»' },
  minuan: { portugues: '«Por ese lado siempre vinieron a llevarse gente.»', realista: '«Con el Rey vinieron las partidas. Mi abuelo no volvió de una.»' },
  guarani: { portugues: '«En las Misiones entraron ellos. A mi pueblo no volvió nadie.»' },
  africano: { portugues: '«Donde mandan ellos, la cadena es ley. No voy.»', realista: '«Bajo el Rey me vendieron. No le voy a pelear las cosas.»', porteno: '«Libertad me prometieron, y primero un fusil. No.»' },
};
export const seVaDicho = (g: Grupo | null, cual: IdBando): string => (g && CONTRA_DE[g]?.[cual]) || CONTRA[cual];
/** Por qué ese no se viene con vos, o null. */
export function noTeSigue(m: Mundo, id: string): string | null {
  const q = m.bandos.mio?.cual;
  return q && q !== 'propio' && odiaDe(id, m.minuto).includes(q) ? seVaDicho(grupoDeCompanero(id), q) : null;
}
export const gustoDicho = (g: Grupo | null): string =>
  g === 'charrua' || g === 'minuan' ? '«Con el hombre ese se puede hablar. Veremos si cumple.»'
    : g === 'guarani' ? '«Dicen que ahí un guaraní manda tropa. Vamos a verlo de cerca.»'
      : g === 'africano' ? '«Ahí hay morenos con lanza y sin amo. Algunos, al menos.»' : '';

// ---------- Lo que opinan ----------
const OPINION: Record<Grupo, Record<Era, readonly [string, string]>> = {
  charrua: {
    rey: ['Rey, gobernador, blandengue. Cada tanto viene uno distinto a explicarnos dónde nacimos.', 'Los de la villa hablan de ellos. Acá hablamos del agua y de las yeguas.'],
    grito: ['El de Artigas nos conoce de antes. Vino, comió y habló. Por eso lo escuchamos.', 'Nos quieren de lanceros. ¿Y después de la pelea, de qué nos quieren?'],
    artigas: ['Artigas dejó que pusiéramos los toldos cerca. Otros nunca. Eso pesa.', 'Prometer, prometen. Yo cuento los caballos que volvieron y los hombres que no.'],
    portugues: ['El de Artigas se fue lejos. Lo que dijo se fue con él.', 'Ahora los estancieros piden que nos saquen. Y hay quien los escucha.'],
    cruzada: ['Vuelven a buscarnos para la guerra. Para el reparto no nos buscan.', 'Fui por uno que peleaba. Cuando termine, ya veremos de qué lado nos deja.'],
  },
  minuan: {
    rey: ['Mi abuela ya pasaba por acá antes del primer mojón. Y la capilla la vio hacer, sentada.', 'El Rey está lejos. El que viene a correrte está cerca.'],
    grito: ['No soy charrúa, aunque te lo digan. Y tampoco soy de nadie.', 'Si me piden rumbo, lo doy. Si me piden obedecer, lo pienso.'],
    artigas: ['Con Artigas hubo trato. A los capitanes les hablo de a uno, y mirándoles las manos.', 'Mi hijo anda en la montonera. Yo me quedo a ver qué le dan.'],
    portugues: ['Cada vez queda menos campo sin dueño. Con bando o sin bando.', 'Los de antes nos usaron de vanguardia. Los de ahora, ni eso.'],
    cruzada: ['Que peleen. Lo que quiero saber es quién nos va a dejar cazar después.', 'A los que vienen con promesas les miro primero el sable.'],
  },
  guarani: {
    rey: ['De las Misiones vine a pie. Ahí también había quien mandaba en nombre del Rey.', 'Sé leer y sé carpintería. Para el Rey soy un jornal barato.'],
    grito: ['Andresito es de los nuestros y manda tropa. No pensé que iba a ver eso.', 'Todos quieren peones para zanjar. Después de la guerra quiero tierra, no zanja.'],
    artigas: ['El reglamento de tierras habla de los más infelices. Yo me anoté, por si va en serio.', 'En las Misiones se pelea contra el portugués. Allá tengo a mi gente, no acá.'],
    portugues: ['Se llevaron a los míos para el otro lado de la frontera. Ni preguntes.', 'Los pueblos quedaron vacíos. El que manda ahora no los va a llenar.'],
    cruzada: ['Rivera entró a las Misiones y muchos se vinieron con él. A ver dónde nos ponen.', 'Cada gobierno nos hace un pueblo en el papel. Con uno de adobe me conformo.'],
  },
  africano: {
    rey: ['El barco que me trajo tenía bandera del Rey. No hay mucho más que hablar.', 'En mi cofradía se habla bajo: el que junta plata compra a otro. De esa bandera soy.'],
    grito: ['Los porteños dan libertad al que se enrola. Libertad con fusil y en primera fila.', 'Los de Artigas reciben al que se escapa del amo enemigo. Del amo amigo, no tanto.'],
    artigas: ['Los libertos tienen batallón. Peleé ahí. La libertad entera me la siguen debiendo.', 'La tierra del reglamento nombra a los negros libres. Libres: ahí está el asunto.'],
    portugues: ['Con el Imperio nos devuelven al amo. Junto reales, y los junto callado.', 'A mi hermano lo embarcaron para el norte. Con la bandera que fuera, se lo llevaron.'],
    cruzada: ['La Florida declaró libres los vientres. Mis hijos ya nacidos quedaron afuera.', 'Me piden el brazo otra vez. Esta vez quiero el papel firmado antes, no después.'],
  },
  mujer: {
    rey: ['El Rey, el Cabildo, el cura: a ninguno se le ocurrió preguntarme.', 'Mientras paguen los cueros y no se lleven a mi hijo, que gobierne quien quiera. Mi hijo cumple dieciséis.'],
    grito: ['Se fueron con las carretas. Las que quedamos arriamos, esquilamos y cobramos.', 'Mi marido eligió bando. Yo elegí quedarme con el campo, que alguien tiene que estar.'],
    artigas: ['El reglamento habla de viudas con hijos. Fui a reclamar. Todavía estoy yendo.', 'Cosí divisas para unos y después para otros. Cobro por adelantado, a los dos.'],
    portugues: ['Con los de ahora volvió el comercio. El que volvió entero de la guerra, no.', 'Llevo cartas en el ruedo de la pollera. No me preguntes para quién.'],
    cruzada: ['Otra vez la leva. Ya enterré a uno por una patria que no me deja ni votarla.', 'Voy atrás del ejército, lavando y curando. Sin eso no dura una semana nadie.'],
  },
};
export function opinaDe(g: Forastero, minuto: number): string | null {
  const grupo = grupoDeCompanero(g.quien);
  // Antes de las juntas casi nadie habla de esto, y con la paz se termina.
  if (!grupo || fechaDe(minuto).anio < 1808 || fechaDe(minuto).anio >= 1829) return null;
  return `«${OPINION[grupo][eraDe(minuto)][Math.floor(deCelda(semillaDe(g.quien), 4, 977) * 2)]}»`;
}

// ---------- Lo que dicen los que hablan por un bando ----------
const CAUSA: Record<IdBando, readonly [string, string]> = {
  artiguista: ['«Federación, tierra para el que la trabaje y que no mande uno de afuera. Así de largo.»', '«Acá no hay sueldo. Hay carne, cuando hay, y la causa.»'],
  realista: ['«El Rey es el Rey. Lo demás es desorden con discurso.»', '«Orden, papeles y misa. Al que anda derecho ni lo miramos. Bueno, lo miramos igual.»'],
  porteno: ['«Con Buenos Aires hay pólvora, paga y gobierno. Con los otros, entusiasmo.»', '«Una sola patria, desde el Plata. Las provincias después se arreglan.»'],
  portugues: ['«Venimos a poner orden. Los comerciantes ya nos saludan primero.»', '«Paga en fecha y paz en los caminos. Preguntá si antes había.»'],
};
export function causaDe(cual: IdBando, g: Forastero, minuto: number): string {
  if (cual === 'realista' && eraDe(minuto) === 'rey') return '«Acá no hay bandos, paisano: está el Rey. Y los que andan por la suya.»';
  if (cual === 'artiguista' && eraDe(minuto) === 'cruzada') return '«Orientales libres. Lo dijimos en la Florida; falta que se entere el Imperio.»';
  return CAUSA[cual][Math.floor(deCelda(semillaDe(g.quien), 5, 979) * 2)]!;
}
