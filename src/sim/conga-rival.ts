/** Cómo juega un rival a la conga. Mira solo lo que ve su silla: sus cartas, el pozo y lo que cada uno levantó y tiró. */
import { COMODIN_SUELTO, aQuienConga, esConga, jugadasDeConga, mejorJuego, type Conga } from './conga.ts';
import { esComodin, lugarDe, paloDe, tirar, type Naipe } from './naipes.ts';
import type { Gesto, JugadaConga, Manera } from './tipos-juegos.ts';

const FRASES = {
  pozo: ['Eso me viene al pelo.', 'Lo que usted tira, yo lo junto.', 'Gracias, aparcero.', 'No se desperdicia nada.'],
  mazo: ['A ver qué trae la suerte.', 'Del montón, como gente seria.', 'Venga una cartita.', 'Que no sea otra porquería.'],
  tira: ['Ahí le dejo, no se atore.', 'Para usted, con cariño.', 'Esto no sirve ni para leña.', '¡Pucha que son feas!', 'Vaya nomás.'],
  corta: ['¡Corto, amigazo!', 'Hasta acá llegamos.', '¡Abajo las cartas!', 'Cuente los porotos, compadre.'],
  conga: ['¡Conga! ¡Y sin trampa!', '¡Conga, por la Virgen!', '¡Conga! Vaya pagando.'],
  si: ['Me reengancho, qué tanto.', 'De acá no me saca nadie.', 'Anote otra, pulpero.'],
  no: ['Hasta acá llegó mi plata.', 'Me voy a tomar aire.', 'Sigan ustedes, nomás.'],
  seguir: ['Dé las cartas, que se enfrían.', 'Otra vuelta.', 'Baraje bien esta vez.'],
} as const;
const BUENAS: Gesto[] = ['sonrie', 'quieto', 'miraCartas'];
const MALAS: Gesto[] = ['rasca', 'traga', 'tamborilea'];

/** Las que completarían juego con dos sueltas y todavía pueden salir. */
function salidas(a: Naipe, b: Naipe, vivas: ReadonlySet<Naipe>): number {
  if (esComodin(a) || esComodin(b)) return 0;
  if (lugarDe(a) === lugarDe(b)) return [0, 10, 20, 30].filter((p) => vivas.has(p + lugarDe(a))).length;
  if (paloDe(a) !== paloDe(b)) return 0;
  const [x, y] = a < b ? [a, b] : [b, a];
  if (y - x === 2) return vivas.has(x + 1) ? 1 : 0;
  if (y - x !== 1) return 0;
  return (lugarDe(x) > 0 && vivas.has(x - 1) ? 1 : 0) + (lugarDe(y) < 9 && vivas.has(y + 1) ? 1 : 0);
}

/** Cuánto vale una mano de siete: poco suelto y sueltas que todavía se pueden ligar. */
function valor(mano: readonly Naipe[], vivas: ReadonlySet<Naipe>, ojo: number): number {
  const { sueltas, suma } = mejorJuego(mano);
  let futuro = 0;
  for (const a of sueltas) futuro += Math.max(0, ...sueltas.map((b) => (a === b ? 0 : salidas(a, b, vivas))));
  // El comodín se guarda aunque esté suelto: con cualquier par hace juego.
  return ojo * futuro - suma + mano.filter(esComodin).length * COMODIN_SUELTO * 1.4;
}

const parecidas = (a: Naipe, b: Naipe): boolean => !esComodin(a) && !esComodin(b) && (lugarDe(a) === lugarDe(b) || (paloDe(a) === paloDe(b) && Math.abs(a - b) <= 2));

export function decideConga(c: Conga, silla: number, manera: Manera): { jugada: JugadaConga; gesto: Gesto | null; frase: string } {
  // La suerte del rival sale de lo que está a la vista, así que la misma mesa decide lo mismo.
  let s = (c.semilla ^ Math.imul(c.mano * 977 + c.turnos * 13 + silla * 3 + (c.fase === 'tirar' ? 1 : 0), 2654435761)) >>> 0;
  const al = (): number => { let r: number; [r, s] = tirar(s); return r; };
  const uno = <T>(l: readonly T[]): T => l[Math.floor(al() * l.length)]!;
  const dice = (que: keyof typeof FRASES, chance = 1): string => (al() < chance ? uno(FRASES[que]) : '');
  const legales = silla === aQuienConga(c) ? jugadasDeConga(c, silla) : [];
  const mano = c.manos[silla] ?? [];
  const error = (1 - manera.juega) * 0.7;

  const sale = (jugada: JugadaConga, frase: string): { jugada: JugadaConga; gesto: Gesto | null; frase: string } => {
    let gesto: Gesto | null = null;
    if (mano.length && al() < manera.gestos * 0.4) {
      const { suma } = mejorJuego(mano);
      // Una de cada cuatro veces el gesto no quiere decir nada.
      if (al() < 0.25) gesto = uno([...BUENAS, ...MALAS]);
      else if (suma <= 15) gesto = uno(BUENAS);
      else if (suma >= 35) gesto = uno(MALAS);
    }
    return { jugada, gesto, frase };
  };

  if (c.fase === 'muestra') return sale({ tipo: 'seguir' }, dice('seguir', 0.3));
  if (c.fase === 'reenganche') {
    const con = Math.max(0, ...c.puntos.filter((p, i) => !c.afuera[i] && p < c.hasta));
    const quiere = al() < (con <= c.hasta * 0.75 ? 0.6 + 0.4 * manera.quiere : 0.5 * manera.quiere);
    return sale({ tipo: 'reenganchar', quiere }, dice(quiere ? 'si' : 'no'));
  }

  const vivas = new Set<Naipe>(Array.from({ length: 40 }, (_, i) => i));
  for (const n of [...mano, ...c.pozo, ...c.levantadas.flat()]) vivas.delete(n);
  const ojo = 1.5 * manera.juega;

  if (c.fase === 'levantar') {
    let de: 'mazo' | 'pozo' = 'mazo';
    const arriba = c.pozo.at(-1);
    if (arriba !== undefined) {
      if (al() < error) de = al() < 0.5 ? 'pozo' : 'mazo';
      else {
        const actual = valor(mano, vivas, ojo);
        let mejor = -Infinity;
        let liga = false;
        for (const fuera of mano) {
          const queda = [...mano.filter((x) => x !== fuera), arriba];
          const v = valor(queda, vivas, ojo);
          if (v > mejor) { mejor = v; liga = mejorJuego(queda).juegos.some((j) => j.includes(arriba)); }
        }
        if ((liga && mejor > actual) || mejor > actual + 5) de = 'pozo';
      }
    }
    return sale({ tipo: 'levantar', de }, dice(de, 0.2));
  }

  const cortes = legales.flatMap((j) => (j.tipo === 'cortar' ? [j] : []));
  if (cortes.length && al() >= error * 0.7) {
    const resto = (fuera: Naipe): number => {
      const queda = mano.filter((x) => x !== fuera);
      return esConga(queda) ? -100 : mejorJuego(queda).suma;
    };
    const corte = cortes.reduce((a, b) => (resto(b.naipe) < resto(a.naipe) ? b : a));
    return sale(corte, dice(resto(corte.naipe) < 0 ? 'conga' : 'corta'));
  }
  const tiros = legales.flatMap((j) => (j.tipo === 'tirar' ? [j] : []));
  if (!tiros.length) return sale({ tipo: 'seguir' }, '');
  let tiro = uno(tiros);
  if (al() >= error) {
    let sigue = silla;
    do sigue = (sigue + 1) % c.sillas; while (c.afuera[sigue]);
    let mejor = -Infinity;
    for (const j of tiros) {
      let v = valor(mano.filter((x) => x !== j.naipe), vivas, ojo);
      // No darle al que sigue lo que anda juntando.
      if (c.levantadas[sigue]!.some((n) => parecidas(n, j.naipe))) v -= 4 * manera.juega;
      else if (c.tiradas[sigue]!.some((n) => parecidas(n, j.naipe))) v += manera.juega;
      if (v > mejor) { mejor = v; tiro = j; }
    }
  }
  return sale(tiro, dice('tira', 0.2));
}
