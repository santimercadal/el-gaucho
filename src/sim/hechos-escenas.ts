/** Los ingleses en Montevideo (1807), la Agraciada (1825) y las familias que bajan de las Misiones (1828). Todo sale del reloj. */
import { cartel, avisar } from './avisos.ts';
import { dar, gastar } from './bolsa.ts';
import { tirarAlforjas } from './caballos.ts';
import { minutoDelMes } from './campanas.ts';
import { apuntarHecho } from './hechos.ts';
import { ASPECTOS, aLado, alguien, comidaQueDar, cosa, dist, mirarHacia, sumarFama } from './hechos-comun.ts';
import { AGUA_INGLESA, BAJADA, GENEROS, PLAYA } from './numeros-hechos.ts';
import { TOPES } from './numeros.ts';
import { CAMINOS_REALES, elPueblo, type Punto } from './pais.ts';
import { orillaHonda } from './terreno.ts';
import { MINUTOS_DIA, mes, mesDe } from './tiempo.ts';
import { CENTRO_CIUDAD, LUGARES_CIUDAD, MURO_X, PORTONES } from './traza.ts';
import type { Figurante, Utileria } from './tipos-campana.ts';
import type { Mundo } from './tipos.ts';


type Vista = { figurantes: Figurante[]; utileria: Utileria[] };
const NADA: Vista = { figurantes: [], utileria: [] };
const no = (m: Mundo, texto: string): boolean => { cartel(m, texto); return false; };
const unaVez = (m: Mundo, que: string): boolean => {
  if (m.gesta.hizo.includes(que)) return false;
  m.gesta.hizo.push(que);
  return true;
};

// ---------- Los ingleses ----------
export const INGLESES = { desde: mes(1807, 2), embarcan: mes(1807, 9), hasta: mes(1807, 10) };
export const hayIngleses = (minuto: number): boolean => { const k = mesDe(minuto); return k >= INGLESES.desde && k < INGLESES.hasta; };
export const enMontevideo = (p: Punto): boolean => dist(p, CENTRO_CIUDAD) < 900;
export const PUESTOS_INGLESES = { generos: { x: 8722, y: 37270 }, diario: { x: 8640, y: 37270 } } as const;

const casaca = (id: string, pos: Punto, cara: 'canario' | 'paisano', mas: Partial<Figurante> = {}): Figurante => alguien(id, ASPECTOS[cara](), pos, { uniforme: 'ingles', arma: 'fusil', ...mas });

export function vistaIngleses(m: Mundo): Vista {
  if (!hayIngleses(m.minuto) || !enMontevideo(m.jugador.pos)) return NADA;
  if (mesDe(m.minuto) >= INGLESES.embarcan) {
    const muelle = LUGARES_CIUDAD.puerto;
    return {
      figurantes: Array.from({ length: 8 }, (_, i) => casaca(`embarca-${i}`, { x: muelle.x + (i % 2 ? 8 : -6), y: muelle.y - 20 + i * 16 }, i % 3 ? 'canario' : 'paisano', { mirada: mirarHacia(0, -1) })),
      utileria: [cosa('lancha', 'lanchon', { x: muelle.x + 44, y: muelle.y - 60 }), cosa('bandera', 'bandera-ingles', { x: muelle.x - 26, y: muelle.y + 70 }, { cuadros: 3 })],
    };
  }
  const guardia = PORTONES.flatMap((p, i) => [casaca(`porton-${i}`, { x: MURO_X - 22, y: p.y0 - 2 }, 'canario'), casaca(`porton-b-${i}`, { x: MURO_X - 22, y: p.y1 + 14 }, 'paisano')]);
  return {
    figurantes: [
      ...guardia,
      casaca('plaza-0', { x: 8600, y: 37236 }, 'canario'), casaca('plaza-1', { x: 8776, y: 37236 }, 'paisano'),
      casaca('sargento', { x: 8684, y: 37192 }, 'canario', { arma: 'sable', signo: 'manda' }),
      alguien('mercader', ASPECTOS.canario(), { x: PUESTOS_INGLESES.generos.x, y: PUESTOS_INGLESES.generos.y - 14 }),
    ],
    utileria: [
      cosa('bandera-plaza', 'bandera-ingles', { x: 8660, y: 37190 }, { cuadros: 3 }),
      cosa('bandera-fuerte', 'bandera-ingles', { x: LUGARES_CIUDAD.fuerte.x + 34, y: LUGARES_CIUDAD.fuerte.y }, { cuadros: 3 }),
      cosa('generos', 'mesa-campana', PUESTOS_INGLESES.generos),
      cosa('diario', 'mesa-campana', PUESTOS_INGLESES.diario),
    ],
  };
}

export function comprarGenero(m: Mundo, que: string): boolean {
  if (!hayIngleses(m.minuto) || !Object.hasOwn(GENEROS, que) || dist(PUESTOS_INGLESES.generos, m.jugador.pos) > 80) return false;
  const a = que as keyof typeof GENEROS;
  if (m.jugador.plata < GENEROS[a]) return no(m, '«No money, no goods.» Eso se entiende en cualquier idioma.');
  if (!dar(m, a, 1)) return no(m, 'No entra más en la bolsa.');
  m.jugador.plata -= GENEROS[a];
  avisar(m, { tipo: 'consiguio', articulo: a, cantidad: 1 });
  return true;
}

/** Una vez: venderles agua o no. */
export function aguaDeLosIngleses(m: Mundo, vender: boolean): boolean {
  if (!hayIngleses(m.minuto) || !enMontevideo(m.jugador.pos) || !unaVez(m, 'aguaInglesa')) return false;
  if (vender) {
    m.jugador.plata = Math.min(TOPES.plata, m.jugador.plata + AGUA_INGLESA);
    sumarFama(m, -3);
    cartel(m, 'Pagan bien y al contado. La vecina de enfrente te cerró la ventana.');
  } else {
    sumarFama(m, 3);
    cartel(m, '«Ni agua.» En la cuadra se enteraron, y te saludan distinto.');
  }
  return true;
}

export function correrIngleses(m: Mundo): void {
  if (!hayIngleses(m.minuto) || !enMontevideo(m.jugador.pos) || m.jugador.durmiendo) return;
  if (mesDe(m.minuto) >= INGLESES.embarcan) {
    if (!unaVez(m, 'vioSalida')) return;
    apuntarHecho(m, 'Viste embarcar a los ingleses en Montevideo.', true);
    m.gesta.sabe.push('seFueron');
    cartel(m, 'Los ingleses se embarcan. Hay quien llora por las deudas que dejan.');
  } else if (unaVez(m, 'vioIngleses')) {
    apuntarHecho(m, 'Viste la bandera inglesa sobre Montevideo.', true);
    m.gesta.sabe.push('ingleses');
    cartel(m, 'En la plaza flamea una bandera que no es la de siempre.');
  }
}

// ---------- La Agraciada ----------
const ABRIL = minutoDelMes(PLAYA.mes);
const alas = (hora: number): number => ABRIL + hora * 60;
export const nocheDeLaPlaya = (minuto: number): boolean => minuto >= alas(PLAYA.empieza) && minuto < alas(PLAYA.termina);

let playa: { pos: Punto; ux: number; uy: number; orilla: number } | null = null;
/** El punto de la playa, para dónde queda el agua y a cuántos píxeles. */
export function laPlaya(): { pos: Punto; ux: number; uy: number; orilla: number } {
  if (playa) return playa;
  const base = { x: -41467, y: 7449 };
  for (let r = 20; r <= 2400; r += 10)
    for (let i = 0; i < 24; i++) {
      const [ux, uy] = [Math.cos((i * Math.PI) / 12), Math.sin((i * Math.PI) / 12)];
      if (orillaHonda(base.x + ux * r, base.y + uy * r) >= -4) continue;
      // Desde la orilla, 46 para adentro.
      const pos = { x: Math.round(base.x + ux * (r - 46)), y: Math.round(base.y + uy * (r - 46)) };
      return (playa = { pos, ux, uy, orilla: 46 });
    }
  return (playa = { pos: base, ux: -1, uy: 0, orilla: 46 });
}
/** Un punto de la playa: adentro es hacia el agua, costado a lo largo. */
function enPlaya(adentro: number, costado: number): Punto {
  const { pos, ux, uy } = laPlaya();
  return { x: Math.round(pos.x + ux * adentro - uy * costado), y: Math.round(pos.y + uy * adentro + ux * costado) };
}
/** En la arena, no en la orilla mojada: la costa hace curvas y se corre tierra adentro lo que haga falta. */
function enFirme(adentro: number, costado: number): Punto {
  let p = enPlaya(adentro, costado);
  for (let a = adentro; a > adentro - 240 && orillaHonda(p.x, p.y) < 40; a -= 8) p = enPlaya(a, costado);
  return p;
}
/** Con quién se habla en la playa. */
export const hombreDeLaPlaya = (): Punto => enFirme(-18, -64);

const BAJAN = 12;
export function vistaPlaya(m: Mundo): Vista {
  if (!nocheDeLaPlaya(m.minuto) || dist(laPlaya().pos, m.jugador.pos) > PLAYA.cerca) return NADA;
  const t = (m.minuto - ABRIL) / 60;
  const { ux, uy, orilla } = laPlaya();
  const hacia = mirarHacia(ux, uy);
  const figurantes: Figurante[] = [
    alguien('playa-jefe', ASPECTOS.paisano(), hombreDeLaPlaya(), { mirada: hacia }),
    alguien('playa-mozo', ASPECTOS.liberto(), enFirme(-26, 56), { mirada: hacia, caballo: 1, marcha: 'quieto' }),
    alguien('playa-vieja', ASPECTOS.canario(), enFirme(-40, 92), { mirada: hacia, caballo: 0, marcha: 'quieto' }),
  ];
  const utileria: Utileria[] = [];
  // Dos lanchones: aparecen tres horas antes, a remo, y quedan varados.
  const falta = Math.max(0, Math.min(1, (PLAYA.llegan - t) / 3));
  if (t >= PLAYA.llegan - 3) {
    for (const [i, costado] of [-34, 42].entries())
      utileria.push(cosa(`lanchon-${i}`, falta > 0 ? 'lanchon-remo' : 'lanchon', enPlaya(orilla + 34 + falta * 230, costado + i * falta * 30), { espejo: ux > 0 }));
  }
  if (t >= PLAYA.llegan) {
    const va = Math.min(1, (t - PLAYA.llegan) / (PLAYA.bajan - PLAYA.llegan));
    for (let i = 0; i < BAJAN; i++) {
      const sale = Math.min(1, Math.max(0, va * 1.6 - (i / BAJAN) * 0.6));
      if (!sale) continue;
      const desde = enPlaya(orilla - 6, i % 2 ? 42 : -34);
      const meta = enFirme(-4 - (i % 3) * 24, -56 + i * 12);
      const p = { x: Math.round(desde.x + (meta.x - desde.x) * sale), y: Math.round(desde.y + (meta.y - desde.y) * sale) };
      const cara = (['paisano', 'canario', 'liberto'] as const)[i % 3]!;
      figurantes.push(alguien(`baja-${i}`, ASPECTOS[cara](), p, { arma: 'sable', mirada: mirarHacia(-ux, -uy, sale < 1 ? ((1 + (i % 2)) as 1 | 2) : 0) }));
    }
  }
  return { figurantes, utileria };
}

export const caballosEnLaPlaya = (m: Mundo): number => m.caballos.filter((c) => c.dueno === 'mio' && c.estado !== 'montado' && dist(c.pos, laPlaya().pos) < PLAYA.caballos).length;

export function darCaballo(m: Mundo): boolean {
  const t = (m.minuto - ABRIL) / 60;
  if (!nocheDeLaPlaya(m.minuto) || t < PLAYA.llegan || dist(hombreDeLaPlaya(), m.jugador.pos) > 90 || m.gesta.hizo.includes('caballoPlaya')) return false;
  const i = m.caballos.findIndex((c) => c.dueno === 'mio' && c.estado !== 'montado' && dist(c.pos, laPlaya().pos) < PLAYA.caballos);
  if (i < 0) return no(m, 'No tenés un caballo de repuesto a mano.');
  tirarAlforjas(m, m.caballos[i]!);
  m.caballos.splice(i, 1);
  unaVez(m, 'caballoPlaya');
  sumarFama(m, 6);
  apuntarHecho(m, 'Le diste un caballo a la gente de la Agraciada.', true);
  cartel(m, '«Lindo animal. Si vuelve, vuelve flaco. Gracias.»');
  return true;
}
/** Cuántos minutos faltan para que arrimen, o 0. */
export const hastaElDesembarco = (minuto: number): number => (nocheDeLaPlaya(minuto) && minuto < alas(PLAYA.llegan) ? Math.ceil(alas(PLAYA.llegan) - minuto) : 0);

export function correrPlaya(m: Mundo): void {
  if (!nocheDeLaPlaya(m.minuto) || m.minuto < alas(PLAYA.llegan) || m.jugador.durmiendo || dist(laPlaya().pos, m.jugador.pos) > PLAYA.cerca || !unaVez(m, 'agraciada')) return;
  apuntarHecho(m, 'Estuviste en la Agraciada cuando desembarcaron.', true);
  m.gesta.sabe.push('agraciada');
  cartel(m, 'Raspa la arena. Bajan hombres con el agua a las rodillas.');
}

// ---------- Las familias de las Misiones ----------
const GRUPOS = 3;
type Camino = { puntos: Punto[]; hasta: number[] };
let bajada: Camino | null = null;
/** Del norte al Durazno, por el camino real. A dónde fue cada familia: [a verificar]. */
function camino(): Camino {
  if (bajada) return bajada;
  const l = CAMINOS_REALES[0]!;
  const d = elPueblo('durazno').pos;
  const desde = l.reduce((i, q, j) => (dist(q, d) < dist(l[i]!, d) ? j : i), 0);
  const puntos = l.slice(desde).reverse();
  const hasta = [0];
  for (let i = 1; i < puntos.length; i++) hasta.push(hasta[i - 1]! + dist(puntos[i - 1]!, puntos[i]!));
  return (bajada = { puntos, hasta });
}
/** Dónde va el grupo i, o null si no está en camino. Andan de día, como todos. */
export function familiaEn(i: number, minuto: number): { pos: Punto; rumbo: Punto; anda: boolean } | null {
  const k = mesDe(minuto);
  if (k < BAJADA.desde || k >= BAJADA.hasta) return null;
  const t = (minuto - minutoDelMes(BAJADA.desde)) / MINUTOS_DIA;
  const dia = Math.floor(t);
  const h = (t - dia) * 24;
  const frac = (dia + Math.max(0, Math.min(1, (h - 6) / 13)) - i * 0.5) / 4;
  if (frac <= 0 || frac >= 1) return null;
  const { puntos, hasta } = camino();
  const d = hasta[hasta.length - 1]! * frac;
  const j = Math.max(1, hasta.findIndex((v) => v >= d));
  const [a, b] = [puntos[j - 1]!, puntos[j]!];
  const u = (d - hasta[j - 1]!) / (hasta[j]! - hasta[j - 1]! || 1);
  const l = dist(a, b) || 1;
  return { pos: { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }, rumbo: { x: (b.x - a.x) / l, y: (b.y - a.y) / l }, anda: h >= 6 && h < 19 };
}
export function familiaCerca(m: Mundo, radio: number = BAJADA.cerca): { grupo: number; pos: Punto } | null {
  for (let i = 0; i < GRUPOS; i++) {
    const q = familiaEn(i, m.minuto);
    if (q && dist(q.pos, m.jugador.pos) < radio) return { grupo: i, pos: q.pos };
  }
  return null;
}
export function vistaFamilias(m: Mundo): Vista {
  const figurantes: Figurante[] = [];
  const utileria: Utileria[] = [];
  for (let i = 0; i < GRUPOS; i++) {
    const q = familiaEn(i, m.minuto);
    if (!q || dist(q.pos, m.jugador.pos) > BAJADA.cerca) continue;
    const { pos, rumbo, anda } = q;
    const atras = (d: number, costado: number): Punto => aLado(pos, -rumbo.x * d - rumbo.y * costado, -rumbo.y * d + rumbo.x * costado);
    const carreta = atras(44, 0);
    const lado = rumbo.x < 0 ? -50 : 50;
    utileria.push(cosa(`fam-carreta-${i}`, anda ? 'carreta' : 'carreta-0', carreta, anda ? { cuadros: 2, espejo: rumbo.x < 0 } : { base: [20, 10] }));
    utileria.push(cosa(`fam-buey-${i}`, anda ? 'buey' : 'buey-0', anda ? aLado(carreta, lado, 2) : aLado(carreta, -70, 14), anda ? { cuadros: 3, espejo: rumbo.x < 0 } : {}));
    if (!anda) utileria.push(cosa(`fam-fuego-${i}`, 'fogata', aLado(pos, 30, 26), { cuadros: 3, base: [8, 6] }));
    (['guarani', 'guarania', 'guarania', 'guarani'] as const).forEach((cara, k) =>
      figurantes.push(alguien(`fam-${i}-${k}`, ASPECTOS[cara](), anda ? atras(-14 + k * 26, k % 2 ? 58 : -58) : aLado(pos, [6, 54, 10, 50][k]!, [14, 14, 40, 40][k]!), { mirada: anda ? mirarHacia(rumbo.x, rumbo.y, (k % 2) + 1 as 1 | 2) : mirarHacia(k % 2 ? -1 : 1, 0, 0), ...(anda ? {} : { postura: 'agachado' as const }) })));
  }
  return { figurantes, utileria };
}

export function ayudarFamilia(m: Mundo): boolean {
  const q = familiaCerca(m, 90);
  if (!q || m.gesta.hizo.includes(`familia-${q.grupo}`)) return false;
  const i = comidaQueDar(m);
  if (i < 0) return no(m, 'No llevás nada de comer.');
  gastar(m, i);
  unaVez(m, `familia-${q.grupo}`);
  sumarFama(m, BAJADA.fama);
  cartel(m, '«Aguyjé. Gracias.» Se reparte en partes iguales, y son muchos.');
  return true;
}

export function correrFamilias(m: Mundo): void {
  if (m.jugador.durmiendo || !familiaCerca(m, 260) || !unaVez(m, 'vioFamilias')) return;
  apuntarHecho(m, 'Viste bajar familias guaraníes de las Misiones.', true);
  cartel(m, 'Vienen familias del norte, con lo que pudieron cargar.');
}

