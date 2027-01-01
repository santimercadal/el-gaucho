/**
 * Lo chico que se mueve en el campo: matas de pasto y juncos en varios vaivenes, ondas del agua, humo, polvo y hojas.
 * Puro: de acá sale tanto la hoja que usa el juego como la lámina para mirarlo ampliado.
 */
import { Lienzo, azar } from './lienzo.ts';
import { CAMPO_DE, P } from './paleta.ts';

/** Todos los cuadros miden lo mismo y apoyan en (PIE_X, PIE_Y). */
export const ANCHO = 24, ALTO = 22, PIE_X = 11, PIE_Y = 20;
/** Cuánto se acuesta la punta, en píxeles: -1 es el rebote. */
export const VAIVENES = [-1, 0, 1, 2, 3] as const;

/** Una brizna: dónde nace, cuánto mide, para dónde cae sola y cuánto atrás está (1: la de atrás, más oscura). */
type Brizna = [x: number, alto: number, cae: number, atras?: 1];
const FORMAS: Record<string, { briznas: Brizna[]; flores?: number; espigas?: number }> = {
  mata0: { briznas: [[-2, 3, -1, 1], [2, 3, 1, 1], [-1, 5, -1], [1, 4, 1], [0, 3, 0]] },
  mata1: { briznas: [[1, 4, 0, 1], [-3, 2, -1], [-1, 4, -1], [2, 3, 2], [0, 2, 0]] },
  media0: { briznas: [[-3, 5, -2, 1], [1, 8, 1, 1], [3, 5, 2, 1], [-2, 7, -2], [0, 9, 0], [2, 7, 2], [-1, 4, -1], [1, 4, 1]] },
  media1: { briznas: [[-1, 7, -1, 1], [2, 6, 1, 1], [-4, 4, -2], [-2, 6, -1], [1, 8, 2], [3, 4, 2], [0, 4, 0]] },
  alta0: { briznas: [[-3, 9, -3, 1], [1, 13, 1, 1], [4, 8, 3, 1], [-4, 6, -3], [-2, 11, -2], [0, 14, -1], [2, 11, 2], [3, 7, 3], [-1, 7, 0], [1, 6, 1]] },
  alta1: { briznas: [[-1, 11, -2, 1], [3, 10, 2, 1], [-3, 8, -3], [0, 12, 1], [2, 8, 3], [-2, 6, -1], [1, 5, 0]] },
  flor: { briznas: [[-2, 6, -2, 1], [2, 5, 2, 1], [-1, 7, -1], [1, 8, 1], [0, 4, 0], [3, 3, 2]], flores: 3 },
  junco0: { briznas: [[-3, 12, -1, 1], [2, 16, 1, 1], [-1, 17, -1], [1, 13, 0], [4, 10, 2], [-4, 8, -3], [0, 9, 1]], espigas: 2 },
  junco1: { briznas: [[-1, 14, 0, 1], [3, 11, 1, 1], [-2, 11, -2], [0, 16, 1], [2, 8, 3]], espigas: 1 },
};
export const MATAS = Object.keys(FORMAS);

/** Cinco tonos según el suelo: claro, común, oscuro (bajo y sombra), seco y paja. [raíz, cuerpo, punta, atrás] */
export const TONOS: readonly (readonly [number, number, number, number])[] = [
  [P.pastoSombra, P.pasto, P.secoLuz, P.pastoSombra],
  [P.pastoHondo, P.pastoSombra, P.pastoLuz, P.pastoSombra],
  [P.hojaHonda, P.pastoHondo, P.pasto, P.pastoHondo],
  [P.secoSombra, P.seco, P.secoLuz, P.secoSombra],
  [P.pajaHonda, P.paja, P.pajaLuz, P.pajaSombra],
];
const JUNCO = [P.hojaHonda, P.hojaSombra, P.hojaLuz, P.hojaSombra] as const;

export function mata(forma: string, tono: number, vaiven: number, estacion: number): Lienzo {
  const f = FORMAS[forma]!, l = new Lienzo(ANCHO, ALTO), de = CAMPO_DE[estacion]!;
  const [raiz, cuerpo, punta, atras] = (f.espigas ? JUNCO : TONOS[tono]!).map((q) => de.get(q) ?? q) as [number, number, number, number];
  const orden = [...f.briznas].sort((a, b) => (b[3] ?? 0) - (a[3] ?? 0));
  const puntas: [number, number][] = [];
  for (const [bx, alto, cae, fondo] of orden) {
    let x = 0, y = 0;
    for (let k = 0; k <= alto; k++) {
      const t = k / alto;
      // La curva propia y la del viento crecen hacia la punta: el pie no se mueve.
      x = PIE_X + bx + Math.round((cae + vaiven * 1.7 * Math.min(1, alto / 6)) * t * t);
      y = PIE_Y - k - (fondo ?? 0);
      l.punto(x, y, k <= 1 ? raiz : fondo ? atras : t > 0.72 ? punta : cuerpo);
    }
    puntas.push([x, y]);
  }
  // El pie: dos o tres puntos juntos, para que apoye.
  for (const dx of forma.startsWith('mata') ? [-1, 0, 1] : [-2, -1, 0, 1, 2]) l.punto(PIE_X + dx, PIE_Y, raiz);
  for (const dx of [0, 1, 2]) l.punto(PIE_X + dx, PIE_Y + 1, raiz);
  const altas = puntas.sort((a, b) => a[1] - b[1]);
  if (f.flores) {
    const color = [P.flor, P.hueso, P.florVioleta][tono % 3]!;
    for (const [x, y] of altas.slice(0, f.flores)) { l.punto(x, y - 1, color); l.punto(x - 1, y, color); l.punto(x + 1, y, color); l.punto(x, y, color === P.flor ? P.fuego : P.flor); }
  }
  if (f.espigas) for (const [x, y] of altas.slice(0, f.espigas)) { for (let j = 1; j <= 3; j++) l.punto(x, y + j, P.maderaSombra); l.punto(x, y + 1, P.madera); }
  return l;
}

/** Rayitas de luz sobre el agua: nacen cortas, se estiran y se parten. */
export function onda(i: number, espuma: boolean): Lienzo {
  const l = new Lienzo(ANCHO, ALTO), q = espuma ? P.espuma : P.aguaLuz;
  const filas: [number, number, number][][] = [[[-2, 0, 5]], [[-5, 0, 11], [-2, 2, 5]], [[-8, 0, 6], [2, 0, 6], [-3, 2, 7]]];
  for (const [x, y, an] of filas[i]!) l.rect(PIE_X + x, PIE_Y + y, an, 1, q);
  return l;
}
/** Una bocanada de humo o de polvo, de chica a grande, deshilachada en el borde. */
export function bocanada(i: number, polvo: boolean): Lienzo {
  const l = new Lienzo(ANCHO, ALTO), r = 3 + i * 1.6;
  const [sombra, cuerpo, luz] = polvo ? [P.tierra, P.arena, P.arenaLuz] : [P.piedra, P.piedraLuz, P.hueso];
  const bolas: [number, number, number][] = [[0, 0, r], [-r * 0.8, r * 0.35, r * 0.65], [r * 0.75, r * 0.2, r * 0.7]];
  for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
    let d = 9, arriba = 0;
    for (const [bx, by, br] of bolas) { const dx = x - PIE_X - bx, dy = y - (PIE_Y - 8) - by, q = Math.hypot(dx, dy) / br; if (q < d) { d = q; arriba = (dx + dy) / br; } }
    if (d > 1 || (d > 0.7 && (x + y) % 2 && azar(x, y, 650 + i) < 0.7)) continue;
    // El polvo, además, se va abriendo en grumos a medida que crece.
    if (polvo && i > 0 && (i === 2 ? (x + y) & 1 || azar(x >> 1, y >> 1, 660) < 0.25 : azar(x >> 1, y >> 1, 661) < 0.22)) continue;
    l.punto(x, y, arriba < -0.5 ? luz : arriba > 0.6 ? sombra : cuerpo);
  }
  return l;
}
/** Una hoja que cae, dando vueltas. */
export function hoja(i: number): Lienzo {
  const l = new Lienzo(ANCHO, ALTO), [a, b] = [[P.paja, P.pajaLuz], [P.tejaLuz, P.teja], [P.secoLuz, P.seco], [P.pajaSombra, P.paja]][i % 4]!;
  // De plano, de costado, de canto y volviendo: así se la ve girar.
  const formas: [number, number, number][][] = [
    [[0, 0, a!], [1, 0, b!], [2, 0, a!], [3, 0, a!], [1, -1, b!], [2, -1, b!], [1, 1, a!]],
    [[0, 1, a!], [1, 0, b!], [2, -1, b!], [1, 1, a!], [2, 0, a!], [3, -2, a!]],
    [[1, -1, b!], [1, 0, a!], [1, 1, a!], [2, 0, b!], [2, -1, a!]],
    [[0, -1, a!], [1, -1, b!], [1, 0, b!], [2, 0, a!], [2, 1, a!], [3, 1, a!]],
  ];
  for (const [x, y, q] of formas[i % 4]!) l.punto(PIE_X + x, PIE_Y + y, q);
  return l;
}

/** Todos los cuadros de una estación, con su nombre. */
export function cuadrosVivos(estacion: number): [string, Lienzo][] {
  const r: [string, Lienzo][] = [];
  for (const forma of MATAS) for (let t = 0; t < (forma.startsWith('junco') ? 1 : TONOS.length); t++) for (const v of VAIVENES) r.push([`${forma}-${t}-${v}`, mata(forma, t, v, estacion)]);
  for (let i = 0; i < 3; i++) r.push([`onda-${i}`, onda(i, false)], [`espuma-${i}`, onda(i, true)], [`humo-${i}`, bocanada(i, false)], [`polvo-${i}`, bocanada(i, true)]);
  for (let i = 0; i < 4; i++) r.push([`hoja-${i}`, hoja(i)]);
  return r;
}
