/** Lo que se levanta: las casas en tres capas, el rancho a medio hacer, las obras del campo y los muebles. */
import { Lienzo, SOMBRA, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { copa, dibujarObjeto, guijarro, palo, parte, pol, tenir, volumen, type Pt } from './objetos.ts';
import type { Extra } from './extras.ts';

function hoja(nombre: string, an: number, al: number, fn: (l: Lienzo) => void): Extra {
  return { nombre, dibujar: () => { const l = new Lienzo(an, al); fn(l); return l; } };
}
/** Palo tendido o inclinado, de 2 a 4 px, con la cara de abajo en sombra. */
function vara(t: Lienzo, x0: number, y0: number, x1: number, y1: number, grosor = 3): void {
  t.linea(x0, y0, x1, y1, P.madera, grosor);
  t.linea(x0, y0, x1, y1, P.maderaLuz);
  t.linea(x0 + grosor - 1, y0, x1 + grosor - 1, y1, P.maderaSombra);
}
/** Horcón: poste con horqueta arriba. */
function horcon(l: Lienzo, x: number, y: number, al: number): void {
  parte(l, (t) => {
    palo(t, x, y + 2, 4, al - 2);
    t.rect(x - 1, y, 2, 3, P.maderaLuz);
    t.rect(x + 3, y, 2, 3, P.maderaSombra);
    t.rect(x, y + 2, 4, 2, P.madera);
    for (let j = y + 6; j < y + al - 3; j += 7) t.rect(x + 1 + (j & 1), j, 1, 3, P.maderaSombra);
  });
}
const atadura = (l: Lienzo, x: number, y: number): void => { l.rect(x, y, 4, 2, P.tierraSombra); l.rect(x, y, 2, 1, P.tierraLuz); };

// ───────────────────────── Casa: fondo, frente y techo ─────────────────────────
// Cuadro de 132×100 con el punto de la casa en (66, 98). Las medidas salen de PAREDES.

const AN = 132;
const AL = 100;
/** Fila hasta donde llega la pared del frente cortada (sin techo). */
const CORTE = 80;
const PIE = 97;
const PUERTA = { x0: 56, x1: 76 };

/** Adobe revocado. Depende solo de la posición: lo que pone el techo calza con lo del frente. */
function adobe(t: Lienzo, x0: number, x1: number, y0: number, y1: number): void {
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const fila = Math.floor((y - 1) / 6);
      let q: number = P.tierra;
      if ((y - 1) % 6 === 0 || ((x + (fila & 1) * 7) % 14 === 0)) q = P.tierraSombra;
      else if (azar(x >> 2, y >> 1, 201) < 0.1) q = P.tierraLuz;
      if (x >= 110) q = q === P.tierraLuz ? P.tierra : P.tierraSombra;
      if (x >= 110 && (y - 1) % 6 === 0) q = P.tierraHonda;
      if (y >= PIE - 4) q = y >= PIE - 1 ? P.tierraHonda : P.tierraSombra;
      t.punto(x, y, q);
    }
}
/** Los dos tramos de pared del frente, desde la fila 'arriba', con sus horcones. */
function pared(l: Lienzo, arriba: number, abajo: number): void {
  parte(l, (t) => {
    adobe(t, 10, PUERTA.x0, arriba, abajo);
    adobe(t, PUERTA.x1, 122, arriba, abajo);
  });
  for (const x of [8, 53, 76, 120])
    parte(l, (t) => palo(t, x, arriba, 4, abajo - arriba));
}

const casaFondo = (l: Lienzo): void => {
  l.sombra(1, 80, 130, 19);
  // Piso de tierra apisonada
  parte(l, (t) => {
    t.rect(14, 40, 104, PIE - 40, P.tierra);
    for (let y = 40; y < PIE; y++)
      for (let x = 14; x < 118; x++) {
        const n = azar(x >> 1, y, 211);
        if (n < 0.035) t.punto(x, y, P.tierraSombra);
        else if (n > 0.975) t.punto(x, y, P.tierraLuz);
        // La sombra de la pared del fondo y del costado izquierdo
        if (y < 53 || x < 21) t.punto(x, y, n < 0.08 ? P.tierraHonda : P.tierraSombra);
      }
    // Un cuero de alfombra junto al catre
    pol(t, [[72, 62], [78, 59], [92, 60], [98, 58], [99, 66], [95, 72], [98, 76], [90, 75], [78, 77], [72, 73], [75, 68]], P.madera);
    volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 2);
    t.elipse(80, 63, 12, 9, P.maderaLuz);
  });
  // Pared del fondo, vista por dentro
  parte(l, (t) => {
    t.rect(10, 22, 112, 27, P.calSombra);
    for (let y = 22; y < 49; y++)
      for (let x = 10; x < 122; x++) {
        if (azar(x >> 2, y >> 1, 221) < 0.09) t.punto(x, y, P.cal);
        if (y < 27) t.punto(x, y, P.calHonda);
        if (y >= 45) t.punto(x, y, y >= 47 ? P.tierraHonda : P.tierraSombra);
      }
    // Revoque saltado: se ve el adobe
    for (const [x, y] of [[24, 36], [96, 31]] as Pt[]) { t.rect(x, y, 8, 4, P.tierra); t.rect(x + 1, y + 4, 5, 2, P.tierra); t.rect(x, y, 8, 1, P.tierraSombra); }
  });
  // Ventanuco, ristra de ajos y un atado de yuyos
  parte(l, (t) => { t.rect(58, 28, 16, 12, P.maderaLuz); t.rect(60, 30, 12, 8, P.maderaHonda); t.rect(65, 30, 2, 8, P.madera); t.rect(58, 39, 16, 2, P.maderaSombra); });
  parte(l, (t) => { t.rect(44, 25, 1, 4, P.pajaSombra); for (let j = 0; j < 4; j++) t.elipse(42 + (j & 1) * 2, 28 + j * 3, 4, 4, j & 1 ? P.calSombra : P.hueso); });
  parte(l, (t) => { t.rect(84, 25, 1, 4, P.tierraHonda); pol(t, [[83, 28], [87, 28], [90, 38], [80, 38]], P.hojaSombra); for (const x of [82, 85, 88]) t.linea(85, 29, x, 37, P.hoja); });
  // Coronamiento y costados: la pared cortada, vista desde arriba
  parte(l, (t) => {
    t.rect(10, 18, 112, 5, P.tierra);
    t.rect(10, 18, 112, 1, P.tierraLuz);
    t.rect(10, 22, 112, 1, P.tierraSombra);
    for (const x of [10, 116]) {
      t.rect(x, 18, 6, PIE - 18, P.tierra);
      t.rect(x, 22, 2, PIE - 22, x === 10 ? P.tierraLuz : P.tierra);
      t.rect(x + 4, 22, 2, PIE - 22, P.tierraSombra);
      for (let y = 30; y < PIE; y += 11) t.rect(x + 1, y, 4, 1, P.tierraSombra);
    }
  });
  for (const x of [8, 120]) parte(l, (t) => { t.rect(x, 17, 4, 7, P.madera); t.rect(x, 17, 4, 2, P.maderaLuz); t.rect(x + 3, 19, 1, 5, P.maderaSombra); });
};

const casaFrente = (l: Lienzo): void => {
  pared(l, CORTE, PIE);
  // Donde se cortó la pared: el grueso del adobe, visto desde arriba
  for (const [x0, x1] of [[12, 53], [80, 120]] as Pt[]) {
    l.rect(x0, CORTE, x1 - x0, 3, P.tierraLuz);
    l.rect(x0, CORTE + 3, x1 - x0, 1, P.tierraHonda);
    for (let x = x0 + 4; x < x1; x += 9) l.rect(x, CORTE + 1, 2, 1, P.tierra);
  }
  for (const x of [8, 53, 76, 120]) { l.rect(x, CORTE, 4, 3, P.maderaLuz); l.rect(x + 1, CORTE + 1, 2, 1, P.tierraLuz); }
};

const casaTecho = (l: Lienzo): void => {
  // La pared hasta el alero, y el vano oscuro de la puerta
  l.rect(PUERTA.x0, 62, PUERTA.x1 - PUERTA.x0, PIE - 62, P.maderaHonda);
  pared(l, 60, PIE);
  l.rect(PUERTA.x0, PIE, PUERTA.x1 - PUERTA.x0, 1, P.linea);
  l.rect(PUERTA.x0, PIE - 2, PUERTA.x1 - PUERTA.x0, 2, P.tierraHonda);
  // Cuero corrido como puerta
  parte(l, (t) => {
    pol(t, [[57, 70], [67, 70], [65, 80], [68, 92], [64, 90], [61, 94], [57, 92]], P.madera);
    volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 2);
    t.linea(61, 73, 60, 87, P.maderaSombra);
  });
  // Dintel
  parte(l, (t) => { t.rect(51, 68, 30, 3, P.madera); t.rect(51, 68, 30, 1, P.maderaLuz); });
  // Ventanita con rejas
  parte(l, (t) => { t.rect(27, 74, 14, 11, P.maderaLuz); t.rect(29, 76, 10, 7, P.maderaHonda); for (const x of [31, 35]) t.rect(x, 76, 1, 7, P.piedra); t.rect(27, 84, 14, 2, P.maderaSombra); });
  // Sombra del alero
  for (let y = 62; y < 71; y++)
    for (let x = 9; x < 124; x++) {
      const q = l.leer(x, y);
      if (y < 70 && (q === P.tierra || q === P.tierraLuz)) l.punto(x, y, P.tierraSombra);
      else if (y < 70 && q === P.tierraSombra) l.punto(x, y, P.tierraHonda);
    }
  // Techo a dos aguas: el faldón de atrás asoma sobre la cumbrera
  parte(l, (t) => {
    pol(t, [[13, 4], [119, 4], [125, 17], [7, 17]], P.pajaSombra);
    for (let y = 4; y < 17; y++)
      for (let x = 4; x < 128; x++) {
        if (t.leer(x, y) !== P.pajaSombra) continue;
        const m = Math.floor(x / 3);
        const k = (y + Math.floor(azar(m, 0, 231) * 3)) % 6;
        t.punto(x, y, k === 0 ? P.pajaHonda : k === 1 || (x % 3 === 0 && azar(x, y >> 2, 232) < 0.3) ? P.pajaSombra : x < 46 ? P.paja : P.pajaSombra);
      }
  });
  parte(l, (t) => {
    pol(t, [[9, 15], [123, 15], [130, 63], [130, 66], [2, 66], [2, 63]], P.paja);
    for (let y = 15; y < 66; y++)
      for (let x = 1; x < 131; x++) {
        if (t.leer(x, y) !== P.paja) continue;
        const m = Math.floor(x / 3);
        const yy = y - 19 - Math.floor(azar(m, 0, 233) * 3);
        const k = ((yy % 12) + 12) % 12;
        // El paso de la luz a la sombra va salpicado, sin una raya derecha
        const lado = x + Math.floor(azar(m, y >> 2, 237) * 22) - 11;
        const [base, claro, oscuro] = lado < 36 ? [P.pajaLuz, P.pajaLuz, P.paja] : lado > 98 ? [P.pajaSombra, P.paja, P.pajaHonda] : [P.paja, P.pajaLuz, P.pajaSombra];
        let q = base;
        if (yy >= 0 && k < 2) q = k === 0 && lado >= 36 ? P.pajaHonda : oscuro;
        else if (k === 11) q = claro;
        else if (k > 3 && k < 10 && x % 3 === 0 && azar(m, Math.floor(yy / 12), 234) < 0.55) q = oscuro;
        else if (k > 2 && x % 3 === 1 && azar(m, Math.floor(yy / 12), 235) < 0.25) q = claro;
        if (y >= 63) q = x % 2 ? P.pajaHonda : P.pajaSombra;
        t.punto(x, y, q);
      }
    // Flecos del alero
    for (let x = 3; x < 129; x++) if (azar(x, 2, 236) < 0.5) t.punto(x, 66, P.pajaHonda);
    // Los dos bordes de las puntas
    t.linea(9, 16, 3, 61, P.pajaLuz, 2);
    t.linea(121, 16, 127, 61, P.pajaHonda, 3);
  });
  // Cumbrera atada
  parte(l, (t) => {
    t.rect(7, 12, 118, 7, P.pajaSombra);
    t.rect(7, 12, 118, 3, P.paja);
    t.rect(7, 12, 38, 2, P.pajaLuz);
    for (let x = 14; x < 118; x += 14) { vara(t, x, 11, x + 4, 19, 2); vara(t, x + 4, 11, x, 19, 2); }
    t.rect(7, 15, 118, 1, P.maderaSombra);
  });
};

// ───────────────────────── Rancho a medio hacer ─────────────────────────

/** Quincha: varas paradas, juntas, atadas con dos o tres travesaños. */
function quincha(t: Lienzo, x0: number, x1: number, y0: number, y1: number): void {
  for (let x = x0; x < x1; x++) {
    const k = (x - x0) % 4;
    const alto = y0 + Math.floor(azar((x - x0) >> 2, 1, 241) * 3);
    if (k === 3) t.rect(x, y0 + 4, 1, y1 - y0 - 4, P.maderaHonda);
    else t.rect(x, alto, 1, y1 - alto, k === 0 ? P.maderaLuz : k === 1 ? P.madera : P.maderaSombra);
  }
  for (let y = y0 + 4; y < y1 - 3; y += 9) { t.rect(x0, y, x1 - x0, 1, P.tierraSombra); t.rect(x0, y + 1, x1 - x0, 1, P.maderaHonda); }
}
/** La planta marcada en el suelo: la zanja de las paredes y la tierra pisada. */
function zanja(l: Lienzo): void {
  // La tierra ya sin pasto, donde va el piso
  for (let y = 47; y < 95; y++)
    for (let x = 13; x < 119; x++) {
      const n = azar(x >> 1, y, 242);
      const borde = Math.min(x - 13, 118 - x, y - 47, 94 - y);
      if (borde < 3 && n < 0.45) continue;
      l.punto(x, y, n < 0.09 ? P.tierraSombra : n > 0.93 ? P.tierraLuz : P.tierra);
    }
  l.rect(12, 46, 108, 2, P.tierraHonda);
  l.rect(12, 48, 108, 1, P.tierraSombra);
  for (const x of [12, 118]) { l.rect(x, 46, 2, 50, P.tierraHonda); l.rect(x + 2, 48, 1, 46, P.tierraSombra); }
  for (const [x0, x1] of [[12, 56], [76, 120]] as Pt[]) { l.rect(x0, 94, x1 - x0, 2, P.tierraHonda); l.rect(x0, 93, x1 - x0, 1, P.tierraSombra); }
}
function obra(etapa: 1 | 2 | 3): (l: Lienzo) => void {
  return (l) => {
    l.sombra(6, 82, 120, 16);
    zanja(l);
    const atras = () => {
      for (const x of [10, 64, 118]) horcon(l, x, x === 64 ? 22 : 24, x === 64 ? 26 : 25);
    };
    if (etapa === 3) {
      // Fondo y costados de varas entrelazadas, embarrados hasta media altura
      parte(l, (t) => {
        quincha(t, 12, 120, 27, 48);
        pol(t, [[12, 35], [30, 33], [44, 38], [60, 36], [78, 31], [96, 34], [120, 30], [120, 48], [12, 48]], P.tierra);
        for (let x = 14; x < 118; x += 9) t.rect(x, 41 + (x % 5), 4, 1, P.tierraSombra);
        t.rect(12, 46, 108, 2, P.tierraSombra);
      });
    }
    atras();
    // Horcones del medio, los de la cumbrera
    for (const x of [10, 118]) horcon(l, x, 14, 58);
    if (etapa === 3)
      parte(l, (t) => {
        for (const x of [11, 116]) {
          t.rect(x, 44, 5, 50, P.tierra);
          t.rect(x + 3, 44, 2, 50, P.tierraSombra);
          for (let y = 48; y < 92; y += 8) t.rect(x, y, 5, 1, P.maderaSombra);
        }
      });
    if (etapa >= 2) {
      parte(l, (t) => vara(t, 12, 26, 118, 26, 3));
      parte(l, (t) => vara(t, 8, 15, 122, 15, 4));
      // Tijeras: de la cumbrera a los aleros, para atrás y para adelante
      for (const x of [20, 46, 84, 108]) {
        parte(l, (t) => vara(t, x, 17, x - 3, 28, 2));
        parte(l, (t) => vara(t, x, 17, x + 3, 66, 2));
      }
      for (const x of [13, 65, 119]) atadura(l, x - 1, 16);
    }
    if (etapa === 3) {
      for (const [x0, x1, s] of [[12, 56, 0], [76, 120, 1]] as number[][])
        parte(l, (t) => {
          quincha(t, x0!, x1!, 69, 96);
          const barro: Pt[] = s
            ? [[x0!, 86], [x0! + 14, 80], [x0! + 26, 84], [x1!, 72], [x1!, 96], [x0!, 96]]
            : [[x0!, 74], [x0! + 18, 76], [x0! + 30, 88], [x1!, 83], [x1!, 96], [x0!, 96]];
          pol(t, barro, P.tierra);
          volumen(t, P.tierra, P.tierraLuz, P.tierraSombra, 2);
          for (let x = x0! + 5; x < x1! - 4; x += 8) t.rect(x, 89 + (x % 4), 4, 1, P.tierraSombra);
          t.rect(x0!, 94, x1! - x0!, 2, P.tierraSombra);
        });
    }
    // Horcones del frente y las soleras
    for (const x of [10, 118]) horcon(l, x, 66, 30);
    for (const x of [52, 76]) horcon(l, x, 66, 30);
    if (etapa >= 2) {
      parte(l, (t) => vara(t, 8, 67, 122, 67, 3));
      for (const x of [11, 53, 77, 119]) atadura(l, x - 1, 67);
    }
    if (etapa === 1) {
      // Los palos que faltan colocar, apilados, y el barro que se está pisando
      for (const [x, y] of [[24, 74], [27, 79], [22, 84]] as Pt[])
        parte(l, (t) => { vara(t, x, y, x + 48, y, 4); t.rect(x, y, 2, 4, P.tierraLuz); });
      parte(l, (t) => {
        pol(t, [[82, 66], [84, 60], [91, 55], [99, 57], [106, 62], [108, 68], [100, 71], [88, 71]], P.tierraSombra);
        volumen(t, P.tierraSombra, P.tierra, P.tierraHonda, 3);
        for (const [x, y] of [[92, 59], [96, 64], [87, 66]] as Pt[]) t.rect(x, y, 4, 1, P.tierraLuz);
      });
      parte(l, (t) => { vara(t, 104, 52, 100, 62, 2); });
    }
  };
}

// ───────────────────────── Obras del campo ─────────────────────────

/** Ramada de ramas: horcones y techo ralo, que deja ver a quien está abajo. Apoyo (42, 54). */
const enramada = (l: Lienzo): void => {
  l.sombra(12, 36, 60, 14);
  for (const x of [5, 75]) horcon(l, x, 4, 18);
  // Techo de ramas y paja casi cerrado, en tres hileras que se montan de atrás para adelante
  for (const [hilera, y0] of [2, 11, 20].entries())
    parte(l, (t) => {
      for (let x = 2; x < 82; x++) {
        const manojo = Math.floor((x + hilera * 3) / 5);
        const arriba = y0 + Math.floor(azar(manojo, hilera, 303) * 2);
        // Las puntas cuelgan desparejas: es rama, no tabla
        const abajo = y0 + 9 + Math.floor(azar(manojo, hilera, 304) * 2) + ((x + hilera * 3) % 5 === 2 ? 2 : (x + hilera * 3) % 5 === 4 ? -1 : 0);
        const lado = x + Math.floor(azar(manojo, hilera, 305) * 14) - 7;
        const [luz, base, sombra] = lado < 30 ? [P.pajaLuz, P.paja, P.pajaSombra] : lado > 60 ? [P.paja, P.pajaSombra, P.pajaHonda] : [P.pajaLuz, P.paja, P.pajaSombra];
        for (let y = arriba; y <= abajo; y++) {
          let q: number = y < arriba + 3 ? luz : y > abajo - 3 ? sombra : base;
          // Las ramitas van en diagonal dentro de cada manojo
          if ((x + hilera * 3 - ((y - y0) >> 1)) % 5 === 0 && y > arriba + 1) q = sombra;
          if (y === abajo) q = P.pajaHonda;
          t.punto(x, y, q);
        }
      }
    }, P.maderaHonda);
  // Palos que asoman por las puntas
  for (const [x0, y0, x1, y1] of [[1, 10, 6, 11], [77, 9, 82, 8], [1, 21, 5, 20], [78, 21, 82, 22]] as number[][]) l.linea(x0!, y0!, x1!, y1!, P.maderaSombra);
  parte(l, (t) => vara(t, 4, 31, 78, 31, 3));
  for (const x of [5, 75]) horcon(l, x, 30, 25);
  for (const x of [5, 75]) atadura(l, x, 32);
};

/** Corral de 120×88: fondo y costados por un lado, el frente con la tranquera por otro. Apoyo (60, 86). */
/** Como pegar, pero la sombra no oscurece lo ya dibujado: saldrían colores fuera de la paleta. */
function apilar(l: Lienzo, otro: Lienzo, x: number, y: number): void {
  for (let j = 0; j < otro.al; j++)
    for (let i = 0; i < otro.an; i++) {
      const q = otro.leer(i, j);
      if (q && (q !== SOMBRA || !l.leer(x + i, y + j))) l.punto(x + i, y + j, q);
    }
}
function corralFondo(l: Lienzo): void {
  for (let y = 40; y <= 72; y += 16) for (const x of [-1, 105]) apilar(l, dibujarObjeto('corral', 2), x, y - 26);
  for (let i = 0; i < 7; i++) apilar(l, dibujarObjeto('corral', i % 2), 4 + i * 16, -2);
  l.rect(116, 3, 1, 22, P.linea); // cierra el último palo
}
function corralFrente(l: Lienzo): void {
  for (const [x, v] of [[4, 0], [20, 1], [84, 0], [100, 1]] as Pt[]) apilar(l, dibujarObjeto('corral', v), x, 60);
  l.rect(116, 65, 1, 22, P.linea);
  for (const x of [35, 80]) parte(l, (t) => { palo(t, x, 62, 5, 24); t.rect(x, 62, 5, 2, P.tierraLuz); });
  // Las trancas, corridas a un costado
  parte(l, (t) => vara(t, 82, 84, 96, 68, 2));
}

const noque = (cargado: boolean) => (l: Lienzo): void => {
  l.sombra(1, 13, 30, 10);
  for (const x of [5, 24]) parte(l, (t) => palo(t, x, 3, 3, 10));
  parte(l, (t) => {
    pol(t, [[3, 9], [29, 9], [27, 19], [22, 22], [10, 22], [5, 19]], P.madera);
    volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 2);
    t.elipse(3, 4, 26, 10, P.maderaLuz);
    t.elipse(5, 6, 22, 7, P.maderaHonda);
    if (cargado) {
      t.elipse(6, 7, 20, 6, P.tierraHonda);
      // Cueros que asoman del agua y cortezas flotando
      pol(t, [[9, 9], [13, 6], [19, 7], [21, 10], [13, 11]], P.tierra);
      t.linea(13, 7, 18, 8, P.tierraLuz);
      for (const [x, y] of [[7, 9], [21, 8], [16, 11]] as Pt[]) { t.rect(x, y, 3, 1, P.maderaLuz); t.punto(x + 3, y, P.rojoSombra); }
    } else t.elipse(8, 9, 16, 4, P.maderaSombra);
    t.linea(12, 15, 13, 20, P.maderaSombra);
    t.linea(21, 15, 20, 20, P.maderaSombra);
  });
  for (const x of [2, 27]) parte(l, (t) => palo(t, x, 7, 3, 15));
  for (const x of [2, 27]) atadura(l, x - 1, 10);
};

/** Parral de 72×44: horcones en los extremos y varas arriba. etapa: recién plantado, crecido y con uva. */
const parral = (etapa: 0 | 1 | 2) => (l: Lienzo): void => {
  l.sombra(4, 34, 64, 9);
  for (const x of [6, 62]) horcon(l, x, 8, 34);
  parte(l, (t) => vara(t, 3, 10, 68, 10, 3));
  parte(l, (t) => vara(t, 5, 21, 66, 21, 2));
  if (etapa === 0) {
    for (const x of [20, 36, 52]) {
      parte(l, (t) => { t.elipse(x - 6, 37, 12, 5, P.tierraSombra); t.elipse(x - 4, 37, 8, 3, P.tierra); });
      parte(l, (t) => { t.linea(x, 39, x, 32, P.madera, 2); t.rect(x - 3, 31, 3, 2, P.hojaLuz); t.rect(x + 2, 33, 3, 2, P.hoja); t.punto(x, 30, P.hojaLuz); }, P.hojaHonda);
    }
    return;
  }
  for (const [x, lado] of [[9, 1], [61, -1]] as Pt[])
    parte(l, (t) => {
      t.linea(x + lado * 2, 41, x, 33, P.maderaSombra, 3);
      t.linea(x, 33, x + lado * 4, 23, P.madera, 2);
      t.linea(x + lado * 4, 23, x + lado * 2, 13, P.maderaSombra, 2);
      t.linea(x + lado * 2, 13, x + lado * 24, 10, P.maderaSombra, 2);
    });
  const matas: [number, number, number, number][] = [[10, 12, 8, 7], [22, 9, 9, 6], [36, 11, 10, 7], [50, 9, 9, 6], [62, 12, 8, 7], [29, 18, 7, 5], [46, 19, 8, 5], [12, 21, 6, 5], [61, 22, 6, 5]];
  parte(l, (t) => matas.forEach(([x, y, rx, ry], i) => copa(t, x, y, rx, ry, i * 6 + 320, i > 4)), P.hojaHonda);
  if (etapa === 2)
    for (const [x, y] of [[13, 16], [22, 19], [34, 16], [42, 23], [52, 16], [58, 24]] as Pt[])
      parte(l, (t) => {
        pol(t, [[x, y], [x + 6, y], [x + 4, y + 6], [x + 2, y + 7]], P.florVioleta);
        for (const [i, j] of [[1, 0], [2, 2], [4, 0]] as Pt[]) tenir(t, x + i, y + j, P.rosado);
        for (const [i, j] of [[4, 2], [3, 4], [3, 1], [2, 5]] as Pt[]) tenir(t, x + i, y + j, P.azul);
      });
};

const ESTACAS: Pt[] = [[3, 7], [35, 6], [2, 25], [35, 26], [19, 4], [19, 28]];
/** 0: las estacas solas. 1: cuero fresco, del lado de la carne. 2: cuero seco, tieso y claro. */
const estaqueadero = (etapa: 0 | 1 | 2) => (l: Lienzo): void => {
  l.sombra(2, 10, 36, 20);
  if (etapa === 0) {
    // El pasto gastado en manchones y los tientos sueltos
    for (let i = 0; i < 90; i++) {
      const x = 7 + Math.floor(azar(i, 1, 250) * 25);
      const y = 9 + Math.floor(azar(i, 2, 250) * 17);
      l.rect(x, y, 2, 1, i % 3 ? P.tierraSombra : P.secoSombra);
    }
    for (const [x, y] of ESTACAS) l.linea(x, y + 3, x + (x < 19 ? 4 : x > 19 ? -3 : 3), y + (y < 16 ? 6 : 0), P.tierraHonda);
  } else {
    for (const [x, y] of ESTACAS) l.linea(x + 1, y + 1, 20, 17, P.tierraHonda);
    parte(l, (t) => {
      const forma: Pt[] = [[6, 9], [11, 11], [16, 10], [18, 6], [22, 6], [25, 10], [30, 10], [35, 8], [32, 14], [32, 20], [35, 26], [30, 23], [25, 23], [22, 28], [18, 28], [15, 23], [9, 23], [5, 26], [8, 20], [8, 14]];
      if (etapa === 1) {
        pol(t, forma, P.madera);
        volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 1);
        pol(t, [[10, 13], [16, 12], [19, 8], [21, 8], [25, 12], [30, 12], [29, 19], [30, 21], [24, 20], [20, 26], [16, 20], [10, 21], [11, 14]], P.rosado);
        for (const [x, y, n] of [[13, 14, 5], [22, 13, 5], [15, 18, 6], [23, 18, 4]] as number[][]) t.linea(x!, y!, x! + n!, y! + 1, P.cal);
        t.linea(20, 10, 20, 23, P.rojo);
      } else {
        pol(t, forma, P.tierra);
        volumen(t, P.tierra, P.tierraLuz, P.tierraSombra, 2);
        t.elipse(11, 13, 14, 8, P.tierraLuz);
        t.linea(20, 9, 20, 25, P.tierraSombra);
        for (const [a, b, c, d] of [[11, 18, 16, 16], [25, 15, 29, 17], [23, 22, 27, 21]] as number[][]) t.linea(a!, b!, c!, d!, P.tierraSombra);
      }
    });
  }
  for (const [x, y] of ESTACAS) parte(l, (t) => { palo(t, x, y - 1, 2, 4); });
};

/** Estaca con un hilo que sigue la línea de la obra. */
const plantaObra = (l: Lienzo): void => {
  l.sombra(3, 11, 9, 4);
  l.linea(8, 6, 14, 9, P.hueso);
  l.linea(8, 6, 1, 9, P.calSombra);
  parte(l, (t) => { palo(t, 6, 4, 3, 10); t.rect(6, 4, 3, 2, P.tierraLuz); });
  l.rect(6, 7, 3, 1, P.rojo);
};

// ───────────────────────── Muebles ─────────────────────────

/** Catre de tientos con un cuero y una manta. Apoyo (15, 18). */
const catre = (l: Lienzo): void => {
  l.sombra(1, 11, 28, 8);
  for (const x of [2, 25]) parte(l, (t) => palo(t, x, 3, 3, 9));
  parte(l, (t) => {
    t.rect(3, 6, 24, 8, P.tierraSombra);
    for (let x = 4; x < 27; x += 3) t.rect(x, 6, 1, 8, P.tierraLuz);
    t.rect(3, 6, 24, 1, P.maderaLuz);
    t.rect(3, 13, 24, 2, P.madera);
    t.rect(3, 14, 24, 1, P.maderaSombra);
  });
  parte(l, (t) => { t.rect(10, 6, 16, 7, P.azul); t.rect(10, 9, 16, 1, P.hueso); t.rect(10, 11, 16, 1, P.rojo); t.rect(23, 6, 3, 7, P.lineaSuave); });
  parte(l, (t) => { t.elipse(3, 6, 8, 6, P.cal); t.rect(5, 7, 4, 1, P.hueso); t.rect(5, 10, 5, 1, P.calSombra); });
  for (const x of [2, 25]) parte(l, (t) => palo(t, x, 9, 3, 9));
};

const arcon = (abierto: boolean) => (l: Lienzo): void => {
  l.sombra(1, 13, 20, 6);
  if (abierto) {
    // La tapa echada para atrás y lo que hay adentro, a la vista
    parte(l, (t) => {
      t.rect(3, 2, 16, 6, P.madera);
      t.rect(3, 2, 16, 1, P.maderaLuz);
      t.rect(4, 4, 14, 3, P.maderaSombra);
      for (const x of [5, 15]) t.rect(x, 2, 2, 6, P.piedraSombra);
    });
    parte(l, (t) => {
      t.rect(2, 8, 18, 6, P.maderaHonda);
      t.rect(2, 8, 18, 1, P.maderaLuz);
      t.elipse(3, 9, 8, 5, P.cal);
      t.rect(5, 10, 3, 1, P.hueso);
      t.rect(11, 10, 6, 3, P.rojo);
      t.rect(11, 10, 6, 1, P.rosado);
      t.rect(16, 9, 2, 2, P.flor);
    });
  }
  parte(l, (t) => {
    if (!abierto) {
      t.rect(3, 6, 16, 2, P.maderaLuz);
      t.rect(2, 8, 18, 4, P.madera);
      t.rect(2, 11, 18, 1, P.maderaHonda);
    }
    t.rect(2, 12, 18, 7, P.madera);
    t.rect(2, 12, 2, 7, P.maderaLuz);
    t.rect(17, 12, 3, 7, P.maderaSombra);
    t.rect(2, 15, 18, 1, P.maderaSombra);
    for (const x of [5, 15]) t.rect(x, abierto ? 12 : 6, 2, abierto ? 7 : 13, P.piedraSombra);
    t.rect(10, abierto ? 12 : 11, 2, 3, P.flor);
  });
};

/** Dos tablas en la pared con porrones, galleta y un mate. */
const estante = (l: Lienzo): void => {
  l.sombra(2, 21, 22, 5);
  for (const x of [2, 22]) parte(l, (t) => palo(t, x, 2, 2, 22));
  for (const y of [11, 20]) parte(l, (t) => { t.rect(2, y, 22, 2, P.madera); t.rect(2, y, 22, 1, P.maderaLuz); });
  parte(l, (t) => { t.elipse(5, 5, 6, 6, P.tierra); t.rect(7, 3, 2, 3, P.tierraSombra); t.punto(6, 7, P.tierraLuz); });
  parte(l, (t) => { t.rect(13, 5, 4, 6, P.hojaSombra); t.rect(14, 3, 2, 2, P.hojaSombra); t.rect(13, 6, 1, 4, P.hojaLuz); });
  parte(l, (t) => { t.elipse(18, 7, 4, 4, P.maderaSombra); t.linea(20, 7, 21, 4, P.piedraLuz); });
  parte(l, (t) => { t.elipse(5, 16, 7, 4, P.paja); t.rect(7, 16, 3, 1, P.pajaLuz); });
  parte(l, (t) => { t.rect(15, 15, 6, 5, P.calSombra); t.rect(15, 15, 6, 1, P.hueso); t.rect(16, 14, 4, 1, P.cal); });
};

const mesa = (l: Lienzo): void => {
  l.sombra(2, 13, 22, 6);
  for (const x of [5, 19]) parte(l, (t) => palo(t, x, 8, 2, 7));
  parte(l, (t) => {
    t.rect(2, 6, 22, 5, P.madera);
    t.rect(2, 6, 22, 1, P.maderaLuz);
    t.rect(3, 8, 9, 1, P.maderaSombra);
    t.rect(14, 9, 8, 1, P.maderaSombra);
    t.rect(2, 11, 22, 2, P.maderaSombra);
  });
  for (const x of [3, 21]) parte(l, (t) => palo(t, x, 13, 2, 6));
  parte(l, (t) => { t.elipse(6, 4, 7, 5, P.tierra); t.elipse(7, 5, 5, 2, P.tierraHonda); });
  parte(l, (t) => { t.elipse(16, 4, 4, 5, P.maderaSombra); t.linea(18, 4, 20, 2, P.piedraLuz); });
};

/** Percha: un palo parado con dos brazos, para colgar la ropa. */
const percha = (l: Lienzo): void => {
  l.sombra(1, 20, 12, 5);
  parte(l, (t) => { vara(t, 6, 22, 3, 24, 2); vara(t, 7, 22, 10, 24, 2); });
  parte(l, (t) => { palo(t, 6, 2, 3, 21); });
  parte(l, (t) => { vara(t, 6, 8, 2, 5, 2); vara(t, 7, 12, 11, 9, 2); vara(t, 6, 16, 2, 13, 2); });
  l.rect(6, 2, 3, 2, P.tierraLuz);
};

const fogonApagado = (l: Lienzo): void => {
  l.sombra(1, 17, 22, 10);
  l.elipse(4, 17, 16, 9, P.maderaHonda);
  l.elipse(5, 18, 14, 7, P.piedraSombra);
  l.elipse(7, 18, 10, 5, P.piedra);
  for (const [x, y] of [[8, 20], [12, 19], [14, 21], [9, 22]] as Pt[]) l.rect(x, y, 2, 1, P.piedraLuz);
  l.punto(11, 21, P.calSombra);
  l.punto(13, 20, P.calSombra);
  for (const [x, y] of [[4, 16], [9, 15], [14, 16], [2, 19], [16, 19]] as Pt[]) guijarro(l, x, y);
  parte(l, (t) => { t.linea(7, 22, 12, 20, P.maderaHonda, 3); t.linea(12, 18, 16, 21, P.lineaSuave, 2); });
  for (const [x, y] of [[5, 22], [13, 22], [10, 23]] as Pt[]) guijarro(l, x, y);
};

export const CASAS_Y_OBRAS: Extra[] = [
  hoja('casa-fondo', AN, AL, casaFondo),
  hoja('casa-frente', AN, AL, casaFrente),
  hoja('casa-techo', AN, AL, casaTecho),
  ...([1, 2, 3] as const).map((e) => hoja(`rancho-obra-${e}`, AN, AL, obra(e))),
  hoja('enramada-0', 84, 56, enramada),
  hoja('corral-obra', 120, 88, (l) => { corralFondo(l); corralFrente(l); }),
  hoja('corral-obra-fondo', 120, 88, corralFondo),
  hoja('corral-obra-frente', 120, 88, corralFrente),
  hoja('noque-0', 32, 24, noque(false)),
  hoja('noque-1', 32, 24, noque(true)),
  ...([0, 1, 2] as const).map((e) => hoja(`parral-${e}`, 72, 44, parral(e))),
  ...([0, 1, 2] as const).map((e) => hoja(`estaqueadero-${e}`, 40, 32, estaqueadero(e))),
  hoja('planta-obra', 16, 16, plantaObra),
  hoja('catre-0', 30, 20, catre),
  hoja('arcon-0', 22, 20, arcon(false)),
  hoja('arcon-1', 22, 20, arcon(true)),
  hoja('estante-0', 26, 26, estante),
  hoja('mesa-0', 26, 20, mesa),
  hoja('percha-0', 14, 26, percha),
  hoja('fogon-apagado', 24, 28, fogonApagado),
];
