/** Cómo se traduce el estado del Mundo a cuadros, figuras y rótulos. Sin Phaser. */
import { ajustes, teclaDe } from '../plataforma/ajustes.ts';
import { apuntando } from '../sim/armas.ts';
import { armaEnMano, hojaPara } from '../sim/armas-mano.ts';
import { lanzaEnMano } from '../sim/guerra.ts';
import { revoleo } from '../sim/guerra-bolas.ts';
import { divisaDe } from '../sim/bandos-base.ts';
import { montado, nombreCaballo } from '../sim/caballos.ts';
import { LIMITES, type Aspecto, type Figura } from '../arte/personaje.ts';
import { nombreCorto, nombreDe, otraGente } from '../sim/charla.ts';
import { haciaDonde } from '../sim/lugares.ts';
import type { Caja, Punto } from '../sim/mapa.ts';
import { mojado } from '../sim/mundo.ts';
import { CUERO, PESO, VENDIMIA } from '../sim/numeros.ts';
import { MINUTOS_DIA, fechaDe } from '../sim/tiempo.ts';
import { PRENDAS_CUERPO, type AccionPosible, type Arma, type Bestia, type ClaseObra, type Manera, type Monton, type Mundo, type Obra, type Perro, type Peon, type QuienVecino, type Tumba, type Vibora } from '../sim/tipos.ts';
import { PLANTA } from '../sim/vivo.ts';
import { cuadroVaca } from '../sim/razas-zona.ts';
import { faltaFuego } from '../sim/marca.ts';
import { EL_BICHO } from '../sim/caza.ts';
import { nombreDeCompanero } from '../sim/charla-seguidores.ts';

/** Lo que se tiene en la mano mientras se mantiene la acción. golpeando: el hacha acaba de pegar. */
export function herramienta(a: AccionPosible | null, golpeando: boolean): Figura['arma'] {
  if (a?.tipo === 'carnear' || (a?.tipo === 'cazar' && a.que !== 'agarrar')) return 'facon';
  if (a?.tipo !== 'trabajar') return 'nada';
  if (a.tarea === 'talar' || a.tarea === 'levantar' || a.tarea === 'reparar') return golpeando ? 'hachaBaja' : 'hachaAlta';
  return a.tarea === 'marcar' || a.tarea === 'piedra' ? 'nada' : 'facon';
}

/** Cómo se ve lo que se lleva en la mano: el arco tenso, la honda y las boleadoras de revoleo. */
function enLaMano(m: Mundo, mano: Arma | null): Figura['arma'] {
  if (revoleo(m) >= 0) return 'bolasGira';
  if (!mano) return 'nada';
  const estira = apuntando(m) !== null;
  return mano === 'boleadoras' ? 'bolas' : mano === 'arco' ? (estira ? 'arcoTenso' : 'arco') : mano === 'honda' ? (estira ? 'hondaGira' : 'honda') : mano;
}
export function figuraDe(m: Mundo, arma: Figura['arma'] = 'nada', ms = 0): Figura {
  const j = m.jugador;
  // En el campo de batalla la lanza va a la vista.
  const lanza = arma === 'nada' && !m.muerte ? lanzaEnMano(m) : null;
  const mano = armaEnMano(m);
  const lleva = arma === 'nada' ? enLaMano(m, mano) : arma === 'facon' && (mano === 'caronero' || mano === 'sable') ? mano : arma;
  return {
    puesta: Object.fromEntries(PRENDAS_CUERPO.map((p) => [p, j.ropa[p].donde === 'puesta'])) as Figura['puesta'],
    mojado: mojado(m),
    postura: m.muerte || j.durmiendo ? 'acostado' : montado(m) ? 'montado' : j.agachado ? 'agachado' : 'parado',
    arma: m.muerte ? 'nada' : lanza ? 'lanza' : lleva,
    ...(lanza === 'ristre' ? { enRistre: true } : {}),
    ...(lleva === 'bolasGira' || lleva === 'hondaGira' ? { giro: Math.floor(ms / 90) % 4 } : {}),
    ...(j.corre && !m.muerte && !j.durmiendo && !montado(m) ? { corre: true } : {}),
    ...(m.bandos.mio ? { divisa: divisaDe(m) } : {}),
  };
}

export const claveFigura = (f: Figura): string =>
  `${PRENDAS_CUERPO.map((p) => (f.puesta[p] ? 1 : 0)).join('')}-${f.mojado}-${f.postura}-${f.arma}${f.enRistre ? '-r' : ''}${f.divisa === undefined ? '' : `-${f.divisa}`}`;

export { cuadroVaca };

export function cuadroVibora(v: Vibora, ms: number): string {
  const quien = v.clase === 'coral' ? 'coral' : 'vibora';
  if (v.estado === 'huye') return `${quien}-anda-${1 + (Math.floor(ms / 180) % 2)}`;
  return `${quien}-${v.estado}`;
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
  puestero: 'el puestero', chacarera: 'la chacarera', chacarero: 'el chacarero',
};
export const quienEs = (q: QuienVecino): string => (otraGente() ? nombreCorto(q) : TRATAMIENTO[q] ?? nombreDe(q));

/** Cómo se llama cada obra, con su artículo para las frases. */
export const NOMBRE_OBRA: Record<ClaseObra, readonly [articulo: 'el' | 'la', nombre: string]> = {
  enramada: ['la', 'enramada'], rancho: ['el', 'rancho'], fogon: ['el', 'fogón'], pozo: ['el', 'pozo'], corral: ['el', 'corral'],
  estaqueadero: ['el', 'estaqueadero'], noque: ['el', 'noque'], parral: ['el', 'parral'], catre: ['el', 'catre'], arcon: ['el', 'arcón'],
  estante: ['el', 'estante'], mesa: ['la', 'mesa'], percha: ['la', 'percha'],
};
export const laObra = (c: ClaseObra): string => NOMBRE_OBRA[c].join(' ');
export const PARED_DE: Record<Manera, string> = { quincha: 'palo y barro', terron: 'terrón', piedra: 'piedra' };

const MONTONES: Record<Monton['clase'], string> = {
  suelo: 'Ver lo que hay', pila: 'Ver la pila de cueros', escondite: 'Ver el escondite', arcon: 'Abrir el arcón', estante: 'Ver el estante',
};

/** Lo que haría el botón de acción, en palabras. */
export function rotuloAccion(m: Mundo, a: AccionPosible, apuntando: boolean): string {
  switch (a.tipo) {
    case 'hablar': return `Hablar con ${quienEs(a.quien)}`;
    case 'enlazar': return apuntando ? 'Soltá en la franja clara' : 'Mantené: enlazar';
    case 'soltar': return 'Soltar la vaca';
    case 'sujetar': return 'Mantené: sujetar';
    case 'carnear': return faltaFuego(m) ? 'Sin fogón no hay marca. Mantené: carnear' : 'Mantené: carnear';
    case 'cazar': {
      const b = m.bichos.find((q) => q.id === a.bicho), cual = b ? EL_BICHO[b.clase] : 'el bicho';
      if (a.que === 'herir') return b?.humor === 'cansado' || !b?.humor ? '¡Entrale ahora!' : hojaPara(m, montado(m) !== null) === 'lanza' ? 'Clavar la lanza' : 'Tirarle un golpe';
      return a.que === 'agarrar' ? `Agarrar ${cual}` : a.que === 'cavar' ? `Mantené: cavar y sacar ${cual}` : `Mantené: carnear ${cual}${b?.conDueno ? ', que es de otro' : ''}`;
    }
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
    case 'trabajar': {
      const obra = m.obras.find((o) => o.id === a.id);
      switch (a.tarea) {
        case 'talar': return 'Mantené: hachar';
        case 'paja': return 'Mantené: cortar paja';
        case 'piedra': return 'Mantené: juntar piedras';
        case 'ramas': return 'Mantené: cortar varas';
        case 'levantar': return `Mantené: levantar ${obra ? laObra(obra.clase) : 'la obra'}`;
        case 'reparar': return `Mantené: arreglar ${obra ? laObra(obra.clase) : ''}`.trim();
        case 'marcar': return 'Mantené: marcar la vaca';
        case 'cosechar': return 'Mantené: cosechar la uva';
        case 'cavarLuz': return 'Mantené: cavar donde estaba la luz';
      }
    }
    // falls through: el switch de arriba cubre todas las tareas.
    case 'compas': return a.tipo === 'compas' && a.tarea === 'pisar' ? 'Pisá a compás: apretá en la franja clara' : 'Cortá a compás: apretá en la franja clara';
    case 'canasto': return a.que === 'levantar' ? 'Levantar el canasto' : 'Volcar en el lagar';
    case 'verMonton': {
      const q = m.montones.find((o) => o.id === a.monton);
      return q?.casa ? 'Abrir el arcón ajeno' : MONTONES[q?.clase ?? 'suelo'];
    }
    case 'verObra': {
      const o = m.obras.find((q) => q.id === a.obra);
      return o ? `Ver ${laObra(o.clase)}` : 'Ver la obra';
    }
    case 'verPerro': return `Ver a ${m.perro.nombre || 'tu perro'}`;
    case 'convidarPerro': return 'Convidar carne al perro';
    case 'verVisita': return 'Atender al hombre del papel';
    case 'verGuardia': return 'Hablar con la guardia del portón';
    case 'changa': case 'gesta': case 'verCampana': return a.rotulo;
    case 'verCuarto': return m.ciudad.casa ? 'Entrar a tu casa' : 'Entrar a tu cuarto';
    case 'verCabildo': return a.donde;
    case 'verPelea': return 'Meterte en la pelea';
    case 'verMesa': return 'Arrimarte a la mesa';
    case 'verCobrador': return 'Atender a quien viene a cobrar';
    case 'verCompanero': return `Hablar con ${nombreDeCompanero(a.quien)}`;
    case 'enlazarCaballo': return apuntando ? 'Soltá en la franja clara' : 'Mantené: enlazar al bagual';
    case 'sujetarCaballo': return 'Mantené: sujetar';
    case 'soltarCaballo': return 'Soltar al bagual';
    case 'montar': {
      const c = m.caballos.find((q) => q.id === a.caballo);
      return !c ? 'Montar' : c.dueno === 'ajeno' ? 'Llevarte el caballo ajeno' : c.estado === 'enlazado' ? 'Montar para domarlo' : `Montar ${nombreCaballo(c)}`;
    }
    case 'bajarse': return 'Bajarte';
    case 'jineteada': return 'Aguantá: apretá en la franja clara';
    case 'hablarCon': {
      const g = m.gente.find((q) => q.quien === a.quien);
      return g ? `Hablar con ${g.nombre}` : 'Hablar';
    }
    case 'verCruce': return m.cruce ? `Hablar con ${m.cruce.nombre.replace(/^El /, 'el ')}` : 'Hablar';
    case 'juntar': return `Juntar ${a.que}`;
    case 'faena': return a.rotulo;
    case 'verPersona': { const p = m.personas.find((q) => q.id === a.persona); return p && (p.conocio >= 0 || p.estado === 'conmigo') ? `Hablar con ${p.nombre}` : 'Hablar'; }
    case 'verHijo': { const h = m.hijos.find((q) => q.id === a.hijo); return h ? `Hablar con ${h.nombre}` : 'Hablar'; }
  }
}

// ───────── Obras, montones y perro ─────────

/** Un cuadro de una obra, corrido en el suelo desde su punto de apoyo. planta: lo que ocupa, si es ancha; clase: cómo tapa. techo: va con el frente. */
export type PiezaObra = { cuadro: string; dx: number; dy: number; techo?: boolean; planta?: Caja; clase?: 'cuerpo' | 'abierto' | 'fondo' };
const pieza = (cuadro: string, dx = 0, dy = 0): PiezaObra => ({ cuadro, dx, dy });
const ancha = (cuadro: string, x: number, fondo: number, clase: 'cuerpo' | 'abierto' | 'fondo' = 'cuerpo'): PiezaObra => ({ cuadro, dx: 0, dy: 0, planta: { x0: -x, x1: x, y0: -fondo, y1: 0 }, clase });

const pared = (de: Manera = 'quincha'): string => (de === 'quincha' ? '' : `-${de}`);
/** Con alguien adentro, sin techo y con las paredes de adelante bajitas. */
export const piezasCasa = (adentro = false, manera: Manera = 'quincha'): PiezaObra[] => [ancha(`casa-fondo${pared(manera)}`, 56, 62, 'fondo'), ancha(`${adentro ? 'casa-baja' : 'casa-frente'}${pared(manera)}`, 56, 62), ...(adentro ? [] : [{ ...pieza('casa-techo'), techo: true }])];

/** Cómo se ve una obra terminada. abierta: el arcón, mientras se mira. adentro: quien juega está bajo techo. */
export function piezasHecha(clase: ClaseObra, o: Obra | null, minuto: number, abierta = false, adentro = false, manera = o?.manera): PiezaObra[] {
  switch (clase) {
    case 'rancho': return piezasCasa(adentro, manera);
    case 'corral': return [ancha('corral-obra-fondo', 56, 70, 'fondo'), ancha('corral-obra-frente', 56, 70)];
    // Con alguien debajo se le ven los palos y no la paja.
    case 'enramada': return [adentro ? ancha('enramada-abierta', 37, 37, 'abierto') : ancha('enramada-0', 37, 37)];
    case 'fogon': return [pieza(o && o.hasta <= minuto ? 'fogon-apagado' : 'fogon-0')];
    case 'pozo': return [pieza('pozo-0')];
    case 'estaqueadero': {
      const c = o?.cueros[0];
      return [ancha(`estaqueadero-${!c ? 0 : c.articulo === 'cueroSeco' || c.articulo === 'cueroSecoMarcado' || (o?.sol ?? 0) >= CUERO.sol ? 2 : 1}`, 20, 26, 'abierto')];
    }
    case 'noque': return [pieza(`noque-${o?.cueros.length ? 1 : 0}`)];
    case 'parral': return [ancha(`parral-${etapaParral(o, minuto)}`, 30, 6)];
    case 'arcon': return [pieza(`arcon-${abierta ? 1 : 0}`)];
    default: return [pieza(`${clase}-0`)];
  }
}

/** Una obra sin terminar: estacas en las esquinas, los materiales que ya se pusieron y, en el rancho, cómo va. */
export function piezasObra(m: Mundo, o: Obra, abierta: boolean, adentro: boolean): PiezaObra[] {
  if (o.avance >= 1) return piezasHecha(o.clase, o, m.minuto, abierta, adentro);
  const c = PLANTA[o.clase];
  const chica = c.x1 - c.x0 < 30;
  const estacas = chica ? [pieza('planta-obra')] : [c.x0 + 8, c.x1 - 8].flatMap((dx) => [c.y0 + 14, c.y1].map((dy) => pieza('planta-obra', dx, dy)));
  if (o.clase === 'rancho' && o.avance > 0) { const va = Math.min(3, 1 + Math.floor(o.avance * 3)); return [ancha(`rancho-obra-${va}${va === 3 ? pared(o.manera) : ''}`, 56, 62)]; }
  const puestos = Object.entries(o.puesto).filter(([, n]) => n! > 0);
  return [...estacas, ...puestos.map(([a], i) => pieza(`item-${a}`, (i - (puestos.length - 1) / 2) * 14, -4))];
}

export function cuadroMonton(q: Monton): string {
  if (q.clase === 'pila') {
    const n = q.bolsa.reduce((s, b) => s + b.cantidad, 0);
    return `pila-${n <= 2 ? 1 : n <= 4 ? 2 : n <= 8 ? 3 : 4}`;
  }
  if (q.bolsa.length && q.bolsa.every((b) => b.articulo === 'damajuana')) return 'damajuana-suelo';
  let total = 0;
  let madera = 0;
  for (const b of q.bolsa) {
    const k = PESO[b.articulo] * b.cantidad;
    total += k;
    if (b.articulo === 'palo' || b.articulo === 'vara' || b.articulo === 'lena') madera += k;
  }
  if (total && madera > total * 0.7) return 'lenos';
  return `monton-${total <= 8 ? 0 : total <= 25 ? 1 : 2}`;
}

export function cuadroPerro(p: Perro, andando: boolean): string {
  if (p.estado === 'ladra') return 'perro-ladra';
  if (andando) return `perro-${p.mirada.paso || 1}`;
  return p.estado === 'queda' ? 'perro-echado' : 'perro-quieto';
}

/**
 * La obra que se tiene cerca, para abrir su panel desde la bolsa. El botón de acción no siempre lo ofrece:
 * con los materiales puestos levanta, y de noche junto al fuego manda a dormir.
 */
export function obraCercana(m: Mundo): Obra | undefined {
  const { pos } = m.jugador;
  const lejos = (o: Obra): number => {
    const c = PLANTA[o.clase];
    return Math.hypot(Math.max(o.pos.x + c.x0 - pos.x, 0, pos.x - o.pos.x - c.x1), Math.max(o.pos.y + c.y0 - pos.y, 0, pos.y - o.pos.y - c.y1));
  };
  // Primero lo que está sin terminar; después, lo que más cerca queda.
  const peso = (o: Obra): number => (o.avance < 1 ? 0 : 1000) + Math.hypot(o.pos.x - pos.x, o.pos.y - pos.y);
  return m.obras.filter((o) => lejos(o) <= 40).sort((a, b) => peso(a) - peso(b))[0];
}

/** El canasto con uva, camino al lagar. */
export const llevaCanasto = (m: Mundo): boolean => m.vendimia.paso === 'cargar' && m.vendimia.avance > 0;

/** Qué tan crecida está la parra: recién puesta, crecida o con uva. */
export function etapaParral(o: Obra | null, minuto: number): 0 | 1 | 2 {
  if (!o) return 1;
  const edad = minuto - o.desde;
  if (edad < MINUTOS_DIA * 12) return 0;
  const { mes, anio } = fechaDe(minuto);
  // Con "hasta" puesto, la uva ya se cortó y el vino está en camino.
  return !o.hasta && edad >= MINUTOS_DIA * 36 && mes >= VENDIMIA.desdeMes && mes <= VENDIMIA.hastaMes && o.cosecha !== anio ? 2 : 1;
}

/** Dónde se ofrece poner una obra: delante de quien juega, según para dónde mira. */
export function lugarColocar(m: Mundo, clase: ClaseObra): Punto {
  const { pos, mirada } = m.jugador;
  const c = PLANTA[clase];
  const d = haciaDonde(mirada);
  return {
    x: Math.round(pos.x + d.x * (Math.max(c.x1, -c.x0) + 10)),
    y: Math.round(pos.y + (d.y > 0 ? 8 - c.y0 : d.y < 0 ? -8 - c.y1 : -(c.y0 + c.y1) / 2)),
  };
}

/** Cuatro años de juego (un día vale un mes): de ahí en más los huesos están desparramados. */
const CUATRO_ANIOS = MINUTOS_DIA * 12 * 4;
export const cuadroTumba = (m: Mundo, t: Tumba): 'cruz' | 'resto-0' | 'resto-1' =>
  t.enterrada ? 'cruz' : m.minuto - t.minuto >= CUATRO_ANIOS ? 'resto-1' : 'resto-0';

/** La primera ayuda, en boca de Sabina. */
export function ayudaDeSabina(tactil: boolean): string[] {
  const andar = (['arriba', 'izquierda', 'abajo', 'derecha'] as const).map((a) => teclaDe(a));
  return [
    'Despertaste. Te junté del camino: acá hay techo y fogón.',
    tactil ? `Para andar, apoyá el pulgar a la ${ajustes().lado} y arrastralo. Poquito, caminás; más allá del circulito, corrés.` : `Para andar: las flechas o ${andar.every((t) => t.length === 1) ? andar.join('') : andar.join(', ')}. Con ${teclaDe('correr')} corrés y con ${teclaDe('agacharse')} te agachás.`,
    tactil ? 'El botón de la mano hace lo que dice el cartel: hablar, beber, enlazar.' : `Con ${teclaDe('confirmar')} o espacio hacés lo que dice el cartel: hablar, beber, enlazar.`,
    tactil ? 'El de la bolsa guarda comida y ropa, y ahí está Construir.' : `Con ${teclaDe('bolsa')} abrís tu bolsa: comida y ropa. Con ${teclaDe('construir')}, lo que podés construir.`,
    `Este país es grande para andarlo a pie. Conseguite un caballo. ${tactil ? 'El papel doblado es' : `Con ${teclaDe('mapa')} ves`} el mapa.`,
  ];
}

const NOMBRES = ['Cruz', 'Reyes', 'Trinidad', 'Rosario', 'Santos', 'Paz', 'Nieves', 'Ventura', 'Asunción', 'Merced'];
/** Quien sigue: nombre y aspecto al azar, que después se pueden cambiar. */
export function personaAlAzar(anterior: string, azar: () => number): { nombre: string; aspecto: Aspecto } {
  const nombres = NOMBRES.filter((n) => n !== anterior);
  const aspecto = Object.fromEntries((Object.keys(LIMITES) as (keyof Aspecto)[]).map((k) => [k, Math.floor(azar() * LIMITES[k])])) as Aspecto;
  return { nombre: nombres[Math.floor(azar() * nombres.length)]!, aspecto };
}

/** Qué cuadro del atlas lleva cada animal de la faena. null: lo dibuja otro (las yeguas van con los caballos). */
export function cuadroBestia(b: Bestia, i = 0): string | null {
  if (b.clase === 'yegua') return null;
  if (b.clase === 'lechera') return `vaca-${i % 3}${b.paso ? `-${b.paso}` : ''}`;
  if (b.clase === 'ternero') return `ternero-${b.paso}`;
  return b.estado === 'sujeta' ? 'oveja-maneada' : `oveja${b.estado === 'lista' ? '-esquilada' : ''}-${b.paso}`;
}
