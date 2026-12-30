/** El estado de la ciudad: de cero, al heredar y desde localStorage. Nada de lo leído se da por bueno. */
import { LIMITES } from '../arte/personaje.ts';
import { bolsa, bool, entero, num, propio, uno } from './guardado.ts';
import { CHANGA, CONTRABANDO, CUARTO, JOAO } from './numeros-ciudad.ts';
import { TOPES } from './numeros.ts';
import { DESTINOS, FARDOS, FINES, type Ciudad, type DeCampo, type Joao } from './tipos-ciudad.ts';
import { FAROLES } from './traza.ts';
import type { Mundo } from './tipos.ts';

const DIA = 1440;
export const joaoNuevo = (): Joao => ({ sabe: false, junta: JOAO.tiene, puso: 0, subio: false, tasado: false, pleito: 0, quiere: false, huye: false, espera: 0, recargo: false, fin: null, destino: null });
export const ciudadNuevo = (): { ciudad: Ciudad } => ({
  ciudad: { pase: 0, cuarto: null, casa: false, arcon: [], guardada: 0, changa: null, hechas: {}, aguas: 0, negado: -1, fardos: {}, traje: false, deCampo: null, funcion: -1, tambores: 0, invitado: 0, joao: joaoNuevo() },
});

/**
 * Con sucesor pasan la casa y lo guardado. Lo demás arranca de cero, salvo lo que ya pasó de verdad:
 * si João quedó libre, libre sigue.
 */
export function heredarCiudad(m: Mundo, sigue: boolean): void {
  const antes = m.ciudad;
  Object.assign(m, ciudadNuevo());
  if (antes.joao.fin) m.ciudad.joao = { ...joaoNuevo(), sabe: true, fin: antes.joao.fin, destino: antes.joao.destino };
  if (!sigue || !antes.casa) return;
  // En dos años la comida y los cueros frescos no aguantan.
  m.ciudad.casa = true;
  m.ciudad.arcon = antes.arcon.filter((b) => !['carneCruda', 'carneAsada', 'leche', 'queso', 'pan', 'cuero', 'cueroMarcado'].includes(b.articulo)).map((b) => ({ ...b }));
  m.ciudad.guardada = antes.guardada;
}

function deCampo(v: unknown): DeCampo | null {
  if (typeof v !== 'object' || v === null) return null;
  const n = (k: keyof DeCampo): number => entero(propio(v, k), 0, LIMITES[k] - 1, 0);
  return { prenda: n('prenda'), tela: n('tela'), guarda: n('guarda'), diseno: n('diseno'), chiripa: n('chiripa') };
}

export function validarCiudad(dato: unknown, m: Mundo): void {
  Object.assign(m, ciudadNuevo());
  const c = m.ciudad;
  const d = propio(dato, 'ciudad');
  const hoy = Math.floor(m.minuto / DIA);
  c.pase = num(propio(d, 'pase'), 0, m.minuto + DIA, 0);
  c.casa = bool(propio(d, 'casa'));
  const hasta = num(propio(propio(d, 'cuarto'), 'hasta'), 0, m.minuto + (CUARTO.maximo + 1) * DIA, -1);
  c.cuarto = hasta >= 0 ? { hasta } : null;
  c.arcon = bolsa(propio(d, 'arcon'), m.minuto);
  c.guardada = entero(propio(d, 'guardada'), 0, TOPES.plata, 0);

  const q = propio(d, 'changa');
  const clase = propio(q, 'clase');
  if (clase === 'bultos' || clase === 'agua' || clase === 'faroles') {
    const total = clase === 'faroles' ? FAROLES.length : CHANGA[clase].total;
    const hecho = entero(propio(q, 'hecho'), 0, total - 1, -1);
    if (hecho >= 0) c.changa = { clase, hecho, total, desde: num(propio(q, 'desde'), 0, m.minuto, m.minuto), lleva: bool(propio(q, 'lleva')) };
  }
  for (const k of ['bultos', 'agua', 'faroles'] as const) {
    const dia = entero(propio(propio(d, 'hechas'), k), 0, hoy, -1);
    if (dia >= 0) c.hechas[k] = dia;
  }
  c.aguas = entero(propio(d, 'aguas'), 0, 9999, 0);
  c.negado = entero(propio(d, 'negado'), -1, hoy, -1);
  let resto: number = CONTRABANDO.tope;
  for (const k of FARDOS) {
    const n = Math.min(resto, entero(propio(propio(d, 'fardos'), k), 0, CONTRABANDO.tope, 0));
    if (n) { c.fardos[k] = n; resto -= n; }
  }
  c.traje = bool(propio(d, 'traje'));
  c.deCampo = c.traje ? deCampo(propio(d, 'deCampo')) : null;
  c.funcion = entero(propio(d, 'funcion'), -1, hoy, -1);
  c.tambores = entero(propio(d, 'tambores'), 0, 2000, 0);
  c.invitado = entero(propio(d, 'invitado'), 0, 2000, 0);

  const j = propio(d, 'joao');
  const r = c.joao;
  r.sabe = bool(propio(j, 'sabe'));
  r.junta = num(propio(j, 'junta'), 0, 1000, JOAO.tiene);
  r.puso = entero(propio(j, 'puso'), 0, TOPES.plata, 0);
  r.subio = bool(propio(j, 'subio'));
  r.tasado = bool(propio(j, 'tasado'));
  r.pleito = num(propio(j, 'pleito'), 0, m.minuto + JOAO.pleito, 0);
  r.quiere = bool(propio(j, 'quiere'));
  r.huye = bool(propio(j, 'huye'));
  r.espera = num(propio(j, 'espera'), 0, m.minuto + JOAO.espera, 0);
  r.recargo = bool(propio(j, 'recargo'));
  r.fin = FINES.includes(propio(j, 'fin') as 'compra') ? uno(propio(j, 'fin'), FINES, 'compra') : null;
  r.destino = r.fin && DESTINOS.includes(propio(j, 'destino') as 'puerto') ? uno(propio(j, 'destino'), DESTINOS, 'puerto') : null;
  if (r.fin) Object.assign(r, { huye: false, pleito: 0 });
  if (!r.quiere) r.huye = false;

}
