/**
 * Las noticias: cada hecho se sabe tarde, según lo lejos que pasó, y contado por alguien a su manera.
 * Liviano (lo usa charla-pais.ts) y puro: no cambia el Mundo ni gasta azar.
 */
import { BATALLAS, minutoDelMes, type Lado } from './campanas.ts';
import { POR_KM, enMapa, type Punto } from './pais.ts';
import { MINUTOS_DIA, mes } from './tiempo.ts';

/** dicho: como lo cuenta la gente. apunte: como queda en el almanaque. */
export type Noticia = { id: string; mes: number; pos: Punto; dicho: string; apunte: string };

/** Lo que anda una noticia en un día de juego (un mes del almanaque), y lo que tarda en salir. */
export const LEGUAS = { kmPorDia: 220, sale: 0.3 };
const MVD = enMapa(-56.2, -34.9);
const n = (id: string, anio: number, m: number, pos: Punto, dicho: string, apunte: string): Noticia => ({ id, mes: mes(anio, m), pos, dicho, apunte });

const SUCESOS: readonly Noticia[] = [
  n('blandengues', 1797, 1, MVD, 'Están armando un cuerpo de blandengues para cuidar la campaña. Cuidarla de quién, habrá que ver.', 'Arman el cuerpo de blandengues.'),
  n('misiones1801', 1801, 6, enMapa(-55, -30), 'Hubo guerra: Portugal se quedó con las Misiones Orientales.', 'Portugal se quedó con las Misiones.'),
  n('vacuna', 1805, 7, MVD, 'Llegó a Montevideo la vacuna contra la viruela. La trajeron viva, en el brazo de unos esclavos.', 'Llegó la vacuna a Montevideo.'),
  n('barcos', 1806, 7, MVD, 'Andan barcos ingleses por el Plata, y no vienen a saludar.', 'Barcos ingleses en el Plata.'),
  n('ingleses', 1807, 2, MVD, 'Los ingleses tomaron Montevideo. Hasta un diario sacan.', 'Los ingleses tomaron Montevideo.'),
  n('seFueron', 1807, 9, MVD, 'Los ingleses se fueron de Montevideo. Dejaron trapos, cacharros y cuentas.', 'Los ingleses se fueron.'),
  n('florida1809', 1809, 5, enMapa(-56.2, -34.1), 'Mudaron la Villa del Pintado y la llaman Florida.', 'El Pintado ahora es Florida.'),
  n('asencio', 1811, 3, enMapa(-58, -33.3), 'En Asencio pegaron el grito. Se armó nomás.', 'El grito de Asencio.'),
  n('sitio', 1811, 6, MVD, 'Montevideo está sitiado. Adentro dicen que la carne vale oro.', 'Sitio a Montevideo.'),
  n('exodo', 1811, 11, MVD, 'La gente se va en carretas atrás de Artigas. Familias enteras, con lo puesto.', 'La gente se va con Artigas.'),
  n('vuelta', 1812, 10, enMapa(-57.9, -31.4), 'Los que se fueron al Ayuí están volviendo. No todos.', 'Vuelven del Ayuí.'),
  n('montevideo1814', 1814, 7, MVD, 'Montevideo se rindió. Ahora mandan los porteños, y no todos festejan.', 'Montevideo se rindió a los porteños.'),
  n('reglamento', 1815, 9, enMapa(-57.9, -31.7), 'Sacaron un reglamento de tierras: que los más infelices sean los más privilegiados. Habrá que verlo.', 'Reglamento de tierras.'),
  n('portugueses', 1816, 9, enMapa(-54, -32.5), 'Entran los portugueses por la frontera. Escondé lo que puedas.', 'Entran los portugueses.'),
  n('lecor', 1817, 2, MVD, 'Los portugueses están en Montevideo, con un tal Lecor al frente.', 'Lecor entró en Montevideo.'),
  n('artigasSeVa', 1820, 9, enMapa(-57.9, -30.5), 'Artigas cruzó para el Paraguay. Dicen que no vuelve.', 'Artigas se fue al Paraguay.'),
  n('cisplatina', 1821, 8, MVD, 'Ahora somos la Provincia Cisplatina. El nombre es largo y la paciencia corta.', 'La Provincia Cisplatina.'),
  n('agraciada', 1825, 5, enMapa(-58.4, -33.8), 'Desembarcó Lavalleja con treinta y tres hombres. Pocos, pero con ganas.', 'Desembarcó Lavalleja.'),
  n('independencia', 1825, 8, enMapa(-56.2, -34.1), 'En la Florida declararon la independencia. Falta que se entere el enemigo.', 'Independencia en la Florida.'),
  n('misiones', 1828, 5, enMapa(-55.5, -30), 'Rivera se metió en las Misiones con un puñado. En Río no lo pueden creer.', 'Rivera tomó las Misiones.'),
  n('paz', 1828, 8, MVD, 'Se firmó la paz. Dicen que ahora somos un país aparte.', 'Se firmó la paz.'),
  // Lo de después: fechas y dudas en docs/etapa-10.md.
  n('murallas', 1829, 9, MVD, 'Mandaron tirar las murallas de Montevideo. El que quiera entrar, que entre.', 'Tiran las murallas de Montevideo.'),
  n('constitucion', 1830, 7, MVD, 'Juraron la Constitución. Somos República, con papel y todo.', 'Se juró la Constitución.'),
  n('salsipuedes', 1831, 4, enMapa(-56.5, -32.6), 'En Salsipuedes llamaron a los charrúas a conversar, y los mataron. Fue el gobierno. Dígalo bajo, pero dígalo.', 'La matanza de charrúas en Salsipuedes.'),
  n('divisas', 1836, 9, enMapa(-56.6, -33), 'Se pelearon en Carpintería, unos de cinta blanca y otros de cinta colorada. Todos de acá.', 'Las divisas, en Carpintería.'),
  n('guerraGrande', 1839, 3, MVD, 'Hay guerra con Rosas. Dicen que va a ser corta.', 'Guerra con Rosas.'),
  n('abolicion', 1842, 12, MVD, 'Salió la ley: se terminó la esclavitud. A los hombres los pasan derecho a la tropa.', 'La ley terminó con la esclavitud.'),
  n('sitioGrande', 1843, 2, MVD, 'Oribe le puso sitio a Montevideo. Hay dos gobiernos y un solo ganado.', 'Otra vez sitio a Montevideo.'),
  n('abolicionCerrito', 1846, 10, MVD, 'En el campo de Oribe también soltaron a los esclavos. Cuatro años más tarde.', 'La abolición, también en el Cerrito.'),
  n('pazOctubre', 1851, 10, MVD, 'Se terminó la guerra: ni vencidos ni vencedores. Las taperas las cuenta otro.', 'Paz: ni vencidos ni vencedores.'),
  n('paysandu', 1865, 1, enMapa(-58.1, -32.3), 'Cayó Paysandú, después de un mes de cañón. Al que mandaba lo fusilaron ya rendido.', 'Cayó Paysandú.'),
  n('tripleAlianza', 1865, 5, MVD, 'Hay guerra con el Paraguay, del brazo del Brasil y de Buenos Aires. Andan juntando muchachos.', 'Guerra del Paraguay.'),
  n('flores', 1868, 2, MVD, 'Mataron a Flores en la calle, y a Berro el mismo día.', 'Mataron a Flores y a Berro.'),
  n('tren', 1869, 1, MVD, 'Corre un tren de Montevideo a Las Piedras. El que lo vio dice que grita.', 'Corre el primer tren.'),
  n('finParaguay', 1870, 3, enMapa(-58, -31.4), 'Terminó la guerra del Paraguay. De allá quedó poco, y de los nuestros volvieron menos.', 'Terminó la guerra del Paraguay.'),
  n('lanzas', 1870, 4, enMapa(-57.5, -31.6), 'Aparicio se levantó con los blancos. A lanza, como antes.', 'La revolución de las lanzas.'),
  n('pazAbril', 1872, 4, MVD, 'Firmaron la paz. A los blancos les tocan cuatro departamentos, y a los demás, seguir trabajando.', 'La Paz de Abril.'),
  n('motin', 1875, 1, MVD, 'Los militares echaron al presidente. Un domingo, para no molestar.', 'Motín en Montevideo.'),
  n('latorre', 1876, 3, MVD, 'Manda Latorre. Dicen que ahora se puede dejar el poncho en la tranquera. El dueño del poncho, no.', 'Manda Latorre.'),
  n('escuela', 1877, 8, MVD, 'Salió la ley de la escuela: gratis y para todos. Falta la escuela.', 'La ley de escuela para todos.'),
  n('ingobernables', 1880, 3, MVD, 'Renunció Latorre. Dijo que somos ingobernables. Lo tomamos como un elogio.', 'Renunció Latorre.'),
];

const GANARON: Record<Lado, (k: number) => string> = {
  realista: () => 'los del Rey', artiguista: () => 'los orientales', porteno: (k) => (k < mes(1825, 1) ? 'los porteños' : 'los de las Provincias'),
  portugues: (k) => (k < mes(1822, 10) ? 'los portugueses' : 'los del Imperio'), ingles: () => 'los ingleses',
};
const BATALLADAS: readonly Noticia[] = BATALLAS.map((q) => {
  const quien = GANARON[q.lados[q.gana]](q.mes);
  return { id: q.id, mes: q.mes, pos: q.pos, dicho: `Hubo pelea grande en ${q.nombre}. Dicen que ganaron ${quien}.`, apunte: `En ${q.nombre} ganaron ${quien}.` };
});

export const NOTICIAS: readonly Noticia[] = [...SUCESOS, ...BATALLADAS].sort((a, b) => a.mes - b.mes);
export const laNoticia = (id: string): Noticia | undefined => NOTICIAS.find((q) => q.id === id);

/** El minuto en que eso se sabe en ese lugar. */
export const llegaA = (q: Noticia, donde: Punto): number =>
  minutoDelMes(q.mes) + MINUTOS_DIA * (LEGUAS.sale + Math.hypot(donde.x - q.pos.x, donde.y - q.pos.y) / POR_KM / LEGUAS.kmPorDia);

/** Lo último que llegó ahí: hasta dos cosas, la más nueva primero. La segunda, solo si es casi tan fresca. */
export function noticiasEn(minuto: number, donde: Punto): Noticia[] {
  const llegadas = NOTICIAS.filter((q) => llegaA(q, donde) <= minuto);
  const ultima = llegadas.pop();
  if (!ultima) return [NOTICIAS[0]!];
  const otra = llegadas.pop();
  return otra && ultima.mes - otra.mes <= 2 ? [ultima, otra] : [ultima];
}

const COMO: readonly ((s: string) => string)[] = [
  (s) => s,
  (s) => `Me lo contó un tropero: ${s}`,
  (s) => `${s} O eso dicen en la posta.`,
  (s) => `Según mi compadre, que no estuvo: ${s}`,
  (s) => `Lo cantaron en rueda, con rima. Sin rima es así: ${s}`,
  (s) => `${s} Lo sé porque uno vino y no quiso hablar de otra cosa.`,
];
/** Cómo lo cuenta ese: cada cual a su manera, pero siempre la misma. */
export const contarComo = (dicho: string, semilla: number): string => COMO[Math.abs(Math.floor(semilla)) % COMO.length]!(dicho);
