/** La taba: se tira por turnos a la raya. Puro: todo el estado es JSON plano, con la semilla adentro. */
import { entero, lista, propio } from './guardado.ts';
import { tirar } from './naipes.ts';
import type { CaraTaba, Gesto, JugadaTaba, Manera, SucesoTaba } from './tipos-juegos.ts';

export type Taba = {
  sillas: 2 | 3 | 4; semilla: number;
  turno: number; /** Vueltas y repeticiones tiradas. */ turnos: number;
  /** De quién es la taba, o -1 si es de la casa. */ duena: number;
  /** La dueña tiene una cargada, y todavía no se la pescaron. */ cargada: boolean;
  /** La cargada es la que está en juego. */ puesta: boolean;
  /** Vueltas seguidas que lleva ganadas quien tira. */ racha: number;
  /** Quién ya la revisó desde que tira el de ahora. */ revisaron: boolean[];
  /** A la vista de todos, por silla: vueltas decididas y ganadas. */ tiros: number[]; suertes: number[];
};

/** Chance de pescar la carga al revisar. */
export const OJO = 0.7;

/** Las chances de cada cara. `carga`: 1 si tira la dueña de la cargada, -1 si tira otro con ella, 0 si es limpia. */
export function chancesTaba(pulso: number, carga: -1 | 0 | 1): Record<CaraTaba, number> {
  const entre = (a: number, b: number): number => a + (b - a) * pulso;
  const c = { suerte: entre(0.24, 0.48), pinino: entre(0.01, 0.04), culo: entre(0.48, 0.26), costado: entre(0.27, 0.22) };
  const va = carga === 1 ? 0.15 : carga === -1 ? -0.12 : 0;
  c.suerte += va;
  c.culo -= va;
  return c;
}

export function tabaNueva(o: { sillas: 2 | 3 | 4; semilla: number; cargada: boolean; duena: number }): Taba {
  const duena = Number.isInteger(o.duena) && o.duena >= 0 && o.duena < o.sillas ? o.duena : -1;
  const cargada = o.cargada && duena >= 0;
  const nada = (): number[] => new Array<number>(o.sillas).fill(0);
  return {
    sillas: o.sillas, semilla: o.semilla >>> 0, turno: 0, turnos: 0, duena, cargada, puesta: cargada, racha: 0,
    revisaron: new Array<boolean>(o.sillas).fill(false), tiros: nada(), suertes: nada(),
  };
}

/** La silla que tira. La taba no termina sola: se deja cuando la mesa quiere. */
export const aQuienTaba = (t: Taba): number => t.turno;

/** Revisar se puede aunque no te toque tirar, una vez mientras tira el mismo. El pulso del tiro es cualquiera de 0 a 1. */
export function jugadasDeTaba(t: Taba, silla: number): JugadaTaba[] {
  if (!Number.isInteger(silla) || silla < 0 || silla >= t.sillas) return [];
  const sale: JugadaTaba[] = [];
  if (silla === t.turno) sale.push({ tipo: 'tirar', pulso: 0.5 });
  if (silla !== t.duena && !t.revisaron[silla]) sale.push({ tipo: 'revisar' });
  if (silla === t.turno && silla === t.duena && t.cargada) sale.push({ tipo: 'cambiarTaba' });
  return sale;
}

export function jugarTaba(t: Taba, silla: number, jugada: JugadaTaba): SucesoTaba[] {
  if (!jugadasDeTaba(t, silla).some((j) => j.tipo === jugada.tipo)) return [];
  if (jugada.tipo === 'cambiarTaba') {
    t.puesta = !t.puesta;
    return [{ tipo: 'cambia' }];
  }
  if (jugada.tipo === 'tirar' && !(typeof jugada.pulso === 'number' && jugada.pulso >= 0 && jugada.pulso <= 1)) return [];
  let r: number;
  [r, t.semilla] = tirar(t.semilla);
  if (jugada.tipo === 'revisar') {
    t.revisaron[silla] = true;
    const pescada = t.puesta && r < OJO;
    if (!pescada) return [{ tipo: 'revisada', cargada: false }];
    t.cargada = t.puesta = false;
    return [{ tipo: 'revisada', cargada: true }, { tipo: 'cambia' }];
  }
  const chances = chancesTaba(jugada.pulso, !t.puesta ? 0 : silla === t.duena ? 1 : -1);
  const cara: CaraTaba = r < chances.suerte ? 'suerte' : r < chances.suerte + chances.pinino ? 'pinino'
    : r < chances.suerte + chances.pinino + chances.culo ? 'culo' : 'costado';
  t.turnos++;
  const sucesos: SucesoTaba[] = [{ tipo: 'cae', silla, cara }];
  if (cara === 'costado') return sucesos;
  t.tiros[silla]!++;
  if (cara === 'culo') {
    // Paga el que tiró a cada uno de los demás, y la taba pasa.
    for (let k = 1; k < t.sillas; k++) sucesos.push({ tipo: 'gana', silla: (silla + k) % t.sillas, veces: 1, paga: silla });
    t.turno = (silla + 1) % t.sillas;
    t.racha = 0;
    t.revisaron.fill(false);
  } else {
    t.suertes[silla]!++;
    t.racha++;
    sucesos.push({ tipo: 'gana', silla, veces: cara === 'pinino' ? 2 : 1 });
  }
  return sucesos;
}

/** Entera y coherente, o nada. */
export function validarTaba(dato: unknown): Taba | null {
  const de = (k: string): unknown => propio(dato, k);
  const num = (k: string, a: number, b: number): number => entero(de(k), a, b, NaN);
  const sillas = num('sillas', 2, 4) as 2 | 3 | 4;
  if (Number.isNaN(sillas)) return null;
  const semilla = num('semilla', 0, 0xffffffff);
  const turno = num('turno', 0, sillas - 1);
  const turnos = num('turnos', 0, 1e9);
  const duena = num('duena', -1, sillas - 1);
  const racha = num('racha', 0, 1e9);
  const [cargada, puesta] = [de('cargada'), de('puesta')];
  const [revisaron, tiros, suertes] = ['revisaron', 'tiros', 'suertes'].map((k) => lista(de(k), sillas + 1));
  const cuenta = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 1e9;
  if ([semilla, turno, turnos, duena, racha].some(Number.isNaN) || typeof cargada !== 'boolean' || typeof puesta !== 'boolean'
    || (puesta && !cargada) || (cargada && duena < 0)
    || revisaron!.length !== sillas || !revisaron!.every((v) => typeof v === 'boolean')
    || tiros!.length !== sillas || suertes!.length !== sillas || !tiros!.every(cuenta) || !suertes!.every(cuenta)
    || suertes!.some((v, i) => (v as number) > (tiros![i] as number))) return null;
  return {
    sillas, semilla, turno, turnos, duena, cargada, puesta, racha,
    revisaron: revisaron as boolean[], tiros: tiros as number[], suertes: suertes as number[],
  };
}

const FRASES = {
  tirar: ['¡Vamos, huesito!', '¡Suerte, carajo!', 'Mire y aprenda, amigazo.', 'Con la de San Antonio.', '¡A la raya!', 'No me fallés, taba.'],
  racha: ['Hoy la taba me quiere.', '¿Vio? Pura muñeca.', 'Vaya aflojando los reales.', 'Si sigo así, compro estancia.'],
  revisar: ['Alcance esa taba, a ver.', 'Mucha suerte me parece.', '¿No tendrá plomo ese hueso?', 'Con su permiso, la miro.'],
  cambiar: ['Se me cayó, ya la junto.', 'Déjeme limpiarle el barro.', 'Un momentito, que la soplo.'],
} as const;

/** Lo que hace un rival. Solo la dueña sabe si la taba está cargada: los demás sospechan por lo que ven. */
export function decideTaba(t: Taba, silla: number, manera: Manera): { jugada: JugadaTaba; gesto: Gesto | null; frase: string } {
  let s = (t.semilla ^ Math.imul(silla + 1, 2654435761)) >>> 0;
  const al = (): number => { let r: number; [r, s] = tirar(s); return r; };
  const dice = (que: keyof typeof FRASES, chance = 1): string => (al() < chance ? FRASES[que][Math.floor(al() * FRASES[que].length)]! : '');
  const puede = (tipo: JugadaTaba['tipo']): boolean => jugadasDeTaba(t, silla).some((j) => j.tipo === tipo);
  const trampa = al();
  if (puede('cambiarTaba')) {
    // La mete según lo tramposo que es, y la saca para disimular.
    const quiere = trampa < manera.trampa && t.racha < 4;
    if (quiere !== t.puesta) return { jugada: { tipo: 'cambiarTaba' }, gesto: al() < manera.gestos ? 'miraCartas' : null, frase: dice('cambiar', 0.5) };
  }
  const d = t.duena;
  if (d >= 0 && puede('revisar') && t.tiros[d]! >= 4 && t.suertes[d]! / t.tiros[d]! > 0.6 && al() < manera.juega * 0.6)
    return { jugada: { tipo: 'revisar' }, gesto: null, frase: dice('revisar') };
  const pulso = Math.max(0, Math.min(1, 0.15 + 0.75 * manera.juega + (al() - 0.5) * 0.3));
  const gesto: Gesto | null = al() < manera.gestos * 0.3 ? (['traga', 'sonrie', 'rasca', 'quieto', 'tamborilea'] as const)[Math.floor(al() * 5)]! : null;
  return { jugada: { tipo: 'tirar', pulso }, gesto, frase: dice(t.racha >= 3 ? 'racha' : 'tirar', 0.3) };
}
