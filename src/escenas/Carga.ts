import motor from 'motor-phaser';
import { P } from '../arte/paleta.ts';
import { ASPECTO_INICIAL } from '../arte/personaje.ts';
import { MUNDO_AL, MUNDO_AN, TROZO } from '../sim/mapa.ts';
import { cargar } from '../sim/guardado.ts';
import { crearMundo } from '../sim/mundo.ts';
import { FUENTE, caja, rgb, texturaSombra } from './dibujo.ts';

export const OBJETOS_ATLAS = 'objetos';
export const claveSuelo = (cx: number, cy: number): string => `suelo-${cx}-${cy}`;
export const TROZOS = Array.from({ length: Math.ceil(MUNDO_AN / TROZO) * Math.ceil(MUNDO_AL / TROZO) }, (_, i) => {
  const columnas = Math.ceil(MUNDO_AN / TROZO);
  return { cx: i % columnas, cy: Math.floor(i / columnas) };
});

export class Carga extends motor.Scene {
  private fallo = false;

  constructor() {
    super('carga');
  }

  preload(): void {
    const g = this.add.graphics();
    const barra = (avance: number): void => {
      const { width, height } = this.scale;
      const x = Math.floor(width / 2) - 60;
      const y = Math.floor(height / 2) - 4;
      g.clear();
      caja(g, x, y, 120, 8, P.maderaHonda, P.paja);
      g.fillStyle(rgb(P.pajaLuz)).fillRect(x + 2, y + 2, Math.floor(116 * avance), 4);
    };
    barra(0);
    this.load.on('progress', barra);
    this.load.on('loaderror', () => { this.fallo = true; });
    this.load.setPath('arte/');
    this.load.atlas(OBJETOS_ATLAS, 'objetos.png', 'objetos.json');
    for (const { cx, cy } of TROZOS) this.load.image(claveSuelo(cx, cy), `${claveSuelo(cx, cy)}.png`);
    this.load.bitmapFont(FUENTE, 'fuente.png', 'fuente.xml');
  }

  create(): void {
    if (this.fallo) {
      const aviso = document.createElement('p');
      aviso.className = 'aviso';
      aviso.textContent = 'No se pudo cargar el juego. Recargá la página.';
      this.game.canvas.parentElement?.append(aviso);
      return;
    }
    texturaSombra(this);
    // Armar el pago la primera vez tarda un poco: se hace acá y no al salir al campo.
    // La semilla de cargar solo se usa si hay que rehacer una partida vieja.
    crearMundo(1, '', ASPECTO_INICIAL);
    const mundo = cargar(undefined, Date.now() >>> 0);
    this.registry.set('mundo', mundo);
    this.registry.set('modo', 'nueva');
    this.scene.start('inicio');
  }
}
