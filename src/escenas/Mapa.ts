/** El mapa de papel a pantalla completa: lo andado y lo que contaron. Se corre con las flechas o arrastrando, y se acerca con E. */
import { ESCALA_CARTA, dibujarCarta, marcoDeCarta, rosaDeLosVientos } from '../arte/carta.ts';
import { P } from '../arte/paleta.ts';
import type { Accion } from '../plataforma/entrada.ts';
import { anotaciones, conocido, dondeEstoy } from '../sim/carta.ts';
import { fecha } from '../sim/mundo.ts';
import { PAIS } from '../sim/pais.ts';
import { SITIOS, abierto, nombreSitio } from '../sim/sitios.ts';
import { MESES } from '../sim/tiempo.ts';
import type { Mundo } from '../sim/tipos.ts';
import { caja, centradoY, medidor, rgb, texto, textura } from './dibujo.ts';
import { acomodarNombres, type Rect } from './logica.ts';

const PROFUNDIDAD = 2e6;
/** De lejos, medio país; de cerca, unas leguas. */
const ESCALAS = [ESCALA_CARTA, 150] as const;
const PASO = 28;
const BORDE = 9;

export class Mapa {
  private escena: Phaser.Scene;
  private m: Mundo;
  private piezas: Phaser.GameObjects.GameObject[] = [];
  private marca: Phaser.GameObjects.Graphics | null = null;
  private zoom: 0 | 1 = 1;
  private centro: { x: number; y: number };
  private agarre: { x: number; y: number } | null = null;
  private reloj = 0;
  private sucio = false;

  constructor(escena: Phaser.Scene, m: Mundo) {
    this.escena = escena;
    this.m = m;
    this.centro = { ...m.jugador.pos };
    this.dibujar();
  }

  /** Devuelve false si con eso se cierra. */
  tecla(a: Accion): boolean {
    if (a === 'volver' || a === 'mapa') return false;
    if (a === 'confirmar' || a === 'siguiente') {
      this.zoom = this.zoom ? 0 : 1;
      if (this.zoom) this.centro = { ...this.m.jugador.pos };
      this.sucio = true;
    }
    const e = ESCALAS[this.zoom] * PASO;
    this.correr(a === 'izquierda' ? -e : a === 'derecha' ? e : 0, a === 'arriba' ? -e : a === 'abajo' ? e : 0);
    return true;
  }
  apoyar(x: number, y: number): void { this.agarre = { x, y }; }
  soltar(): void { this.agarre = null; }
  arrastrar(x: number, y: number): void {
    if (!this.agarre) return;
    const e = ESCALAS[this.zoom];
    this.correr((this.agarre.x - x) * e, (this.agarre.y - y) * e);
    this.agarre = { x, y };
  }
  private correr(dx: number, dy: number): void {
    if (!dx && !dy) return;
    this.centro = { x: this.centro.x + dx, y: this.centro.y + dy };
    this.sucio = true;
  }

  actualizar(ms: number): void {
    this.reloj += ms;
    // Arrastrando llegan varios movimientos por cuadro: se dibuja una sola vez.
    if (this.sucio) this.dibujar();
    this.marca?.setVisible(Math.floor(this.reloj / 450) % 3 !== 2);
  }

  cerrar(): void {
    for (const o of this.piezas) o.destroy();
    this.piezas = [];
  }

  dibujar(): void {
    this.sucio = false;
    this.cerrar();
    const { escena, m } = this;
    const { width: an, height: al } = escena.scale;
    const escala = ESCALAS[this.zoom];
    // Sin irse del país; si entra entero, al medio.
    const eje = (c: number, vista: number, a: number, b: number): number => (vista >= b - a ? (a + b - vista) / 2 : Math.max(a, Math.min(b - vista, c - vista / 2)));
    const x0 = Math.round(eje(this.centro.x, an * escala, PAIS.x0 - 40 * escala, PAIS.x1 + 40 * escala) / escala) * escala;
    const y0 = Math.round(eje(this.centro.y, al * escala, PAIS.y0 - 50 * escala, PAIS.y1 + 60 * escala) / escala) * escala;
    this.centro = { x: x0 + (an * escala) / 2, y: y0 + (al * escala) / 2 };
    const { anio, mes } = fecha(m);
    const sabe = new Set(m.sabe);
    const carta = dibujarCarta({ escala, x0, y0, an, al, visto: (x, y) => conocido(m, x, y), sabe, anio, marcas: anotaciones(m) });
    carta.pegar(marcoDeCarta(an, al), 0, 0);
    // La rosa va en la esquina más lejos de donde se está.
    const rosa = rosaDeLosVientos();
    const yo = { x: Math.round((m.jugador.pos.x - x0) / escala), y: Math.round((m.jugador.pos.y - y0) / escala) };
    const izquierda = yo.x > an / 2;
    const rx = izquierda ? BORDE + 6 : an - BORDE - 6 - rosa.an;
    carta.pegar(rosa, rx, al - BORDE - 6 - rosa.al);
    textura(escena, 'carta', carta);
    this.poner(escena.add.image(0, 0, 'carta').setOrigin(0), 0);

    const medir = medidor(escena);
    const g = this.poner(escena.add.graphics(), 2);
    const cartel = (s: string, x: number, y: number): Rect => {
      const w = Math.ceil(medir(s)) + 10;
      caja(g, x, y, w, 15, P.papelLuz, P.tinta);
      this.poner(texto(escena, x + 5, centradoY(y, 15), s, P.tinta), 3);
      return { x, y, an: w, al: 15 };
    };
    const ocupado: Rect[] = [{ x: rx, y: al - BORDE - 6 - rosa.al, an: rosa.an, al: rosa.al }, { x: yo.x - 6, y: yo.y - 6, an: 13, al: 13 }];
    ocupado.push(cartel(`${dondeEstoy(m)}. ${MESES[mes]!.charAt(0).toUpperCase()}${MESES[mes]!.slice(1)} de ${anio}`, BORDE + 5, BORDE + 5));
    const ayuda = `Flechas: mover. E: ${this.zoom ? 'de lejos' : 'de cerca'}. M: guardar`;
    ocupado.push(cartel(ayuda, izquierda ? an - BORDE - 15 - Math.ceil(medir(ayuda)) : BORDE + 5, al - BORDE - 20));

    // Los nombres: primero los pueblos; el que no entra sin pisar a otro no se escribe.
    const sitios = SITIOS.filter((s) => sabe.has(s.id) && abierto(s, anio) && s.clase !== 'ciudad' && (this.zoom || s.clase === 'pueblo'))
      .sort((a, b) => Number(b.clase === 'pueblo') - Number(a.clase === 'pueblo'))
      .map((s) => ({ nombre: nombreSitio(s, anio), x: Math.round((s.pos.x - x0) / escala), y: Math.round((s.pos.y - y0) / escala) }));
    if (this.zoom) sitios.unshift({ nombre: 'Tu pago', x: Math.round((1024 - x0) / escala), y: Math.round((700 - y0) / escala) });
    const dentro = { x: BORDE, y: BORDE, an: an - BORDE * 2, al: al - BORDE * 2 };
    for (const q of acomodarNombres(sitios, medir, dentro, ocupado)) {
      // Una sombra de papel alrededor de la letra: se lee sobre cualquier dibujo.
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) this.poner(texto(escena, q.x + dx, q.y + dy, q.nombre, P.papelLuz), 1);
      this.poner(texto(escena, q.x, q.y, q.nombre, P.tinta), 2);
    }

    // Dónde se está: una cruz colorada que late.
    const marca = this.poner(escena.add.graphics(), 4);
    const mx = Math.max(BORDE + 5, Math.min(an - BORDE - 6, yo.x));
    const my = Math.max(BORDE + 5, Math.min(al - BORDE - 6, yo.y));
    for (const [r, color] of [[1, P.papelLuz], [0, P.rojo]] as const) {
      marca.fillStyle(rgb(color));
      for (let i = -3; i <= 3; i++) marca.fillRect(mx + i - r, my + i - r, 2 + r * 2, 1 + r * 2).fillRect(mx + i - r, my - i - r, 2 + r * 2, 1 + r * 2);
    }
    this.marca = marca;
  }

  private poner<T extends Phaser.GameObjects.Graphics | Phaser.GameObjects.Image | Phaser.GameObjects.BitmapText>(o: T, encima: number): T {
    o.setScrollFactor(0).setDepth(PROFUNDIDAD + encima);
    this.piezas.push(o);
    return o;
  }
}
