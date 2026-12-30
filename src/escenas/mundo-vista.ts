/** Cómo se traduce el estado del Mundo a cuadros, figuras y rótulos. Sin Phaser. */
import { LIMITES, type Aspecto, type Figura } from '../arte/personaje.ts';
import { nombreDe } from '../sim/charla.ts';
import { mojado } from '../sim/mundo.ts';
import { MINUTOS_DIA } from '../sim/tiempo.ts';
import { PRENDAS_CUERPO, type AccionPosible, type Mundo, type Peon, type QuienVecino, type Tumba, type Vaca, type Vibora } from '../sim/tipos.ts';

export function figuraDe(m: Mundo, carneando: boolean): Figura {
  const j = m.jugador;
  return {
    puesta: Object.fromEntries(PRENDAS_CUERPO.map((p) => [p, j.ropa[p].donde === 'puesta'])) as Figura['puesta'],
    mojado: mojado(m),
    postura: m.muerte || j.durmiendo ? 'acostado' : j.agachado ? 'agachado' : 'parado',
    arma: carneando && !m.muerte ? 'facon' : 'nada',
  };
}

export const claveFigura = (f: Figura): string =>
  `${PRENDAS_CUERPO.map((p) => (f.puesta[p] ? 1 : 0)).join('')}-${f.mojado}-${f.postura}-${f.arma}`;

export const cuadroVaca = (v: Vaca): string =>
  v.estado === 'muerta' ? `vaca-caida-${v.variante}` : v.estado === 'osamenta' ? `osamenta-${v.id % 2}` : `vaca-${v.variante}${v.paso ? `-${v.paso}` : ''}`;

export function cuadroVibora(v: Vibora, ms: number): string {
  if (v.estado === 'huye') return `vibora-anda-${1 + (Math.floor(ms / 180) % 2)}`;
  return `vibora-${v.estado}`;
}

/** El signo sobre la cabeza del peón: lo que anda pensando, sin palabras. */
export function signoPeon(p: Peon): 'signo-duda' | 'signo-alerta' | 'signo-mira' | null {
  if (p.estado === 'sospecha' || p.estado === 'busca') return 'signo-duda';
  if (p.estado === 'persigue') return 'signo-alerta';
  if (p.estado === 'apunta') return 'signo-mira';
  return null;
}
export const peonArmado = (p: Peon): boolean => p.estado === 'persigue' || p.estado === 'apunta' || p.estado === 'recarga' || p.estado === 'busca';

const TRATAMIENTO: Record<QuienVecino, string> = {
  curandera: 'Sabina', pulpero: 'el pulpero', paisano: 'el paisano', carneador: 'el carneador', carneadora: 'la carneadora',
};
export const quienEs = (q: QuienVecino): string => TRATAMIENTO[q] ?? nombreDe(q);

/** Lo que haría el botón de acción, en palabras. */
export function rotuloAccion(m: Mundo, a: AccionPosible, apuntando: boolean): string {
  switch (a.tipo) {
    case 'hablar': return `Hablar con ${quienEs(a.quien)}`;
    case 'enlazar': return apuntando ? 'Soltá en la franja clara' : 'Mantené: enlazar';
    case 'soltar': return 'Soltar la vaca';
    case 'sujetar': return 'Mantené: sujetar';
    case 'carnear': return 'Mantené: carnear';
    case 'ayudar': return 'Mantené: ayudar';
    case 'tomarAgua': return 'Tomar agua';
    case 'asar': return 'Asar la carne';
    case 'dormir': return 'Dormir';
    case 'matarVibora': return 'Matar la yarará';
    case 'recoger': {
      const t = m.tumbas[a.tumba];
      return t?.enterrada ? `Ver lo de ${t.nombre}` : 'Revisar el cuerpo';
    }
    case 'enterrar': return 'Mantené: enterrar';
  }
}

/** Cuatro años de juego (un día vale un mes): de ahí en más los huesos están desparramados. */
const CUATRO_ANIOS = MINUTOS_DIA * 12 * 4;
export const cuadroTumba = (m: Mundo, t: Tumba): 'cruz' | 'resto-0' | 'resto-1' =>
  t.enterrada ? 'cruz' : m.minuto - t.minuto >= CUATRO_ANIOS ? 'resto-1' : 'resto-0';

/** La primera ayuda, en boca de Sabina. */
export function ayudaDeSabina(tactil: boolean): string[] {
  return [
    'Despertaste. Te junté del camino: acá hay techo y fogón.',
    tactil ? 'Para andar, apoyá el pulgar a la izquierda y arrastralo.' : 'Para andar: las flechas o WASD. Para agacharte, Shift o Q.',
    tactil ? 'El botón de la mano hace lo que dice el cartel: hablar, beber, enlazar.' : 'Con E o espacio hacés lo que dice el cartel: hablar, beber, enlazar.',
    tactil ? 'El de la bolsa guarda comida y ropa. Si te va mal, mirá ahí.' : 'Con B abrís tu bolsa: comida y ropa. Si te va mal, mirá ahí.',
  ];
}

const NOMBRES = ['Cruz', 'Reyes', 'Trinidad', 'Rosario', 'Santos', 'Paz', 'Nieves', 'Ventura', 'Asunción', 'Merced'];
/** Quien sigue: nombre y aspecto al azar, que después se pueden cambiar. */
export function personaAlAzar(anterior: string, azar: () => number): { nombre: string; aspecto: Aspecto } {
  const nombres = NOMBRES.filter((n) => n !== anterior);
  const aspecto = Object.fromEntries((Object.keys(LIMITES) as (keyof Aspecto)[]).map((k) => [k, Math.floor(azar() * LIMITES[k])])) as Aspecto;
  return { nombre: nombres[Math.floor(azar() * nombres.length)]!, aspecto };
}
