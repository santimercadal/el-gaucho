/** Las cosas sueltas de la etapa 3: lo que queda de talar, los montones, el perro, la luz mala. */
import { Lienzo, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { brizna, copa, lluvia, palo, parte, pol, tenir, volumen, type Pt } from './objetos.ts';
import type { Extra } from './extras.ts';

function hoja(nombre: string, an: number, al: number, fn: (l: Lienzo) => void): Extra {
  return { nombre, dibujar: () => { const l = new Lienzo(an, al); fn(l); return l; } };
}

// ───────────────────────── Tala ─────────────────────────

type Especie = 'tala' | 'espinillo' | 'sauce' | 'coronilla';
/** Corteza (base, luz, sombra), la madera del corte y sus anillos. */
const LENO: Record<Especie, { c: [number, number, number]; corte: number; anillo: number; ancho: number }> = {
  tala: { c: [P.madera, P.maderaLuz, P.maderaSombra], corte: P.tierraLuz, anillo: P.tierraSombra, ancho: 10 },
  espinillo: { c: [P.maderaSombra, P.madera, P.maderaHonda], corte: P.paja, anillo: P.pajaSombra, ancho: 8 },
  sauce: { c: [P.tierraSombra, P.tierra, P.tierraHonda], corte: P.cal, anillo: P.calHonda, ancho: 12 },
  coronilla: { c: [P.maderaHonda, P.maderaSombra, P.linea], corte: P.rosado, anillo: P.rojoSombra, ancho: 10 },
};

const tocon = (e: Especie) => (l: Lienzo): void => {
  const { c: [base, luz, sombra], corte, anillo, ancho } = LENO[e];
  const x = 10 - ancho / 2;
  l.sombra(1, 7, 18, 6);
  parte(l, (t) => {
    pol(t, [[x, 5], [x + ancho, 5], [x + ancho, 9], [x + ancho + 3, 12], [x + ancho - 2, 11], [10, 13], [x + 2, 11], [x - 3, 12], [x, 9]], base);
    volumen(t, base, luz, sombra, 2);
    for (let i = x + 2; i < x + ancho - 1; i += 3) t.rect(i, 7, 1, 4, sombra);
    t.elipse(x, 2, ancho, 6, corte);
    t.elipse(x + 2, 3, ancho - 4, 3, anillo);
    t.rect(10 - 1, 4, 2, 1, corte);
    // La astilla que quedó del lado que cayó
    t.rect(x + ancho - 2, 1, 1, 3, corte);
    t.punto(x + ancho - 3, 2, corte);
  });
};

/** El árbol en el suelo: el corte a la izquierda y la copa a la derecha. */
const caido = (e: Especie) => (l: Lienzo): void => {
  const { c: [base, luz, sombra], corte, anillo, ancho } = LENO[e];
  l.sombra(1, 18, 58, 11);
  const medio = Math.round(ancho / 2) + 1;
  parte(l, (t) => {
    pol(t, [[5, 21 - medio], [34, 19 - medio / 2], [34, 21 + medio / 2], [5, 21 + medio]], base);
    volumen(t, base, luz, sombra, 2);
    for (let x = 10; x < 32; x += 6) t.rect(x, 20 + (x % 4) - 1, 4, 1, sombra);
    t.linea(18, 19, 27, 9, base, 3);
    t.linea(24, 22, 33, 26, sombra, 2);
  });
  parte(l, (t) => {
    t.elipse(2, 21 - medio, 7, medio * 2, corte);
    t.elipse(4, 21 - medio + 2, 3, medio * 2 - 4, anillo);
    t.punto(5, 21, corte);
    t.rect(2, 21 - medio - 1, 2, 2, corte);
  });
  const g: [number, number, number, number][] = [[39, 10, 10, 8], [49, 16, 9, 9], [36, 19, 8, 7], [44, 21, 11, 7], [52, 23, 6, 5]];
  parte(l, (t) => {
    g.forEach(([x, y, rx, ry], i) => copa(t, x, y, rx, ry, i * 5 + e.length * 13 + 400, e === 'espinillo'));
    if (e === 'espinillo') for (let i = 0; i < 24; i++) tenir(t, 32 + Math.floor(azar(i, 1, 411) * 25), 4 + Math.floor(azar(i, 2, 411) * 22), i % 2 ? P.flor : P.pajaLuz);
    if (e === 'coronilla') {
      const baja = new Map<number, number>([[P.hojaLuz, P.hoja], [P.hoja, P.hojaSombra], [P.hojaSombra, P.hojaHonda]]);
      for (let i = 0; i < t.px.length; i++) t.px[i] = baja.get(t.px[i]!) ?? t.px[i]!;
      for (let i = 0; i < 20; i++) tenir(t, 32 + Math.floor(azar(i, 3, 412) * 24), 5 + Math.floor(azar(i, 4, 412) * 20), P.hojaLuz);
    }
    if (e === 'sauce') lluvia(t, 34, 57, () => 15, () => 27, 5);
  }, e === 'coronilla' ? P.linea : P.hojaHonda);
};

const pajonalCortado = (l: Lienzo): void => {
  l.sombra(2, 5, 20, 6);
  parte(l, (t) => {
    for (let i = 0; i < 26; i++) {
      const x = 3 + Math.floor(azar(i, 1, 421) * 17);
      const y = 5 + Math.floor(azar(i, 2, 421) * 5);
      const alto = 2 + Math.floor(azar(i, 3, 421) * 3);
      t.rect(x, y - alto + 2, 2, alto, i % 3 === 0 ? P.pajaSombra : i % 3 === 1 ? P.paja : P.seco);
      t.punto(x, y - alto + 2, P.pajaLuz);
    }
  }, P.pajaHonda);
  brizna(l, 4, 9, 1, 7, P.secoSombra, P.seco, 1);
  brizna(l, 19, 9, 22, 8, P.secoSombra, P.seco, 1);
};

// ───────────────────────── Montones ─────────────────────────

/** Atado de arpillera con el nudo arriba. */
function atado(l: Lienzo, x: number, y: number, an: number, al: number): void {
  parte(l, (t) => {
    t.elipse(x, y + 2, an, al - 2, P.tierra);
    t.rect(x + 1, y + al - 4, an - 2, 3, P.tierra);
    volumen(t, P.tierra, P.tierraLuz, P.tierraSombra, 2);
    const cx = x + (an >> 1) - 1;
    t.rect(cx, y, 3, 3, P.tierra);
    t.rect(cx - 1, y, 2, 2, P.tierraLuz);
    t.rect(cx, y + 2, 3, 1, P.tierraHonda);
  });
}
const monton = (v: 0 | 1 | 2) => (l: Lienzo): void => {
  l.sombra(1, 10, 22, 7);
  if (v === 0) return atado(l, 7, 6, 11, 10);
  if (v === 1) {
    parte(l, (t) => { palo(t, 4, 3, 2, 12); });
    atado(l, 4, 6, 10, 10);
    atado(l, 12, 8, 9, 8);
    return;
  }
  // El grande: un cuero abajo, atados, una olla y el cabo de una herramienta
  parte(l, (t) => { pol(t, [[1, 13], [6, 9], [18, 10], [23, 13], [20, 16], [4, 16]], P.madera); volumen(t, P.madera, P.maderaLuz, P.maderaSombra, 1); });
  parte(l, (t) => { t.linea(12, 11, 20, 2, P.maderaLuz, 2); t.rect(19, 1, 3, 3, P.piedraLuz); });
  atado(l, 3, 3, 11, 12);
  atado(l, 11, 6, 10, 10);
  parte(l, (t) => { t.elipse(17, 10, 6, 6, P.piedraSombra); t.rect(17, 10, 6, 2, P.piedra); t.punto(18, 13, P.piedraLuz); });
};

/** Troncos apilados, con el corte hacia quien mira. */
const lenos = (l: Lienzo): void => {
  l.sombra(1, 9, 26, 8);
  const tronco = (x: number, y: number) => parte(l, (t) => {
    t.rect(x + 3, y, 11, 6, P.madera);
    t.rect(x + 3, y, 11, 2, P.maderaLuz);
    t.rect(x + 3, y + 4, 11, 2, P.maderaSombra);
    t.rect(x + 7, y + 2, 4, 1, P.maderaSombra);
    t.elipse(x, y, 6, 6, P.tierraLuz);
    t.elipse(x + 2, y + 2, 2, 2, P.tierraSombra);
  });
  tronco(2, 10);
  tronco(12, 10);
  tronco(7, 6);
  tronco(8, 1);
};

/** Cueros secos apilados: capas finas y desparejas, con patas colgando, y el de arriba a la vista. */
const pila = (n: number) => (l: Lienzo): void => {
  const al = 4 + n * 6;
  l.sombra(1, al - 6, 32, 5);
  // Cuántos cueros entran debajo del de arriba: 4 px cada uno, con el canto ondulado
  const capas = [0, 1, 3, 4][n - 1]!;
  const piso = al - 2;
  for (let i = 0; i < capas; i++) {
    const y = piso - 4 - i * 4;
    const corre = [0, 1, -1, 0][i]!;
    const [base, luz, sombra] = i & 1 ? [P.tierra, P.tierraLuz, P.tierraSombra] : [P.madera, P.maderaLuz, P.maderaSombra];
    parte(l, (t) => {
      // El canto: ancho, fino y apenas ondulado, sin luz entre capa y capa
      for (let x = 4; x <= 29; x++) {
        const onda = Math.sin((x + i * 7) / 3.4) > 0.55 ? 1 : 0;
        const punta = x < 6 || x > 27 ? 1 : 0;
        const xx = x + corre;
        t.rect(xx, y + punta, 1, 4 - punta - onda, base);
        t.punto(xx, y + punta, luz);
        if (!punta) t.punto(xx, y + 3 - onda, sombra);
      }
      // La pata que cuelga, cada capa de un lado
      const der = i % 2 === 1;
      const px = der ? 29 + corre : 2 + corre;
      const alto = Math.min(4, piso - y);
      t.rect(px, y + 1, 3, 2, base);
      t.rect(der ? px + 1 : px, y + 2, 2, alto - 2, base);
      t.punto(der ? px + 2 : px, y + alto - 1, sombra);
    });
  }
  // El de arriba, desde arriba: cogote, cuatro patas y cola
  const y = 1;
  // Se apoya justo sobre la última capa: sin luz entre medio
  const h = capas ? piso - 4 - (capas - 1) * 4 - y + 1 : al - 4;
  const fy = (f: number) => y + Math.round(f * h);
  parte(l, (t) => {
    const forma: Pt[] = ([[2, 0], [8, 0.2], [13, 0.2], [15, 0], [20, 0], [22, 0.2], [27, 0.2], [32, 0], [29, 0.4], [32, 0.55], [29, 0.65], [32, 1], [26, 0.85], [20, 0.85], [18, 1], [16, 1], [14, 0.85], [8, 0.85], [2, 1], [5, 0.65], [2, 0.55], [5, 0.4]] as Pt[]).map(([x, f]) => [x, fy(f)]);
    pol(t, forma, P.tierra);
    volumen(t, P.tierra, P.tierraLuz, P.tierraSombra, 1);
    // La mancha del pelo y la raya del lomo
    pol(t, ([[9, 0.35], [14, 0.25], [18, 0.4], [24, 0.35], [26, 0.6], [21, 0.75], [17, 0.6], [11, 0.7]] as Pt[]).map(([x, f]) => [x, fy(f)]), P.maderaSombra);
    pol(t, ([[11, 0.4], [14, 0.35], [15, 0.55], [12, 0.6]] as Pt[]).map(([x, f]) => [x, fy(f)]), P.madera);
    t.rect(20, fy(0.45), 3, 1, P.madera);
  });
};

const damajuana = (l: Lienzo): void => {
  l.sombra(1, 11, 12, 6);
  parte(l, (t) => {
    t.elipse(2, 5, 10, 11, P.hojaSombra);
    t.rect(5, 2, 3, 5, P.hojaSombra);
    t.rect(4, 7, 2, 2, P.hojaLuz);
    t.punto(5, 3, P.hojaLuz);
    // Canasto de mimbre hasta la mitad
    for (let y = 11; y < 16; y++)
      for (let x = 2; x < 12; x++) if (t.leer(x, y)) t.punto(x, y, (x + y) % 3 === 0 ? P.pajaSombra : x < 5 ? P.pajaLuz : x > 9 ? P.pajaHonda : P.paja);
    for (let x = 2; x < 12; x++) tenir(t, x, 10, P.pajaHonda);
    t.rect(5, 1, 3, 2, P.maderaLuz);
  });
};

const tierraRemovida = (l: Lienzo): void => {
  l.sombra(2, 4, 16, 5);
  // Un manchón desparejo de tierra fresca, con terrones encima
  pol(l, [[2, 6], [4, 3], [8, 2], [10, 3], [14, 2], [17, 4], [18, 7], [14, 8], [9, 9], [5, 8]], P.tierraHonda);
  for (let i = 0; i < 24; i++) {
    const x = 3 + Math.floor(azar(i, 1, 431) * 13);
    const y = 3 + Math.floor(azar(i, 2, 431) * 5);
    if (!l.leer(x, y)) continue;
    l.rect(x, y, 2, 1, i % 3 === 0 ? P.tierra : P.tierraSombra);
  }
  for (const [x, y] of [[5, 4], [11, 3], [13, 6], [7, 6]] as Pt[]) parte(l, (t) => { t.rect(x, y, 2, 2, P.tierra); t.punto(x, y, P.tierraLuz); }, P.maderaHonda);
  l.punto(1, 7, P.tierraSombra);
  l.punto(18, 3, P.tierraSombra);
};

// ───────────────────────── Perros ─────────────────────────

type Pelo = { base: number; luz: number; sombra: number; mancha: number | null };
const BAYO: Pelo = { base: P.paja, luz: P.pajaLuz, sombra: P.pajaSombra, mancha: null };
const MANCHADO: Pelo = { base: P.cal, luz: P.hueso, sombra: P.calHonda, mancha: P.maderaSombra };
type Pose = 'quieto' | '1' | '2' | 'ladra' | 'echado';

/** Perro flaco, mira a la derecha. Apoyo (14, 18). */
const perro = (pelo: Pelo, pose: Pose) => (l: Lienzo): void => {
  const { base, luz, sombra } = pelo;
  l.sombra(3, 14, 22, 5);
  const echado = pose === 'echado';
  const dy = echado ? 6 : 0;
  const manchar = (t: Lienzo, donde: [number, number, number, number][]) => {
    if (pelo.mancha === null) return;
    for (const [x, y, a, h] of donde)
      for (let j = 0; j < h; j++) for (let i = 0; i < a; i++) if (((i + 0.5) / a - 0.5) ** 2 + ((j + 0.5) / h - 0.5) ** 2 <= 0.27) tenir(t, x + i, y + j, pelo.mancha);
  };
  // Pata: del cuerpo al suelo, con la mano adelantada
  const pata = (x: number, x1: number, y1: number, color: number) => parte(l, (t) => { t.linea(x, 11, x1, y1, color, 2); t.rect(x1, y1, 3, 1, color); });
  const paso = pose === '1' ? 2 : pose === '2' ? -2 : 0;
  if (!echado) {
    pata(8, 8 + paso, paso > 0 ? 16 : 17, sombra);
    pata(17, 17 - paso, paso < 0 ? 16 : 17, sombra);
  }
  // Cola
  parte(l, (t) => {
    if (echado) { t.linea(6, 15, 2, 16, base, 2); t.punto(2, 16, sombra); }
    else if (pose === 'ladra') { t.linea(5, 8, 3, 4, base, 2); t.linea(3, 4, 5, 2, luz); }
    else { t.linea(5, 8, 2, 11 - (paso ? 1 : 0), base, 2); t.linea(2, 11 - (paso ? 1 : 0), 2, 13 - (paso ? 2 : 0), sombra); }
  });
  // Cuerpo, con el pecho hondo y el ijar hundido
  parte(l, (t) => {
    pol(t, echado
      ? [[5, 12], [9, 10], [15, 10], [20, 11], [21, 15], [18, 17], [6, 17], [4, 15]]
      : [[5, 7], [8, 6], [16, 7], [20, 6], [21, 10], [19, 14], [15, 13], [12, 11], [7, 12], [4, 10]], base);
    volumen(t, base, luz, sombra, 2);
    for (const x of [13, 15]) t.linea(x, 9 + dy, x - 1, 11 + dy, sombra);
    manchar(t, [[5, 6 + dy, 6, 5], [15, 9 + dy, 5, 4]]);
  });
  if (echado) {
    parte(l, (t) => { t.linea(17, 16, 23, 17, base, 2); t.rect(23, 17, 3, 1, luz); });
    parte(l, (t) => { t.elipse(6, 11, 8, 7, base); volumen(t, base, luz, sombra, 2); t.linea(8, 17, 13, 17, sombra); });
  } else {
    pata(6, 6 - paso, paso < 0 ? 16 : 17, base);
    pata(18, 18 + paso, paso > 0 ? 16 : 17, base);
  }
  // Cabeza: hocico largo y orejas paradas
  const cy = echado ? 6 : 0;
  // El cogote va sin línea contra el lomo
  if (!echado) { pol(l, [[16, 8], [19, 6 + cy], [22, 9 + cy], [20, 11]], base); l.linea(21, 10 + cy, 20, 11, sombra); }
  parte(l, (t) => {
    pol(t, [[17, 5 + cy], [20, 3 + cy], [23, 4 + cy], [23, 6 + cy], [26, 6 + cy], [26, 8 + cy], [22, 10 + cy], [19, 11 + cy], [17, 9 + cy]], base);
    volumen(t, base, luz, sombra, 1);
    manchar(t, [[17, 3 + cy, 5, 5]]);
    if (pose === 'ladra') {
      pol(t, [[21, 9 + cy], [26, 9 + cy], [25, 12 + cy], [21, 12 + cy]], base);
      t.rect(22, 9 + cy, 4, 2, P.rojoSombra);
      t.punto(23, 10 + cy, P.rosado);
    }
    t.rect(25, 6 + cy, 2, 2, P.linea);
    t.rect(21, 5 + cy, 2, 2, P.linea);
    t.punto(21, 5 + cy, P.hueso);
  });
  parte(l, (t) => { pol(t, [[17, 6 + cy], [18, 1 + cy], [21, 4 + cy]], pelo.mancha ?? sombra); t.punto(19, 4 + cy, P.rosado); });
  if (pose === 'ladra') { l.punto(26, 3, P.hueso); l.punto(25, 2, P.hueso); }
};

const PERROS: Extra[] = ([['perro', BAYO], ['perro-ajeno', MANCHADO]] as const).flatMap(([n, pelo]) =>
  ([['quieto', 'quieto'], ['1', '1'], ['2', '2'], ['ladra', 'ladra'], ['echado', 'echado']] as const).map(([sufijo, pose]) => hoja(`${n}-${sufijo}`, 28, 20, perro(pelo, pose))));

// ───────────────────────── Luz mala, canasto y guitarra ─────────────────────────

/** Sin contorno y deshilachada: un resplandor verdoso que no se sabe qué es. */
const luzMala = (fase: number) => (l: Lienzo): void => {
  for (let y = 1; y < 15; y++)
    for (let x = 1; x < 15; x++) {
      const d = Math.hypot(x - 7.5, (y - 8.5 + fase) * 1.05);
      const par = (x + y + fase) % 2 === 0;
      if (d < 1.8) l.punto(x, y, P.hueso);
      else if (d < 3.2) l.punto(x, y, P.espuma);
      else if (d < 4.6) l.punto(x, y, par ? P.espuma : P.aguaLuz);
      else if (d < 6.2 && par && azar(x, y, 440 + fase) < 0.6) l.punto(x, y, P.aguaLuz);
    }
  // Lengüita que sube
  for (const [x, y] of fase ? ([[8, 3], [9, 2], [6, 4]] as Pt[]) : ([[7, 3], [6, 2], [9, 4]] as Pt[])) l.punto(x, y, P.espuma);
};

const canasto = (l: Lienzo): void => {
  parte(l, (t) => {
    pol(t, [[1, 6], [15, 6], [13, 13], [3, 13]], P.paja);
    for (let y = 6; y < 13; y++)
      for (let x = 1; x < 15; x++) if (t.leer(x, y)) t.punto(x, y, y % 2 && x % 3 === 0 ? P.pajaHonda : y % 2 ? P.pajaSombra : x < 5 ? P.pajaLuz : P.paja);
    t.rect(1, 6, 14, 1, P.pajaLuz);
  });
  parte(l, (t) => {
    for (const [x, y] of [[2, 3], [5, 2], [8, 1], [11, 3], [4, 4], [7, 4], [10, 4]] as Pt[]) {
      t.rect(x, y, 3, 3, P.florVioleta);
      t.punto(x, y, P.rosado);
      t.punto(x + 2, y + 2, P.azul);
    }
    t.rect(12, 1, 2, 2, P.hojaLuz);
  });
};

const guitarra = (l: Lienzo): void => {
  parte(l, (t) => {
    t.elipse(1, 11, 10, 8, P.tierra);
    t.elipse(2, 8, 8, 6, P.tierra);
    t.rect(1, 13, 1, 2, 0);
    volumen(t, P.tierra, P.tierraLuz, P.tierraSombra, 2);
    t.elipse(4, 11, 4, 4, P.maderaHonda);
    t.rect(3, 16, 6, 1, P.maderaSombra);
  });
  parte(l, (t) => { t.rect(5, 4, 2, 7, P.maderaSombra); t.rect(4, 1, 4, 4, P.madera); t.rect(4, 1, 4, 1, P.maderaLuz); });
  l.punto(3, 2, P.hueso);
  l.punto(8, 3, P.hueso);
  for (let y = 5; y < 16; y += 1) if (y % 2 || y < 11) l.punto(5, y, P.hueso);
};

export const COSAS: Extra[] = [
  ...(['tala', 'espinillo', 'sauce', 'coronilla'] as const).flatMap((e) => [hoja(`tocon-${e}`, 20, 14, tocon(e)), hoja(`caido-${e}`, 60, 30, caido(e))]),
  hoja('pajonal-cortado', 24, 12, pajonalCortado),
  ...([0, 1, 2] as const).map((v) => hoja(`monton-${v}`, 24, 18, monton(v))),
  hoja('lenos', 28, 18, lenos),
  ...[1, 2, 3, 4].map((n) => hoja(`pila-${n}`, 34, 4 + n * 6, pila(n))),
  hoja('damajuana-suelo', 14, 18, damajuana),
  hoja('tierra-removida', 20, 10, tierraRemovida),
  ...PERROS,
  hoja('luz-1', 16, 16, luzMala(0)),
  hoja('luz-2', 16, 16, luzMala(1)),
  hoja('canasto-lleno', 16, 14, canasto),
  hoja('guitarra', 12, 20, guitarra),
];
