/** 1815: la suerte de estancia. Se pide, se puebla en plazo, se pierde o queda; con los portugueses el papel no vale. */
import { cartel } from './avisos.ts';
import { apuntarHecho } from './hechos.ts';
import { PORTUGUESES, tierraDada } from './hechos-pais.ts';
import { TIERRA } from './numeros-hechos.ts';
import { minutoDelMes } from './campanas.ts';
import { MINUTOS_DIA, mesDe } from './tiempo.ts';
import type { Mundo } from './tipos.ts';
import { hecha } from './vivo.ts';

export type Prioridad = 'viuda' | 'primero' | 'casado' | 'comun' | 'holgado';
/** El orden del reglamento (arts. 6 y 7): los más infelices primero. Cómo se aplicaba en el mostrador: [a verificar]. */
export function prioridadDe(m: Mundo): Prioridad {
  if (m.jugador.plata >= TIERRA.holgado) return 'holgado';
  if (!m.pareja && m.hijos.some((h) => h.estado === 'casa')) return 'viuda';
  // Negros libres, zambos e indios: por la piel que se eligió al crear a quien juega.
  if (m.aspecto.piel >= 2) return 'primero';
  return m.pareja ? 'casado' : 'comun';
}

export const corrales = (m: Mundo): number => m.obras.filter((o) => o.clase === 'corral' && hecha(o)).length;
export const tieneRancho = (m: Mundo): boolean => m.obras.some((o) => o.clase === 'rancho' && hecha(o));
export const poblada = (m: Mundo): boolean => tieneRancho(m) && corrales(m) >= TIERRA.corrales;
/** Meses enteros que quedan para que venza. */
export const mesesDePlazo = (m: Mundo): number => Math.max(0, Math.ceil((m.gesta.tierra.vence - m.minuto) / MINUTOS_DIA));
/** Fin del enésimo mes después del que corre. */
const finDeMes = (m: Mundo, n: number): number => minutoDelMes(mesDe(m.minuto) + n + 1);

export const sePide = (minuto: number): boolean => { const k = mesDe(minuto); return k >= TIERRA.desde && k < TIERRA.hasta; };
/** El papel anulado se puede volver a discutir desde 1825. */
export const seRevalida = (m: Mundo): boolean => m.gesta.tierra.anulada && mesDe(m.minuto) >= PORTUGUESES.hasta && (m.gesta.tierra.estado === 'plazo' || m.gesta.tierra.estado === 'dada');

export function porQueNoPedir(m: Mundo): string | null {
  const t = m.gesta.tierra;
  if (!sePide(m.minuto)) return 'Ahora no hay quien reparta.';
  if (t.estado === 'plazo' || t.estado === 'dada') return 'Ya tenés tu suerte. Una por persona.';
  if (t.estado === 'espera') return 'Ya estás anotado en el libro.';
  if (t.estado === 'perdida' && m.minuto < t.vence) return '«Se le venció hace poco. Espere su turno.»';
  return null;
}

/** Posesión desde la denuncia (art. 10), con el plazo del art. 11. */
function darPosesion(m: Mundo): void {
  Object.assign(m.gesta.tierra, { estado: 'plazo', vence: finDeMes(m, TIERRA.plazo), prorroga: false, anulada: false });
  m.tierra.negada = false;
  apuntarHecho(m, 'Te dieron la suerte de estancia de tu rancho.', true);
}

export function pedirTierra(m: Mundo): boolean {
  const no = porQueNoPedir(m);
  if (no) { cartel(m, no); return false; }
  if (prioridadDe(m) === 'holgado') {
    Object.assign(m.gesta.tierra, { estado: 'espera', vence: finDeMes(m, TIERRA.esperaMeses - 1), prorroga: false, anulada: false });
    cartel(m, '«Anotado. Con esa plata, primero pasan los que no tienen nada.»');
  } else {
    darPosesion(m);
    cartel(m, 'Es tuya: rancho y dos corrales en dos meses, y no se vende.');
  }
  return true;
}

export function pedirProrroga(m: Mundo): boolean {
  const t = m.gesta.tierra;
  if (t.estado !== 'plazo' || t.anulada) return false;
  if (t.prorroga) { cartel(m, '«Ya se le dio. Más que eso, ni al cura.»'); return false; }
  t.prorroga = true;
  t.vence += TIERRA.prorroga * MINUTOS_DIA;
  cartel(m, '«Tres meses más. Ni uno arriba de eso.»');
  return true;
}

export function revalidar(m: Mundo): boolean {
  const t = m.gesta.tierra;
  if (!seRevalida(m)) return false;
  t.anulada = false;
  if (!m.gesta.hizo.includes('revalido')) m.gesta.hizo.push('revalido');
  if (t.estado === 'plazo') t.vence = finDeMes(m, TIERRA.plazo);
  apuntarHecho(m, 'Te reconocieron otra vez la suerte de estancia.', true);
  cartel(m, '«El papel vale de nuevo. No lo pierda: ya sabe que los gobiernos cambian.»');
  return true;
}

export function correrTierra(m: Mundo): void {
  const t = m.gesta.tierra;
  if (t.estado === 'no' || t.estado === 'perdida') return;
  const k = mesDe(m.minuto);
  if (t.estado === 'espera') {
    if (k >= PORTUGUESES.desde) t.estado = 'no';
    else if (m.minuto >= t.vence) { darPosesion(m); cartel(m, 'Te llegó el turno: la suerte es tuya. Rancho y dos corrales en dos meses.'); }
    return;
  }
  if (!t.anulada && k >= PORTUGUESES.desde && !m.gesta.hizo.includes('revalido')) {
    t.anulada = true;
    m.tierra.negada = false;
    m.tierra.visto = m.minuto;
    apuntarHecho(m, 'Con los portugueses, tu título de estancia no vale.', true);
    cartel(m, 'Cambió el gobierno: tu papel de la estancia ya no vale.');
  }
  if (!tierraDada(m) || t.estado !== 'plazo') return;
  if (poblada(m)) {
    t.estado = 'dada';
    apuntarHecho(m, 'Poblaste la estancia: quedó a tu nombre.', true);
    cartel(m, 'Rancho y dos corrales: la tierra queda a tu nombre.');
  } else if (m.minuto >= t.vence) {
    // El que ya clavó algo tiene una prórroga sin pedirla.
    if (!t.prorroga && m.obras.some((o) => o.clase === 'rancho' || o.clase === 'corral')) {
      t.prorroga = true;
      t.vence = m.minuto + TIERRA.prorroga * MINUTOS_DIA;
      cartel(m, 'El comisionado vio las estacas: te da tres meses más. Los últimos.');
    } else {
      Object.assign(t, { estado: 'perdida', vence: m.minuto + TIERRA.otraVez * MINUTOS_DIA });
      m.tierra.visto = m.minuto;
      apuntarHecho(m, 'Perdiste la suerte de estancia por no poblarla.', true);
      cartel(m, 'Venció el plazo. Tu suerte de estancia pasó a otro vecino.');
    }
  }
}
