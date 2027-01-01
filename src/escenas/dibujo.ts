/** Ayudas de dibujo comunes a las escenas. */
import type { Lienzo } from '../arte/lienzo.ts';
import type { Punto } from '../sim/pais.ts';
import { enPantalla, hondo } from './iso.ts';
import type { Medir } from './logica.ts';

export const FUENTE = 'fuente';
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

/** Pone un cuadro del atlas con su apoyo. Los dibujos planos, sin apoyo propio, se paran sobre su borde de abajo. */
export function cuadroEn(img: Phaser.GameObjects.Image, nombre: string): Phaser.GameObjects.Image {
  if (img.texture.key !== 'objetos' || img.frame.name !== nombre) img.setTexture('objetos', nombre);
  return img.frame.customPivot ? img : img.setOrigin(0.5, (img.height - 2) / img.height);
}
/** Lo apoya en ese punto del mundo. alto: cuánto está levantado; sobre: apenas por delante (o por detrás) de lo que está ahí mismo. */
export function apoyar(img: Phaser.GameObjects.Image, p: Punto, alto = 0, sobre = 0): Phaser.GameObjects.Image {
  const e = enPantalla(p, alto);
  return img.setPosition(e.x, e.y).setDepth(hondo(p) + sobre);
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

/** Lo mismo para varios renglones, cada uno `paso` más abajo: dónde arranca el primero. */
export const centradoVarios = (y: number, al: number, cuantos: number, paso = 11): number => y + Math.floor((al - 7 - (cuantos - 1) * paso) / 2) - 3;

/** Rectángulo con borde de 1 px. */
export function caja(g: Phaser.GameObjects.Graphics, x: number, y: number, an: number, al: number, fondo: number, borde: number): void {
  g.fillStyle(rgb(borde)).fillRect(x, y, an, al);
  g.fillStyle(rgb(fondo)).fillRect(x + 1, y + 1, an - 2, al - 2);
}
