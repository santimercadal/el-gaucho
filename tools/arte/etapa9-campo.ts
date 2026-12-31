/** Lo que se planta en un campamento, un campo de batalla o el camino del Éxodo. Todo mira a la derecha y apoya abajo. */
import { CABALLO_AL, CABALLO_AN, dibujarCaballo } from '../../src/arte/caballo.ts';
import { Lienzo, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import type { Extra } from './extras.ts';
import { palo, parte, pol, tenir, volumen, type Pt } from './objetos.ts';

function hoja(nombre: string, an: number, al: number, fn: (l: Lienzo) => void): Extra {
  return { nombre, dibujar: () => { const l = new Lienzo(an, al); fn(l); return l; } };
}
/** Repinta lo ya opaco según dónde cae. */
function sobre(t: Lienzo, fn: (x: number, y: number) => number | null): void {
  for (let y = 0; y < t.al; y++)
    for (let x = 0; x < t.an; x++) {
      if (t.leer(x, y) >>> 24 !== 255) continue;
      const q = fn(x, y);
      if (q !== null) t.punto(x, y, q);
    }
}
type Tres = [base: number, luz: number, sombra: number];

// ───────────────────────── Carpas ─────────────────────────

/** Los dos palos cruzados que asoman por la cumbrera. */
function cruceta(l: Lienzo, x: number, y: number): void {
  parte(l, (t) => { t.linea(x - 3, y - 4, x + 2, y + 3, P.madera, 2); t.linea(x + 2, y - 4, x - 3, y + 3, P.maderaSombra, 2); });
}
function viento(l: Lienzo, x0: number, y0: number, x1: number, y1: number): void {
  l.linea(x0, y0, x1, y1, P.maderaHonda);
  parte(l, (t) => t.rect(x1 - 1, y1 - 1, 2, 3, P.maderaLuz));
}

/** Carpa a dos aguas: la boca a la izquierda y el faldón que se va a la derecha. */
function carpa(l: Lienzo, faldon: Tres, frente: Tres, paños: (t: Lienzo) => void): void {
  l.sombra(1, 27, 46, 9);
  viento(l, 37, 12, 45, 31);
  parte(l, (t) => {
    pol(t, [[14, 6], [35, 8], [44, 30], [24, 33]], faldon[0]);
    paños(t);
    sobre(t, (_, y) => (y <= 8 ? faldon[1] : y >= 29 ? faldon[2] : null));
    // El bolsón de la tela entre los dos palos.
    for (let y = 10; y < 28; y++) tenir(t, 26 + Math.floor(y / 4), y, faldon[2]);
  });
  parte(l, (t) => {
    pol(t, [[14, 6], [25, 33], [3, 33]], frente[0]);
    sobre(t, (x, y) => (x < 13 - (y - 8) / 4 ? frente[1] : x > 17 + (y - 8) / 6 ? frente[2] : null));
    // La boca: se entra agachado.
    pol(t, [[14, 13], [20, 33], [8, 33]], P.linea);
    pol(t, [[14, 17], [17, 33], [13, 33]], P.maderaHonda);
    pol(t, [[14, 13], [20, 33], [23, 33], [19, 24]], frente[2]); // la solapa corrida
  });
  cruceta(l, 14, 6);
}

/** Cueros de vaca cosidos, cada uno de su pelaje. */
function carpaCueros(l: Lienzo): void {
  const cuero: Tres = [P.tierraSombra, P.tierra, P.tierraHonda];
  carpa(l, cuero, cuero, (t) => {
    sobre(t, (x, y) => {
      const de = azar(Math.floor((x - y / 3) / 9), Math.floor(y / 11), 90);
      return de < 0.3 ? P.madera : de < 0.5 ? P.maderaLuz : null;
    });
    for (let y = 9; y < 32; y += 2) { tenir(t, 22 + Math.floor(y / 3), y, P.maderaHonda); tenir(t, 31 + Math.floor(y / 3), y, P.maderaHonda); }
    for (let x = 19; x < 42; x += 2) tenir(t, x, 19 + ((x >> 1) % 2), P.maderaHonda);
    for (const [x, y] of [[23, 25], [34, 14]] as Pt[]) { t.elipse(x, y, 5, 4, P.cal); }
  });
}
function carpaLona(l: Lienzo): void {
  const lona: Tres = [P.cal, P.hueso, P.calSombra];
  carpa(l, lona, [P.calSombra, P.cal, P.calHonda], (t) => {
    for (let y = 9; y < 32; y++) { tenir(t, 23 + Math.floor(y / 3), y, P.calSombra); tenir(t, 31 + Math.floor(y / 3), y, P.calSombra); }
    sobre(t, (_, y) => (y === 26 ? P.calHonda : null));
    // Un remiendo de otra tela.
    for (let y = 15; y < 20; y++) for (let x = 28; x < 34; x++) tenir(t, x, y, y === 15 || x === 28 ? P.pajaLuz : P.paja);
  });
}

/** La del que manda: paredes, techo a cuatro aguas y el borde colorado. */
function carpaJefe(l: Lienzo): void {
  l.sombra(2, 42, 60, 11);
  viento(l, 9, 24, 3, 45);
  viento(l, 54, 24, 60, 45);
  // Paredes
  parte(l, (t) => {
    t.rect(9, 26, 46, 21, P.cal);
    for (let x = 14; x < 54; x += 8) { t.rect(x, 27, 2, 20, P.calSombra); t.rect(x + 2, 27, 1, 20, P.hueso); }
    t.rect(45, 26, 10, 21, P.calSombra);
    t.rect(9, 44, 46, 3, P.calHonda);
    // La puerta, con las dos solapas recogidas
    pol(t, [[32, 28], [40, 47], [24, 47]], P.maderaHonda);
    pol(t, [[32, 28], [24, 47], [21, 47], [26, 36]], P.hueso);
    pol(t, [[32, 28], [40, 47], [43, 47], [38, 36]], P.calSombra);
    t.rect(25, 37, 3, 2, P.rojo);
    t.rect(36, 37, 3, 2, P.rojoSombra);
  });
  // Techo
  parte(l, (t) => {
    pol(t, [[32, 7], [59, 27], [5, 27]], P.cal);
    sobre(t, (x, y) => {
      const d = (x - 32) / Math.max(1, y - 6);
      return d < -0.75 ? P.hueso : d > 0.75 ? P.calSombra : Math.abs(d) < 0.08 || Math.abs(Math.abs(d) - 0.7) < 0.06 ? P.calSombra : null;
    });
  });
  parte(l, (t) => {
    for (let x = 5; x < 59; x++) {
      const onda = (x - 5) % 6;
      t.rect(x, 26, 1, onda === 0 || onda === 5 ? 2 : onda === 1 || onda === 4 ? 3 : 4, x > 44 ? P.rojoSombra : P.rojo);
    }
    t.rect(5, 26, 40, 1, P.rojoLuz);
  });
  parte(l, (t) => { palo(t, 31, 2, 2, 6); t.rect(30, 1, 4, 2, P.flor); });
}

/** Un poncho tirante entre dos palos y dos estacas, y el recado abajo de almohada. */
function toldito(l: Lienzo): void {
  l.sombra(2, 21, 36, 10);
  // Las puntas de atrás, bajas y estaqueadas.
  viento(l, 9, 12, 2, 23);
  viento(l, 31, 12, 38, 23);
  // La sombra de abajo y lo que se deja ahí.
  l.rect(9, 17, 22, 9, P.maderaHonda);
  parte(l, (t) => { t.elipse(10, 21, 14, 8, P.madera); t.rect(12, 21, 9, 2, P.tierra); t.elipse(22, 22, 9, 7, P.cal); });
  for (const x of [5, 33]) parte(l, (t) => palo(t, x, 17, 2, 13));
  parte(l, (t) => {
    pol(t, [[10, 5], [30, 5], [37, 18], [3, 18]], P.rojo);
    sobre(t, (x, y) => {
      const d = Math.abs(x - 19.5) / (1 + (y - 5) / 13);
      // La boca del poncho al medio y las dos guardas a los costados.
      return d < 1 && y > 7 && y < 14 ? P.linea : d > 5 && d < 7 ? P.cal : d >= 7 && d < 8 ? P.linea : y <= 6 ? P.rojoLuz : y >= 16 ? P.rojoSombra : null;
    });
  });
  for (let x = 4; x < 37; x += 2) l.rect(x, 19, 1, 2, P.cal);
}

// ───────────────────────── Fuego ─────────────────────────

function fogata(v: number): (l: Lienzo) => void {
  return (l) => {
    l.sombra(1, 24, 26, 8);
    l.elipse(5, 24, 18, 8, P.maderaHonda);
    // Las dos horquetas y el asador atravesado, de donde cuelga la pava.
    for (const x of [2, 22]) parte(l, (t) => { palo(t, x, 11, 2, 18); t.punto(x - 1, 10, P.madera); t.punto(x + 2, 10, P.madera); });
    const lenguas: Pt[][] = [
      [[6, 28], [5, 23], [8, 18], [10, 22], [13, 14], [16, 21], [19, 17], [21, 24], [19, 28]],
      [[6, 28], [4, 22], [8, 23], [9, 15], [12, 20], [16, 15], [17, 22], [21, 21], [19, 28]],
      [[6, 28], [6, 19], [9, 22], [12, 17], [15, 20], [18, 13], [18, 22], [21, 25], [19, 28]],
    ];
    parte(l, (t) => { t.linea(5, 29, 20, 25, P.madera, 3); t.linea(5, 25, 20, 29, P.maderaSombra, 3); });
    parte(l, (t) => {
      pol(t, lenguas[v]!, P.fuego);
      pol(t, lenguas[v]!.map(([x, y]) => [13 + Math.round((x - 13) * 0.6), 28 - Math.round((28 - y) * 0.65)] as Pt), P.fuegoLuz);
      t.elipse(10 + v, 23, 6, 5, P.fuegoBlanco);
      t.rect(7, 28, 12, 1, P.brasa);
    }, P.brasa);
    parte(l, (t) => t.rect(2, 9, 22, 2, P.maderaSombra));
    l.linea(13, 11, 13, 12, P.piedraSombra);
    parte(l, (t) => {
      t.elipse(9, 13, 8, 6, P.piedraSombra);
      t.rect(10, 13, 6, 2, P.piedraSombra);
      t.rect(11, 12, 4, 1, P.piedra);
      t.linea(16, 16, 18, 14, P.piedraSombra);
      t.rect(10, 15, 1, 2, P.piedraLuz);
    });
    for (const [x, y] of [[4, 27], [8, 29], [17, 29], [22, 27]] as Pt[]) parte(l, (t) => { t.elipse(x - 2, y - 1, 5, 4, P.piedra); t.rect(x - 1, y - 1, 3, 1, P.piedraLuz); });
    const chispas: Pt[][] = [[[7, 14], [19, 9]], [[20, 13], [6, 8]], [[8, 6], [21, 16]]];
    for (const [x, y] of chispas[v]!) l.punto(x, y, P.fuegoLuz);
  };
}

// ───────────────────────── Cañón y balas ─────────────────────────

/** Rueda de rayos. giro: cuánto avanzó, en radianes. */
function rueda(l: Lienzo, cx: number, cy: number, r: number, giro = 0, rayos = 8): void {
  parte(l, (t) => {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const d = Math.hypot(x, y);
        const a = Math.atan2(y, x) - giro;
        const luz = x + y < -r * 0.3;
        const sombra = x + y > r * 0.3;
        const cerca = Math.abs(Math.sin((a * rayos) / 2)) * d * (2 / rayos) * 4 < 1.6;
        let q = 0;
        if (d <= r + 0.3 && d > r - 1.7) q = sombra ? P.maderaHonda : P.maderaSombra;
        else if (d <= r - 1.7 && d > r - 3.2) q = luz ? P.maderaLuz : sombra ? P.maderaSombra : P.madera;
        else if (d <= r * 0.28 + 0.5) q = d <= 1.3 ? P.piedraSombra : luz ? P.maderaLuz : P.madera;
        else if (d < r - 3 && cerca) q = luz || (!sombra && x < 0) ? P.maderaLuz : P.madera;
        if (q) t.punto(cx + x, cy + y, q);
      }
  });
}

function canon(l: Lienzo, fuego: boolean): void {
  // Disparando, la pieza se va un poco para atrás.
  const d = fuego ? -2 : 0;
  l.sombra(6 + d, 25, 40, 7);
  parte(l, (t) => t.elipse(25 + d, 12, 14, 15, P.maderaHonda)); // la rueda de allá
  // La cureña, con la cola apoyada en el suelo
  parte(l, (t) => {
    pol(t, [[7 + d, 27], [24 + d, 15], [37 + d, 15], [37 + d, 21], [27 + d, 22], [13 + d, 30], [7 + d, 30]], P.madera);
    volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 2);
    for (const x of [15, 24, 33]) sobre(t, (i) => (i === x + d ? P.piedraSombra : null));
  });
  // El tubo de bronce
  parte(l, (t) => {
    pol(t, [[19 + d, 10], [45 + d, 11], [45 + d, 16], [19 + d, 18]], P.pajaSombra);
    t.elipse(16 + d, 11, 6, 6, P.pajaSombra);
    sobre(t, (_, y) => (y <= 11 ? P.pajaLuz : y === 12 ? P.paja : y >= 16 ? P.pajaHonda : null));
    for (const x of [22, 33, 43]) for (let y = 10; y < 19; y++) tenir(t, x + d, y, y <= 11 ? P.paja : P.pajaHonda);
    t.rect(44 + d, 10, 3, 8, P.pajaSombra);
    t.rect(44 + d, 10, 3, 2, P.pajaLuz);
    t.rect(46 + d, 12, 1, 4, P.linea);
  });
  rueda(l, 28 + d, 21, 9);
  if (!fuego) return;
  parte(l, (t) => {
    pol(t, [[45, 14], [51, 9], [53, 12], [59, 6], [57, 12], [63, 13], [56, 15], [61, 21], [53, 17], [51, 20]], P.fuego);
    pol(t, [[45, 14], [52, 11], [53, 13], [59, 13], [53, 15], [52, 18]], P.fuegoLuz);
    t.elipse(45, 11, 8, 6, P.fuegoBlanco);
  }, P.brasa);
  parte(l, (t) => { t.elipse(44, 3, 9, 7, P.cal); t.elipse(50, 1, 7, 6, P.calSombra); }, P.piedraSombra);
}

function balas(l: Lienzo): void {
  l.sombra(1, 9, 16, 5);
  for (const [x, y] of [[1, 8], [6, 8], [11, 8], [3, 4], [9, 4], [6, 1]] as Pt[])
    parte(l, (t) => { t.elipse(x, y, 6, 5, P.piedraSombra); t.rect(x + 1, y + 1, 2, 1, P.piedraLuz); });
}

// ───────────────────────── Carretas y bueyes ─────────────────────────

/** La caja con la carga atada. b: el salto de un barquinazo. */
function cargada(t: Lienzo, b: number): void {
  // Bolsas, un barril y un cuero tirado encima
  parte(t, (p) => {
    p.elipse(10, 17 + b, 17, 18, P.cal);
    p.elipse(21, 21 + b, 14, 14, P.calSombra);
    for (const x of [15, 27]) p.rect(x, 18 + b + (x > 20 ? 4 : 0), 3, 2, P.calHonda);
    sobre(p, (x, y) => (x < 17 && y < 24 ? P.hueso : null));
  });
  parte(t, (p) => {
    p.rect(44, 17 + b, 12, 17, P.madera);
    p.rect(43, 21 + b, 14, 9, P.madera);
    p.rect(45, 17 + b, 3, 17, P.maderaLuz);
    p.rect(53, 17 + b, 3, 17, P.maderaSombra);
    for (const y of [20, 29]) p.rect(43, y + b, 14, 2, P.piedraSombra);
    p.rect(44, 16 + b, 12, 2, P.maderaSombra);
  });
  parte(t, (p) => {
    pol(p, [[22, 17 + b], [28, 12 + b], [42, 14 + b], [45, 33 + b], [25, 33 + b]], P.tierraSombra);
    volumen(p, P.tierraSombra, P.tierra, P.tierraHonda, 2);
    p.elipse(31, 19 + b, 8, 7, P.cal);
    p.linea(24, 26 + b, 43, 19 + b, P.paja);
  });
}
function caja(t: Lienzo, b: number): void {
  parte(t, (p) => {
    p.rect(3, 33 + b, 60, 8, P.madera);
    p.rect(3, 33 + b, 60, 2, P.maderaLuz);
    p.rect(3, 39 + b, 60, 2, P.maderaSombra);
    for (let x = 10; x < 62; x += 10) p.rect(x, 35 + b, 1, 6, P.maderaSombra);
  });
  for (const x of [4, 23, 42, 60]) parte(t, (p) => palo(p, x, 25 + b, 2, 12));
}
function pertigo(t: Lienzo, y: number): void {
  parte(t, (p) => { pol(p, [[60, 36], [77, 43], [77, 46], [60, 40]], P.madera); volumen(p, P.madera, P.maderaLuz, P.maderaSombra, 1); });
  parte(t, (p) => { palo(p, 74, y, 4, 10); p.rect(73, y, 6, 3, P.maderaLuz); });
}
function carreta(v: number): (l: Lienzo) => void {
  return (l) => {
    l.sombra(2, 43, 72, 12);
    parte(l, (t) => t.elipse(35, 31, 22, 23, P.maderaHonda));
    pertigo(l, 39 + v);
    cargada(l, -v);
    caja(l, -v);
    rueda(l, 28, 37, 16, v * (Math.PI / 12), 12);
  };
}
function carretaRota(l: Lienzo): void {
  l.sombra(2, 43, 74, 12);
  // Sin la rueda de acá, la caja queda clavada de punta.
  pertigo(l, 36);
  const t = new Lienzo(l.an, l.al);
  cargada(t, 0);
  caja(t, 0);
  // Se inclina de a columnas enteras, sin rotar.
  for (let x = 0; x < l.an; x++) {
    const baja = Math.max(0, Math.round((60 - x) / 6));
    for (let y = l.al - 1; y >= 0; y--) if (t.leer(x, y)) l.punto(x, y + baja - 1, t.leer(x, y));
  }
  parte(l, (p) => p.elipse(33, 45, 9, 7, P.maderaSombra)); // la maza pelada
  // La rueda, tirada en el pasto
  parte(l, (p) => {
    p.elipse(36, 43, 34, 12, P.maderaSombra);
    p.elipse(39, 45, 28, 8, P.maderaLuz);
    p.elipse(41, 46, 24, 6, P.maderaHonda);
    for (const [x, y] of [[53, 45], [41, 48], [65, 48], [53, 52], [44, 46], [62, 51]] as Pt[]) p.linea(53, 49, x, y, P.madera, 2);
    p.elipse(50, 47, 7, 4, P.maderaLuz);
  });
  // Lo que se cayó
  parte(l, (p) => { p.elipse(2, 44, 12, 10, P.cal); p.rect(6, 45, 3, 2, P.calHonda); });
}

/** paso: 0 quieto, 1 y 2 los dos del andar. Mira a la derecha, con el yugo puesto. */
function buey(paso: number): (l: Lienzo) => void {
  return (l) => {
    l.sombra(3, 27, 38, 6);
    const d = paso === 1 ? 2 : paso === 2 ? -2 : 0;
    const pata = (x: number, baja: number, color: number, sube: boolean): void =>
      parte(l, (t) => { t.linea(x, 19, x + baja, sube ? 27 : 29, color, 3); t.rect(x + baja, sube ? 27 : 29, 3, 2, P.maderaHonda); });
    pata(12, d, P.maderaSombra, d > 0);
    pata(27, -d, P.maderaSombra, d < 0);
    const c = paso === 0 ? 0 : 1;
    parte(l, (t) => { t.linea(5, 11, 3, 15, P.madera, 2); t.linea(3, 15, 3 - c, 23, P.maderaSombra); t.rect(2 - c, 23, 2, 4, P.maderaHonda); });
    // El corpachón, con el morrillo arriba de las paletas
    parte(l, (t) => {
      pol(t, [[4, 12], [7, 9], [18, 10], [24, 7], [30, 8], [34, 12], [33, 19], [28, 23], [18, 22], [9, 22], [4, 19]], P.madera);
      volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 3);
      for (const [x, y, an, al] of [[7, 16, 8, 6], [18, 9, 7, 5], [22, 18, 6, 5]] as const)
        for (let j = 0; j < al; j++) for (let i = 0; i < an; i++)
          if (((i + 0.5) / an - 0.5) ** 2 + ((j + 0.5) / al - 0.5) ** 2 < 0.2 + azar(i >> 1, j >> 1, x) * 0.08) tenir(t, x + i, y + j, j > al / 2 ? P.calSombra : P.cal);
      t.linea(10, 14, 12, 17, P.maderaSombra);
    });
    pata(8, -d, P.madera, d < 0);
    pata(24, d, P.madera, d > 0);
    // Cabeza gacha de tirar, y las guampas largas
    parte(l, (t) => {
      t.linea(34, 10, 33, 6, P.calSombra, 2);
      t.linea(33, 6, 31, 3, P.cal);
      pol(t, [[29, 11], [34, 9], [39, 11], [42, 18], [42, 22], [37, 23], [35, 19], [30, 17]], P.maderaSombra);
      volumen(t, P.maderaSombra, P.madera, P.maderaHonda, 1);
      pol(t, [[37, 19], [42, 19], [42, 22], [37, 23]], P.rosado);
      t.punto(40, 20, P.linea);
      t.linea(37, 10, 40, 7, P.hueso, 2);
      t.linea(40, 7, 43, 3, P.hueso);
    });
    l.rect(37, 14, 2, 2, P.linea);
    l.punto(37, 14, P.hueso);
    parte(l, (t) => { pol(t, [[26, 6], [36, 9], [36, 12], [26, 9]], P.tierra); t.linea(26, 6, 36, 9, P.tierraLuz); });
    l.linea(32, 11, 31, 17, P.tierraHonda);
  };
}

// ───────────────────────── Cosas del campamento ─────────────────────────

/** Tres fusiles parados que se sostienen entre sí. */
function pabellon(l: Lienzo): void {
  l.sombra(2, 26, 22, 6);
  const fusil = (x0: number, pie: number, x1: number, arriba: number): void =>
    parte(l, (t) => {
      const en = (k: number): Pt => [Math.round(x0 + (x1 - x0) * k), Math.round(pie + (arriba - pie) * k)];
      for (let i = 0; i <= 40; i++) {
        const k = i / 40;
        const [x, y] = en(k);
        if (k < 0.25) t.rect(x - 1, y, 3, 1, P.maderaSombra);
        else if (k < 0.62) t.rect(x, y, 2, 1, P.madera);
        else if (k < 0.85) t.rect(x, y, 2, 1, P.piedraSombra);
        else t.punto(x, y, P.piedraLuz);
      }
    });
  fusil(13, 26, 13, 1);
  fusil(3, 29, 17, 4);
  fusil(20, 29, 8, 4);
  parte(l, (t) => t.rect(10, 9, 6, 2, P.tierra));
}

/** El poste del ejercicio: un brazo con el aro colgando. */
function posteLanza(l: Lienzo): void {
  l.sombra(1, 37, 16, 6);
  parte(l, (t) => { palo(t, 4, 6, 4, 34); for (let y = 11; y < 36; y += 8) t.rect(5, y, 2, 3, P.maderaSombra); });
  parte(l, (t) => { t.rect(6, 7, 13, 2, P.madera); t.rect(6, 7, 13, 1, P.maderaLuz); t.linea(7, 14, 12, 9, P.maderaSombra, 2); });
  l.rect(16, 9, 1, 5, P.tierraSombra);
  parte(l, (t) => {
    t.elipse(13, 14, 7, 7, P.flor);
    for (let y = 16; y < 19; y++) for (let x = 15; x < 18; x++) t.punto(x, y, 0);
    t.punto(14, 15, P.hueso);
  });
  parte(l, (t) => t.rect(2, 38, 8, 2, P.tierraHonda));
}

/** Un caído bajo su poncho: se le ven las botas, y el sombrero queda encima. */
function tapado(l: Lienzo): void {
  l.sombra(1, 9, 36, 7);
  parte(l, (t) => { t.rect(28, 8, 5, 5, P.maderaSombra); t.rect(31, 5, 3, 7, P.madera); t.rect(31, 5, 2, 2, P.maderaLuz); });
  parte(l, (t) => {
    pol(t, [[2, 14], [3, 9], [7, 6], [12, 8], [17, 5], [23, 8], [30, 7], [31, 14]], P.azul);
    sobre(t, (x, y) => {
      const k = x + (y >> 2);
      return k === 10 || k === 11 || k === 24 || k === 25 ? P.calSombra : y >= 12 ? P.linea : y <= 7 ? P.aguaHonda : null;
    });
    t.linea(14, 9, 13, 13, P.linea);
    t.linea(21, 9, 23, 13, P.linea);
  });
  parte(l, (t) => { t.elipse(9, 4, 11, 5, P.madera); t.elipse(11, 2, 7, 5, P.madera); t.rect(12, 2, 4, 1, P.maderaLuz); t.rect(11, 5, 7, 1, P.linea); });
}

/** El palenque de sogas donde se ata la caballada. */
function caballada(l: Lienzo): void {
  l.sombra(2, 23, 68, 7);
  for (const x of [4, 34, 64]) parte(l, (t) => { palo(t, x, 7, 4, 20); t.rect(x + 1, 5, 2, 3, P.maderaLuz); });
  const soga = (x0: number, x1: number, y: number, color: number): void => {
    for (let x = x0; x <= x1; x++) {
      const k = (x - x0) / (x1 - x0);
      const yy = y + Math.round(Math.sin(k * Math.PI) * 4);
      l.punto(x, yy, color);
      l.punto(x, yy + 1, P.maderaHonda);
    }
  };
  for (const [a, b] of [[7, 34], [37, 64]] as const) { soga(a, b, 9, P.paja); soga(a, b, 16, P.pajaSombra); }
  // Cabestros colgando
  for (const [x, y] of [[13, 13], [25, 13], [47, 13], [57, 12]] as Pt[]) {
    l.linea(x, y, x, y + 7, P.tierraSombra);
    l.linea(x + 3, y, x + 3, y + 5, P.tierraHonda);
    l.linea(x, y + 7, x + 3, y + 5, P.tierraSombra);
  }
  for (const x of [17, 21, 52]) parte(l, (t) => { t.elipse(x, 23, 9, 5, P.seco); t.linea(x + 2, 24, x + 6, 23, P.secoLuz); });
}

function mesaCampana(l: Lienzo): void {
  l.sombra(2, 20, 28, 7);
  for (const x of [5, 23]) parte(l, (t) => palo(t, x, 14, 3, 11));
  parte(l, (t) => t.linea(7, 22, 24, 16, P.maderaSombra, 2));
  parte(l, (t) => {
    t.rect(2, 11, 28, 5, P.madera);
    t.rect(2, 11, 28, 2, P.maderaLuz);
    t.rect(2, 15, 28, 1, P.maderaSombra);
  });
  // El plano desplegado, los partes, el tintero con la pluma y la vela
  parte(l, (t) => { pol(t, [[5, 9], [17, 9], [18, 14], [4, 14]], P.papel); t.linea(7, 12, 14, 10, P.tintaAzul); t.punto(9, 10, P.rojo); t.punto(14, 12, P.tinta); }, P.papelHondo);
  parte(l, (t) => { t.rect(19, 10, 5, 3, P.papelLuz); t.rect(20, 11, 3, 1, P.tintaSuave); }, P.papelHondo);
  parte(l, (t) => { t.rect(24, 8, 3, 4, P.linea); t.rect(24, 8, 1, 2, P.azul); });
  parte(l, (t) => { t.linea(26, 7, 29, 2, P.hueso); t.linea(27, 5, 29, 4, P.cal); });
  parte(l, (t) => { t.rect(2, 6, 2, 5, P.cal); t.rect(1, 11, 4, 1, P.pajaSombra); });
  l.rect(2, 3, 2, 3, P.fuegoLuz);
  l.punto(2, 4, P.fuegoBlanco);
}

// ───────────────────────── Lanchones ─────────────────────────

function lanchon(remo: boolean): (l: Lienzo) => void {
  return (l) => {
    // El agua contra el casco
    l.rect(8, 37, 76, 2, P.aguaLuz);
    l.rect(14, 39, 62, 1, P.aguaHonda);
    // La borda de allá y el fondo con sus bancos
    parte(l, (t) => {
      pol(t, [[5, 19], [22, 15], [74, 15], [92, 17], [84, 27], [12, 27]], P.maderaHonda);
      t.linea(5, 19, 22, 15, P.madera, 2);
      t.rect(22, 15, 52, 2, P.madera);
      t.linea(74, 15, 92, 17, P.madera, 2);
      for (const x of [20, 36, 52, 68]) { t.rect(x, 19, 6, 4, P.maderaLuz); t.rect(x, 22, 6, 2, P.maderaSombra); }
      for (let x = 14; x < 82; x += 8) t.rect(x, 24, 2, 3, P.maderaSombra);
    });
    if (remo) for (const x of [28, 48, 66]) parte(l, (t) => t.linea(x, 16, x - 6, 9, P.madera, 2)); // los de allá
    // El casco
    parte(l, (t) => {
      pol(t, [[3, 18], [14, 23], [80, 23], [93, 15], [88, 30], [78, 37], [18, 37], [8, 30]], P.madera);
      sobre(t, (_, y) => (y >= 33 ? P.maderaHonda : y === 28 || y === 32 ? P.maderaSombra : y === 29 ? P.maderaLuz : null));
      t.linea(3, 18, 14, 23, P.maderaLuz, 2);
      t.rect(14, 23, 66, 2, P.maderaLuz);
      t.linea(80, 23, 93, 15, P.maderaLuz, 2);
      t.rect(14, 25, 66, 1, P.maderaHonda);
      for (const x of [26, 46, 66]) t.rect(x, 20, 2, 3, P.maderaSombra);
    });
    for (const x of [28, 48, 66]) {
      if (remo) {
        parte(l, (t) => t.linea(x, 21, x - 12, 36, P.maderaLuz, 2));
        parte(l, (t) => pol(t, [[x - 13, 34], [x - 9, 36], [x - 16, 42], [x - 18, 40]], P.madera));
        l.rect(x - 22, 41, 12, 1, P.espuma);
      } else parte(l, (t) => { t.rect(x - 14, 20, 18, 2, P.maderaLuz); t.rect(x - 17, 19, 5, 4, P.madera); }); // los remos adentro
    }
    for (const x of [8, 30, 55, 78]) l.rect(x, 37, 8, 1, P.espuma);
  };
}

// ───────────────────────── Humo de pólvora ─────────────────────────

/** Cuatro momentos: el golpe apretado, el que se infla, el que se abre y los jirones. */
function humo(v: number): (l: Lienzo) => void {
  const bolas: [number, number, number][][] = [
    [[16, 20, 11], [12, 21, 8], [21, 21, 8]],
    [[16, 18, 14], [9, 20, 11], [23, 19, 11], [18, 13, 9]],
    [[14, 14, 13], [8, 18, 9], [24, 16, 11], [20, 9, 10], [27, 10, 6]],
    [[10, 12, 8], [22, 8, 9], [26, 18, 5], [6, 20, 4], [17, 15, 5]],
  ];
  return (l) => {
    const t = new Lienzo(l.an, l.al);
    for (const [x, y, r] of bolas[v]!) t.elipse(x - (r >> 1), y - (r >> 1), r, r, P.calSombra);
    for (const [x, y, r] of bolas[v]!) t.elipse(x - (r >> 1), y - (r >> 1), r - 3, r - 3, v === 3 ? P.calSombra : P.cal);
    if (v < 2) for (const [x, y, r] of bolas[v]!) t.elipse(x - (r >> 1) + 1, y - (r >> 1) + 1, r >> 1, r >> 1, P.hueso);
    // Se deshace: el último pierde puntos.
    if (v === 3) sobre(t, (x, y) => ((x + y) % 3 === 0 && azar(x >> 1, y >> 1, 77) < 0.7 ? 0 : null));
    if (v < 3) t.contorno(v === 2 ? P.piedraLuz : P.piedra);
    l.pegar(t, 0, 0);
  };
}

// ───────────────────────── Banderas ─────────────────────────

const PAÑO_AN = 19;
const PAÑO_AL = 14;
/** El color de cada punto del paño: u de la driza hacia afuera, v de arriba abajo. */
const BANDERAS: Record<string, (u: number, v: number) => number> = {
  // Tres franjas y la diagonal colorada de Artigas.
  artiguista: (u, v) => (Math.abs(v - u * 0.74) < 2.1 ? P.rojo : v < 5 || v > 8 ? P.azul : P.hueso),
  // La cruz de Borgoña, la del rey.
  realista: (u, v) => (Math.abs(v - u * 0.72) < 1.5 || Math.abs(13 - v - u * 0.72) < 1.5 ? P.rojo : P.hueso),
  porteno: (_u, v) => (v < 5 || v > 8 ? P.aguaLuz : P.hueso),
  // Blanca, con la esfera azul y el escudo.
  portugues: (u, v) => {
    const d = Math.hypot(u - 9, (v - 6.5) * 1.1);
    return d < 2.2 ? (Math.abs(u - 9) < 1.2 ? P.rojo : P.hueso) : d < 4.6 ? P.azul : d < 5.6 ? P.flor : P.hueso;
  },
  imperio: (u, v) => {
    const d = Math.abs(u - 9) / 8.5 + Math.abs(v - 6.5) / 6;
    return d > 1 ? P.hojaSombra : Math.hypot(u - 9, v - 6.5) < 2.6 ? P.azul : P.flor;
  },
  ingles: (u, v) => {
    const x = Math.abs(u - 9);
    const y = Math.abs(v - 6.5);
    if (x < 1.5 || y < 1.5) return P.rojo;
    if (x < 3 || y < 3) return P.hueso;
    const diag = Math.abs(y - x * 0.7);
    return diag < 0.8 ? P.rojo : diag < 2 ? P.hueso : P.azul;
  },
};
export const IDS_BANDERA = Object.keys(BANDERAS);

function bandera(de: string, paso: number): (l: Lienzo) => void {
  return (l) => {
    l.sombra(14, 47, 14, 5);
    parte(l, (t) => { palo(t, 20, 5, 2, 45); });
    parte(l, (t) => { pol(t, [[19, 5], [20, 2], [21, 1], [22, 2], [23, 5]], P.piedraLuz); t.rect(19, 5, 4, 2, P.flor); });
    parte(l, (t) => {
      for (let u = 0; u < PAÑO_AN; u++) {
        // La onda corre hacia afuera y crece lejos de la driza.
        const onda = Math.sin(u / 2.6 - (paso * Math.PI * 2) / 3);
        const sube = Math.round(onda * Math.min(1.7, u / 5));
        const pliegue = Math.cos(u / 2.6 - (paso * Math.PI * 2) / 3);
        for (let v = 0; v < PAÑO_AL; v++) {
          let q = BANDERAS[de]!(u, v);
          if (u > 2 && pliegue < -0.55) q = apagar(q);
          t.punto(22 + u, 8 + v + sube, q);
        }
      }
    });
  };
}
/** El mismo color, en el pliegue. */
function apagar(q: number): number {
  const SOMBRAS = new Map<number, number>([[P.rojo, P.rojoSombra], [P.hueso, P.calSombra], [P.azul, P.marHondo], [P.aguaLuz, P.agua], [P.flor, P.paja], [P.hojaSombra, P.hojaHonda]]);
  return SOMBRAS.get(q) ?? q;
}

// ───────────────────────── Lo que se ve arriba de la cabeza ─────────────────────────

function signo(filas: string[]): (l: Lienzo) => void {
  const col: Record<string, number> = { A: P.aguaLuz, a: P.agua, H: P.hueso, F: P.flor, f: P.paja, S: P.tierra, s: P.tierraSombra };
  return (l) => {
    filas.forEach((f, y) => [...f].forEach((k, x) => { if (k !== '.') l.punto(x, y, col[k]!); }));
    l.contorno(P.linea);
  };
}

const MOTIVOS = (prefijo: string, n: number, an: number, al: number, fn: (v: number) => (l: Lienzo) => void): Extra[] =>
  Array.from({ length: n }, (_, v) => hoja(`${prefijo}-${v}`, an, al, fn(v)));

export const CAMPO9: Extra[] = [
  hoja('carpa-0', 48, 36, carpaCueros),
  hoja('carpa-1', 48, 36, carpaLona),
  hoja('carpa-jefe', 64, 50, carpaJefe),
  hoja('toldito', 40, 32, toldito),
  ...MOTIVOS('fogata', 3, 26, 33, fogata),
  hoja('canon', 64, 33, (l) => canon(l, false)),
  hoja('canon-fuego', 64, 33, (l) => canon(l, true)),
  hoja('balas', 18, 15, balas),
  // 'carreta-0' y 'carreta-1' ya son las del camino: estas van con su nombre, y Campana.ts las cambia.
  ...MOTIVOS('carreta-campana', 2, 80, 56, carreta),
  hoja('carreta-rota', 80, 56, carretaRota),
  ...MOTIVOS('buey', 3, 46, 33, buey),
  hoja('pabellon', 26, 32, pabellon),
  hoja('poste-lanza', 22, 43, posteLanza),
  hoja('tapado', 38, 16, tapado),
  hoja('lanchon', 96, 44, lanchon(false)),
  hoja('lanchon-remo', 96, 44, lanchon(true)),
  ...MOTIVOS('humo', 4, 34, 28, humo),
  ...IDS_BANDERA.flatMap((de) => MOTIVOS(`bandera-${de}`, 3, 42, 52, (v) => bandera(de, v))),
  hoja('caballada', 72, 30, caballada),
  // Los que están en las sogas, sin nadie arriba: los mismos caballos del juego.
  ...([[1, 'quieto'], [4, 'pasta'], [6, 'quieto'], [8, 'pasta']] as const).map(([pelaje, marcha], i) => hoja(`flete-${i}`, CABALLO_AN, CABALLO_AL, (l) => l.pegar(dibujarCaballo(pelaje, 'costado', marcha, 'pelo'), 0, 0))),
  hoja('mesa-campana', 32, 27, mesaCampana),
  hoja('signo-pide', 11, 13, signo(['...........', '.....A.....', '.....A.....', '....AAA....', '....AAa....', '...AAAAa...', '..AHAAAAa..', '..AHAAAaa..', '..AAAAAaa..', '...AAAaa...', '....aaa....', '...........', '...........'])),
  hoja('signo-manda', 13, 13, signo(['.............', '......F......', '......F......', '.....FFf.....', '.FFFFFFFffff.', '..FFFFFFFff..', '...FFFFFff...', '....FFFff....', '...FFf.fff...', '...Ff...ff...', '..F.......f..', '.............', '.............'])),
  hoja('signo-rinde', 15, 14, signo(['...............', '.S.S.......s.s.', '.S.S.S...s.s.s.', '.SSSSS...sssss.', '.SSSSS...sssss.', 'SSSSSS...ssssss', '.SSSSS...sssss.', '..SSS.....sss..', '..HHH.....HHH..', '..HHH.....HHH..', '...............', '...............', '...............', '...............'])),
];
