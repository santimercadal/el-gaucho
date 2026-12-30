/** Qué hacen los botones del Cabildo y del calabozo. Sin Phaser. */
import { dichoCabildo } from '../sim/cabildo-preso.ts';
import type { Mundo } from '../sim/tipos.ts';
import type { EstadoCabildo } from '../sim/tipos-cabildo.ts';
import { CERRAR, NO, panel, pedir, type Respuesta } from './elegir-comun.ts';

const VISTAS = ['alcalde', 'escribano', 'letrado', 'guardia'];
/** Un botón 'cabildo-…' apretado desde la charla con quien. */
export const desdeCharlaCabildo = (_m: Mundo, quien: string, id: string): Respuesta | null => {
  const vista = id.slice('cabildo-'.length);
  return VISTAS.includes(vista) ? panel({ tipo: 'cabildo', vista, quien, mensaje: '' }, true) : null;
};

export function eligeCabildo(m: Mundo, e: EstadoCabildo, id: string): Respuesta | null {
  const [clase, ...resto] = id.split(':');
  const dato = resto.join(':');
  const hacer = (que: string, con = ''): Respuesta => pedir({ tipo: 'cabildo', que, ...(con ? { dato: con } : {}) }, (ok, dicho) => {
    const mensaje = (ok ? dichoCabildo(m) || dicho : dicho) || NO;
    // Si el trámite terminó mal, lo que sigue es el calabozo.
    if (m.cabildo.preso && e.tipo === 'cabildo') return panel({ tipo: 'preso', vista: 'preso', mensaje }, true);
    // Las respuestas de la celda se leen en la vista desde la que se pidieron; al salir, en la principal.
    return panel({ ...e, vista: e.tipo === 'preso' && !m.cabildo.preso ? 'preso' : e.vista, mensaje }, true);
  });
  const ver = (vista: string): Respuesta => panel({ ...e, vista, mensaje: '' }, true);

  if (e.tipo === 'preso') {
    if (id === 'salir') return CERRAR;
    if (id === 'menu') return { a: 'menu' };
    if (id === 'volver') return ver('preso');
    if (id === 'ver-charla') return ver('charla');
    if (id === 'ver-letrado') return ver('letrado');
    if (clase === 'defensa') return hacer('defensa', dato);
    return ['pagar', 'cumplir', 'amigo', 'leva', 'fugarse', 'esperar', 'conversar', 'aprender'].includes(id) ? hacer(id) : null;
  }
  if (id === 'dejar') return CERRAR;
  if (id === 'volver') {
    if (e.vista === 'pasquin') return ver(m.gente.some((g) => g.quien === e.quien && g.oficio === 'letrado') ? 'letrado' : 'escribano');
    return e.quien === undefined ? CERRAR : panel({ tipo: 'gente', quien: e.quien, vista: 'charla', paginas: null, pagina: 0, mensaje: '' }, true);
  }
  if (id === 'pasquin') return ver('pasquin');
  if (clase === 'papel') return hacer('papel', dato);
  if (clase === 'entrar') return hacer('audiencia', dato);
  if (id === 'multa') return hacer('pagarMulta');
  if (id === 'multa-guardia') return hacer('pagarGuardia');
  if (id === 'causa') return hacer('causa');
  if (clase === 'denuncia') return hacer('denunciar', dato);
  if (clase === 'presentar') return hacer('presentar', dato);
  if (clase === 'p') return hacer('escribir', dato);
  return id === 'favor' || id === 'letras' || id === 'clavar' ? hacer(id) : null;
}
