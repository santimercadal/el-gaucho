/** Entrada del país: caballos, ríos, carta, fauna, gente y cruces. El núcleo llama solo a esto. Contrato en docs/etapa-4.md. */
import { cabalgar, correrCaballos, heredarCaballos, montado, moverCaballos, nadando, pedidoCaballo, validarCaballos } from './caballos.ts';
import { cartel } from './avisos.ts';
import { cartaVacia, moverCarta, rumbear, validarCarta } from './carta.ts';
import { correrCruces, moverCruce, pedidoCruce } from './cruces.ts';
import { danar } from './cuerpo.ts';
import { moverFauna } from './fauna.ts';
import { correrGente, moverGente, pedidoGente, validarGente } from './gente.ts';
import { RIO } from './numeros.ts';
import { correrRios, pasoCrecido, validarRios } from './rios.ts';
import { cercaDeAgua, orillaHonda } from './terreno.ts';
import { fecha, mesDe } from './tiempo.ts';
import type { Mundo, Pedido } from './tipos.ts';
import { sacarDeEncima } from './vivo.ts';
import { aliviarZonas, anioDelMapa } from './zonas.ts';

export { cabalgar, montado };

export type EstadoViaje = Pick<Mundo, 'caballos' | 'bichos' | 'gente' | 'cruce' | 'tomados' | 'crecida' | 'visto' | 'sabe' | 'rumbo' | 'renombre'>;
export const viajeNuevo = (): EstadoViaje => ({
  caballos: [], bichos: [], gente: [], cruce: null, tomados: [], crecida: { chica: 0, grande: 0 }, visto: cartaVacia(), sabe: [], rumbo: null, renombre: {},
});

/** Antes de cada cuadro: el mapa del año que corre, y tirar lo armado que quedó lejos. */
export function prepararMapa(m: Mundo): void {
  if (anioDelMapa(fecha(m).anio, mesDe(m.minuto))) sacarDeEncima(m);
  aliviarZonas();
}

const avisados = new WeakMap<Mundo, boolean>();
/** El agua que arrastra: la creciente que te agarró adentro, o el caballo sin fondo en lo hondo. */
function arrastrar(m: Mundo, dt: number): void {
  const { pos } = m.jugador;
  const mal = cercaDeAgua(pos.x, pos.y) && orillaHonda(pos.x, pos.y) < 0 && (pasoCrecido(m, pos.x, pos.y) !== null || (nadando(pos) && (montado(m)?.fondo ?? 0) <= 0));
  if (mal && !avisados.get(m)) cartel(m, 'El agua te arrastra. ¡Salí de ahí!');
  avisados.set(m, mal);
  if (mal) danar(m, RIO.arrastra * dt, 'ahogado');
}

/** Cada cuadro. sujeta: se está aguantando un lazo. */
export function moverViaje(m: Mundo, dt: number, sujeta: boolean): void {
  moverCaballos(m, dt, sujeta);
  arrastrar(m, dt);
  if (m.muerte) return;
  moverFauna(m, dt);
  moverGente(m, dt);
  moverCruce(m, dt);
  moverCarta(m);
}
/** Con el reloj, también durmiendo. */
export function correrViaje(m: Mundo, antes: number): void {
  correrRios(m, antes);
  correrCaballos(m, antes);
  correrGente(m, antes);
  if (!m.jugador.durmiendo) correrCruces(m, antes);
}
/** null: ese pedido no es de acá. */
export const pedidoViaje = (m: Mundo, p: Pedido): boolean | null => (p.tipo === 'rumbo' ? rumbear(m, p.sitio) : null) ?? pedidoCaballo(m, p) ?? pedidoGente(m, p) ?? pedidoCruce(m, p);

/** Quien sigue conoce solo su pago, y encuentra los caballos que quedaron en el rancho. */
export function heredarViaje(m: Mundo): void {
  heredarCaballos(m);
  const { caballos } = m;
  Object.assign(m, viajeNuevo(), { caballos });
}
/** Va después del jugador: el montado está donde está el jugador. */
export function validarViaje(dato: unknown, m: Mundo): void {
  validarCaballos(dato, m);
  validarRios(dato, m);
  validarCarta(dato, m);
  validarGente(dato, m);
}
