/** Ayudas de dibujo comunes a las escenas. */
import { Lienzo, SOMBRA } from '../arte/lienzo.ts';
import { COMO_SIEMPRE, CUADRO_AL, CUADRO_AN, LANZA_ARRIBA, LANZA_LADO, VISTAS, hojaPersonaje, type Aspecto, type Figura } from '../arte/personaje.ts';
import { dibujarGuri } from '../arte/guri.ts';
import { llevaBombacha } from '../sim/epoca.ts';
import type { Medir } from './logica.ts';

export const FUENTE = 'fuente';
export const PERSONAJE = 'personaje';
export const SOMBRITA = 'sombrita';
export const rgb = (color: number): number => color & 0xffffff;

/** Crea la textura la primera vez y después la repinta en el mismo canvas. */
export function textura(escena: Phaser.Scene, clave: string, l: Lienzo): Phaser.Textures.CanvasTexture {
  const t = (escena.textures.exists(clave) ? escena.textures.get(clave) : escena.textures.createCanvas(clave, l.an, l.al)) as Phaser.Textures.CanvasTexture;
  if (t.width !== l.an || t.height !== l.al) t.setSize(l.an, l.al);
  const datos = new ImageData(l.an, l.al);
  l.px.forEach((q, i) => datos.data.set([(q >>> 16) & 255, (q >>> 8) & 255, q & 255, q >>> 24], i * 4));
  t.context.putImageData(datos, 0, 0);
  t.refresh();
  t.setFilter(1); // NEAREST
  return t;
}

/** Hoja de 3 vistas × 3 pasos. Una clave usa siempre la misma postura: así los cuadros no cambian de medida. */
export function texturaFigura(escena: Phaser.Scene, clave: string, aspecto: Aspecto, figura?: Figura): void {
  // Lo que se lleva abajo depende del año: se decide acá, para todos los que se dibujan.
  const hoja = hojaPersonaje(aspecto, llevaBombacha(aspecto) ? { ...(figura ?? COMO_SIEMPRE), bombacha: true } : figura);
  const t = textura(escena, clave, hoja);
  const an = hoja.an / 3;
  const al = hoja.al / 3;
  VISTAS.forEach((vista, j) => {
    for (let paso = 0; paso < 3; paso++)
      if (!t.has(`${vista}-${paso}`)) {
        const cuadro = t.add(`${vista}-${paso}`, 0, paso * an, j * al, an, al);
        // Con la lanza el dibujo es más grande, pero el cuadro sigue midiendo lo mismo: lo demás asoma afuera.
        if (al > CUADRO_AL) cuadro?.setTrim(CUADRO_AN, CUADRO_AL, -LANZA_LADO, -LANZA_ARRIBA, an, al);
      }
  });
}
/** La hoja de un chico, con los mismos cuadros que la de un grande. */
export function texturaChico(escena: Phaser.Scene, clave: string, aspecto: Aspecto, talle: 'guri' | 'grande'): void {
  const hoja = new Lienzo(CUADRO_AN * 3, CUADRO_AL * 3);
  VISTAS.forEach((vista, j) => { for (const paso of [0, 1, 2] as const) hoja.pegar(dibujarGuri(aspecto, vista, paso, talle), paso * CUADRO_AN, j * CUADRO_AL); });
  const t = textura(escena, clave, hoja);
  VISTAS.forEach((vista, j) => { for (let paso = 0; paso < 3; paso++) if (!t.has(`${vista}-${paso}`)) t.add(`${vista}-${paso}`, 0, paso * CUADRO_AN, j * CUADRO_AL, CUADRO_AN, CUADRO_AL); });
}
export const texturaPersonaje = (escena: Phaser.Scene, aspecto: Aspecto): void => texturaFigura(escena, PERSONAJE, aspecto);

export const SOMBRA_AN = 14;
export const SOMBRA_AL = 5;
export function texturaSombra(escena: Phaser.Scene): void {
  const l = new Lienzo(SOMBRA_AN, SOMBRA_AL);
  l.elipse(0, 0, SOMBRA_AN, SOMBRA_AL, SOMBRA);
  textura(escena, SOMBRITA, l);
}

export const texto = (escena: Phaser.Scene, x: number, y: number, s: string, color: number): Phaser.GameObjects.BitmapText =>
  escena.add.bitmapText(Math.floor(x), Math.floor(y), FUENTE, s).setTint(rgb(color));

/** Ancho en píxeles de un texto con la fuente del juego. */
export function medidor(escena: Phaser.Scene): Medir {
  const letras = escena.cache.bitmapFont.get(FUENTE).data.chars as Record<number, { xAdvance: number }>;
  return (s) => {
    let an = 0;
    for (let i = 0; i < s.length; i++) an += letras[s.charCodeAt(i)]?.xAdvance ?? 6;
    return an - 1;
  };
}

/** Fila donde arranca un texto para que las mayúsculas queden centradas en una caja de alto `al`. */
export const centradoY = (y: number, al: number): number => y + Math.floor((al - 7) / 2) - 3;

/** Rectángulo con borde de 1 px. */
export function caja(g: Phaser.GameObjects.Graphics, x: number, y: number, an: number, al: number, fondo: number, borde: number): void {
  g.fillStyle(rgb(borde)).fillRect(x, y, an, al);
  g.fillStyle(rgb(fondo)).fillRect(x + 1, y + 1, an - 2, al - 2);
}
