/** El color de la hora y las luces de la noche: un mapa de luz que multiplica al mundo. */
import { Lienzo } from '../arte/lienzo.ts';
import { luz } from './clima-arte.ts';
import { textura } from './dibujo.ts';

export type Foco = { x: number; y: number; clase: 'fuego' | 'farol' | 'luna' };

/** radios, color que suma y cuánto es corazón parejo. */
const CLASES = { fuego: [104, 70, 0xffbe74, 0.34], farol: [82, 56, 0xffcf85, 0.3], luna: [46, 32, 0x1e2540, 0.35] } as const;
const CUADROS = 3;
const SUMAR = 1, MULTIPLICAR = 2;

export class Luz {
  private escena: Phaser.Scene;
  private mapa: Phaser.GameObjects.RenderTexture;
  private halos: Phaser.GameObjects.Image[] = [];
  private clave = '';

  constructor(escena: Phaser.Scene, profundidad: number) {
    this.escena = escena;
    this.mapa = escena.add.renderTexture(0, 0, escena.scale.width, escena.scale.height).setOrigin(0).setScrollFactor(0).setDepth(profundidad).setBlendMode(MULTIPLICAR).setVisible(false);
    for (const [clase, [rx, ry, tono, lleno]] of Object.entries(CLASES)) for (let i = 0; i < CUADROS; i++) {
      if (!escena.textures.exists(`luz-${clase}-${i}`)) textura(escena, `luz-${clase}-${i}`, luz(rx - (i === 1 ? 2 : 0), ry - (i === 2 ? 2 : 0), tono, 80 + i, lleno));
    }
    if (!escena.textures.exists('halo')) textura(escena, 'halo', luz(20, 17, 0x6a3412, 90, 0.1) as Lienzo);
  }

  /** color: el de la hora. fuerza: cuánto se notan los focos (0 de día). reloj: la llama late. */
  actualizar(color: number, focos: readonly Foco[], fuerza: number, reloj: number, quieto: boolean): void {
    const { width: an, height: al } = this.escena.scale;
    const { scrollX, scrollY } = this.escena.cameras.main;
    const llama = quieto ? 0 : Math.floor(reloj / 150) % CUADROS;
    const vistos = fuerza > 0 ? focos.map((f) => ({ ...f, x: Math.round(f.x) - scrollX, y: Math.round(f.y) - scrollY }))
      .filter((f) => f.x > -110 && f.x < an + 110 && f.y > -80 && f.y < al + 80) : [];

    // El resplandor pegado a la llama, que se ve sobre lo que la tapa.
    let n = 0;
    for (const f of vistos) {
      if (f.clase === 'luna') continue;
      const h = this.halos[n] ?? (this.halos[n] = this.escena.add.image(0, 0, 'halo').setBlendMode(SUMAR).setDepth(this.mapa.depth - 0.5));
      h.setPosition(f.x + scrollX, f.y + scrollY).setAlpha(fuerza * (llama === 1 ? 0.8 : 1)).setVisible(true);
      n++;
    }
    for (let i = n; i < this.halos.length; i++) this.halos[i]!.setVisible(false);

    if (color === 0xffffff) { this.mapa.setVisible(false); this.clave = ''; return; }
    if (this.mapa.width !== an || this.mapa.height !== al) { this.mapa.resize(an, al); this.clave = ''; }
    const clave = `${color},${an},${al},${fuerza.toFixed(2)},${vistos.map((f) => `${f.clase}${f.x},${f.y},${llama}`).join(';')}`;
    this.mapa.setVisible(true);
    if (clave === this.clave) return;
    this.clave = clave;
    this.mapa.clear();
    this.mapa.fill(color);
    for (const f of vistos) this.mapa.stamp(`luz-${f.clase}-${f.clase === 'luna' ? 0 : llama}`, undefined, f.x, f.y, { blendMode: SUMAR, alpha: fuerza });
    this.mapa.render();
  }
}
