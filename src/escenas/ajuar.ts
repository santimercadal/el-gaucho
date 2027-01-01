/**
 * Lo chico que llena la ciudad y el puerto: qué va y dónde, arrimado a las paredes y a los puestos, sin tapar
 * puertas ni pasos. Es solo dibujo: no choca, no se usa y no se guarda.
 */
import { azar } from '../arte/lienzo.ts';
import { FILAS, TRAZA } from '../sim/traza.ts';

export type Adorno = readonly [cuadro: string, x: number, y: number];

/** De qué columna a qué columna va la puerta de cada fachada, contando desde el medio de la casa. */
const PUERTAS: Readonly<Record<string, readonly [number, number]>> = {
  'casona-0': [-16, 14], 'casona-1': [-44, -13], 'casona-2': [10, 42], 'casona-3': [-16, 16],
  'azotea-0': [-13, 10], 'azotea-1': [-36, -11], 'alto-0': [-35, -2], 'alto-1': [1, 34],
};
const DE_PARED = ['maceta-0', 'toneles', 'maceta-1', 'sacos', 'tinajas', 'maceta-0', 'cajones', 'lenia', 'maceta-1', 'cestos'] as const;

function deLasCasas(): Adorno[] {
  const r: Adorno[] = [];
  for (const p of TRAZA) {
    const puerta = PUERTAS[`${p.tipo}-${p.variante ?? 0}`];
    // Las que se demuelen o están espejadas quedan peladas.
    if (!puerta || p.espejo || p.hasta !== undefined || !FILAS.some((f) => f === p.y)) continue;
    for (const [i, dx] of [-38, 38].entries()) {
      if (dx > puerta[0] - 12 && dx < puerta[1] + 12) continue;
      if (azar(p.x, p.y, 800 + i) < 0.85) r.push([DE_PARED[Math.floor(azar(p.x, p.y, 802 + i) * DE_PARED.length)]!, p.x + dx, p.y + 8]);
      // Un toldo sobre la ventana de ese lado.
      if (p.tipo === 'casona' && azar(p.x, p.y, 804 + i) < 0.35) r.push([`toldo-${Math.floor(azar(p.x, p.y, 806) * 2)}`, p.x + dx * 0.8, p.y + 1]);
    }
  }
  return r;
}

export const AJUAR_CIUDAD: readonly Adorno[] = [
  ...deLasCasas(),
  // Los puestos de la plaza, con la mercadería al lado.
  ['cestos', 8448, 37192], ['sacos', 8506, 37184], ['cajones', 8576, 37200], ['cestos', 8520, 37212],
  ['toneles', 8790, 37188], ['cestos', 8850, 37196], ['sacos', 8862, 37214], ['cajones', 8916, 37196], ['cestos', 8806, 37212],
  // Al pie del Cabildo y de la Matriz.
  ['maceta-0', 8752, 37130], ['maceta-1', 8872, 37130], ['maceta-1', 8474, 37130], ['maceta-0', 8586, 37130],
  // Barracas, aduana y pulpería.
  ['toneles', 8306, 36858], ['cartel-0', 8214, 36851], ['sacos', 8458, 36858], ['cartel-1', 8546, 36851], ['cajones', 8472, 36860], ['toneles', 8832, 36858], ['cartel-0', 8756, 36851],
  // La tienda y el cuarto.
  ['cartel-1', 8902, 36986], ['cartel-0', 8734, 36986],
  // El puerto: redes a secar, cabos, boyas, maderas y un ancla en la arena.
  ['red', 8532, 36732], ['cabos', 8574, 36748], ['boyas', 8642, 36742], ['cabos', 8652, 36800], ['maderas', 8486, 36802], ['ancla', 8566, 36806],
  ['red', 8300, 36772], ['toneles', 8412, 36796], ['cajones', 8724, 36780], ['boyas', 8440, 36752], ['ancla', 8760, 36756], ['red', 8800, 36784], ['cabos', 8912, 36786], ['maderas', 8940, 36762],
];
