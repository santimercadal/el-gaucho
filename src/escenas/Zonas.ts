/** Lo que se carga y se suelta al andar: el suelo y todo lo que está parado en el mapa. Solo mira el Mundo. */
import { P } from '../arte/paleta.ts';
import { TIPOS, TROZO, type Objeto, type Punto, type Tipo } from '../sim/mapa.ts';
import { epocaDe, mesActual, objetosDeZona, versionZonas } from '../sim/zonas.ts';
import { estacionDeMes } from '../sim/viento.ts';
import { estacionado } from '../arte/suelo.ts';
import { azar } from '../arte/lienzo.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { cuadroEn } from './dibujo.ts';
import { dibujosDe } from './Dibujos.ts';
import { enMundo, enPantalla, hondura, type Vista } from './iso.ts';

/** El suelo va debajo de todo. */
export const BAJO_TODO = -1e6;

/** x, y: en el mundo. u: la columna de la pantalla. cuadro: el de siempre. sin: el atlas no lo trae y no se muestra. ancha: se ordena con su planta y no con su centro. */
export type Pieza = { id: number; objeto: Objeto; img: Phaser.GameObjects.Image; x: number; y: number; u: number; cuadro: string; sin: boolean; ancha: boolean; centro: Punto };

const VARIADOS = new Set<Tipo>(['tala', 'coronilla', 'espinillo', 'ceibo', 'sauce', 'palmera', 'rancho']);
/** El suelo que corresponde a ese año y a la estación del mes: cambia el dibujo, cambia la tanda. */
export const tandaDeSuelo = (hoy: number): string => `suelo-${epocaDe(hoy)}-${estacionDeMes(mesActual())}`;
/** Lo que se adelanta el suelo a la pantalla: al galope son más de dos segundos. */
const ANTES = 500;
/** Trozos de suelo que se guardan (un mega cada uno). */
const GUARDA = 30;
/** Lo parado se arma con este margen (una palmera o una iglesia asoman desde abajo) y se suelta pasado el otro. */
const MARGEN = 200;
const SUELTA = 520;

const rango = (v: Vista, margen: number): { x0: number; y0: number; x1: number; y1: number } => ({
  x0: Math.floor((v.x - margen) / TROZO), y0: Math.floor((v.y - margen) / TROZO), x1: Math.floor((v.x + v.an + margen) / TROZO), y1: Math.floor((v.y + v.al + margen) / TROZO),
});

/** El suelo alrededor de la cámara, dibujado en el hilo aparte. Sus trozos son cuadrados de la pantalla, no del mundo. */
export class Suelo {
  private escena: Phaser.Scene;
  private puestos = new Map<string, { img: Phaser.GameObjects.Image; x: number; y: number }>();
  /** Los lugares de la ventana que todavía esperan su trozo. */
  private sinDibujo = new Set<string>();
  /** Todo lo que se ve ya está dibujado. */
  listo = false;

  constructor(escena: Phaser.Scene) {
    this.escena = escena;
    // Si algo tarda, que se vea pasto y no un agujero.
    escena.cameras.main.setBackgroundColor(P.pasto & 0xffffff);
  }

  actualizar(v: Vista, hoy: number): void {
    const anio = epocaDe(hoy), estacion = estacionDeMes(mesActual());
    const dibujos = dibujosDe(this.escena), tanda = tandaDeSuelo(hoy);
    const cerca = rango(v, ANTES);
    const quiere: { clave: string; x: number; y: number; d: number; seVe: boolean }[] = [];
    for (let cy = cerca.y0; cy <= cerca.y1; cy++) for (let cx = cerca.x0; cx <= cerca.x1; cx++) {
      const x = cx * TROZO;
      const y = cy * TROZO;
      quiere.push({
        clave: `${tanda}-${cx}-${cy}`, x, y, d: Math.hypot(x + TROZO / 2 - v.x - v.an / 2, y + TROZO / 2 - v.y - v.al / 2),
        seVe: x < v.x + v.an && x + TROZO > v.x && y < v.y + v.al && y + TROZO > v.y,
      });
    }
    quiere.sort((a, b) => a.d - b.d);
    const claves = new Set(quiere.map((q) => q.clave));
    dibujos.olvidar((k) => !k.startsWith('suelo-') || claves.has(k));
    let falta = false;
    this.sinDibujo.clear();
    for (const q of quiere) {
      if (!dibujos.hay(q.clave)) {
        dibujos.pedir({ clave: q.clave, x: q.x, y: q.y, lado: TROZO, anio: estacionado(anio, estacion) });
        this.sinDibujo.add(`${q.x},${q.y}`);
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
    // Al cambiar de estación, el trozo viejo se queda hasta que llega el nuevo: nunca un hueco.
    for (const [k, p] of this.puestos) p.img.setVisible((claves.has(k) || this.sinDibujo.has(`${p.x},${p.y}`)) && p.x < v.x + v.an && p.x + TROZO > v.x && p.y < v.y + v.al && p.y + TROZO > v.y);
  }
}

/** Árboles, piedras, casas y todo lo quieto, por zonas de 512 del mundo. */
export class Fijas {
  readonly piezas = new Map<number, Pieza>();
  private porTipo = new Map<Tipo, Set<Pieza>>();
  private zonas = new Map<string, { zx: number; zy: number; version: number; piezas: Pieza[] }>();
  private libres: Phaser.GameObjects.Image[] = [];
  private escena: Phaser.Scene;
  private cuadros: Set<string>;
  private orden = -1;

  constructor(escena: Phaser.Scene) {
    this.escena = escena;
    this.cuadros = new Set(escena.textures.get(OBJETOS_ATLAS).getFrameNames());
    hondura.vaciar();
  }

  /** Las piezas cargadas de ese tipo. */
  de(tipo: Tipo): Iterable<Pieza> {
    return this.porTipo.get(tipo) ?? [];
  }

  actualizar(v: Vista): void {
    const version = versionZonas();
    for (const [k, z] of this.zonas) if (!tocaZona(v, z.zx, z.zy, SUELTA)) this.soltar(k);
    // Lo que se ve, ya. Lo que viene, de a una zona por cuadro.
    let cupo = 1;
    const m = MARGEN * 2, esquinas = [[v.x - m, v.y - m], [v.x + v.an + m, v.y - m], [v.x - m, v.y + v.al + m], [v.x + v.an + m, v.y + v.al + m]].map(([x, y]) => enMundo({ x: x!, y: y! }));
    const de = (que: 'x' | 'y', cual: 'min' | 'max'): number => Math.floor(Math[cual](...esquinas.map((q) => q[que])) / TROZO);
    for (let zy = de('y', 'min'); zy <= de('y', 'max'); zy++) for (let zx = de('x', 'min'); zx <= de('x', 'max'); zx++) {
      if (!tocaZona(v, zx, zy, MARGEN)) continue;
      const k = `${zx},${zy}`;
      const z = this.zonas.get(k);
      if (z?.version === version) continue;
      const falta = !z && tocaZona(v, zx, zy, 0);
      if (!falta && cupo-- <= 0) continue;
      if (z) this.soltar(k);
      this.zonas.set(k, { zx, zy, version, piezas: objetosDeZona(zx, zy).map((q) => this.armar(q)) });
    }
    hondura.ordenar();
    if (this.orden === hondura.version) return;
    this.orden = hondura.version;
    for (const p of this.piezas.values()) if (!p.ancha) p.img.setDepth(hondura.en(p.centro));
  }

  /** El cuadro que le toca, dado vuelta si el objeto lo está y el dibujo cambia. */
  vestir(p: Pieza, cuadro: string): void {
    const n = p.objeto.espejo && this.cuadros.has(`${cuadro}-e`) ? `${cuadro}-e` : cuadro;
    if (this.cuadros.has(n)) cuadroEn(p.img, n);
  }

  private armar(q: Objeto): Pieza {
    const { base } = TIPOS[q.tipo], [medio, fondo] = base ?? [0, 0];
    // Los árboles y los ranchos tienen más caras que las dos del mapa: cuál, lo dice el lugar (siempre la misma).
    const otra = q.variante + 2 * Math.floor(azar(Math.round(q.x), Math.round(q.y), 910) * 3);
    const cual = this.cuadros.has(`${q.tipo}-${otra}`) && VARIADOS.has(q.tipo) ? otra : q.variante;
    const nombre = this.cuadros.has(`${q.tipo}-${cual}`) ? `${q.tipo}-${cual}` : `${q.tipo}-0`;
    const sin = !this.cuadros.has(nombre), ancha = medio > 11 || fondo > 16;
    const e = enPantalla(q), img = (this.libres.pop() ?? this.escena.add.image(0, 0, OBJETOS_ATLAS)).setPosition(e.x, e.y).setAlpha(1).setVisible(!sin);
    const p: Pieza = { id: q.id, objeto: q, img, x: q.x, y: q.y, u: e.x, cuadro: nombre, sin, ancha, centro: { x: q.x, y: q.y - fondo / 2 } };
    if (!sin) this.vestir(p, nombre);
    if (ancha) hondura.registrar(`fija-${q.id}`, { x0: q.x - medio, x1: q.x + medio, y0: q.y - fondo, y1: q.y, clase: 'cuerpo', poner: (d) => img.setDepth(d) });
    else img.setDepth(hondura.en(p.centro));
    this.orden = -1;
    this.piezas.set(q.id, p);
    (this.porTipo.get(q.tipo) ?? this.porTipo.set(q.tipo, new Set()).get(q.tipo)!).add(p);
    return p;
  }

  private soltar(k: string): void {
    for (const p of this.zonas.get(k)?.piezas ?? []) {
      this.piezas.delete(p.id);
      this.porTipo.get(p.objeto.tipo)?.delete(p);
      if (p.ancha) hondura.sacar(`fija-${p.id}`);
      this.libres.push(p.img.setVisible(false));
    }
    this.zonas.delete(k);
  }
}

/** Si el rombo que es esa zona en pantalla toca la vista agrandada. Lo alto asoma desde abajo: ahí el margen cuenta entero. */
function tocaZona(v: Vista, zx: number, zy: number, margen: number): boolean {
  const x0 = v.x - margen, x1 = v.x + v.an + margen, y0 = v.y - margen / 2, y1 = v.y + v.al + margen;
  const e = enPantalla({ x: zx * TROZO, y: zy * TROZO });
  if (e.x + TROZO < x0 || e.x - TROZO > x1 || e.y + TROZO < y0 || e.y > y1) return false;
  // Los otros dos ejes: los del mundo.
  const xs = [y0 + x0 / 2, y1 + x1 / 2], ys = [y0 - x1 / 2, y1 - x0 / 2];
  return xs[1]! > zx * TROZO && xs[0]! < (zx + 1) * TROZO && ys[1]! > zy * TROZO && ys[0]! < (zy + 1) * TROZO;
}
