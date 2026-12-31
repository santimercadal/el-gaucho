/** El trazo común de los dibujos planos, y los frentes de los edificios que iso/fachada.ts proyecta sobre los volúmenes. */
import { Lienzo, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { TIPOS } from '../../src/sim/mapa.ts';
import { guaco, marcela } from './etapa5.ts';
import { alto, barraca, casona, comedias, fuerte } from './ciudad-casas.ts';
import { cabildo, matriz } from './ciudad-mayores.ts';
import { azotea, capilla, cardo, iglesia, porton } from './pais.ts';

export type Pt = [number, number];

/** Polígono relleno (se prueba el centro de cada píxel). */
export function pol(l: Lienzo, pts: Pt[], color: number): void {
  const ys = pts.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    const cy = y + 0.5;
    const cortes: number[] = [];
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length]!;
      if (a[1] <= cy !== b[1] <= cy) cortes.push(a[0] + ((cy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    });
    cortes.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cortes.length; i += 2)
      for (let x = Math.ceil(cortes[i]! - 0.5); x + 0.5 <= cortes[i + 1]!; x++) l.punto(x, y, color);
  }
}
/** Cambia color solo sobre píxeles ya opacos (para manchas y detalles que no salen de la silueta). */
export function tenir(l: Lienzo, x: number, y: number, color: number): void {
  if (l.leer(x, y) >>> 24 === 255) l.punto(x, y, color);
}
/** Luz arriba a la izquierda, sombra abajo a la derecha, sobre los píxeles del color base. */
export function volumen(l: Lienzo, base: number, luz: number, sombra: number, ancho = 2): void {
  const lleno = (x: number, y: number) => l.leer(x, y) >>> 24 === 255;
  const cambios: [number, number, number][] = [];
  for (let y = 0; y < l.al; y++)
    for (let x = 0; x < l.an; x++) {
      if (l.leer(x, y) !== base) continue;
      if (!lleno(x, y + ancho) || !lleno(x + ancho, y)) cambios.push([x, y, sombra]);
      else if (!lleno(x, y - ancho) || !lleno(x - ancho, y)) cambios.push([x, y, luz]);
    }
  for (const [x, y, q] of cambios) l.punto(x, y, q);
}
/** Dibuja una pieza aparte, la contornea y la apoya: así queda una línea entre piezas. */
export function parte(dest: Lienzo, fn: (t: Lienzo) => void, linea: number = P.linea): void {
  const t = new Lienzo(dest.an, dest.al);
  fn(t);
  dest.pegar(t.contorno(linea), 0, 0);
}

/** Poste vertical de madera de 'an' píxeles de ancho (sin contorno). */
export function palo(l: Lienzo, x: number, y: number, an: number, al: number): void {
  l.rect(x, y, an, al, P.madera);
  l.rect(x, y, 1, al, P.maderaLuz);
  if (an > 2) l.rect(x + an - 1, y, 1, al, P.maderaSombra);
  l.rect(x, y, an, 1, P.maderaLuz);
}

// ───────────────────────── Techos de paja ─────────────────────────

/**
 * Techo a cuatro aguas: cumbrera de cx1 a cx2 en 'arriba', alero de x1 a x2 en 'abajo'.
 * La paja va en capas con flecos; el faldón derecho en sombra y el izquierdo con luz.
 */
function techo(l: Lienzo, x1: number, x2: number, cx1: number, cx2: number, arriba: number, abajo: number, semilla: number): void {
  parte(l, (t) => {
    pol(t, [[cx1, arriba], [cx2, arriba], [x2, abajo - 2], [x2, abajo], [x1, abajo], [x1, abajo - 2]], P.paja);
    const alto = abajo - arriba;
    const capa = Math.floor((alto - 4) / 3);
    for (let y = arriba; y < abajo; y++)
      for (let x = x1; x < x2; x++) {
        if (t.leer(x, y) !== P.paja) continue;
        const f = (y - arriba) / alto;
        const izq = x < cx1 - (cx1 - x1) * f + 1;
        const der = x >= cx2 + (x2 - cx2) * f - 1;
        const base = der ? P.pajaSombra : izq ? P.pajaLuz : P.paja;
        const claro = der ? P.paja : P.pajaLuz;
        const oscuro = der ? P.pajaHonda : P.pajaSombra;
        // Fleco irregular: cada mechón de 3 px baja 0, 1 o 2 píxeles.
        const mechon = Math.floor((x + semilla) / 3);
        const yy = y - arriba - 5 - Math.floor(azar(mechon, 0, semilla) * 2.4);
        const k = ((yy % capa) + capa) % capa;
        let q = base;
        if (yy >= 0 && k === 0) q = oscuro;
        else if (yy >= 0 && k === 1) q = oscuro;
        else if (k === capa - 1) q = claro;
        else if (k < capa - 1 && (x + semilla) % 3 === 0 && azar(mechon, Math.floor(yy / capa), semilla + 5) < 0.4 && k > 2 && k < capa - 3) q = oscuro;
        if (y >= abajo - 2) q = P.pajaHonda;
        t.punto(x, y, q);
      }
    // Limatesas
    t.linea(cx1, arriba + 3, x1 + 2, abajo - 4, P.pajaSombra);
    t.linea(cx2 - 1, arriba + 3, x2 - 3, abajo - 4, P.pajaHonda);
  });
  // Cumbrera atada
  parte(l, (t) => {
    t.rect(cx1 - 1, arriba - 1, cx2 - cx1 + 2, 5, P.pajaSombra);
    t.rect(cx1 - 1, arriba - 1, cx2 - cx1 + 2, 2, P.paja);
    for (let x = cx1 + 2; x < cx2 - 2; x += 7) {
      t.rect(x, arriba - 1, 2, 5, P.maderaSombra);
      t.punto(x, arriba - 1, P.madera);
    }
  });
}

function puerta(l: Lienzo, x: number, y: number, an: number, al: number): void {
  l.rect(x - 2, y - 2, an + 4, al + 2, P.linea);
  l.rect(x - 1, y - 1, an + 2, al + 1, P.maderaLuz);
  l.rect(x, y, an, al, P.madera);
  for (let i = 3; i < an; i += 4) l.rect(x + i, y, 1, al, P.maderaSombra);
  l.rect(x, y, an, 3, P.maderaHonda); // sombra del alero sobre el vano
  l.rect(x, y + al - 6, an, 1, P.maderaSombra);
  l.rect(x + an - 3, y + Math.floor(al / 2), 2, 2, P.linea);
  l.rect(x - 2, y + al - 2, an + 4, 2, P.tierraHonda); // el zócalo sigue en el umbral
}
function ventana(l: Lienzo, x: number, y: number, an: number, al: number): void {
  l.rect(x - 2, y - 2, an + 4, al + 4, P.linea);
  l.rect(x - 1, y - 1, an + 2, al + 2, P.maderaLuz);
  l.rect(x, y, an, al, P.maderaHonda);
  for (let i = 2; i < an; i += 4) l.rect(x + i, y, 1, al, P.piedra);
  l.rect(x, y + Math.floor(al / 2), an, 1, P.piedraSombra);
  l.rect(x - 2, y + al + 2, an + 4, 2, P.maderaSombra);
  l.rect(x - 2, y + al + 1, an + 4, 1, P.maderaLuz);
}

// ───────────────────────── Construcciones ─────────────────────────

function pulperia(l: Lienzo, v: number): void {
  l.sombra(2, 82, 124, 14);
  // Paredes encaladas
  parte(l, (t) => {
    t.rect(8, 48, 112, 46, P.cal);
    t.rect(8, 48, 112, 8, P.calHonda); // sombra del alero
    t.rect(8, 56, 112, 2, P.calSombra);
    t.rect(112, 58, 8, 36, P.calSombra);
    t.rect(8, 58, 2, 30, P.hueso);
    t.rect(8, 88, 112, 6, P.tierraSombra); // zócalo
    t.rect(8, 88, 112, 1, P.tierra);
    t.rect(8, 92, 112, 2, P.tierraHonda);
    // Revoque saltado
    for (const [x, y] of [[13, 80], [46, 66], [108, 76]] as Pt[]) {
      t.rect(x, y, 5, 2, P.calSombra);
      t.rect(x + 1, y + 2, 3, 1, P.calSombra);
      t.rect(x + 1, y, 3, 1, P.tierra);
    }
  });
  puerta(l, 30, 64, 16, 30);
  ventana(l, 14, 66, 8, 10);
  techo(l, 3, 125, 24, 104, 14, 55, 3 + v);
  // Mostrador enrejado bajo la enramada
  l.rect(66, 63, 40, 21, P.linea);
  l.rect(67, 64, 38, 19, P.maderaHonda);
  // Estantes con botellas y porrones
  for (let i = 0; i < 7; i++) {
    const q = [P.hojaSombra, P.rojoSombra, P.calSombra, P.azul, P.paja, P.hojaSombra, P.tierra][(i + v * 3) % 7]!;
    l.rect(70 + i * 5, 66, 1, 2, q);
    l.rect(69 + i * 5, 68, 3, 4, q);
  }
  l.rect(67, 72, 38, 1, P.madera);
  for (let x = 71; x < 105; x += 6) l.rect(x, 64, 1, 19, P.piedra);
  l.rect(67, 75, 38, 1, P.piedraSombra);
  l.rect(64, 83, 44, 1, P.linea);
  l.rect(64, 84, 44, 2, P.maderaLuz);
  l.rect(64, 86, 44, 2, P.maderaSombra);
  // Enramada: horcones y techo de ramas, más bajo y adelante
  for (const x of [58, 116]) parte(l, (t) => { palo(t, x, 62, 4, 32); t.rect(x - 1, 62, 6, 2, P.madera); });
  parte(l, (t) => {
    pol(t, [[57, 48], [121, 48], [126, 60], [52, 60]], P.hoja);
    for (let y = 48; y < 60; y++)
      for (let x = 50; x < 126; x++) {
        if (t.leer(x, y) !== P.hoja) continue;
        const n = azar(Math.floor((x + (y >> 1) * 2) / 4), y >> 2, 9 + v);
        const q = n < 0.3 ? P.seco : n < 0.55 ? P.secoSombra : n < 0.85 ? P.pajaSombra : P.paja;
        t.punto(x, y, (y & 3) === 3 ? P.pajaHonda : q);
      }
    for (let x = 53; x < 125; x += 1) if (azar(x >> 1, 1, 4) < 0.5) t.punto(x, 60, P.pajaHonda);
    t.rect(52, 59, 74, 1, P.maderaSombra);
  });
  // Banderola: señal de que hay caña y yerba
  parte(l, (t) => {
    palo(t, 13, 4, 2, 36);
  });
  // Paño liso, sin franjas: colorado o blanco.
  parte(l, (t) => {
    pol(t, [[15, 3], [24, 3], [30, 5], [30, 13], [23, 12], [15, 13]], v ? P.hueso : P.rojo);
    pol(t, [[15, 11], [23, 10], [30, 11], [30, 13], [23, 12], [15, 13]], v ? P.calSombra : P.rojoSombra);
  });
}

// ───────────────────────── Árboles y plantas ─────────────────────────

/** Una brizna curva que se afina hacia la punta. */
export function brizna(l: Lienzo, x0: number, y0: number, x1: number, y1: number, color: number, punta: number, ancho = 2): void {
  const mx = x0 + (x1 - x0) * 0.25;
  const my = y1 + (y0 - y1) * 0.3;
  for (let k = 0; k <= 24; k++) {
    const t = k / 24;
    const x = Math.round((1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1);
    const y = Math.round((1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1);
    l.punto(x, y, t > 0.72 ? punta : color);
    if (ancho > 1 && t < 0.55) l.punto(x + 1, y, color);
  }
}

// ───────────────────────── Árboles y plantas de la etapa 3 ─────────────────────────

/** Los frentes que se proyectan sobre los volúmenes (iso/fachada.ts) y los yuyos, que van parados. Lo demás es todo modelo. */
const DIBUJOS = { pulperia, cardo, capilla, iglesia, azotea, porton, marcela, guaco, alto, barraca, cabildo, casona, comedias, fuerte, matriz };
export type Plano = keyof typeof DIBUJOS;
export function dibujarObjeto(tipo: Plano, variante: number): Lienzo {
  const l = new Lienzo(TIPOS[tipo].an, TIPOS[tipo].al);
  DIBUJOS[tipo](l, variante);
  return l;
}
