/** El ícono de la aplicación: el gaucho de medio cuerpo contra el sol. Llena el cuadro y lo importante va al medio, porque cada teléfono lo recorta a su manera. */
import { Lienzo } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { TALLES, posar } from '../../src/arte/iso/persona.ts';
import { Modelo } from '../../src/arte/iso/solido.ts';
import { ASPECTO_INICIAL, COMO_SIEMPRE } from '../../src/arte/personaje.ts';

const LADO = 32;
/** Los tamaños que piden los teléfonos y las computadoras: todos múltiplos enteros del dibujo. */
export const TAMANOS = [32, 192, 512] as const;

export function dibujarIcono(tamano: (typeof TAMANOS)[number]): Lienzo {
  const l = new Lienzo(LADO, LADO);
  l.rect(0, 0, LADO, LADO, P.pajaSombra);
  l.elipse(3, 3, 26, 26, P.paja);
  l.elipse(5, 5, 22, 22, P.pajaLuz);
  l.rect(0, 25, LADO, 7, P.pasto);
  l.rect(0, 25, LADO, 1, P.pastoLuz);
  const m = new Modelo();
  posar(m, ASPECTO_INICIAL, 1, 0, COMO_SIEMPRE, TALLES.grande);
  l.pegar(m.dibujar(LADO, LADO + 12, LADO / 2, 39, {}), 0, 0);
  return l.ampliar(tamano / LADO);
}
