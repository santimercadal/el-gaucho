/** Dónde va cada cosa en la mesa de juego. Puro: la escena solo dibuja lo que sale de acá. Desde 320x200. */
import type { Rect } from './logica.ts';

export const CARTA = { an: 40, al: 60 };
export const CHICA = { an: 20, al: 30 };
export type Asiento = { silla: number; retrato: Rect & { escala: 1 | 2 }; nombre: { x: number; y: number; an: number }; /** Va centrado en su lugar: el nombre y lo que jugó se acomodan al medio. */ medio: boolean; /** Lo que tiene en la mano, tapado. */ dorsos: Fila | null; /** Lo que jugó, a la vista. */ jugadas: Fila };
export type Fila = { x: number; y: number; paso: number };
export type MedidasMesa = {
  /** Sin la columna de botones, o sin la franja de abajo si la pantalla está parada. */ pano: Rect; asientos: Asiento[];
  gesto: Rect; globo: Rect; nota: Rect;
  /** Muestra y mazo en el truco; mazo y pozo en la conga. */ mazo: Rect; pozo: Rect;
  mias: Fila; mano: Rect; tantos: Rect; cancha: Rect; pulso: Rect;
};

const MARGEN = 4;
/** La columna de la derecha. Entra «Con flor envido»; se agranda si sobra lugar. */
export const anBotones = (an: number): number => Math.min(112, Math.max(98, Math.floor(an * 0.28)));

/** Con el teléfono parado los botones van abajo, en dos columnas, y la mesa usa todo el ancho. */
export const parada = (an: number, al: number): boolean => al >= an * 1.25;
const FRANJA = 148;

export function medirMesa(an: number, alto: number, juego: 'truco' | 'conga' | 'taba', sillas: number): MedidasMesa {
  const enPie = parada(an, alto);
  const al = enPie ? alto - FRANJA : alto;
  const pano: Rect = { x: 0, y: 0, an: enPie ? an : an - anBotones(an) - MARGEN * 2, al };
  const de = pano.an - MARGEN * 2;
  const rivales = sillas - 1;
  const solo = rivales === 1;
  const celda = Math.floor(de / rivales);
  const cartas = juego === 'conga' ? 7 : 3;
  const asientos: Asiento[] = Array.from({ length: rivales }, (_, i) => {
    const celdaX = MARGEN + i * celda;
    if (solo) {
      // Se centra el rival con su mano; lo que juega va a la derecha, y si ahí no entra se corre todo.
      const [junto, entero] = juego === 'taba' ? [96, 96] : juego === 'conga' ? [115, 157] : [91, 163];
      const x = Math.max(MARGEN, Math.min(pano.an - MARGEN - entero, Math.floor((pano.an - junto) / 2)));
      const libre = x + 48 + 5;
      const paso = juego === 'conga' ? 7 : 9;
      const jx = juego === 'conga' ? libre : libre + CHICA.an + paso * 2 + 8;
      return { silla: 1, retrato: { x, y: 3, an: 48, al: 40, escala: 2 }, nombre: { x: libre, y: 0, an: pano.an - libre }, medio: false, dorsos: { x: libre, y: 13, paso },
        jugadas: { x: jx, y: 13, paso: juego === 'conga' ? 14 : 22 } };
    }
    const paso = Math.min(juego === 'conga' ? 14 : 11, Math.floor((celda - CHICA.an - 2) / (cartas - 1)));
    const fila = { x: celdaX + Math.floor((celda - CHICA.an - paso * (cartas - 1)) / 2), y: 34, paso };
    return { silla: i + 1, retrato: { x: celdaX + Math.floor((celda - 24) / 2), y: 2, an: 24, al: 20, escala: 1 }, nombre: { x: celdaX + 1, y: 21, an: celda - 2 }, medio: true, dorsos: juego === 'conga' ? fila : null, jugadas: fila };
  });
  const bajo = al - MARGEN - CARTA.al;
  const grande = juego === 'conga';
  const arriba = solo ? 45 : 66;
  // Parada sobra alto: el mazo y lo jugado van al medio de la mesa.
  const delMedio = (suyo: number): number => (enPie ? Math.floor((arriba + bajo - suyo) / 2) : bajo - suyo - 4);
  const medio = delMedio(CHICA.al);
  // Con mucha gente no hay lugar para los dos: el globo tapa el gesto mientras dura.
  const banda = solo ? arriba + 12 : arriba;
  const mazo: Rect = grande ? { x: MARGEN, y: delMedio(CARTA.al), ...CARTA } : { x: MARGEN, y: medio, ...CHICA };
  const pozo: Rect = { ...mazo, x: mazo.x + mazo.an + 3 };
  const lado = pozo.x + pozo.an + 5;
  const misX = pano.an - MARGEN - CHICA.an - 44;
  const globoX = grande ? lado : MARGEN;
  const gesto: Rect = { x: solo ? MARGEN : globoX, y: arriba, an: pano.an - (solo ? MARGEN : globoX) - MARGEN, al: 11 };
  // La taba va en el suelo, con todo lo que se lee debajo.
  const piso = enPie ? Math.floor((al - 120) / 2) : 48;
  if (juego === 'taba') gesto.y = piso + 66;
  const tantos: Rect = { x: MARGEN, y: bajo, an: 86, al: CARTA.al };
  const libre = juego === 'truco' ? tantos.x + tantos.an + 4 : MARGEN;
  return {
    pano, asientos, gesto, globo: { x: globoX, y: banda, an: pano.an - globoX - MARGEN, al: mazo.y - (grande ? -30 : 0) - banda - 2 },
    nota: juego === 'taba' ? { x: MARGEN + 8, y: piso + 78, an: de - 16, al: 23 } : { x: lado, y: grande ? mazo.y + 21 : medio, an: (juego === 'truco' ? misX : pano.an) - lado - 4, al: CHICA.al + 4 },
    mazo, pozo, mias: { x: misX, y: medio, paso: 22 },
    mano: { x: libre, y: bajo, an: pano.an - libre - MARGEN, al: CARTA.al }, tantos,
    cancha: { x: Math.floor((pano.an - 192) / 2), y: piso, an: 192, al: 64 },
    pulso: { x: Math.floor((pano.an - 160) / 2), y: al - 22, an: 160, al: 12 },
  };
}
/** La mano propia, de izquierda a derecha y centrada; se encima si no entra. */
export function repartirMano(donde: Rect, cuantas: number): Rect[] {
  if (!cuantas) return [];
  const paso = cuantas === 1 ? 0 : Math.min(CARTA.an + 4, Math.floor((donde.an - CARTA.an) / (cuantas - 1)));
  const x = donde.x + Math.floor((donde.an - CARTA.an - paso * (cuantas - 1)) / 2);
  return Array.from({ length: cuantas }, (_, i) => ({ x: x + paso * i, y: donde.y, ...CARTA }));
}
/** Los botones, de abajo para arriba: así quedan a la altura de las cartas. */
export function apilar(an: number, al: number, cuantos: number, fila: number): Rect[] {
  if (parada(an, al)) {
    const filas = Math.ceil(cuantos / 2), suelto = cuantos % 2;
    const alto = Math.min(fila + 2, Math.floor((FRANJA - MARGEN * 2) / Math.max(1, filas)));
    const medio = Math.floor((an - MARGEN * 2 - 2) / 2);
    // Si son impares, el primero ocupa todo el ancho.
    return Array.from({ length: cuantos }, (_, i) => {
      const n = i + suelto, entero = suelto > 0 && i === 0;
      const columna = entero ? 0 : n % 2;
      return { x: MARGEN + columna * (medio + 2), y: al - MARGEN - alto * (filas - Math.floor(n / 2)) + 2, an: entero ? an - MARGEN * 2 : medio, al: alto - 2 };
    });
  }
  const w = anBotones(an);
  const alto = Math.min(fila, Math.floor((al - MARGEN * 2) / Math.max(1, cuantos)));
  return Array.from({ length: cuantos }, (_, i) => ({ x: an - w - MARGEN, y: al - MARGEN - alto * (cuantos - i) + 1, an: w, al: alto - 1 }));
}
