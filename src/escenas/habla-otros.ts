/**
 * Quién habla en los paneles que no son la charla de siempre: el de la puerta, el Cabildo, los bandos, la ciudad, las
 * campañas. Las listas de cosas (tratar, libreta, bolsa, tragos, toros) no son charla y quedan como están. Puro: solo mira.
 */
import { GENTE } from '../arte/gente.ts';
import type { Aspecto } from '../arte/personaje.ts';
import { MAYORDOMO } from '../sim/alambre.ts';
import { nombreOficio } from '../sim/charla-pais.ts';
import { CARAS_PELEA } from '../sim/guerra-campo.ts';
import { sueltoDe } from '../sim/sueltos-gente.ts';
import { CARAS } from '../sim/tropa-campo.ts';
import type { Punto } from '../sim/pais.ts';
import type { Forastero, Mundo } from '../sim/tipos.ts';
import type { Ficha } from './habla.ts';
import type { Estado, Panel } from './paneles.ts';

export type Otro = { id: string; ficha: Ficha };

const mayuscula = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
/** Quién atiende cada vista de la ciudad. */
const DE_CIUDAD: Partial<Record<string, Forastero['oficio']>> = {
  alquiler: 'patrona', casa: 'escribano', bultos: 'capataz', agua: 'aguatero', faroles: 'farolero', barraca: 'barraquero',
  contrabando: 'marinero', tienda: 'tendera', comedias: 'comica', letrado: 'letrado', joao: 'lavandera',
};
const DEL_CABILDO: Partial<Record<string, Forastero['oficio'][]>> = { escribano: ['escribano'], alcalde: ['alcalde'], letrado: ['letrado'], guardia: ['soldado', 'oficial'] };

function forastero(m: Mundo, quien: string | undefined, oficios: readonly Forastero['oficio'][] = []): Forastero | undefined {
  const lejos = (g: Forastero): number => Math.hypot(g.pos.x - m.jugador.pos.x, g.pos.y - m.jugador.pos.y);
  return m.gente.find((g) => g.quien === quien) ?? m.gente.filter((g) => oficios.includes(g.oficio) && lejos(g) < 240).sort((a, b) => lejos(a) - lejos(b))[0];
}
const deGente = (g: Forastero | undefined): Otro | null =>
  g?.aspecto ? { id: g.quien, ficha: { nombre: g.nombre, oficio: mayuscula(nombreOficio(g.oficio)), cara: g.aspecto, pos: g.pos } } : null;
const alguien = (id: string, nombre: string, oficio: string, cara: Aspecto, pos: Punto | null = null): Otro => ({ id, ficha: { nombre, oficio, cara, pos } });

export function otroQueHabla(m: Mundo, e: Estado, panel: Panel): Otro | null {
  const conCara = (oficio: string): Otro | null => (panel.cara ? alguien(`${e.tipo}:${panel.titulo}`, panel.titulo, oficio, panel.cara.aspecto) : null);
  switch (e.tipo) {
    case 'visita': return alguien('visita', panel.titulo, 'Viene por el campo', GENTE.dueno, m.visita?.pos ?? null);
    case 'cabildo': { const o = DEL_CABILDO[e.vista]; return o ? deGente(forastero(m, e.quien, o)) : null; }
    case 'preso': return e.vista === 'charla' ? conCara('En la celda') : null;
    case 'bando': return e.vista === 'levantar' || e.vista === 'dejar' || e.vista === 'soltar' || e.quien === undefined ? null : deGente(forastero(m, e.quien));
    case 'guardia': return deGente(forastero(m, undefined, ['soldado', 'oficial'])) ?? alguien('porton', 'El de guardia', 'En el portón', CARAS_PELEA.criollo);
    case 'ciudad': {
      if (e.vista === 'colocar') return deGente(forastero(m, e.quien));
      const o = DE_CIUDAD[e.vista];
      return o ? deGente(forastero(m, e.quien, [o])) : null;
    }
    case 'campana': break;
    default: return null;
  }
  switch (e.de) {
    case 'sueltos': {
      const q = e.vista === 'fogon' ? undefined : sueltoDe(e.dato ?? '');
      return q && panel.titulo === q.nombre ? alguien(q.id, q.nombre, 'Del rancherío', q.aspecto) : null;
    }
    case 'tropa': {
      if (e.vista === 'requisa') return alguien('requisa', 'El de la partida', 'Requisa', CARAS.sargento);
      const rol = e.dato ?? 'sargento';
      const cara = rol === 'jefe' ? CARAS.jefe : rol === 'pagador' ? CARAS.viejo : rol === 'curandera' || rol === 'china' ? CARAS.china : rol === 'cantor' ? CARAS.paisano : rol === 'sargento' ? CARAS.sargento : CARAS.mozo;
      return alguien(`tropa:${rol}`, panel.titulo, 'En el campamento', cara);
    }
    case 'guerra': return e.vista === 'preso' ? null : conCara('En el campo de pelea');
    case 'anos': return e.vista === 'viejo' || e.vista === 'sigue' ? conCara(e.vista === 'viejo' ? 'A la puerta' : 'De los tuyos') : null;
    case 'alambre': return e.vista === 'cuadrilla' ? alguien('capataz', panel.titulo, 'Capataz de cuadrilla', CARAS_PELEA.veterano) : alguien('mayordomo', panel.titulo, 'De la estancia', MAYORDOMO);
    case 'hechos': {
      if (e.vista === 'diario') return null;
      const familia = e.vista === 'vuelve' ? CARAS.paisano : e.vista === 'compartir' || e.vista === 'familias' ? CARAS.vecina : e.vista === 'generos' ? CARAS_PELEA.colorado : e.vista === 'playa' ? CARAS.mozo : null;
      return familia ? alguien(`hechos:${e.vista}`, panel.titulo, 'Por el camino', familia) : deGente(forastero(m, e.dato));
    }
    default: return null;
  }
}
