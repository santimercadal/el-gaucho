/** Hambre, sed, sueño, calor, salud y males. */
import { avisar, cartel } from './avisos.ts';
import { llueve } from './clima.ts';
import { cercaDeFogon, resguardo } from './lugares.ts';
import { cama } from './obras.ts';
import { CALOR, DORMIR, MALES, NECESIDAD, ROPA } from './numeros.ts';
import { mojado } from './ropa.ts';
import { alDanar, correrMales } from './salud.ts';
import { fecha } from './tiempo.ts';
import { PRENDAS_CUERPO, type Causa, type Mal, type Mundo } from './tipos.ts';

const AVISOS = {
  comida: 'Tenés hambre.', agua: 'Tenés sed.', sueno: 'Se te cierran los ojos.', calor: 'Tenés frío.',
} as const;
const EN_CERO = { comida: 'hambre', agua: 'sed', calor: 'frio' } as const;

const entre = (v: number): number => Math.max(0, Math.min(100, v));

/** Quita salud; si no queda, la causa queda anotada. */
export function danar(m: Mundo, cuanto: number, causa: Causa): void {
  if (m.muerte) return;
  const c = m.jugador.cuerpo;
  const antes = c.salud;
  c.salud = entre(c.salud - cuanto);
  alDanar(m, cuanto, causa);
  if (antes >= 30 && c.salud < 30 && c.salud > 0) cartel(m, 'Estás muy mal. Hacé algo pronto.');
  if (c.salud > 0) return;
  m.muerte = { causa, minuto: m.minuto };
  m.jugador.durmiendo = false;
  avisar(m, { tipo: 'murio' });
}

/** Cuánto baja (negativo) o sube el calor por segundo. */
export function cambioDeCalor(m: Mundo): number {
  const { jugador: j } = m;
  const f = fecha(m);
  const techo = resguardo(m, j.pos);
  let frio = CALOR.estacion[f.estacion] + (1 - f.luz) * CALOR.noche;
  if (llueve(m.clima)) frio += (1 - techo) * (m.clima === 'tormenta' ? CALOR.tormenta : CALOR.lluvia);
  const agua = mojado(m);
  frio += agua === 2 ? CALOR.empapado : agua === 1 ? CALOR.humedo : 0;
  for (const p of PRENDAS_CUERPO) if (j.ropa[p].donde === 'puesta') frio -= ROPA.abrigo[p] * (1 - j.ropa[p].agua / 100);
  if (cercaDeFogon(m, j.pos)) frio -= CALOR.fogon;
  frio -= techo * CALOR.techo;
  const sobra = frio - CALOR.umbral;
  return sobra > 0 ? -sobra * CALOR.cae : CALOR.sube;
}

export function envejecerCuerpo(m: Mundo, dt: number, andando: boolean): void {
  const { jugador: j } = m;
  const c = j.cuerpo;
  const verano = fecha(m).estacion === 'verano';
  const antes = { ...c };
  c.comida = entre(c.comida - (100 / NECESIDAD.comida) * dt);
  c.agua = entre(c.agua - (100 / NECESIDAD.agua) * (verano ? NECESIDAD.aguaVerano : 1) * dt);
  c.sueno = entre(c.sueno + (j.durmiendo ? (100 / DORMIR.reponer) * cama(m) : -100 / NECESIDAD.sueno) * dt);
  c.calor = entre(c.calor + cambioDeCalor(m) * dt);
  for (const k of ['comida', 'agua', 'sueno', 'calor'] as const)
    if (antes[k] >= NECESIDAD.aviso && c[k] < NECESIDAD.aviso) cartel(m, AVISOS[k]);

  if (antes.calor > 0 && c.calor === 0) {
    if (!j.males.enfriado) cartel(m, 'Te agarró un enfriamiento. Buscá un fuego.');
    j.males.enfriado = MALES.enfriado;
  }
  const dano = (100 / NECESIDAD.matar) * dt;
  for (const k of ['comida', 'agua', 'calor'] as const) if (c[k] === 0) danar(m, dano, EN_CERO[k]);
  // El sueño gasta la salud pero no mata: antes te tumba donde estés.
  if (c.sueno === 0) {
    if (c.salud > NECESIDAD.desmayo) danar(m, dano, 'hambre');
    else if (!j.durmiendo && !m.muerte) {
      j.durmiendo = true;
      cartel(m, 'Te caíste de sueño ahí mismo.');
    }
  }

  const { veneno, sangrado, empacho, enfriado } = j.males;
  if (veneno !== undefined) {
    danar(m, (veneno / 100) * (100 / MALES.veneno) * (andando ? MALES.venenoAndando : 1) * dt, 'veneno');
    if (veneno <= MALES.frenado) ponerMal(m, 'veneno', veneno - MALES.seVa * dt, 'Se te pasó el veneno.');
  }
  if (sangrado !== undefined) danar(m, (100 / MALES.sangrado) * dt, 'sangrado');
  if (empacho !== undefined) {
    danar(m, (100 / MALES.empachoDano) * dt, 'empacho');
    ponerMal(m, 'empacho', empacho - dt, 'Se te pasó el empacho.');
  }
  if (enfriado !== undefined) {
    danar(m, (100 / MALES.enfriadoDano) * dt, 'enfriado');
    if (c.calor > NECESIDAD.holgura) ponerMal(m, 'enfriado', enfriado - dt, 'Entraste en calor y se te pasó.');
  }

  correrMales(m, dt, andando);

  const sano = Object.keys(j.males).length === 0;
  if (!m.muerte && sano && [c.comida, c.agua, c.sueno, c.calor].every((v) => v > NECESIDAD.holgura))
    c.salud = entre(c.salud + (100 / NECESIDAD.curar) * dt);
}

export function ponerMal(m: Mundo, mal: Mal, valor: number, alCurar?: string): void {
  if (valor > 0) m.jugador.males[mal] = Math.min(valor, 1000);
  else {
    delete m.jugador.males[mal];
    if (alCurar) cartel(m, alCurar);
  }
}
