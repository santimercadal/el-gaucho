/** Dónde va cada cosa en la mesa de juego. Puro: la escena solo dibuja lo que sale de acá. Desde 320x200. */
import type { Rect } from './logica.ts';

export const CARTA = { an: 40, al: 60 };
export const CHICA = { an: 20, al: 30 };
export type Asiento = { silla: number; retrato: Rect & { escala: 1 | 2 }; nombre: { x: number; y: number; an: number }; /** Lo que tiene en la mano, tapado. */ dorsos: Fila | null; /** Lo que jugó, a la vista. */ jugadas: Fila };
export type Fila = { x: number; y: number; paso: number };
export type MedidasMesa = {
  /** Sin la columna de botones. */ pano: Rect; asientos: Asiento[];
  gesto: Rect; globo: Rect; nota: Rect;
  /** Muestra y mazo en el truco; mazo y pozo en la conga. */ mazo: Rect; pozo: Rect;
  mias: Fila; mano: Rect; tantos: Rect; cancha: Rect; pulso: Rect;
};

const MARGEN = 4;
/** La columna de la derecha. Entra «Con flor envido»; se agranda si sobra lugar. */
export const anBotones = (an: number): number => Math.min(112, Math.max(98, Math.floor(an * 0.28)));

export function medirMesa(an: number, al: number, juego: 'truco' | 'conga' | 'taba', sillas: number): MedidasMesa {
  const pano: Rect = { x: 0, y: 0, an: an - anBotones(an) - MARGEN * 2, al };
  const de = pano.an - MARGEN * 2;
  const rivales = sillas - 1;
  const solo = rivales === 1;
  const celda = Math.floor(de / rivales);
  const cartas = juego === 'conga' ? 7 : 3;
  const asientos: Asiento[] = Array.from({ length: rivales }, (_, i) => {
    const x = MARGEN + i * celda;
    if (solo) {
      const libre = x + 48 + 5;
      const paso = juego === 'conga' ? 7 : 9;
      const jx = juego === 'conga' ? libre : libre + CHICA.an + paso * 2 + 8;
      return { silla: 1, retrato: { x, y: 3, an: 48, al: 40, escala: 2 }, nombre: { x: libre, y: 0, an: pano.an - libre }, dorsos: { x: libre, y: 13, paso },
        jugadas: { x: jx, y: 13, paso: juego === 'conga' ? 14 : 22 } };
    }
    const paso = Math.min(juego === 'conga' ? 14 : 11, Math.floor((celda - CHICA.an - 2) / (cartas - 1)));
    const fila = { x, y: 34, paso };
    return { silla: i + 1, retrato: { x, y: 2, an: 24, al: 20, escala: 1 }, nombre: { x, y: 21, an: celda - 2 }, dorsos: juego === 'conga' ? fila : null, jugadas: fila };
  });
  const bajo = al - MARGEN - CARTA.al;
  const medio = bajo - CHICA.al - 4;
  const grande = juego === 'conga';
  const arriba = solo ? 45 : 66;
  // Con mucha gente no hay lugar para los dos: el globo tapa el gesto mientras dura.
  const banda = solo ? arriba + 12 : arriba;
  const mazo: Rect = grande ? { x: MARGEN, y: bajo - CARTA.al - 4, ...CARTA } : { x: MARGEN, y: medio, ...CHICA };
  const pozo: Rect = { ...mazo, x: mazo.x + mazo.an + 3 };
  const lado = pozo.x + pozo.an + 5;
  const misX = pano.an - MARGEN - CHICA.an - 44;
  const globoX = grande ? lado : MARGEN;
  const gesto: Rect = { x: solo ? MARGEN : globoX, y: arriba, an: pano.an - (solo ? MARGEN : globoX) - MARGEN, al: 11 };
  // La taba va en el suelo, con todo lo que se lee debajo.
  const piso = solo ? 48 : 44;
  if (juego === 'taba') gesto.y = piso + 66;
  const tantos: Rect = { x: MARGEN, y: bajo, an: 86, al: CARTA.al };
  const libre = juego === 'truco' ? tantos.x + tantos.an + 4 : MARGEN;
  return {
    pano, asientos, gesto, globo: { x: globoX, y: banda, an: pano.an - globoX - MARGEN, al: medio - banda - 2 },
    nota: juego === 'taba' ? { x: MARGEN + 8, y: piso + 78, an: de - 16, al: 23 } : { x: lado, y: medio - (grande ? 9 : 0), an: (juego === 'truco' ? misX : pano.an) - lado - 4, al: CHICA.al + 4 },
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
  const w = anBotones(an);
  const alto = Math.min(fila, Math.floor((al - MARGEN * 2) / Math.max(1, cuantos)));
  return Array.from({ length: cuantos }, (_, i) => ({ x: an - w - MARGEN, y: al - MARGEN - alto * (cuantos - i) + 1, an: w, al: alto - 1 }));
}
