/** Los portones y las peñas: quién pasa, qué dice la guardia y qué le pasa al que se cuela. */
import { esDeLosQueMandan, sitiada } from './bandos.ts';
import { multaEnGuardia, papeleta, prender } from './cabildo.ts';
import { cartel } from './avisos.ts';
import { montado } from './caballos.ts';
import { turna } from './charla-oficios.ts';
import { anotarPortones, cajasDeCiudad, type EstadoPortones } from './ciudad-cajas.ts';
import { labia } from './destrezas.ts';
import { joaoAtrapado } from './ciudad-joao.ts';
import { vestidoDeCiudad } from './ciudad-vida.ts';
import { CONTRABANDO, GUARDIA, PENA, PORTON } from './numeros-ciudad.ts';
import { MINUTOS_DIA, azar, fecha } from './tiempo.ts';
import type { Mundo } from './tipos.ts';
import { MURO_X, PENAS, PORTONES, type IdPorton } from './traza.ts';
import { cambioEn } from './vivo.ts';

/** Desde 1829 no hay muro: nadie frena, nadie pide papeles y de noche se pasa igual. */
const abierta = (m: Mundo): boolean => fecha(m).anio >= 1829;
/** ¿Es la hora en que las hojas están cerradas? De noche, y todo el tiempo durante los sitios. */
export const trancado = (m: Mundo): boolean => { const { hora } = fecha(m); return !abierta(m) && (hora >= PORTON.cierra || hora < PORTON.abre || sitiada(m.minuto)); };
/** ¿Están cerradas las hojas de ese portón? Lo mira el dibujo. */
export const puertaCerrada = (m: Mundo, _cual: IdPorton): boolean => trancado(m);

const vive = (m: Mundo): boolean => m.ciudad.casa || (!!m.ciudad.cuarto && m.ciudad.cuarto.hasta > m.minuto);
/** ¿La guardia te deja pasar de día sin pararte? */
export const tienePaso = (m: Mundo): boolean =>
  abierta(m) || m.ciudad.pase > m.minuto || (m.buscado < GUARDIA.reconoce && (esDeLosQueMandan(m) || (!m.cabildo.multa && (vive(m) || papeleta(m) === 'buena'))));

/** De día y sin paso solo se frena al que viene de afuera. */
const estadoDe = (m: Mundo): EstadoPortones => (trancado(m) ? 'trancado' : !tienePaso(m) && m.jugador.pos.x > MURO_X ? 'afuera' : 'abierto');

const huecos = new WeakMap<Mundo, string>();
/** Avisa a los choques cuando cambia algo en los portones: el estado, o que quien juega salió del hueco. */
export function actualizarPortones(m: Mundo): void {
  const cambio = anotarPortones(m, estadoDe(m));
  const clave = cajasDeCiudad(m).map((c) => c.y0).join();
  if (!cambio && huecos.get(m) === clave) return;
  huecos.set(m, clave);
  for (const p of PORTONES) cambioEn(m, { x: MURO_X, y: (p.y0 + p.y1) / 2 }, 60);
}

const hoy = (m: Mundo): number => Math.floor(m.minuto / MINUTOS_DIA);
/** Con el permiso de hoy. */
const pasar = (m: Mundo): void => { m.ciudad.pase = (hoy(m) + 1) * MINUTOS_DIA; };

/** Si te andan buscando, la guardia te puede reconocer. true: te reconoció y ahí terminó la charla. */
function reconocido(m: Mundo): boolean {
  if (m.buscado < GUARDIA.reconoce) return false;
  const chance = GUARDIA.base + (m.buscado - GUARDIA.reconoce) * GUARDIA.porPunto - (vestidoDeCiudad(m) ? 0.15 : 0);
  if (azar(m) >= chance) return false;
  m.ciudad.negado = hoy(m);
  cartel(m, prender(m, 'sinPapeles') ? turna(m, 'guardia', ['«¡Vos sos el que andan buscando! Caminá.»', '«Esa nariz la leí en un bando. Adentro.»']) : turna(m, 'guardia', ['«Esa cara la tengo en un papel. Mandate mudar antes que llame.»', '«Te conozco y no quiero escribir el parte. Andate.»']));
  return true;
}

export type Paso = 'papel' | 'pagar' | 'labia' | 'multa';
/** Pedirle paso a la guardia, con el portón abierto. */
export function pedirPaso(m: Mundo, como: Paso): boolean {
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (!PORTONES.some((p) => Math.abs(m.jugador.pos.x - MURO_X) <= 14 + PORTON.cerca && m.jugador.pos.y > p.y0 - PORTON.cerca && m.jugador.pos.y < p.y1 + PORTON.cerca)) return no('La guardia está en el portón.');
  if (trancado(m)) return no(sitiada(m.minuto) ? turna(m, 'guardia', ['«Con el sitio puesto no entra ni el Espíritu Santo.»', '«Estamos sitiados, por si no viste los cañones. No se abre.»']) : turna(m, 'guardia', ['«Cerrado hasta las seis. Orden es orden.»', '«Hasta las seis no abro ni a mi madre, y eso que me lleva la vianda.»']));
  if (m.ciudad.negado === hoy(m)) return no(turna(m, 'guardia', ['«Ya te dije que no. Volvé otro día.»', '«¿Otra vez? Hoy no. Mañana me toca a mí también, pero probá.»']));
  if (como === 'pagar' && m.jugador.plata < GUARDIA.peaje) return no('No tenés ni para eso.');
  if (como === 'papel' && !papeleta(m)) return no('No tenés papeleta que mostrar.');
  // Con una multa anotada, o se paga o hay que tener mucha labia.
  const multa = m.cabildo.multa ? multaEnGuardia(m) : 0;
  if (multa && (como === 'papel' || como === 'pagar')) return no(turna(m, 'guardia', ['«Eso está muy bien. ¿Y la multa?»', '«Todo precioso. Pero acá figura una multa.»']));
  if (como === 'multa' && !multa) return no('No debés ninguna multa.');
  if (como === 'multa' && m.jugador.plata < multa) return no('No te alcanza para la multa.');
  if (reconocido(m)) return false;
  if (como === 'papel') {
    if (papeleta(m) === 'falsa' && azar(m) >= GUARDIA.falso + m.yo.sabe['mañas'] * GUARDIA.mañas) {
      m.ciudad.negado = hoy(m);
      return no(prender(m, 'papelFalso') ? turna(m, 'guardia', ['«Esto lo firmó tu abuela. Preso.»', '«El sello está al revés. Caminá adelante.»']) : turna(m, 'guardia', ['«Esta firma no es de nadie. Guardala antes que me enoje.»', '«Yo no sé leer, pero esto está mal hecho. Sacalo de mi vista.»']));
    }
    cartel(m, turna(m, 'guardia', ['«Está en orden. Pasá.»', '«Lindo papel. Pasá, y no lo mojes.»', '«Pasá. Y si vas por la plaza, traeme un pastel.»']));
  } else if (como === 'multa') {
    m.jugador.plata -= multa;
    m.cabildo.multa = 0;
    cartel(m, turna(m, 'guardia', ['«Tachado. Pasá, que ya no figurás.»', '«Una raya y a otra cosa. Pasá.»']));
  } else if (como === 'pagar') {
    m.jugador.plata -= GUARDIA.peaje;
    cartel(m, turna(m, 'guardia', ['«Para la vela de la garita. Pasá, y no te vi.»', '«Uy, me entró tierra en los ojos. Pasá rápido.»', '«Esto es para los guachos de la tropa. Yo soy uno. Pasá.»']));
  } else {
    const chance = GUARDIA.labia + labia(m) + m.yo.sabe.palabra * GUARDIA.palabra + (vestidoDeCiudad(m) ? GUARDIA.ropa : 0);
    if (azar(m) >= chance) { m.ciudad.negado = hoy(m); return no(turna(m, 'guardia', ['«Lindo cuento. No. Por hoy, no.»', '«Ese ya me lo contó otro, y llevaba gallinas. Hoy no.»'])); }
    cartel(m, turna(m, 'guardia', ['«Bueno, bueno. Pasá, que me vas a secar el oído.»', '«Pasá, pasá. Después me contás cómo termina.»']));
  }
  pasar(m);
  actualizarPortones(m);
  return true;
}

/** Los fardos sin papeles se pierden si la guardia mete la mano. */
function revisar(m: Mundo): void {
  const f = m.ciudad.fardos;
  if (!Object.keys(f).length) return;
  if (azar(m) >= CONTRABANDO.revisa - (vestidoDeCiudad(m) ? CONTRABANDO.ropa : 0) - m.yo.sabe['mañas'] * CONTRABANDO.mañas) return;
  m.ciudad.fardos = {};
  cartel(m, '«¿Y esto sin sello? Queda acá, decomisado.» Perdiste los fardos.');
}

/** Devuelve a quien se colaba al lado del muro del que venía. */
function rechazar(m: Mundo, desdeAfuera: boolean): void {
  const p = { x: MURO_X + (desdeAfuera ? 30 : -30), y: m.jugador.pos.y };
  m.jugador.pos = p;
  const c = montado(m);
  if (c) c.pos = { ...p };
}

/** Cuándo lo echaron de las peñas por última vez. Mientras sigue empujando se lo vuelve a echar, sin más vueltas. */
const echados = new WeakMap<Mundo, number>();
function colarse(m: Mundo, entra: boolean): void {
  const noche = trancado(m);
  const joao = m.ciudad.joao.huye;
  // De día, salir no lo pregunta nadie y quien tiene paso entra como quiere.
  if (!noche && !joao && (!entra || tienePaso(m))) { if (entra) pasar(m); return; }
  if (!joao && m.minuto - (echados.get(m) ?? -Infinity) < PENA.empuja) { echados.set(m, m.minuto); rechazar(m, entra); return; }
  const agachado = m.jugador.agachado && !montado(m);
  const chance = !noche ? PENA.dia : joao ? (agachado ? PENA.joaoAgachado : PENA.joaoParado) : agachado ? PENA.agachado : PENA.parado;
  if (azar(m) >= chance) {
    cartel(m, 'Pasaste por las peñas sin que te vieran.');
    if (entra) pasar(m);
    return;
  }
  rechazar(m, entra);
  if (joao) { joaoAtrapado(m); return; }
  // La primera vez te echan. El que insiste el mismo día, o el que ya buscan, va adentro.
  const falta = m.buscado >= GUARDIA.reconoce || (!papeleta(m) && m.ciudad.negado === hoy(m));
  m.ciudad.negado = hoy(m);
  echados.set(m, m.minuto);
  cartel(m, falta && prender(m, 'sinPapeles') ? '«¡Alto ahí! Al calabozo, por colarte.»' : turna(m, 'guardia', ['«¡Quién vive! Por las piedras no, paisano. Volvé por donde viniste.»', '«¡Te estoy viendo! Bajate de las piedras, que te vas a matar y escribo yo.»']));
}

type Antes = { quien: Mundo['jugador']; x: number; y: number };
const antes = new WeakMap<Mundo, Antes>();
/** Cada cuadro: si se cruzó la línea del muro, por las peñas o por un portón. */
export function cruzarMuro(m: Mundo): void {
  const { pos } = m.jugador;
  const a = antes.get(m);
  antes.set(m, { quien: m.jugador, x: pos.x, y: pos.y });
  // Un salto (heredar, cargar) no es un cruce.
  if (!a || abierta(m) || a.quien !== m.jugador || Math.abs(pos.x - a.x) > 24 || (a.x > MURO_X) === (pos.x > MURO_X)) return;
  const entra = a.x > MURO_X;
  if (pos.y > PENAS.y0 - 4 && pos.y <= PENAS.y1) {
    colarse(m, entra);
    antes.set(m, { quien: m.jugador, x: m.jugador.pos.x, y: m.jugador.pos.y });
  } else if (PORTONES.some((p) => pos.y > p.y0 && pos.y < p.y1 + 6)) revisar(m);
}
