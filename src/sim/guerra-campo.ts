/** El campo de batalla sin nadie jugando: los momentos del día, quién forma en cada lado, dónde y con qué cara. Puro. */
import { ASPECTO_INICIAL, type Aspecto } from '../arte/personaje.ts';
import { azar as deCelda } from '../arte/lienzo.ts';
import { hayBandera, BATALLAS, laBatalla, type Batalla0, type IdBatalla, type Lado } from './campanas.ts';
import type { Punto } from './mapa.ts';
import { TRAMOS } from './numeros-guerra.ts';
import { MINUTOS_DIA, mes } from './tiempo.ts';
import type { ArmaDeGuerra, Uniforme, Utileria } from './tipos-campana.ts';
import type { Fase, Papel } from './tipos-guerra.ts';

// ---------- El reloj ----------
const POR_DIA = new Map(BATALLAS.map((q) => [q.mes - 2, q]));
export type Momento = { q: Batalla0; fase: Fase; /** 0 a 1 dentro de la fase. */ t: number };
/** La batalla de hoy y en qué está, o null. Se pregunta en cada cuadro: no hace nada más que mirar el día. */
export function momento(minuto: number): Momento | null {
  const dia = Math.floor(minuto / MINUTOS_DIA);
  const q = POR_DIA.get(dia);
  if (!q) return null;
  const h = minuto / 60 - dia * 24;
  const dura = q.termina - q.empieza;
  const cortes: [Fase, number, number][] = [
    ['junta', q.junta, q.empieza], ['frente', q.empieza, q.empieza + dura * TRAMOS.frente], ['choque', q.empieza + dura * TRAMOS.frente, q.empieza + dura * TRAMOS.choque],
    ['desbande', q.empieza + dura * TRAMOS.choque, q.termina], ['despues', q.termina, TRAMOS.noche],
  ];
  const c = cortes.find(([, a, b]) => h >= a && h < b);
  return c ? { q, fase: c[0], t: (h - c[1]) / (c[2] - c[1]) } : null;
}
export const sePelea = (f: Fase): boolean => f === 'frente' || f === 'choque' || f === 'desbande';

// ---------- Quiénes ----------
const A = (o: Partial<Aspecto>): Aspecto => ({ ...ASPECTO_INICIAL, ...o });
/** Pocas caras y repartidas: cada combinación de cara, ropa y arma es una textura. */
export const CARAS_PELEA = {
  criollo: A({ barba: 2, sombrero: 1, colorSombrero: 5, prenda: 0, tela: 1, diseno: 1 }),
  mozo: A({ piel: 1, barba: 0, sombrero: 2, colorSombrero: 1, prenda: 1, tela: 0 }),
  veterano: A({ piel: 2, barba: 1, peinado: 1, sombrero: 1, colorSombrero: 6, prenda: 0, tela: 3, diseno: 3 }),
  pardo: A({ piel: 3, barba: 0, sombrero: 3, colorSombrero: 1, prenda: 2, tela: 4 }),
  liberto: A({ piel: 4, barba: 0, sombrero: 3, colorSombrero: 1, prenda: 1, tela: 0 }),
  lancera: A({ piel: 2, peinado: 2, barba: 0, sombrero: 2, colorSombrero: 1, prenda: 1, tela: 1, chiripa: 3 }),
  charrua: A({ piel: 3, peinado: 1, barba: 0, sombrero: 2, colorSombrero: 0, prenda: 0, tela: 5, diseno: 3 }),
  guarani: A({ piel: 2, peinado: 0, barba: 0, sombrero: 0, prenda: 1, tela: 0, chiripa: 3 }),
  jefe: A({ barba: 1, sombrero: 1, colorSombrero: 6, prenda: 2, tela: 3 }),
  vecina: A({ peinado: 3, barba: 0, sombrero: 4, colorSombrero: 0, prenda: 3, tela: 5 }),
  rubio: A({ piel: 0, pelo: 2, barba: 0, sombrero: 0, prenda: 1, tela: 1 }),
  colorado: A({ piel: 0, pelo: 4, barba: 1, sombrero: 0, prenda: 1, tela: 1 }),
  moreno: A({ piel: 2, pelo: 0, barba: 1, sombrero: 0, prenda: 1, tela: 3 }),
} as const;
export type Cara = keyof typeof CARAS_PELEA;
export type Clase = 'infante' | 'jinete' | 'lanza' | 'oficial' | 'abanderado' | 'artillero' | 'caballerizo' | 'enfermera';
/** Con quién se puede hablar: el papel que hace en la charla. */
export type Voz = 'oficial' | 'mozo' | 'veterano' | 'liberto' | 'lancera' | 'charrua' | 'guarani' | 'recluta' | 'caballerizo' | 'enfermera';
export type Puesto = {
  n: number; lado: 0 | 1; clase: Clase; cara: Cara; uniforme?: Uniforme; arma: ArmaDeGuerra; /** Pelaje, o -1 si va a pie. */ caballo: number;
  /** Donde forma, desde el centro. */ en: Punto; voz?: Voz; /** Entra recién en el entrevero. */ reserva: boolean;
};

/** Un lado: cuántos de cada clase, con qué ropa, qué caras y quiénes hablan. */
type Fuerza = { infantes?: number; jinetes?: number; lanzas?: number; ropa?: Uniforme; ropaJinetes?: Uniforme | 'sin'; caras: readonly Cara[]; carasJinetes?: readonly Cara[]; sable?: boolean; voces: readonly Voz[] };
const FUERZAS: Record<IdBatalla, readonly [Fuerza, Fuerza]> = {
  cardal: [
    { infantes: 7, jinetes: 6, ropa: 'realista', ropaJinetes: 'sin', caras: ['moreno', 'rubio'], carasJinetes: ['criollo', 'mozo'], voces: ['mozo', 'recluta'] },
    { infantes: 12, jinetes: 3, ropa: 'ingles', caras: ['rubio', 'colorado', 'moreno'], sable: true, voces: ['recluta'] },
  ],
  piedras: [
    { infantes: 10, jinetes: 4, ropa: 'realista', caras: ['moreno', 'rubio'], sable: true, voces: ['recluta'] },
    { lanzas: 5, jinetes: 9, caras: ['criollo', 'mozo', 'veterano', 'pardo'], voces: ['mozo', 'veterano', 'liberto'] },
  ],
  cerrito: [
    { infantes: 10, jinetes: 5, ropa: 'libertos', ropaJinetes: 'sin', caras: ['liberto', 'pardo'], carasJinetes: ['criollo', 'veterano'], voces: ['liberto', 'veterano'] },
    { infantes: 10, jinetes: 5, ropa: 'realista', caras: ['moreno', 'rubio'], sable: true, voces: ['recluta'] },
  ],
  guayabos: [
    { infantes: 5, jinetes: 10, ropa: 'blandengue', ropaJinetes: 'sin', caras: ['criollo', 'veterano'], carasJinetes: ['mozo', 'charrua'], voces: ['charrua', 'mozo', 'veterano'] },
    { infantes: 9, jinetes: 5, ropa: 'porteno', caras: ['moreno', 'pardo'], sable: true, voces: ['recluta', 'liberto'] },
  ],
  indiaMuerta: [
    { lanzas: 5, jinetes: 10, caras: ['criollo', 'mozo', 'pardo', 'lancera'], voces: ['lancera', 'liberto', 'mozo'] },
    { infantes: 9, jinetes: 6, ropa: 'portugues', caras: ['moreno', 'rubio'], sable: true, voces: ['recluta'] },
  ],
  catalan: [
    { lanzas: 5, jinetes: 10, caras: ['criollo', 'liberto', 'charrua', 'lancera'], voces: ['charrua', 'liberto', 'lancera'] },
    { infantes: 9, jinetes: 6, ropa: 'portugues', caras: ['moreno', 'rubio'], sable: true, voces: ['recluta'] },
  ],
  tacuarembo: [
    { infantes: 9, jinetes: 6, ropa: 'portugues', caras: ['moreno', 'rubio'], sable: true, voces: ['recluta'] },
    { lanzas: 8, jinetes: 7, caras: ['guarani', 'mozo', 'veterano', 'lancera'], voces: ['guarani', 'lancera', 'veterano'] },
  ],
  rincon: [
    { infantes: 5, jinetes: 8, ropa: 'imperio', caras: ['moreno', 'rubio'], sable: true, voces: ['recluta'] },
    { jinetes: 13, caras: ['criollo', 'mozo', 'veterano', 'pardo'], voces: ['mozo', 'veterano', 'liberto'] },
  ],
  sarandi: [
    { jinetes: 16, caras: ['criollo', 'mozo', 'veterano', 'liberto'], voces: ['veterano', 'mozo', 'liberto'] },
    { jinetes: 15, ropa: 'imperio', caras: ['moreno', 'rubio', 'pardo'], sable: true, voces: ['recluta'] },
  ],
  ituzaingo: [
    { infantes: 7, jinetes: 8, ropa: 'porteno', ropaJinetes: 'sin', caras: ['moreno', 'liberto'], carasJinetes: ['criollo', 'veterano'], voces: ['liberto', 'veterano', 'recluta'] },
    { infantes: 9, jinetes: 6, ropa: 'imperio', caras: ['moreno', 'rubio', 'pardo'], sable: true, voces: ['recluta'] },
  ],
};
/** Quién sabe pelear al lado de qué cara: la voz busca a uno que se le parezca. */
const CARA_DE_VOZ: Partial<Record<Voz, readonly Cara[]>> = {
  mozo: ['mozo'], veterano: ['veterano', 'criollo'], liberto: ['liberto', 'pardo'], lancera: ['lancera'], charrua: ['charrua'], guarani: ['guarani'],
};
const RESERVAS = 4;

const FLANCO: readonly Punto[] = [
  { x: 222, y: -112 }, { x: 222, y: 112 }, { x: 226, y: -142 }, { x: 226, y: 142 }, { x: 276, y: -122 }, { x: 276, y: 122 }, { x: 280, y: -152 }, { x: 280, y: 152 },
  { x: 222, y: -172 }, { x: 222, y: 172 }, { x: 328, y: -134 }, { x: 328, y: 134 }, { x: 330, y: -164 }, { x: 330, y: 164 }, { x: 278, y: -182 }, { x: 278, y: 182 },
];
const signo = (lado: 0 | 1): number => (lado === 0 ? -1 : 1);
/** Lugares fijos de cada lado, desde el centro. */
export const manada = (q: Batalla0, lado: 0 | 1): Punto => ({ x: q.pos.x + signo(lado) * 440, y: q.pos.y - 70 });
export const carreta = (q: Batalla0, lado: 0 | 1): Punto => ({ x: q.pos.x + signo(lado) * 412, y: q.pos.y + 74 });

const listas = new Map<IdBatalla, readonly Puesto[]>();
/** Todos los que pelean ese día, siempre los mismos y en el mismo orden: n es el índice. */
export function puestosDe(q: Batalla0): readonly Puesto[] {
  const ya = listas.get(q.id);
  if (ya) return ya;
  const r: Puesto[] = [];
  for (const lado of [0, 1] as const) {
    const f = FUERZAS[q.id][lado];
    const s = signo(lado);
    const propias = r.length;
    const deJinete = f.carasJinetes ?? f.caras;
    const ropaJ = f.ropaJinetes === 'sin' ? undefined : f.ropaJinetes ?? f.ropa;
    const poner = (clase: Clase, cara: Cara, arma: ArmaDeGuerra, caballo: number, x: number, y: number, uniforme?: Uniforme, reserva = false, voz?: Voz): void => {
      r.push({ n: r.length, lado, clase, cara, arma, caballo, en: { x: s * x, y }, reserva, ...(uniforme ? { uniforme } : {}), ...(voz ? { voz } : {}) });
    };
    const infante = (i: number, x: number, y: number, reserva = false): void => poner('infante', f.caras[i % f.caras.length]!, 'fusil', -1, x, y, f.ropa, reserva);
    const jinete = (i: number, x: number, y: number, reserva = false): void =>
      poner('jinete', deJinete[i % deJinete.length]!, f.sable && i % 3 === 0 ? 'sable' : 'lanza', Math.floor(deCelda(q.mes, r.length, 981) * 10), x, y, ropaJ, reserva);
    poner('oficial', 'jefe', 'sable', -1, 262, -6, f.ropa, false, 'oficial');
    const filas = f.infantes ?? f.lanzas ?? 0;
    const porFila = Math.max(4, Math.ceil(filas / 2));
    for (let i = 0; i < filas; i++) {
      const x = 176 + Math.floor(i / porFila) * 20;
      const y = Math.round(((i % porFila) - (porFila - 1) / 2) * 24 + (i >= porFila ? 10 : 0));
      if (f.infantes) infante(i, x, y);
      else poner('lanza', f.caras[i % f.caras.length]!, 'lanza', -1, x, y);
    }
    // Sin gente a pie, los de a caballo tapan también el medio.
    for (let i = 0; i < (f.jinetes ?? 0); i++) {
      if (!filas && i < 6) jinete(i, 186 + (i % 2) * 44, -70 + i * 28);
      else { const p = FLANCO[(filas ? i : i - 6) % FLANCO.length]!; jinete(i, p.x, p.y); }
    }
    for (let i = 0; i < q.canones[lado]; i++) poner('artillero', f.caras[i % f.caras.length]!, 'nada', -1, 226, i ? 80 : -78, f.ropa);
    poner('caballerizo', deJinete[deJinete.length - 1]!, 'nada', -1, 400, -52, undefined, false, 'caballerizo');
    poner('enfermera', 'vecina', 'nada', -1, 378, 82, undefined, false, 'enfermera');
    for (let i = 0; i < RESERVAS; i++) { if (f.infantes && i % 2) infante(i, 560, -40 + i * 26, true); else jinete(i, 560, -60 + i * 40, true); }
    // Las voces: el primero que se les parezca y no tenga ya una.
    for (const v of f.voces) {
      const caras = CARA_DE_VOZ[v];
      const quien = r.slice(propias).find((p) => !p.voz && !p.reserva && (p.clase === 'infante' || p.clase === 'jinete' || p.clase === 'lanza') && (!caras || caras.includes(p.cara)));
      if (quien) quien.voz = v;
    }
  }
  listas.set(q.id, r);
  return r;
}
export const puestoDe = (id: IdBatalla, n: number): Puesto | undefined => puestosDe(laBatalla(id)!)[n];

/** Qué se puede hacer de cada lado. Los ingleses no toman gente de acá para pelear. */
export const papelesDe = (lado: Lado): readonly Papel[] => (lado === 'ingles' ? ['caballada', 'heridos'] : ['lanza', 'pie', 'caballada', 'heridos']);
const bandera = (lado: Lado, k: number): string => (lado === 'portugues' && k >= mes(1822, 10) ? 'imperio' : lado);

const cosas = new Map<IdBatalla, readonly Utileria[]>();
/** Lo que no se mueve en todo el día. El cañón va aparte: dispara. */
export function cosasDe(q: Batalla0): readonly Utileria[] {
  const ya = cosas.get(q.id);
  if (ya) return ya;
  const r: Utileria[] = [];
  for (const lado of [0, 1] as const) {
    const s = signo(lado);
    const u = (id: string, cuadro: string, x: number, y: number, base?: readonly [number, number], cuadros?: number, piso?: boolean): void => {
      r.push({ id: `guerra:${lado}:${id}`, cuadro, pos: { x: q.pos.x + s * x, y: q.pos.y + y }, espejo: lado === 1 && !cuadro.startsWith('bandera'), ...(base ? { base } : {}), ...(cuadros ? { cuadros } : {}), ...(piso ? { piso } : {}) });
    };
    if (hayBandera(q.lados[lado], q.mes)) u('bandera', `bandera-${bandera(q.lados[lado], q.mes)}`, 246, 22, [2, 3], 3);
    else u('bandera', 'poste-lanza', 246, 22, [2, 3]);
    u('carreta', 'carreta-0', 412, 74, [30, 10]);
    u('reparo', 'toldito', 366, 116);
    u('fuego', 'fogata', 390, 20, [8, 6], 3);
    u('manada-0', 'caballada', 440, -70, [30, 5]);
    u('manada-1', 'caballada', 476, -106, [30, 5]);
    // Atrás de las sogas, uno para cada lado.
    ([[424, -78], [462, -75], [460, -114], [498, -111]] as const).forEach(([x, y], i) => r.push({ id: `guerra:${lado}:manada-f${i}`, cuadro: `flete-${i}`, pos: { x: q.pos.x + s * x, y: q.pos.y + y }, espejo: i % 2 === 1, base: [18, 4] }));
    if (FUERZAS[q.id][lado].infantes) u('pabellon', 'pabellon', 346, -16, [8, 4]);
    for (let i = 0; i < q.canones[lado]; i++) u(`balas-${i}`, 'balas', 218, i ? 100 : -100);
  }
  cosas.set(q.id, r);
  return r;
}
export const canonesDe = (q: Batalla0): { lado: 0 | 1; i: number; pos: Punto }[] =>
  ([0, 1] as const).flatMap((lado) => Array.from({ length: q.canones[lado] }, (_, i) => ({ lado, i, pos: { x: q.pos.x + signo(lado) * 196, y: q.pos.y + (i ? 84 : -84) } })));
