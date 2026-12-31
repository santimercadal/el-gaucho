/** Dibujos de la pieza «sueltos» del epílogo: el rancherío de lata, barro y cuero. Todo apoya abajo, a 2 px del borde. */
import { Lienzo, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import type { Extra } from './extras.ts';
import { palo, parte, pol, tenir, volumen, type Pt } from './objetos.ts';

function hoja(nombre: string, an: number, al: number, fn: (l: Lienzo) => void): Extra {
  return { nombre, dibujar: () => { const l = new Lienzo(an, al); fn(l); return l; } };
}

/** Pared de barro a mano: manchas, grietas y la paja que asoma. */
function barro(t: Lienzo, x0: number, x1: number, y0: number, y1: number, semilla: number): void {
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const n = azar(x >> 1, y >> 1, semilla);
      let q: number = n < 0.14 ? P.tierraSombra : n > 0.88 ? P.tierraLuz : P.tierra;
      if (x > x1 - 8) q = n < 0.2 ? P.tierraHonda : P.tierraSombra;
      if (y >= y1 - 3) q = n < 0.4 ? P.tierraHonda : P.tierraSombra;
      if (y < y0 + 3) q = P.tierraHonda;
      if (azar(x, y, semilla + 1) > 0.975) q = P.pajaSombra;
      t.punto(x, y, q);
    }
}
type Tres = [base: number, luz: number, sombra: number];
const LATA: Tres = [P.piedra, P.piedraLuz, P.piedraSombra];
const OXIDO: Tres = [P.teja, P.tejaLuz, P.tejaSombra];
const PINTADA: Tres = [P.azul, P.aguaHonda, P.lineaSuave];
/** Un pedazo de chapa acanalada: ondas paradas, herrumbre abajo y dos clavos. */
function chapa(l: Lienzo, pts: Pt[], [base, luz, sombra]: Tres, semilla: number, clavos = true): void {
  parte(l, (t) => {
    pol(t, pts, base);
    const bajo = Math.max(...pts.map((p) => p[1]));
    for (let y = 0; y < t.al; y++)
      for (let x = 0; x < t.an; x++) {
        if (t.leer(x, y) !== base) continue;
        const onda = x % 4;
        let q = onda === 0 ? luz : onda === 2 ? sombra : base;
        if (azar(x >> 1, y >> 1, semilla) < (y > bajo - 6 ? 0.45 : 0.07)) q = onda === 2 ? P.tejaSombra : P.teja;
        t.punto(x, y, q);
      }
    if (clavos) for (const [x, y] of pts.slice(0, 2)) t.rect(x + (x < 32 ? 2 : -3), y + 2, 1, 1, P.linea);
  });
}
/** Cuero estirado, con el pelo para afuera. */
function cuero(l: Lienzo, pts: Pt[], semilla: number): void {
  parte(l, (t) => {
    pol(t, pts, P.madera);
    volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 2);
    // Manchas del pelaje, de borde desparejo.
    for (let y = 0; y < t.al; y++) for (let x = 0; x < t.an; x++) if (azar(x >> 2, y >> 2, semilla) < 0.3 && azar(x, y, semilla) < 0.7 && t.leer(x, y) === P.madera) t.punto(x, y, P.maderaSombra);
  });
}
/** Las piedras que sujetan el techo: chatas y de formas distintas. */
const piedra = (l: Lienzo, x: number, y: number): void => parte(l, (t) => {
  pol(t, [[x, y + 4], [x + 1, y + 1], [x + 4, y], [x + 8, y + 2], [x + 8, y + 4]], P.piedraSombra);
  t.rect(x + 2, y + 1, 3, 1, P.piedra);
});

/** Rancho de barro con techo de chapas sujetas con piedras. */
function ranchoChapa(l: Lienzo): void {
  l.sombra(2, 52, 66, 12);
  parte(l, (t) => barro(t, 9, 56, 24, 61, 41));
  // Una chapa que hace de pared donde el barro se cayó.
  chapa(l, [[43, 30], [57, 29], [57, 60], [43, 60]], LATA, 7);
  // La puerta: un cuero corrido
  l.rect(19, 33, 14, 28, P.maderaHonda);
  cuero(l, [[19, 33], [29, 33], [27, 44], [29, 58], [25, 55], [22, 60], [19, 57]], 11);
  parte(l, (t) => { t.rect(17, 30, 18, 3, P.madera); t.rect(17, 30, 18, 1, P.maderaLuz); });
  // Ventanita
  parte(l, (t) => { t.rect(36, 36, 6, 6, P.maderaHonda); t.rect(36, 36, 6, 1, P.maderaSombra); t.rect(38, 36, 1, 6, P.madera); });
  // El techo, a un agua, con chapas de tres obras distintas
  chapa(l, [[5, 17], [27, 13], [25, 27], [3, 29]], LATA, 21);
  chapa(l, [[24, 13], [45, 14], [45, 28], [22, 26]], OXIDO, 22);
  chapa(l, [[43, 15], [61, 18], [63, 31], [42, 27]], LATA, 23);
  chapa(l, [[30, 17], [38, 17], [37, 25], [29, 24]], PINTADA, 24, false);
  for (const [x, y] of [[9, 17], [30, 14], [48, 18]] as Pt[]) piedra(l, x, y);
  // Los palos que asoman
  for (const x of [8, 55]) parte(l, (t) => palo(t, x, 29, 3, 10));
  // Un tacho junto a la pared
  parte(l, (t) => { t.rect(51, 53, 9, 9, P.piedra); t.rect(51, 53, 3, 9, P.piedraLuz); t.rect(57, 53, 3, 9, P.piedraSombra); t.elipse(51, 51, 9, 4, P.aguaHonda); t.rect(51, 57, 9, 1, P.tejaSombra); });
}

/** Rancho de cueros y latas abiertas, con el techo de paja pobre. */
function ranchoCuero(l: Lienzo): void {
  l.sombra(2, 52, 66, 12);
  parte(l, (t) => barro(t, 11, 55, 28, 61, 57));
  cuero(l, [[8, 29], [23, 27], [22, 47], [25, 58], [17, 55], [9, 59], [10, 44]], 31);
  // Latas de aceite abiertas y clavadas una arriba de otra
  chapa(l, [[40, 30], [49, 30], [49, 46], [40, 46]], OXIDO, 33);
  chapa(l, [[48, 33], [57, 33], [57, 49], [48, 49]], LATA, 34);
  chapa(l, [[41, 46], [51, 46], [51, 60], [41, 60]], PINTADA, 35, false);
  chapa(l, [[50, 49], [57, 49], [57, 60], [50, 60]], OXIDO, 36, false);
  l.rect(25, 35, 13, 26, P.maderaHonda);
  l.rect(26, 36, 4, 25, P.linea);
  for (const x of [23, 37]) parte(l, (t) => palo(t, x, 33, 3, 28));
  parte(l, (t) => { t.rect(22, 32, 19, 3, P.madera); t.rect(22, 32, 19, 1, P.maderaLuz); });
  // Techo de paja a dos aguas, ralo y remendado con un cuero
  parte(l, (t) => {
    pol(t, [[20, 9], [46, 10], [63, 30], [3, 31]], P.paja);
    for (let y = 9; y < 32; y++)
      for (let x = 0; x < l.an; x++) {
        const n = azar(x, (y + (x % 3)) >> 2, 61);
        let q: number = n < 0.25 ? P.pajaSombra : n > 0.85 ? P.pajaLuz : P.paja;
        if ((y + Math.floor(azar(x >> 1, 0, 62) * 3)) % 8 === 0) q = P.pajaHonda;
        if (x > 45 + (y - 10) / 3) q = n < 0.4 ? P.pajaHonda : P.pajaSombra;
        tenir(t, x, y, q);
      }
    for (let x = 4; x < 62; x++) if (azar(x, 0, 63) < 0.5) t.rect(x, 31, 1, 1 + Math.floor(azar(x, 1, 63) * 3), P.pajaSombra);
  });
  cuero(l, [[34, 14], [47, 16], [50, 27], [42, 25], [36, 28]], 37);
  parte(l, (t) => { t.linea(18, 9, 47, 10, P.madera, 3); t.linea(18, 9, 47, 9, P.maderaLuz); });
  for (const [x, y] of [[9, 24], [52, 22]] as Pt[]) parte(l, (t) => t.linea(x, y, x + 3, y + 10, P.maderaSombra, 2));
}

/** Dos horquetas, una soga vencida y la ropa remendada. */
function tendal(l: Lienzo): void {
  l.sombra(2, 29, 54, 7);
  for (const x of [4, 49]) parte(l, (t) => { palo(t, x, 8, 3, 26); t.punto(x - 1, 7, P.madera); t.punto(x + 3, 7, P.madera); });
  const soga = (x: number): number => 9 + Math.round(Math.sin(((x - 6) / 44) * Math.PI) * 4);
  for (let x = 6; x <= 50; x++) l.punto(x, soga(x), P.maderaHonda);
  const prenda = (x: number, an: number, al: number, [base, luz, sombra]: Tres, fn?: (t: Lienzo, y: number) => void): void =>
    parte(l, (t) => {
      for (let i = 0; i < an; i++) t.rect(x + i, soga(x + i), 1, al - (i % 5 === 3 ? 1 : 0), i < 2 ? luz : i >= an - 2 || i === an >> 1 ? sombra : base);
      fn?.(t, soga(x + 2));
    });
  prenda(9, 10, 14, [P.calSombra, P.cal, P.calHonda], (t, y) => t.rect(12, y + 8, 4, 3, P.tierraSombra));
  prenda(22, 13, 11, [P.rojo, P.rojoLuz, P.rojoSombra], (t, y) => { t.rect(22, y + 7, 13, 1, P.cal); t.rect(26, y + 2, 4, 3, P.azul); });
  prenda(38, 8, 13, [P.azul, P.agua, P.aguaHonda]);
  for (const x of [11, 17, 24, 32, 39, 44]) l.rect(x, soga(x) - 1, 1, 3, P.maderaLuz);
}

/** Echado con el hocico sobre las patas: se le cuentan las costillas. */
function perroFlaco(l: Lienzo): void {
  l.sombra(2, 14, 30, 6);
  parte(l, (t) => { t.linea(6, 16, 2, 17, P.tierra, 2); t.punto(2, 16, P.tierraSombra); });
  // El lomo con el hueso de la cadera afuera y la panza chupada
  parte(l, (t) => {
    pol(t, [[5, 13], [7, 7], [10, 8], [14, 10], [19, 8], [23, 10], [23, 16], [18, 15], [13, 13], [10, 17], [5, 17]], P.tierra);
    volumen(t, P.tierra, P.tierraLuz, P.tierraSombra, 1);
    for (const x of [15, 18, 21]) t.linea(x, 10, x - 2, 13, P.tierraHonda);
  });
  parte(l, (t) => { t.elipse(5, 11, 8, 7, P.tierra); t.rect(7, 12, 3, 1, P.tierraLuz); t.rect(8, 16, 6, 2, P.tierraSombra); });
  parte(l, (t) => { t.rect(20, 16, 10, 2, P.tierra); t.rect(29, 16, 2, 2, P.hueso); });
  // La cabeza, larga, con una oreja parada y la otra caída
  parte(l, (t) => {
    pol(t, [[21, 9], [27, 9], [28, 12], [33, 13], [33, 16], [23, 16]], P.tierra);
    volumen(t, P.tierra, P.tierraLuz, P.tierraSombra, 1);
    pol(t, [[24, 10], [25, 4], [28, 10]], P.madera);
    pol(t, [[21, 9], [24, 9], [23, 15], [20, 13]], P.madera);
  });
  l.rect(27, 11, 1, 2, P.linea);
  l.rect(32, 13, 2, 2, P.linea);
}

/** Lo que se salvó del desalojo: un barril, un baúl y la pava. */
function trastos(l: Lienzo): void {
  l.sombra(1, 18, 28, 7);
  parte(l, (t) => {
    t.rect(3, 5, 10, 18, P.madera);
    t.rect(2, 9, 12, 10, P.madera);
    t.rect(3, 5, 3, 18, P.maderaLuz);
    t.rect(11, 5, 2, 18, P.maderaSombra);
    for (const y of [8, 19]) t.rect(2, y, 12, 2, P.piedraSombra);
    t.elipse(3, 3, 10, 4, P.maderaHonda);
  });
  parte(l, (t) => {
    t.rect(14, 14, 14, 9, P.maderaSombra);
    t.rect(14, 14, 14, 3, P.madera);
    t.rect(14, 14, 14, 1, P.maderaLuz);
    for (const x of [16, 24]) t.rect(x, 14, 2, 9, P.piedraSombra);
    t.rect(20, 17, 2, 3, P.paja);
  });
  parte(l, (t) => { t.elipse(17, 8, 8, 7, P.piedraSombra); t.rect(19, 7, 4, 1, P.piedra); t.linea(24, 11, 27, 8, P.piedraSombra); t.rect(19, 6, 4, 2, P.piedra); t.rect(18, 4, 6, 1, P.linea); });
}

export const SUELTOS10: Extra[] = [
  hoja('rancho-lata-0', 68, 66, ranchoChapa), hoja('rancho-lata-1', 68, 66, ranchoCuero),
  hoja('tendal-pobre', 58, 37, tendal), hoja('perro-flaco', 36, 21, perroFlaco), hoja('trastos', 30, 26, trastos),
];
