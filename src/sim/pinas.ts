/** A las piñas: rondas de pegar, cubrirse o agarrar. Lastiman y voltean; no matan a nadie. */
import { avisar, cartel } from './avisos.ts';
import { danar } from './cuerpo.ts';
import { trasPinasCobro, trasPinasDeuda } from './deudas.ts';
import { entero, num, propio, uno } from './guardado.ts';
import { dejar } from './mesa.ts';
import { aprendeVos, puede } from './destrezas.ts';
import { DESTREZA } from './numeros-gente.ts';
import { PINAS } from './numeros-pulperia.ts';
import { ayudan, enContra, trasPelea } from './seguidores.ts';
import { elParroquiano, nombreCon } from './parroquia.ts';
import { azar } from './tiempo.ts';
import { malPulso } from './tragos.ts';
import { GOLPES, type Golpe, type Mundo } from './tipos.ts';

/** pegar le gana a agarrar, agarrar a cubrirse, cubrirse a pegar. */
const GANA: Record<Golpe, Golpe> = { pegar: 'agarrar', agarrar: 'cubrirse', cubrirse: 'pegar' };
function preparar(m: Mundo): void {
  const p = m.pinas!;
  const r = azar(m);
  p.viene = r < 0.48 ? 'pegar' : r < 0.76 ? 'agarrar' : 'cubrirse';
  // Lo que se le ve venir. Con vino encima se ve cualquier cosa.
  const claro = azar(m) < PINAS.avisa + (puede(m, 'leerAlOtro') ? DESTREZA.leerAlOtro : 0) - PINAS.mareo * malPulso(m);
  p.amaga = claro ? p.viene : GOLPES[Math.floor(azar(m) * 3)]!;
}
export function empezarPinas(m: Mundo, contra: string, motivo: 'deuda' | 'cobro' | 'trampa', cuantos: number): void {
  enContra(m, contra);
  // Cada uno de los tuyos se lleva a uno de ellos.
  const n = Math.max(1, Math.min(3, cuantos) - ayudan(m));
  // Irse a las manos es levantarse de la mesa: lo apostado se pierde.
  dejar(m);
  m.pinas = { contra, motivo, vos: Math.round(70 + m.jugador.cuerpo.salud * 0.3), otro: Math.round(80 + (n - 1) * 100 * PINAS.otro), ronda: 0, cuantos: n, viene: 'pegar', amaga: 'pegar' };
  preparar(m);
}
/** Con la guardia alta, lo que entra entra menos. */
const duele = (m: Mundo, golpe: number): number => (puede(m, 'guardia') ? Math.round(golpe * DESTREZA.guardia) : golpe);
const DICE: Record<Golpe, readonly [string, string, string]> = {
  // Ganaste el cruce, empataron, lo ganó el otro.
  pegar: ['Le entró de lleno.', 'Se dieron los dos a la vez.', 'La atajó y te la devolvió.'],
  agarrar: ['Lo agarraste con la guardia alta y fue al suelo.', 'Se trenzaron y no pasó nada bueno.', 'Fuiste a agarrarlo y te recibió con el puño.'],
  cubrirse: ['Te cubriste y le contestaste.', 'Los dos esperando. Un perro bostezó.', 'Te agarró cubierto y te revoleó.'],
};
/** Cómo se lee lo que viene. */
export const LEE: Record<Golpe, string> = { pegar: 'Echa el hombro para atrás.', agarrar: 'Abre los brazos y se te viene bajo.', cubrirse: 'Junta los codos y espera.' };

function terminar(m: Mundo, gano: boolean | null): void {
  const p = m.pinas!;
  m.pinas = null;
  aprendeVos(m, 'pelea', DESTREZA.sube.pina);
  const nombre = elParroquiano(p.contra)?.nombre ?? (p.motivo === 'deuda' ? 'El Ñato' : nombreCon(p.contra));
  if (gano) {
    cartel(m, `${nombre} quedó sentado en el pasto, pensando.`);
    danar(m, Math.min(PINAS.gana, Math.max(0, m.jugador.cuerpo.salud - PINAS.piso)), 'caida');
  } else if (gano === false) {
    // Nunca mata: por mal que se esté, queda un resto.
    const c = m.jugador.cuerpo;
    c.salud = Math.max(Math.min(c.salud, PINAS.piso), c.salud - PINAS.salud);
    avisar(m, { tipo: 'herida' });
    cartel(m, p.motivo === 'deuda' ? 'Te despertaste en el suelo, con las cuentas saldadas.' : 'Te despertaste en el suelo. El suelo, bien.');
  } else cartel(m, 'Saliste corriendo. No fue lindo, pero fue rápido.');
  if (p.motivo === 'deuda') trasPinasDeuda(m, p.contra, gano);
  else trasPinasCobro(m, p.contra, gano);
  if (gano !== null) trasPelea(m, gano);
}
/** Un cruce. Devuelve false si no hay pelea. El tiempo que se está tirado lo corre quien llama, ver volteado. */
export function golpear(m: Mundo, que: Golpe | 'correr'): boolean {
  const p = m.pinas;
  if (!p) return false;
  if (que === 'correr') {
    if (azar(m) < PINAS.correr / p.cuantos + 0.1) { terminar(m, null); return true; }
    p.vos = Math.max(0, p.vos - duele(m, PINAS.entra));
    cartel(m, 'Te agarraron del poncho.');
  } else {
    if (!GOLPES.includes(que)) return false;
    const fuerza = 0.85 + Math.max(m.yo.sabe.campo, m.yo.sabe.pelea) / 400 - 0.3 * malPulso(m);
    const suma = Math.floor(azar(m) * PINAS.azar);
    if (GANA[que] === p.viene) p.otro -= Math.round((PINAS.entra + suma) * fuerza);
    else if (que === p.viene) {
      if (que !== 'cubrirse') { p.otro -= Math.round(PINAS.cambia * fuerza); p.vos -= duele(m, PINAS.cambia); }
    } else p.vos -= duele(m, PINAS.entra - 4 + suma);
    cartel(m, DICE[que][GANA[que] === p.viene ? 0 : que === p.viene ? 1 : 2]);
    p.otro = Math.max(0, p.otro);
    p.vos = Math.max(0, p.vos);
  }
  p.ronda++;
  if (p.otro <= 0 && p.vos > 0) terminar(m, true);
  else if (p.vos <= 0) { terminar(m, false); volteados.add(m); }
  else preparar(m);
  return true;
}
const volteados = new WeakSet<Mundo>();
/** Una sola vez: el rato que se estuvo en el suelo. */
export const volteado = (m: Mundo): boolean => volteados.delete(m);

export function validarPinas(dato: unknown, m: Mundo): void {
  const p = propio(dato, 'pinas');
  const contra = propio(p, 'contra');
  const motivo = uno(propio(p, 'motivo'), ['deuda', 'cobro', 'trampa'] as const, 'trampa');
  m.pinas = null;
  if (typeof contra !== 'string' || (motivo === 'deuda' ? !m.deudas.some((d) => d.con === contra) : !elParroquiano(contra))) return;
  if (motivo === 'cobro' && !m.deben.some((d) => d.quien === contra)) return;
  m.pinas = { contra, motivo, vos: num(propio(p, 'vos'), 1, 100, 50), otro: num(propio(p, 'otro'), 1, 200, 50), ronda: entero(propio(p, 'ronda'), 0, 1000, 0),
    cuantos: entero(propio(p, 'cuantos'), 1, 3, 1), viene: uno(propio(p, 'viene'), GOLPES, 'pegar'), amaga: uno(propio(p, 'amaga'), GOLPES, 'pegar') };
}
