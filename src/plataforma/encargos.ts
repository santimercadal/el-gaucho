/** Lo que se le encarga al hilo dibujante. Corre igual en el hilo o, si el navegador no lo deja, en el juego. */
import { dibujarSuelo } from '../arte/suelo.ts';

/** Un trozo de suelo: su esquina y su lado, en píxeles de la pantalla. */
export type Encargo = { clave: string; x: number; y: number; lado: number; anio: number };
export type Entrega = { clave: string; an: number; al: number; puntos: Uint8ClampedArray<ArrayBuffer> };

export function atender(e: Encargo): Entrega {
  const l = dibujarSuelo(e.x, e.y, e.lado, e.lado, e.anio);
  const puntos = new Uint8ClampedArray(l.px.length * 4);
  for (let i = 0; i < l.px.length; i++) {
    const q = l.px[i]!;
    puntos[i * 4] = (q >>> 16) & 255;
    puntos[i * 4 + 1] = (q >>> 8) & 255;
    puntos[i * 4 + 2] = q & 255;
    puntos[i * 4 + 3] = q >>> 24;
  }
  return { clave: e.clave, an: l.an, al: l.al, puntos };
}
