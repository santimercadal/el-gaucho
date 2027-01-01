/**
 * El agua y la escarcha sobre los techos. No hay medidas de cada casa: se leen del dibujo, que dice
 * dónde hay paja o teja y dónde termina el alero.
 */
import { Lienzo, azar } from '../arte/lienzo.ts';
import { P } from '../arte/paleta.ts';
import { CASAS, adentroDe, type Caja, type Tipo } from '../sim/mapa.ts';
import type { Mundo } from '../sim/tipos.ts';
import { PLANTA, enCaja } from '../sim/vivo.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { textura } from './dibujo.ts';
import { HOJA_LLUVIA } from './Lluvia.ts';
import { enPantalla, hondo } from './iso.ts';
import type { Fijas } from './Zonas.ts';

/** Los que tienen techo. El número: qué parte de arriba de cada columna cuenta como techo además de la paja y la teja (las azoteas). */
const TECHADOS: Partial<Record<Tipo, number>> = {
  rancho: 0.1, pulperia: 0.1, capilla: 0.1, iglesia: 0.12, azotea: 0.42, casona: 0.3, alto: 0.24, matriz: 0.18, cabildo: 0.25,
  fuerte: 0.25, comedias: 0.2, barraca: 0.2, toldo: 0.45, horno: 0.35, carreta: 0.3,
};
const DE_TECHO = new Set([P.paja, P.pajaLuz, P.pajaSombra, P.pajaHonda, P.teja, P.tejaLuz, P.tejaSombra].map((c) => c & 0xffffff));

type Forma = { /** Píxeles de techo, de a pares x, y dentro del recorte. */ techo: Int16Array; alero: Int16Array };
type Casa = { img: { x: number; y: number }; izq: number; arriba: number; hondo: number; forma: Forma; cuadro: string };
type Chispa = { img: Phaser.GameObjects.Image; queda: number; total: number; cae: number; y: number; goteo: boolean };

export class Techos {
  private escena: Phaser.Scene;
  private formas = new Map<string, Forma>();
  private casas: Casa[] = [];
  private chispas: Chispa[] = [];
  private libres: Phaser.GameObjects.Image[] = [];
  private blancos: Phaser.GameObjects.Image[] = [];
  private lienzo: CanvasRenderingContext2D | null = null;
  private deuda = { techo: 0, alero: 0 };

  constructor(escena: Phaser.Scene) {
    this.escena = escena;
  }

  /** Lo que se ve por dentro, donde no tiene que caer agua. */
  static secos(m: Mundo): Caja[] {
    const { pos } = m.jugador, r: Caja[] = [];
    const casa = (c: { x: number; y: number }): void => { if (adentroDe(c, pos)) r.push({ x0: c.x - 56, x1: c.x + 56, y0: c.y - 64, y1: c.y + 1 }); };
    CASAS.forEach(casa);
    for (const o of m.obras) {
      if (o.avance < 1) continue;
      if (o.clase === 'rancho') casa(o.pos);
      else if (o.clase === 'enramada' && enCaja(PLANTA.enramada, o.pos, pos)) r.push({ x0: o.pos.x - 38, x1: o.pos.x + 38, y0: o.pos.y - 40, y1: o.pos.y + 2 });
    }
    return r;
  }

  private forma(cuadro: string, parte: number): Forma {
    let f = this.formas.get(cuadro);
    if (f) return f;
    const c = this.escena.textures.get(OBJETOS_ATLAS).get(cuadro);
    const an = c.cutWidth, al = c.cutHeight;
    if (!this.lienzo) { const h = document.createElement('canvas'); h.width = h.height = 512; this.lienzo = h.getContext('2d', { willReadFrequently: true })!; }
    this.lienzo.clearRect(0, 0, an, al);
    this.lienzo.drawImage(c.source.image as HTMLImageElement, c.cutX, c.cutY, an, al, 0, 0, an, al);
    const d = this.lienzo.getImageData(0, 0, an, al).data;
    const rgbDe = (i: number): number => (d[i * 4]! << 16) | (d[i * 4 + 1]! << 8) | d[i * 4 + 2]!;
    const techo: number[] = [], alero: number[] = [];
    for (let x = 0; x < an; x++) {
      let tope = -1, base = -1;
      for (let y = 0; y < al; y++) if (d[(y * an + x) * 4 + 3]! === 255) { if (tope < 0) tope = y; base = y; }
      if (tope < 0) continue;
      const hasta = tope + Math.max(2, (base - tope) * parte);
      let ultimo = -1;
      for (let y = tope; y <= base; y++) {
        const i = y * an + x;
        if (d[i * 4 + 3]! !== 255) continue;
        const paja = DE_TECHO.has(rgbDe(i));
        if (paja || y <= hasta) techo.push(x, y);
        if (paja) ultimo = y;
      }
      // El alero: donde se acaba la paja o la teja y abajo hay pared.
      if (ultimo >= 0 && ultimo < base - 8 && x % 3 === 1) alero.push(x, ultimo + 1);
    }
    this.formas.set(cuadro, (f = { techo: Int16Array.from(techo), alero: Int16Array.from(alero) }));
    return f;
  }

  private anotar(cuadro: string, x: number, y: number, profundidad: number, parte: number): void {
    const c = this.escena.textures.get(OBJETOS_ATLAS).get(cuadro);
    const ox = c.customPivot ? c.pivotX : 0.5, oy = c.customPivot ? c.pivotY : (c.realHeight - 2) / c.realHeight;
    this.casas.push({ img: { x, y }, cuadro, hondo: profundidad, forma: this.forma(cuadro, parte), izq: Math.round(x - ox * c.realWidth) + c.x, arriba: Math.round(y - oy * c.realHeight) + c.y });
  }

  /** Los techos que se ven ahora. */
  private buscar(m: Mundo, fijas: Fijas): void {
    this.casas.length = 0;
    for (const tipo of Object.keys(TECHADOS) as Tipo[]) for (const p of fijas.de(tipo)) {
      if (p.img.visible) this.anotar(p.img.frame.name, p.img.x, p.img.y, p.img.depth, TECHADOS[tipo]!);
    }
    const { width: an, height: al } = this.escena.scale, { scrollX, scrollY } = this.escena.cameras.main;
    const { pos } = m.jugador;
    const mia = (c: { x: number; y: number }): void => {
      const e = enPantalla(c);
      if (adentroDe(c, pos) || e.x < scrollX - 100 || e.x > scrollX + an + 100 || e.y < scrollY - 20 || e.y > scrollY + al + 100) return;
      this.anotar('casa-techo', e.x, e.y, hondo({ x: c.x, y: c.y + 1 }), 0.1);
    };
    CASAS.forEach(mia);
    for (const o of m.obras) if (o.clase === 'rancho' && o.avance >= 1) mia(o.pos);
  }

  private chispa(cuadro: string, x: number, y: number, profundidad: number, ms: number, cae: number, goteo: boolean): void {
    const img = this.libres.pop() ?? this.escena.add.image(0, 0, HOJA_LLUVIA);
    img.setTexture(HOJA_LLUVIA, cuadro).setOrigin(0).setPosition(x, y).setDepth(profundidad).setVisible(true);
    this.chispas.push({ img, queda: ms, total: ms, cae, y, goteo });
  }

  /** cuanta: la lluvia de 0 a 1. gotea: lo que sigue cayendo de los aleros cuando ya paró. blanco: la helada. */
  actualizar(m: Mundo, ms: number, fijas: Fijas, cuanta: number, gotea: number, blanco: number): void {
    if (cuanta || gotea || blanco) this.buscar(m, fijas); else this.casas.length = 0;
    this.helar(blanco);
    for (let i = this.chispas.length - 1; i >= 0; i--) {
      const c = this.chispas[i]!;
      c.queda -= ms;
      if (c.queda <= 0) {
        // La gota del alero termina salpicando al pie.
        if (c.goteo) { c.goteo = false; c.queda = c.total = 140; c.cae = 0; c.y = c.img.y; c.img.setTexture(HOJA_LLUVIA, 'techo1'); c.img.x -= 3; c.img.y -= 1; c.y = c.img.y; continue; }
        this.libres.push(c.img.setVisible(false));
        this.chispas.splice(i, 1);
        continue;
      }
      const va = 1 - c.queda / c.total;
      if (c.cae) c.img.y = c.y + Math.round(c.cae * va * va);
      else if (va > 0.5 && c.img.frame.name === 'techo0') c.img.setFrame('techo1');
    }
    if (!this.casas.length) return;
    let pixeles = 0, bordes = 0;
    for (const c of this.casas) { pixeles += c.forma.techo.length / 2; bordes += c.forma.alero.length / 2; }
    this.deuda.techo = Math.min(20, this.deuda.techo + (ms * cuanta * pixeles) / 26000);
    this.deuda.alero = Math.min(6, this.deuda.alero + (ms * Math.max(cuanta, gotea * 0.25) * bordes) / 2600);
    const elegir = (de: 'techo' | 'alero', total: number): [Casa, number, number] | null => {
      let n = Math.floor(Math.random() * total);
      for (const c of this.casas) {
        const l = c.forma[de], hay = l.length / 2;
        if (n < hay) return [c, c.izq + l[n * 2]!, c.arriba + l[n * 2 + 1]!];
        n -= hay;
      }
      return null;
    };
    for (; this.deuda.techo >= 1 && this.chispas.length < 130; this.deuda.techo--) {
      const q = elegir('techo', pixeles);
      if (q) this.chispa('techo0', q[1] - 3, q[2] - 3, q[0].hondo + 0.4, 150, 0, false);
    }
    for (; this.deuda.alero >= 1 && this.chispas.length < 170; this.deuda.alero--) {
      const q = elegir('alero', bordes);
      if (q) this.chispa('goteo', q[1], q[2], q[0].hondo + 0.4, 260, 17, true);
    }
  }

  /** La escarcha del techo: una capa por cada casa a la vista. */
  private helar(blanco: number): void {
    let n = 0;
    if (blanco > 0.02) for (const c of this.casas) {
      const clave = `escarcha-techo-${c.cuadro}`;
      if (!this.escena.textures.exists(clave)) {
        const f = this.escena.textures.get(OBJETOS_ATLAS).get(c.cuadro), l = new Lienzo(f.cutWidth, f.cutHeight), t = c.forma.techo;
        for (let i = 0; i < t.length; i += 2) {
          const h = azar(t[i]!, t[i + 1]!, 61);
          if (h < 0.3) l.punto(t[i]!, t[i + 1]!, h < 0.08 ? P.hueso : ((0x90000000 | (P.espuma & 0xffffff)) >>> 0));
        }
        textura(this.escena, clave, l);
      }
      const img = this.blancos[n] ?? (this.blancos[n] = this.escena.add.image(0, 0, clave).setOrigin(0));
      img.setTexture(clave).setPosition(c.izq, c.arriba).setDepth(c.hondo + 0.3).setAlpha(blanco).setVisible(true);
      n++;
    }
    for (let i = n; i < this.blancos.length; i++) this.blancos[i]!.setVisible(false);
  }
}
