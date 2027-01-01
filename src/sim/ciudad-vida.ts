/** Vivir adentro: el cuarto de doña Encarnación, la casa, el arcón, la ropa de ciudad, la Casa de Comedias y los tambores. */
import { cartel } from './avisos.ts';
import { lugaresBolsa, traspasar } from './bolsa.ts';
import { turna } from './charla-oficios.ts';
import { aprendeVos } from './destrezas.ts';
import { llamaCiudad } from './ciudad-despues.ts';
import { otraGente } from './epoca.ts';
import { puertaPropia } from './ciudad-techo.ts';
import { CASA, COMEDIAS, CUARTO, TAMBORES, TRAJE } from './numeros-ciudad.ts';
import { DORMIR, MONTON, TOPES } from './numeros.ts';
import { MINUTOS_DIA, fecha } from './tiempo.ts';
import type { Mundo } from './tipos.ts';

const no = (m: Mundo, texto: string): boolean => { cartel(m, texto); return false; };
const hoy = (m: Mundo): number => Math.floor(m.minuto / MINUTOS_DIA);

// ---------- El cuarto y la casa ----------
export const cuartoPago = (m: Mundo): boolean => !!m.ciudad.cuarto && m.ciudad.cuarto.hasta > m.minuto;
/** Meses que quedan pagos, redondeando para arriba. */
export const mesesPagos = (m: Mundo): number => (cuartoPago(m) ? Math.ceil((m.ciudad.cuarto!.hasta - m.minuto) / MINUTOS_DIA) : 0);
/** Lo que cuesta pagar esos meses, con lo atrasado si las cosas siguen ahí. */
export const precioCuarto = (m: Mundo, meses: number): number =>
  CUARTO.precio * meses + (m.ciudad.cuarto && !cuartoPago(m) ? CUARTO.precio : 0);

export function alquilar(m: Mundo, meses: number): boolean {
  if (!Number.isInteger(meses) || meses < 1 || meses > CUARTO.maximo) return false;
  if (mesesPagos(m) + meses > CUARTO.maximo) return no(m, '«Más de un año adelantado no agarro. Trae mala suerte.»');
  const precio = precioCuarto(m, meses);
  if (m.jugador.plata < precio) return no(m, turna(m, 'patrona', ['«El cuarto se paga antes, no después.»', '«Primero la plata, después la llave. Me lo enseñó un marido.»']));
  m.jugador.plata -= precio;
  const desde = cuartoPago(m) ? m.ciudad.cuarto!.hasta : m.minuto;
  m.ciudad.cuarto = { hasta: desde + meses * MINUTOS_DIA };
  cartel(m, turna(m, 'patrona', ['«Es suyo. Puerta con tranca y silencio después de las diez.»', '«Tome la llave. El balde es de todos, el cuarto es suyo.»']));
  return true;
}

export function comprarCasa(m: Mundo): boolean {
  if (m.ciudad.casa) return false;
  if (m.jugador.plata < CASA.precio) return no(m, 'No te alcanza para la casa.');
  m.jugador.plata -= CASA.precio;
  m.ciudad.casa = true;
  cartel(m, '«Firme acá, o haga una cruz. La casa es suya.»');
  return true;
}

export function correrCuarto(m: Mundo): void {
  const c = m.ciudad.cuarto;
  if (!c || m.minuto < c.hasta) return;
  if (m.minuto < c.hasta + CUARTO.guarda) return;
  m.ciudad.cuarto = null;
  // Con casa, lo tuyo está ahí y no se vende nada.
  if (m.ciudad.casa || (!m.ciudad.arcon.length && !m.ciudad.guardada)) return;
  m.ciudad.arcon = [];
  m.ciudad.guardada = 0;
  cartel(m, `${llamaCiudad('patrona')} vendió lo que dejaste en el cuarto, por lo atrasado.`);
}

export function dormirAdentro(m: Mundo): boolean {
  if (!puertaPropia(m)) return false;
  if (m.jugador.cuerpo.sueno >= DORMIR.ofrecer && fecha(m).luz >= 0.5) return no(m, 'No tenés sueño todavía.');
  m.jugador.durmiendo = true;
  cartel(m, 'A dormir, bajo techo.');
  return true;
}

/** que: el índice del bulto, o la plata. */
export function guardarEnArcon(m: Mundo, que: number | 'plata'): boolean {
  if (!puertaPropia(m)) return false;
  const j = m.jugador;
  if (que === 'plata') {
    const van = Math.min(j.plata, TOPES.plata - m.ciudad.guardada);
    j.plata -= van;
    m.ciudad.guardada += van;
    return van > 0;
  }
  const b = Number.isInteger(que) ? j.bolsa[que] : undefined;
  if (!b) return false;
  return traspasar(j.bolsa, b, m.ciudad.arcon, MONTON.arcon) > 0 || no(m, 'No entra más en el arcón.');
}

export function sacarDelArcon(m: Mundo, que: number | 'plata'): boolean {
  if (!puertaPropia(m)) return false;
  const j = m.jugador;
  if (que === 'plata') {
    const van = Math.min(m.ciudad.guardada, TOPES.plata - j.plata);
    j.plata += van;
    m.ciudad.guardada -= van;
    return van > 0;
  }
  const b = Number.isInteger(que) ? m.ciudad.arcon[que] : undefined;
  if (!b) return false;
  return traspasar(m.ciudad.arcon, b, j.bolsa, TOPES.peso, lugaresBolsa(m)) > 0 || no(m, 'No podés cargar más.');
}

// ---------- La ropa ----------
/** De ciudad, puesta y seca: así te miran en el Cabildo y en la guardia. */
export const vestidoDeCiudad = (m: Mundo): boolean => !!m.ciudad.deCampo && m.jugador.ropa.torso.donde === 'puesta' && m.jugador.ropa.torso.agua < 60;

export function comprarTraje(m: Mundo): boolean {
  if (m.ciudad.traje) return false;
  if (m.jugador.plata < TRAJE.precio) return no(m, turna(m, 'tendera', ['«Fiado no doy, que la tela no crece.»', '«Mirar es gratis. El traje, no.»']));
  m.jugador.plata -= TRAJE.precio;
  m.ciudad.traje = true;
  return mudarse(m);
}

/** Ponerse la de ciudad o volver a la de campo. */
export function mudarse(m: Mundo): boolean {
  if (!m.ciudad.traje) return false;
  const a = m.aspecto;
  const antes = m.ciudad.deCampo;
  if (antes) {
    Object.assign(a, antes);
    m.ciudad.deCampo = null;
    cartel(m, 'Volviste a la ropa de siempre.');
    return true;
  }
  m.ciudad.deCampo = { prenda: a.prenda, tela: a.tela, guarda: a.guarda, diseno: a.diseno, chiripa: a.chiripa };
  // Quien usa pollera sigue de pollera, con otro género.
  Object.assign(a, a.prenda === 3 ? { tela: 3, guarda: 0, diseno: 5 } : { prenda: 2, tela: 6, guarda: 0, diseno: 0, chiripa: 6 });
  m.jugador.ropa.torso = { donde: 'puesta', agua: m.jugador.ropa.torso.agua, lugar: null };
  cartel(m, 'Quedaste de ciudad. Hasta caminás distinto.');
  return true;
}

// ---------- La Casa de Comedias ----------
export type Asiento = keyof typeof COMEDIAS.precio;
/**
 * Dónde te dejan sentar. Así se repartía: las mujeres en la cazuela y los africanos arriba,
 * aparte, tengan lo que tengan. [a verificar: los precios y los lugares exactos]
 */
export function asiento(m: Mundo): Asiento {
  // Que se sentara aparte a los negros duró, como mínimo, lo que duró la esclavitud.
  if (m.aspecto.piel === 4 && !otraGente()) return 'arriba';
  if (m.yo.genero === 'ella' || m.aspecto.prenda === 3) return 'cazuela';
  return vestidoDeCiudad(m) ? 'luneta' : 'parado';
}

export function porQueNoFuncion(m: Mundo): string | null {
  const { hora } = fecha(m);
  if (m.ciudad.funcion === hoy(m)) return '«Ya la viste. El mes que viene cambiamos de drama.»';
  return hora >= COMEDIAS.desde && hora < COMEDIAS.hasta ? null : '«La función es de noche, de siete a once.»';
}

export function verFuncion(m: Mundo): boolean {
  const porQue = porQueNoFuncion(m);
  if (porQue) return no(m, porQue);
  const precio = COMEDIAS.precio[asiento(m)];
  if (m.jugador.plata < precio) return no(m, 'No te alcanza la entrada.');
  m.jugador.plata -= precio;
  m.ciudad.funcion = hoy(m);
  m.jugador.cuerpo.salud = Math.min(100, m.jugador.cuerpo.salud + COMEDIAS.salud);
  aprendeVos(m, 'palabra', COMEDIAS.palabra);
  return true;
}

// ---------- Los tambores ----------
/** El mes entero de enero vale por el día de Reyes: un día de juego es un mes. */
export const esReyes = (m: Mundo): boolean => fecha(m).mes === 0;
/** El año de los Reyes que vienen: la invitación vale para esos. */
const proximosReyes = (m: Mundo): number => { const f = fecha(m); return f.mes === 0 ? f.anio : f.anio + 1; };
export const ganadoCon = (m: Mundo, quien: 'aguatero' | 'lavandera'): boolean =>
  quien === 'aguatero' ? m.ciudad.aguas >= TAMBORES.aguas : m.ciudad.joao.puso >= TAMBORES.puso || m.ciudad.joao.fin !== null;
export const invitado = (m: Mundo): boolean => m.ciudad.invitado === proximosReyes(m);

export function invitar(m: Mundo, quien: 'aguatero' | 'lavandera'): boolean {
  if (!ganadoCon(m, quien) || invitado(m)) return false;
  m.ciudad.invitado = proximosReyes(m);
  return true;
}

export function porQueNoTambores(m: Mundo): string | null {
  const { hora, anio } = fecha(m);
  if (!invitado(m)) return 'Nadie te invitó.';
  if (!esReyes(m)) return '«Es para Reyes, en enero. Acordate.»';
  if (m.ciudad.tambores === anio) return 'Ya estuviste este año.';
  return hora >= TAMBORES.desde && hora < TAMBORES.hasta ? null : '«Los cueros suenan de día. Vení de las diez en adelante.»';
}

export function irATambores(m: Mundo): boolean {
  const porQue = porQueNoTambores(m);
  if (porQue) return no(m, porQue);
  m.ciudad.tambores = fecha(m).anio;
  m.jugador.cuerpo.salud = Math.min(100, m.jugador.cuerpo.salud + TAMBORES.salud);
  aprendeVos(m, 'monte', TAMBORES.monte);
  aprendeVos(m, 'palabra', TAMBORES.palabra);
  return true;
}
