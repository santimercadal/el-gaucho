/** Las casas de Montevideo, la barraca, la Casa de Comedias y el Fuerte. */
import { Lienzo, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { parte, pol, tenir, volumen, type Pt } from './objetos.ts';
import { arco, reja, sobre } from './pais.ts';
import { REVOQUES, azoteaDe, balcon, escudo, moldura, pared, puertaVentana, rejaVolada, tejado, zaguan, type Revoque } from './ciudad-piezas.ts';
import { cuero, pila } from './ciudad-puerto.ts';

const caño = (l: Lienzo, x: number, y: number): void => { parte(l, (t) => { t.rect(x, y, 3, 4, P.teja); t.rect(x, y + 4, 3, 1, P.maderaHonda); }); };

/** Cuatro casas de una planta: dos de azotea (una con mirador) y dos de teja. */
export function casona(l: Lienzo, v: number): void {
  const r: Revoque = [REVOQUES.cal, REVOQUES.ocre, REVOQUES.rosa, REVOQUES.celeste][v]!;
  l.sombra(1, 69, 110, 11);
  if (v % 2 === 0) azoteaDe(l, 4, 108, v ? 17 : 11, 34, r, v ? 3 : 4);
  else tejado(l, 2, 110, 9, 34);
  // Mirador: el cuartito alto desde donde se vigilan los barcos.
  if (v === 2) {
    parte(l, (t) => { pared(t, 18, 7, 42, 29, r, 9); t.rect(18, 22, 24, 7, r.base); t.rect(37, 22, 5, 7, r.sombra); t.rect(25, 11, 10, 11, P.maderaHonda); t.rect(29, 11, 1, 11, P.maderaLuz); t.rect(25, 16, 10, 1, P.maderaLuz); });
    parte(l, (t) => { t.rect(16, 4, 28, 4, P.teja); t.rect(16, 4, 28, 1, P.tejaLuz); t.rect(16, 7, 28, 1, P.tejaSombra); });
    parte(l, (t) => { t.rect(29, 1, 2, 3, P.piedra); });
  } else if (v === 0) {
    parte(l, (t) => { t.rect(82, 4, 10, 17, r.base); t.rect(89, 5, 3, 16, r.sombra); t.rect(81, 4, 12, 3, P.teja); t.rect(84, 9, 4, 3, P.maderaHonda); });
  }
  parte(l, (t) => pared(t, 4, 34, 108, 78, r, v));
  moldura(l, 2, 110, 33, r);
  const postigo = [P.hojaSombra, P.madera, P.hojaSombra, P.azul][v]!;
  const px = [45, 17, 73, 45][v]!;
  zaguan(l, px, 77, 22, 32, v % 2 === 0, v === 3 ? P.hojaSombra : P.madera);
  for (const x of [[16, 82], [55, 83], [15, 44], [16, 82]][v]!) rejaVolada(l, x, 46, 14, 20, postigo);
  if (v % 2 === 0) for (const x of v ? [62, 100] : [37, 73]) caño(l, x, 37);
}

/** Casa de altos con balcón corrido. */
export function alto(l: Lienzo, v: number): void {
  const r: Revoque = v ? REVOQUES.ocre : REVOQUES.cal;
  l.sombra(1, 104, 110, 12);
  if (v) tejado(l, 2, 110, 8, 27);
  else azoteaDe(l, 4, 108, 6, 27, r, 4);
  parte(l, (t) => { pared(t, 4, 27, 108, 114, r, 7 + v); });
  moldura(l, 2, 110, 26, r);
  const postigo = v ? P.hojaSombra : P.azul;
  for (const x of [18, 50, 82]) puertaVentana(l, x, 38, 12, 28, postigo);
  balcon(l, 3, 109, 66);
  const px = v ? 63 : 27;
  zaguan(l, px, 113, 22, 30, !v);
  for (const x of v ? [16, 39] : [62, 87]) rejaVolada(l, x, 86, 12, 17, postigo);
}

/** Letras de 3×5 para el cartel. */
const LETRAS: Record<string, string> = {
  C: '111100100100111', O: '111101101101111', M: '101111111101101', E: '111100110100111',
  D: '110101101101110', I: '111010010010111', A: '010101111101101', S: '111100111001111',
};
function escribir(t: Lienzo, texto: string, x: number, y: number, color: number): void {
  [...texto].forEach((letra, i) => {
    [...LETRAS[letra]!].forEach((p, k) => { if (p === '1') t.punto(x + i * 4 + (k % 3), y + Math.floor(k / 3), color); });
  });
}

/** Farolito de pared, con su brazo de hierro. */
function farolito(l: Lienzo, x: number, y: number): void {
  parte(l, (t) => { t.rect(x, y, 5, 7, P.fuegoLuz); t.rect(x + 1, y + 1, 2, 4, P.fuegoBlanco); t.rect(x + 2, y, 1, 7, P.maderaHonda); t.rect(x - 1, y - 2, 7, 2, P.piedraSombra); t.rect(x + 1, y + 7, 3, 2, P.piedraSombra); });
}

/** La Casa de Comedias: un galpón digno con hastial, cartel, faroles y los carteles de la función. */
export function comedias(l: Lienzo): void {
  const r = REVOQUES.ocre;
  l.sombra(1, 92, 126, 12);
  tejado(l, 2, 126, 16, 52, 12);
  // Hastial al medio
  parte(l, (t) => {
    pol(t, [[30, 46], [64, 17], [98, 46]], r.base);
    pol(t, [[64, 17], [98, 46], [91, 46], [64, 23]], r.sombra);
    t.rect(30, 45, 68, 9, r.base);
  });
  for (const lado of [false, true]) parte(l, (t) => {
    pol(t, lado ? [[64, 12], [103, 45], [100, 48], [64, 18]] : [[64, 12], [25, 45], [28, 48], [64, 18]], lado ? P.tejaSombra : P.teja);
    if (!lado) t.linea(63, 13, 27, 44, P.tejaLuz);
  });
  parte(l, (t) => { t.elipse(58, 27, 12, 12, P.piedraLuz); });
  parte(l, (t) => { t.elipse(60, 29, 8, 8, P.maderaHonda); t.rect(63, 29, 2, 8, P.maderaLuz); t.rect(60, 32, 8, 2, P.maderaLuz); });
  parte(l, (t) => pared(t, 6, 52, 122, 102, r, 3));
  moldura(l, 3, 125, 49, r);
  // Pilastras
  for (const x of [8, 34, 89, 115]) parte(l, (t) => { t.rect(x, 57, 5, 45, REVOQUES.cal.base); t.rect(x + 3, 57, 2, 45, P.calSombra); t.rect(x - 1, 56, 7, 2, P.piedraLuz); t.rect(x - 1, 97, 7, 5, P.piedra); });
  zaguan(l, 50, 101, 28, 32, false, P.rojoSombra);
  // El cartel
  parte(l, (t) => { t.rect(44, 52, 40, 11, P.maderaSombra); t.rect(45, 53, 38, 9, P.hueso); escribir(t, 'COMEDIAS', 48, 55, P.tinta); });
  farolito(l, 40, 73);
  farolito(l, 83, 73);
  for (const x of [17, 98]) reja(l, x, 68, 12, 14);
  // Carteles pegados con la función de la noche
  for (const x of [20, 101]) parte(l, (t) => { t.rect(x, 87, 8, 9, P.papelLuz); t.rect(x + 1, 88, 6, 2, P.rojo); for (let j = 91; j < 95; j += 2) t.rect(x + 1, j, 5, 1, P.tintaSuave); });
}

/** Depósito de cueros: nave larga con portón ancho abierto, las pilas adentro y afuera. */
export function barraca(l: Lienzo, v: number): void {
  const r: Revoque = v ? REVOQUES.ocre : REVOQUES.cal;
  l.sombra(1, 76, 142, 12);
  tejado(l, 2, 142, 9, 42, 14);
  parte(l, (t) => pared(t, 6, 42, 138, 86, r, 11 + v));
  moldura(l, 4, 140, 40, r);
  const px = v ? 26 : 62;
  // El vano del portón, con su dintel de madera
  parte(l, (t) => {
    t.rect(px, 52, 54, 33, P.maderaHonda);
    t.rect(px, 52, 54, 6, P.linea);
    for (let x = px + 10; x < px + 54; x += 16) t.rect(x, 52, 3, 33, P.maderaSombra);
    pila(t, px + 4, 84, 22, 5, 1);
    pila(t, px + 30, 84, 20, v ? 7 : 4, 2);
    t.rect(px, 82, 54, 3, P.tierraHonda);
  });
  parte(l, (t) => { t.rect(px - 4, 48, 62, 5, P.madera); t.rect(px - 4, 48, 62, 1, P.maderaLuz); t.rect(px - 4, 52, 62, 1, P.maderaSombra); });
  // Las hojas, abiertas de par en par
  for (const x of [px - 9, px + 55]) parte(l, (t) => {
    t.rect(x, 53, 8, 32, P.madera);
    for (let i = x + 2; i < x + 8; i += 3) t.rect(i, 53, 1, 32, P.maderaSombra);
    for (const y of [59, 75]) { t.rect(x, y, 8, 2, P.piedraSombra); t.punto(x + 1, y, P.piedraLuz); t.punto(x + 6, y, P.piedraLuz); }
  });
  for (const x of v ? [101, 121] : [18, 38]) reja(l, x, 58, 9, 9);
  // Cueros estaqueados contra la pared y la pila en la vereda
  if (v) cuero(l, 9, 56, 13, 22);
  else cuero(l, 125, 55, 13, 23);
  parte(l, (t) => pila(t, v ? 108 : 13, 85, 26, 3, 3 + v));
}

/** El Fuerte, casa de gobierno: la muralla con sus baluartes, la portada y el patio detrás. */
export function fuerte(l: Lienzo): void {
  const r = REVOQUES.cal;
  l.sombra(1, 99, 174, 13);
  // Las casas del gobernador, que asoman detrás del muro
  tejado(l, 14, 70, 8, 34, 8);
  tejado(l, 106, 162, 8, 34, 8);
  for (const x of [16, 108]) {
    parte(l, (t) => pared(t, x, 34, x + 52, 58, r, x));
    for (const i of [8, 22, 36]) parte(l, (t) => { t.rect(x + i, 40, 7, 10, P.maderaHonda); t.rect(x + i + 3, 40, 1, 10, P.maderaLuz); });
  }
  // Muralla
  for (const [x0, x1] of [[6, 62], [114, 170]] as Pt[]) {
    parte(l, (t) => {
      t.rect(x0, 58, x1 - x0, 52, P.piedra);
      for (let y = 60; y < 110; y += 7) {
        t.rect(x0, y, x1 - x0, 1, P.piedraSombra);
        t.rect(x0, y + 1, x1 - x0, 1, P.piedraLuz);
        for (let x = x0 + 5 + ((y >> 1) % 2) * 7; x < x1; x += 14) t.rect(x, y + 1, 1, Math.min(6, 109 - y), P.piedraSombra);
      }
      t.rect(x0, 106, x1 - x0, 4, P.piedraSombra);
    });
    parte(l, (t) => { t.rect(x0 - 1, 54, x1 - x0 + 2, 6, P.piedraLuz); t.rect(x0 - 1, 54, x1 - x0 + 2, 2, P.hueso); t.rect(x0 - 1, 59, x1 - x0 + 2, 1, P.piedraSombra); });
  }
  // Baluartes de las esquinas, con su garita
  for (const [x, luz] of [[3, true], [151, false]] as [number, boolean][]) {
    parte(l, (t) => {
      pol(t, [[x + 2, 48], [x + 20, 48], [x + 22, 110], [x, 110]], luz ? P.piedraLuz : P.piedra);
      for (let y = 56; y < 110; y += 8) for (let i = x; i < x + 23; i++) tenir(t, i, y, P.piedraSombra);
      t.rect(x + 9, 70, 4, 9, P.maderaHonda);
    });
    parte(l, (t) => { t.rect(x, 45, 22, 5, P.piedraLuz); t.rect(x, 45, 22, 1, P.hueso); t.rect(x, 49, 22, 1, P.piedraSombra); });
    parte(l, (t) => { t.rect(x + 6, 33, 10, 12, P.cal); t.rect(x + 13, 33, 3, 12, P.calSombra); t.rect(x + 9, 36, 3, 6, P.maderaHonda); });
    parte(l, (t) => { t.elipse(x + 4, 26, 14, 14, P.teja); t.rect(x, 34, 24, 8, 0); volumen(t, P.teja, P.tejaLuz, P.tejaSombra, 2); });
    parte(l, (t) => t.rect(x + 10, 23, 2, 3, P.piedraLuz));
  }
  // La portada: cuerpo saliente, frontón y arco abierto al patio
  parte(l, (t) => {
    t.rect(60, 42, 56, 68, r.base);
    t.rect(60, 42, 2, 68, r.luz);
    t.rect(110, 42, 6, 68, r.sombra);
  });
  parte(l, (t) => { pol(t, [[58, 42], [88, 18], [118, 42]], r.base); pol(t, [[88, 18], [118, 42], [110, 42], [88, 24]], r.sombra); t.linea(60, 40, 87, 19, r.luz); });
  escudo(l, 88, 29);
  moldura(l, 56, 120, 42, r);
  for (const x of [63, 107]) parte(l, (t) => { t.rect(x, 48, 6, 62, P.piedraLuz); t.rect(x + 1, 48, 1, 62, P.hueso); t.rect(x + 4, 48, 2, 62, P.piedra); t.rect(x - 1, 48, 8, 3, P.piedraLuz); t.rect(x - 1, 105, 8, 5, P.piedra); });
  parte(l, (t) => {
    arco(t, 71, 56, 34, 54, P.piedraLuz);
    sobre(t, (x, y) => { if (y < 73 && Math.floor((Math.atan2(73 - y, x - 87.5) / Math.PI) * 9) % 2) t.punto(x, y, P.piedra); });
  });
  parte(l, (t) => {
    arco(t, 75, 60, 26, 50, P.arena);
    // Al fondo del patio: la galería de arcos y el piso
    sobre(t, (x, y) => {
      let q: number = y < 90 ? P.cal : y < 92 ? P.calHonda : (x + (y >> 2) * 5) % 9 === 0 || y % 5 === 0 ? P.arenaSombra : P.arena;
      if (y < 68) q = P.maderaHonda;
      else if (y < 72) q = P.lineaSuave;
      t.punto(x, y, q);
    });
    for (const x of [78, 86, 94]) arco(t, x, 76, 5, 15, P.maderaSombra);
    t.rect(75, 71, 26, 3, P.tejaSombra);
  });
  parte(l, (t) => { t.rect(68, 108, 40, 2, P.piedraLuz); });
  farolito(l, 64, 76);
  farolito(l, 108, 76);
  // Matas en las juntas
  for (let i = 0; i < 16; i++) {
    const x = 26 + Math.floor(azar(i, 1, 331) * 30) + (i % 2) * 90;
    tenir(l, x, 108 - (i % 3), P.pastoHondo);
    tenir(l, x + 1, 108 - (i % 3), P.hojaSombra);
  }
}
