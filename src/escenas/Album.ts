/**
 * Todo lo que se mueve se dibuja la primera vez que hace falta y se guarda en hojas de 512: cada cuadro es una
 * combinación de quién, cómo está y para dónde mira. Lo que hace más que no se usa deja su lugar.
 */
import type { Cuadro } from '../arte/iso/solido.ts';
import { dibujarAnimal } from '../arte/iso/animales.ts';
import { dibujarCaballoIso, type Jinete, type Marcha, type Montura } from '../arte/iso/caballo.ts';
import { TALLES, dibujarCrio, dibujarPersonaIso } from '../arte/iso/persona.ts';
import { COMO_SIEMPRE, type Aspecto, type Figura } from '../arte/personaje.ts';
import { llevaBombacha } from '../sim/epoca.ts';

type Imagen = Phaser.GameObjects.Image;
type Hoja = { clave: string; t: Phaser.Textures.CanvasTexture; x: number; y: number; alto: number; uso: number; sucia: boolean; cuadros: string[] };
const LADO = 512;
const HOJAS = 32;
/** Milisegundos por cuadro de juego para dibujar: lo que no entra sigue en el próximo y mientras se ve como estaba. */
const PRESUPUESTO = 7;

export type TalleGente = keyof typeof TALLES;
export type Vestido = { aspecto: Aspecto; figura?: Figura; talle?: TalleGente };

class Album {
  private juego: Phaser.Game;
  private hojas: Hoja[] = [];
  private donde = new Map<string, Hoja>();
  private tic = 0;
  private gastado = 0;

  constructor(juego: Phaser.Game) {
    this.juego = juego;
    juego.events.on('prestep', () => { this.tic++; this.gastado = 0; });
    juego.events.on('prerender', () => { for (const h of this.hojas) if (h.sucia) { h.t.refresh(); h.sucia = false; } });
  }

  /** La hoja donde está ese cuadro, dibujándolo si hace falta. null: en este cuadro no hubo tiempo. */
  pedir(clave: string, hacer: () => Cuadro | null): Hoja | null {
    let h = this.donde.get(clave);
    if (!h) {
      if (this.gastado > PRESUPUESTO) return null;
      const t0 = performance.now();
      const q = hacer();
      if (!q) return null;
      h = this.guardar(clave, q);
      this.gastado += performance.now() - t0;
    }
    h.uso = this.tic;
    return h;
  }

  private guardar(clave: string, { l, ox, oy }: Cuadro): Hoja {
    let h = this.hojas.find((q) => this.entra(q, l.an, l.al));
    if (!h) {
      // Una vieja solo se pisa si hace rato que nadie la mira.
      const vieja = this.hojas.length >= HOJAS ? this.hojas.reduce((a, b) => (b.uso < a.uso ? b : a)) : null;
      if (vieja && vieja.uso < this.tic - 120) {
        for (const k of vieja.cuadros) { vieja.t.remove(k); this.donde.delete(k); }
        vieja.t.context.clearRect(0, 0, LADO, LADO);
        Object.assign(vieja, { x: 0, y: 0, alto: 0, cuadros: [] });
        h = vieja;
      } else {
        const nombre = `album-${this.hojas.length}`;
        const t = this.juego.textures.createCanvas(nombre, LADO, LADO)!;
        t.setFilter(1); // NEAREST
        this.hojas.push((h = { clave: nombre, t, x: 0, y: 0, alto: 0, uso: this.tic, sucia: true, cuadros: [] }));
      }
      this.entra(h, l.an, l.al);
    }
    const datos = new ImageData(l.an, l.al);
    for (let i = 0; i < l.px.length; i++) {
      const p = l.px[i]!;
      datos.data[i * 4] = (p >>> 16) & 255; datos.data[i * 4 + 1] = (p >>> 8) & 255; datos.data[i * 4 + 2] = p & 255; datos.data[i * 4 + 3] = p >>> 24;
    }
    h.t.context.putImageData(datos, h.x, h.y);
    const f = h.t.add(clave, 0, h.x, h.y, l.an, l.al)!;
    f.customPivot = true;
    f.pivotX = ox / l.an;
    f.pivotY = oy / l.al;
    h.x += l.an + 1;
    h.alto = Math.max(h.alto, l.al + 1);
    h.sucia = true;
    h.cuadros.push(clave);
    this.donde.set(clave, h);
    return h;
  }
  /** Baja al renglón que sigue si en este no entra. */
  private entra(h: Hoja, an: number, al: number): boolean {
    if (h.x + an <= LADO && h.y + al <= LADO) return true;
    if (h.y + h.alto + al > LADO) return false;
    h.y += h.alto;
    h.x = 0;
    h.alto = 0;
    return true;
  }
}

const deCada = new WeakMap<Phaser.Game, Album>();
/** Le pone a la imagen ese cuadro. false: todavía no está, y la imagen queda como estaba. */
function poner(img: Imagen, clave: string, hacer: () => Cuadro | null): boolean {
  const { game } = img.scene;
  let a = deCada.get(game);
  if (!a) deCada.set(game, (a = new Album(game)));
  const h = a.pedir(clave, hacer);
  if (!h) return img.texture.key.startsWith('album-');
  if (img.frame.name !== clave || img.texture.key !== h.clave) img.setTexture(h.clave, clave);
  return true;
}

const deAspecto = (a: Aspecto): string => `${a.piel}.${a.peinado}.${a.pelo}.${a.barba}.${a.sombrero}.${a.colorSombrero}.${a.prenda}.${a.diseno}.${a.tela}.${a.guarda}.${a.panuelo}.${a.chiripa}`;
/** Lo que se lleva abajo depende del año: se decide acá, para todos los que se dibujan. */
const deHoy = (q: Vestido): Figura => (llevaBombacha(q.aspecto) ? { ...(q.figura ?? COMO_SIEMPRE), bombacha: true } : q.figura ?? COMO_SIEMPRE);
function claveDe(q: Vestido, f: Figura): string {
  const p = f.puesta;
  return `${deAspecto(q.aspecto)}/${+p.sombrero}${+p.torso}${+p.panuelo}${+p.chiripa}${+p.botas}${f.mojado}/${f.postura}/${f.arma}/${f.uniforme ?? ''}/${f.divisa ?? ''}${f.enRistre ? 'r' : ''}${f.giro ?? ''}${f.corre ? 'c' : ''}${f.bombacha ? 'b' : ''}/${q.talle ?? 'grande'}`;
}

export function ponerGente(img: Imagen, q: Vestido, rumbo: number, paso: 0 | 1 | 2): boolean {
  const f = deHoy(q);
  const p = f.postura === 'parado' ? paso : 0;
  return poner(img, `g${rumbo}${p}/${claveDe(q, f)}`, () => dibujarPersonaIso(q.aspecto, rumbo, p, f, TALLES[q.talle ?? 'grande']));
}
export type Monta = { pelaje: number; montura: Montura; marcha: Marcha; nada: boolean };
/** Hasta dónde le llega el agua a un caballo que nada. */
export const AGUA_NADANDO = 9;
export function ponerCaballo(img: Imagen, q: Monta, rumbo: number, jinete: Vestido | null = null, ancas: Vestido | null = null): boolean {
  const uno = jinete && { ...jinete, figura: deHoy(jinete) }, dos = ancas && { ...ancas, figura: deHoy(ancas) };
  const clave = `c${rumbo}/${q.pelaje}/${q.montura}/${q.marcha}${q.nada ? '~' : ''}${uno ? `|${claveDe(uno, uno.figura)}` : ''}${dos ? `|${claveDe(dos, dos.figura)}` : ''}`;
  return poner(img, clave, () => {
    const de = (v: Vestido & { figura: Figura }): Omit<Jinete, 'ancas'> => ({ aspecto: v.aspecto, figura: v.figura, talle: TALLES[v.talle ?? 'grande'] });
    return dibujarCaballoIso(q.pelaje, rumbo, q.marcha, q.montura, uno ? { ...de(uno), ...(dos ? { ancas: de(dos) } : {}) } : undefined, q.nada ? AGUA_NADANDO : undefined);
  });
}
export const ponerAnimal = (img: Imagen, nombre: string, rumbo: number): boolean => poner(img, `a${rumbo}/${nombre}`, () => dibujarAnimal(nombre, rumbo));
export const ponerCrio = (img: Imagen, aspecto: Aspecto, rumbo: number): boolean => poner(img, `k${rumbo}/${deAspecto(aspecto)}`, () => dibujarCrio(aspecto, rumbo));
