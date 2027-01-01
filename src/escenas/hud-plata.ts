/**
 * La plata, con su montón de monedas, y al lado la deuda: la libreta, cuánto y a quién. Lo que entra o sale se ve subir
 * o bajar con su número (el sonido ya lo pone `sonidos.ts`).
 */
import { P } from '../arte/paleta.ts';
import { debeEnTotal } from '../sim/deudas.ts';
import type { Mundo } from '../sim/tipos.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { caja, centradoY, rgb, texto } from './dibujo.ts';
import { dibujarAviso } from './hud-barras.ts';
import { acreedores, latido, monton, nombreCorto, type Acreedores } from './hud-cuentas.ts';
import type { Medir } from './logica.ts';

/** Cuánto queda a la vista lo que entró o salió, en ms. */
const CAMBIO = 2200;
const ALTO_PLATA = 20;
const ALTO_DEUDA = 17;

type Cosa = Phaser.GameObjects.Graphics | Phaser.GameObjects.BitmapText | Phaser.GameObjects.Image;
type Cambio = { tenia: number | null; cuanto: number; queda: number };

const seguir = (c: Cambio, hay: number, ms: number): void => {
  if (c.tenia !== null && hay !== c.tenia) { c.cuanto = (c.queda > 0 ? c.cuanto : 0) + hay - c.tenia; c.queda = CAMBIO; }
  else c.queda = Math.max(0, c.queda - ms);
  c.tenia = hay;
};
const cambioNuevo = (): Cambio => ({ tenia: null, cuanto: 0, queda: 0 });

export class Plata {
  private cosas: Cosa[] = [];
  private plata = cambioNuevo();
  private deuda = cambioNuevo();
  private clave = '';
  private tam = { an: 0, al: 0, fijo: 0 };
  private escena: Phaser.Scene;
  private medir: Medir;
  private fijo: <T extends Cosa>(o: T, encima?: number) => T;

  constructor(escena: Phaser.Scene, medir: Medir, fijo: <T extends Cosa>(o: T, encima?: number) => T) {
    this.escena = escena;
    this.medir = medir;
    this.fijo = fijo;
  }

  olvidar(): void {
    this.clave = '';
  }
  reiniciar(): void {
    this.plata = cambioNuevo();
    this.deuda = cambioNuevo();
    this.clave = '';
  }

  /** limite: hasta dónde pueden ir las dos juntas; si no entran, la deuda va debajo. Devuelve lo que ocupa; fijo: el ancho sin los numeritos. */
  pintar(m: Mundo, ms: number, t: number, quieto: boolean, x: number, y: number, limite: number): { an: number; al: number; fijo: number } {
    const hay = m.jugador.plata;
    seguir(this.plata, hay, ms);
    seguir(this.deuda, debeEnTotal(m), ms);
    const a = acreedores(m);
    const golpe = a?.apuro === 2 && latido(t, quieto);
    const sube = this.paso(this.plata, quieto);
    const subeDeuda = this.paso(this.deuda, quieto);
    const clave = `${hay}|${x},${y},${limite}|${a ? `${a.total},${a.cuantos},${a.nombre},${a.apuro},${golpe}` : ''}|${sube}|${subeDeuda}`;
    if (clave === this.clave) return this.tam;
    this.clave = clave;
    for (const o of this.cosas) o.destroy();
    this.cosas = [];
    const g = this.fijo(this.escena.add.graphics());
    this.cosas.push(g);

    const anPlata = 27 + Math.ceil(this.medir(`${hay}`)) + 4;
    const deuda = a && this.renglonDeuda(a);
    const alLado = !!deuda && anPlata + 3 + deuda.an <= limite;
    caja(g, x, y, anPlata, ALTO_PLATA, P.maderaHonda, P.paja);
    this.imagen(x + 3, y + 1, `plata-${monton(hay)}`);
    this.escribir(`${hay}`, x + 27, centradoY(y, ALTO_PLATA), P.hueso);
    let an = anPlata, al = ALTO_PLATA;

    if (a && deuda) {
      const dx = alLado ? x + anPlata + 3 : x;
      const dy = alLado ? y + 1 : y + ALTO_PLATA + 2;
      // La que ya mandan a cobrar late: el marco se le agranda.
      if (golpe) g.fillStyle(rgb(P.hueso)).fillRect(dx - 1, dy - 1, deuda.an + 2, ALTO_DEUDA + 2);
      caja(g, dx, dy, deuda.an, ALTO_DEUDA, P.rojoSombra, P.linea);
      this.imagen(dx + 2, dy + 2, 'icono-deuda');
      let tx = dx + 17;
      this.escribir(deuda.cuanto, tx, centradoY(dy, ALTO_DEUDA), P.hueso);
      tx += Math.ceil(this.medir(deuda.cuanto)) + 6;
      this.escribir(deuda.quien, tx, centradoY(dy, ALTO_DEUDA), P.cal);
      if (a.apuro) dibujarAviso(g, dx + deuda.an - 12, dy + 4, golpe);
      an = alLado ? anPlata + 3 + deuda.an : Math.max(an, deuda.an);
      al = alLado ? ALTO_PLATA : ALTO_PLATA + 2 + ALTO_DEUDA;
    }

    const fijo = an;
    // Lo que entró o salió: al costado, o debajo de lo suyo si al lado está la deuda.
    if (sube !== null) {
      const an2 = this.chip(g, alLado ? x : x + anPlata + 2, (alLado ? y + ALTO_PLATA + 1 : y + 4) + sube, this.plata.cuanto, this.plata.cuanto > 0 ? P.pajaLuz : P.rosado);
      an = Math.max(an, alLado ? an2 : anPlata + 2 + an2);
      if (alLado) al = ALTO_PLATA + 15;
    }
    if (subeDeuda !== null && deuda) {
      const cx = alLado ? x + anPlata + 3 : deuda.an + x + 2;
      const cy = (alLado ? y + ALTO_PLATA + 1 : y + ALTO_PLATA + 4) + subeDeuda;
      const an2 = this.chip(g, cx, cy, this.deuda.cuanto, this.deuda.cuanto > 0 ? P.rosado : P.pajaLuz);
      an = Math.max(an, cx - x + an2);
      if (alLado) al = ALTO_PLATA + 15;
    }
    this.tam = { an, al, fijo };
    return this.tam;
  }

  /** Cuánto va corrido el numerito: lo que entra sube hasta su lugar y lo que sale cae. null: no hay nada que mostrar. */
  private paso(c: Cambio, quieto: boolean): number | null {
    if (!c.queda || !c.cuanto) return null;
    if (quieto) return 0;
    const falta = Math.max(0, 4 - Math.floor((CAMBIO - c.queda) / 70));
    return c.cuanto > 0 ? falta : -falta;
  }

  /** El numerito con su flecha, para arriba o para abajo. Devuelve el ancho. */
  private chip(g: Phaser.GameObjects.Graphics, x: number, y: number, cuanto: number, color: number): number {
    const s = `${cuanto > 0 ? '+' : ''}${cuanto}`;
    const an = Math.ceil(this.medir(s)) + 16;
    caja(g, x, y, an, 13, P.linea, P.linea);
    g.fillStyle(rgb(color));
    for (let i = 0; i < 4; i++) g.fillRect(x + 6 - i, y + (cuanto > 0 ? 3 + i : 9 - i), 1 + 2 * i, 1);
    g.fillRect(x + 5, y + (cuanto > 0 ? 7 : 3), 3, 3);
    this.escribir(s, x + 12, centradoY(y, 13), color);
    return an;
  }

  private renglonDeuda(a: Acreedores): { cuanto: string; quien: string; an: number } {
    const cuanto = `-${a.total}`;
    const mas = a.cuantos > 1 ? ` +${a.cuantos - 1}` : '';
    const quien = nombreCorto(a.nombre, 70, this.medir) + mas;
    return { cuanto, quien, an: 17 + Math.ceil(this.medir(cuanto)) + 6 + Math.ceil(this.medir(quien)) + 5 + (a.apuro ? 13 : 0) };
  }

  private imagen(x: number, y: number, cuadro: string): void {
    this.cosas.push(this.fijo(this.escena.add.image(x, y, OBJETOS_ATLAS, cuadro).setOrigin(0), 1));
  }
  private escribir(s: string, x: number, y: number, color: number): void {
    this.cosas.push(this.fijo(texto(this.escena, x, y, s, color), 2));
  }
}
