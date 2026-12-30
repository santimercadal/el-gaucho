/**
 * Los chicos de la casa: gurí, casi grande y en brazos. Mismo cuadro y mismo apoyo que un adulto
 * (24×32, lo más bajo en la fila PIES - 1), con patrones propios: nada escalado.
 */
import { Lienzo } from './lienzo.ts';
import { P, PELOS, PIELES, TELAS, type Tono } from './paleta.ts';
import { CUADRO_AL, CUADRO_AN, type Aspecto, type Vista } from './personaje.ts';

export type Talle = 'guri' | 'grande';

// De frente y de espalda se escribe la mitad y se espeja; de costado, entero y mirando a la derecha.
type Juego = Record<'f' | 'c' | 'e', string[]>;
type Molde = {
  /** Fila donde empieza la cabeza, y dónde el torso. Las piernas terminan siempre en la fila 29. */
  cabeza: number; torso: number; piernas: number;
  cara: Juego; pelo: Juego; largo: Juego; trenza: Juego; rodete: Juego;
  camisa: Juego; poncho: Juego; pollera: Juego;
  pierna: string[]; piernasC: string[]; pasoC: string[];
  /** Dónde va cada añadido, contado desde la cabeza. */
  alLargo: Record<Vista, number>; alTrenza: Record<Vista, number>; alRodete: Record<Vista, number>;
};

const GURI: Molde = {
  cabeza: 11, torso: 19, piernas: 25,
  cara: {
    f: ['.....OOO', '....OSSS', '...OSSSS', '...OSSSS', '...OSSES', '...OSSES', '...OSSSS', '....OSSS', '.....Oss'],
    c: ['.....OOOOO......', '....OSSSSSO.....', '...OSSSSSSSO....', '...OSSSSSSSO....', '...OSSSSSESO....', '...OSSSSSESSO...', '...OSSSSSSSO....', '....OsSSSSO.....', '.....OOssO......'],
    e: ['.....OOO', '....OSSS', '...OSSSS', '...OSSSS', '...OSSSS', '...OSSSS', '...OSSSS', '....OSSS', '.....Oss'],
  },
  pelo: {
    f: ['.....OOO', '....OHLL', '...OHHLH', '...OHhHh', '...OH...', '...Oh...'],
    c: ['.....OOOOO......', '....OHLLHHO.....', '...OHLLHHHHO....', '...OHHHHHhhO....', '...OHHHh........', '...OHHHh........', '...OhHh.........', '....Oh..........'],
    e: ['.....OOO', '....OHLL', '...OHHLH', '...OHHHH', '...OHHHH', '...OHHHH', '...OhHHH', '....OhhH', '.....OOO'],
  },
  largo: {
    f: ['..OHh...', '..OHH...', '..OHHO..', '..OhHO..', '...OO...'],
    c: ['..OHHHh.........', '..OHHHH.........', '..OHHHO.........', '..OhHhO.........', '...OOO..........'],
    e: ['...OHHHH', '..OHHHHH', '..OHHHHH', '..OhHHhH', '...OOOOO'],
  },
  trenza: {
    f: [],
    c: ['..OHHO..........', '..OLHO..........', '..OhVO..........', '..OHHO..........', '...OO...........'],
    e: ['......OH', '......OL', '......Oh', '......OV', '......OH', '.......O'],
  },
  rodete: {
    f: ['......OO', '.....OHL'],
    c: ['.OOO............', 'OHLHO...........', 'OHHhO...........', '.OOO............'],
    e: ['.....OOO', '....OHLL', '....OhHH', '.....OOO'],
  },
  camisa: {
    f: ['.....OPP', '....OPPP', '...OPOPP', '...OPOPP', '...OSOCC', '....OCCC'],
    c: ['.....OPPPPO.....', '....OPPPPPPO....', '....OPOPPOPO....', '....OPOPPOPO....', '....OCOSSOCO....', '.....OCCCCO.....'],
    e: ['.....OPP', '....OPPP', '...OPOPP', '...OPOPP', '...OSOCC', '....OCCC'],
  },
  poncho: {
    f: ['.....OPP', '....OPPP', '...OPPPP', '..OPPPPP', '..OPPPPP', '...OOOOO'],
    c: ['.....OPPPPO.....', '....OPPPPPPO....', '...OPPPPPPPPO...', '...OPPPPPPPPO...', '...OPPPPPPPPO...', '....OOOOOOOO....'],
    e: ['.....OPP', '....OPPP', '...OPPPP', '..OPPPPP', '..OPPPPP', '...OOOOO'],
  },
  pollera: {
    f: ['....OCCC', '...OCCcC', '...OCCcC', '...OOOOO'],
    c: ['.....OCCCCO.....', '....OCCcCCCO....', '...OCCCcCCCCO...', '...OOOOOOOOOO...'],
    e: ['....OCCC', '...OCCcC', '...OCCcC', '...OOOOO'],
  },
  pierna: ['....OCCO', '....OCCO', '....OSSO', '...OSSsO', '...OOOOO'],
  piernasC: ['.....OCCCCO.....', '.....OCCCCO.....', '......OSSO......', '......OSSSSO....', '......OOOOOO....'],
  pasoC: ['....OCCCCCCO....', '...OCCOOOCCO....', '...OSSO..OSSO...', '..OSSSO..OSSSO..', '..OOOOO..OOOOO..'],
  alLargo: { frente: 5, costado: 5, espalda: 6 },
  alTrenza: { frente: 0, costado: 6, espalda: 8 },
  alRodete: { frente: -2, costado: 3, espalda: 4 },
};

const GRANDE: Molde = {
  cabeza: 8, torso: 17, piernas: 24,
  cara: {
    f: ['....OOOO', '...OSSSS', '..OSSSSS', '..OSSSSS', '..OSSSSS', '..OSSESS', '..OSSESS', '..OSSSSS', '...OSSSS', '....OOss'],
    c: ['.....OOOOOO.....', '....OSSSSSSO....', '...OSSSSSSSSO...', '...OSSSSSSSSO...', '...OSSSSSSSSO...', '...OSSSSSSESO...', '...OSSSSSSESSO..', '...OSSSSSSSSO...', '....OsSSSSSO....', '.....OOssOO.....'],
    e: ['....OOOO', '...OSSSS', '..OSSSSS', '..OSSSSS', '..OSSSSS', '..OSSSSS', '..OSSSSS', '..OSSSSS', '...OSSSS', '....OOss'],
  },
  pelo: {
    f: ['....OOOO', '...OHHLL', '..OHHLLH', '..OHHHHH', '..OHHhhh', '..OHh...', '..OH....', '..Oh....'],
    c: ['.....OOOOOO.....', '....OHLLHHHO....', '...OHLLHHHHHO...', '...OHHHHHHHhO...', '...OHHHHHhh.....', '...OHHHHh.......', '...OHHHHh.......', '...OhHHh........', '....Oh..........'],
    e: ['....OOOO', '...OHHLL', '..OHHLLH', '..OHHHHH', '..OHHHHH', '..OHHHHH', '..OHHHHH', '..OhHHHH', '...OhhHH', '....OOOO'],
  },
  largo: {
    f: ['.OHh....', '.OHH....', '.OHHO...', '.OHHO...', '.OhHO...', '..OO....'],
    c: ['..OHHHHh........', '..OHHHHO........', '..OHHHHO........', '..OHHHHO........', '...OhhO.........', '....OO..........'],
    e: ['.OHHHHHH', '.OHHHHHH', '.OHHHHHH', '.OHhHHhH', '.OhHhHHh', '..OOOOOO'],
  },
  trenza: {
    f: [],
    c: ['..OHHO..........', '..OLHO..........', '..OhHO..........', '..OHVO..........', '..OHHO..........', '...OO...........'],
    e: ['......OH', '......OL', '......Oh', '......OH', '......OV', '......OH', '.......O'],
  },
  rodete: {
    f: ['.....OOO', '....OHLL'],
    c: ['.OOO............', 'OHLHO...........', 'OHHHO...........', 'OhHhO...........', '.OOO............'],
    e: ['.....OOO', '....OHLL', '....OHHH', '....OhHH', '.....OOO'],
  },
  camisa: {
    f: ['....OPPP', '..OOPPPP', '..OPOPPP', '..OPOPPP', '..OPOPPP', '..OSOFFF', '...OOCCC'],
    c: ['.....OPPPPO.....', '....OPPPPPPO....', '....OPOPPOPO....', '....OPOPPOPO....', '....OPOPPOPO....', '....OFOSSOFO....', '....OCCOOCCO....'],
    e: ['....OPPP', '..OOPPPP', '..OPOPPP', '..OPOPPP', '..OPOPPP', '..OSOFFF', '...OOCCC'],
  },
  poncho: {
    f: ['....OPPP', '..OOPPPP', '.OPPPPPP', '.OPPPPPP', '.OPPPPPP', '.OOPPPPP', '...OOOOO'],
    c: ['.....OPPPPO.....', '....OPPPPPPO....', '...OPPPPPPPPO...', '..OPPPPPPPPPPO..', '..OPPPPPPPPPPO..', '...OOPPPPPPOO...', '.....OOOOOO.....'],
    e: ['....OPPP', '..OOPPPP', '.OPPPPPP', '.OPPPPPP', '.OPPPPPP', '.OOPPPPP', '...OOOOO'],
  },
  pollera: {
    f: ['...OOCCC', '...OCCcC', '..OCCCcC', '..OCCCcC', '..OOOOOO'],
    c: ['.....OCCCCO.....', '....OCCcCCCO....', '....OCCcCCCO....', '...OCCCcCCCCO...', '...OOOOOOOOOO...'],
    e: ['...OOCCC', '...OCCcC', '..OCCCcC', '..OCCCcC', '..OOOOOO'],
  },
  pierna: ['...OCCCO', '...OCCCO', '....OSSO', '....OSSO', '...OSSsO', '...OOOOO'],
  piernasC: ['.....OCCCCO.....', '.....OCCCCO.....', '......OSSO......', '......OSSO......', '......OSSSSO....', '......OOOOOO....'],
  pasoC: ['....OCCCCCCO....', '...OCCCOOCCCO...', '...OSSO..OSSO...', '..OSSO....OSSO..', '..OSSSO...OSSSO.', '..OOOOO...OOOOO.'],
  alLargo: { frente: 6, costado: 6, espalda: 7 },
  alTrenza: { frente: 0, costado: 7, espalda: 9 },
  alRodete: { frente: -2, costado: 4, espalda: 5 },
};

const MOLDES: Record<Talle, Molde> = { guri: GURI, grande: GRANDE };
const tono = (lista: Tono[], i: number): Tono => lista[i] ?? lista[0]!;

function sello(l: Lienzo, filas: string[], y: number, col: Record<string, number>, mitad: boolean): void {
  filas.forEach((f, j) => {
    for (let i = 0; i < f.length; i++) {
      const k = f[i]!;
      if (k === '.') continue;
      l.punto(4 + i, y + j, col[k]!);
      if (mitad) l.punto(19 - i, y + j, col[k]!);
    }
  });
}

/** ¿Va dibujo de la tela en ese punto? fila: desde el cuello. d: distancia espejada. */
function franja(diseno: number, fila: number, d: number, filas: number): boolean {
  const medio = filas - 3;
  return diseno === 1 ? fila === medio
    : diseno === 2 ? fila === medio - 1 || fila === medio + 1
    : diseno === 3 ? fila === medio && d % 2 === 0
    : diseno === 4 ? fila >= 1 && d % 3 === 2
    : diseno === 5 ? fila === filas - 2
    : false;
}

export function dibujarGuri(a: Aspecto, vista: Vista, paso: 0 | 1 | 2, talle: Talle): Lienzo {
  const m = MOLDES[talle];
  const l = new Lienzo(CUADRO_AN, CUADRO_AL);
  const piel = tono(PIELES, a.piel);
  const pelo = tono(PELOS, a.pelo);
  const tela = tono(TELAS, a.tela);
  const guarda = tono(TELAS, a.guarda);
  const chir = tono(TELAS, a.chiripa);
  const pan = tono(TELAS, a.panuelo);
  const col: Record<string, number> = {
    O: P.linea, S: piel.base, s: piel.sombra, E: P.linea, H: pelo.base, h: pelo.sombra, L: pelo.luz, V: pan.base,
    P: tela.base, C: chir.base, c: chir.sombra, F: P.maderaSombra,
  };
  const espejado = vista !== 'costado';
  const k = vista === 'frente' ? 'f' : vista === 'costado' ? 'c' : 'e';
  const sube = paso === 0 ? 0 : -1;

  // Piernas, descalzas
  if (espejado) {
    for (const lado of [0, 1]) {
      const alza = paso !== 0 && (paso === 1) === (lado === 0);
      const filas = paso === 0 ? m.pierna : alza ? m.pierna.filter((_, i) => i !== 1) : [...m.pierna.slice(0, 2), m.pierna[1]!, ...m.pierna.slice(2)];
      filas.forEach((f, j) => {
        for (let i = 0; i < 8; i++) {
          const q = f[i]!;
          if (q !== '.') l.punto(lado ? 19 - i : 4 + i, m.piernas + sube + j, q === 'C' && lado ? chir.sombra : col[q]!);
        }
      });
    }
  } else if (paso === 0) sello(l, m.piernasC, m.piernas, col, false);
  else {
    // El cuerpo sube un píxel al caminar: la primera fila se repite para que no quede hueco.
    sello(l, [m.pasoC[0]!], m.piernas - 1, col, false);
    sello(l, m.pasoC, m.piernas, col, false);
    // La pierna de atrás va en sombra: así se distinguen los dos pasos.
    for (let y = m.piernas + 1; y < CUADRO_AL; y++)
      for (let x = 0; x < CUADRO_AN; x++) {
        if (x < 12 !== (paso === 1)) continue;
        const q = l.leer(x, y);
        if (q === piel.base) l.punto(x, y, piel.sombra);
        else if (q === chir.base) l.punto(x, y, chir.sombra);
      }
  }

  // Torso: se marca con la tela y después se le pone el dibujo y la sombra.
  const poncho = a.prenda === 0;
  const ropa = (poncho ? m.poncho : m.camisa)[k];
  const desde = m.torso + sube;
  sello(l, ropa, desde, col, espejado);
  for (let y = desde; y < desde + ropa.length; y++)
    for (let x = 0; x < CUADRO_AN; x++) {
      if (l.leer(x, y) !== tela.base) continue;
      const fila = y - desde;
      const d = Math.min(x, 23 - x);
      const oscuro = x > 14 || fila >= ropa.length - 2;
      if (poncho && franja(a.diseno, fila, d, ropa.length)) l.punto(x, y, oscuro ? guarda.sombra : guarda.base);
      else if (a.prenda === 2 && (vista === 'espalda' ? d >= 9 : vista === 'frente' ? d === 9 || d === 10 : x < 12)) l.punto(x, y, x > 13 ? guarda.sombra : guarda.base);
      else if (oscuro) l.punto(x, y, tela.sombra);
      else if (x < 10 && fila < 3) l.punto(x, y, tela.luz);
    }
  if (a.prenda === 3) sello(l, m.pollera[k], m.piernas + sube - 1, col, espejado);

  // Cabeza
  const arriba = m.cabeza + sube;
  sello(l, m.cara[k], arriba, col, espejado);
  // El cuello, para que la cabeza no quede apoyada en la línea de los hombros.
  const cuello = arriba + m.cara[k].length - 1;
  if (espejado) l.rect(11, cuello, 2, 1, piel.sombra);
  else l.rect(10, cuello, 2, 1, piel.sombra);
  sello(l, m.pelo[k], arriba, col, espejado);
  if (a.peinado === 1) sello(l, m.largo[k], arriba + m.alLargo[vista], col, espejado);
  if (a.peinado === 2) sello(l, m.trenza[k], arriba + m.alTrenza[vista], col, espejado);
  if (a.peinado === 3) sello(l, m.rodete[k], arriba + m.alRodete[vista], col, espejado);
  return l;
}

/** Medida de la criatura envuelta. */
export const BRAZOS_AN = 14;
export const BRAZOS_AL = 10;
// La cabeza a la izquierda, con los ojos cerrados, y la manta atada con una vuelta.
const ENVUELTA = [
  '..............',
  '...HHH........',
  '..HHSSTTTTT...',
  '.HSSSSTtTTTTT.',
  '.HSESSsTtTTTT.',
  '.SSSSStTTgTTT.',
  '..sSStttTgTtt.',
  '...ttttttgttt.',
  '......ttttt...',
  '..............',
];

/** Una criatura en su manta, para los brazos de alguien o para la cuna. */
export function dibujarBrazos(a: Aspecto): Lienzo {
  const l = new Lienzo(BRAZOS_AN, BRAZOS_AL);
  const piel = tono(PIELES, a.piel);
  const pelo = tono(PELOS, a.pelo);
  const tela = tono(TELAS, a.tela);
  const guarda = tono(TELAS, a.guarda === a.tela ? (a.tela + 1) % TELAS.length : a.guarda);
  const col: Record<string, number> = { H: pelo.base, S: piel.base, s: piel.sombra, E: P.linea, T: tela.base, t: tela.sombra, g: guarda.base };
  ENVUELTA.forEach((f, y) => {
    for (let x = 0; x < f.length; x++) if (f[x] !== '.') l.punto(x, y, col[f[x]!]!);
  });
  return l.contorno(P.linea);
}
