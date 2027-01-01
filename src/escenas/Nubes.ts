/** Lo que pasa por el aire: la sombra de las nubes que cruza el campo y los bancos de neblina. Van con el mundo. */
import { azar } from '../arte/lienzo.ts';
import { P } from '../arte/paleta.ts';
import { AGUA_S, mancha } from './clima-arte.ts';
import { textura } from './dibujo.ts';
import type { Mojado } from './Mojado.ts';

const FORMAS = 3;
type Capa = { clave: string; an: number; al: number; celdaX: number; celdaY: number; llena: number; imagenes: Phaser.GameObjects.Image[] };

export class Nubes {
  private escena: Phaser.Scene;
  private piso: Mojado;
  private sombras: Capa = { clave: 'nube', an: 330, al: 190, celdaX: 420, celdaY: 290, llena: 0.75, imagenes: [] };
  private bancos: Capa = { clave: 'banco', an: 300, al: 72, celdaX: 230, celdaY: 96, llena: 0.6, imagenes: [] };
  private velo: Phaser.GameObjects.Graphics;
  private corrido = 0;
  private claveVelo = '';

  constructor(escena: Phaser.Scene, piso: Mojado, profundidad: number) {
    this.escena = escena;
    this.piso = piso;
    this.velo = escena.add.graphics().setScrollFactor(0).setDepth(profundidad + 0.05);
    for (let i = 0; i < FORMAS; i++) {
      if (!escena.textures.exists(`nube-${i}`)) textura(escena, `nube-${i}`, mancha(this.sombras.an, this.sombras.al, 100 + i * 3, 0x3a4470, 0.4));
      if (!escena.textures.exists(`banco-${i}`)) textura(escena, `banco-${i}`, mancha(this.bancos.an, this.bancos.al, 120 + i * 3, P.hueso, 0.6));
    }
    for (const c of [this.sombras, this.bancos]) for (let i = 0; i < 20; i++) c.imagenes.push(escena.add.image(0, 0, `${c.clave}-0`).setDepth(profundidad + (c === this.bancos ? 0.1 : 0)).setVisible(false));
  }

  /** sombra y niebla: de 0 a 1. fuerza: el viento, que las empuja. */
  actualizar(ms: number, sombra: number, niebla: number, fuerza: number, reducido: boolean): void {
    if (!reducido) this.corrido += ms * fuerza * 0.05;
    this.poner(this.sombras, sombra, this.corrido, () => 1);
    // La neblina se junta sobre el agua y los bajos.
    this.poner(this.bancos, niebla, this.corrido * 0.3, (x, y) => (this.piso.clase(x, y) === AGUA_S ? 0.9 : 0.5));
    const { width: an, height: al } = this.escena.scale;
    const clave = `${Math.round(niebla * 30)},${an},${al}`;
    if (clave === this.claveVelo) return;
    this.claveVelo = clave;
    this.velo.clear();
    if (niebla > 0.02) this.velo.fillStyle(0xd8e2e6, Math.round(niebla * 30) / 250).fillRect(0, 0, an, al);
  }

  private poner(c: Capa, cuanto: number, corrido: number, peso: (x: number, y: number) => number): void {
    let n = 0;
    if (cuanto > 0.02) {
      const { width: an, height: al } = this.escena.scale, { scrollX, scrollY } = this.escena.cameras.main;
      const dx = Math.round(corrido);
      for (let j = Math.floor((scrollY - c.al) / c.celdaY); j <= Math.floor((scrollY + al + c.al) / c.celdaY); j++) {
        for (let i = Math.floor((scrollX - dx - c.an) / c.celdaX); i <= Math.floor((scrollX - dx + an + c.an) / c.celdaX) && n < c.imagenes.length; i++) {
          if (azar(i, j, 91) >= c.llena) continue;
          const x = i * c.celdaX + Math.floor(azar(i, j, 92) * c.celdaX * 0.6) + dx, y = j * c.celdaY + Math.floor(azar(i, j, 93) * c.celdaY * 0.6);
          if (x + c.an / 2 < scrollX || x - c.an / 2 > scrollX + an || y + c.al / 2 < scrollY || y - c.al / 2 > scrollY + al) continue;
          const img = c.imagenes[n++]!;
          img.setTexture(`${c.clave}-${Math.floor(azar(i, j, 94) * FORMAS)}`).setPosition(x, y).setAlpha(cuanto * peso(x, y)).setVisible(true);
        }
      }
    }
    for (let i = n; i < c.imagenes.length; i++) if (c.imagenes[i]!.visible) c.imagenes[i]!.setVisible(false);
  }
}
