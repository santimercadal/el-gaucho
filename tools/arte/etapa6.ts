/** Dibujos de la etapa 6, la pulpería: la taba, la mesa de juego y lo que va encima, lo del patio y dos íconos. */
import { Lienzo, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import type { Extra } from './extras.ts';
import { dibujarObjeto, palo, parte, pol, tenir, volumen, type Pt } from './objetos.ts';

function hoja(nombre: string, an: number, al: number, fn: (l: Lienzo) => void): Extra {
  return { nombre, dibujar: () => { const l = new Lienzo(an, al); fn(l); return l; } };
}
const trazo = (l: Lienzo, pts: Pt[], color: number): void => pts.slice(1).forEach((p, i) => l.linea(pts[i]![0], pts[i]![1], p[0], p[1], color));

// ───────────────────────── La taba ─────────────────────────

/** El hueso visto desde arriba: dos cabezas anchas y la cintura apenas metida. Centrado en 0, 0. */
const HUESO: Pt[] = [[-9, -4], [-7, -6], [-3, -6], [0, -4.5], [3, -6], [7, -6], [9, -4], [9, 3], [7, 5.5], [3, 5.5], [0, 4], [-3, 5.5], [-7, 5.5], [-9, 3]];

/** Cara cóncava hacia arriba: la suerte. Se ve el hueco, con la luz en el borde de abajo. */
function suerte(l: Lienzo): void {
  l.sombra(2, 14, 21, 8);
  parte(l, (t) => {
    pol(t, HUESO.map(([x, y]): Pt => [x + 12, y + 12]), P.hueso);
    volumen(t, P.hueso, P.hueso, P.calSombra, 2);
    for (let x = 4; x < 21; x++) { tenir(t, x, 17, P.calHonda); tenir(t, x, 16, P.calSombra); }
    // El hueco en ese, que corre de punta a punta: sombra arriba y luz en el labio de abajo
    pol(t, [[5, 13], [6, 10], [9, 8], [12, 9], [14, 11], [16, 11], [17, 9], [19, 9], [19, 12], [17, 15], [14, 15], [11, 13], [9, 12], [8, 13], [7, 15], [5, 15]], P.calHonda);
    trazo(t, [[6, 14], [8, 11], [11, 11], [14, 13], [16, 13], [18, 11]], P.calSombra);
    trazo(t, [[6, 13], [8, 10], [11, 10], [14, 12], [16, 12], [18, 10]], P.maderaSombra);
    trazo(t, [[8, 15], [9, 13], [11, 14], [14, 16], [17, 16], [19, 13]], P.hueso);
  });
}

/** Cara combada hacia arriba: el culo. Dos lomos redondos y el surco al medio. */
function culo(l: Lienzo): void {
  l.sombra(2, 14, 21, 8);
  parte(l, (t) => {
    pol(t, HUESO.map(([x, y]): Pt => [x + 12, y + 12]), P.cal);
    for (let x = 3; x < 22; x++) for (let y = 16; y < 19; y++) tenir(t, x, y, P.calHonda);
  });
  for (const x of [4, 13])
    parte(l, (t) => {
      t.elipse(x, 7, 8, 9, P.cal);
      t.elipse(x, 7, 7, 7, P.hueso);
      t.rect(x + 2, 15, 4, 1, P.calSombra);
      t.rect(x + 6, 11, 1, 3, P.calSombra);
    }, P.calHonda);
  trazo(l, [[12, 9], [12, 15]], P.maderaSombra);
}

/** De canto: angosta, lisa de un lado y con la muesca. */
function costado(l: Lienzo): void {
  l.sombra(2, 14, 21, 7);
  parte(l, (t) => {
    pol(t, [[3, 11], [6, 9], [9, 10], [15, 10], [18, 8], [21, 10], [21, 15], [19, 17], [5, 17], [3, 15]], P.cal);
    volumen(t, P.cal, P.hueso, P.calSombra, 2);
    trazo(t, [[5, 12], [9, 13], [13, 12]], P.hueso);
    t.rect(14, 12, 4, 3, P.calHonda);
    t.rect(15, 13, 2, 1, P.maderaSombra);
    for (let x = 4; x < 21; x++) tenir(t, x, 16, P.calHonda);
  });
}

/** Parada de punta: el pinino. */
function pinino(l: Lienzo): void {
  l.sombra(6, 17, 16, 6);
  parte(l, (t) => {
    pol(t, [[8, 4], [11, 3], [13, 4], [16, 3], [17, 5], [16, 9], [15, 12], [17, 16], [17, 19], [14, 20], [12, 19], [9, 20], [7, 19], [7, 16], [9, 12], [8, 9], [7, 5]], P.cal);
    volumen(t, P.cal, P.hueso, P.calSombra, 2);
    trazo(t, [[10, 8], [11, 12], [10, 16]], P.hueso);
    trazo(t, [[13, 8], [13, 15]], P.calHonda);
    // La cara de arriba, a la vista
    t.elipse(8, 3, 9, 4, P.hueso);
    t.rect(11, 4, 3, 1, P.calSombra);
    t.rect(8, 7, 9, 1, P.calSombra);
  });
}

/** En el aire: el mismo hueso en tres posiciones de la vuelta, con la estela. */
function girando(l: Lienzo, paso: number): void {
  const a = [0.6, 1.7, 2.6][paso]!;
  const achata = [1, 0.7, 0.85][paso]!;
  const girar = ([x, y]: Pt): Pt => [12 + x * Math.cos(a) - y * achata * Math.sin(a), 12 + x * Math.sin(a) + y * achata * Math.cos(a)];
  parte(l, (t) => {
    pol(t, HUESO.map(([x, y]) => girar([x * 0.95, y * 0.95])), P.cal);
    volumen(t, P.cal, P.hueso, P.calSombra, 2);
    const marca = paso === 1 ? [[-5, -2], [0, 0], [5, -2]] : [[-5, 1], [0, -1], [5, 1]];
    trazo(t, (marca as Pt[]).map((p): Pt => girar(p).map(Math.round) as Pt), P.calHonda);
  });
  // Estela: dos arcos cortos a los costados de la vuelta
  for (const lado of [0, Math.PI])
    for (let k = 0; k < 6; k++) {
      const b = a + lado - 0.35 - k * 0.14;
      const x = Math.round(11.5 + Math.cos(b) * 10.5);
      const y = Math.round(11.5 + Math.sin(b) * 10.5);
      if (!l.leer(x, y) && x > 0 && y > 0 && x < 23 && y < 23) l.punto(x, y, k < 3 ? P.hueso : P.calSombra);
    }
}

// ───────────────────────── La mesa, vista de arriba ─────────────────────────

/** Tablas de madera oscura y gastada. Todo da la vuelta en 64, así calza por los cuatro lados. */
function tablas(l: Lienzo): void {
  const punto = (x: number, y: number, q: number): void => l.punto(((x % 64) + 64) % 64, ((y % 64) + 64) % 64, q);
  l.rect(0, 0, 64, 64, P.maderaSombra);
  const uniones = [11, 43, 27, 57];
  for (let tabla = 0; tabla < 4; tabla++) {
    const y0 = tabla * 16;
    // Vetas largas
    for (let i = 0; i < 11; i++) {
      const x = Math.floor(azar(i, tabla, 601) * 64);
      const y = y0 + 3 + Math.floor(azar(i, tabla, 602) * 11);
      const largo = 6 + Math.floor(azar(i, tabla, 603) * 18);
      const q = i % 3 === 0 ? P.madera : P.maderaHonda;
      for (let k = 0; k < largo; k++) punto(x + k, y + (k > largo * 0.6 && i % 2 ? 1 : 0), q);
    }
    for (let x = 0; x < 64; x++) {
      punto(x, y0, P.maderaHonda);
      punto(x, y0 + 1, azar(x >> 2, tabla, 604) < 0.75 ? P.madera : P.maderaSombra);
      punto(x, y0 + 15, P.maderaHonda);
    }
    // Junta a tope, con sus dos clavos
    const u = uniones[tabla]!;
    for (let y = y0 + 1; y < y0 + 15; y++) { punto(u, y, P.maderaHonda); punto(u + 1, y, P.madera); }
    for (const [dx, dy] of [[-4, 4], [-4, 11], [4, 4], [4, 11]] as Pt[]) {
      punto(u + dx, y0 + dy, P.linea);
      punto(u + dx + 1, y0 + dy, P.maderaHonda);
      punto(u + dx, y0 + dy - 1, P.maderaLuz);
    }
  }
  // Un nudo y algún rayón de tantos años
  for (const [x, y] of [[50, 8], [18, 40]] as Pt[]) {
    for (const [dx, dy] of [[-1, 0], [0, -1], [1, -1], [2, 0], [0, 1], [1, 1]] as Pt[]) punto(x + dx, y + dy, P.maderaHonda);
    punto(x, y, P.linea); punto(x + 1, y, P.linea);
  }
  for (const [x, y] of [[33, 22], [6, 54], [56, 38]] as Pt[]) for (let k = 0; k < 4; k++) punto(x + k, y - k, P.madera);
}

/** Vaso de vidrio grueso con dos dedos de caña. */
function vaso(l: Lienzo): void {
  l.sombra(1, 16, 18, 8);
  parte(l, (t) => {
    pol(t, [[2, 4], [16, 4], [14, 22], [4, 22]], P.piedraLuz);
    pol(t, [[4, 12], [14, 12], [13, 20], [5, 20]], P.fuego);
    pol(t, [[5, 12], [12, 12], [11, 20], [6, 20]], P.fuegoLuz);
    t.rect(5, 20, 8, 2, P.piedra);
    t.elipse(3, 10, 12, 4, P.paja);
    t.elipse(5, 11, 7, 2, P.fuegoBlanco);
    t.elipse(2, 2, 14, 5, P.hueso);
    t.elipse(3, 3, 12, 3, P.piedra);
    t.rect(5, 5, 8, 1, P.piedraLuz);
    t.linea(4, 8, 5, 18, P.hueso);
    t.linea(5, 8, 6, 14, P.hueso);
    t.linea(13, 8, 12, 19, P.piedra);
  });
}

/** Vela de sebo en su platillo de barro, con la llama y la cera corrida. */
function vela(l: Lienzo): void {
  l.sombra(1, 27, 20, 9);
  parte(l, (t) => {
    t.elipse(2, 24, 17, 10, P.tejaSombra);
    t.elipse(2, 24, 17, 8, P.teja);
    t.elipse(4, 25, 13, 6, P.tejaSombra);
    t.rect(4, 24, 3, 1, P.tejaLuz);
  });
  parte(l, (t) => {
    t.rect(7, 13, 7, 15, P.cal);
    t.rect(7, 13, 2, 15, P.hueso);
    t.rect(12, 13, 2, 15, P.calSombra);
    t.elipse(7, 11, 7, 4, P.hueso);
    t.rect(8, 15, 2, 5, P.hueso);
    t.rect(12, 14, 2, 3, P.hueso);
    t.elipse(6, 27, 10, 3, P.calSombra);
  });
  l.rect(10, 10, 1, 3, P.linea);
  parte(l, (t) => {
    pol(t, [[10, 1], [13, 5], [13, 8], [11, 10], [9, 10], [8, 8], [8, 5]], P.fuego);
    pol(t, [[10, 3], [12, 7], [11, 9], [9, 9], [9, 6]], P.fuegoLuz);
    t.rect(10, 7, 1, 2, P.fuegoBlanco);
  }, P.brasa);
}

/** Un poroto colorado, de canto redondo. */
function poroto(l: Lienzo, x: number, y: number, parado = false): void {
  parte(l, (t) => {
    const [an, al] = parado ? [5, 7] : [7, 5];
    t.elipse(x, y, an, al, P.rojo);
    t.rect(x + an - 2, y + 2, 1, al - 3, P.rojoSombra);
    t.rect(x + 2, y + al - 1, an - 3, 1, P.rojoSombra);
    t.rect(x + 1, y + 1, 2, 1, P.rosado);
  });
}
function porotos(l: Lienzo): void {
  l.sombra(2, 9, 23, 11);
  poroto(l, 10, 2);
  poroto(l, 3, 7, true);
  poroto(l, 17, 6);
  poroto(l, 8, 11);
  poroto(l, 15, 12);
}

/** Peso de plata: canto, gráfila, las dos columnas y el brillo. */
function disco(l: Lienzo, x: number, y: number): void {
  parte(l, (t) => {
    t.elipse(x, y, 13, 13, P.piedraSombra);
    t.elipse(x, y, 12, 12, P.piedraLuz);
    t.elipse(x + 2, y + 2, 9, 9, P.piedra);
    t.elipse(x + 3, y + 3, 7, 7, P.piedraLuz);
    for (const dx of [4, 8]) t.rect(x + dx, y + 4, 1, 5, P.piedraSombra);
    t.rect(x + 6, y + 5, 1, 3, P.piedraSombra);
    t.rect(x + 2, y + 2, 2, 1, P.hueso);
    t.rect(x + 2, y + 3, 1, 2, P.hueso);
  });
}
function monedas(l: Lienzo): void {
  l.sombra(1, 11, 28, 12);
  // Una pila de cuatro, vista con el canto, y dos sueltas
  parte(l, (t) => {
    for (let i = 3; i >= 0; i--) {
      const y = 5 + i * 3;
      t.elipse(2, y + 2, 13, 8, P.piedraSombra);
      t.elipse(2, y, 13, 8, P.piedraLuz);
      t.rect(2, y + 4, 13, 1, i ? P.piedraSombra : P.piedraLuz);
    }
    t.elipse(4, 6, 9, 5, P.piedra);
    t.elipse(5, 7, 7, 3, P.piedraLuz);
    t.rect(4, 6, 3, 1, P.hueso);
  });
  disco(l, 15, 2);
  disco(l, 13, 10);
}

// ───────────────────────── El patio de la pulpería ─────────────────────────

/** Banco de tablón: asiento grueso y dos patas abiertas. */
function banco(l: Lienzo, x: number, y: number): void {
  parte(l, (t) => { palo(t, x + 1, y + 4, 2, 6); palo(t, x + 10, y + 4, 2, 6); });
  parte(l, (t) => {
    t.rect(x, y, 13, 3, P.madera);
    t.rect(x, y, 13, 1, P.maderaLuz);
    t.rect(x, y + 3, 13, 2, P.maderaSombra);
  });
}

export function mesita(l: Lienzo): void {
  l.sombra(1, 28, 54, 11);
  banco(l, 2, 24);
  banco(l, 41, 24);
  parte(l, (t) => { for (const x of [17, 36]) palo(t, x, 24, 3, 13); t.rect(20, 29, 16, 2, P.maderaSombra); });
  parte(l, (t) => {
    pol(t, [[16, 14], [40, 14], [43, 24], [13, 24]], P.madera);
    t.rect(16, 14, 24, 1, P.maderaLuz);
    for (const y of [17, 20]) t.rect(14, y, 29, 1, P.maderaSombra);
    t.rect(13, 24, 30, 3, P.maderaSombra);
    t.rect(13, 24, 30, 1, P.maderaLuz);
  });
  // Naipes tirados: dos boca arriba y el mazo
  const naipe = (x: number, y: number, marca: number): void =>
    parte(l, (t) => { t.rect(x, y, 4, 5, P.hueso); t.rect(x + 1, y + 2, 2, 2, marca); });
  naipe(20, 16, P.rojo);
  naipe(25, 17, P.azul);
  parte(l, (t) => { t.rect(33, 17, 4, 4, P.rojoSombra); t.rect(33, 17, 4, 1, P.hueso); t.punto(34, 19, P.flor); });
}

/** La cancha: tierra pisada y la raya al medio. Va en el piso, sin contorno. */
/** El suelo pisado alrededor de la cancha. Se repite: todo se calcula en redondo. */
function pasto(l: Lienzo): void {
  const v = (x: number, y: number, k: number): number => azar((x + 64) % 64, (y + 64) % 64, k);
  l.rect(0, 0, 64, 64, P.pastoSombra);
  const pone = (x: number, y: number, q: number): void => l.punto((x + 64) % 64, (y + 64) % 64, q);
  // Manchones de pasto más claro, de bordes desparejos.
  for (const [cx, cy, r] of [[14, 12, 11], [46, 26, 13], [22, 46, 12], [56, 56, 8]] as const)
    for (let y = -r; y <= r; y++) for (let x = -r * 2; x <= r * 2; x++) if ((x / 2) ** 2 + y * y < r * r * (0.7 + 0.5 * v((cx + x) >> 1, cy + y, 621))) pone(cx + x, cy + y, P.pasto);
  // Matitas de tres hojas y algún terrón.
  for (let i = 0; i < 16; i++) {
    const x = Math.floor(azar(i, 1, 622) * 64), y = Math.floor(azar(i, 2, 622) * 64);
    if (i % 4 === 3) { pone(x, y, P.tierraSombra); pone(x + 1, y, P.tierraSombra); continue; }
    for (const [dx, dy] of [[0, 0], [-1, -1], [1, -1], [0, -1], [2, -2]] as const) pone(x + dx, y + dy, i % 2 ? P.pastoLuz : P.hojaSombra);
  }
}
function cancha(l: Lienzo): void {
  for (let y = 1; y < 31; y++)
    for (let x = 1; x < 95; x++) {
      const dx = Math.abs(x + 0.5 - 48) / 47;
      const dy = Math.abs(y + 0.5 - 16) / 15;
      const r = dx ** 4 + dy ** 4 + (azar(x >> 2, y >> 2, 611) - 0.5) * 0.3;
      if (r > 1) continue;
      const n = azar(x >> 1, y, 612);
      l.punto(x, y, r > 0.75 ? P.tierraSombra : n < 0.07 ? P.tierraSombra : n > 0.93 ? P.tierraLuz : P.tierra);
    }
  // La raya, marcada con la punta del cuchillo
  for (let y = 3; y < 29; y++) {
    const x = 47 + (azar(y >> 2, 1, 613) < 0.3 ? 1 : 0);
    l.punto(x - 1, y, P.tierraSombra);
    l.rect(x, y, 2, 1, P.tierraHonda);
    l.punto(x + 2, y, P.tierraLuz);
  }
  // Los pozos que va dejando la taba, de un lado y del otro
  for (const [x, y] of [[15, 12], [22, 20], [68, 9], [76, 18], [62, 22], [81, 12], [30, 14]] as Pt[]) {
    l.rect(x, y, 4, 1, P.tierraHonda);
    l.rect(x + 1, y + 1, 3, 1, P.tierraSombra);
    l.rect(x, y + 2, 4, 1, P.tierraLuz);
  }
}

/** El barril de la puerta, con los vasos y el porrón encima. */
function barrilVasos(l: Lienzo): void {
  // El barril de siempre, ensanchado para que la tapa aguante todo
  l.pegar(dibujarObjeto('barril', 0), 5, 10);
  const vasito = (x: number, y: number): void =>
    parte(l, (t) => { t.rect(x, y, 3, 4, P.piedraLuz); t.rect(x, y + 2, 3, 2, P.fuegoLuz); t.punto(x, y, P.hueso); });
  // Porrón de barro: panza redonda, cuello corto y el asa calada
  parte(l, (t) => {
    t.elipse(8, 4, 9, 10, P.tierra);
    t.rect(11, 2, 3, 3, P.tierraSombra);
    t.rect(10, 1, 5, 1, P.tierra);
    t.rect(10, 6, 1, 4, P.tierraLuz);
    t.rect(15, 7, 1, 4, P.tierraSombra);
    t.rect(10, 12, 5, 1, P.tierraSombra);
    trazo(t, [[14, 2], [17, 3], [18, 5], [16, 7]], P.tierraSombra);
  });
  vasito(3, 11);
  vasito(18, 12);
}

// ───────────────────────── Íconos de bolsa ─────────────────────────

/** Botella de vidrio oscuro, con tapón de corcho y un tiento al cuello; la caña se ve adentro. */
function botella(l: Lienzo): void {
  parte(l, (t) => {
    t.rect(7, 2, 3, 5, P.hojaSombra);
    pol(t, [[7, 5], [10, 5], [12, 8], [12, 15], [5, 15], [5, 8]], P.hojaSombra);
    t.rect(6, 10, 5, 4, P.pajaSombra);
    t.rect(6, 10, 5, 1, P.fuegoLuz);
    t.rect(6, 7, 1, 7, P.hojaLuz);
    t.rect(7, 2, 1, 4, P.hojaLuz);
    t.rect(11, 8, 1, 7, P.hojaHonda);
    t.rect(7, 4, 3, 1, P.tierraLuz);
    t.rect(7, 1, 3, 2, P.maderaLuz);
    t.punto(9, 2, P.madera);
  });
}

/** Tres naipes abiertos en abanico. */
function mazo(l: Lienzo): void {
  const carta = (pts: Pt[], marca: Pt, color: number): void =>
    parte(l, (t) => {
      pol(t, pts, P.hueso);
      t.rect(marca[0], marca[1], 2, 2, color);
    });
  carta([[1, 4], [6, 2], [9, 12], [4, 14]], [3, 5], P.azul);
  carta([[5, 2], [11, 2], [11, 13], [5, 13]], [7, 4], P.hoja);
  carta([[10, 2], [15, 4], [12, 14], [7, 12]], [11, 6], P.rojo);
  l.rect(9, 9, 2, 2, P.flor);
}

// ───────────────────────── Lo que se suma al atlas ─────────────────────────

export const ITEMS6: Extra[] = [hoja('item-cana', 16, 16, botella), hoja('item-naipes', 16, 16, mazo)];

export const ETAPA6: Extra[] = [
  hoja('taba-suerte', 24, 24, suerte),
  hoja('taba-culo', 24, 24, culo),
  hoja('taba-costado', 24, 24, costado),
  hoja('taba-pinino', 24, 24, pinino),
  ...[0, 1, 2].map((p) => hoja(`taba-gira-${p}`, 24, 24, (l) => girando(l, p))),
  hoja('mesa-tablas', 64, 64, tablas),
  hoja('mesa-pasto', 64, 64, pasto),
  hoja('vaso', 20, 25, vaso),
  hoja('vela', 22, 35, vela),
  hoja('poroto', 9, 7, (l) => poroto(l, 1, 1)),
  hoja('porotos-5', 28, 21, porotos),
  hoja('moneda', 15, 15, (l) => disco(l, 1, 1)),
  hoja('monedas', 31, 25, monedas),
  hoja('cancha-taba', 96, 32, cancha),
  hoja('barril-vasos', 26, 34, barrilVasos),
  ...ITEMS6,
];
