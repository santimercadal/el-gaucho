import { ajustes, alCambiarAjustes, type Ajustes } from './ajustes.ts';

/** Tamaño lógico del juego y cuántos píxeles físicos ocupa cada píxel lógico. */
export type Pantalla = { an: number; al: number; zoom: number };

/** El teléfono más común (360 a 412 de ancho, densidad 2,6 a 3) queda con cuatro píxeles físicos por píxel del juego. */
export const AN_MINIMO = 270;
/** En isométrico las casas suben: a la compu se le da más alto a la vista. */
export const AL_MINIMO = 216;

/** Píxeles físicos enteros que entran en una medida CSS. */
const fisicos = (css: number, dpr: number): number => Math.max(1, Math.floor(css * dpr + 1e-6));

/** Con «grande» se ve menos juego, pero nunca menos que esto: de ahí para abajo los paneles no entran. */
const AN_APRETADO = 240;
const AL_APRETADO = 180;
const ESCALON: Record<Ajustes['tamano'], number> = { chico: -1, normal: 0, grande: 1 };

const normal = (anFis: number, alFis: number): number => Math.max(1, Math.floor(Math.min(anFis / AN_MINIMO, alFis / AL_MINIMO)));
/** El zoom de ese tamaño, siempre entero. null: esta pantalla no lo aguanta y queda como normal. */
function zoomDe(anFis: number, alFis: number, tamano: Ajustes['tamano']): number | null {
  const z = normal(anFis, alFis) + ESCALON[tamano];
  if (tamano === 'normal') return z;
  if (tamano === 'chico') return z >= 2 ? z : null;
  return anFis / z >= AN_APRETADO && alFis / z >= AL_APRETADO ? z : null;
}
/** Los tamaños que cambian algo en esta pantalla. */
export const tamanosPosibles = (anCss: number, alCss: number, dpr: number): Ajustes['tamano'][] =>
  (['normal', 'grande', 'chico'] as const).filter((t) => zoomDe(fisicos(anCss, dpr), fisicos(alCss, dpr), t) !== null);

export function calcularPantalla(anCss: number, alCss: number, dpr: number, tamano: Ajustes['tamano'] = 'normal'): Pantalla {
  const anFis = fisicos(anCss, dpr);
  const alFis = fisicos(alCss, dpr);
  const zoom = zoomDe(anFis, alFis, tamano) ?? normal(anFis, alFis);
  // Hacia arriba: cubre la ventana entera y lo que sobra (menos de un píxel del juego) queda recortado.
  return { an: Math.ceil(anFis / zoom), al: Math.ceil(alFis / zoom), zoom };
}

const densidad = (): number => window.devicePixelRatio || 1;
export const medirPantalla = (marco: HTMLElement): Pantalla => calcularPantalla(marco.clientWidth, marco.clientHeight, densidad(), ajustes().tamano);
export const tamanosDe = (marco: HTMLElement): Ajustes['tamano'][] => tamanosPosibles(marco.clientWidth, marco.clientHeight, densidad());

function aplicar(juego: Phaser.Game, marco: HTMLElement): void {
  const dpr = densidad();
  const { an, al, zoom } = medirPantalla(marco);
  juego.scale.resize(an, al);
  juego.scale.setZoom(zoom / dpr);
  // La medida real va por variables de estilo (ver estilo.css): Phaser recorta la suya a la ventana y estiraría columnas.
  marco.style.setProperty('--ancho', `${(an * zoom) / dpr}px`);
  marco.style.setProperty('--alto', `${(al * zoom) / dpr}px`);
  juego.scale.refresh();
}

/** Mantiene el canvas ajustado ante cambios de tamaño y de densidad (zoom del navegador, otro monitor). */
export function conectarPantalla(juego: Phaser.Game, marco: HTMLElement): void {
  const ajustar = (): void => aplicar(juego, marco);
  const vigilarDensidad = (): void => {
    window.matchMedia(`(resolution: ${densidad()}dppx)`).addEventListener('change', () => { ajustar(); vigilarDensidad(); }, { once: true });
  };
  window.addEventListener('resize', ajustar);
  window.visualViewport?.addEventListener('resize', ajustar);
  vigilarDensidad();
  ajustar();
  // Solo el tamaño mueve la pantalla; se entera antes que las escenas, que se suscriben después.
  let tamano = ajustes().tamano;
  alCambiarAjustes(() => { if (ajustes().tamano !== tamano) { tamano = ajustes().tamano; ajustar(); } });
}
