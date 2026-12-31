/** Los dibujos de Montevideo adentro de los muros: el muro de costado, los portones y lo de la plaza; los edificios y el puerto se reexportan. */
import { Lienzo, SOMBRA, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { palo, parte, pol, tenir, type Pt } from './objetos.ts';

export { alto, barraca, casona, comedias, fuerte } from './ciudad-casas.ts';
export { cabildo, matriz } from './ciudad-mayores.ts';
export { barco, bote, fardos } from './ciudad-puerto.ts';

/**
 * Un tramo del muro que corre de norte a sur. Las primeras 32 filas son el adarve visto desde arriba y empalman
 * consigo mismas; las 36 de abajo son la cara de frente, que el tramo siguiente tapa.
 */
export function muro(l: Lienzo): void {
  // Adarve: parapeto al oeste, losas, y del lado del campo las almenas.
  for (let y = 0; y < 32; y++) {
    const u = y % 16;
    const fila = Math.floor(y / 8);
    l.punto(3, y, P.linea);
    for (let x = 4; x < 9; x++) l.punto(x, y, u === 15 ? P.piedra : x === 4 ? P.cal : x === 8 ? P.piedra : P.piedraLuz);
    l.punto(9, y, P.linea);
    for (let x = 10; x < 20; x++) {
      const s = (x + (fila & 1) * 5) % 10;
      let q: number = azar(Math.floor((x + (fila & 1) * 5) / 10), fila, 351) < 0.3 ? P.piedraLuz : P.piedra;
      if (y % 8 === 7 || s === 9) q = P.piedraSombra;
      else if (azar(x, y, 352) < 0.05) q = P.piedraSombra;
      if (x === 10) q = P.piedraSombra;
      l.punto(x, y, q);
    }
    l.punto(19, y, P.linea);
    // Merlones de 10 y cañoneras de 6
    for (let x = 20; x < 28; x++) {
      let q: number;
      if (u < 10) q = u === 0 ? P.cal : u === 9 ? P.piedraSombra : x >= 25 ? P.piedra : x === 20 ? P.cal : P.piedraLuz;
      else q = u === 10 ? P.linea : x >= 25 ? P.piedraSombra : P.piedra;
      l.punto(x, y, q);
    }
    l.punto(28, y, P.linea);
    l.punto(29, y, SOMBRA);
    l.punto(30, y, SOMBRA);
  }
  // Cara del frente
  const col = (y: number, q: number): void => l.rect(4, y, 25, 1, q);
  for (let y = 32; y < 67; y++) { l.punto(3, y, P.linea); l.punto(29, y, P.linea); }
  col(32, P.linea); col(33, P.hueso); col(34, P.piedraLuz); col(35, P.piedraSombra); col(36, P.linea);
  for (let y = 37; y < 65; y++)
    for (let x = 4; x < 29; x++) {
      const fila = Math.floor((y - 37) / 7);
      const k = (y - 37) % 7;
      const s = (x + (fila & 1) * 8) % 16;
      let q: number = azar(Math.floor((x + (fila & 1) * 8) / 16), fila, 353) < 0.3 ? P.calHonda : P.piedra;
      if (k === 1 || s === 1) q = P.piedraLuz;
      if (k === 6 || s === 15) q = P.piedraSombra;
      if (k === 0 || s === 0) q = P.lineaSuave;
      if (x >= 25 && q !== P.lineaSuave) q = P.piedraSombra;
      if (y > 57 && azar(x >> 1, y >> 1, 354) < (y - 57) * 0.05) q = P.pastoHondo;
      l.punto(x, y, q);
    }
  col(65, P.linea);
}

/** Hoja de portón: tablones gruesos con fajas de hierro claveteadas. */
function hoja(t: Lienzo, x: number, y: number, an: number, al: number, fajas: number[]): void {
  t.rect(x, y, an, al, P.madera);
  for (let i = 0; i < an; i += 5) { t.rect(x + i, y, 1, al, P.maderaLuz); if (i + 4 < an) t.rect(x + i + 4, y, 1, al, P.maderaSombra); }
  t.rect(x + an - 4, y, 4, al, P.maderaSombra);
  for (const j of fajas) {
    t.rect(x, y + j, an, 3, P.piedraSombra);
    t.rect(x, y + j + 2, an, 1, P.linea);
    for (let i = 2; i < an; i += 4) t.punto(x + i, y + j + 1, P.piedraLuz);
  }
}

/** Las hojas del portón. El hueco son las 72 filas de abajo; lo de más arriba se apoya contra el tramo de muro del norte. */
export function puerta(l: Lienzo, v: number): void {
  if (v === 0) {
    // La hoja del norte, abierta contra el costado del paso: se la ve de frente.
    parte(l, (t) => hoja(t, 6, 6, 20, 32, [5, 23]));
    parte(l, (t) => { t.rect(4, 5, 3, 34, P.piedraSombra); t.rect(4, 10, 6, 2, P.linea); t.rect(4, 28, 6, 2, P.linea); });
    // La del sur queda de espaldas: solo el canto.
    parte(l, (t) => { t.rect(6, 71, 20, 5, P.maderaSombra); t.rect(6, 71, 20, 2, P.maderaLuz); });
    // La sombra del muro sobre el paso y el empedrado gastado, con las huellas de las ruedas al medio.
    for (let y = 40; y < 110; y++)
      for (let x = 4; x < 29; x++) {
        if (l.leer(x, y)) continue;
        const fila = Math.floor(y / 4);
        const s = (x + (fila & 1) * 3) % 6;
        if (y < 44) l.punto(x, y, SOMBRA);
        else if (y % 4 !== 3 && s !== 5 && azar((x + (fila & 1) * 3) / 6 | 0, fila, 355) < (x < 9 || x > 22 ? 0.75 : 0.3)) l.punto(x, y, y % 4 === 0 ? P.piedraLuz : P.piedra);
      }
    return;
  }
  // Cerradas: las dos hojas cruzan el hueco de punta a punta, con el travesaño arriba y la tranca cruzada.
  parte(l, (t) => {
    hoja(t, 6, 5, 20, 33, [4, 25]);
    hoja(t, 6, 40, 20, 69, [8, 29, 50, 61]);
  });
  parte(l, (t) => { t.rect(5, 3, 22, 4, P.maderaLuz); t.rect(5, 6, 22, 1, P.maderaSombra); });
  // Argollas
  for (const y of [28, 46]) parte(l, (t) => { t.rect(14, y, 4, 5, P.piedra); t.rect(15, y + 1, 2, 3, P.linea); t.punto(14, y, P.piedraLuz); });
  parte(l, (t) => { t.rect(4, 58, 24, 5, P.maderaSombra); t.rect(4, 58, 24, 2, P.maderaLuz); });
  for (const x of [6, 23]) parte(l, (t) => t.rect(x, 57, 3, 7, P.piedraSombra));
}

/** Farol de vela sobre poste, con su brazo y el sombrerete. */
export function farol(l: Lienzo, v: number): void {
  l.sombra(3, 43, 11, 4);
  parte(l, (t) => { palo(t, 7, 15, 3, 31); t.rect(5, 43, 7, 3, P.maderaSombra); t.rect(5, 17, 7, 2, P.maderaHonda); });
  parte(l, (t) => {
    pol(t, [[4, 5], [13, 5], [11, 15], [6, 15]], v ? P.fuegoLuz : P.aguaHonda);
    if (v) { t.rect(6, 6, 4, 7, P.fuegoBlanco); t.rect(8, 9, 1, 4, P.fuego); }
    else { t.linea(6, 11, 7, 7, P.aguaLuz); t.rect(8, 10, 1, 4, P.hueso); }
    for (const x of [5, 11]) t.linea(x, 5, x === 5 ? 6 : 10, 14, P.linea);
  });
  parte(l, (t) => { pol(t, [[3, 5], [6, 2], [11, 2], [14, 5]], P.piedraSombra); t.rect(6, 2, 4, 1, P.piedraLuz); t.rect(8, 1, 1, 2, P.piedra); });
  parte(l, (t) => t.rect(6, 15, 5, 2, P.piedraSombra));
}

/** Puesto de la plaza con toldo: v0 verdura, v1 pescado, v2 velas y géneros. */
export function tendal(l: Lienzo, v: number): void {
  l.sombra(1, 33, 46, 10);
  for (const x of [5, 40]) parte(l, (t) => palo(t, x, 10, 3, 24));
  // Mesa
  parte(l, (t) => { t.rect(3, 27, 42, 5, P.maderaLuz); t.rect(3, 27, 42, 1, P.tierraLuz); t.rect(3, 31, 42, 1, P.maderaSombra); });
  for (const x of [6, 39]) parte(l, (t) => palo(t, x, 32, 3, 10));
  if (v === 0) {
    parte(l, (t) => { t.elipse(6, 20, 11, 9, P.fuego); t.linea(11, 21, 11, 27, P.brasa); tenir(t, 8, 22, P.fuegoLuz); t.rect(11, 19, 2, 2, P.hojaSombra); });
    parte(l, (t) => { for (const [x, y] of [[18, 22], [22, 23], [20, 20], [25, 22]] as Pt[]) { t.elipse(x, y, 5, 5, P.hoja); t.punto(x + 1, y + 1, P.hojaLuz); } });
    parte(l, (t) => { for (const [x, y] of [[31, 23], [35, 23], [39, 23], [33, 20], [37, 20]] as Pt[]) { t.elipse(x, y, 4, 4, P.rojo); t.punto(x + 1, y + 1, P.rojoLuz); } });
    parte(l, (t) => { pol(t, [[14, 33], [28, 33], [26, 42], [16, 42]], P.paja); t.rect(14, 33, 14, 2, P.pajaLuz); for (let x = 17; x < 27; x += 3) t.rect(x, 35, 1, 6, P.pajaSombra); for (let x = 15; x < 26; x += 4) t.elipse(x, 30, 5, 5, P.flor); });
  } else if (v === 1) {
    for (const [x, y] of [[6, 24], [20, 24], [31, 24], [13, 21], [26, 21]] as Pt[])
      parte(l, (t) => { t.elipse(x, y, 10, 4, P.piedraLuz); t.rect(x + 2, y, 6, 1, P.tintaAzul); pol(t, [[x + 9, y + 2], [x + 13, y - 1], [x + 13, y + 4]], P.piedra); t.punto(x + 2, y + 1, P.linea); });
    // Corvinas colgadas de la cola
    for (const x of [11, 34]) parte(l, (t) => { pol(t, [[x, 14], [x + 4, 14], [x + 2, 16]], P.piedra); t.elipse(x - 1, 15, 6, 9, P.piedraLuz); t.rect(x + 3, 17, 1, 5, P.tintaAzul); t.punto(x + 1, 22, P.linea); });
    parte(l, (t) => { pol(t, [[16, 34], [30, 34], [28, 42], [18, 42]], P.madera); t.rect(16, 34, 14, 2, P.maderaLuz); t.rect(17, 38, 12, 1, P.piedraSombra); t.elipse(17, 32, 12, 4, P.aguaLuz); });
  } else {
    // Velas colgadas de a pares
    for (const x of [10, 14, 18]) parte(l, (t) => { t.rect(x, 14, 2, 8, P.hueso); t.punto(x, 13, P.maderaHonda); });
    for (const [x, y, q, s] of [[24, 23, P.azul, P.marHondo], [33, 23, P.rojo, P.rojoSombra], [28, 19, P.flor, P.paja]] as [number, number, number, number][])
      parte(l, (t) => { t.rect(x, y, 9, 4, q); t.rect(x + 7, y, 2, 4, s); t.rect(x, y + 1, 9, 1, s); });
    parte(l, (t) => { for (const x of [6, 10, 14]) { t.rect(x, 22, 3, 5, P.cal); t.punto(x + 1, 21, P.fuegoLuz); } });
    parte(l, (t) => { pol(t, [[12, 32], [20, 32], [21, 41], [11, 40]], P.florVioleta); t.rect(12, 32, 8, 2, P.rosado); });
  }
  // Toldo de lona listada, con el fleco
  const [a, as, b, bs] = v === 0 ? [P.rojo, P.rojoSombra, P.cal, P.calSombra] : v === 1 ? [P.azul, P.marHondo, P.cal, P.calSombra] : [P.paja, P.pajaSombra, P.hueso, P.calSombra];
  parte(l, (t) => {
    pol(t, [[7, 2], [41, 2], [46, 11], [2, 11]], a);
    for (let y = 2; y < 15; y++)
      for (let x = 2; x < 46; x++) {
        const f = Math.max(0, Math.min(1, (y - 2) / 9));
        const par = Math.floor(((x - 24) / (17 + 5 * f)) * 4 + 4) % 2 === 0;
        if (y < 11) { if (t.leer(x, y)) t.punto(x, y, y < 4 ? (par ? a : P.hueso) : par ? a : b); }
        else if (y - 11 < (x % 6 === 0 || x % 6 === 5 ? 1 : x % 6 === 2 || x % 6 === 3 ? 3 : 2)) t.punto(x, y, par ? as : bs);
      }
  });
}

/** Tela de una bandera de 31×20, sin ondear todavía. */
function tela(v: number): Lienzo {
  const t = new Lienzo(31, 20);
  const franjas = (a: number, b: number, c: number, h: number): void => { t.rect(0, 0, 31, h, a); t.rect(0, h, 31, 20 - 2 * h, b); t.rect(0, 20 - h, 31, h, c); };
  if (v === 0) {
    franjas(P.rojo, P.flor, P.rojo, 5);
    t.rect(6, 7, 7, 7, P.rojo); t.rect(9, 7, 4, 3, P.hueso); t.rect(6, 10, 3, 4, P.hueso); t.punto(9, 13, P.flor); t.rect(7, 5, 5, 2, P.brasa);
  } else if (v === 1) {
    franjas(P.azul, P.hueso, P.azul, 7);
    pol(t, [[0, 0], [7, 0], [31, 16], [31, 20], [24, 20], [0, 4]], P.rojo);
  } else if (v === 2) franjas(P.aguaLuz, P.hueso, P.aguaLuz, 7);
  else if (v === 3) {
    t.rect(0, 0, 31, 20, P.hueso);
    pol(t, [[10, 6], [21, 6], [21, 12], [18, 16], [13, 16], [10, 12]], P.rojo);
    t.rect(13, 8, 5, 6, P.hueso);
    for (const [x, y] of [[15, 8], [13, 10], [15, 10], [17, 10], [15, 12]] as Pt[]) t.punto(x, y, P.azul);
    for (const [x, y] of [[11, 7], [15, 7], [19, 7], [11, 11], [19, 11]] as Pt[]) t.punto(x, y, P.flor);
    t.rect(12, 3, 7, 3, P.paja); for (const x of [12, 15, 18]) t.punto(x, 2, P.paja);
  } else if (v === 4) {
    t.rect(0, 0, 31, 20, P.azul);
    t.linea(0, 0, 28, 19, P.hueso, 4); t.linea(27, 0, 0, 19, P.hueso, 4);
    t.linea(1, 0, 29, 19, P.rojo, 2); t.linea(28, 0, 0, 19, P.rojo, 2);
    t.rect(11, 0, 9, 20, P.hueso); t.rect(0, 6, 31, 8, P.hueso);
    t.rect(13, 0, 5, 20, P.rojo); t.rect(0, 8, 31, 4, P.rojo);
  } else if (v === 6) {
    // Nueve franjas y el sol en el cantón. En veinte filas, la primera y la última llevan una de más.
    t.rect(0, 0, 31, 20, P.hueso);
    for (let i = 0; i < 4; i++) t.rect(0, 3 + i * 4, 31, 2, P.azul);
    t.rect(0, 0, 12, 11, P.hueso);
    t.elipse(4, 3, 4, 4, P.flor);
    for (const [x, y] of [[5, 1], [6, 1], [5, 8], [6, 8], [2, 4], [2, 5], [9, 4], [9, 5], [3, 2], [8, 2], [3, 7], [8, 7]] as Pt[]) t.punto(x, y, P.flor);
  } else {
    t.rect(0, 0, 31, 20, P.hoja);
    pol(t, [[15.5, 1], [29, 10], [15.5, 19], [2, 10]], P.flor);
    pol(t, [[11, 7], [20, 7], [20, 12], [15.5, 15], [11, 12]], P.hojaSombra);
    t.elipse(13, 8, 5, 5, P.azul);
    t.rect(13, 4, 5, 3, P.paja); t.punto(15, 3, P.pajaLuz);
  }
  return t;
}

/** La sombra de cada color de las banderas. */
const PLIEGUE = (q: number): number => new Map<number, number>([
  [P.rojo, P.rojoSombra], [P.flor, P.paja], [P.hueso, P.calSombra], [P.azul, P.marHondo], [P.aguaLuz, P.agua],
  [P.hoja, P.hojaSombra], [P.hojaSombra, P.hojaHonda], [P.paja, P.pajaSombra], [P.brasa, P.rojoSombra],
]).get(q) ?? q;

/** Mástil con la bandera al viento: 0 España, 1 artiguista, 2 porteña, 3 Portugal, 4 inglesa, 5 Imperio del Brasil, 6 la de la República. */
export function mastil(l: Lienzo, v: number): void {
  l.sombra(1, 89, 17, 6);
  parte(l, (t) => { t.rect(3, 90, 10, 4, P.piedra); t.rect(3, 90, 10, 1, P.piedraLuz); t.rect(5, 86, 6, 4, P.piedraLuz); t.rect(9, 86, 2, 4, P.piedra); });
  parte(l, (t) => palo(t, 6, 5, 3, 81));
  parte(l, (t) => { t.elipse(5, 1, 5, 5, P.paja); t.punto(6, 2, P.pajaLuz); });
  const t = tela(v);
  parte(l, (d) => {
    for (let i = 0; i < t.an; i++) {
      // La tela ondea y cae un poco hacia la punta; el lado que baja queda en sombra.
      const onda = (k: number): number => Math.sin((k / 30) * Math.PI * 3.2) * 2.2 * Math.min(1, k / 9) + (k / 30) * 3;
      const dy = Math.round(onda(i));
      const sombra = onda(i + 1) - onda(i - 1) > 0.35;
      for (let j = 0; j < t.al; j++) d.punto(9 + i, 7 + dy + j, sombra ? PLIEGUE(t.leer(i, j)) : t.leer(i, j));
    }
  });
  // La driza, atada abajo
  l.linea(9, 30, 9, 66, P.calSombra);
  l.rect(8, 66, 3, 3, P.maderaHonda);
}
