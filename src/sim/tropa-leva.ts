/** La leva: la partida de siempre, cuando además quiere gente. Lo que se ve está en charla-tropa.ts. */
import { cartel } from './avisos.ts';
import { laPartidaEs, losDe, mandaEn } from './bandos-base.ts';
import { montado } from './caballos.ts';
import { turna } from './charla-oficios.ts';
import { detalleDe } from './charla-pais.ts';
import { desertorDe } from './charla-tropa.ts';
import { papeleta } from './cabildo-papeles.ts';
import { labia } from './destrezas.ts';
import { apuntarHecho } from './hechos.ts';
import { LEVA } from './numeros-tropa.ts';
import { azar, mes, mesDe } from './tiempo.ts';
import { campoDe, en, SITIO } from './tropa-campo.ts';
import { meter } from './tropa-enganche.ts';
import type { IdBando } from './tipos-bandos.ts';
import type { Cruce, Mundo } from './tipos.ts';
import { choque, lugarLibre } from './vivo.ts';

/** Los ingleses, la revolución hasta Tacuarembó, y de la Agraciada a la paz. */
export const enGuerra = (minuto: number): boolean => {
  const k = mesDe(minuto);
  return (k >= mes(1807, 1) && k <= mes(1807, 9)) || (k >= mes(1811, 2) && k < mes(1820, 9)) || (k >= mes(1825, 4) && k < mes(1828, 10));
};

/** Te pararon: ¿además andan levando? */
export function alPararLaLeva(m: Mundo): void {
  const c = m.cruce;
  if (!c || c.clase !== 'partida' || m.tropa.enganche || m.cabildo.preso || !enGuerra(m.minuto) || laPartidaEs(m) === 'tuya') return;
  const bando = mandaEn(m.jugador.pos, m.minuto);
  if (!bando || !campoDe(m.minuto, bando)) return;
  // Al que se fue lo buscan siempre. A las mujeres no las levan, y con la partida enemiga el asunto es otro.
  if (!desertorDe(m, bando)) {
    if (laPartidaEs(m) === 'enemiga' || m.yo.genero === 'ella' || (m.tropa.leva && m.minuto - m.tropa.leva < LEVA.cada) || azar(m) >= LEVA.chance) return;
  }
  m.tropa.leva = Math.floor(m.minuto);
  detalleDe(c).leva = bando;
  cartel(m, 'Esta partida anda juntando gente.');
}

/** A la fila, quieras o no. */
export function llevarPorLeva(m: Mundo, bando: IdBando): void {
  const campo = campoDe(m.minuto, bando);
  delete detalleDe(m.cruce!).leva;
  m.cruce = null;
  if (!campo) return;
  const j = m.jugador;
  const volvio = desertorDe(m, bando);
  delete m.tropa.desertor[bando];
  j.pos = lugarLibre(en(campo, SITIO.entrada), choque(m));
  j.durmiendo = false;
  const q = montado(m);
  if (q) q.pos = { ...j.pos };
  meter(m, bando, LEVA.meses, volvio ? 2 : 0);
  apuntarHecho(m, `Te llevó la leva a ${campo.nombre}.`, true);
  cartel(m, `Te llevan a ${campo.nombre}. Un año de servicio con ${losDe(bando, m.minuto)}. Nadie preguntó.`);
}

/** Lo que se contesta. perseguir: correr detrás, como a cualquiera que se niega. */
export function pedidoLeva(m: Mundo, c: Cruce, que: string, perseguir: (c: Cruce) => void): boolean {
  const d = detalleDe(c);
  const bando = d.leva!;
  const soltar = (texto: string): boolean => {
    delete d.leva;
    d.hablado = false;
    cartel(m, texto);
    return true;
  };
  switch (que) {
    case 'papeleta': return !desertorDe(m, bando) && !!papeleta(m) && soltar(turna(m, c.nombre, ['«En regla. Tenés patrón que te reclame. Seguí.»', '«Este tiene quien lo extrañe. Lárguenlo.»']));
    case 'pagar':
      if (m.jugador.plata < LEVA.precio) return false;
      m.jugador.plata -= LEVA.precio;
      return soltar(turna(m, c.nombre, ['«No te vi. Y vos tampoco me viste.»', '«Hoy conté uno de menos. Yo cuento mal.»']));
    case 'hablar':
      d.hablado = true;
      if (azar(m) < LEVA.hablar + labia(m) + Math.max(0, m.fama) / 250) return soltar(turna(m, c.nombre, ['«Con esa tos no servís ni para juntar leña. Andá.»', '«Bueno, callate. Tanto hablás que me despertás a la tropa. Andá.»']));
      cartel(m, turna(m, c.nombre, ['«Servís lo más bien. Los rengos corren menos.»', '«Todos tienen la madre enferma. A la fila.»']));
      return true;
    case 'monte':
      perseguir(c);
      cartel(m, montado(m) ? '¡Picá! Al monte o cruzando agua no te siguen.' : '¡Corré! Al monte o cruzando agua no te siguen.');
      return true;
    case 'ir': llevarPorLeva(m, bando); return true;
    default: return false;
  }
}
