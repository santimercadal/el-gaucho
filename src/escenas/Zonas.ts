/** Lo que se carga y se suelta al andar: el suelo y todo lo que está parado en el mapa. Solo mira el Mundo. */
import { P } from '../arte/paleta.ts';
import { TIPOS, TROZO, type Objeto, type Tipo } from '../sim/mapa.ts';
import { epocaDe, objetosDeZona, versionZonas } from '../sim/zonas.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { dibujosDe } from './Dibujos.ts';

/** El suelo va debajo de todo. Lo demás se ordena por su `y`, que al norte del pago es negativa. */
export const BAJO_TODO = -1e6;

export type Vista = { x: number; y: number; an: number; al: number };
/** cuadro: el de siempre. sin: el atlas no lo trae y no se muestra. */
export type Pieza = { id: number; objeto: Objeto; img: Phaser.GameObjects.Image; x: number; y: number; medio: number; al: number; cuadro: string; sin: boolean };

/** Lo que se adelanta el suelo a la pantalla: al galope son más de dos segundos. */
const ANTES = 460;
/** Trozos de suelo que se guardan (un mega cada uno). */
const GUARDA = 30;
/** Lo parado se arma con este margen (una palmera o una iglesia asoman desde abajo) y se suelta pasado el otro. */
const MARGEN = 200;
const SUELTA = 620;

const rango = (v: Vista, margen: number): { x0: number; y0: number; x1: number; y1: number } => ({
  x0: Math.floor((v.x - margen) / TROZO), y0: Math.floor((v.y - margen) / TROZO), x1: Math.floor((v.x + v.an + margen) / TROZO), y1: Math.floor((v.y + v.al + margen) / TROZO),
});

/** El suelo alrededor de la cámara, dibujado en el hilo aparte. */
export class Suelo {
  private escena: Phaser.Scene;
  private puestos = new Map<string, { img: Phaser.GameObjects.Image; x: number; y: number }>();
  /** Todo lo que se ve ya está dibujado. */
  listo = false;

  constructor(escena: Phaser.Scene) {
    this.escena = escena;
    // Si algo tarda, que se vea pasto y no un agujero.
    escena.cameras.main.setBackgroundColor(P.pasto & 0xffffff);
  }

  actualizar(v: Vista, hoy: number): void {
    const anio = epocaDe(hoy);
    const dibujos = dibujosDe(this.escena);
    const cerca = rango(v, ANTES);
    const quiere: { clave: string; x: number; y: number; d: number; seVe: boolean }[] = [];
    for (let cy = cerca.y0; cy <= cerca.y1; cy++) for (let cx = cerca.x0; cx <= cerca.x1; cx++) {
      const x = cx * TROZO;
      const y = cy * TROZO;
      quiere.push({
        clave: `suelo-${anio}-${cx}-${cy}`, x, y, d: Math.hypot(x + TROZO / 2 - v.x - v.an / 2, y + TROZO / 2 - v.y - v.al / 2),
        seVe: x < v.x + v.an && x + TROZO > v.x && y < v.y + v.al && y + TROZO > v.y,
      });
    }
    quiere.sort((a, b) => a.d - b.d);
    const claves = new Set(quiere.map((q) => q.clave));
    dibujos.olvidar((k) => !k.startsWith('suelo-') || claves.has(k));
    let falta = false;
    for (const q of quiere) {
      if (!dibujos.hay(q.clave)) {
        dibujos.pedir({ clave: q.clave, que: 'suelo', x: q.x, y: q.y, lado: TROZO, anio });
        falta ||= q.seVe;
      } else {
        const p = this.puestos.get(q.clave);
        // Al final de la lista: el más viejo sin usar es el primero en irse.
        if (p) this.puestos.delete(q.clave);
        this.puestos.set(q.clave, p ?? { img: this.escena.add.image(q.x, q.y, q.clave).setOrigin(0).setDepth(BAJO_TODO), x: q.x, y: q.y });
      }
    }
    dibujos.correr();
    this.listo = !falta;
    for (const [k, p] of this.puestos) {
      if (this.puestos.size <= GUARDA) break;
      if (claves.has(k)) continue;
      p.img.destroy();
      this.puestos.delete(k);
      dibujos.tirar(k);
    }
    for (const [k, p] of this.puestos) p.img.setVisible(claves.has(k) && p.x < v.x + v.an && p.x + TROZO > v.x && p.y < v.y + v.al && p.y + TROZO > v.y);
  }
}

/** Árboles, piedras, casas y todo lo quieto, por zonas de 512. */
export class Fijas {
  readonly piezas = new Map<number, Pieza>();
  private porTipo = new Map<Tipo, Set<Pieza>>();
  private zonas = new Map<string, { zx: number; zy: number; version: number; piezas: Pieza[] }>();
  private libres: Phaser.GameObjects.Image[] = [];
  private escena: Phaser.Scene;
  private cuadros: Set<string>;

  constructor(escena: Phaser.Scene) {
    this.escena = escena;
    this.cuadros = new Set(escena.textures.get(OBJETOS_ATLAS).getFrameNames());
  }

  /** Las piezas cargadas de ese tipo. */
  de(tipo: Tipo): Iterable<Pieza> {
    return this.porTipo.get(tipo) ?? [];
  }

  actualizar(v: Vista): void {
    const version = versionZonas();
    const cerca = rango(v, MARGEN);
    const lejos = rango(v, SUELTA);
    for (const [k, z] of this.zonas) if (z.zx < lejos.x0 || z.zx > lejos.x1 || z.zy < lejos.y0 || z.zy > lejos.y1) this.soltar(k);
    // Lo que se ve, ya. Lo que viene, de a una zona por cuadro.
    const pantalla = rango(v, 0);
    let cupo = 1;
    for (let zy = cerca.y0; zy <= cerca.y1; zy++) for (let zx = cerca.x0; zx <= cerca.x1; zx++) {
      const k = `${zx},${zy}`;
      const z = this.zonas.get(k);
      if (z?.version === version) continue;
      const seVe = !z && zx >= pantalla.x0 && zx <= pantalla.x1 && zy >= pantalla.y0 && zy <= pantalla.y1;
      if (!seVe && cupo-- <= 0) continue;
      if (z) this.soltar(k);
      this.zonas.set(k, { zx, zy, version, piezas: objetosDeZona(zx, zy).map((q) => this.armar(q)) });
    }
  }

  private armar(q: Objeto): Pieza {
    const { an, al } = TIPOS[q.tipo];
    const nombre = this.cuadros.has(`${q.tipo}-${q.variante}`) ? `${q.tipo}-${q.variante}` : `${q.tipo}-0`;
    const sin = !this.cuadros.has(nombre);
    const img = this.libres.pop() ?? this.escena.add.image(0, 0, OBJETOS_ATLAS);
    if (!sin) img.setFrame(nombre, true, false);
    img.setPosition(q.x, q.y).setOrigin(0.5, (al - 2) / al).setFlipX(q.espejo).setDepth(q.y).setAlpha(1).setVisible(!sin);
    const p: Pieza = { id: q.id, objeto: q, img, x: q.x, y: q.y, medio: an / 2, al, cuadro: nombre, sin };
    this.piezas.set(q.id, p);
    (this.porTipo.get(q.tipo) ?? this.porTipo.set(q.tipo, new Set()).get(q.tipo)!).add(p);
    return p;
  }

  private soltar(k: string): void {
    for (const p of this.zonas.get(k)?.piezas ?? []) {
      this.piezas.delete(p.id);
      this.porTipo.get(p.objeto.tipo)?.delete(p);
      this.libres.push(p.img.setVisible(false));
    }
    this.zonas.delete(k);
  }
}
