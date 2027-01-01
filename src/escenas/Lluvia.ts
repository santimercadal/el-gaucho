/**
 * La lluvia sobre el mundo. Cada gota tiene su lugar en el suelo y cae hasta ahí: al caminar queda donde estaba,
 * y donde pega salpica según lo que haya. Atrás, cortinas finas; adelante, gotas largas y rápidas.
 */
import { ALZA } from '../arte/iso/solido.ts';
import type { Caja } from '../sim/mapa.ts';
import { AGUA_S, INCLINA, LARGO_FINA, LARGO_GOTA, PIEDRA_S, TIERRA_S, anchoGota, cuadrosDeLluvia } from './clima-arte.ts';
import { textura } from './dibujo.ts';
import { enMundo } from './iso.ts';
import { apilar, type Mojado } from './Mojado.ts';
import { viento } from './viento.ts';
import { BAJO_TODO } from './Zonas.ts';
import type { Clima } from '../sim/tipos.ts';

export const HOJA_LLUVIA = 'lluvia';
/** Desde qué altura se ven caer. */
const ALTO = 150;
/** Píxeles de dibujo por milisegundo. */
const CAE = 0.4, CAE_FINA = 0.27;
const PAJAS = 22;

export function hojaDeLluvia(escena: Phaser.Scene): void {
  if (escena.textures.exists(HOJA_LLUVIA)) return;
  const cuadros = cuadrosDeLluvia(), { canvas, marcos } = apilar(cuadros.map((c) => c.lienzo), 8);
  const t = textura(escena, HOJA_LLUVIA, canvas);
  cuadros.forEach((c, i) => { const m = marcos[i]!; t.add(c.nombre, 0, m.x, m.y, m.an, m.al); });
}

type Gota = { bob: Phaser.GameObjects.Bob; x: number; y: number; h: number; v: number; k: number };
type Golpe = { bob: Phaser.GameObjects.Bob; queda: number; total: number; clase: string; n: number; x: number; y: number };
type Paja = { bob: Phaser.GameObjects.Bob; x: number; y: number; fase: number };

/** Cuántos momentos tiene cada salpicadura, cuánto dura y dónde se apoya su cuadro. */
const GOLPES: Record<string, { n: number; ms: number; dx: number; dy: number }> = {
  aro: { n: 3, ms: 390, dx: 7, dy: 4 }, piedra: { n: 3, ms: 210, dx: 4, dy: 4 }, barro: { n: 3, ms: 230, dx: 4, dy: 4 }, pasto: { n: 2, ms: 120, dx: 1, dy: 1 },
};

const modulo = (v: number, m: number): number => ((v % m) + m) % m;

export class Lluvia {
  private escena: Phaser.Scene;
  private piso: Mojado;
  private atras: Phaser.GameObjects.Blitter;
  private adelante: Phaser.GameObjects.Blitter;
  private suelo: Phaser.GameObjects.Blitter;
  private finas: Gota[] = [];
  private gotas: Gota[] = [];
  private golpes: Golpe[] = [];
  private pajas: Paja[] = [];
  private siguiente = 0;
  private reloj = 0;
  private cuadros = new Map<string, Phaser.Textures.Frame>();
  /** Lo que hay techado y a la vista por dentro: ahí no cae nada. */
  secos: Caja[] = [];

  constructor(escena: Phaser.Scene, piso: Mojado, profundidad: number) {
    this.escena = escena;
    this.piso = piso;
    hojaDeLluvia(escena);
    this.suelo = escena.add.blitter(0, 0, HOJA_LLUVIA).setDepth(BAJO_TODO + 0.9);
    this.atras = escena.add.blitter(0, 0, HOJA_LLUVIA).setDepth(profundidad);
    this.adelante = escena.add.blitter(0, 0, HOJA_LLUVIA).setDepth(profundidad + 0.1);
  }

  private cuadro(nombre: string): Phaser.Textures.Frame {
    let c = this.cuadros.get(nombre);
    if (!c) this.cuadros.set(nombre, (c = this.escena.textures.get(HOJA_LLUVIA).get(nombre)));
    return c;
  }

  /** Si lo que se dibuja en ese píxel cae dentro de un interior. */
  private cubierto(x: number, y: number): boolean {
    for (const c of this.secos) for (let alto = 0; alto <= 48; alto += 12) {
      const p = enMundo({ x, y: y + alto * ALZA });
      if (p.x > c.x0 && p.x < c.x1 && p.y > c.y0 && p.y < c.y1) return true;
    }
    return false;
  }

  /** cuanta: de 0 a 1. Con menos movimiento caen la mitad y el viento no trae ráfagas ni pajas. */
  actualizar(ms: number, cuanta: number, minuto: number, clima: Clima, vientoAhora: number, reducido: boolean): void {
    this.reloj += ms;
    const { width: an, height: al } = this.escena.scale;
    const { scrollX, scrollY } = this.escena.cameras.main;
    const x0 = scrollX - 40, ancho = an + 80, y0 = scrollY - 10, largo = al + ALTO;
    const area = an * al * (reducido ? 0.5 : 1);
    const cielo = { x0, ancho, y0, largo };
    // La garúa es casi todo cortina fina; la tormenta, gotas gordas.
    this.correr(this.finas, this.atras, cuanta ? Math.round((area * (0.4 + cuanta)) / 250) : 0, ms, cielo, LARGO_FINA, CAE_FINA, 0.7, vientoAhora, minuto, clima, reducido);
    this.correr(this.gotas, this.adelante, Math.round((area * cuanta * cuanta) / 360 + (area * cuanta) / 1100), ms, cielo, LARGO_GOTA, CAE * (0.8 + cuanta * 0.3), 1, vientoAhora, minuto, clima, reducido);
    this.salpicar(ms);
    this.volar(ms, clima, vientoAhora, minuto, reducido, cielo);
  }

  private correr(lista: Gota[], hoja: Phaser.GameObjects.Blitter, cuantas: number, ms: number, cielo: { x0: number; ancho: number; y0: number; largo: number },
    alto: number, cae: number, alfa: number, fuerza: number, minuto: number, clima: Clima, reducido: boolean): void {
    const fina = alto === LARGO_FINA, nombre = fina ? 'fina' : 'gota';
    const { x0, ancho, y0, largo } = cielo;
    while (lista.length < cuantas) {
      const bob = hoja.create(0, 0, this.cuadro(`${nombre}0`)).setAlpha(alfa);
      lista.push({ bob, x: x0 + Math.random() * ancho, y: y0 + Math.random() * largo, h: Math.random() * ALTO, v: 0.85 + Math.random() * 0.3, k: 99 });
    }
    // Las cortinas: franjas más y menos tupidas que el viento se lleva.
    const corre = (this.reloj * (fina ? 0.03 : 0.05)) * (fuerza >= 0 ? 1 : -1);
    for (let i = 0; i < lista.length; i++) {
      const g = lista[i]!, bob = g.bob;
      if (i >= cuantas) { if (bob.visible) bob.setVisible(false); continue; }
      g.h -= ms * cae * g.v;
      if (g.h <= 0) {
        if (!fina) this.pegar(g.x, g.y);
        g.h = ALTO * (0.7 + Math.random() * 0.3);
        g.x = x0 + Math.random() * ancho;
        g.y = y0 + Math.random() * largo;
        g.k = 99;
      }
      g.x = x0 + modulo(g.x - x0, ancho);
      g.y = y0 + modulo(g.y - y0, largo);
      // Cada gota toma la inclinación del viento que hay donde nace, y la sostiene hasta caer.
      if (g.k === 99) {
        const r = reducido ? 0 : viento(g.x, g.y, minuto, clima).rafaga;
        const s = fuerza * (1 + r * 0.6) * 0.55;
        g.k = Math.max(-INCLINA, Math.min(INCLINA, Math.round(s * 8)));
        bob.setFrame(this.cuadro(`${nombre}${g.k}`));
      }
      const s = g.k / 8, cabezaX = g.x - g.h * s, cabezaY = g.y - g.h;
      const x = Math.round(cabezaX) - (g.k > 0 ? anchoGota(g.k, alto) - 1 : 0), y = Math.round(cabezaY) - alto + 1;
      bob.x = x;
      bob.y = y;
      const u = g.x + g.y * 0.4 - corre;
      const ver = (!fina || Math.sin(u / 23) + Math.sin(u / 61 + 2) > -0.7) && !(this.secos.length && this.cubierto(cabezaX, cabezaY));
      if (bob.visible !== ver) bob.setVisible(ver);
    }
  }

  /** La gota llegó al suelo: salpica según lo que hay. */
  private pegar(x: number, y: number): void {
    if (this.secos.length && this.cubierto(x, y)) return;
    const clase = this.piso.clase(x, y);
    const charco = this.piso.enCharco(x, y);
    const que = clase === AGUA_S || charco ? 'aro' : clase === PIEDRA_S ? 'piedra' : clase === TIERRA_S ? 'barro' : 'pasto';
    // En el pasto casi no se ve pegar.
    if (que === 'pasto' && Math.random() > 0.3) return;
    this.golpe(que, x, y);
  }

  golpe(clase: string, x: number, y: number): void {
    const tope = 150;
    let g = this.golpes[this.siguiente];
    if (!g) {
      const bob = this.suelo.create(0, 0, this.cuadro('pasto0'));
      this.golpes.push((g = { bob, queda: 0, total: 0, clase, n: -1, x: 0, y: 0 }));
    }
    this.siguiente = (this.siguiente + 1) % tope;
    const q = GOLPES[clase]!;
    g.clase = clase;
    g.queda = g.total = q.ms;
    g.n = -1;
    g.bob.x = Math.round(x) - q.dx;
    g.bob.y = Math.round(y) - q.dy;
  }

  private salpicar(ms: number): void {
    for (const g of this.golpes) {
      if (g.queda <= 0) continue;
      g.queda -= ms;
      if (g.queda <= 0) { g.bob.setVisible(false); continue; }
      const q = GOLPES[g.clase]!, n = Math.min(q.n - 1, Math.floor((1 - g.queda / g.total) * q.n));
      if (n !== g.n) { g.n = n; g.bob.setFrame(this.cuadro(`${g.clase}${n}`)); if (!g.bob.visible) g.bob.setVisible(true); }
    }
  }

  /** Pajas y hojas que el viento levanta antes y durante el agua. */
  private volar(ms: number, clima: Clima, fuerza: number, minuto: number, reducido: boolean, c: { x0: number; ancho: number; y0: number; largo: number }): void {
    const hay = !reducido && clima !== 'despejado';
    if (hay && !this.pajas.length) for (let i = 0; i < PAJAS; i++) {
      this.pajas.push({ bob: this.adelante.create(0, 0, this.cuadro(`paja${i % 3}`)), x: c.x0 + Math.random() * c.ancho, y: c.y0 + Math.random() * c.largo, fase: Math.random() * 7 });
    }
    for (const p of this.pajas) {
      const r = hay ? viento(p.x, p.y, minuto, clima).rafaga : 0;
      const ver = hay && r > 0.12 && !(this.secos.length && this.cubierto(p.x, p.y));
      p.x += ms * fuerza * (0.06 + r * 0.14);
      p.y += ms * Math.sin(this.reloj / 210 + p.fase) * 0.03;
      p.x = c.x0 + modulo(p.x - c.x0, c.ancho);
      p.y = c.y0 + modulo(p.y - c.y0, c.largo);
      p.bob.x = Math.round(p.x);
      p.bob.y = Math.round(p.y);
      if (p.bob.visible !== ver) p.bob.setVisible(ver);
    }
  }

}
