/**
 * Lo que dice y lo que ofrece la gente del país: la de los sitios y la del camino.
 * Puro: no cambia el Mundo ni gasta azar de la partida. Los efectos van en gente.ts y cruces.ts.
 */
import { seVende } from './alambre-traza.ts';
import { reales } from './avisos.ts';
import { papeleta, porPapeles } from './cabildo-papeles.ts';
import { ASPECTO_INICIAL, type Aspecto } from '../arte/personaje.ts';
import { azar as deCelda } from '../arte/lienzo.ts';
import type { Cuadro } from './andar.ts';
import { laPartidaEs, precioBando, saludoBandos } from './bandos-base.ts';
import { DE_DONDE, opcionesDeSaludo, sinRepetir } from './charla-oficios.ts';
import { NOTICIAS, contarComo, noticiasEn } from './charla-hechos.ts';
import { nombreCiudad, oficioHoy, vidaDespues } from './ciudad-despues.ts';
import { otraGente, sinMuros } from './epoca.ts';
import { carestia, hayGuerra } from './hechos-pais.ts';
import { BANDO } from './numeros-bandos.ts';
import { PARTIDA } from './numeros-cabildo.ts';
import { VAGO } from './numeros-sueltos.ts';
import { vistaVago } from './charla-sueltos.ts';
import type { Ruta } from './camino.ts';
import { caballoNuevo, montado, nombreCaballo } from './caballos.ts';
import { vistaLeva } from './charla-tropa.ts';
import type { IdBando } from './tipos-bandos.ts';
import { regateo } from './destrezas.ts';
import { dist } from './lugares.ts';
import { PASOS_RIO, POR_KM, elPueblo, type Punto } from './pais.ts';
import { CABALLO, CARTA, PAISANOS, PRECIOS, RENOMBRE, RIO, TRATOS } from './numeros.ts';
import { SITIOS, abierto, elSitio, nombreSitio, type ClaseSitio, type OficioSitio, type Sitio } from './sitios.ts';
import { CIUDADANOS } from './traza.ts';
import { fechaDe, mes, type Fecha } from './tiempo.ts';
import { cuentoDeuda, dichoSitio } from './voces.ts';
import { type Articulo, type Caballo, type Cruce, type Forastero, type Mundo, type Pedido } from './tipos.ts';

// ---------- La gente ----------
export type Origen = 'criollo' | 'canario' | 'africano' | 'guarani' | 'charrua' | 'portugues';
/**
 * Nombres inventados. De los charrúas y minuanes quedaron pocos: tomaban nombres españoles o de personajes, como el cacique Sepé
 * (Padrón Favre, 2004, en docs/historia-banda-oriental.md). Se usan de esos y no nombres guaraníes. El uso cotidiano: [a verificar].
 */
type Nombres = [string[], string[]];
/** Los nietos ya no llevan de apellido el puerto del que sacaron al abuelo. Y los que bajan de los barcos son otros. */
const NOMBRES_DESPUES: Partial<Record<Origen, Nombres>> = {
  africano: [['Joaquín Silva', 'Mateo Pereira', 'Francisco Olivera', 'Luis Maciel', 'Pedro Viana'], ['María Silva', 'Rosa Viana', 'Juana Olivera', 'Teresa Pereira', 'Paulina Maciel']],
  canario: [['Juan Etcheverry', 'Bartolo Cabrera', 'Giácomo Rossi', 'Domingo Perdomo'], ['María Etcheverry', 'Catalina Parodi', 'Rosa Cabrera']],
};
const NOMBRES: Record<Origen, Nombres> = {
  criollo: [['Ramón Sosa', 'Eusebio Lema', 'Tiburcio Ríos', 'Anacleto Vera', 'Hilario Núñez', 'Cipriano Ledesma', 'Nicasio Paz'], ['Dominga Sosa', 'Ña Tomasa', 'Petrona Vera', 'Jacinta Olivera', 'Eulalia Ríos', 'Manuela Lema']],
  canario: [['Domingo Acosta', 'Sebastián Perdomo', 'Antonio Cabrera', 'Bartolo Melián'], ['Candelaria Perdomo', 'Catalina Cabrera', 'María del Pino Acosta']],
  africano: [['Joaquín Congo', 'Antonio Mina', 'Francisco Banguela', 'Benito Olivera', 'Mateo Cabinda'], ['María Cabinda', 'Rosa Benguela', 'Juana Mina', 'Rosario Olivera', 'Teresa Congo']],
  guarani: [['Ignacio Abiaré', 'Miguel Guaracy', 'Crisanto Arapí', 'Pascual Cuñambuy'], ['Juana Mbaracá', 'Rosa Arapí', 'Isabel Guaracy', 'Lucía Abiaré']],
  charrua: [['Sepé', 'Juan Pedro', 'Perico', 'Ventura', 'Avelino'], ['María Rosa', 'Micaela', 'Agustina', 'Juana Pastora']],
  portugues: [['Pedro Sá', 'Joaquim Pires', 'Bento Macedo'], ['Inácia Pires', 'Ana Macedo']],
};
const MUJERES: readonly OficioSitio[] = ['estanciera', 'vecina', 'baqueana', 'patrona', 'lavandera', 'comica', 'tendera'];

export const semillaDe = (s: string): number => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 999983, 7);

/** Nombre y aspecto, siempre iguales para la misma semilla. `usados`: los que ya se llaman así ahí. */
export function persona(semilla: number, origen: Origen, mujer: boolean, usados: readonly string[] = []): { nombre: string; aspecto: Aspecto } {
  const al = (k: number, n: number): number => Math.floor(deCelda(semilla, k, 731) * n);
  const piel = { criollo: al(1, 3), canario: al(1, 2), africano: 3 + Math.min(1, al(1, 3)), guarani: 2 + al(1, 2), charrua: 3, portugues: al(1, 3) }[origen];
  const todos = ((otraGente() ? NOMBRES_DESPUES[origen] : undefined) ?? NOMBRES[origen])[mujer ? 1 : 0];
  const libres = todos.filter((q) => !usados.includes(q));
  const lista = libres.length ? libres : todos;
  return {
    nombre: lista[al(2, lista.length)]!,
    aspecto: {
      ...ASPECTO_INICIAL, piel, pelo: al(3, 8) === 0 ? 4 : origen === 'canario' || origen === 'portugues' ? al(4, 3) : al(4, 2) * (origen === 'criollo' ? 1 : 0),
      peinado: mujer ? 1 + al(5, 3) : origen === 'charrua' ? 1 : al(5, 2), barba: mujer || origen === 'charrua' || origen === 'guarani' ? 0 : al(6, 3),
      sombrero: origen === 'charrua' ? (al(7, 2) ? 2 : 0) : mujer ? (al(7, 2) ? 4 : 0) : al(7, 4), colorSombrero: al(8, 7),
      prenda: mujer ? 3 : al(9, 3), diseno: al(10, 6), tela: al(11, 7), guarda: al(12, 7), panuelo: al(13, 7), chiripa: al(14, 7),
    },
  };
}

/** Quién atiende cada puesto de un sitio. Fijo toda la partida. */
export function habitante(s: Sitio, n: number): { nombre: string; aspecto: Aspecto; mujer: boolean; origen: Origen } {
  const { oficio } = s.gente[n]!;
  const semilla = semillaDe(`${s.id}:${n}${otraGente() ? ':despues' : ''}`);
  if (s.clase === 'ciudad') return ciudadano(n, semilla);
  const t = deCelda(semilla, 0, 732);
  const origen: Origen = s.clase === 'toldos' ? 'charrua'
    : oficio === 'cura' ? (t < 0.6 ? 'criollo' : 'canario')
      : s.clase === 'pueblo' ? (t < 0.4 ? 'criollo' : t < 0.6 ? 'canario' : t < 0.8 ? 'africano' : t < 0.93 ? 'guarani' : 'portugues')
        : t < 0.45 ? 'criollo' : t < 0.65 ? 'guarani' : t < 0.83 ? 'africano' : t < 0.93 ? 'canario' : 'portugues';
  const mujer = MUJERES.includes(oficio);
  const usados = Array.from({ length: n }, (_, i) => habitante(s, i).nombre);
  const p = persona(semilla, origen, mujer, usados);
  if (oficio === 'cura') Object.assign(p.aspecto, { prenda: 1, tela: 6, chiripa: 6, sombrero: 1, colorSombrero: 6, barba: 0, diseno: 0 });
  if (oficio === 'soldado') Object.assign(p.aspecto, { prenda: 2, tela: 3, guarda: 1, sombrero: 1, colorSombrero: 6 });
  return { ...p, mujer, origen };
}

/** Los de la ciudad tienen nombre puesto, y se visten de ciudad. */
function ciudadano(n: number, semilla: number): { nombre: string; aspecto: Aspecto; mujer: boolean; origen: Origen } {
  const { origen, oficio } = CIUDADANOS[n]!;
  const nombre = nombreCiudad(oficio);
  const mujer = 'mujer' in CIUDADANOS[n]!;
  const { aspecto } = persona(semilla, origen, mujer);
  const fino = { alcalde: [2, 6], escribano: [2, 4], letrado: [2, 6], barraquero: [2, 0], oficial: [2, 3], soldado: [2, 3], cura: [1, 6], farolero: [1, 4], marinero: [1, 3] } as const satisfies Partial<Record<OficioSitio, readonly [number, number]>>;
  const v = (fino as Partial<Record<OficioSitio, readonly [number, number]>>)[oficio];
  if (v) Object.assign(aspecto, { prenda: v[0], tela: v[1], chiripa: 6, sombrero: oficio === 'marinero' ? 0 : 1, colorSombrero: 6, diseno: 0 });
  if (oficio === 'cura') aspecto.barba = 0;
  if (oficio === 'marinero') Object.assign(aspecto, { pelo: 2, piel: 0, barba: 2 });
  return { nombre, aspecto, mujer, origen };
}

const OFICIO: Record<OficioSitio, string> = {
  posta: 'maestro de posta', pulpero: 'pulpero', puestero: 'puestero', estanciera: 'estanciera', cacique: 'cacique',
  baqueana: 'baqueana', cura: 'cura', soldado: 'soldado', vecina: 'vecina', vecino: 'vecino', herrero: 'herrero',
  alcalde: 'alcalde', escribano: 'escribano', letrado: 'letrado', barraquero: 'barraquero', patrona: 'alquila cuartos', capataz: 'capataz del puerto', aguatero: 'aguatero',
  lavandera: 'lavandera', marinero: 'marinero', comica: 'cómica', tendera: 'tendera', farolero: 'farolero', oficial: 'oficial',
};
export const nombreOficio = (o: OficioSitio): string => oficioHoy(o) ?? OFICIO[o];

export const renombreDe = (m: Mundo, sitio: string): number => m.renombre[sitio] ?? 0;
const quienEs = (m: Mundo, quien: string): { g: Forastero; s: Sitio | undefined } | null => {
  const g = m.gente.find((q) => q.quien === quien);
  return g ? { g, s: elSitio(g.sitio) } : null;
};

// ---------- Contexto de lo que se dice ----------
type Contexto = {
  m: Mundo; f: Fecha; noche: boolean; lluvia: boolean; tormenta: boolean; ren: number; frio: boolean; amigo: boolean; buscado: boolean; creciente: boolean;
  /** Tu caballo que esté a la vista. */
  caballo: Caballo | null; elegir: <T>(l: readonly T[]) => T;
};
function contexto(m: Mundo, ren: number, semilla: number, donde: Punto): Contexto {
  const f = fechaDe(m.minuto);
  return {
    m, f, noche: f.luz < 0.5, lluvia: m.clima === 'lluvia' || m.clima === 'tormenta', tormenta: m.clima === 'tormenta', ren,
    frio: ren <= RENOMBRE.frio, amigo: ren >= RENOMBRE.amigo, buscado: m.buscado >= 40,
    creciente: m.crecida.chica >= RIO.cierra || m.crecida.grande >= RIO.cierra,
    caballo: montado(m) ?? m.caballos.find((c) => c.dueno === 'mio' && dist(c.pos, donde) < PAISANOS.caballo) ?? null,
    elegir: <T>(l: readonly T[]): T => l[(f.dia + f.hora + semilla) % l.length]!,
  };
}

// ---------- Rumbos ----------
const PUNTOS = ['este', 'sudeste', 'sur', 'sudoeste', 'oeste', 'noroeste', 'norte', 'nordeste'];
export const haciaDonde = (de: Punto, a: Punto): string => PUNTOS[(Math.round(Math.atan2(a.y - de.y, a.x - de.x) / (Math.PI / 4)) + 8) % 8]!;
export function cuanto(de: Punto, a: Punto): string {
  const km = dist(de, a) / POR_KM;
  return km < 6 ? 'acá nomás' : km < 22 ? 'un par de horas al trote' : km < 45 ? 'medio día al trote' : km < 85 ? 'un día entero de caballo' : 'varios días de camino';
}
const rumboA = (m: Mundo, de: Punto, s: Sitio): string => `${nombreSitio(s, fechaDe(m.minuto).anio)}, para el ${haciaDonde(de, s.pos)}, ${cuanto(de, s.pos)}`;

/** Cuánto país cuenta cada uno. */
export const radioDe = (o: OficioSitio): number => (o === 'baqueana' ? CARTA.cuenta * 2 : CARTA.cuenta);
/** Los lugares que nombra, del más cercano al más lejano; al menos uno. */
export function lugaresCerca(m: Mundo, de: Punto, radio: number, sin = ''): Sitio[] {
  const { anio } = fechaDe(m.minuto);
  const todos = SITIOS.filter((s) => s.id !== sin && abierto(s, anio)).sort((a, b) => dist(a.pos, de) - dist(b.pos, de));
  const cerca = todos.filter((s) => dist(s.pos, de) < radio).slice(0, 4);
  return cerca.length ? cerca : todos.slice(0, 1);
}
const losRumbos = (m: Mundo, de: Punto, radio: number, sin = ''): string => `${lugaresCerca(m, de, radio, sin).map((s) => rumboA(m, de, s)).join('. ')}.`;

// ---------- Noticias, por fecha ----------
/** Solo hechos que están en docs/. */
export function noticia(f: Fecha): string {
  const t = f.anio + f.mes / 12;
  const desde = (anio: number, mes = 0): boolean => t >= anio + mes / 12 - 1e-6;
  if (desde(1829)) { const k = mes(f.anio, f.mes + 1); return NOTICIAS.findLast((q) => q.mes <= k)!.dicho; }
  if (desde(1828, 8)) return 'Se firmó la paz. Dicen que ahora somos un país aparte.';
  if (desde(1828)) return 'Se habla de arreglar la paz, con los ingleses de por medio.';
  if (desde(1827, 2)) return 'Hubo pelea grande en Ituzaingó. Cada cual cuenta que ganó.';
  if (desde(1825, 10)) return 'En Sarandí les fue bien a los nuestros. Se festejó con lo que había.';
  if (desde(1825, 8)) return 'En la Florida declararon la independencia. Falta que se entere el enemigo.';
  if (desde(1825, 4)) return 'Desembarcó Lavalleja con treinta y tres hombres. Pocos, pero con ganas.';
  if (desde(1821)) return 'Ahora somos la Provincia Cisplatina. El nombre es largo y la paciencia corta.';
  if (desde(1820, 2)) return 'Se perdió en Tacuarembó. De Artigas dicen que se va para el Paraguay.';
  if (desde(1817, 1)) return 'Los portugueses están en Montevideo, con un tal Lecor al frente.';
  if (desde(1816)) return 'Entran los portugueses por la frontera. Escondé lo que puedas.';
  if (desde(1815, 9)) return 'Sacaron un reglamento de tierras: que los más infelices sean los más privilegiados. Habrá que verlo.';
  if (desde(1815, 2)) return 'En Guayabos ganaron los orientales.';
  if (desde(1813)) return 'Se habla de independencia y de federación. Yo, mientras, hablo del precio del cuero.';
  if (desde(1811, 9)) return 'La gente se va en carretas atrás de Artigas. Familias enteras, con lo puesto.';
  if (desde(1811, 5)) return 'Artigas ganó en Las Piedras. Montevideo está sitiado.';
  if (desde(1811, 2)) return 'En Asencio pegaron el grito. Se armó nomás.';
  if (desde(1809, 4)) return 'Mudaron la Villa del Pintado y la llaman Florida.';
  if (desde(1807, 8)) return 'Los ingleses se fueron de Montevideo. Dejaron trapos, cacharros y cuentas.';
  if (desde(1807, 1)) return 'Los ingleses tomaron Montevideo. Hasta un diario sacan.';
  if (desde(1806)) return 'Andan barcos ingleses por el Plata, y no vienen a saludar.';
  if (desde(1805, 6)) return 'Llegó a Montevideo la vacuna contra la viruela. La trajeron en el cuerpo personas esclavizadas.';
  if (desde(1801)) return 'Hubo guerra: Portugal se quedó con las Misiones Orientales.';
  if (desde(1798)) return 'Los blandengues recorren la campaña y miran los cueros uno por uno.';
  return 'Están armando un cuerpo de blandengues para cuidar la campaña. Cuidarla de quién, habrá que ver.';
}
/** Cómo se llama la partida según la fecha. */
export function cuerpoDe(anio: number): string {
  return anio < 1798 ? 'milicianos' : anio < 1811 ? 'blandengues' : anio < 1817 ? 'soldados' : anio < 1825 ? 'soldados portugueses' : anio < 1830 ? 'soldados' : 'policías';
}

// ---------- Saludos y temas ----------
export function saludoDe(m: Mundo, quien: string): string {
  const q = quienEs(m, quien);
  if (!q) return '';
  const { g } = q;
  const c = contexto(m, renombreDe(m, g.sitio), semillaDe(quien), g.pos);
  const delBando = saludoBandos(m, g);
  if (delBando) return delBando;
  const decir = (l: readonly string[]): string => sinRepetir(m, quien, l, c.f.dia + c.f.hora + semillaDe(quien)).replace('{n}', () => m.nombre);
  if (g.oficio === 'soldado' && c.buscado) return decir(['A vos te vi en un papel. El dibujo es malo, pero sos vos.', '¡Alto! Por esa cara dan recompensa. Poca, no te agrandes.', 'Quieto. Si te mirás tanto las espaldas, es por algo.']);
  if (c.ren <= RENOMBRE.niega && g.oficio !== 'soldado') return decir(['Con vos no hablo ni del tiempo.', '¿Todavía tenés cara para saludar?', 'Mandate mudar.', 'Acá no hay nada para vos. Ni el saludo.', 'Date vuelta y salí por donde entraste.']);
  if (c.buscado && g.oficio === 'alcalde') return decir(['Su nombre lo tengo escrito, y no en la lista de invitados. Si quiere arreglarlo, pida audiencia.', 'Viene usted solo al lugar donde lo buscan. Me ahorra la partida.']);
  if (c.buscado && !c.frio) return decir(['Te andan buscando. Yo no te vi, y menos si me preguntan fuerte.', 'Pasaron por vos a la mañana. Dejaron bosta y una amenaza.', 'Hablá bajo, que tenés la partida pisando el rastro.']);
  const deuda = dichoSitio(m, g);
  if (deuda) return deuda;
  const ropa = Object.values(m.jugador.ropa).filter((r) => r.donde === 'puesta');
  return decir(opcionesDeSaludo(m, g.oficio, c.frio ? 'frio' : c.amigo ? 'amigo' : 'normal', {
    herido: m.jugador.males.sangrado !== undefined || m.jugador.cuerpo.salud < 50,
    mojado: ropa.length > 0 && ropa.reduce((t, r) => t + r.agua, 0) / ropa.length >= 65,
    ajeno: !!c.caballo?.robado, noche: c.noche, lluvia: c.lluvia, invierno: c.f.estacion === 'invierno', verano: c.f.estacion === 'verano',
  }));
}

const COMERCIA: readonly OficioSitio[] = ['pulpero', 'herrero', 'posta', 'puestero', 'estanciera', 'cacique'];

export function temasDe(m: Mundo, quien: string): { id: string; pregunta: string }[] {
  const q = quienEs(m, quien);
  if (!q) return [];
  const { g, s } = q;
  const ren = renombreDe(m, g.sitio);
  if (g.oficio === 'soldado') return [...(s?.id === 'montevideo' && !sinMuros() ? [{ id: 'entrar', pregunta: '¿Se puede pasar?' }] : []), { id: 'noticias', pregunta: '¿Qué novedades hay?' }, { id: 'rumbos', pregunta: '¿Qué queda cerca de acá?' }];
  const paces = ren <= RENOMBRE.frio ? [{ id: 'paces', pregunta: 'Vengo a hacer las paces.' }] : [];
  if (ren <= RENOMBRE.niega) return paces;
  return [
    { id: 'rumbos', pregunta: g.oficio === 'baqueana' ? '¿Me enseña el campo?' : '¿Qué hay por acá?' },
    { id: 'noticias', pregunta: '¿Qué se dice?' },
    { id: 'paso', pregunta: '¿Cómo están los pasos?' },
    { id: 'vida', pregunta: '¿Y lo suyo, cómo anda?' },
    ...(COMERCIA.includes(g.oficio) ? [{ id: 'trato', pregunta: '¿Qué se puede tratar?' }] : []),
    ...(m.buscado >= 15 ? [{ id: 'partida', pregunta: '¿Preguntó alguien por mí?' }] : []),
    ...paces,
  ];
}

/** Lo que cuenta cada uno de lo suyo: varias maneras, según el día. */
const VIDA: Record<OficioSitio, string[]> = {
  posta: ['Cambio caballos, doy agua y escucho mentiras. Las mentiras no las cobro.', 'Una vez llegó un caballo sin chasque. Mandé el pliego con mi hijo y volvió hombre.', 'El chasque llega apurado, se lleva el mejor caballo y deja las gracias.'],
  pulpero: ['Vendo al contado. Lo fiado me lo pagan en disculpas.', 'Aprendí a leer con la libreta. El abecedario de los que deben tiene todas las letras.', 'La reja la puse después del segundo tajo. Con el primero todavía creía en la gente.'],
  puestero: ['Le engordo las vacas al patrón. Yo sigo entrando en el mismo chaleco.', 'Le puse nombre a cada vaca. Cuando se llevan una, no pregunto adónde.', 'Conté el rodeo tres veces y me dio tres cosas distintas. Mandé la del medio.'],
  estanciera: ['Desde que falta mi marido manejo yo, y las cuentas cierran mejor. Lo extraño igual.', 'Me ofrecieron casamiento dos veces. Las dos miraban el campo cuando me lo decían.', 'Los peones vienen, comen y se van. Las vacas, por lo menos, se quedan.'],
  cacique: ['Los de las partidas hablan de paz y llegan armados. Yo también hablo de paz, y cuento cuántos son.', 'Mi abuelo cruzaba de un río al otro sin ver un rancho. Mis nietos van a preguntar qué era cruzar.', 'Cambiamos caballos y cueros con quien viene de frente. Una vez nos quisieron pagar con espejos. Todavía nos reímos.'],
  baqueana: ['Mi padre quería un hijo baqueano. Le salí yo, y nunca se perdió conmigo.', 'Guié a un capitán dos días. En el parte puso que el camino lo encontró él.', 'Me guío por el pasto, el viento y los pájaros. Los hombres preguntan y después no hacen caso.'],
  cura: ['Bautizo, caso y entierro. Lo del medio lo arreglan ustedes.', 'Se me durmió un juez en el sermón. Hablé más fuerte y soñó conmigo.', 'La limosna da para velas. El techo lo estoy rezando aparte.'],
  soldado: ['El sueldo viene atrasado. La disciplina, puntual.', 'Me enganché por el rancho y el poncho. El poncho lo están por mandar.', 'Extraño a mi vieja y a las papas de mi vieja. Más a las papas, no se lo digan.'],
  vecina: ['Lavo, amaso, coso y crío. Después preguntan en qué se me va el día.', 'Estoy juntando para un horno propio. Con horno propio, al compadre le cobro.', 'Hago pasteles y los vendo. Mi compadre los prueba todos y no paga ninguno.'],
  vecino: ['Changa hoy, changa mañana. Lo seguro es el hambre.', 'Hice un pozo para un abogado. Cuando salió agua, me dijo que había quedado muy hondo.', 'Junto para una tropilla. Tengo el freno, me faltan los caballos.'],
  herrero: ['Hierro caro, carbón caro y el cliente lo quiere para ayer.', 'Mi hijo quiere ser músico. El oído se lo arruiné yo, pobre.', 'Arreglo frenos, facones y estribos. Un marido torcido me trajeron una vez, y no hubo caso.'],
  alcalde: ['Acá se discute todo el día y se decide a la hora de comer.', 'Me dieron la vara por un año. Mis vecinos me dejaron de hablar el primer mes.', 'Tengo tres pleitos por un mismo alambique. El alambique lo tengo yo, en custodia, y anda muy bien.'],
  escribano: ['Un hombre me pagó por borrar un apellido. Otro, por ponerlo. Era el mismo apellido.', 'Doy fe. Es lo único que doy, y con arancel.', 'Escribo cartas de amor para los que no saben. Las respuestas también.'],
  letrado: ['Estudié en Charcas ocho años para que me pregunten si va a llover.', 'Gané un pleito de doce años. Para entonces el campo era de los nietos del otro.', 'Defendí a un hombre y al que lo acuchilló. Los dos quedaron conformes, que es rarísimo.'],
  barraquero: ['Cueros entran, cueros salen. Yo me quedo con el olor y con la diferencia.', 'En Cádiz con estos cueros hacen botas, y me las venden. Camino arriba de mi propia pérdida.', 'Miro marca por marca. Después miro la cara del que los trae.'],
  patrona: ['Alquilo cuartos desde que enviudé. Mi marido ocupaba más y pagaba menos.', 'Por la pared se oye todo. Lo de la dos se casa, y ella todavía no sabe.', 'Tuve un inquilino poeta. Todavía me debe dos versos y cuatro meses.'],
  capataz: ['Compré mi libertad cargando bultos. Ocho años, real por real. El papel lo llevo cosido acá.', 'Veo bajar gente encadenada por esta misma tabla. Ese día no como.', 'El barco no espera. El que espera es uno, y sin cobrar.'],
  aguatero: ['El agua buena está afuera, en los pozos de la costa. Acá adentro es toda salada, como los precios.', 'Al buey le puse Gobernador. Cuando lo reto en la calle, se dan vuelta varios.', 'Subo la calle lleno y la bajo cansado. Todavía no vi que nadie la hiciera al revés.'],
  lavandera: ['Lavo para la mitad de esta ciudad. Sé quién se cambia y quién no.', 'Cantamos para no sentir el frío. Después dicen que estamos contentas.', 'Junto real por real. Hay cosas que no deberían tener precio, y lo tienen.'],
  marinero: ['Mi barco sale mañana. Hace dos meses que sale mañana.', 'No soy inglés. Soy irlandés. Cuando entendés la diferencia, invitás otra.', '¿Cómo dicen ustedes «rum»? Ah, caña. No es lo mismo, pero insisto hasta que se parezca.'],
  comica: ['Hago de reina los domingos. Los lunes remiendo la corona.', 'En misa no me saludan. El domingo a la noche lloran todas conmigo.', 'Anoche me silbó uno y lo callaron los otros. Lloré de orgullo, y eso no estaba en el papel.'],
  tendera: ['Género de Cádiz, botones de Inglaterra y paciencia de acá.', 'Una señora me devuelve cada vestido después del baile. Le cobro el planchado.', 'Vestí de caballero a un tropero por ocho pesos. Le dijeron don toda la tarde. Después habló.'],
  farolero: ['Prendo la ciudad todas las noches. Se acuerdan de mí la noche que me enfermo.', 'Mi gente es de las Misiones. Allá mi abuelo tocaba en la iglesia. Yo silbo, y a deshora.', 'Con viento sur, prendo el mismo farol tres veces. A la cuarta lo insulto y queda.'],
  oficial: ['Pedí doscientos caballos y mandaron un inspector. Vino a pie.', 'Mi madre cree que estoy en la guerra. Le escribo que sí, porque esto de los papeles le daría más miedo.', 'De acá a la Aguada mando yo. Más allá manda el que tenga caballo.'],
};

const CON_FALTAS: readonly OficioSitio[] = ['pulpero', 'puestero', 'estanciera', 'vecina', 'vecino', 'herrero', 'posta'];

export function respuestaDe(m: Mundo, quien: string, tema: string): string[] {
  const q = quienEs(m, quien);
  if (!q || !temasDe(m, quien).some((t) => t.id === tema)) return [];
  const { g, s } = q;
  const c = contexto(m, renombreDe(m, g.sitio), semillaDe(quien), g.pos);
  const de = s?.pos ?? g.pos;
  switch (tema) {
    case 'rumbos': {
      const lista = losRumbos(m, de, radioDe(g.oficio), s?.id);
      if (g.oficio === 'soldado') return [c.elegir(['Se lo digo una vez, y no soy guía.', 'Apunte, que de esto no doy copia.']), lista];
      if (c.frio) return [c.elegir(['Campo para todos lados. Elegí uno y andate.', 'Cualquier rumbo te sirve, mientras no sea de vuelta para acá.']), `Bueno: ${lista}`];
      const extra = c.noche ? 'De noche no salgas sin conocer. El que se pierde da vueltas al mismo rancho hasta que aclara.' : c.creciente ? 'Ojo, que el agua está alta.' : c.buscado ? 'Y por los pueblos, yo que vos no pasaba.' : 'Si te perdés, aflojale al caballo, que sabe volver. A su casa, no a la tuya.';
      return [g.oficio === 'baqueana' ? c.elegir(['Mirá, que lo dibujo en la tierra. No lo pises hasta que te lo aprendas.', 'Cerrá los ojos y escuchá. Después vas a verlo solo.']) : c.elegir(['Te digo lo que hay.', 'Buscar, hay para todos lados. Llegar es otra cosa.', 'Lo digo una vez despacio y otra rápido. Vos sabrás cuál te sirve.']), lista, extra];
    }
    case 'noticias': return [...noticiasEn(m.minuto, de).map((q) => contarComo(q.dicho, semillaDe(quien))), ...(s?.clase === 'toldos' ? [] : [cuentoDeuda(m, de) ?? []].flat()), c.elegir(['Eso es lo que llega. Lo que pasa de veras se sabe cuando vuelven los heridos.', 'Me lo contó un chasque, que se lo contó otro. Restale la mitad.', 'Y si oís lo contrario en otro lado, avisame, que yo lo repito igual.', c.lluvia ? c.elegir(['Con esta agua las noticias vienen atrasadas.', 'Lo nuevo quedó del otro lado del arroyo crecido.']) : 'Eso es de hace días. Para hoy ya habrá pasado otra cosa.'])];
    case 'paso': {
      const p = PASOS_RIO.reduce((a, b) => (dist(b.pos, de) < dist(a.pos, de) ? b : a));
      const donde = `El más cercano que conozco es ${p.nombre}, para el ${haciaDonde(de, p.pos)}, ${cuanto(de, p.pos)}.`;
      const como = m.crecida.grande >= RIO.cierra ? c.elegir(['El río grande está crecido: va a tardar días en bajar. Ni lo intentes.', 'El grande se salió de madre. Hay que esperarlo días, y no se apura por nadie.'])
        : m.crecida.chica >= RIO.cierra ? c.elegir(['Los arroyos vienen crecidos. Esperá unas horas y bajan solos.', 'Están altos los chicos. Hacé noche, o siesta por lo menos: en unas horas se cruza.'])
          : c.lluvia ? c.elegir(['Todavía dan paso, pero si sigue lloviendo se cierran los chicos primero.', 'Por ahora se cruza. Yo apuraría, que los chicos se cierran antes que los grandes.']) : c.elegir(['Están dando paso.', 'Se cruza bien. Mirá dónde entra la hacienda y entrá por ahí.']);
      return [como, donde];
    }
    case 'vida': {
      const lineas = [c.elegir(vidaDespues(g.oficio) ?? VIDA[g.oficio])];
      const [sitio, n] = g.quien.split(':');
      const lugar = elSitio(sitio!);
      const suyo = lugar && n !== undefined && !vidaDespues(g.oficio) ? DE_DONDE[habitante(lugar, Number(n)).origen]?.[g.oficio] : undefined;
      if (suyo) lineas.push(suyo);
      if (c.amigo) lineas.push(c.elegir(['A vos te lo cuento. A los otros les digo que todo bien.', 'Mirá todo lo que te estoy diciendo. Ni a mi familia.', 'Vení cuando quieras, que siempre hay algo para hacer.']));
      else if (c.f.anio >= 1811 && c.f.anio <= 1820) lineas.push(c.elegir(['Y con la guerra, uno nunca sabe quién va a venir a cobrar mañana.', 'Cada ejército que pasa dice que es el último. Y se lleva la última gallina.']));
      else if (c.noche) lineas.push(c.elegir(['Y ahora, con su permiso, que es tarde.', 'Siga mañana, que se me cierran los ojos.']));
      if (hayGuerra(m.minuto) && CON_FALTAS.includes(g.oficio)) lineas.push(c.elegir(['En cada casa falta uno, y las mujeres ya aprendimos a arar y a domar.', 'Todo sube, menos la paga. Hay taperas donde había gente.', 'El de enfrente volvió de la guerra con un brazo menos, y no habla de eso.']));
      return lineas;
    }
    case 'trato': {
      const dicen: Partial<Record<OficioSitio, string>> = {
        pulpero: 'Tomo cueros, vino y alhajas. Reja adentro hay galleta, yuyos, lazo, facón, hacha, recado, alforjas, maletas y chifle.',
        herrero: 'De mi fragua salen facones y hachas. Comprar, compro poco: alguna alhaja, un fierro viejo.',
        posta: `Te cambio el caballo cansado por uno fresco, ${reales(CABALLO.cambio)}. También vendo caballos, recado, alforjas y galleta.`,
        puestero: 'Vendo un caballo y compro otro, si no tiene historia.',
        estanciera: 'Vendo caballos mansos y compro los buenos. El precio lo pongo yo. Regatee si le hace ilusión.',
        cacique: 'Plata poca nos sirve. Por una damajuana te cambiamos el caballo cansado. Caballos, lazos y recados, se conversa.',
      };
      return [dicen[g.oficio]!, c.frio ? c.elegir(['A vos, más caro. Vos sabrás por qué.', 'El precio es ese y un poco más. El poco más es por lo que hiciste.']) : c.amigo ? c.elegir(['Y a vos te hago precio.', 'A vos te cobro menos. No me lo discutas, que me arrepiento.']) : s && dist(s.pos, elPueblo('montevideo').pos) < TRATOS.lejos / 2 ? 'Acá cerca del puerto el cuero se paga bien.' : 'Lejos del puerto el cuero vale menos. Yo no moví el puerto.'];
    }
    case 'partida':
      return m.buscado >= PAISANOS.reconoce ? ['Preguntaron, y con nombre. Cambiá de rumbo y no vayas a los pueblos.', 'Si te cruzás una partida, plata para pagar o caballo descansado. Las dos cosas, mejor.']
        : m.buscado >= 40 ? ['Algo preguntaron. Si llevás cuero con marca, deshacete antes de cruzarlos.'] : ['Poca cosa. Portate bien unos días y se olvidan.'];
    case 'paces':
      if (m.sabidos.includes(clavePaces(m, g.sitio))) return ['Ya te escuché hoy. Volvé otro día, y que de vos me hablen los otros.'];
      return [c.ren <= RENOMBRE.niega ? 'Mucho rato te tomó.' : 'Te oigo. Falta ver qué hacés.', c.elegir(['Está bien. Empezamos de nuevo, de a poco.', 'Te creo la mitad. La otra mitad la traés con el tiempo.'])];
    case 'entrar':
      return ['¿Papeles?', c.f.anio === 1807 && c.f.mes >= 1 && c.f.mes < 8 ? 'Ahora mandan los ingleses, y piden papeles en dos idiomas. No tenés en ninguno.'
        : c.lluvia ? 'Sin papeles no se entra. Mojado, tampoco: me ensucia la plaza.' : 'Sin papeles no se entra. Y con esa pinta, aunque los tuvieras, los leería dos veces.', 'Volvé cuando tengas uno firmado por alguien que sepa firmar.'];
    default: return [];
  }
}
/** Las paces valen una vez por día en cada sitio. */
export const clavePaces = (m: Mundo, sitio: string): string => `paz/${sitio}/${fechaDe(m.minuto).dia}`;

// ---------- Tratos ----------
export type Tratos = {
  compra: { bulto: number; precio: number }[]; venta: { articulo: Articulo; precio: number }[];
  /** En reales. 0 en los toldos: se paga con una damajuana. */
  cambio: number | null; caballo: { precio: number; pelaje: number } | null; compraCaballos: { caballo: number; precio: number }[];
};
const nada = (): Tratos => ({ compra: [], venta: [], cambio: null, caballo: null, compraCaballos: [] });
type Lista = Partial<Record<Articulo, number>>;
const CUEROS: readonly Articulo[] = ['cuero', 'cueroMarcado', 'cueroSeco', 'cueroSecoMarcado', 'suela'];

function carta(o: OficioSitio, clase: ClaseSitio, anio: number): { compra: Lista; venta: Lista } {
  if (o === 'pulpero') {
    const { tenaza, ...venta } = PRECIOS.venta;
    return { compra: PRECIOS.compra, venta: { ...venta, chifle: TRATOS.chifle, ...(seVende('tenaza', anio) ? { tenaza } : {}) } };
  }
  if (o === 'herrero') return TRATOS.herrero;
  if (o === 'posta') return { compra: {}, venta: { recado: PRECIOS.venta.recado, alforjas: PRECIOS.venta.alforjas, maleta: PRECIOS.venta.maleta, galleta: PRECIOS.venta.galleta } };
  return o === 'cacique' && clase === 'toldos' ? TRATOS.toldos : { compra: {}, venta: {} };
}
const vendeCaballos = (o: OficioSitio): boolean => o === 'posta' || o === 'puestero' || o === 'estanciera' || o === 'cacique';
/** La semilla del caballo que hay a la venta ese día. */
export const semillaCaballo = (m: Mundo, sitio: string): number => deCelda(semillaDe(sitio), fechaDe(m.minuto).dia, 733);

export function tratosDe(m: Mundo, quien: string): Tratos {
  const q = quienEs(m, quien);
  if (!q?.s) return nada();
  const { g, s } = q;
  const ren = renombreDe(m, s.id);
  if (ren <= RENOMBRE.niega || g.oficio === 'soldado') return nada();
  const semilla = semillaDe(s.id);
  const delSitio = (k: number): number => 1 + (deCelda(semilla, k, 734) - 0.5) * 2 * TRATOS.caro;
  const bien = (ren / 100) * TRATOS.renombre;
  const puerto = 1 + TRATOS.puerto * Math.max(0, 1 - dist(s.pos, elPueblo('montevideo').pos) / TRATOS.lejos);
  const lista = carta(g.oficio, s.clase, fechaDe(m.minuto).anio);
  const r8 = regateo(m);
  // Donde manda tu bando te hacen precio; donde manda el enemigo, lo contrario.
  const bando = precioBando(m, s.id);
  // Ni regateando se compra más barato que lo más que un herrero paga por eso.
  const reventa = (a: Articulo): number => Math.round(((TRATOS.herrero.compra as Lista)[a] ?? 0) * (1 + TRATOS.caro) * (1 + TRATOS.renombre));
  const cobra = (base: number, k: number): number => Math.max(1, Math.round(base * delSitio(k) * (1 - bien) * r8.paga * bando * carestia(m.minuto)));
  const paga = (base: number, a: Articulo, calidad: number): number => Math.max(1, Math.min(reventa(a) || Infinity, Math.round(base * delSitio(20 + a.length) * (1 + bien) * (CUEROS.includes(a) ? puerto : 1) * r8.cobra * calidad / bando)));
  const r = nada();
  m.jugador.bolsa.forEach((b, bulto) => {
    const base = lista.compra[b.articulo];
    if (base) r.compra.push({ bulto, precio: paga(base, b.articulo, b.calidad) });
  });
  (Object.keys(lista.venta) as Articulo[]).forEach((articulo, k) => r.venta.push({ articulo, precio: Math.max(reventa(articulo), cobra(lista.venta[articulo]!, k)) }));
  if (g.oficio === 'posta') r.cambio = CABALLO.cambio;
  if (g.oficio === 'cacique') r.cambio = 0;
  if (vendeCaballos(g.oficio)) {
    const sc = semillaCaballo(m, s.id);
    const [min, max] = [CABALLO.precio[0]!, CABALLO.precio[1]!];
    r.caballo = {
      precio: Math.max(min, Math.min(max, Math.round((min + sc * (max - min)) * delSitio(40) * (1 - bien) * r8.paga * bando))),
      pelaje: caballoNuevo({ id: 0, pos: s.pos, semilla: sc, dueno: 'mio', manso: 100 }).pelaje,
    };
    for (const c of m.caballos) {
      if (c.dueno !== 'mio' || c.estado === 'montado' || dist(c.pos, g.pos) > PAISANOS.caballo) continue;
      const precio = min * CABALLO.venta * delSitio(41) * (1 + bien) * (0.5 + c.mansedumbre / 200) * (c.robado ? 0.5 : 1) * r8.cobra / bando;
      r.compraCaballos.push({ caballo: c.id, precio: Math.max(1, Math.min(TRATOS.topeCompra, Math.round(precio))) });
    }
  }
  return r;
}

// ---------- El camino ----------
/** Lo que se lleva adelante con quien se cruzó. No se guarda: el cruce tampoco. */
export type Detalle = {
  /** Segundos en este estado, y píxeles corridos persiguiendo. */
  t: number; corrido: number;
  /** familia: 0 canarios, 1 guaraníes de las misiones. */
  variante: number;
  hablado: boolean; avisado: boolean; alcanzado: boolean;
  /** La partida viene a levar, para ese bando. */ leva?: IdBando;
  /** Por cuánto se multiplica la multa: la labia la baja, el galope y la insolencia la suben. */
  factor: number;
  /** Anda sin conchabo y ya estaba avisado (sueltos-partida.ts). */
  vago?: boolean;
  /** Cómo terminó el asunto. Vacío: todavía no. */
  final: string[];
  ruta: Ruta; cuadro: Cuadro;
};
const detalles = new WeakMap<Cruce, Detalle>();
export function detalleDe(c: Cruce): Detalle {
  let d = detalles.get(c);
  if (!d) detalles.set(c, (d = { t: 0, corrido: 0, variante: 0, hablado: false, avisado: false, alcanzado: false, factor: 1, final: [], ruta: { puntos: [], destino: { x: -1e6, y: -1e6 }, espera: 0, quieto: 0 }, cuadro: { ...c.mirada, tiempo: 0 } }));
  return d;
}

export const MARCADOS: readonly Articulo[] = ['cueroMarcado', 'cueroSecoMarcado'];
/** Lo que la partida te puede encontrar. */
export function cargos(m: Mundo): { buscado: boolean; cueros: number; caballo: Caballo | null } {
  const arriba = montado(m);
  const bultos = [...m.jugador.bolsa, ...m.caballos.filter((c) => c === arriba || dist(c.pos, m.jugador.pos) < PAISANOS.caballo).flatMap((c) => c.carga)];
  return {
    buscado: m.buscado >= 40,
    cueros: bultos.reduce((s, b) => s + (MARCADOS.includes(b.articulo) ? b.cantidad : 0), 0),
    caballo: m.caballos.find((c) => c.dueno === 'mio' && c.robado && (c === arriba || dist(c.pos, m.jugador.pos) < PAISANOS.caballo)) ?? null,
  };
}
export const multaVago = (factor: number): number => Math.ceil(VAGO.multa * factor);
export const multa = (m: Mundo): number => loQueCobra(m, 1);
/** factor: lo que se estira o se encoge por cómo se habló; la multa vieja no cambia. */
export function loQueCobra(m: Mundo, factor: number): number {
  const de = laPartidaEs(m);
  // Los tuyos no te cobran nada, salvo que te hayas mandado una muy grande. Los de enfrente te cobran por la divisa.
  if (de === 'tuya' && m.buscado < PARTIDA.perdona) return 0;
  const k = cargos(m);
  const p = porPapeles(m, k);
  return Math.ceil(((de === 'enemiga' ? BANDO.partida : 0) + (k.buscado && !p.perdonado ? 8 + Math.floor(m.buscado / 10) : 0) + k.cueros * 3 + (k.caballo ? 8 : 0) + p.vago) * factor) + p.pendiente;
}
/** Si le diste datos a una partida, los pueblos del campo se enteran. */
export const DATO = 'dato/partida';

/** Lo que vende y compra un mercachifle. */
export const BOLICHE: Partial<Record<Articulo, number>> = { galleta: 2, yuyos: 4, chifle: 5, facon: 14 };
export const BOLICHE_COMPRA: Partial<Record<Articulo, number>> = { cuero: 6, cueroSeco: 10, suela: 17, alhaja: 14 };
export const precioBoliche = (a: Articulo, calidad = 1, cobra = 1): number => Math.max(1, Math.round((BOLICHE_COMPRA[a] ?? 0) * cobra * calidad));
export const precioMercachifle = (m: Mundo, a: Articulo): number => Math.max(1, Math.round((BOLICHE[a] ?? 0) * regateo(m).paga));

export type Opcion = { que: Extract<Pedido, { tipo: 'cruce' }>['que']; rotulo: string; articulo?: Articulo };
export type Vista = { titulo: string; parrafos: string[]; opciones: Opcion[] };
const NOMBRE_ARTICULO: Partial<Record<Articulo, string>> = { galleta: 'galleta', yuyos: 'yuyos', chifle: 'un chifle', facon: 'un facón', cuero: 'un cuero', cueroSeco: 'un cuero seco', suela: 'una suela', alhaja: 'una alhaja' };

export function vistaCruce(m: Mundo): Vista | null {
  const q = m.cruce;
  if (!q || q.estado === 'seVa') return null;
  const d = detalleDe(q);
  const c = contexto(m, 0, Math.floor(q.hasta), q.pos);
  const anio = c.f.anio;
  const a = (bien: boolean, o: Opcion): Opcion[] => (bien ? [o] : []);
  const seguir: Opcion = { que: 'seguir', rotulo: 'Seguir viaje' };
  const vista = (titulo: string, parrafos: string[], opciones: Opcion[]): Vista => ({ titulo, parrafos: [...parrafos, ...d.final], opciones: d.final.length ? [seguir] : opciones });
  const tiempo = c.tormenta ? 'Con este temporal nadie anda por gusto.' : c.lluvia ? 'Llueve y el barro llega a los garrones.' : c.noche ? 'Es de noche y apenas se le ve la cara.' : c.f.estacion === 'verano' ? 'El sol parte la tierra.' : c.f.estacion === 'invierno' ? 'Corre un viento que corta.' : 'El campo está tranquilo.';
  const caballo = montado(m);
  if (q.estado === 'persigue') return { titulo: `¡Alto! ${q.nombre}`, parrafos: [`Te corren los ${cuerpoDe(anio)}. Galopá, metete en el monte o cruzá un arroyo.`], opciones: [] };
  switch (q.clase) {
    case 'tropero':
      return vista(`${q.nombre}, tropero`, [tiempo, c.creciente ? '«Tengo la tropa parada por la creciente, y a los peones contándome chistes viejos.»' : '«Me faltan brazos y me sobran vacas. Si ayudás a juntar las que se abren, hay paga.»', ...(d.hablado ? ['«Yo de caminos sé lo que pisan mis vacas. Oí:»', losRumbos(m, q.pos, CARTA.cuenta)] : [])], [
        ...a(!d.hablado, { que: 'hablar', rotulo: 'Preguntar por el camino' }),
        { que: 'pagar', rotulo: `Dar una mano (paga ${reales(caballo ? q.pide : Math.ceil(q.pide / 2))})` }, seguir]);
    case 'chasque':
      return vista(`${q.nombre}, chasque`, [tiempo, c.elegir(['«Hablá rápido, que llevo un pliego y el que lo espera no tiene paciencia.»', '«Diga. El caballo ya va corriendo, aunque no parezca.»']), ...(d.hablado ? [`«${noticiasEn(m.minuto, q.pos)[0]!.dicho}»`, c.creciente ? '«Y los pasos están cerrados: voy a tener que dar la vuelta.»' : '«No me pregunte más, que el pliego lo llevo cerrado y yo no leo.»'] : [])],
        [...a(!d.hablado, { que: 'hablar', rotulo: 'Pedirle noticias' }), seguir]);
    case 'mercachifle': {
      const vende = (Object.keys(BOLICHE) as Articulo[]).map((articulo): Opcion => ({ que: 'comprar', articulo, rotulo: `Comprar ${NOMBRE_ARTICULO[articulo]!} (${reales(precioMercachifle(m, articulo))})` }));
      const compra = (Object.keys(BOLICHE_COMPRA) as Articulo[]).flatMap((articulo): Opcion[] => {
        const b = m.jugador.bolsa.find((v) => v.articulo === articulo);
        return b ? [{ que: 'comprar', articulo, rotulo: `Venderle ${NOMBRE_ARTICULO[articulo]!} (${reales(precioBoliche(articulo, b.calidad, regateo(m).cobra))})` }] : [];
      });
      return vista(`${q.nombre}, mercachifle`, [tiempo, c.lluvia ? '«Traigo de todo, y todo un poco mojado. La galleta se la regalo si me compra un facón. Mentira.»' : '«Traigo de todo un poco. Poco, sobre todo. Más caro que en la pulpería, pero la pulpería no camina.»'], [...vende, ...compra, seguir]);
    }
    case 'familia': {
      const quienes = d.variante && otraGente() ? (anio >= 1872 ? 'Una familia con todo en la carreta. Donde vivían pasó el alambre, y quedaron del lado de afuera.' : 'Una familia con todo en la carreta. La guerra les pasó por el rancho, dos veces.') : d.variante ? 'Una familia guaraní que baja de las misiones, con lo que pudo cargar.' : 'Una familia canaria, con la carreta hasta arriba y un gurí arriba de todo.';
      if (q.pide > 0) return vista(`${q.nombre} y los suyos`, [quienes, tiempo, `«Se nos terminó todo. Con ${reales(q.pide)} o algo de comer llegamos al pueblo. Pedir no es lo que hacemos siempre.»`], [
        { que: 'pagar', rotulo: `Darles ${reales(q.pide)}` },
        ...a(m.jugador.bolsa.some((b) => b.articulo === 'galleta'), { que: 'comprar', articulo: 'galleta', rotulo: 'Convidarles galleta' }),
        { que: 'negarse', rotulo: 'No tengo para darles' }]);
      return vista(`${q.nombre} y los suyos`, [quienes, '«Arrimate. Donde comen cinco comen seis, si el sexto come poco.»', ...(d.hablado ? ['«Llevate galleta para el camino. Y mirá lo que vimos viniendo:»', losRumbos(m, q.pos, CARTA.cuenta)] : [])],
        [...a(!d.hablado, { que: 'hablar', rotulo: 'Sentarte un rato' }), seguir]);
    }
    case 'matrero':
      return vista(`${q.nombre}, matrero`, [tiempo, `«Buenas. Lindo día para no morirse. ${reales(q.pide)} y cada cual sigue entero.»`, ...(d.avisado ? ['«Se lo pedí bien. Eso ya se terminó.»'] : [])], [
        { que: 'pagar', rotulo: `Pagar (${reales(q.pide)})` }, { que: 'negarse', rotulo: 'Negarte y aguantar la pelea' },
        ...a(!!caballo, { que: 'seguir', rotulo: `Picar ${caballo ? nombreCaballo(caballo) : ''} y rajar` })]);
    case 'charruas': {
      // Después de Salsipuedes ya no hay toldos: quedan pocos, sueltos, y con cuidado de decir quiénes son.
      if (anio >= 1832) return vista(q.nombre, [tiempo, anio < 1850 ? '«En Salsipuedes nos llamaron para hablar. Los que quedamos ya no vamos cuando llaman.»' : '«Mi abuela era de los toldos. No lo ando diciendo. A vos te lo digo porque no preguntaste.»',
        ...(d.hablado ? [c.buscado ? '«Hay gente armada preguntando por vos. No vayas por el camino.»' : '«Por el camino andan ellos. Nosotros, por donde no hay camino.»', losRumbos(m, q.pos, CARTA.cuenta)] : [])], [
        ...a(!d.hablado, { que: 'hablar', rotulo: 'Preguntar cómo está el campo' }),
        ...a(m.jugador.bolsa.some((b) => b.articulo === 'damajuana'), { que: 'comprar', articulo: 'damajuana', rotulo: 'Cambiar una damajuana por yuyos y un lazo' }),
        ...a(m.jugador.plata >= TRATOS.toldos.venta.lazo, { que: 'comprar', articulo: 'lazo', rotulo: `Comprar un lazo (${TRATOS.toldos.venta.lazo})` }), seguir]);
      if (m.sabidos.includes(DATO)) return vista(`${q.nombre}, charrúa`, ['Te miran sin bajar del caballo.', '«Vos andás con las partidas. Mi hermana durmió en el monte por gente como vos. No cambiamos nada.»'], [seguir]);
      return vista(`${q.nombre}, charrúa`, [tiempo, anio >= 1811 ? '«Todos vienen a pedirnos lanzas. Después, cuando se reparte, no se acuerdan de quién las llevó.»' : '«Venimos a cambiar. Yo miro tus cueros y vos mirás mi lazo. Si el precio es malo, nos reímos y listo.»',
        ...(d.hablado ? [c.buscado ? '«Hay gente armada preguntando por vos. Ese camino hoy no te conviene.»' : `«Los ${cuerpoDe(anio)} andan por los caminos. A campo traviesa se ven menos.»`, losRumbos(m, q.pos, CARTA.cuenta)] : [])], [
        ...a(!d.hablado, { que: 'hablar', rotulo: 'Preguntar cómo está el campo' }),
        ...a(m.jugador.bolsa.some((b) => b.articulo === 'damajuana'), { que: 'comprar', articulo: 'damajuana', rotulo: 'Cambiar una damajuana por yuyos y un lazo' }),
        ...a(m.jugador.plata >= TRATOS.toldos.venta.lazo, { que: 'comprar', articulo: 'lazo', rotulo: `Comprar un lazo (${TRATOS.toldos.venta.lazo})` }),
        seguir]);
    }
    case 'partida': {
      if (d.leva) return vistaLeva(m, q, { ...d, montado: !!caballo }, d.leva);
      if (d.vago) {
        const v = vistaVago(multaVago(d.factor), m.jugador.plata, !!d.alcanzado);
        return vista(`${q.nombre}, partida de ${cuerpoDe(anio)}`, v.parrafos, v.opciones);
      }
      const k = cargos(m);
      const titulo = `${q.nombre}, partida de ${cuerpoDe(anio)}`;
      const debe = loQueCobra(m, d.factor);
      const p = porPapeles(m, k);
      if (!debe) return vista(titulo, [tiempo, laPartidaEs(m) === 'tuya' ? '«¡Alto! ...Ah, sos vos, compañero. Pasá, pasá.»' : papeleta(m) ? '«Alto. Papeles.» Miran la papeleta y te la devuelven. «En regla. Siga.»' : c.amigo ? '«Adelante.»' : '«Alto. A ver esa bolsa... Cueros limpios, caballo en regla. Qué raro. Sigan buscando... No, nada.»', ...(d.hablado ? [`«${noticiasEn(m.minuto, q.pos)[0]!.dicho}»`, losRumbos(m, q.pos, CARTA.cuenta)] : [])], [
        ...a(!d.hablado, { que: 'hablar', rotulo: 'Preguntar novedades' }),
        ...a(!m.sabidos.includes(DATO) && anio < 1832, { que: 'pagar', rotulo: 'Contarles dónde viste toldos (5 reales)' }), seguir]);
      const porque = [...(laPartidaEs(m) === 'enemiga' ? ['«Miren quién viene. Este anda con los otros.»'] : []), ...(p.vago ? ['«¿Y la papeleta? No hay. Eso es andar de vago.»'] : []), ...(p.pendiente ? ['«Y acá figura una multa sin pagar.»'] : []), ...(k.buscado && !p.perdonado ? ['«Esa cara la tengo en un papel. Vos sos el que andan buscando.»'] : []), ...(k.cueros ? ['«Esos cueros tienen marca, y la marca no es tuya.»'] : []), ...(k.caballo ? ['«Ese caballo lo conocemos. A vos te vamos a conocer ahora.»'] : [])];
      return vista(titulo, [d.alcanzado ? '«Lindo galope. Ahora se paga doble.»' : d.factor > 1 ? '«¿Encima charlatán? Ahora es doble.»' : d.factor < 1 ? '«Bueno. Por ser vos, la mitad. Y no lo cuentes.»' : '«Alto ahí, en nombre de la autoridad.»', ...porque,
        `La multa es de ${reales(debe)}${k.cueros || k.caballo ? ', y lo ajeno se queda con ellos' : ''}. Si no te alcanza, se llevan lo que tengas.`], [
        { que: 'pagar', rotulo: `Pagar (${reales(Math.min(debe, m.jugador.plata))})` },
        ...a(!d.hablado && !d.alcanzado, { que: 'hablar', rotulo: 'Tratar de arreglarlo conversando' }),
        ...a(!d.alcanzado, { que: 'negarse', rotulo: caballo ? 'Negarte y picar el caballo' : 'Negarte y correr' })]);
    }
  }
}
