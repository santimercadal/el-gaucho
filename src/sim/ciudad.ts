/** Montevideo adentro de los muros: la guardia de los portones, el cuarto, el trabajo, la barraca, la tienda, la Casa de Comedias y los tambores. */
import { cartel } from './avisos.ts';
import { montado } from './caballos.ts';
import { turna } from './charla-oficios.ts';
import { correrJoao, FONDO_BARRACA, llamarJoao, moverJoao, escuchar, pagarLibertad, pleitear, ponerPlata, proponerFuga } from './ciudad-joao.ts';
import { actualizarPortones, cruzarMuro, pedirPaso, puertaCerrada, tienePaso } from './ciudad-porton.ts';
import { PUERTA_CASA, PUERTA_CUARTO } from './ciudad-techo.ts';
import { colocarFardos, comprarFardo, correrChanga, dejarChanga, fardos, hacerPaso, pasoChanga, tomarChanga, venderPila } from './ciudad-trabajo.ts';
import { alquilar, comprarCasa, comprarTraje, correrCuarto, dormirAdentro, guardarEnArcon, invitar, irATambores, mudarse, sacarDelArcon, verFuncion } from './ciudad-vida.ts';
import { COMEDIAS, LASTRE, PORTON, RADIO_CIUDAD, TAMBORES } from './numeros-ciudad.ts';
import { RADIO } from './numeros.ts';
import { fecha } from './tiempo.ts';
import type { AccionCiudad, Fardo } from './tipos-ciudad.ts';
import type { Mundo, Pedido } from './tipos.ts';
import { FAROLES, MURO_X, portonEn } from './traza.ts';
import type { OficioSitio } from './sitios.ts';

export { ciudadNuevo, heredarCiudad, validarCiudad } from './ciudad-estado.ts';
export { cajasDeCiudad } from './ciudad-cajas.ts';
export { puertaCerrada } from './ciudad-porton.ts';
export { vestidoDeCiudad } from './ciudad-vida.ts';

/** ¿Está prendido ese farol (su índice en FAROLES)? Lo mira el dibujo. */
export function farolPrendido(m: Mundo, i: number): boolean {
  const c = m.ciudad.changa;
  if (c?.clase === 'faroles') return i < c.hecho;
  return i >= 0 && i < FAROLES.length && fecha(m).luz < 0.5;
}

/** Por cuánto se multiplica el paso: lo que se lleva al hombro pesa. */
export const lastreCiudad = (m: Mundo): number =>
  (m.ciudad.changa?.lleva && m.ciudad.changa.clase !== 'faroles' ? LASTRE.carga : 1) * LASTRE.fardo ** fardos(m);

const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);
/** A qué distancia está la persona más cercana con la que se puede conversar. */
const personaA = (m: Mundo): number => m.gente.reduce((d, g) => (g.quien === 'joao' ? d : Math.min(d, dist(g.pos, m.jugador.pos) <= RADIO.hablar ? dist(g.pos, m.jugador.pos) : Infinity)), Infinity);

/** Lo que ofrece el botón de acción acá, o null. */
export function accionCiudad(m: Mundo): AccionCiudad | null {
  if (montado(m)) return null;
  const { pos } = m.jugador;
  const persona = personaA(m);
  // Trabajando, la changa va antes que la charla: las casas y la gente están pegadas.
  const paso = pasoChanga(m);
  if (paso) return { tipo: 'changa', rotulo: paso.rotulo };
  const j = m.ciudad.joao;
  if (j.quiere && !j.huye && fecha(m).luz < 0.2 && dist(pos, FONDO_BARRACA) <= RADIO_CIUDAD.puesto) return { tipo: 'changa', rotulo: 'Llamar a João, bajito' };
  // En las puertas, si hay alguien más cerca que la puerta, se le habla.
  const casa = m.ciudad.casa && dist(pos, PUERTA_CASA) <= RADIO_CIUDAD.puerta;
  const cuarto = !!m.ciudad.cuarto && dist(pos, PUERTA_CUARTO) <= RADIO_CIUDAD.puerta;
  if ((casa && dist(pos, PUERTA_CASA) <= persona) || (cuarto && dist(pos, PUERTA_CUARTO) <= persona)) return { tipo: 'verCuarto' };
  if (portonEn(pos.x, pos.y, PORTON.cerca) && (puertaCerrada(m, 'sanPedro') || (pos.x > MURO_X && !tienePaso(m)))) return { tipo: 'verGuardia' };
  return null;
}

/** La acción 'changa', apretada: lo que diga el rótulo. */
export function tocarChanga(m: Mundo): void {
  const a = accionCiudad(m);
  if (a?.tipo !== 'changa') return;
  if (pasoChanga(m)) hacerPaso(m);
  else llamarJoao(m);
}

/** Cada cuadro. dt en segundos. */
export function moverCiudad(m: Mundo, dt: number): void {
  cruzarMuro(m);
  if (m.ciudad.changa && montado(m)) dejarChanga(m);
  moverJoao(m, dt);
  actualizarPortones(m);
}
/** Al correr el reloj, de antes a m.minuto. */
export function correrCiudad(m: Mundo, antes: number): void {
  correrChanga(m);
  correrCuarto(m);
  correrJoao(m, antes);
  actualizarPortones(m);
}

/** A quién hay que tener enfrente para cada pedido. */
const CON: Record<string, readonly OficioSitio[]> = {
  changa: ['capataz', 'aguatero', 'farolero'], alquilar: ['patrona'], comprarCasa: ['escribano'], barraca: ['barraquero'], fardo: ['marinero'],
  colocar: ['pulpero', 'estanciera', 'puestero', 'posta', 'cacique'], traje: ['tendera'], funcion: ['comica'], invitacion: ['aguatero', 'lavandera'], tambores: ['aguatero', 'lavandera'],
  escuchar: ['lavandera'], poner: ['lavandera'], pagar: ['lavandera'], fuga: ['lavandera'], pleito: ['letrado'],
};
const CLASE_DE: Partial<Record<OficioSitio, 'bultos' | 'agua' | 'faroles'>> = { capataz: 'bultos', aguatero: 'agua', farolero: 'faroles' };
const enfrente = (m: Mundo, oficios: readonly OficioSitio[]) =>
  m.gente.find((g) => g.quien !== 'joao' && oficios.includes(g.oficio) && dist(g.pos, m.jugador.pos) <= RADIO.trato);

/** null: ese pedido no es de acá. */
export function pedidoCiudad(m: Mundo, p: Pedido): boolean | null {
  if (p.tipo !== 'ciudad') return null;
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (m.jugador.durmiendo) return no('Dormido no se puede.');
  if (m.cabildo.preso || m.pinas) return no('Ahora no.');
  const d = p.dato;
  const objeto: number | 'plata' = d === 'plata' ? 'plata' : Number(d);
  switch (p.que) {
    case 'papel': case 'pagarPaso': case 'labia': case 'multa': return pedirPaso(m, p.que === 'pagarPaso' ? 'pagar' : p.que);
    case 'dormir': return dormirAdentro(m);
    case 'guardar': return guardarEnArcon(m, objeto);
    case 'sacar': return sacarDelArcon(m, objeto);
    case 'dejarChanga': return dejarChanga(m);
    case 'vestir': return mudarse(m);
    default: break;
  }
  if (!Object.hasOwn(CON, p.que)) return false;
  const g = enfrente(m, CON[p.que]!);
  if (!g) return no('No está. Arrimate donde anda.');
  if (p.que === 'colocar' && g.sitio === 'intramuros') return no(turna(m, g.quien, ['«Acá adentro, con el resguardo al lado, ni loco.»', '«Guardá eso. Del otro lado de la muralla, hablamos.»']));
  switch (p.que) {
    case 'changa': return tomarChanga(m, CLASE_DE[g.oficio] ?? 'bultos');
    case 'alquilar': return alquilar(m, Number(d));
    case 'comprarCasa': return comprarCasa(m);
    case 'barraca': return venderPila(m);
    case 'fardo': return comprarFardo(m, d as Fardo);
    case 'colocar': return colocarFardos(m);
    case 'traje': return comprarTraje(m);
    case 'funcion': return verFuncion(m);
    case 'invitacion': return invitar(m, g.oficio as 'aguatero' | 'lavandera');
    case 'tambores': return irATambores(m);
    case 'escuchar': return escuchar(m);
    case 'poner': return ponerPlata(m, Number(d));
    case 'pagar': return pagarLibertad(m);
    case 'fuga': return proponerFuga(m);
    default: return pleitear(m);
  }
}

/** Lo que lleva tiempo después de un pedido hecho. */
export function trasCiudad(m: Mundo, p: Pedido, pasar: (m: Mundo, minutos: number) => void): void {
  if (p.tipo !== 'ciudad') return;
  if (p.que === 'funcion') pasar(m, COMEDIAS.minutos);
  else if (p.que === 'tambores') pasar(m, TAMBORES.minutos);
  else if (p.que === 'pleito' || p.que === 'pagar') pasar(m, 60);
}
