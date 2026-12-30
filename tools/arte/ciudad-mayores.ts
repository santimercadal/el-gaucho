/** La Matriz y el Cabildo, antes y después de las obras. */
import { Lienzo, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { palo, parte, pol, tenir, type Pt } from './objetos.ts';
import { arco, campana, cornisa, cruz, portada, reja, sobre } from './pais.ts';
import { REVOQUES, azoteaDe, balcon, escudo, moldura, pared, puertaVentana, tejado, zaguan } from './ciudad-piezas.ts';

/** Ladrillo a la vista, con juntas de cal. */
function ladrillo(t: Lienzo): void {
  sobre(t, (x, y) => {
    const fila = Math.floor(y / 4);
    const s = (x + (fila & 1) * 4) % 8;
    let q: number = azar(Math.floor((x + (fila & 1) * 4) / 8), fila, 341) < 0.22 ? P.tejaSombra : azar(x >> 3, fila, 342) < 0.15 ? P.tejaLuz : P.teja;
    if (y % 4 === 3 || s === 7) q = P.tierra;
    t.punto(x, y, q);
  });
}

/** Ventana de medio punto con vidrios. */
function vitral(l: Lienzo, x: number, y: number, an: number, al: number): void {
  parte(l, (t) => arco(t, x - 2, y - 2, an + 4, al + 4, P.piedraLuz));
  parte(l, (t) => { arco(t, x, y, an, al, P.aguaHonda); t.rect(x + (an >> 1) - 1, y, 2, al, P.piedra); t.rect(x, y + (an >> 1), an, 1, P.piedra); t.linea(x + 1, y + 5, x + 2, y + 3, P.aguaLuz); });
}

function pilastra(l: Lienzo, x: number, y: number, al: number, an = 6): void {
  parte(l, (t) => {
    t.rect(x, y, an, al, P.cal);
    t.rect(x, y, 2, al, P.hueso);
    t.rect(x + an - 2, y, 2, al, P.calSombra);
    t.rect(x - 1, y, an + 2, 3, P.piedraLuz);
    t.rect(x - 1, y + al - 7, an + 2, 7, P.piedra);
    t.rect(x - 1, y + al - 7, an + 2, 1, P.piedraLuz);
  });
}

/** La iglesia vieja: de ladrillo, baja, con una torrecita y la sacristía al costado. */
function vieja(l: Lienzo): void {
  l.sombra(12, 162, 156, 14);
  // Sacristía
  azoteaDe(l, 126, 164, 114, 134, REVOQUES.cal, 2);
  parte(l, (t) => pared(t, 126, 134, 164, 174, REVOQUES.cal, 4));
  zaguan(l, 140, 173, 12, 24, false);
  // La torre, baja
  parte(l, (t) => { t.rect(20, 80, 30, 94, P.teja); ladrillo(t); t.rect(45, 80, 5, 94, P.tejaSombra); t.rect(20, 167, 30, 7, P.piedra); });
  parte(l, (t) => arco(t, 28, 86, 14, 22, P.maderaHonda));
  parte(l, (t) => campana(t, 32, 91));
  cornisa(l, 18, 52, 112);
  parte(l, (t) => { pol(t, [[17, 81], [35, 62], [53, 81]], P.teja); pol(t, [[35, 62], [53, 81], [35, 81]], P.tejaSombra); t.linea(19, 79, 34, 63, P.tejaLuz); t.rect(17, 79, 36, 3, P.tejaSombra); });
  cruz(l, 35, 50, 13);
  reja(l, 31, 128, 8, 10);
  // La nave
  tejado(l, 46, 134, 72, 100, 20);
  parte(l, (t) => { pol(t, [[50, 100], [90, 74], [130, 100], [130, 174], [50, 174]], P.teja); ladrillo(t); t.rect(124, 100, 6, 74, P.tejaSombra); t.rect(50, 167, 80, 7, P.piedra); t.rect(50, 167, 80, 1, P.piedraLuz); });
  for (const lado of [false, true]) parte(l, (t) => {
    pol(t, lado ? [[90, 68], [134, 98], [131, 102], [90, 75]] : [[90, 68], [46, 98], [49, 102], [90, 75]], lado ? P.tejaSombra : P.teja);
    if (!lado) t.linea(89, 69, 48, 97, P.tejaLuz);
  });
  cruz(l, 90, 55, 13);
  parte(l, (t) => { t.elipse(82, 88, 16, 16, P.cal); });
  parte(l, (t) => { t.elipse(85, 91, 10, 10, P.aguaHonda); t.rect(89, 91, 2, 10, P.piedra); t.rect(85, 95, 10, 2, P.piedra); t.punto(87, 93, P.aguaLuz); });
  cornisa(l, 50, 130, 114);
  portada(l, 78, 134, 24, 37);
  for (const x of [58, 114]) reja(l, x, 137, 8, 13);
  for (const x of [52, 122]) pilastra(l, x, 118, 56);
}

/** Una de las dos torres de la Matriz nueva; 'x' es su borde izquierdo (ancho 36). */
function torre(l: Lienzo, x: number): void {
  parte(l, (t) => pared(t, x, 70, x + 36, 174, REVOQUES.cal, x));
  cornisa(l, x - 2, x + 38, 68);
  // Campanario
  parte(l, (t) => { t.rect(x + 4, 38, 28, 30, P.cal); t.rect(x + 4, 38, 2, 30, P.hueso); t.rect(x + 27, 38, 5, 30, P.calSombra); arco(t, x + 11, 43, 14, 23, P.maderaHonda); t.rect(x + 7, 41, 2, 27, P.piedraLuz); t.rect(x + 27, 41, 2, 27, P.piedra); });
  parte(l, (t) => campana(t, x + 15, 49));
  cornisa(l, x + 2, x + 34, 35);
  for (const i of [x + 3, x + 30]) parte(l, (t) => { t.rect(i, 29, 3, 6, P.piedraLuz); t.elipse(i - 1, 25, 5, 5, P.piedraLuz); });
  // Cúpula de azulejos
  parte(l, (t) => {
    t.elipse(x + 7, 17, 22, 34, P.agua);
    t.rect(x, 35, 36, 20, 0);
    sobre(t, (i, j) => {
      const u = i - x - 18;
      let q: number = u < -5 ? P.aguaLuz : u > 4 ? P.azul : P.agua;
      if (u === 0 || Math.abs(u) === 6) q = P.hueso;
      if (j % 5 === 0) q = u > 4 ? P.marHondo : P.aguaHonda;
      t.punto(i, j, q);
    });
  });
  parte(l, (t) => { t.rect(x + 15, 12, 6, 5, P.cal); t.rect(x + 19, 12, 2, 5, P.calSombra); t.rect(x + 14, 11, 8, 2, P.piedraLuz); });
  cruz(l, x + 18, 2, 9);
  // Reloj en la izquierda y óculo en la derecha, más rejas
  parte(l, (t) => t.elipse(x + 11, 79, 14, 14, P.piedraLuz));
  parte(l, (t) => {
    t.elipse(x + 13, 81, 10, 10, x < 80 ? P.hueso : P.aguaHonda);
    if (x < 80) { t.rect(x + 17, 82, 1, 4, P.linea); t.rect(x + 17, 85, 4, 1, P.linea); }
    else { t.rect(x + 17, 81, 2, 10, P.piedra); t.rect(x + 13, 85, 10, 2, P.piedra); }
  });
  cornisa(l, x - 1, x + 37, 102);
  vitral(l, x + 13, 112, 10, 20);
  reja(l, x + 13, 147, 10, 13);
}

/** La Matriz nueva: dos torres, frontón y la cúpula del crucero detrás. */
function nueva(l: Lienzo): void {
  l.sombra(1, 162, 174, 14);
  // Cúpula con su tambor y linterna
  parte(l, (t) => { t.rect(68, 56, 40, 20, P.cal); t.rect(68, 56, 3, 20, P.hueso); t.rect(101, 56, 7, 20, P.calSombra); for (const x of [74, 85, 96]) arco(t, x, 60, 6, 10, P.maderaHonda); });
  cornisa(l, 66, 110, 53);
  parte(l, (t) => {
    t.elipse(68, 29, 40, 48, P.teja);
    t.rect(60, 53, 56, 24, 0);
    sobre(t, (x, y) => {
      const u = (x + 0.5 - 88) / Math.sqrt(Math.max(0.05, 1 - ((y - 53) / 24) ** 2));
      let q: number = u < -7 ? P.aguaLuz : u > 7 ? P.azul : P.agua;
      if (Math.abs(u) < 1.2 || Math.abs(Math.abs(u) - 8) < 1.1 || Math.abs(Math.abs(u) - 15) < 1.1) q = u > 7 ? P.calSombra : P.hueso;
      if (y % 6 === 4 && q !== P.hueso && q !== P.calSombra) q = u > 7 ? P.marHondo : P.aguaHonda;
      t.punto(x, y, q);
    });
  });
  parte(l, (t) => { t.rect(83, 22, 10, 9, P.cal); t.rect(90, 22, 3, 9, P.calSombra); t.rect(86, 24, 3, 6, P.maderaHonda); });
  parte(l, (t) => { t.elipse(82, 17, 12, 10, P.paja); t.rect(80, 23, 16, 6, 0); tenir(t, 85, 19, P.pajaLuz); tenir(t, 86, 19, P.pajaLuz); });
  cruz(l, 88, 8, 10);
  // Cuerpo central
  parte(l, (t) => pared(t, 40, 76, 136, 174, REVOQUES.cal, 2));
  parte(l, (t) => {
    pol(t, [[46, 76], [88, 54], [130, 76]], P.cal);
    pol(t, [[88, 54], [130, 76], [120, 76], [88, 60]], P.calSombra);
    t.linea(48, 74, 87, 55, P.hueso);
  });
  parte(l, (t) => { t.elipse(81, 61, 14, 13, P.piedraLuz); });
  parte(l, (t) => { t.elipse(84, 64, 8, 7, P.aguaHonda); t.punto(86, 65, P.aguaLuz); });
  cruz(l, 88, 43, 12);
  for (const x of [46, 126]) parte(l, (t) => { t.rect(x, 68, 4, 8, P.piedraLuz); t.elipse(x - 1, 63, 6, 6, P.piedraLuz); });
  cornisa(l, 40, 136, 76);
  cornisa(l, 40, 136, 116);
  for (const x of [58, 84, 110]) vitral(l, x, 89, 8, 20);
  for (const x of [44, 70, 100, 126]) { pilastra(l, x, 82, 34); pilastra(l, x, 121, 53); }
  portada(l, 76, 130, 24, 40);
  parte(l, (t) => { pol(t, [[72, 126], [88, 119], [104, 126]], P.piedraLuz); t.rect(72, 125, 32, 2, P.piedra); });
  portada(l, 54, 142, 12, 28);
  portada(l, 110, 142, 12, 28);
  torre(l, 6);
  torre(l, 134);
  // El atrio
  parte(l, (t) => { t.rect(44, 171, 88, 3, P.piedraLuz); t.rect(44, 173, 88, 1, P.piedra); });
}

export function matriz(l: Lienzo, v: number): void {
  (v ? nueva : vieja)(l);
}

// ───────────────────────── Cabildo ─────────────────────────

/** Sillería de granito: hiladas trabadas con su bisel. */
function sillares(t: Lienzo, x0: number, y0: number, x1: number, y1: number): void {
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const fila = Math.floor((y - y0) / 8);
      const k = (y - y0) % 8;
      const s = (x + (fila & 1) * 9) % 18;
      let q: number = azar(Math.floor((x + (fila & 1) * 9) / 18), fila, 343) < 0.25 ? P.calSombra : P.piedraLuz;
      if (k === 0 || s === 0) q = P.piedra;
      else if (k === 1) q = P.cal;
      else if (azar(x, y, 344) < 0.03) q = P.piedra;
      if (x >= x1 - 5) q = q === P.piedra ? P.piedraSombra : P.piedra;
      t.punto(x, y, q);
    }
}

/** Reja gruesa de calabozo en un arco bajo. */
function calabozo(l: Lienzo, x: number, y: number, an = 16): void {
  parte(l, (t) => arco(t, x - 3, y - 3, an + 6, 23, P.piedra));
  parte(l, (t) => arco(t, x, y, an, 18, P.linea));
  for (let i = x + 2; i < x + an; i += 4) { l.rect(i, y + 2, 1, 16, P.piedra); l.punto(i, y + 2, P.piedraLuz); }
  for (const j of [y + 6, y + 12]) l.rect(x, j, an, 1, P.piedraSombra);
  parte(l, (t) => { t.rect(x - 4, y + 19, an + 8, 3, P.piedraLuz); t.rect(x - 4, y + 21, an + 8, 1, P.piedra); });
}

/** El Cabildo viejo: bajo, encalado, de teja, con la campana sobre la puerta. */
function cabildoViejo(l: Lienzo): void {
  const r = REVOQUES.cal;
  l.sombra(3, 116, 202, 12);
  tejado(l, 6, 202, 47, 78, 14);
  parte(l, (t) => pared(t, 84, 40, 124, 78, r, 1));
  parte(l, (t) => arco(t, 97, 47, 14, 22, P.maderaHonda));
  parte(l, (t) => campana(t, 101, 52));
  parte(l, (t) => { pol(t, [[81, 41], [104, 27], [127, 41]], P.teja); pol(t, [[104, 27], [127, 41], [104, 41]], P.tejaSombra); t.linea(83, 39, 103, 28, P.tejaLuz); });
  cruz(l, 104, 15, 12);
  parte(l, (t) => pared(t, 10, 78, 198, 126, r, 5));
  moldura(l, 7, 201, 76, r);
  zaguan(l, 90, 125, 28, 36, true);
  escudo(l, 104, 78);
  for (const x of [26, 140, 170]) { reja(l, x, 94, 14, 17); }
  calabozo(l, 56, 98);
}

/** La obra: la planta baja ya está en piedra; arriba, muros a medio levantar y andamios. */
function cabildoObra(l: Lienzo): void {
  l.sombra(3, 116, 202, 12);
  // Muros del alto, a distinta altura
  parte(l, (t) => {
    pol(t, [[10, 74], [10, 40], [28, 40], [28, 48], [46, 48], [46, 32], [78, 32], [78, 24], [130, 24], [130, 40], [146, 40], [146, 56], [170, 56], [170, 64], [198, 64], [198, 74]], P.piedraLuz);
    const m = new Lienzo(t.an, t.al);
    sillares(m, 10, 16, 198, 74);
    sobre(t, (x, y) => t.punto(x, y, m.leer(x, y)));
    for (const x of [30, 92]) t.rect(x, 50, 16, 24, P.maderaHonda);
    t.rect(60, 44, 14, 20, P.maderaHonda);
  });
  parte(l, (t) => sillares(t, 10, 74, 198, 126));
  moldura(l, 7, 201, 72, REVOQUES.piedra);
  zaguan(l, 90, 125, 28, 36, false);
  calabozo(l, 56, 98);
  for (const x of [26, 140, 170]) reja(l, x, 94, 14, 17);
  // Andamios: parantes, tablones y cruces atadas con tiento
  for (const x of [122, 156, 190]) parte(l, (t) => palo(t, x, 30, 3, 96));
  parte(l, (t) => { t.linea(125, 70, 155, 46, P.maderaSombra, 2); t.linea(159, 46, 189, 70, P.maderaSombra, 2); t.linea(125, 116, 155, 84, P.maderaSombra, 2); });
  for (const y of [44, 72]) {
    parte(l, (t) => { t.rect(116, y, 82, 4, P.maderaLuz); t.rect(116, y, 82, 1, P.tierraLuz); t.rect(116, y + 3, 82, 1, P.maderaSombra); });
    for (const x of [122, 156, 190]) l.rect(x - 1, y - 1, 5, 6, P.paja);
  }
  // Escalera de mano
  parte(l, (t) => { t.linea(177, 124, 169, 74, P.madera, 2); t.linea(187, 124, 179, 74, P.madera, 2); for (let y = 80; y < 122; y += 7) t.rect(170 + Math.round((y - 76) / 6.2), y, 10, 2, P.maderaLuz); });
  // Cabria con su roldana y el sillar colgando
  parte(l, (t) => { palo(t, 18, 8, 3, 34); t.linea(19, 10, 48, 4, P.madera, 2); t.linea(19, 24, 36, 8, P.maderaSombra, 2); });
  l.rect(46, 8, 1, 30, P.paja);
  parte(l, (t) => t.elipse(43, 5, 7, 7, P.maderaLuz));
  parte(l, (t) => { sillares(t, 40, 38, 53, 46); });
  // Piedras esperando en la vereda
  for (const [x, y] of [[8, 115], [20, 117], [13, 108]] as Pt[]) parte(l, (t) => { t.rect(x, y, 13, 9, P.piedraLuz); t.rect(x, y, 13, 2, P.cal); t.rect(x + 10, y + 2, 3, 7, P.piedra); });
}

/** El de Toribio: granito, dos plantas, columnas, balcón al centro, frontón y la cárcel abajo. */
function cabildoNuevo(l: Lienzo): void {
  const r = REVOQUES.piedra;
  l.sombra(3, 116, 202, 12);
  azoteaDe(l, 8, 200, 14, 36, r, 6);
  parte(l, (t) => sillares(t, 10, 36, 198, 126));
  moldura(l, 6, 202, 34, r);
  // Frontón con las armas
  parte(l, (t) => { pol(t, [[66, 36], [104, 9], [142, 36]], P.piedraLuz); pol(t, [[104, 9], [142, 36], [132, 36], [104, 16]], P.piedra); t.linea(68, 34, 103, 10, P.cal); });
  escudo(l, 104, 21);
  for (const x of [66, 104, 142]) parte(l, (t) => { const y = x === 104 ? 4 : 29; t.rect(x - 2, y + 3, 5, 4, P.piedra); t.elipse(x - 3, y - 2, 7, 6, P.piedraLuz); });
  for (const x of [28, 54, 86, 104, 122, 154, 180]) puertaVentana(l, x - 4, 47, 8, 24, P.hojaSombra);
  moldura(l, 6, 202, 75, r);
  balcon(l, 68, 140, 72);
  // Columnas de las dos plantas
  for (const x of [12, 38, 64, 138, 164, 190]) for (const [y, al] of [[40, 34], [80, 46]] as Pt[])
    parte(l, (t) => {
      t.rect(x, y, 6, al, P.cal);
      t.rect(x + 1, y, 1, al, P.hueso);
      t.rect(x + 4, y, 2, al, P.piedra);
      t.rect(x - 1, y, 8, 3, P.hueso);
      t.punto(x - 1, y + 3, P.piedraLuz);
      t.punto(x + 6, y + 3, P.piedra);
      t.rect(x - 1, y + al - 4, 8, 4, P.piedraLuz);
    });
  portada(l, 92, 88, 24, 36);
  for (const x of [28, 54, 80, 128, 154, 180]) calabozo(l, x - 6, 94, 12);
  // Gradas
  parte(l, (t) => { t.rect(80, 124, 48, 2, P.piedraLuz); });
  for (let x = 30; x < 200; x += 23) tenir(l, x, 123, P.pastoHondo);
}

export function cabildo(l: Lienzo, v: number): void {
  [cabildoViejo, cabildoObra, cabildoNuevo][v]!(l);
}
