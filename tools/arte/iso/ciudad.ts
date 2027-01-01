/** Montevideo y los pueblos: iglesias, cabildos, casas de azotea y de teja, murallas y puerto. El frente mira al sur. */
import { azar } from '../../../src/arte/lienzo.ts';
import { P, TELAS } from '../../../src/arte/paleta.ts';
import { Modelo, matriz, type Material, type V3 } from '../../../src/arte/iso/solido.ts';
import { deTono, liso, madera } from '../../../src/arte/iso/telas.ts';
import { dibujarObjeto } from '../objetos.ts';
import {
  CAL, FIERRO, OCRE, PIEDRA_CLARA, altoDe, azotea, bloque, campana, chimenea, cornisa, cruz, cuatroAguas, cupula, dosAguas, muro, piñon, saliente, tejas,
  type Copia, type Cuadro, type Frente,
} from './fachada.ts';

/** Piedra labrada en hiladas. */
export const sillar = (semilla: number, largo = 12, alto = 6): Material => ({
  rampa: [P.lineaSuave, P.piedraSombra, P.piedra, P.piedraLuz],
  textura: ({ p, n }) => {
    if (n[2] > 0.8) { const a = p[0] - Math.floor(p[0] / largo) * largo, b = p[1] - Math.floor(p[1] / 7) * 7; return a < 1 || b < 1 ? -1 : azar(Math.floor(p[0] / largo), Math.floor(p[1] / 7), semilla) < 0.25 ? -1 : 0; }
    const a = Math.abs(n[1]) > Math.abs(n[0]) ? p[0] : p[1], f = Math.floor(p[2] / alto), c = Math.floor((a + (f & 1) * (largo / 2)) / largo);
    if (p[2] - f * alto < 0.9 || a + (f & 1) * (largo / 2) - c * largo < 1) return -1;
    const s = azar(c, f, semilla);
    return p[2] < 3 && azar(Math.floor(a), 4, semilla) < 0.35 ? P.pastoSombra : s < 0.16 ? P.calHonda : s > 0.84 ? 1 : 0;
  },
});
const sacar = (hacer: (m: Modelo) => void): Cuadro => { const m = new Modelo(); hacer(m); return m.retrato(); };
const mastil = (m: Modelo, p: V3, alto: number, r = 1.1): void => { m.tronco(madera(2, 3), p, r, r * 0.7, alto, 7); };

export function matriz_(v: number): Cuadro {
  const l = dibujarObjeto('matriz', v);
  return sacar((m) => {
    if (v) {
      // La nueva, de 1804: dos torres, el frontis y la media naranja.
      const f: Frente = { l, x: 88, y: 174 }, reja: Copia = { de: [17, 143, 34, 166], a: 9 }, alta: Copia = { de: [16, 108, 32, 135], a: 10 };
      const nave = muro(f, { limpia: 52, copias: [{ de: [55, 85, 71, 113], a: 40 }, { de: [55, 85, 71, 113], a: 66 }] });
      bloque(m, nave, [-45, -78, 0], [45, 0, altoDe(f, 76)]);
      cornisa(m, CAL, -45, 45, -78, 0, altoDe(f, 80), 3);
      // El frontis.
      m.convexo(muro(f, { limpia: 60 }), [{ n: [0, 0, -1], p: [0, 0, altoDe(f, 76)] }, { n: [0, 1, 0], p: [0, 1, 0] }, { n: [0, -1, 0], p: [0, -6, 0] }, { n: [22, 0, 45], p: [45, 0, altoDe(f, 76)] }, { n: [-22, 0, 45], p: [-45, 0, altoDe(f, 76)] }], [0, 0, 0], { c: [0, 0, altoDe(f, 66)], r: 50 });
      for (const [a, b] of [[43, 51], [69, 77], [98, 106], [125, 133]] as const) { saliente(m, f, [a, 80, b, 118], 1.6); saliente(m, f, [a, 118, b, 174], 1.6); }
      saliente(m, f, [70, 118, 106, 174], 2.6, PIEDRA_CLARA);
      cornisa(m, CAL, -45, 45, -4, 0, altoDe(f, 120), 2.4);
      bloque(m, CAL, [-17, -50, altoDe(f, 76)], [17, -16, altoDe(f, 58)]);
      cupula(m, 0, -33, altoDe(f, 58), 18, 21);
      m.tronco(CAL, [0, -33, altoDe(f, 58) + 20], 3.6, 3.2, 6, 8); m.elipsoide(deTono(TELAS[2]!), [0, -33, altoDe(f, 58) + 26], [3.6, 3.6, 3]); cruz(m, 0, -33, altoDe(f, 58) + 28, 0.8);
      for (const s of [-1, 1]) {
        const x0 = s < 0 ? -83 : 45, x1 = x0 + 38, cx = x0 + 19, lado = s < 0 ? f : { ...f };
        bloque(m, muro(lado, { limpia: s < 0 ? 8 : 137, copias: [reja, alta] }), [x0, -34, 0], [x1, 2, altoDe(f, 72)]);
        cornisa(m, CAL, x0, x1, -34, 2, altoDe(f, 106), 2.8); cornisa(m, CAL, x0, x1, -34, 2, altoDe(f, 72), 3);
        const z = altoDe(f, 70);
        bloque(m, muro({ ...f, x: 88 }, { limpia: s < 0 ? 12 : 139 }), [cx - 14, -30, z], [cx + 14, -2, altoDe(f, 40)]);
        campana(m, cx + 14, -16, z + 5, 'este', 13, 17);
        cornisa(m, CAL, cx - 14, cx + 14, -30, -2, altoDe(f, 40), 3);
        for (const [a, b] of [[-13, -29], [13, -29], [-13, -3], [13, -3]] as const) { m.caja(PIEDRA_CLARA, [cx + a - 1.6, b - 1.6, altoDe(f, 38)], [cx + a + 1.6, b + 1.6, altoDe(f, 38) + 6]); m.elipsoide(PIEDRA_CLARA, [cx + a, b, altoDe(f, 38) + 7], [2, 2, 2]); }
        cupula(m, cx, -16, altoDe(f, 38), 11.5, 15); m.tronco(CAL, [cx, -16, altoDe(f, 38) + 14], 2.4, 2.2, 5, 8); cruz(m, cx, -16, altoDe(f, 38) + 19, 0.8);
      }
      return;
    }
    // La vieja, de ladrillo: una torre y la sacristía al lado.
    const f: Frente = { l, x: 90, y: 174 }, reja: Copia = { de: [58, 132, 72, 155], a: 16 };
    const nave = muro(f, { limpia: 73, copias: [reja, { ...reja, a: 38 }] });
    piñon(m, nave, -40, 40, -64, 0, altoDe(f, 100), altoDe(f, 74));
    dosAguas(m, tejas(altoDe(f, 74), 3), -45, 45, -66, 3, altoDe(f, 104), altoDe(f, 74));
    for (const [a, b] of [[51, 60], [120, 130]] as const) saliente(m, f, [a, 112, b, 174], 1.6);
    saliente(m, f, [73, 130, 107, 174], 1.4, PIEDRA_CLARA);
    cruz(m, 0, 1, altoDe(f, 74) + 3);
    bloque(m, muro(f, { limpia: 23, copias: [{ de: [27, 122, 43, 144], a: 7 }] }), [-71, -30, 0], [-40, 1.5, altoDe(f, 80)]);
    campana(m, -40, -14, altoDe(f, 108), 'este', 12, 17);
    cornisa(m, CAL, -71, -40, -30, 1.5, altoDe(f, 117), 3.4);
    cuatroAguas(m, tejas(altoDe(f, 58), 5, 4), -74, -37, -33, 4.5, altoDe(f, 82), altoDe(f, 60), 18.4); cruz(m, -55.5, -14, altoDe(f, 60));
    bloque(m, muro(f, { limpia: 134 }), [40, -40, 0], [73, -1, altoDe(f, 128)]);
    azotea(m, CAL, 40, 73, -40, -1, altoDe(f, 128), 2, 5);
  });
}

export function iglesia(v: number): Cuadro {
  const f: Frente = { l: dibujarObjeto('iglesia', v), x: v ? 90 : 54, y: 133 }, torre = v ? -65 : 65;
  return sacar((m) => {
    const reja: Copia = { de: v ? [54, 94, 68, 116] : [18, 94, 32, 116], a: 14 };
    bloque(m, muro(f, { limpia: v ? 108 : 72, copias: [reja, { ...reja, a: 40 }] }), [-43, -72, 0], [43, 0, altoDe(f, 66)]);
    dosAguas(m, tejas(altoDe(f, 40), 6), -47, 47, -74, -3, altoDe(f, 68), altoDe(f, 40));
    cornisa(m, CAL, -43, 43, -5, 0, altoDe(f, 68), 3.2, 2);
    // El frontón de curvas es una chapa recortada con la forma del dibujo.
    const dentro = (x: number, z: number): boolean => { const a = Math.abs(x), h = z - altoDe(f, 63); return h < (a < 12 ? 19 - (a * a) / 60 : a < 24 ? 16.6 - (a - 12) * 0.85 : a < 40 ? 6.4 - (a - 24) * 0.22 : 0); };
    const cara = muro(f, { limpia: f.x - 12 }), TEJAS = new Set<number>([0, P.teja, P.tejaLuz, P.tejaSombra]);
    const chapa: Material = { rampa: CAL.rampa, textura: (t) => { const q = cara.textura!(t); return TEJAS.has(q) ? 0 : q; }, hueco: ({ p }) => !dentro(p[0], p[2]) };
    const base = altoDe(f, 63);
    for (const y of [-3, -2, -1, 0, 1]) bloque(m, y === 1 ? chapa : { ...CAL, hueco: ({ p }) => !dentro(p[0], p[2]) }, [-41, y - 1, base], [41, y, base + 20]);
    cruz(m, 0, 0, base + 19);
    for (const s of [-1, 1]) { m.caja(PIEDRA_CLARA, [s * 41 - 2, -3, base], [s * 41 + 2, 1, base + 8]); m.elipsoide(PIEDRA_CLARA, [s * 41, -1, base + 10], [2.8, 2.8, 2.8]); }
    for (const a of [-42, -23, 16, 35]) saliente(m, f, [a + f.x, 68, a + f.x + 8, 133], 1.6);
    const x0 = torre - 16, x1 = torre + 17;
    bloque(m, muro(f, { limpia: x0 + f.x + 4, copias: [{ de: [torre + f.x - 8, 94, torre + f.x + 8, 117], a: 9 }, { de: [torre + f.x - 8, 62, torre + f.x + 8, 85], a: 9 }] }), [x0, -33, 0], [x1, 0, altoDe(f, 60)]);
    cornisa(m, CAL, x0, x1, -33, 0, altoDe(f, 60), 3);
    bloque(m, muro(f, { limpia: x0 + f.x + 5 }), [x0 + 3, -30, altoDe(f, 58)], [x1 - 3, -3, altoDe(f, 32)]);
    campana(m, x1 - 3, -16.5, altoDe(f, 55), 'este', 13, 16);
    cornisa(m, CAL, x0 + 3, x1 - 3, -30, -3, altoDe(f, 32), 3);
    cupula(m, torre + 0.5, -16.5, altoDe(f, 29), 12, 14, !v); m.tronco(CAL, [torre + 0.5, -16.5, altoDe(f, 29) + 13], 2.6, 2.4, 5, 8); cruz(m, torre + 0.5, -16.5, altoDe(f, 29) + 18, 0.8);
  });
}

export function capilla(v: number): Cuadro {
  const f: Frente = { l: dibujarObjeto('capilla', v), x: 48, y: 109 };
  return sacar((m) => {
    const reja: Copia = { de: [18, 77, 33, 97], a: 12 };
    piñon(m, muro(f, { limpia: 15, copias: [reja, { ...reja, a: 34 }] }), -34, 34, -56, 0, altoDe(f, 66), altoDe(f, 40));
    dosAguas(m, tejas(altoDe(f, 40), 9 + v), -40, 40, -58, 3, altoDe(f, 70), altoDe(f, 41));
    const z = altoDe(f, 46);
    bloque(m, muro(f, { limpia: 37 }), [-13, -16, z - 8], [13, 3.4, altoDe(f, 14)]);
    campana(m, 13, -7, z + 3, 'este', 9, 16);
    cornisa(m, CAL, -13, 13, -16, 3.4, z - 0.5, 3);
    dosAguas(m, tejas(altoDe(f, 4), 2), -17, 17, -18, 5, altoDe(f, 16), altoDe(f, 7)); cruz(m, 0, 2, altoDe(f, 7) + 2, 0.8);
    saliente(m, f, [34, 73, 62, 109], 1.4, PIEDRA_CLARA);
    if (v) { m.en([44, 4, 0], matriz(0), () => cruz(m, 0, 0, 0, 1.1)); for (const x of [-34, 34]) m.caja(CAL, [x - 3, -4, 0], [x + 3, 3, altoDe(f, 76)]); }
  });
}

export function cabildo(v: number): Cuadro {
  const l = dibujarObjeto('cabildo', v), f: Frente = { l, x: 104, y: 126 };
  return sacar((m) => {
    if (v === 0) {
      const reja: Copia = { de: [22, 90, 44, 117], a: 10 };
      bloque(m, muro(f, { limpia: 49, copias: [reja, { ...reja, a: 42 }] }), [-94, -74, 0], [94, 0, altoDe(f, 80)]);
      cornisa(m, CAL, -94, 94, -74, 0, altoDe(f, 80), 2.6, 2.4);
      cuatroAguas(m, tejas(altoDe(f, 36), 4), -99, 99, -79, 5, altoDe(f, 78), altoDe(f, 36), 40);
      bloque(m, muro(f, { limpia: 88 }), [-21, -30, altoDe(f, 82)], [21, 2.6, altoDe(f, 41)]);
      campana(m, 21, -13, altoDe(f, 68), 'este', 14, 18);
      cuatroAguas(m, tejas(altoDe(f, 24), 7, 4), -25, 25, -34, 6.6, altoDe(f, 43), altoDe(f, 24), 24.8); cruz(m, 0, -13, altoDe(f, 25));
      saliente(m, f, [84, 80, 124, 126], 2.4, PIEDRA_CLARA); saliente(m, f, [97, 72, 112, 88], 3.4, liso(P.flor, P.flor));
      return;
    }
    if (v === 1) {
      // En obra: muros a distinta altura, el andamio y la cabria. Lo que tapaba el andamio se saca de la otra punta.
      const g = { ...f, l: Object.assign(Object.create(Object.getPrototypeOf(l)), l, { px: l.px.slice() }) as typeof l };
      for (let y = 0; y < l.al; y++) for (let x = 118; x < l.an; x++) g.l.px[y * l.an + x] = l.px[y * l.an + 104 - (x - 104) + 1]!;
      const ANDAMIO = new Set<number>([P.madera, P.maderaSombra, P.maderaLuz]);
      void ANDAMIO;
      const mat = muro(g, { limpia: 60, copias: [{ de: [22, 92, 44, 117], a: 12 }] }, PIEDRA_CLARA), piedra = sillar(3);
      for (const [a, b, fila] of [[10, 28, 40], [28, 48, 48], [48, 78, 33], [78, 130, 25], [130, 160, 48], [160, 198, 66]] as const) bloque(m, mat, [a - 104, -6, 0], [b - 104, 0, altoDe(f, fila)]);
      for (const [a, b, h] of [[-22, -6, 48], [-46, -22, 58], [-74, -46, 40]] as const) bloque(m, piedra, [88, a, 0], [94, b, h * 0.82]);
      bloque(m, piedra, [-94, -74, 0], [88, -68, 36]); bloque(m, piedra, [-94, -68, 0], [-88, -6, 44]);
      cornisa(m, PIEDRA_CLARA, -94, 94, -5, 0, altoDe(f, 76), 2.8);
      const palo = madera(2, 4), tabla = madera(0, 5);
      for (const x of [20, 52, 86]) { m.hueso(palo, [x, 11, 0], [x, 11, 74], 1.6); m.hueso(tabla, [x, 11, 40], [x, 0, 40], 1.1); m.hueso(tabla, [x, 11, 64], [x, 0, 64], 1.1); }
      for (const z of [40, 64]) { m.hueso(tabla, [14, 11, z], [94, 11, z], 1.4); m.caja(tabla, [16, 2, z + 1], [92, 10, z + 2.4]); }
      m.hueso(palo, [21, 11.5, 42], [51, 11.5, 63], 0.9); m.hueso(palo, [53, 11.5, 63], [85, 11.5, 42], 0.9);
      for (const d of [0, 5]) m.hueso(palo, [60 + d, 24, 0], [60 + d, 12, 41], 0.7);
      for (let i = 1; i < 8; i++) m.hueso(tabla, [60, 24 - i * 1.5, i * 5], [65, 24 - i * 1.5, i * 5], 0.6);
      m.hueso(palo, [-86, -3, altoDe(f, 40)], [-86, -3, altoDe(f, 6)], 1.6); m.hueso(palo, [-86, -3, altoDe(f, 8)], [-58, 6, altoDe(f, 4)], 1.3); m.hueso(palo, [-86, -3, altoDe(f, 24)], [-70, 2, altoDe(f, 7)], 0.9);
      m.hueso(liso(P.paja, P.pajaLuz), [-58, 6, altoDe(f, 5)], [-58, 6, 58], 0.45); m.caja(PIEDRA_CLARA, [-64, 1, 48], [-52, 11, 58]);
      for (const [x, y, w, z] of [[-90, 3, 13, 8], [-82, 14, 12, 7], [-74, 4, 10, 6]] as const) m.caja(PIEDRA_CLARA, [x, y, 0], [x + w, y + 9, z]);
      m.caja(PIEDRA_CLARA, [-88, 4, 8], [-78, 12, 14]);
      return;
    }
    // Terminado: dos pisos de piedra, pilastras, balcón y frontis.
    const arco: Copia = { de: [20, 90, 38, 117], a: 8 }, alta: Copia = { de: [16, 42, 40, 73], a: 6 };
    bloque(m, muro(f, { limpia: 42, copias: [arco, { ...arco, a: 34 }, { ...arco, a: 58 }, alta, { ...alta, a: 32 }, { ...alta, a: 56 }] }, PIEDRA_CLARA), [-94, -80, 0], [94, 0, altoDe(f, 38)]);
    azotea(m, PIEDRA_CLARA, -94, 94, -80, 0, altoDe(f, 34), 6, 6);
    cornisa(m, PIEDRA_CLARA, -94, 94, -80, 0, altoDe(f, 38), 3.6, 2.4); cornisa(m, PIEDRA_CLARA, -94, 94, -80, 0, altoDe(f, 80), 3.6, 2);
    for (const a of [10, 37, 64, 138, 164, 190]) { saliente(m, f, [a, 39, a + 8, 74], 1.6); saliente(m, f, [a, 80, a + 8, 126], 1.6); }
    m.convexo(muro(f, { limpia: 90 }, PIEDRA_CLARA), [{ n: [0, 0, -1], p: [0, 0, altoDe(f, 34)] }, { n: [0, 1, 0], p: [0, 2.4, 0] }, { n: [0, -1, 0], p: [0, -5, 0] }, { n: [20, 0, 35], p: [36, 0, altoDe(f, 34)] }, { n: [-20, 0, 35], p: [-36, 0, altoDe(f, 34)] }], [0, 0, 0], { c: [0, 0, altoDe(f, 24)], r: 42 });
    m.caja(PIEDRA_CLARA, [-2, -4, altoDe(f, 13)], [2, 1, altoDe(f, 7)]); m.elipsoide(PIEDRA_CLARA, [0, -1.5, altoDe(f, 5)], [3.4, 3.4, 3.4]);
    // El balcón corrido.
    saliente(m, f, [70, 58, 138, 76], 6, PIEDRA_CLARA);
    saliente(m, f, [89, 82, 119, 126], 1.4, PIEDRA_CLARA);
  });
}

export function fuerte(): Cuadro {
  const f: Frente = { l: dibujarObjeto('fuerte', 0), x: 88, y: 110 };
  return sacar((m) => {
    const piedra = sillar(5, 14, 7), H = altoDe(f, 53);
    const cuerpo = muro(f, { limpia: 40 }, piedra);
    bloque(m, { ...cuerpo, textura: (t) => (t.n[0] > 0.9 ? piedra.textura!(t) : cuerpo.textura!(t)) }, [-78, -76, 0], [78, -6, H]);
    cornisa(m, PIEDRA_CLARA, -78, 78, -76, -6, H, 2.4, 1.4);
    for (const [a, b] of [[22, 66], [110, 154]] as const) {
      const x0 = a - 88, x1 = b - 88;
      bloque(m, muro(f, { limpia: a + 2, copias: [{ de: [a + 2, 38, a + 22, 50], a: 8 }] }), [x0, -62, H], [x1, -22, H + 13]);
      cuatroAguas(m, tejas(H + 32, a), x0 - 3, x1 + 3, -65, -19, H + 12, H + 32, 18);
    }
    for (const s of [-1, 1]) {
      m.tronco(piedra, [s * 76, -4, 0], 15, 13.4, H + 3, 8); m.tronco(PIEDRA_CLARA, [s * 76, -4, H + 3], 14.6, 14.6, 2.4, 8);
      m.tronco(CAL, [s * 80, 0, H + 5], 5, 5, 10, 8); m.tronco(tejas(H + 22, 3), [s * 80, 0, H + 15], 6.6, 0.8, 6.5, 8); m.caja(liso(P.linea, P.linea), [s * 80 - 1.4, 4, H + 8], [s * 80 + 1.4, 5.4, H + 12]);
    }
    // La portada.
    bloque(m, muro(f, { limpia: 75 }), [-28, -14, 0], [28, 2, altoDe(f, 46)]);
    cornisa(m, CAL, -28, 28, -14, 2, altoDe(f, 46), 3.4, 2.4);
    m.convexo(muro(f, { limpia: 76 }), [{ n: [0, 0, -1], p: [0, 0, altoDe(f, 42)] }, { n: [0, 1, 0], p: [0, 3.4, 0] }, { n: [0, -1, 0], p: [0, -14, 0] }, { n: [19, 0, 30], p: [30, 0, altoDe(f, 42)] }, { n: [-19, 0, 30], p: [-30, 0, altoDe(f, 42)] }], [0, 0, 0], { c: [0, -6, altoDe(f, 32)], r: 38 });
    for (const a of [61, 105]) { saliente(m, f, [a, 47, a + 10, 110], 2, CAL, 2); saliente(m, f, [a === 61 ? 63 : 107, 72, a === 61 ? 71 : 115, 86], 3.4, FIERRO, 2); }
  });
}

const VERDE = liso(P.hojaHonda, P.hojaSombra, P.hoja, P.hojaLuz);
/** Una maceta de barro con su mata en flor. */
const maceta = (m: Modelo, x: number, y: number, z: number, flor: number): void => {
  m.tronco(liso(P.tejaSombra, P.teja, P.teja, P.tejaLuz), [x, y, z], 1.5, 2.2, 3.4, 9);
  m.elipsoide(VERDE, [x, y, z + 5], [3.2, 2.4, 2.4]);
  for (const [dx, dz] of [[-1.5, 5.5], [1.2, 6.4], [0.2, 4.4]] as const) m.elipsoide(liso(flor, flor), [x + dx, y + 2.2, z + dz], [0.9, 0.7, 0.9]);
};
/** Una enredadera que sube desde el suelo por la pared del frente. */
function enredadera(m: Modelo, x: number, alto: number, flor: number, semilla: number): void {
  m.hueso(madera(2, 2), [x, 1, 0], [x + 2, 0.8, alto * 0.7], 1.1, 0.5);
  m.juntas(() => {
    for (let i = 0; i < 16; i++) {
      const z = alto * (0.3 + 0.7 * azar(i, semilla, 61)), ancho = 3 + (z / alto) * 7, cx = x + (azar(i, semilla, 62) - 0.4) * ancho * 1.7;
      m.elipsoide(VERDE, [cx, 0.8, z], [2.6 + azar(i, semilla, 63) * 1.6, 1.4, 2.2 + azar(i, semilla, 64) * 1.4]);
    }
  });
  for (let i = 0; i < 11; i++) { const z = alto * (0.4 + 0.55 * azar(i, semilla, 65)); m.elipsoide(liso(flor, flor), [x + (azar(i, semilla, 66) - 0.4) * 12, 2.6, z], [1, 0.7, 1]); }
}

/** Casas de azotea o de teja. fila: donde termina la pared; teja: con techo. */
function casa(tipo: 'casona' | 'azotea' | 'alto' | 'comedias' | 'barraca', v: number, o: { x: number; medio: number; base: number; fila: number; fondo: number; limpia: number; copias: Copia[]; teja?: number; mat?: Material; cum?: number }, extra?: (m: Modelo, f: Frente, z: number, y0: number) => void): Cuadro {
  const f: Frente = { l: dibujarObjeto(tipo, v), x: o.x, y: o.base }, z = altoDe(f, o.fila), y0 = -o.fondo, mat = o.mat ?? CAL;
  return sacar((m) => {
    bloque(m, muro(f, { limpia: o.limpia, copias: o.copias, alero: z }, mat), [-o.medio, y0, 0], [o.medio, 0, z]);
    cornisa(m, CAL, -o.medio, o.medio, y0, 0, z - 0.4, 2.6, 2);
    if (o.teja) cuatroAguas(m, tejas(z + o.teja, v + 5), -o.medio - 4, o.medio + 4, y0 - 4, 4, z + 0.6, z + o.teja, o.cum ?? o.fondo / 2 + 2);
    else azotea(m, mat, -o.medio, o.medio, y0, 0, z + 2);
    extra?.(m, f, z, y0);
  });
}
const CASONAS: readonly { limpia: number; ventana: [number, number, number, number]; puerta: [number, number]; mat?: Material; teja?: number }[] = [
  { limpia: 7, ventana: [13, 39, 35, 74], puerta: [40, 70] }, { limpia: 45, ventana: [50, 39, 72, 74], puerta: [12, 43], teja: 23, mat: OCRE },
  { limpia: 7, ventana: [9, 39, 31, 74], puerta: [66, 98], teja: 23, mat: liso(P.teja, P.tejaLuz, P.rosado, P.rosado) }, { limpia: 7, ventana: [12, 39, 34, 74], puerta: [40, 72], mat: liso(P.agua, P.aguaLuz, P.espuma, P.espuma) },
];
export function casona(v: number): Cuadro {
  const q = CASONAS[v]!;
  return casa('casona', v, { x: 56, medio: 52, base: 78, fila: 37, fondo: 56, limpia: q.limpia, copias: [{ de: q.ventana, a: 5 }, { de: q.ventana, a: 30 }], ...(q.teja ? { teja: q.teja } : {}), ...(q.mat ? { mat: q.mat } : {}) }, (m, f, z, y0) => {
    saliente(m, f, [q.puerta[0], 38, q.puerta[1], 78], 1.4, PIEDRA_CLARA);
    if (v === 0) chimenea(m, CAL, 34, y0 + 14, z + 2);
    // La Santa Rita trepada en una esquina, y el jazmín en la otra.
    if (v === 1) enredadera(m, -47, z, P.rojoLuz, 5);
    if (v === 2) enredadera(m, -45, z * 0.85, P.hueso, 11);
    // El mirador.
    if (v === 3) { bloque(m, { ...q.mat!, textura: ({ p, n }) => (n[2] < 0.5 && Math.abs((n[1] > 0.5 ? p[0] + 28 : p[1] + 28)) < 4 && p[2] > z + 7 && p[2] < z + 14 ? P.linea : 0) }, [-39, -39, z + 2], [-17, -17, z + 18]); cuatroAguas(m, tejas(z + 26, 3), -42, -14, -42, -14, z + 17, z + 26, 13.8); }
  });
}
export const azoteaCasa = (v: number): Cuadro => casa('azotea', v, { x: 56, medio: 52, base: 78, fila: 37, fondo: 56, limpia: v ? 47 : 7, copias: v ? [{ de: [54, 46, 72, 73], a: 8 }, { de: [54, 46, 72, 73], a: 32 }] : [{ de: [10, 46, 29, 73], a: 8 }, { de: [10, 46, 29, 73], a: 32 }], ...(v ? { mat: OCRE } : {}) }, (m, f, z, y0) => {
  saliente(m, f, v ? [20, 45, 43, 78] : [43, 45, 66, 78], 1.2, PIEDRA_CLARA);
  chimenea(m, v ? OCRE : CAL, v ? -28 : 26, y0 + 13, z + 2);
  if (v) enredadera(m, 46, z, P.florVioleta, 23);
});
export const alto = (v: number): Cuadro => casa('alto', v, { x: 56, medio: 52, base: 114, fila: 31, fondo: 56, limpia: 8, copias: [{ de: v ? [11, 80, 31, 110] : [59, 80, 79, 110], a: 5 }, { de: v ? [11, 80, 31, 110] : [59, 80, 79, 110], a: 31 }, { de: [10, 34, 37, 52], a: 1 }, { de: [10, 34, 37, 52], a: 28 }], ...(v ? { teja: 23, mat: OCRE } : {}) }, (m, f) => {
  // El balcón corrido, sobre sus ménsulas.
  saliente(m, f, [3, 52, 109, 70], 7, PIEDRA_CLARA);
  // Las macetas del balcón, asomadas.
  for (const [i, x] of (v ? [-42, -30, 8, 40] : [-40, -6, 22, 34]).entries()) maceta(m, x, 7.5, altoDe(f, 54), [P.rojo, P.hueso, P.rojoLuz, P.flor][(i + v) % 4]!);
  saliente(m, f, v ? [57, 76, 90, 114] : [21, 76, 54, 114], 1.4, PIEDRA_CLARA);
});
export const comedias = (): Cuadro => casa('comedias', 0, { x: 64, medio: 59, base: 102, fila: 53, fondo: 66, limpia: 32, copias: [{ de: [14, 63, 32, 88], a: 10 }, { de: [14, 63, 32, 88], a: 38 }], teja: 28, mat: OCRE }, (m, f, z) => {
  const zc = altoDe(f, 16);
  m.convexo(muro(f, { limpia: 50 }, OCRE), [{ n: [0, 0, -1], p: [0, 0, z] }, { n: [0, 1, 0], p: [0, 2, 0] }, { n: [0, -1, 0], p: [0, -30, 0] }, { n: [zc - z, 0, 38], p: [38, 0, z] }, { n: [-(zc - z), 0, 38], p: [-38, 0, z] }], [0, 0, 0], { c: [0, -14, z + 12], r: 46 });
  dosAguas(m, tejas(zc, 8), -41, 41, -30, 5, z - 1, zc, 2.2);
  for (const a of [6, 35, 87, 113]) saliente(m, f, [a, 53, a + 9, 102], 1.8);
  saliente(m, f, [43, 51, 85, 64], 3, OCRE); saliente(m, f, [46, 64, 82, 102], 1.4, PIEDRA_CLARA);
  for (const a of [38, 82]) saliente(m, f, [a, 70, a + 9, 83], 3, FIERRO);
});
export const barraca = (v: number): Cuadro => casa('barraca', v, { x: 72, medio: 67, base: 86, fila: 45, fondo: 62, limpia: v ? 91 : 9, copias: [{ de: v ? [96, 53, 114, 74] : [14, 53, 32, 74], a: 8 }, { de: v ? [96, 53, 114, 74] : [14, 53, 32, 74], a: 36 }], teja: 27, ...(v ? { mat: OCRE } : {}) }, (m, f) => {
  saliente(m, f, v ? [20, 46, 90, 53] : [54, 46, 124, 53], 1.8, madera(0, 3));
  // Los fardos y las tablas de afuera.
  const x = v ? 34 : -58;
  for (let i = 0; i < 4; i++) m.caja(madera(0, 3 + i), [x + i, 4, i * 2.4], [x + 27 - i, 12 - i, i * 2.4 + 2]);
});

// ───────── Murallas ─────────

const almenas = (m: Modelo, mat: Material, x0: number, y0: number, x1: number, y1: number, z: number, eje: 'x' | 'y'): void => {
  for (let d = 4; d < (eje === 'x' ? x1 - x0 : y1 - y0); d += 16) m.caja(mat, eje === 'x' ? [x0 + d, y1 - 5, z] : [x1 - 5, y0 + d, z], eje === 'x' ? [x0 + d + 9, y1, z + 6] : [x1, y0 + d + 9, z + 6]);
};
export const muralla = (v: number): Cuadro => sacar((m) => {
  const q = sillar(20 + v);
  bloque(m, q, [-32, -14, 0], [32, 0, 34]); m.caja(PIEDRA_CLARA, [-32, -15, 34], [32, 1, 36]); almenas(m, sillar(9), -32, -14, 32, 0, 36, 'x');
  if (v) { m.caja(liso(P.linea, P.linea), [0, -1, 18], [5, 0.5, 23]); for (let i = 0; i < 5; i++) m.hueso(liso(P.hojaSombra, P.hoja, P.hojaLuz), [17, 0, 16], [13 + i * 2.4, 3, 22 - Math.abs(i - 2) * 2], 0.8, 0.4); }
});
export const muroNorteSur = (): Cuadro => sacar((m) => { bloque(m, sillar(31), [-12, -32, 0], [12, 0, 36]); m.caja(PIEDRA_CLARA, [-13, -32, 36], [13, 0, 38]); almenas(m, sillar(8), -12, -32, 12, 0, 38, 'y'); });
export function porton(v: number): Cuadro {
  const f: Frente = { l: dibujarObjeto('porton', v), x: 48, y: 82 };
  return sacar((m) => {
    const q = sillar(14);
    for (const s of [-1, 1]) { bloque(m, q, s < 0 ? [-48, -14, 0] : [34, -14, 0], s < 0 ? [-34, 0, 34] : [48, 0, 34]); m.caja(PIEDRA_CLARA, s < 0 ? [-48, -15, 34] : [34, -15, 34], s < 0 ? [-34, 1, 36] : [48, 1, 36]); }
    const cara = muro(f, { limpia: 16 }, PIEDRA_CLARA);
    bloque(m, { ...cara, textura: (t) => (t.n[0] > 0.9 ? q.textura!(t) : cara.textura!(t)) }, [-35, -16, 0], [35, 2, altoDe(f, 22)]);
    cornisa(m, PIEDRA_CLARA, -35, 35, -16, 2, altoDe(f, 22), 3.4, 2.4);
    m.convexo(muro(f, { limpia: 40 }, PIEDRA_CLARA), [{ n: [0, 0, -1], p: [0, 0, altoDe(f, 18)] }, { n: [0, 1, 0], p: [0, 3, 0] }, { n: [0, -1, 0], p: [0, -10, 0] }, { n: [12, 0, 30], p: [30, 0, altoDe(f, 18)] }, { n: [-12, 0, 30], p: [-30, 0, altoDe(f, 18)] }], [0, 0, 0], { c: [0, -3, altoDe(f, 12)], r: 36 });
    for (const s of [-1, 1]) { m.caja(PIEDRA_CLARA, [s * 33 - 2.4, -3, altoDe(f, 18)], [s * 33 + 2.4, 2, altoDe(f, 13)]); m.elipsoide(PIEDRA_CLARA, [s * 33, -0.5, altoDe(f, 10)], [3.2, 3.2, 3.2]); }
  });
}
/** Las hojas del portón del muro, en un hueco de 40 de norte a sur. 1: trancadas. */
export const puerta = (v: number): Cuadro => sacar((m) => {
  const tabla: Material = { rampa: [P.maderaHonda, P.maderaSombra, P.madera, P.maderaLuz], textura: ({ p, n }) => {
    const a = Math.abs(n[0]) > 0.7 ? p[1] : p[0];
    if (Math.abs(p[2] - 6) < 1.2 || Math.abs(p[2] - 22) < 1.2) return Math.floor(a) % 4 === 0 ? P.piedraLuz : P.lineaSuave;
    return Math.floor(a + 400) % 5 === 0 ? -1 : 0;
  } };
  if (v) { bloque(m, tabla, [-2, -40, 0], [2, -20.3, 29]); bloque(m, tabla, [-2, -19.7, 0], [2, 0, 29]); m.caja(madera(1, 4), [1, -30, 13], [4, -10, 16]); m.elipsoide(FIERRO, [3, -23, 11], [1.2, 1.2, 1.6]); }
  // Abiertas contra las jambas, hacia el campo.
  else { bloque(m, tabla, [10, -40, 0], [29, -37, 29]); bloque(m, tabla, [10, -3, 0], [29, 0, 29]); }
  m.caja(sillar(4), [-12, -41, 31], [12, 1, 38]); m.caja(PIEDRA_CLARA, [-13, -42, 38], [13, 2, 40]);
});
export const garita = (v: number): Cuadro => sacar((m) => {
  const q = liso(P.piedraSombra, P.piedra, P.piedraLuz, P.cal);
  m.tronco(sillar(3, 8, 5), [0, -6, 0], 9.4, 8.6, 9, 8); m.tronco(q, [0, -6, 9], 11, 11, 2.4, 8);
  m.tronco(q, [0, -6, 11.4], 8.6, 8.6, 18, 8); m.tronco(q, [0, -6, 29], 11, 11, 2.4, 8);
  if (v) m.tronco(tejas(44, 2, 3), [0, -6, 31.4], 10, 2, 9, 8); else m.elipsoide(q, [0, -6, 31.4], [9.4, 9.4, 9.6]);
  m.elipsoide(q, [0, -6, 42.4], [2.4, 2.4, 2.6]);
  const negro = liso(P.linea, P.linea);
  m.caja(negro, [-2.4, 0, 16], [2.4, 3.2, 25]); m.caja(negro, [6, -8.4, 16], [9.2, -3.6, 25]);
});

// ───────── La calle y el puerto ─────────

export const farol = (v: number): Cuadro => sacar((m) => {
  m.tronco(FIERRO, [0, -1, 0], 2.6, 2, 3, 8); m.tronco(madera(2, 2), [0, -1, 3], 1.3, 1.1, 22, 7); m.caja(FIERRO, [-2.6, -3.6, 25], [2.6, 1.6, 26.4]);
  m.caja({ rampa: v ? [P.fuegoLuz, P.fuegoBlanco] : [P.aguaHonda, P.agua, P.aguaLuz], brilla: !!v }, [-2.2, -3.2, 26.4], [2.2, 1.2, 32]); m.tronco(FIERRO, [0, -1, 32], 3.8, 0.8, 3.4, 4);
});
export const tendal = (v: number): Cuadro => sacar((m) => {
  const c = [P.rojo, P.azul, P.pajaLuz][v]!, cs = [P.rojoSombra, P.azul, P.paja][v]!, palo = madera(2, 3);
  for (const x of [-19, 19]) { m.hueso(palo, [x, -1, 0], [x, -1, 25], 1); m.hueso(palo, [x, -16, 0], [x, -16, 30], 1); }
  const lona: Material = { rampa: [P.calHonda, P.calSombra, P.cal, P.hueso], textura: ({ p, n }) => (Math.floor((p[0] + 60) / 5) % 2 ? (n[2] > 0.4 ? c : cs) : 0) };
  m.convexo(lona, [{ n: [0, 7, 19], p: [0, 2, 25] }, { n: [0, -7, -19], p: [0, 2, 23.6] }, { n: [1, 0, 0], p: [22, 0, 0] }, { n: [-1, 0, 0], p: [-22, 0, 0] }, { n: [0, 1, 0], p: [0, 3, 0] }, { n: [0, -1, 0], p: [0, -18, 0] }], [0, 0, 0], { c: [0, -8, 28], r: 26 });
  for (let i = 0; i < 9; i++) m.caja(i % 2 ? liso(cs, c) : CAL, [-22 + i * 5 - (i ? 0 : 0), 2.4, 20.6], [Math.min(22, -17 + i * 5), 3.4, 24.6]);
  m.caja(madera(0, 5), [-20, -12, 9], [20, 0, 11.4]); for (const x of [-17, 17]) for (const y of [-10, -2]) m.caja(palo, [x - 1, y - 1, 0], [x + 1, y + 1, 9]);
  if (v === 0) { for (let i = 0; i < 11; i++) m.elipsoide(i % 3 === 0 ? liso(P.brasa, P.fuego, P.fuegoLuz) : i % 3 === 1 ? liso(P.hojaHonda, P.hojaSombra, P.hoja, P.hojaLuz) : liso(P.rojoSombra, P.rojo, P.rojoLuz), [-16 + (i % 6) * 6.2, -9 + Math.floor(i / 6) * 5, 13.4], [2.8, 2.6, 2.4]); }
  else if (v === 1) for (let i = 0; i < 8; i++) m.elipsoide(liso(P.piedraSombra, P.piedra, P.piedraLuz, P.espuma), [-15 + (i % 4) * 10, -8 + Math.floor(i / 4) * 5, 12.2], [4.4, 1.5, 1.2]);
  else { for (let i = 0; i < 5; i++) m.caja(deTono(TELAS[[0, 3, 1, 4, 2][i]!]!), [-17 + i * 7, -9, 11.4], [-11.4 + i * 7, -3, 13.6 + (i % 2) * 2]); }
  m.tronco(liso(P.pajaHonda, P.pajaSombra, P.paja, P.pajaLuz), [-6, 5, 0], 3.6, 4.6, 6, 9); m.elipsoide(v === 1 ? liso(P.aguaHonda, P.agua, P.aguaLuz) : liso(P.pajaSombra, P.pajaLuz, P.flor), [-6, 5, 6], [4, 4, 1.8]);
});
export const fardos = (v: number): Cuadro => sacar((m) => {
  const cuero: Material = { rampa: [P.pajaHonda, P.maderaSombra, P.madera, P.tierra], textura: ({ p, n }) => { const a = Math.abs(n[1]) > 0.7 ? p[0] : Math.abs(n[0]) > 0.7 ? p[1] : p[0]; return Math.abs((a % 13) - 4) < 0.8 || Math.abs((a % 13) - 9) < 0.8 ? P.pajaLuz : 0; } };
  const f = (x: number, y: number, z: number): void => { m.caja(cuero, [x, y, z], [x + 13, y + 9, z + 9]); };
  f(-16, -10, 0); f(-2, -10, 0); f(-10, -10, 9);
  if (v) { m.caja(madera(0, 6), [7, -8, 9], [16, 0, 17]); m.caja(madera(0, 2), [12, -9, 0], [21, 1, 9]); } else f(12, -8, 0);
});

/** Un casco de madera, con el agua a la altura del cero. */
function casco(m: Modelo, largo: number, ancho: number, alto: number, colores: readonly [Material, Material], proa = 1): void {
  // Tajadas de proa a popa: el casco se afina en las puntas y levanta.
  const n = Math.round(largo / 2.5);
  m.juntas(() => {
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = (t - 0.5) * largo * proa, afina = Math.min(1, Math.sin(Math.PI * Math.min(0.98, 0.12 + t * 0.83)) * 1.35), w = (ancho / 2) * afina, sube = alto * (1 + 0.28 * Math.pow(Math.abs(t - 0.5) * 2, 3));
      const x0 = x - 1.4, x1 = x + 1.4;
      m.caja(colores[0], [x0, -w * 0.82, -1], [x1, w * 0.82, sube * 0.5]); m.caja(colores[1], [x0, -w, sube * 0.5], [x1, w, sube]);
      if (w > 3) m.caja({ rampa: [P.maderaHonda, P.maderaSombra, P.maderaSombra] }, [x0 - 0.1, -w + 1.6, sube - 0.4], [x1 + 0.1, w - 1.6, sube + 0.15]);
    }
  });
}
const espuma = (m: Modelo, largo: number, ancho: number): void => { m.elipsoide({ rampa: [P.aguaLuz, P.espuma], blando: true, hueco: ({ p }) => azar(Math.floor(p[0] / 4), Math.floor(p[1] / 3), 7) < 0.45 }, [0, 0, 0], [largo * 0.56, ancho * 0.72, 0.4], false); };
const TABLON = (s: number): Material => ({ ...madera(0, s), textura: ({ p }) => (Math.floor((p[2] + 20) % 3) === 0 ? -1 : 0) });
export const bote = (v: number, remos = false, largo = 34, ancho = 14): Cuadro => sacar((m) => {
  espuma(m, largo, ancho);
  casco(m, largo, ancho, 7, [TABLON(3), v ? liso(P.rojoSombra, P.rojo, P.rojo, P.rojoLuz) : largo > 40 ? TABLON(8) : CAL]);
  for (const x of [-0.22, 0.05, 0.28]) m.caja(madera(1, 2), [x * largo - 1.6, -ancho * 0.36, 6.4], [x * largo + 1.6, ancho * 0.36, 7.6]);
  const remo = madera(0, 4);
  if (remos) for (const x of [-0.2, 0.02, 0.24]) for (const s of [-1, 1]) { m.hueso(remo, [x * largo + 4, s * ancho * 0.3, 11], [x * largo - 3, s * ancho * 1.15, 0.5], 0.7); m.elipsoide(remo, [x * largo - 3.4, s * ancho * 1.2, 0.6], [1.2, 2.6, 0.9]); }
  else { m.hueso(remo, [-largo * 0.42, 1, 9], [largo * 0.2, 3, 8.4], 0.7); m.hueso(remo, [-largo * 0.3, -2, 9], [largo * 0.3, -2.6, 8.6], 0.7); }
  if (v) { m.elipsoide(liso(P.pajaHonda, P.pajaSombra, P.paja, P.pajaLuz), [4, 0, 9.6], [4, 3.4, 3]); m.tronco(madera(2, 5), [-6, 0, 6.6], 2.6, 2.6, 5.4, 9); }
});
export const barco = (v: number): Cuadro => sacar((m) => {
  const L = 118, oscuroC = TABLON(4), claro = v ? liso(P.tierraSombra, P.paja, P.pajaLuz, P.pajaLuz) : CAL;
  espuma(m, L, 34);
  casco(m, L, 32, 21, [oscuroC, { ...madera(0, 6), textura: ({ p }) => (p[2] > 1.5 && p[2] < 6.5 ? (Math.floor(p[0] * 10) === -99999 ? 0 : 99) : Math.floor(p[2] + 20) % 3 === 0 ? -1 : 0) }]);
  // La banda clara con las troneras, el castillo de popa y el bauprés.
  for (let i = 0; i < 9; i++) for (const s of [1]) m.caja(liso(P.linea, P.linea), [-34 + i * 8, s * 15.4, 12.6], [-31 + i * 8, s * 16.6, 15.6]);
  m.caja(madera(0, 7), [-58, -11, 19], [-34, 11, 32]); m.caja(claro, [-59, -12, 32], [-33, 12, 33.6]);
  for (const x of [-54, -47, -40]) m.caja(liso(P.agua, P.aguaLuz, P.aguaLuz), [x, 10.4, 24], [x + 3.6, 11.8, 29]);
  m.hueso(madera(0, 2), [48, 0, 24], [76, 0, 38], 1.5, 0.9);
  const soga = liso(P.lineaSuave, P.lineaSuave), vela: Material = { rampa: [P.calHonda, P.calSombra, P.cal, P.hueso], textura: ({ p, n }) => (n[2] < 0.4 && Math.floor(p[1] + 60) % 7 === 0 ? -1 : 0) };
  for (const [x, h, w] of [[-34, 74, 15], [2, 92, 19], [36, 80, 16]] as const) {
    mastil(m, [x, 0, 18], h, 1.9); m.tronco(madera(2, 5), [x, 0, 18 + h * 0.62], 3.6, 3.6, 1.6, 8);
    // Las velas, recogidas contra las vergas, que van de banda a banda.
    for (const [t, k] of [[0.34, 1], [0.6, 0.82], [0.86, 0.6]] as const) { const z = 18 + h * t; m.hueso(madera(1, 3), [x + 1.6, -w * k, z], [x + 1.6, w * k, z], 0.9); m.juntas(() => { for (let i = -3; i < 4; i++) m.elipsoide(vela, [x + 2.6, (i * w * k) / 3.8, z - 2.6], [2.2, w * k * 0.17, 2.8 + (i & 1) * 0.6]); }); }
    for (const s of [-1, 1]) m.hueso(soga, [x, 0, 18 + h * 0.94], [x - 6, s * 14, 22], 0.4);
  }
  m.hueso(soga, [36, 0, 18 + 74], [74, 0, 37], 0.4); m.hueso(soga, [2, 0, 18 + 86], [36, 0, 18 + 60], 0.4); m.hueso(soga, [-34, 0, 18 + 70], [2, 0, 18 + 62], 0.4);
  // La bandera, a popa.
  m.hueso(madera(2, 1), [-59, 0, 32], [-62, 0, 52], 0.8);
  const paño: Material = { rampa: [P.cal, P.hueso], textura: ({ p }) => (v ? (p[2] > 47 ? P.azul : P.hueso) : p[2] > 44 && p[2] < 48.4 ? P.rojo : P.hueso) };
  bloque(m, paño, [-77, -0.6, 41], [-62.5, 0.6, 51.5]);
});
