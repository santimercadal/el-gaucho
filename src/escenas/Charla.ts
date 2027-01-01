/** El cuadro de charla: el retrato, quién es, lo que dice apareciendo de a poco y su voz. Los botones los maneja `Ventana`. */
import { BUSTO, dibujarBusto } from '../arte/iso/busto.ts';
import { P } from '../arte/paleta.ts';
import { msPorLetra } from '../plataforma/ajustes.ts';
import { sonar } from '../plataforma/sonido.ts';
import { movimientoReducido } from '../plataforma/partida.ts';
import { conDedo } from '../plataforma/tacto.ts';
import { recortados, tiempos, visibles } from '../sim/charla-caja.ts';
import { medirCharla, type MedidasCharla } from './charla-medidas.ts';
import { caja, rgb, textura, tonoFondo } from './dibujo.ts';
import type { Habla } from './habla.ts';
import type { Medir, Rect } from './logica.ts';

/** Cada cuánto vuelve el murmullo mientras sigue hablando. */
const MURMULLO = 1300;
const COLORES: Record<string, number> = { titulo: P.pajaLuz, dato: P.calSombra, tenue: P.calHonda, alerta: P.rosado };

type Poner = {
  graficos(): Phaser.GameObjects.Graphics;
  texto(x: number, y: number, s: string, color: number): Phaser.GameObjects.BitmapText;
  imagen(x: number, y: number, clave: string): Phaser.GameObjects.Image;
};

export class Charla {
  private escena: Phaser.Scene;
  private m: MedidasCharla | null = null;
  private habla: Habla | null = null;
  private clave = '';
  private parte = 0;
  private minimo = 0;
  /** Lo que ya apareció entero en esta charla: al volver no se escribe de nuevo. */
  private vistos = new Set<string>();
  private dicho = '';
  private letras: number[] = [];
  private ms = 0;
  private murmuro = 0;
  private renglones: Phaser.GameObjects.BitmapText[] = [];
  private marca: Phaser.GameObjects.Graphics | null = null;
  private busto = '';

  constructor(escena: Phaser.Scene) {
    this.escena = escena;
  }

  /** Lo que ocupan la caja y el retrato. */
  get tapa(): Rect[] {
    return this.m ? [this.m.base.caja, this.m.retrato] : [];
  }
  /** Desde qué fila tapa la caja, tomando la más alta de esta charla. */
  get arriba(): number | null {
    return this.m ? this.escena.scale.height - 4 - this.m.mayor : null;
  }
  get quien(): Habla | null {
    return this.habla;
  }

  cerrar(): void {
    this.m = null;
    this.habla = null;
    this.clave = '';
    this.renglones = [];
    this.marca = null;
    this.vistos.clear();
  }

  medir(h: Habla, an: number, al: number, fila: number, medir: Medir, pagina: number, cerrar: boolean): MedidasCharla {
    if (h.clave !== this.clave) { this.cerrar(); this.clave = h.clave; this.parte = 0; this.minimo = 0; this.dicho = ''; }
    // Con otro texto se empieza por la primera parte.
    const entero = `${h.dicho}|${h.avisos.map((a) => a.texto).join('|')}|${h.parte ?? ''}`;
    if (entero !== this.dicho) { this.dicho = entero; this.parte = 0; this.ms = 0; this.murmuro = 0; }
    this.habla = h;
    const pista = h.parte ?? (conDedo() ? '' : `Enter ${h.salida?.id === 'seguir' ? 'sigue' : 'elige'} · Esc sale`);
    const m = medirCharla(h, { an, al, fila, medir, pagina, parte: this.parte, minimo: this.minimo, pista, cerrar });
    this.parte = m.parte;
    this.minimo = m.mayor;
    this.m = m;
    this.letras = tiempos(m.dicho.map((r) => r.texto).join(' '), movimientoReducido() ? 0 : msPorLetra());
    return m;
  }

  private get llave(): string {
    return `${this.dicho}#${this.parte}`;
  }
  get completo(): boolean {
    return this.vistos.has(this.llave) || this.ms >= (this.letras.at(-1) ?? 0);
  }
  /** Lo muestra entero. Devuelve si todavía faltaba. */
  completar(): boolean {
    if (this.completo) return false;
    this.vistos.add(this.llave);
    this.escribir();
    return true;
  }
  /** Pasa a la parte que sigue del mismo texto. */
  seguir(): void {
    this.vistos.add(this.llave);
    this.parte++;
    this.ms = 0;
    this.murmuro = 0;
  }

  dibujar(poner: Poner): void {
    const m = this.m!, h = this.habla!;
    const { caja: c } = m.base;
    const g = poner.graficos();
    caja(g, c.x - 1, c.y - 1, c.an + 2, c.al + 2, P.paja, P.linea);
    g.fillStyle(rgb(tonoFondo(P.maderaHonda))).fillRect(c.x + 1, c.y + 1, c.an - 2, c.al - 2);
    if (m.raya) g.fillStyle(rgb(P.pajaHonda)).fillRect(m.raya.x, m.raya.y, m.raya.an, m.raya.al);
    // El retrato, con su marco.
    const r = m.retrato;
    const f = poner.graficos();
    caja(f, r.x - 1, r.y - 1, r.an + 2, r.al + 2, P.paja, P.linea);
    caja(f, r.x, r.y, r.an, r.al, P.maderaSombra, P.linea);
    const firma = `${JSON.stringify(h.cara)}${h.gesto}${h.edad}`;
    if (firma !== this.busto || !this.escena.textures.exists('busto')) {
      this.busto = firma;
      textura(this.escena, 'busto', dibujarBusto(h.cara, h.gesto, h.edad));
    }
    poner.imagen(r.x + ((r.an - BUSTO.an) >> 1), r.y + r.al - 1 - BUSTO.al, 'busto');
    for (const q of m.cabeza) poner.texto(q.x, q.y, q.texto, COLORES[q.tono ?? ''] ?? P.hueso);
    this.renglones = m.dicho.map((q) => poner.texto(q.x, q.y, q.texto, COLORES[q.tono ?? ''] ?? P.hueso));
    this.marca = poner.graficos();
    this.escribir();
  }

  private escribir(): void {
    const m = this.m;
    if (!m || !this.marca) return;
    const completo = this.completo;
    const n = completo ? Infinity : visibles(this.letras, this.ms);
    const cortados = recortados(m.dicho.map((q) => q.texto), n);
    this.renglones.forEach((t, i) => t.setText(cortados[i] ?? ''));
    this.marca.clear();
    if (completo && (m.parte < m.partes - 1 || this.habla?.salida?.id === 'seguir')) {
      const { x, y } = m.sigue;
      this.marca.fillStyle(rgb(P.fuegoBlanco)).fillRect(x, y, 7, 1).fillRect(x + 1, y + 1, 5, 1).fillRect(x + 2, y + 2, 3, 1).fillRect(x + 3, y + 3, 1, 1);
    }
  }

  /** Un cuadro: avanza el texto. */
  avanzar(ms: number): void {
    const h = this.habla;
    if (!h || !this.m) return;
    const nuevo = !this.vistos.has(this.llave);
    if (nuevo && this.murmuro <= 0 && (this.ms === 0 || !this.completo)) { sonar(h.voz); this.murmuro = MURMULLO; }
    if (this.completo) { this.vistos.add(this.llave); this.ms += ms; return; }
    this.ms += ms;
    this.murmuro -= ms;
    this.escribir();
  }
}
