/** La caña y lo demás: por vaso, convidar una vuelta, la mona y la resaca. Tomar no es obligación y nadie te apura. */
import { avisar, cartel, reales } from './avisos.ts';
import { montado } from './caballos.ts';
import { dejar } from './mesa.ts';
import { contar } from './carta.ts';
import { noticia } from './charla-pais.ts';
import { ponerMal } from './cuerpo.ts';
import { deber, credito } from './deudas.ts';
import { entero, num, propio } from './guardado.ts';
import { aprendeVos } from './destrezas.ts';
import { bajoTecho } from './lugares.ts';
import { VINO } from './numeros.ts';
import { CONVIDAR, MONA, PINAS, TRAGO } from './numeros-pulperia.ts';
import { mesaCerca, presentes, quererMas } from './parroquia.ts';
import { pulperoCerca, quererPulpero } from './deudas.ts';
import { MINUTOS_DIA, azar, fecha } from './tiempo.ts';
import { TRAGOS, type Mundo, type Trago } from './tipos.ts';
import { choque, lugarLibre } from './vivo.ts';

export const NOMBRE_TRAGO: Record<Trago, string> = { cana: 'Caña', vino: 'Vino', ginebra: 'Ginebra', cerveza: 'Cerveza inglesa' };
/** Lo que se sirve acá y ahora. */
export function carta(m: Mundo): Trago[] {
  const p = pulperoCerca(m);
  const { anio } = fecha(m);
  return p ? TRAGOS.filter((t) => anio >= TRAGO[t].desde && (t !== 'cerveza' || p.con.startsWith('montevideo:'))) : [];
}
/** De 0 a 1: cuánto pesa lo que se lleva tomado. */
export const mareo = (m: Mundo): number => Math.min(1, (m.jugador.males.borracho ?? 0) / MONA.tumba);
export const conResaca = (m: Mundo): boolean => m.tragos.resaca > m.minuto;
/** Lo que falla la mano, de 0 a 1. */
export const malPulso = (m: Mundo): number => Math.min(1, mareo(m) + (conResaca(m) ? 0.25 : 0));

function tragar(m: Mundo, que: Trago): void {
  const c = m.jugador.cuerpo;
  const t = TRAGO[que];
  c.calor = Math.min(100, c.calor + t.calor);
  c.sueno = Math.max(0, c.sueno + MONA.sueno);
  c.agua = Math.max(0, c.agua + MONA.agua);
  ponerMal(m, 'borracho', Math.min(VINO.tope, (m.jugador.males.borracho ?? 0) + t.borracho));
}
const DICHOS: Record<Trago, readonly string[]> = {
  cana: ['Raspa, baja y se queda a vivir.', 'Es del Brasil. O eso dice el barril.', 'Va derecho a las rodillas.'],
  vino: ['Tinto, tibio y con historia.', 'Áspero, pero honrado.', 'Alguien pisó esto con ganas.'],
  ginebra: ['Huele a monte y a barco.', 'Vino de lejos, y se le nota el viaje.', 'Entra derecha. Sale uno torcido.'],
  cerveza: ['Amarga y con espuma. Los ingleses la toman a propósito.', 'Refresca. Eso se le perdona.'],
};
/** Un vaso. Si uno se cae, el rato que duerme lo corre trasTrago. */
export function tomarTrago(m: Mundo, que: Trago, fiado: boolean): boolean {
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (!TRAGOS.includes(que)) return false;
  const p = pulperoCerca(m);
  if (!p) return no('No hay quién sirva.');
  if (!carta(m).includes(que)) return no('«De eso no hay.»');
  const { precio } = TRAGO[que];
  if (fiado) {
    if (credito(m, p.con) < precio) return no('«Fiado, por hoy, no.»');
    deber(m, p.con, precio, 'fiado');
  } else {
    if (m.jugador.plata < precio) return no('No te alcanza la plata.');
    m.jugador.plata -= precio;
  }
  tragar(m, que);
  const b = m.jugador.males.borracho ?? 0;
  const ds = DICHOS[que];
  cartel(m, b >= MONA.tumba ? 'El techo dio una vuelta, y vos con él.' : b >= MONA.mareado ? 'El mostrador se corre solo. Mejor parar acá.' : ds[Math.floor(azar(m) * ds.length)]!);
  if (b < MONA.mareado) contarRumor(m);
  return true;
}
/** El vaso suelta la lengua: una vez por día, alguien cuenta algo que sirve. */
function contarRumor(m: Mundo): void {
  const dia = Math.floor(m.minuto / MINUTOS_DIA);
  if (m.tragos.rumor === dia) return;
  m.tragos.rumor = dia;
  aprendeVos(m, 'palabra', 1);
  const nuevos = contar(m, m.jugador.pos);
  cartel(m, nuevos.length ? 'Con el vaso en la mano, alguien te explicó unos rumbos. Miralos en la carta.' : `En el mostrador se dice: ${noticia(fecha(m))}`);
}
/** Una vuelta para los que están. Una vez por día alcanza para quedar bien. */
export function convidar(m: Mundo): boolean {
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  const p = pulperoCerca(m);
  const mesa = mesaCerca(m, 160);
  const estan = mesa ? presentes(m, mesa.id) : [];
  if (!p || !estan.length) return no('No hay a quién convidar.');
  const dia = Math.floor(m.minuto / MINUTOS_DIA);
  if (m.tragos.convido === dia) return no('Ya convidaste hoy. Que no parezca promesa de alcalde.');
  const cuesta = (estan.length + 1) * TRAGO.cana.precio;
  if (m.jugador.plata < cuesta) return no('No te alcanza para una vuelta.');
  m.jugador.plata -= cuesta;
  m.tragos.convido = dia;
  for (const q of estan) quererMas(m, q.quien.id, CONVIDAR.aprecio);
  quererPulpero(m, p.con, CONVIDAR.trato);
  m.fama = Math.min(100, m.fama + CONVIDAR.fama);
  tragar(m, 'cana');
  cartel(m, `Pagaste la vuelta. ${estan.length === 1 ? estan[0]!.quien.nombre + ' levantó el vaso.' : 'Se levantaron los vasos.'}`);
  return true;
}
export const tumbado = (m: Mundo): boolean => (m.jugador.males.borracho ?? 0) >= MONA.tumba;

/**
 * Un rato tirado en el suelo, de a poco: puede dejar maltrecho, pero no mata ni cura.
 */
export function tirado(m: Mundo, pasar: (m: Mundo, minutos: number) => void, minutos: number): void {
  const c = m.jugador.cuerpo;
  const salud = c.salud;
  for (let van = 0; van < minutos && !m.muerte; van += 10) {
    c.salud = Math.max(c.salud, PINAS.piso);
    pasar(m, Math.min(10, minutos - van));
  }
  if (!m.muerte) c.salud = Math.max(1, Math.min(salud, c.salud));
}
/** Después del pedido: si se pasó, duerme la mona donde cayó. Se puede despertar sin caballo o con menos plata, pero vivo. */
export function trasTrago(m: Mundo, pasar: (m: Mundo, minutos: number) => void): void {
  if (!tumbado(m) || m.muerte) return;
  // Dormirse en la mesa es levantarse: lo apostado se pierde.
  dejar(m);
  const suyo = montado(m) ?? m.caballos.filter((c) => c.dueno === 'mio' && (c.estado === 'sigue' || c.estado === 'queda'))
    .find((c) => Math.hypot(c.pos.x - m.jugador.pos.x, c.pos.y - m.jugador.pos.y) < 260);
  // Nadie duerme la mona en el recado.
  if (suyo?.estado === 'montado') { suyo.estado = 'queda'; suyo.casa = { ...suyo.pos }; }
  m.jugador.durmiendo = true;
  tirado(m, pasar, MONA.minutos);
  if (m.muerte) return;
  m.jugador.durmiendo = false;
  const c = m.jugador.cuerpo;
  c.sueno = Math.min(100, c.sueno + 35);
  const males: string[] = [];
  if (suyo && m.caballos.includes(suyo) && azar(m) < MONA.caballo) {
    const [d0, d1] = MONA.lejos;
    const a = azar(m) * Math.PI * 2;
    const d = d0 + (d1 - d0) * azar(m);
    suyo.pos = lugarLibre({ x: Math.round(suyo.pos.x + Math.cos(a) * d), y: Math.round(suyo.pos.y + Math.sin(a) * d) }, choque(m));
    suyo.casa = { ...suyo.pos };
    suyo.estado = 'queda';
    males.push(`${suyo.nombre || 'El caballo'} se cansó de esperarte y anda por ahí`);
  }
  if (m.jugador.plata > 3 && !bajoTecho(m, m.jugador.pos) && azar(m) < MONA.robo) {
    const falta = Math.ceil(m.jugador.plata * MONA.parte);
    m.jugador.plata -= falta;
    males.push(`te faltan ${reales(falta)}`);
  }
  avisar(m, { tipo: 'herida' });
  cartel(m, males.length ? `Te despertaste tirado. ${males.join(', y ').replace(/^t/, 'T')}.` : 'Te despertaste tirado, con pasto en la oreja.');
}

/** Con el reloj. */
export function correrTragos(m: Mundo, antes: number): void {
  const t = m.tragos;
  const b = m.jugador.males.borracho;
  if (b !== undefined) { t.pico = Math.max(t.pico, b); return; }
  if (t.pico) {
    if (t.pico >= MONA.resaca) { t.resaca = m.minuto + t.pico * MONA.dura; cartel(m, 'La resaca. Agua, sombra y nadie que hable fuerte.'); }
    t.pico = 0;
  }
  if (conResaca(m)) m.jugador.cuerpo.agua = Math.max(0, m.jugador.cuerpo.agua - (m.minuto - antes) * MONA.seca);
}
export const tragosNuevos = (): Mundo['tragos'] => ({ pico: 0, resaca: 0, convido: -1, rumor: -1 });
export function validarTragos(dato: unknown, m: Mundo): void {
  const t = propio(dato, 'tragos');
  m.tragos = { pico: num(propio(t, 'pico'), 0, VINO.tope, 0), resaca: num(propio(t, 'resaca'), 0, m.minuto + VINO.tope * MONA.dura, 0),
    convido: entero(propio(t, 'convido'), -1, 1e6, -1), rumor: entero(propio(t, 'rumor'), -1, 1e6, -1) };
}
