/** Texturas que se dibujan mientras se juega: se encargan al hilo aparte y se usan cuando llegan. Una sola para todas las escenas. */
import type { Encargo, Entrega } from '../plataforma/encargos.ts';

/** Cuántos encargos puede tener el hilo a la vez: con pocos, lo que hace falta ya pasa adelante de lo que se pidió antes. */
const JUNTOS = 2;

export class Dibujos {
  private juego: Phaser.Game;
  private hilo: Worker | null = null;
  private pendientes = new Map<string, Encargo>();
  private espera = new Map<string, Encargo>();
  private llegadas: Entrega[] = [];
  private alLlegar = new Map<string, (t: Phaser.Textures.CanvasTexture) => void>();

  constructor(juego: Phaser.Game) {
    this.juego = juego;
    try {
      this.hilo = new Worker(new URL('../plataforma/dibujante.ts', import.meta.url), { type: 'module' });
      this.hilo.onmessage = (e: MessageEvent<Entrega>) => { this.pendientes.delete(e.data.clave); this.llegadas.push(e.data); };
      this.hilo.onerror = () => this.sinHilo();
    } catch {
      this.hilo = null;
    }
  }

  /** Sin hilo aparte se dibuja acá, de a uno por cuadro. */
  private sinHilo(): void {
    this.hilo?.terminate();
    this.hilo = null;
    for (const [k, e] of this.pendientes) this.espera.set(k, e);
    this.pendientes.clear();
  }

  hay(clave: string): boolean {
    return this.juego.textures.exists(clave);
  }

  /** Encarga una textura si todavía no está. Lo último que se pide en el cuadro es lo menos urgente. */
  pedir(e: Encargo, alLlegar?: (t: Phaser.Textures.CanvasTexture) => void): void {
    if (this.hay(e.clave) || this.pendientes.has(e.clave) || this.espera.has(e.clave) || this.llegadas.some((q) => q.clave === e.clave)) return;
    this.espera.set(e.clave, e);
    if (alLlegar) this.alLlegar.set(e.clave, alLlegar);
  }

  /** Lo que estaba en espera y ya no hace falta. */
  olvidar(sirve: (clave: string) => boolean): void {
    for (const k of this.espera.keys()) if (!sirve(k)) { this.espera.delete(k); this.alLlegar.delete(k); }
  }

  /** Una vez por cuadro: sube una textura terminada y manda los encargos que siguen. */
  correr(): void {
    const lista = this.llegadas.shift();
    if (lista) this.subir(lista);
    for (const [k, e] of this.espera) {
      if (this.hilo) {
        if (this.pendientes.size >= JUNTOS) break;
        this.espera.delete(k);
        this.pendientes.set(k, e);
        this.hilo.postMessage(e);
      } else {
        this.espera.delete(k);
        void import('../plataforma/encargos.ts').then((q) => this.llegadas.push(q.atender(e)));
        break;
      }
    }
  }

  private subir(e: Entrega): void {
    if (this.hay(e.clave)) return;
    const t = this.juego.textures.createCanvas(e.clave, e.an, e.al);
    if (!t) return;
    t.context.putImageData(new ImageData(e.puntos, e.an, e.al), 0, 0);
    t.refresh();
    t.setFilter(1); // NEAREST
    this.alLlegar.get(e.clave)?.(t);
    this.alLlegar.delete(e.clave);
  }

  tirar(clave: string): void {
    if (this.hay(clave)) this.juego.textures.remove(clave);
  }
}

const deCada = new WeakMap<Phaser.Game, Dibujos>();
export function dibujosDe(escena: Phaser.Scene): Dibujos {
  let d = deCada.get(escena.game);
  if (!d) deCada.set(escena.game, (d = new Dibujos(escena.game)));
  return d;
}
