import { Lienzo } from './lienzo.ts';
import { MOJADO, P, PELOS, PIELES, TELAS, type Tono } from './paleta.ts';
import { ROPA_UNIFORME, desgaste, ponerCorreaje, ponerGorro, type RopaUniforme } from './uniformes.ts';
import type { Uniforme } from '../sim/tipos-campana.ts';
import type { PrendaCuerpo } from '../sim/tipos.ts';

/** Todo lo que se elige al crear un personaje. Son índices: así se guarda y se valida fácil. */
export type Aspecto = {
  piel: number; peinado: number; pelo: number; barba: number; sombrero: number; colorSombrero: number;
  prenda: number; diseno: number; tela: number; guarda: number; panuelo: number; chiripa: number;
};
// Lo nuevo va siempre al final de cada lista: lo guardado son índices.
export const PEINADOS = ['Corto', 'Largo', 'Trenza', 'Rodete'];
export const BARBAS = ['Sin barba', 'Bigote', 'Barba'];
export const SOMBREROS = ['Sin sombrero', 'Panza de burro', 'Vincha', 'Gorro de manga', 'Pañuelo atado'];
export const PRENDAS = ['Poncho', 'Camisa', 'Chaleco', 'Pollera'];
export const DISENOS = ['Liso', 'Una franja', 'Dos franjas', 'Guarda pampa', 'Rayado', 'Con ribete'];
export const LIMITES: Record<keyof Aspecto, number> = {
  piel: PIELES.length, peinado: PEINADOS.length, pelo: PELOS.length, barba: BARBAS.length, sombrero: SOMBREROS.length,
  colorSombrero: TELAS.length, prenda: PRENDAS.length, diseno: DISENOS.length, tela: TELAS.length, guarda: TELAS.length, panuelo: TELAS.length, chiripa: TELAS.length,
};
export const ASPECTO_INICIAL: Aspecto = {
  piel: 1, peinado: 0, pelo: 0, barba: 2, sombrero: 1, colorSombrero: 5, prenda: 0, diseno: 1, tela: 1, guarda: 0, panuelo: 0, chiripa: 6,
};

export const CUADRO_AN = 24;
export const CUADRO_AL = 32;
/** Fila de los pies dentro del cuadro: el punto de apoyo de todo personaje. */
export const PIES = 30;
/**
 * La lanza es más larga que la persona: con ella el cuadro crece esto arriba y a cada costado.
 * El margen es parejo, así espejar no la corre. La persona queda en el mismo lugar.
 */
export const LANZA_ARRIBA = 16;
export const LANZA_LADO = 20;
export type Vista = 'frente' | 'espalda' | 'costado';

/** Cómo está alguien en este momento, aparte de cómo es. */
export type Figura = {
  puesta: Record<PrendaCuerpo, boolean>;
  mojado: 0 | 1 | 2;
  postura: 'parado' | 'agachado' | 'acostado' | 'montado';
  /** El hacha, levantada o en el golpe. */
  arma: 'nada' | 'facon' | 'trabuco' | 'hachaAlta' | 'hachaBaja' | 'lanza' | 'sable' | 'fusil';
  /** Ropa de tropa de línea: tapa lo que se eligió al crear. Quien juega no la lleva. */
  uniforme?: Uniforme;
  /** A caballo y con la lanza: baja para cargar. */
  enRistre?: boolean;
  /** La cinta del bando en el sombrero o la vincha: índice de TELAS. */
  divisa?: number;
  /** Bombacha en vez de chiripá: cuestión de años. Con pollera, uniforme o sin chiripá puesto no cambia nada. */
  bombacha?: boolean;
};
export const COMO_SIEMPRE: Figura = { puesta: { sombrero: true, torso: true, panuelo: true, chiripa: true, botas: true }, mojado: 0, postura: 'parado', arma: 'nada' };
/** Acostado (dormido o muerto) usa un cuadro apaisado: de perfil, boca arriba, cabeza a la izquierda. */
export const ACOSTADO_AN = CUADRO_AL;
export const ACOSTADO_AL = CUADRO_AN;
/** Fila del suelo en ese cuadro, como PIES en el de parado: lo más bajo del dibujo es la fila de arriba. */
export const ACOSTADO_APOYO = 20;

// Los de frente y espalda se escriben por la mitad y se espejan: el centrado sale exacto.
const CABEZA_F = ['....OOOO', '...OSSSS', '..OSSSSS', '..OSSSSS', '..OSSSSS', '..OSSSSS', '..OSSESS', '..OSSESS', '..OSSSSS', '...OSSSS', '....OOss'];
const CABEZA_C = ['.....OOOOOO.....', '....OSSSSSSO....', '...OSSSSSSSSO...', '...OSSSSSSSSO...', '...OSSSSSSSSO...', '...OSSSSSSSSO...', '...OSSSSSSESO...', '...OSSSSSSESSO..', '...OSSSSSSSSO...', '....OsSSSSSO....', '.....OOssOO.....'];
const PELO_F = ['....OOOO', '...OHHLL', '..OHHLLH', '..OHHHHH', '..OHHHHH', '..OHHhhh', '..OHh...', '..OH....', '..Oh....'];
const PELO_C = ['.....OOOOOO.....', '....OHLLHHHO....', '...OHLLHHHHHO...', '...OHHHHHHHHO...', '...OHHHHHHHhO...', '...OHHHHHhh.....', '...OHHHHh.......', '...OHHHHh.......', '...OhHHh........', '....Oh..........'];
const PELO_E = ['....OOOO', '...OHHLL', '..OHHLLH', '..OHHHHH', '..OHHHHH', '..OHHHHH', '..OHHHHH', '..OHHHHH', '..OhHHHH', '...OhhHH', '....OOOO'];
const LARGO_F = ['.OHh....', '.OHH....', '.OHHO...', '.OHHO...', '.OhHO...', '..OO....'];
const LARGO_C = ['..OHHHHh........', '..OHHHHO........', '..OHHHHO........', '..OHHHHO........', '...OhhO.........', '....OO..........'];
const LARGO_E = ['.OHHHHHH', '.OHHHHHH', '.OHHHHHH', '.OHhHHhH', '.OhHhHHh', '..OOOOOO'];
const TRENZA_E = ['.......H', '.......L', '.......h', '.......H', '.......h', '.......V', '.......H'];
const TRENZA_C = ['..OHHO..........', '..OLHO..........', '..OhHO..........', '..OHhO..........', '..OhhO..........', '..OHHO..........', '...OO...........'];
const BIGOTE_F = ['.....HHH', '.....H..'];
const BIGOTE_C = ['..........HHH...', '..........H.....'];
const BARBA_F = ['..OH....', '..OHHHHH', '..OHHHss', '...OHHHH', '....OhHH', '.....OOO'];
const BARBA_C = ['.......Hh.......', '.......HHHHH....', '......HHHHss....', '....O.hHHHHO....', '.....OOhHHO.....', '.......OOO......'];
const PANZA_F = ['....OOOO', '...OLWWW', '...OLWWW', '...OWWWW', '...OVVVV', 'OOOWWWWW', 'OLLWWWWW', '.OOwwwww'];
const PANZA_C = ['.....OOOOOO.....', '....OLWWWWwO....', '....OLWWWWwO....', '....OWWWWwwO....', '....OVVVVVVO....', '.OOOWWWWWWWWOOO.', 'OLLWWWWWWWWWWwwO', '.OOwwwwwwwwwwOO.'];
const VINCHA_F = ['..OWWWWW', '..Owwwww'];
const VINCHA_C = ['.OOWWWWWWWWWO...', 'OwwwwwwwwwwwO...', '.OO.............'];
const VINCHA_E = ['..OWWWWW', '..OwwwWW', '......Ow', '......OW', '.......O'];
const MANGA_F = ['.....OOO', '...OOLWW', '..OLWWWW', '..OWWWWW', '..OVVVVV', '..Owwwww'];
const MANGA_C = ['...OOOOOOO......', '..OwWLLWWWO.....', '.OwwWWWWWWWO....', '.OwOWWWWWWWWO...', '.OwOVVVVVVVVO...', '..OOwwwwwwwwO...'];
const PONCHO_F = ['....OPPP', '..OOPPPP', '.OPPPPPP', '.OPPPPPP', 'OPPPPPPP', 'OPPPPPPP', 'OPPPPPPP', 'OPPPPPPP', '.OOPPPPP', '...OOOOO'];
const PONCHO_C = ['....OPPPPPPO....', '...OPPPPPPPPO...', '...OPPPPPPPPO...', '..OPPPPPPPPPPO..', '..OPPPPPPPPPPO..', '..OPPPPPPPPPPO..', '..OPPPPPPPPPPO..', '..OPPPPPPPPPPO..', '...OOPPPPPPOO...', '.....OOOOOO.....'];
const CAMISA_F = ['....OPPP', '..OOPPPP', '.OPPOPPP', '.OPPOPPP', '.OPPOPPP', '.OPPOPPP', '.OSSOFFF', '.OSSOFYF', '..OOOCCC'];
const CAMISA_C = ['.....OPPPPO.....', '....OPPPPPPO....', '....OPOPPOPO....', '....OPOPPOPO....', '....OPOPPOPO....', '....OPOPPOPO....', '....OFOSSOFO....', '....OFOSSOFO....', '....OCCOOCCO....'];
const PIERNA = ['...OCCCC', '...OCCCC', '...OXXXO', '...OXXXO', '...OBBBO', '..OBBBBO', '..OOOOO.'];
const PIERNAS_C = ['.....OCCCCO.....', '.....OCCCCO.....', '.....OXXXXO.....', '.....OXXXXO.....', '.....OBBBBO.....', '.....OBBBBBO....', '.....OOOOOO.....'];
/** La bombacha: ancha hasta la rodilla y metida en la bota. Se escribe con las mismas filas que las piernas de siempre. */
const BOMBACHA_F = ['..OCCCCC', '.OCCCCCC', '.OCCCCcO', '..OCCcO.', '...OBBBO', '..OBBBBO', '..OOOOO.'];
const BOMBACHA_C = ['....OCCCCCCO....', '....OCCCCCCO....', '....OCCCCCcO....', '.....OCCCcO.....', '.....OBBBBO.....', '.....OBBBBBO....', '.....OOOOOO.....'];
const BOMBACHA_PC = ['...OCCCCCCCCO...', '..OCCCCOOCCCCO..', '..OCCCO..OCCCO..', '..OCCO....OCCO..', '..OBBO....OBBO..', '..OBBBO...OBBBO.', '..OOOOO...OOOOO.'];
const PASO_C = ['....OCCCCCCO....', '...OCCCOOCCCO...', '...OXXO..OXXO...', '..OXXO....OXXO..', '..OBBO....OBBO..', '..OBBBO...OBBBO.', '..OOOOO...OOOOO.'];

// Peinado y prendas sumadas después.
const RODETE_F = ['.....OOO', '....OHLL', '....OHHH'];
const RODETE_C = ['.OOO............', 'OHLHO...........', 'OHHHO...........', 'OhHhO...........', '.OOO............'];
const RODETE_E = ['.....OOO', '....OHLL', '....OHHH', '....OhHH', '.....OOO'];
const PANUELO_F = ['.....OOO', '...OOLWW', '..OLWWWW', '..OWWWWW', '..OWwwww', '..OWHHHH', '..OwHSSS', '..Ow....', '..Oww...', '...Oww..', '....Owww', '......Ow'];
const PANUELO_C = ['......OOOOO.....', '....OOLWWWWO....', '...OLWWWWWWWO...', '...OWWWWWWWWO...', '...OWWWWWwwwO...', '...OWWWw........', '..OOWWWw........', '.OWWOWWw........', '.OwOOwWw........', '..O..OOO........'];
const PANUELO_E = ['.....OOO', '...OOLWW', '..OLWWWW', '..OWWWWW', '..OWWWWW', '..OWWWWW', '..OwWWWW', '..OwWWWW', '...OwWWW', '....OwWW', '.....OwW', '......OO'];
const POLLERA_F = ['..OOOCCC', '..OCCcCC', '.OCCCcCC', '.OCCCcCC', '.OOOOOOO'];
const POLLERA_C = ['.....OCCCCO.....', '....OCCcCCCO....', '....OCCcCCCO....', '...OCCCcCCCCO...', '...OOOOOOOOOO...'];
const POLLERA_AF = ['..OCCCCC', '.OCCCcCC', 'OCCCCcCC', '.OOOOOOO'];
const POLLERA_AC = ['....OCCCCCCO....', '...OCCcCCCCCO...', '..OCCCcCCCcCCO..', '..OOOOOOOOOOOO..'];
// Pies descalzos: reemplazan las filas de la bota.
const PIE_F = ['....OSSO', '...OSSsO'];
const PIE_C = ['......OSSO......', '......OSSSSO....', '......OOOOOO....'];
const PIE_PASO = ['..OSSO....OSSO..', '..OSSSO...OSSSO.', '..OOOOO...OOOOO.'];
// Agachado: rodillas abiertas de frente; de costado, muslo adelante y canilla atrás.
const AGACHADO_F = ['..OCCCCC', '.OCCCCCC', 'OCCCOCCO', 'OBBBBO..', 'OOOOOO..'];
const AGACHADO_C = [
  ['....OCCCCCCO....', '...OCCCCCCCCO...', '...OCCCOCCCCCO..', '....OXXOOCCCO...', '....OXXO.OXXO...', '...OBBBO.OBBBO..', '...OOOOO.OOOOO..'],
  ['....OCCCCCCO....', '...OCCCCCCCCO...', '..OCCCOOCCCCCO..', '..OXXO...OCCCO..', '..OXXO....OXXO..', '..OBBBO...OBBBO.', '..OOOOO...OOOOO.'],
  ['....OCCCCCCO....', '...OCCCCCCCCO...', '....OCCCCCCCO...', '....OXXOCCCO....', '.....OXXOXXO....', '....OBBBOBBBO...', '....OOOOOOOOO...'],
];

// A caballo. El torso va dos filas más corto y queda más alto que las piernas.
export const MONTADO = { x: 12, y: 20 };
// De costado: muslo hacia adelante, canilla a plomo y el pie colgando en el estribo. Empieza en la columna 7.
const JINETE_C = ['.OTTTTTO....', 'OCCCCCTTTO..', '.OCCCCCCCTO.', '..OOOCCCCTO.', '......OCCTO.', '......OCTO..', '......OXXO..', '......OBBO..', '......OBBBBO', '......OOOOOO'];
// De frente y de espalda: las piernas abiertas por los costados del caballo. Empieza en la columna 1.
const JINETE_F = ['......OCCCC', '....OOCCCCC', '..OOCCCCCOO', '.OCCCCCOO..', '.OCCCCO....', '.OCCCO.....', 'OCCCO......', 'OXXXO......', 'OBBBO......', 'OBBBBO.....', 'OOOOOO.....'];
// El poncho cae hacia atrás, sobre el recado, y deja libre el muslo.
const PONCHO_MC = ['....OPPPPPPPO...', '...OPPPPPPPPPO..', '...OPPPPPPPPPO..', '..OPPPPPPPPPPO..', '..OPPPPPPPPPPPO.', '.OPPPPPPPPPPPPO.', 'OPPPPPPPPPOOOO..', 'OOOOOOOOOO......'];
const PONCHO_MF = ['....OPPP', '..OOPPPP', '.OPPPPPP', '.OPPPPPP', 'OPPPPPPP', 'OPPPPPPP', '.OOPPPPP', '...OOOOO'];
const CAMISA_MF = ['....OPPP', '..OOPPPP', '.OPPOPPP', '.OPPOPPP', '.OPPOPPP', '.OSSOPPP', '.OSSOFYF', '..OOOCCC'];
const CAMISA_MC = ['.....OPPPPO.....', '....OPPPPPPO....', '....OPOPPPOPO...', '....OPOPPPOPO...', '....OPPOPPPPOO..', '....OPPPOOOOSSO.', '....OFFFFFFOSSO.', '....OCCCCCCOOO..'];
const POLLERA_MC = ['.....OCCCCCO....', '....OCCcCCCCCO..', '...OCCCcCCCCCCO.', '..OCCCcCCCcCCCO.', '..OOOOOOOOOOOOO.'];

/** Las piernas de a caballo, debajo de la ropa. */
function jinete(l: Lienzo, vista: Vista, base: Colores, botas: boolean, luz: number): void {
  const filas = vista === 'costado' ? JINETE_C : JINETE_F;
  const y = CUADRO_AL - 2 - filas.length + 1;
  const lados = vista === 'costado' ? [7] : [1, -1];
  for (const x0 of lados)
    filas.forEach((f, j) => {
      for (let i = 0; i < f.length; i++) {
        let k = f[i]!;
        if (k === '.') continue;
        if (!botas && k === 'B') k = 'S';
        const x = x0 < 0 ? CUADRO_AN - 2 - i : x0 + i;
        l.punto(x, y + j, k === 'T' ? luz : k === 'C' && x0 < 0 ? base.c! : base[k]!);
      }
    });
}

type Colores = Record<string, number>;
function sello(l: Lienzo, filas: string[], y: number, col: Colores, mitad: boolean, dx = 0): void {
  filas.forEach((f, j) => {
    for (let i = 0; i < f.length; i++) {
      const k = f[i]!;
      if (k === '.') continue;
      const color = col[k];
      if (color === undefined) throw new Error(`Letra sin color: ${k}`);
      l.punto(4 + i + dx, y + j, color);
      if (mitad) l.punto(4 + 15 - i + dx, y + j, color);
    }
  });
}
const tono = (lista: Tono[], i: number): Tono => lista[i] ?? lista[0]!;

/** Cambia filas de un patrón a partir de 'desde'. */
const cambiar = (filas: string[], desde: number, nuevas: string[]): string[] => filas.map((f, j) => nuevas[j - desde] ?? f);

/** La mano con el arma, en capa aparte para que tenga su propio contorno. h es la fila de la mano. */
function armar(l: Lienzo, arma: Exclude<Figura['arma'], 'nada'>, vista: Vista, h: number, piel: Tono): void {
  const t = new Lienzo(CUADRO_AN, CUADRO_AL);
  const mano = (x: number, y: number) => { t.rect(x, y, 2, 2, piel.base); t.punto(x + 1, y + 1, piel.sombra); };
  if (arma === 'facon') {
    if (vista === 'costado') {
      t.rect(16, h, 5, 1, P.hueso);
      t.rect(16, h + 1, 4, 1, P.piedra);
      t.punto(21, h, P.piedraLuz);
      t.rect(15, h - 1, 1, 4, P.flor);
      t.rect(12, h, 1, 2, P.maderaSombra);
      mano(13, h);
    } else {
      const x = vista === 'frente' ? 4 : 18;
      t.rect(x, h + 3, 1, 4, P.hueso);
      t.rect(x + 1, h + 3, 1, 3, P.piedra);
      t.rect(x - (vista === 'frente' ? 0 : 1), h + 2, 3, 1, P.flor);
      t.rect(x, h - 1, 2, 1, P.maderaSombra);
      mano(x, h);
    }
  } else if (arma === 'hachaAlta') {
    // Por encima del hombro, lista para bajar. De frente y de espalda, del lado de la mano hábil.
    const x = vista === 'frente' ? 5 : 16;
    const d = vista === 'frente' ? -1 : 1;
    for (let i = 0; i < 9; i++) t.rect(x + d * (i >> 2), h - 1 - i, 2, 1, i % 4 === 3 ? P.maderaSombra : P.maderaLuz);
    t.rect(x + d * 2 - (d < 0 ? 1 : 0), h - 12, 3, 4, P.piedra);
    t.rect(x + d * 2 + (d < 0 ? -1 : 2), h - 12, 1, 4, P.piedraLuz);
    mano(x, h - 2);
  } else if (arma === 'hachaBaja') {
    if (vista === 'costado') {
      t.rect(13, h, 7, 2, P.maderaLuz);
      t.rect(13, h + 1, 7, 1, P.maderaSombra);
      t.rect(18, h - 1, 3, 5, P.piedra);
      t.rect(18, h + 3, 4, 1, P.piedraLuz);
      mano(13, h);
    } else {
      const x = vista === 'frente' ? 5 : 17;
      t.rect(x, h, 2, 6, P.maderaLuz);
      t.rect(x - 1, h + 4, 4, 2, P.piedra);
      t.rect(x - 1, h + 6, 4, 1, P.piedraLuz);
      mano(x, h);
    }
  } else if (vista === 'frente') {
    // Apunta hacia quien mira: se ve la boca acampanada de lleno.
    t.rect(11, h - 3, 2, 3, P.madera);
    t.rect(10, h, 4, 2, P.piedraSombra);
    t.elipse(9, h + 1, 6, 6, P.piedraLuz);
    t.elipse(10, h + 2, 4, 4, P.piedraSombra);
    t.rect(11, h + 3, 2, 2, P.linea);
    mano(8, h - 1);
    mano(14, h - 1);
  } else if (vista === 'espalda') {
    // Apunta para adentro de la pantalla: asoma el caño al costado.
    t.rect(17, h + 2, 2, 3, P.madera);
    t.rect(18, h + 4, 2, 1, P.maderaSombra);
    t.rect(18, h - 7, 2, 9, P.piedraSombra);
    t.rect(18, h - 7, 1, 9, P.piedra);
    t.rect(18, h - 3, 2, 5, P.madera);
    t.rect(17, h - 9, 4, 2, P.piedraLuz);
    t.rect(18, h - 9, 2, 1, P.linea);
    mano(17, h);
  } else {
    t.rect(8, h + 1, 4, 2, P.madera);
    t.rect(8, h + 2, 2, 2, P.maderaSombra);
    t.rect(11, h, 4, 2, P.madera);
    t.rect(13, h - 1, 6, 2, P.piedra);
    t.rect(13, h, 6, 1, P.piedraSombra);
    t.rect(19, h - 2, 3, 4, P.piedraLuz);
    t.rect(21, h - 1, 1, 2, P.linea);
    mano(11, h);
    mano(16, h + 1);
  }
  l.pegar(t.contorno(P.linea), 0, 0);
}

/**
 * Un cuadro de 24×32. paso: 0 quieto, 1 y 2 los dos pasos.
 * Sin figura: parado, vestido, seco y sin arma. Acostado devuelve 32×24 y no usa vista ni paso.
 */
export function dibujarPersonaje(a: Aspecto, vista: Vista, paso: 0 | 1 | 2, figura: Figura = COMO_SIEMPRE): Lienzo {
  const u = figura.uniforme && ROPA_UNIFORME[figura.uniforme];
  if (u) {
    // El uniforme se arma sobre la camisa: mangas largas y faja. El sombrero y el pañuelo son los suyos.
    a = { ...a, prenda: 1, diseno: 0, sombrero: u.gorro === 'manga' ? 3 : 0, colorSombrero: 1 };
    figura = { puesta: COMO_SIEMPRE.puesta, mojado: figura.mojado, postura: figura.postura, arma: figura.arma, ...(figura.enRistre ? { enRistre: true } : {}), uniforme: figura.uniforme! };
  }
  return figura.postura === 'acostado' ? acostado(a, figura) : parado(a, vista, paso, figura);
}
/** Lo que se le cambia a la ropa de siempre para que sea uniforme. */
function uniformar(u: RopaUniforme, semilla: number, agua: (q: number) => number) {
  const mojar = (q: Tono): Tono => ({ nombre: q.nombre, base: agua(q.base), sombra: agua(q.sombra), luz: agua(q.luz) });
  const casaca = mojar(u.casaca);
  const pantalon = mojar(u.pantalon);
  // Zapatos perdidos en el camino: alguno anda descalzo.
  const descalzo = u.calzado === null || desgaste(semilla, 5) < 0.12;
  return { casaca, pantalon, descalzo };
}
/** La semilla del desgaste: la misma persona, los mismos remiendos. */
const semillaDe = (a: Aspecto): number => a.piel + a.pelo * 7 + a.barba * 37 + a.peinado * 113 + a.tela * 401 + a.chiripa * 1201 + a.panuelo * 3607;

/** Los colores de una persona según lo que tiene puesto y lo mojada que está. */
function ropero(a: Aspecto, { puesta, mojado }: Figura) {
  const agua = (q: number): number => (mojado ? (MOJADO[mojado - 1]!.get(q) ?? q) : q);
  const viste = (q: Tono): Tono => ({ nombre: q.nombre, base: agua(q.base), sombra: agua(q.sombra), luz: agua(q.luz) });
  const piel = tono(PIELES, a.piel);
  const pelo = tono(PELOS, a.pelo);
  const somb = viste(tono(TELAS, a.colorSombrero));
  const tela = viste(tono(TELAS, a.tela));
  const guarda = viste(tono(TELAS, a.guarda));
  const pan = viste(tono(TELAS, a.panuelo));
  // Sin chiripá (o sin pollera) queda la ropa de abajo, blanca y larga.
  const chir = puesta.chiripa ? viste(tono(TELAS, a.chiripa)) : { nombre: '', base: agua(P.hueso), sombra: agua(P.calSombra), luz: agua(P.hueso) };
  const bota = puesta.botas ? agua(P.madera) : piel.base;
  const botaSombra = puesta.botas ? agua(P.maderaSombra) : piel.sombra;
  const base: Colores = {
    O: P.linea, S: piel.base, s: piel.sombra, E: P.linea, H: pelo.base, h: pelo.sombra, L: pelo.luz, V: pan.base,
    P: tela.base, C: chir.base, c: chir.sombra, X: agua(P.hueso), B: bota,
    F: puesta.chiripa ? agua(P.maderaSombra) : chir.sombra, Y: puesta.chiripa ? agua(P.flor) : chir.base,
  };
  return { agua, piel, pelo, somb, tela, guarda, pan, chir, botaSombra, base };
}

type Ropero = ReturnType<typeof ropero>;
/** El ropero, ya con el uniforme puesto si lo lleva. */
function vestuario(a: Aspecto, figura: Figura): Ropero & { u?: RopaUniforme; descalzo: boolean; bombacha: boolean } {
  const r = ropero(a, figura);
  const u = figura.uniforme && ROPA_UNIFORME[figura.uniforme];
  const bombacha = !u && !!figura.bombacha && figura.puesta.chiripa && a.prenda !== 3;
  // La bombacha es de una sola tela hasta la bota: no asoma el calzoncillo.
  if (!u) return { ...r, ...(bombacha ? { base: { ...r.base, X: r.chir.base } } : {}), descalzo: !figura.puesta.botas, bombacha };
  const { agua } = r;
  const { casaca, pantalon, descalzo } = uniformar(u, semillaDe(a), agua);
  const bota = descalzo ? r.piel.base : agua(u.calzado ?? u.polaina);
  return {
    ...r, u, descalzo, bombacha, tela: casaca, chir: pantalon,
    pan: { nombre: '', base: agua(u.vueltas), sombra: agua(u.vueltas), luz: agua(u.vueltas) },
    botaSombra: descalzo ? r.piel.sombra : agua(u.calzado === P.tierraSombra ? P.tierraHonda : P.linea),
    base: { ...r.base, P: casaca.base, C: pantalon.base, c: pantalon.sombra, X: agua(u.polaina), B: bota, V: agua(u.vueltas), F: casaca.sombra, Y: u.chapa ?? P.flor },
  };
}

/** ¿Lleva dibujo de la tela en ese punto? fila: del cuello al ruedo. d: a lo ancho. */
function hayFranja(diseno: number, fila: number, d: number): boolean {
  return diseno === 1 ? fila === 5 || fila === 6
    : diseno === 2 ? fila === 4 || fila === 6
    : diseno === 3 ? fila >= 4 && fila <= 6 && (fila === 5 ? d % 2 === 0 : d % 4 === (fila === 4 ? 1 : 3))
    : diseno === 4 ? fila >= 1 && d % 3 === 2
    : diseno === 5 ? fila === 7
    : false;
}

// Cabeza de perfil mirando al cielo: la nariz es lo más alto, la coronilla va a la izquierda
// y la nuca contra el suelo. El ojo cerrado es la raya del párpado con la pestaña.
const ECHADA = ['......S', '......SS', '..SSSSSSSS', '.SSSSSSSSSS', 'SSSSSSESSSS', 'SSSsSSESSsS', 'HHSSSEESSSS', 'HHHHSSSSSSs', 'HHHHHHSSs', '.hhHHHh'];
const ECHADA_PELO = ['', '', '..LH', '.LHH', 'LHHH', 'HHH', 'HHH', 'HH', 'H'];
const ECHADA_BIGOTE = ['', '', '.......H', '.......HH', '.......H'];
// La barba sube desde el mentón; entre ella y la nuca queda la quijada, así no se hacen una sola mancha.
const ECHADA_BARBA = ['', '.........LL', '........LHHH', '........HHHH', '.......LHHHH', '........HHHh', '.........Hh'];

/**
 * De perfil y boca arriba, apoyado en ACOSTADO_APOYO. El sombrero no se dibuja: para dormir se saca.
 * Cada pieza lleva su línea, así se distinguen el torso, el brazo, las caderas y los pies.
 */
function acostado(a: Aspecto, figura: Figura): Lienzo {
  const l = new Lienzo(ACOSTADO_AN, ACOSTADO_AL);
  const { puesta, mojado } = figura;
  const { agua, piel, pelo, tela, guarda, pan, chir, botaSombra, base, u, descalzo, bombacha } = vestuario(a, figura);
  const pieza = (fn: (t: Lienzo) => void): void => {
    const t = new Lienzo(l.an, l.al);
    fn(t);
    l.pegar(t.contorno(P.linea), 0, 0);
  };
  /** Columna de x desde la fila 'arriba' hasta el suelo. */
  const bulto = (t: Lienzo, x: number, arriba: number, color: number, sombra: number): void => {
    t.rect(x, arriba, 1, ACOSTADO_APOYO - 1 - arriba, color);
    t.punto(x, ACOSTADO_APOYO - 2, sombra);
  };
  const filas = (t: Lienzo, dibujo: string[], col: Colores, x: number, y: number): void =>
    dibujo.forEach((f, j) => [...f].forEach((k, i) => { if (k !== '.') t.punto(x + i, y + j, col[k]!); }));
  const pollera = a.prenda === 3;
  const poncho = puesta.torso && a.prenda === 0;

  // Pie de punta para arriba
  pieza((t) => {
    for (const x of [25, 26]) bulto(t, x, bombacha ? 15 : 16, base.X!, u ? base.X! : bombacha ? chir.sombra : agua(P.calSombra));
    if (!descalzo) {
      for (const x of [27, 28, 29]) bulto(t, x, x === 28 ? 12 : 13, base.B!, botaSombra);
    } else {
      for (const x of [27, 28]) bulto(t, x, 13, piel.base, piel.sombra);
      t.punto(29, 13, piel.base);
      t.punto(29, 14, piel.sombra);
    }
  });
  // Caderas: chiripá, pollera o la ropa de abajo
  pieza((t) => {
    if (pollera) {
      for (let x = 20; x <= 26; x++) bulto(t, x, x < 22 ? 14 : x < 25 ? 13 : 12, chir.base, chir.sombra);
      for (const x of [23, 25]) t.rect(x, 15, 1, 4, chir.sombra);
    } else {
      for (let x = 20; x <= 24; x++) bulto(t, x, x === 24 ? 15 : 14, chir.base, chir.sombra);
      if (!puesta.chiripa || u && !u.chiripa) t.rect(23, 17, 3, 1, chir.sombra);
    }
    t.rect(20, 14, 2, 5, base.F!);
    t.punto(20, 15, base.Y!);
  });
  // Torso
  if (poncho) {
    pieza((t) => {
      for (let x = 13; x <= 22; x++) {
        const fila = x - 13;
        const arriba = x < 15 ? 13 : x < 21 ? 11 : 12;
        for (let y = arriba; y < ACOSTADO_APOYO - 1; y++) {
          const franja = hayFranja(a.diseno, fila === 9 ? 7 : fila === 7 && a.diseno === 5 ? 8 : fila, y);
          const oscuro = y >= 17;
          t.punto(x, y, franja ? (oscuro && a.diseno !== 5 ? guarda.sombra : guarda.base)
            : oscuro || (a.diseno === 3 && fila >= 4 && fila <= 6) ? tela.sombra : y === arriba ? tela.luz : tela.base);
        }
      }
    });
  } else {
    pieza((t) => {
      const vestido = puesta.torso || pollera;
      const cuerpo = !puesta.torso ? (pollera ? agua(P.hueso) : piel.base) : a.prenda === 2 ? guarda.base : tela.base;
      const oscuro = !puesta.torso ? (pollera ? agua(P.calSombra) : piel.sombra) : a.prenda === 2 ? guarda.sombra : tela.sombra;
      for (let x = 13; x <= 19; x++) bulto(t, x, x > 14 && x < 19 ? 12 : 13, cuerpo, oscuro);
      if (vestido && puesta.torso && a.prenda === 2) t.rect(13, 13, 2, 3, tela.base); // la camisa asoma en el cuello
    });
  }
  if (u) for (let i = 0; i < 6; i++) l.punto(14 + i, 13 + i, agua(u.correaje));
  if (puesta.panuelo && !u) pieza((t) => { t.rect(13, 14, 2, 3, pan.base); t.punto(13, 16, pan.sombra); });
  // Brazo al costado, apoyado en el suelo
  pieza((t) => {
    if (!poncho) {
      const manga = puesta.torso ? tela.base : piel.base;
      t.rect(15, 16, 6, 2, manga);
      t.rect(15, 17, 6, 1, puesta.torso ? tela.sombra : piel.sombra);
    }
    t.rect(poncho ? 23 : 21, 17, 2, 2, piel.base);
    t.punto(poncho ? 24 : 22, 18, piel.sombra);
  });
  // Cabeza
  pieza((t) => {
    filas(t, ECHADA, base, 3, 9);
    filas(t, ECHADA_PELO, base, 3, 9);
    if (a.peinado === 1) filas(t, ['HHHHHHHHh', '.hHHHHHHHh'], base, 3, 17);
    if (a.peinado === 2) for (let x = 8; x <= 14; x++) t.rect(x, 17, 1, 2, x % 2 ? pelo.base : pelo.sombra);
    if (a.peinado === 3) t.elipse(2, 9, 5, 5, pelo.base); // el rodete, en la coronilla
    if (a.barba === 1) filas(t, ECHADA_BIGOTE, base, 3, 9);
    if (a.barba === 2) filas(t, ECHADA_BARBA, base, 3, 9);
  });

  if (mojado === 2)
    for (const [x, y] of [[16, 13], [20, 15], [23, 15], [28, 14]] as const) {
      if (l.leer(x, y) === piel.base || l.leer(x, y + 1) === P.linea) continue;
      l.punto(x, y, P.espuma);
      l.punto(x, y + 1, P.aguaLuz);
    }
  return l;
}

function parado(a: Aspecto, vista: Vista, paso: 0 | 1 | 2, figura: Figura): Lienzo {
  const l = new Lienzo(CUADRO_AN, CUADRO_AL);
  const { puesta, mojado, arma } = figura;
  const agachado = figura.postura === 'agachado';
  const montado = figura.postura === 'montado';
  const corto = agachado || montado;
  const pollera = a.prenda === 3;
  const { agua, piel, pelo, somb, tela, guarda, pan, chir, botaSombra, base, u, descalzo, bombacha } = vestuario(a, figura);
  const colSomb: Colores = { O: P.linea, W: somb.base, w: somb.sombra, L: somb.luz, V: pan.base };
  // La divisa: la cinta del sombrero y el gorro pasa a ser del color del bando; en la vincha, la fila de abajo.
  const cinta = figura.divisa === undefined ? undefined : tono(TELAS, figura.divisa);
  // Sobre un fondo del mismo color va un tono más claro, para que no se pierda.
  const color = cinta && (mojado ? agua(figura.divisa === a.colorSombrero ? cinta.luz : cinta.base) : figura.divisa === a.colorSombrero ? cinta.luz : cinta.base);
  if (color !== undefined) colSomb.V = color;
  const m = vista !== 'costado';
  const sube = paso === 0 ? 0 : -1;
  const arriba = (montado ? 2 : 3) + sube + (agachado ? 5 : 0); // fila 0 de la figura
  const inclina = agachado && !m ? 1 : 0;

  // Piernas
  if (montado) jinete(l, vista, base, !descalzo, chir.luz);
  else if (agachado) {
    if (m) {
      const filas = !descalzo ? AGACHADO_F : cambiar(AGACHADO_F, 3, ['.OSSsO..']);
      for (const lado of [0, 1]) {
        const alza = paso !== 0 && (paso === 1) === (lado === 0) ? 1 : 0;
        filas.forEach((f, j) => {
          for (let i = 0; i < 8; i++) {
            const k = f[i]!;
            if (k !== '.') l.punto(lado ? 19 - i : 4 + i, 25 - alza + j, k === 'C' && lado ? chir.sombra : base[k]!);
          }
        });
      }
    } else sello(l, AGACHADO_C[paso]!.map((f) => (!descalzo ? f : f.replaceAll('B', 'S'))), 23, base, false);
  } else if (m) {
    const derecha = bombacha ? BOMBACHA_F : PIERNA;
    const pierna = !descalzo ? derecha : cambiar(derecha, 4, PIE_F);
    for (const lado of [0, 1]) {
      const alza = paso !== 0 && (paso === 1) === (lado === 0);
      const filas = alza ? pierna.filter((_, i) => i !== 3) : paso === 0 ? pierna : [...pierna.slice(0, 3), pierna[2]!, ...pierna.slice(3)];
      filas.forEach((f, j) => {
        for (let i = 0; i < 8; i++) {
          const k = f[i]!;
          if (k !== '.') l.punto(lado ? 19 - i : 4 + i, arriba + 20 + j, k === 'C' && lado ? chir.sombra : base[k]!);
        }
      });
    }
    // El chiripá es un paño; el calzoncillo son dos piernas.
    if (!puesta.chiripa || u && !u.chiripa) l.rect(11, arriba + 21, 2, u ? 2 : 1, P.linea);
  } else if (paso === 0) {
    const quieta = bombacha ? BOMBACHA_C : PIERNAS_C;
    sello(l, !descalzo ? quieta : cambiar(quieta, 4, PIE_C), arriba + 20, base, false);
  } else {
    const andando = bombacha ? BOMBACHA_PC : PASO_C;
    sello(l, !descalzo ? andando : cambiar(andando, 4, PIE_PASO), arriba + 21, base, false);
    // La pierna de atrás va en sombra: así se distinguen los dos pasos.
    for (let y = arriba + 22; y < CUADRO_AL; y++)
      for (let x = 0; x < CUADRO_AN; x++) {
        if (x < 12 !== (paso === 1)) continue;
        const q = l.leer(x, y);
        if (q === base.X) l.punto(x, y, u && !u.chiripa ? P.linea : bombacha ? chir.sombra : agua(P.calSombra));
        else if (q === base.B) l.punto(x, y, botaSombra);
        else if (q === chir.base) l.punto(x, y, chir.sombra);
      }
  }

  // Ropa
  const poncho = puesta.torso && a.prenda === 0;
  const entera = montado ? (poncho ? (m ? PONCHO_MF : PONCHO_MC) : m ? CAMISA_MF : CAMISA_MC) : poncho ? (m ? PONCHO_F : PONCHO_C) : m ? CAMISA_F : CAMISA_C;
  // Agachado el torso se acorta dos filas, sin perder el dibujo de la tela.
  const corte = poncho ? 2 : 3;
  const ropa = agachado && !montado ? entera.filter((_, i) => i !== corte && i !== corte + 1) : entera;
  // Torso descubierto: piel lisa. Quien usa pollera queda con la camisa de abajo, blanca.
  const trapo = puesta.torso ? tela.base : pollera ? agua(P.hueso) : piel.base;
  sello(l, ropa, arriba + 12, { ...base, P: trapo }, m);
  const desde = arriba + 12;
  for (let y = desde; y < desde + ropa.length; y++)
    for (let x = 0; x < CUADRO_AN; x++) {
      if (l.leer(x, y) !== trapo) continue;
      const fila = corto && y - desde >= corte ? y - desde + 2 : y - desde;
      const d = Math.min(x, 23 - x); // distancia espejada: todo dibujo queda centrado
      const oscuro = x > 15 || fila >= 7;
      if (!puesta.torso) {
        if (pollera && (m ? d <= 6 && fila > 0 : x === 11 || x === 12)) l.punto(x, y, x > 13 ? piel.sombra : piel.base);
        else if (x > 15) l.punto(x, y, pollera ? agua(P.calSombra) : piel.sombra);
        continue;
      }
      const franja = hayFranja(a.diseno, fila, d);
      if (poncho && franja) l.punto(x, y, oscuro && a.diseno !== 5 ? guarda.sombra : guarda.base);
      else if (poncho && a.diseno === 3 && fila >= 4 && fila <= 6) l.punto(x, y, tela.sombra);
      else if (a.prenda === 2 && (vista === 'espalda' ? d >= 9 : vista === 'frente' ? d === 9 : d <= 11 && x < 14)) l.punto(x, y, x > 13 ? guarda.sombra : guarda.base);
      else if (oscuro) l.punto(x, y, tela.sombra);
      else if (x < 8 && fila < 4) l.punto(x, y, tela.luz);
    }
  if (pollera) {
    if (montado) {
      // De costado la falda cubre el muslo; de frente cae entre las piernas.
      if (!m) sello(l, POLLERA_MC, arriba + 18, base, false);
    } else if (agachado) sello(l, m ? POLLERA_AF : POLLERA_AC, 25, base, m);
    else sello(l, m ? POLLERA_F : POLLERA_C, arriba + 20, base, m);
  }

  if (u) ponerCorreaje(l, u, vista, desde, tela, piel.base, semillaDe(a), agua);

  // Cabeza
  sello(l, m ? CABEZA_F : CABEZA_C, arriba + 2, { ...base, ...(vista === 'espalda' ? { E: piel.base } : {}) }, m, inclina);
  if (puesta.panuelo) {
    if (vista === 'frente') { l.rect(10, arriba + 13, 4, 1, pan.base); l.rect(11, arriba + 14, 2, 1, pan.sombra); }
    if (vista === 'costado') l.rect(10 + inclina, arriba + 13, 5, 1, pan.base);
    if (vista === 'espalda') { l.rect(9, arriba + 13, 6, 1, pan.base); }
  } else {
    if (vista === 'frente') { l.rect(10, arriba + 13, 4, 1, piel.sombra); l.rect(11, arriba + 14, 2, 1, piel.base); }
    if (vista === 'costado') l.rect(10 + inclina, arriba + 13, 4, 1, piel.sombra);
    if (vista === 'espalda') l.rect(10, arriba + 13, 4, 1, piel.sombra);
  }

  sello(l, vista === 'frente' ? PELO_F : vista === 'costado' ? PELO_C : PELO_E, arriba + 2, base, m, inclina);
  if (a.peinado === 1) sello(l, vista === 'frente' ? LARGO_F : vista === 'costado' ? LARGO_C : LARGO_E, arriba + 9, base, m, inclina);
  if (a.peinado === 2 && vista === 'espalda') sello(l, TRENZA_E, arriba + 11, base, true);
  if (a.peinado === 2 && vista === 'costado') sello(l, TRENZA_C, arriba + 10, base, false, inclina);
  if (a.peinado === 3) sello(l, vista === 'frente' ? RODETE_F : vista === 'costado' ? RODETE_C : RODETE_E, arriba + (vista === 'frente' ? 0 : vista === 'costado' ? 5 : 7), base, m, inclina);
  if (vista !== 'espalda') {
    if (a.barba === 1) sello(l, m ? BIGOTE_F : BIGOTE_C, arriba + 10, base, m, inclina);
    if (a.barba === 2) sello(l, m ? BARBA_F : BARBA_C, arriba + 9, base, m, inclina);
  }
  const sombrero = puesta.sombrero ? a.sombrero : 0;
  if (sombrero === 1) sello(l, m ? PANZA_F : PANZA_C, arriba, colSomb, m, inclina);
  if (sombrero === 2) {
    const vincha = vista === 'frente' ? VINCHA_F : vista === 'costado' ? VINCHA_C : VINCHA_E;
    sello(l, color === undefined ? vincha : vincha.map((f, j) => (j === 1 ? f.replaceAll('w', 'V') : f)), arriba + 6, color === undefined ? colSomb : { ...colSomb, V: color }, m, inclina);
  }
  if (sombrero === 3) sello(l, m ? MANGA_F : MANGA_C, arriba + 1, colSomb, m, inclina);
  if (sombrero === 4) sello(l, vista === 'frente' ? PANUELO_F : vista === 'costado' ? PANUELO_C : PANUELO_E, arriba + 1, { ...colSomb, H: pelo.base, S: piel.base }, m, inclina);

  if (u) ponerGorro(l, u, vista, arriba, inclina, agua);

  // La mano adelante, en las riendas.
  if (montado && vista === 'costado' && poncho) {
    l.rect(17, arriba + 16, 4, 4, P.linea);
    l.rect(18, arriba + 17, 2, 2, piel.base);
    l.punto(19, arriba + 18, piel.sombra);
  }

  if (mojado === 2) {
    // Gotas de brillo, solo sobre la ropa.
    const ropas = new Set([tela, guarda, chir, somb].flatMap((q) => [q.base, q.sombra, q.luz]).concat(agua(P.hueso), agua(P.madera)));
    const gotas = m ? [[9, 3], [7, 15], [15, 17], [10, 20], [16, 23], [8, 24]] : [[11, 3], [9, 16], [13, 18], [10, 22], [13, 25]];
    for (const [x, y] of gotas as [number, number][]) {
      const yy = arriba + y - (corto && y > 14 ? 2 : 0);
      if (ropas.has(l.leer(x, yy)) && ropas.has(l.leer(x, yy + 1))) { l.punto(x, yy, P.espuma); l.punto(x, yy + 1, P.aguaLuz); }
    }
  }
  const h = agachado ? 22 : arriba + (montado ? 16 : 18);
  if (arma === 'lanza') return enLanzar(l, vista, h, piel, figura);
  if (arma === 'sable' || arma === 'fusil') armarTropa(l, arma, vista, h, piel, agachado);
  else if (arma !== 'nada') armar(l, arma, vista, h, piel);
  return l;
}

const manoEn = (t: Lienzo, x: number, y: number, piel: Tono): void => { t.rect(x, y, 2, 2, piel.base); t.punto(x + 1, y + 1, piel.sombra); };

/** El sable y el fusil, en capa aparte como las otras armas. */
function armarTropa(l: Lienzo, arma: 'sable' | 'fusil', vista: Vista, h: number, piel: Tono, agachado: boolean): void {
  const t = new Lienzo(CUADRO_AN, CUADRO_AL);
  if (arma === 'sable') {
    // Hoja curva, en alto. 'd': hacia dónde se abre.
    const x = vista === 'frente' ? 4 : vista === 'espalda' ? 18 : 16;
    const d = vista === 'frente' ? -1 : 1;
    const curva = vista === 'costado' ? [0, 1, 2, 3, 3, 4, 4, 4, 4] : [0, 0, 1, 1, 1, 1, 1, 1, 0];
    curva.forEach((dx, i) => {
      t.punto(x + d * dx + 1, h - 2 - i, i === curva.length - 1 ? P.hueso : P.piedra);
      if (i < curva.length - 1) t.punto(x + d * dx, h - 2 - i, P.hueso);
    });
    t.rect(x - 1, h - 1, 4, 1, P.flor);
    t.rect(x, h, 2, 3, P.maderaSombra);
    t.punto(x + (d > 0 ? 2 : -1), h + 1, P.flor); // el gavilán
    manoEn(t, x, h, piel);
  } else if (vista === 'costado') {
    if (agachado) {
      // Apuntando: el caño al hombro, derecho al frente.
      const y = h - 1;
      t.rect(7, y + 1, 4, 3, P.madera);
      t.rect(7, y + 3, 3, 1, P.maderaSombra);
      t.rect(10, y + 1, 6, 2, P.madera);
      t.rect(11, y, 9, 1, P.piedra);
      t.rect(16, y + 1, 4, 1, P.piedraSombra);
      t.rect(20, y, 2, 1, P.hueso);
      t.rect(12, y - 1, 2, 1, P.piedraSombra);
      manoEn(t, 10, y + 2, piel);
      manoEn(t, 16, y + 1, piel);
    } else {
      // Terciado: la culata en la cadera y la boca arriba y adelante.
      for (let i = 0; i < 12; i++) {
        const x = 9 + i;
        const y = h + 3 - Math.round(i * 0.75);
        if (i < 9) t.rect(x, y, 1, 2, i < 3 ? P.maderaSombra : P.madera);
        t.punto(x, y - 1, i < 3 ? P.madera : P.piedra);
      }
      t.rect(8, h + 3, 2, 3, P.madera);
      t.punto(21, h - 6, P.hueso);
      t.punto(21, h - 7, P.hueso);
      manoEn(t, 12, h + 1, piel);
      manoEn(t, 17, h - 3, piel);
    }
  } else if (vista === 'frente' && agachado) {
    // Apunta a quien mira.
    t.rect(10, h - 1, 4, 4, P.madera);
    t.elipse(10, h - 2, 4, 4, P.piedra);
    t.rect(11, h - 1, 2, 2, P.linea);
    manoEn(t, 8, h, piel);
    manoEn(t, 14, h, piel);
  } else {
    // Cruzado delante del pecho; de espalda asoma el caño sobre el hombro.
    if (vista === 'frente') {
      for (let i = 0; i < 13; i++) {
        const x = 6 + i;
        const y = h + 2 - Math.round(i * 0.9);
        t.rect(x, y, 2, i < 8 ? 2 : 1, i < 3 ? P.maderaSombra : i < 8 ? P.madera : P.piedra);
      }
      t.rect(5, h + 2, 3, 3, P.madera);
      t.rect(19, h - 11, 1, 2, P.hueso);
      manoEn(t, 8, h, piel);
      manoEn(t, 14, h - 5, piel);
    } else {
      t.rect(18, h - 10, 2, 12, P.piedraSombra);
      t.rect(18, h - 10, 1, 12, P.piedra);
      t.rect(18, h - 3, 2, 7, P.madera);
      t.rect(17, h + 3, 3, 2, P.maderaSombra);
      t.rect(18, h - 13, 1, 3, P.hueso);
      manoEn(t, 17, h, piel);
    }
  }
  l.pegar(t.contorno(P.linea), 0, 0);
}

/** La lanza de tacuara con media tijera de esquilar en la punta. Devuelve el cuadro grande. */
function enLanzar(persona: Lienzo, vista: Vista, h: number, piel: Tono, figura: Figura): Lienzo {
  const l = new Lienzo(persona.an + LANZA_LADO * 2, persona.al + LANZA_ARRIBA);
  l.pegar(persona, LANZA_LADO, LANZA_ARRIBA);
  const t = new Lienzo(l.an, l.al);
  const montado = figura.postura === 'montado';
  const agachado = figura.postura === 'agachado';
  // Del regatón a la punta, y dónde la agarra la mano: en filas y columnas de la persona.
  let de: [number, number];
  let a: [number, number];
  let mano: [number, number];
  if (vista === 'costado') {
    if (montado && figura.enRistre) [de, a, mano] = [[-4, h - 1], [41, h + 3], [15, h]];
    else if (montado) [de, a, mano] = [[16, h + 7], [21, -14], [17, h]];
    else if (agachado) [de, a, mano] = [[-6, 29], [40, 15], [14, h]];
    else [de, a, mano] = [[17, 28], [19, -14], [17, h]];
  } else {
    const x = vista === 'frente' ? 3 : 19;
    if (montado && figura.enRistre) [de, a, mano] = vista === 'frente' ? [[9, h - 3], [-12, 28], [3, h + 1]] : [[19, h + 7], [24, -13], [19, h]];
    else if (montado) [de, a, mano] = [[x, h + 8], [x, -14], [x, h]];
    else [de, a, mano] = [[x, 28], [x, agachado ? -8 : -14], [x, h]];
  }
  asta(t, de, a, figura.divisa);
  manoEn(t, mano[0] + LANZA_LADO, mano[1] + LANZA_ARRIBA, piel);
  return l.pegar(t.contorno(P.linea), 0, 0);
}

function asta(t: Lienzo, de: [number, number], a: [number, number], divisa: number | undefined): void {
  const dx = a[0] - de[0];
  const dy = a[1] - de[1];
  const parada = Math.abs(dy) >= Math.abs(dx);
  const n = Math.max(Math.abs(dx), Math.abs(dy));
  /** El punto a k píxeles del regatón. */
  const en = (k: number): [number, number] => [Math.round(de[0] + (dx * k) / n) + LANZA_LADO, Math.round(de[1] + (dy * k) / n) + LANZA_ARRIBA];
  const grueso = (k: number, claro: number, oscuro: number): void => {
    const [x, y] = en(k);
    t.punto(x, y, claro);
    t.punto(x + (parada ? 1 : 0), y + (parada ? 0 : 1), oscuro);
  };
  for (let k = 0; k <= n - 8; k++) grueso(k, k % 11 === 5 ? P.pajaSombra : P.pajaLuz, k % 11 === 5 ? P.maderaSombra : P.pajaSombra); // los nudos de la caña
  // Atadura de tiento.
  for (let k = n - 10; k <= n - 7; k++) grueso(k, k % 2 ? P.tierraSombra : P.tierra, P.maderaHonda);
  // La hoja.
  for (let k = n - 6; k <= n - 2; k++) grueso(k, P.hueso, P.piedra);
  for (const k of [n - 1, n]) { const [x, y] = en(k); t.punto(x, y, P.hueso); }
  // Los dos filos de abajo, abiertos.
  const [bx, by] = en(n - 6);
  if (parada) { t.punto(bx - 1, by, P.piedraLuz); t.punto(bx + 2, by, P.piedraSombra); }
  else { t.punto(bx, by - 1, P.piedraLuz); t.punto(bx, by + 2, P.piedraSombra); }
  // La banderola del bando, colgando bajo la atadura.
  if (divisa === undefined) return;
  const tela = TELAS[divisa] ?? TELAS[0]!;
  [5, 5, 4, 3, 1].forEach((largo, j) => {
    const [x, y] = en(n - 9 - j);
    for (let i = 0; i < largo; i++) {
      if (parada) t.punto(x - 1 - i, y + (i >> 1), j > 2 ? tela.sombra : tela.base);
      else t.punto(x - i, y + 2 + i, i > 2 ? tela.sombra : tela.base);
    }
  });
}

export const VISTAS: Vista[] = ['frente', 'costado', 'espalda'];
/** Hoja completa: una fila por vista, una columna por paso. Acostado, los cuadros son de 32×24. */
export function hojaPersonaje(a: Aspecto, figura?: Figura): Lienzo {
  const acostado = figura?.postura === 'acostado';
  const lanza = !acostado && figura?.arma === 'lanza';
  const an = acostado ? ACOSTADO_AN : CUADRO_AN + (lanza ? LANZA_LADO * 2 : 0);
  const al = acostado ? ACOSTADO_AL : CUADRO_AL + (lanza ? LANZA_ARRIBA : 0);
  const h = new Lienzo(an * 3, al * 3);
  VISTAS.forEach((v, j) => ([0, 1, 2] as const).forEach((p) => h.pegar(dibujarPersonaje(a, v, p, figura), p * an, j * al)));
  return h;
}
