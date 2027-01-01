/** Lo que se ve detrás de la portada: el campo de verdad, con el pasto que se mueve, animales y la luz de la hora. */
import { Lienzo } from '../arte/lienzo.ts';
import { P } from '../arte/paleta.ts';
import { movimientoReducido } from '../plataforma/partida.ts';
import { fechaDe } from '../sim/tiempo.ts';
import type { Punto } from '../sim/pais.ts';
import { rgb, textura } from './dibujo.ts';
import { Elenco } from './Elenco.ts';
import { enMundo, enPantalla, hondo } from './iso.ts';
import { ALFA_NOCHE, escalonNoche } from './logica.ts';
import { Fijas, Suelo } from './Zonas.ts';

/** Un potrero abierto del pago, cerca del rancho. */
const FOCO: Punto = { x: 1000, y: 800 };
const VELO = 5e5;

/** Una mata de pasto derecha, apenas volcada y volcada. e: la espiga; l: la hoja al sol; s: el tallo; h: el pie. */
const MATAS = [
  ['.....e.....', '.e...l...e.', '.l...l...l.', '.l.e.s.e.l.', '..l.ls.l.l.', '..s.ls.l.s.', '...lss.ss..', '...sssss...', '..hhhhhhh..'],
  ['......e....', '..e...l...e', '..l...l..l.', '..l.e.s.el.', '..l.l.sl.l.', '..s.ls.l.s.', '...lss.ss..', '...sssss...', '..hhhhhhh..'],
  ['........e..', '....e..l..e', '...l..l..l.', '..l..es.el.', '..l.l.sl.l.', '..s.ls.l.s.', '...lss.ss..', '...sssss...', '..hhhhhhh..'],
] as const;

/** Un número fijo de 0 a 1 para cada mata: el campo se ve igual cada vez. */
const azar = (i: number): number => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };

export class PortadaFondo {
  private escena: Phaser.Scene;
  private suelo: Suelo;
  private fijas: Fijas;
  private elenco: Elenco;
  private matas: { img: Phaser.GameObjects.Image; fase: number }[] = [];
  private velo: Phaser.GameObjects.Graphics;
  private luces: Phaser.GameObjects.Graphics;
  private reloj = 0;
  /** El renglón de la pantalla por donde andan los animales: justo arriba del panel. */
  private piso = 0;

  constructor(escena: Phaser.Scene) {
    this.escena = escena;
    this.suelo = new Suelo(escena);
    this.fijas = new Fijas(escena);
    this.elenco = new Elenco(escena);
    this.velo = escena.add.graphics().setScrollFactor(0).setDepth(VELO);
    this.luces = escena.add.graphics().setScrollFactor(0).setDepth(VELO + 1);
    MATAS.forEach((filas, n) => {
      const l = new Lienzo(filas[0].length, filas.length);
      const color: Record<string, number> = { e: P.pajaLuz, l: P.pastoLuz, s: P.pastoSombra, h: P.pastoHondo };
      filas.forEach((f, y) => [...f].forEach((ch, x) => { if (color[ch] !== undefined) l.punto(x, y, color[ch]!); }));
      textura(escena, `mata-${n}`, l);
    });
  }

  /** Al abrir, al cambiar el tamaño y cada vez que se mueve el panel. piso: hasta dónde se ve el campo. */
  acomodar(piso: number, minuto: number): void {
    const { width: an, height: al } = this.escena.scale;
    const c = enPantalla(FOCO);
    this.escena.cameras.main.setScroll(c.x - Math.floor(an / 2), c.y - Math.floor(al / 2));
    this.piso = Math.max(40, Math.min(al - 8, piso));
    for (const q of this.matas) q.img.destroy();
    const { scrollX, scrollY } = this.escena.cameras.main;
    this.matas = Array.from({ length: Math.floor((an * al) / 1400) }, (_, i) => {
      const x = scrollX + Math.floor(azar(i) * an), y = scrollY + Math.floor(azar(i + 500) * al);
      const img = this.escena.add.image(x, y, 'mata-0').setOrigin(0.5, 1).setDepth(hondo(enMundo({ x, y })));
      return { img, fase: x / 38 + y / 71 };
    });
    this.alumbrar(fechaDe(minuto));
  }

  private alumbrar(f: ReturnType<typeof fechaDe>): void {
    const { width: an, height: al } = this.escena.scale;
    const g = this.velo.clear();
    // Al alba y a la oración la luz se tiñe.
    const escalon = escalonNoche(f.luz);
    if (f.luz > 0.1 && f.luz < 0.95) g.fillStyle(rgb(f.hora < 12 ? P.rosado : P.fuego), 0.2 * (1 - Math.abs(f.luz - 0.5) * 2) + 0.06).fillRect(0, 0, an, al);
    if (escalon) g.fillStyle(rgb(P.linea), ALFA_NOCHE[escalon]!).fillRect(0, 0, an, al);
  }

  actualizar(ms: number, minuto: number, anio: number): void {
    const quieto = movimientoReducido();
    if (!quieto) this.reloj += ms;
    const { width: an, height: al } = this.escena.scale;
    const { scrollX, scrollY } = this.escena.cameras.main;
    const vista = { x: scrollX, y: scrollY, an, al };
    this.suelo.actualizar(vista, anio);
    this.fijas.actualizar(vista);

    // El viento pasa en ondas: las matas se vuelcan una tras otra.
    for (const q of this.matas) {
      const s = Math.sin(this.reloj / 620 - q.fase) + Math.sin(this.reloj / 2300 - q.fase / 3);
      q.img.setTexture(`mata-${quieto || s < 0.5 ? 0 : s < 1.3 ? 1 : 2}`);
    }

    const e = this.elenco, en = (x: number, y: number): Punto => enMundo({ x: scrollX + x, y: scrollY + y });
    e.empezar();
    // Un caballo ensillado que pasta, y cada tanto levanta la cabeza.
    const pasta = this.reloj % 11000 < 7500;
    e.caballo('flete', { pelaje: 1, montura: 'recado', marcha: pasta ? 'pasta' : 'quieto', nada: false }, en(Math.round(an * 0.15), this.piso - 16), 0);
    // Un ñandú que cruza despacio, parándose a picotear.
    const vuelta = 26000, t = (this.reloj + 9000) % vuelta, camina = !quieto && (t % 5200) < 3800;
    const andado = (Math.floor(t / 5200) * 3800 + Math.min(t % 5200, 3800)) / (vuelta / 5200 * 3800);
    const x = quieto ? an * 0.84 : an + 30 - andado * (an + 60);
    e.bicho('nandu', `nandu-${camina ? ([1, 0, 2, 0] as const)[Math.floor(this.reloj / 190) % 4]! : 0}`, en(Math.round(x), this.piso - 7), 3);
    e.terminar();

    // De noche, las luciérnagas.
    const g = this.luces.clear();
    if (quieto || fechaDe(minuto).luz > 0.3) return;
    for (let i = 0; i < 14; i++) {
      if (Math.sin(this.reloj / 500 + i * 2.3) < 0.2) continue;
      const lx = Math.round(azar(i + 40) * an + Math.sin(this.reloj / 1700 + i) * 9), ly = Math.round(azar(i + 80) * al + Math.cos(this.reloj / 1300 + i * 1.7) * 6);
      g.fillStyle(rgb(P.pajaLuz)).fillRect(lx, ly, 1, 1);
      g.fillStyle(rgb(P.flor), 0.35).fillRect(lx - 1, ly, 3, 1).fillRect(lx, ly - 1, 1, 3);
    }
  }
}
