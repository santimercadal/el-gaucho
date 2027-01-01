/** Quiénes son los que te siguen: nombre, cara, lo que saben, lo que quieren y cómo lo dicen. */
import type { Aspecto } from '../arte/personaje.ts';
import { azar as deCelda } from '../arte/lienzo.ts';
import { habitante, nombreOficio, semillaDe } from './charla-pais.ts';
import { otraGente } from './epoca.ts';
import { aspectoParroquiano, elParroquiano, nombreCon } from './parroquia.ts';
import { sueltoDe } from './sueltos-gente.ts';
import { SITIOS, abierto, elSitio, type OficioSitio, type Sitio } from './sitios.ts';
import { INICIO } from './mapa.ts';
import { SABERES, type Anhelo, type Companero, type Saber } from './tipos.ts';

type Dotes = Partial<Record<Saber, number>>;
type Ficha = { quiere: Anhelo; caballo: number; sabe: Dotes; /** Al aceptar. */ viene: string };
/** Los de la mesa. Don Cosme no está: ya hizo su parte. */
const DE_LA_MESA: Record<string, Ficha> = {
  zurdo: { quiere: 'oficio', caballo: -1, sabe: { 'mañas': 60, palabra: 45, caballo: 15 }, viene: 'Voy. Pero enseñame un oficio que no sea mentir, que en ese ya soy maestro.' },
  gervasia: { quiere: 'techo', caballo: -1, sabe: { manos: 55, palabra: 50, campo: 30, 'mañas': 30 }, viene: 'Voy, si hay un techo que no gotee. A mi edad la luna se mira desde adentro.' },
  benito: { quiere: 'vuelta', caballo: 3, sabe: { caballo: 60, campo: 45, lazo: 40, 'mañas': 25 }, viene: 'Tropear, tropeé con peores. Voy. Pero un día me acompañás a ver a mi hermana.' },
  pancho: { quiere: 'caballo', caballo: -1, sabe: { lazo: 35, campo: 30, pelea: 25 }, viene: '¡Quiero! ¿Qué era? Ah, sí, voy igual. Ando a pie: el último caballo lo canté con cuatro.' },
  ignacio: { quiere: 'techo', caballo: 6, sabe: { manos: 70, monte: 35, palabra: 20 }, viene: 'Voy. Si hay un rancho donde dejar las herramientas, te lo dejo mejor que nuevo.' },
  rosario: { quiere: 'plata', caballo: 1, sabe: { caballo: 75, lazo: 50, pelea: 30, 'mañas': 30 }, viene: 'Voy. Estoy juntando para tropilla propia, así que apurate vos, que yo no me atraso.' },
  fagundes: { quiere: 'plata', caballo: 8, sabe: { monte: 60, palabra: 40, 'mañas': 55, pelea: 35 }, viene: 'Conozco pasos que no conoce ni el rey. Voy, y después hablamos de números.' },
};
/** De los sitios, los que podrían irse con alguien. Los demás tienen a quién atender. */
const DE_OFICIO: Partial<Record<OficioSitio, { caballo: boolean; sabe: Dotes }>> = {
  vecino: { caballo: false, sabe: { campo: 35, manos: 30, lazo: 15 } },
  vecina: { caballo: false, sabe: { manos: 45, palabra: 30, campo: 25 } },
  puestero: { caballo: true, sabe: { lazo: 45, caballo: 45, campo: 40 } },
  baqueana: { caballo: true, sabe: { monte: 60, caballo: 50, campo: 30 } },
  soldado: { caballo: true, sabe: { pelea: 55, caballo: 35 } },
};
const VIENE: Record<Anhelo, readonly string[]> = {
  techo: ['Voy. Lo que quiero es un techo donde dejar el poncho y encontrarlo al otro día.', 'Voy. Un catre, nomás. Hace años que duermo con las botas de almohada.'],
  plata: ['Voy. Tengo una deuda vieja, de cuarenta reales. Ayudame con eso y no me vas a oír quejarme.', 'Voy. Debo cuarenta reales desde hace tanto que ya les tomé cariño. Sacámelos.'],
  caballo: ['Voy, pero a pie no sirvo para nada. Conseguime un caballo y vas a ver.', 'Voy, y a pie voy a llegar siempre último. Con un caballo no me alcanzás.'],
  vuelta: ['Voy. Algún día quiero volver a ver a los míos. No me voy a olvidar, y vos tampoco.', 'Voy. Me fui de casa enojado con todos. Un día de estos quiero pasar a pedir perdón.'],
  oficio: ['Voy. Enseñame algo de lo tuyo, que de mirar no se aprende todo.', 'Voy. Vos hacé lo tuyo despacio y dejame preguntar.'],
};

const enSitio = (id: string): { s: Sitio; n: number } | null => {
  const [sitio, n] = id.split(':');
  const s = elSitio(sitio ?? '');
  return s && /^\d{1,2}$/.test(n ?? '') && s.gente[Number(n)] ? { s, n: Number(n) } : null;
};
const fichas = new Map<string, Ficha>();
/** null: con esa persona no se puede contar, o no existe. */
export function fichaDe(id: string): Ficha | null {
  if (Object.hasOwn(DE_LA_MESA, id)) return DE_LA_MESA[id]!;
  const ya = fichas.get(id);
  if (ya) return ya;
  const suelto = sueltoDe(id)?.que.suma;
  if (suelto) {
    // Los de rancherío piden primero lo que no tienen: techo, plata u oficio.
    const quiere = (['techo', 'plata', 'oficio'] as const)[semillaDe(id) % 3]!;
    const f: Ficha = { quiere, caballo: suelto.caballo ? semillaDe(id) % 10 : -1, sabe: suelto.sabe, viene: suelto.viene.replace(/^«|»$/g, '') };
    fichas.set(id, f);
    return f;
  }
  const q = enSitio(id);
  const o = q && DE_OFICIO[q.s.gente[q.n]!.oficio];
  if (!q || !o) return null;
  const semilla = semillaDe(id);
  // Los de las tolderías andan todos a caballo.
  const montado = o.caballo || q.s.clase === 'toldos';
  const quieren: readonly Anhelo[] = montado ? ['techo', 'plata', 'vuelta', 'oficio'] : ['techo', 'plata', 'caballo', 'caballo', 'vuelta', 'oficio'];
  const quiere = quieren[Math.floor(deCelda(semilla, 1, 951) * quieren.length)]!;
  const f: Ficha = { quiere, caballo: montado ? Math.floor(deCelda(semilla, 2, 951) * 10) : -1, sabe: o.sabe, viene: VIENE[quiere][semilla % VIENE[quiere].length]! };
  fichas.set(id, f);
  return f;
}
export type Retrato = { nombre: string; aspecto: Aspecto; mujer: boolean; que: string };
const retratos = new Map<string, Retrato>();
export function retratoDe(id: string): Retrato {
  // Una partida que cruza los años no puede quedarse con las caras de antes.
  const clave = otraGente() ? `${id}:despues` : id;
  let r = retratos.get(clave);
  if (r) return r;
  const p = elParroquiano(id);
  const q = enSitio(id);
  const s = sueltoDe(id);
  if (s) r = { nombre: s.nombre, aspecto: s.aspecto, mujer: s.que.mujer, que: `${s.que.fuiste}, sin lugar` };
  else if (p) r = { nombre: p.nombre, aspecto: aspectoParroquiano(p), mujer: p.mujer, que: `de la mesa de ${nombreCon('pulpero')}` };
  else if (q) {
    const h = habitante(q.s, q.n);
    r = { nombre: h.nombre, aspecto: h.aspecto, mujer: h.mujer, que: `${nombreOficio(q.s.gente[q.n]!.oficio)}, ${q.s.nombre}` };
  } else throw new Error(`Nadie se llama ${id}`);
  retratos.set(clave, r);
  return r;
}
export const nombreDeCompanero = (id: string): string => retratoDe(id).nombre;
/** «lo» o «la», y las terminaciones. */
export const loDe = (id: string): 'lo' | 'la' => (retratoDe(id).mujer ? 'la' : 'lo');
export const oa = (id: string): 'o' | 'a' => (retratoDe(id).mujer ? 'a' : 'o');
export const saberDe = (id: string): Record<Saber, number> =>
  Object.fromEntries(SABERES.map((s) => [s, fichaDe(id)?.sabe[s] ?? 0])) as Record<Saber, number>;
export const esSoldado = (id: string): boolean => { const q = enSitio(id); return !!q && q.s.gente[q.n]!.oficio === 'soldado'; };

/** El pueblo al que quiere volver: ni al lado ni en la otra punta, y siempre el mismo. */
export function pagoDe(id: string): Sitio {
  const q = SITIOS.filter((s) => s.clase === 'pueblo' && abierto(s, 1797) && s.hasta === undefined && s.id !== id.split(':')[0]).sort((a, b) => lejania(a) - lejania(b));
  return q[Math.min(q.length - 1, 1 + Math.floor(deCelda(semillaDe(id), 3, 951) * 6))]!;
}
const lejania = (s: Sitio): number => Math.hypot(s.pos.x - INICIO.x, s.pos.y - INICIO.y);

/** Lo que pide, dicho en tercera persona. */
export function quiereDicho(c: Pick<Companero, 'id' | 'quiere'>): string {
  switch (c.quiere) {
    case 'techo': return 'Quiere un rancho hecho y un catre donde dormir.';
    case 'plata': return 'Quiere cuarenta reales, para una deuda vieja.';
    case 'caballo': return 'Quiere un caballo.';
    case 'vuelta': return `Quiere volver a ver a los suyos, en ${pagoDe(c.id).nombre}.`;
    case 'oficio': return 'Quiere que le enseñes algo de lo que sabés.';
  }
}
export const CUMPLIDO: Record<Anhelo, string> = {
  techo: '«Un catre. Hacía años que no dormía en algo con patas.»',
  plata: '«Con esto quedo a mano con el mundo. O con la parte que me cobraba.»',
  caballo: '«Ahora sí. A caballo pienso mejor.»',
  vuelta: '«Mirá cómo está esto. Está igual. Gracias por el desvío.»',
  oficio: '«Mirá vos. Tenía vuelta, nomás.»',
};
/** Cómo anda con vos. Es lo único que se ve de la lealtad. */
export function animoDe(c: Companero): string {
  // Cada uno lo dice a su modo, y siempre igual.
  const segun = (l: readonly string[]): string => l[semillaDe(c.id) % l.length]!;
  if (c.avisado) return segun(['«Yo hasta acá llegué. Mañana me voy.»', '«Mañana ensillo para el otro lado. Te aviso, que no soy de irme callando.»']);
  if (c.hambre > 0) return c.hambre > 1 ? segun(['«Con la panza vacía no se sigue a nadie.»', '«Anoche masqué un tiento. Así no doy un paso más.»']) : segun(['«Ayer no comimos. Digo, por si no te diste cuenta.»', '«¿Hoy se come, o también es sorpresa?»']);
  if (c.lealtad < 28) return segun(['«Estuve pensando… nada, dejá.»', '«Antes contaba más chistes, ¿no?»', '«Andá vos adelante.»']);
  if (c.lealtad < 50) return segun(['«Acá andamos.»', '«Por ahora no me quejo. Por ahora.»', '«He tenido patrones peores. Y mejores, dos.»']);
  if (c.lealtad < 75) return segun(['«Con vos se puede.»', '«Ayer me reí, mirá. Hacía tiempo.»', '«Me preguntaron con quién ando y lo dije en voz alta.»']);
  return segun(['«Adonde vayas, avisame y ensillo.»', '«Si te metés en líos, guardame un lugar.»', '«Dormí, que miro yo.»']);
}
export const HACE: Record<Companero['hace'], string> = {
  sigue: 'Va con vos', rancho: 'Cuida el rancho', lena: 'Junta leña y paja', animales: 'Cuida los animales', pregunta: 'Anda averiguando', falta: 'Ya no está', seFue: 'Se fue',
};
export const MANDADO: Record<'sigue' | 'rancho' | 'lena' | 'animales' | 'pregunta', string> = {
  sigue: '«Vamos.»', rancho: '«Andá tranquilo. De acá no se llevan ni el humo.»', lena: '«Leña y paja. Bueno. Alguien tiene que hacerlo.»',
  animales: '«Los animales por lo menos no cantan truco.»', pregunta: '«Voy y vuelvo. Mañana te cuento.»',
};
