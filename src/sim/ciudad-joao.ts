/**
 * La libertad de João Maciel, esclavizado en la barraca de don Jaume. Jacinta, su hermana, junta para comprarla.
 * Tres caminos (la plata, el letrado y la fuga), cada uno con su cola; qué hace después lo decide él.
 */
import { ASPECTO_INICIAL, type Aspecto } from '../arte/personaje.ts';
import { cartel, reales } from './avisos.ts';
import { prender } from './cabildo.ts';
import { labia } from './destrezas.ts';
import { JOAO } from './numeros-ciudad.ts';
import { TOPES } from './numeros.ts';
import { otraGente } from './epoca.ts';
import { MINUTOS_DIA, azar, fecha, mes, mesDe } from './tiempo.ts';
import type { Forastero, Mundo } from './tipos.ts';
import { LUGARES_CIUDAD, MURO_X } from './traza.ts';

export const precioJoao = (m: Mundo): number => {
  const j = m.ciudad.joao;
  return (j.tasado ? JOAO.tasado : j.subio ? JOAO.sube : JOAO.precio) + (j.recargo && !j.tasado ? JOAO.recargo : 0);
};
/** Cuánto falta juntar. */
export const faltaJoao = (m: Mundo): number => Math.max(0, Math.ceil(precioJoao(m) - m.ciudad.joao.junta));
/** Después del pleito o de la fuga, don Jaume no quiere saber nada de vos. */
export const jaumeEnojado = (m: Mundo): boolean => !otraGente() && (m.ciudad.joao.tasado || m.ciudad.joao.fin === 'fuga' || m.ciudad.joao.recargo);

const no = (m: Mundo, texto: string): boolean => { cartel(m, texto); return false; };
/** El que ya no está esperando nada. */
const resuelto = (m: Mundo): boolean => m.ciudad.joao.fin !== null;

export function escuchar(m: Mundo): boolean {
  if (resuelto(m) || m.ciudad.joao.sabe) return false;
  m.ciudad.joao.sabe = true;
  return true;
}

export function ponerPlata(m: Mundo, cuanto: number): boolean {
  const j = m.ciudad.joao;
  if (resuelto(m) || !j.sabe || !Number.isInteger(cuanto) || cuanto <= 0) return false;
  const va = Math.min(cuanto, faltaJoao(m));
  if (!va) return no(m, '«Con esto ya alcanza. Vamos a la barraca.»');
  if (m.jugador.plata < va) return no(m, 'No te alcanza la plata.');
  m.jugador.plata -= va;
  j.junta += va;
  j.puso = Math.min(TOPES.plata, j.puso + va);
  cartel(m, faltaJoao(m) ? '«Queda anotado. No me lo voy a olvidar.»' : '«Con esto llegamos. No lo puedo creer todavía.»');
  return true;
}

/** La ley de diciembre de 1842: desde ahí no hay libertad que comprar. */
const LEY = mes(1842, 12);
/** Ya libre, él elige. No se le pregunta a nadie más. */
function decidir(m: Mundo, fin: 'compra' | 'fuga'): void {
  const j = m.ciudad.joao;
  const guerra = fecha(m).anio >= 1811 && fecha(m).anio <= 1828;
  const opciones = fin === 'compra' ? (['puerto', 'campo'] as const) : guerra ? (['norte', 'armas'] as const) : (['norte', 'campo'] as const);
  Object.assign(j, { fin, huye: false, quiere: false, pleito: 0, destino: opciones[Math.floor(azar(m) * opciones.length)]! });
  quitarJoao(m);
}

/** Jacinta lleva la plata. La primera vez don Jaume sube el precio, salvo que lo haya fijado un juez. */
export function pagarLibertad(m: Mundo): boolean {
  const j = m.ciudad.joao;
  if (resuelto(m) || !j.sabe || j.huye) return false;
  if (faltaJoao(m)) return no(m, `Faltan ${reales(faltaJoao(m))}.`);
  if (!j.tasado && !j.subio) {
    j.subio = true;
    cartel(m, 'Don Jaume contó la plata y la devolvió: ahora pide más.');
    return true;
  }
  j.junta -= precioJoao(m);
  decidir(m, 'compra');
  cartel(m, 'El escribano firmó la carta de libertad. João la leyó dos veces.');
  return true;
}

export function pleitear(m: Mundo): boolean {
  const j = m.ciudad.joao;
  if (resuelto(m) || !j.sabe || j.tasado || j.huye) return false;
  if (j.pleito) return no(m, '«El pedido está presentado. La justicia camina, no corre.»');
  if (m.jugador.plata < JOAO.letrado) return no(m, 'No te alcanza para el papel sellado.');
  m.jugador.plata -= JOAO.letrado;
  j.pleito = m.minuto + JOAO.pleito;
  cartel(m, '«Presentado ante el defensor. Vuelvan en unos meses.»');
  return true;
}

export function proponerFuga(m: Mundo): boolean {
  const j = m.ciudad.joao;
  if (resuelto(m) || !j.sabe || j.quiere) return false;
  if (m.minuto < j.espera) return no(m, '«Ahora lo tienen encerrado y con ojos encima. Más adelante.»');
  j.quiere = true;
  cartel(m, '«Le pregunté. Dice que sí, y que la noche la elige él. Andá a la barraca, de noche.»');
  return true;
}

export function llamarJoao(m: Mundo): void {
  const j = m.ciudad.joao;
  if (!j.quiere || j.huye || resuelto(m)) return;
  j.huye = true;
  cartel(m, '«Vamos por las peñas, agachados. Si nos ven, corro yo más riesgo que vos.»');
}

/** Los vieron: a él lo devuelven a la barraca, y a vos lo que diga la guardia. */
export function joaoAtrapado(m: Mundo): void {
  const j = m.ciudad.joao;
  Object.assign(j, { huye: false, quiere: false, espera: m.minuto + JOAO.espera, recargo: true });
  quitarJoao(m);
  cartel(m, prender(m, 'robo') ? 'Los agarraron. A João se lo llevaron a la barraca y a vos, al calabozo.' : 'Los vieron. A João se lo llevaron de vuelta a la barraca.');
}

const ASPECTO_JOAO: Aspecto = { ...ASPECTO_INICIAL, piel: 4, pelo: 0, peinado: 0, barba: 0, sombrero: 0, prenda: 1, tela: 0, diseno: 0, panuelo: 5, chiripa: 5 };
export const ID_JOAO = 'joao';
export function quitarJoao(m: Mundo): void {
  huellas.delete(m);
  if (m.gente.some((g) => g.quien === ID_JOAO)) m.gente = m.gente.filter((g) => g.quien !== ID_JOAO);
}

const huellas = new WeakMap<Mundo, { x: number; y: number }>();
/** Mientras huye camina atrás tuyo. No se guarda, y la gente del lugar se rearma sola: se vuelve a poner donde venía. */
function seguir(m: Mundo, dt: number): void {
  const { pos } = m.jugador;
  let g = m.gente.find((q) => q.quien === ID_JOAO);
  if (!g) {
    g = { quien: ID_JOAO, sitio: 'intramuros', oficio: 'vecino', nombre: 'João Maciel', aspecto: ASPECTO_JOAO, pos: { ...(huellas.get(m) ?? { x: pos.x, y: pos.y + 2 }) }, mirada: { vista: 'frente', espejo: false, paso: 0 } } satisfies Forastero;
    m.gente.push(g);
  }
  const dx = pos.x - g.pos.x;
  const dy = pos.y - g.pos.y;
  const d = Math.hypot(dx, dy);
  if (d <= 20) { huellas.set(m, g.pos); return; }
  // Pisa por donde pisaste; si quedó muy atrás, te alcanza.
  const k = d > 160 ? 1 - 20 / d : Math.min(1, (90 * dt) / d);
  g.pos = { x: g.pos.x + dx * k, y: g.pos.y + dy * k };
  huellas.set(m, g.pos);
}

export function moverJoao(m: Mundo, dt: number): void {
  const j = m.ciudad.joao;
  if (!j.huye) return;
  // Si te llevan preso por otra cosa, él se vuelve.
  if (m.cabildo.preso) { j.huye = false; quitarJoao(m); return; }
  seguir(m, dt);
  if (m.jugador.pos.x > MURO_X + 140) {
    decidir(m, 'fuga');
    m.buscado = Math.min(100, m.buscado + JOAO.buscado);
    cartel(m, 'João se paró en el campo abierto y respiró hondo. «De acá sigo yo.»');
  } else if (fecha(m).hora >= 6 && fecha(m).hora < 12) {
    Object.assign(j, { huye: false, espera: m.minuto + MINUTOS_DIA });
    quitarJoao(m);
    cartel(m, 'Aclaró. João volvió a la barraca antes que lo echen en falta.');
  }
}

export function correrJoao(m: Mundo, antes: number): void {
  const j = m.ciudad.joao;
  if (resuelto(m)) return;
  if (mesDe(m.minuto) >= LEY) {
    const contar = j.sabe && mesDe(antes) < LEY;
    decidir(m, 'compra');
    if (contar) cartel(m, 'La ley salió, y João está libre. Jacinta: «Lo que juntamos, que sea para empezar».');
    return;
  }
  // Jacinta lava y junta, ayudes o no.
  const dias = Math.floor(m.minuto / MINUTOS_DIA) - Math.floor(antes / MINUTOS_DIA);
  if (dias > 0) j.junta = Math.min(Math.max(j.junta, precioJoao(m)), j.junta + dias * JOAO.lava);
  if (j.pleito && m.minuto >= j.pleito) {
    j.pleito = 0;
    if (azar(m) < JOAO.gana + labia(m)) { j.tasado = true; cartel(m, 'El juez le puso precio a la libertad de João. Don Jaume no puede pedir más.'); }
    else cartel(m, 'El defensor perdió el pedido entre otros cien. Hay que presentarlo de nuevo.');
  }
}

/** Por dónde se lo llama, de noche: el fondo de la barraca. */
export const FONDO_BARRACA = { x: LUGARES_CIUDAD.barraca.x + 44, y: LUGARES_CIUDAD.barraca.y } as const;
