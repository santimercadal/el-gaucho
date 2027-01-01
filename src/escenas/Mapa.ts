/**
 * El mapa de papel a pantalla completa: todos los lugares y los caminos, y el campo dibujado por donde se anduvo.
 * Se corre con las flechas o arrastrando, se acerca con E, y con un clic o con Tab se elige para dónde ir.
 */
import { ESCALA_CARTA, dibujarCarta, marcoDeCarta, peso, rosaDeLosVientos } from '../arte/carta.ts';
import { P } from '../arte/paleta.ts';
import type { Accion } from '../plataforma/entrada.ts';
import { conDedo } from '../plataforma/tacto.ts';
import { anotaciones, conocido, destino, dondeEstoy, leguas, lugares } from '../sim/carta.ts';
import { fecha } from '../sim/mundo.ts';
import { PAIS } from '../sim/pais.ts';
import { nombreSitio } from '../sim/sitios.ts';
import { MESES } from '../sim/tiempo.ts';
import type { Mundo } from '../sim/tipos.ts';
import { caja, centradoY, medidor, rgb, texto, textura } from './dibujo.ts';
import { acomodarNombres, adentro, enLeguas, enRumbo, type Rect } from './logica.ts';

const PROFUNDIDAD = 2e6;
/** De lejos, medio país; de cerca, unas leguas. */
const ESCALAS = [ESCALA_CARTA, 150] as const;
const PASO = 28;
const BORDE = 9;
/** A cuántos píxeles de un lugar vale el clic, y cuánto se puede mover el mouse sin que sea arrastrar. */
const PUNTERIA = 12;
const QUIETO = 4;
/** Entre cuántos de los más cercanos se pasa con Tab. */
const A_MANO = 12;

export class Mapa {
  private escena: Phaser.Scene;
  private m: Mundo;
  private piezas: Phaser.GameObjects.GameObject[] = [];
  private marca: Phaser.GameObjects.Graphics | null = null;
  private zoom: 0 | 1 = 1;
  private centro: { x: number; y: number };
  private agarre: { x: number; y: number } | null = null;
  /** Cuánto se corrió desde que se apretó: si no fue nada, era un clic. */
  private corrido = 0;
  /** Los lugares a la vista, en píxeles de pantalla. */
  private puntos: { id: string; x: number; y: number }[] = [];
  private rumbear: (sitio: string | null) => void;
  private reloj = 0;
  private sucio = false;
  /** Con el dedo no hay teclas: acercar y guardar son botones. `alto` es cuánto miden. */
  private botones: (Rect & { que: 'zoom' | 'guardar' })[] = [];
  private alto: () => number;

  constructor(escena: Phaser.Scene, m: Mundo, rumbear: (sitio: string | null) => void, alto: () => number) {
    this.escena = escena;
    this.rumbear = rumbear;
    this.alto = alto;
    this.m = m;
    this.centro = { ...m.jugador.pos };
    this.dibujar();
  }

  /** Devuelve false si con eso se cierra. */
  tecla(a: Accion): boolean {
    if (a === 'volver' || a === 'mapa') return false;
    if (a === 'siguiente') {
      const l = lugares(this.m).slice(0, A_MANO);
      const s = l[(l.findIndex((q) => q.id === this.m.rumbo) + 1) % l.length];
      if (s) this.elegir(s.id);
    }
    if (a === 'confirmar') this.acercar();
    const e = ESCALAS[this.zoom] * PASO;
    this.correr(a === 'izquierda' ? -e : a === 'derecha' ? e : 0, a === 'arriba' ? -e : a === 'abajo' ? e : 0);
    return true;
  }
  private acercar(): void {
    this.zoom = this.zoom ? 0 : 1;
    if (this.zoom) this.centro = { ...this.m.jugador.pos };
    this.sucio = true;
  }
  private elegir(sitio: string | null): void {
    this.rumbear(sitio);
    this.sucio = true;
  }
  apoyar(x: number, y: number): void { this.agarre = { x, y }; this.corrido = 0; }
  /** Devuelve true si se tocó el botón de guardarlo. */
  soltar(): boolean {
    const p = this.agarre;
    this.agarre = null;
    if (!p || this.corrido > QUIETO) return false;
    const boton = this.botones.find((b) => adentro(b, p.x, p.y));
    if (boton?.que === 'zoom') this.acercar();
    if (boton) return boton.que === 'guardar';
    const lejos = (q: { x: number; y: number }): number => Math.hypot(q.x - p.x, q.y - p.y);
    const cerca = this.puntos.filter((q) => lejos(q) <= PUNTERIA).sort((a, b) => lejos(a) - lejos(b))[0];
    // Otro clic en el mismo lugar lo saca.
    if (cerca) this.elegir(cerca.id === this.m.rumbo ? null : cerca.id);
    return false;
  }
  arrastrar(x: number, y: number): void {
    if (!this.agarre) return;
    const e = ESCALAS[this.zoom];
    this.corrido += Math.abs(this.agarre.x - x) + Math.abs(this.agarre.y - y);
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
    const todos = lugares(m);
    const sabe = new Set(todos.map((s) => s.id));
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
    const va = destino(m);
    // Sin rumbo elegido, lo que queda más a mano; donde ya se está no cuenta.
    const cercano = todos.find((s) => leguas(s.pos, m.jugador.pos) >= 0.5);
    const q = va ?? (cercano && { nombre: nombreSitio(cercano, anio), pos: cercano.pos, leguas: leguas(cercano.pos, m.jugador.pos) });
    if (q) ocupado.push(cartel(`${va ? 'Vas a' : 'Lo más cerca'}: ${q.nombre}, ${enLeguas(q.leguas)} al ${enRumbo(q.pos.x - m.jugador.pos.x, q.pos.y - m.jugador.pos.y)}`, BORDE + 5, BORDE + 22));
    const dedo = conDedo();
    const ayuda = dedo ? 'Tocá el lugar a donde querés ir' : `Clic o Tab: a dónde ir. E: ${this.zoom ? 'de lejos' : 'de cerca'}. M: guardar`;
    const alto = dedo ? this.alto() : 0;
    const alLado = (w: number): number => (izquierda ? an - BORDE - 5 - w : BORDE + 5);
    ocupado.push(cartel(ayuda, alLado(Math.ceil(medir(ayuda)) + 10), al - BORDE - 20 - (dedo ? alto + 3 : 0)));
    this.botones = [];
    if (dedo) {
      const w = Math.max(alto, Math.ceil(Math.max(medir('Alejar'), medir('Acercar'), medir('Guardar'))) + 14);
      const x = alLado(w * 2 + 4);
      const y = al - BORDE - 5 - alto;
      for (const [que, rotulo, bx] of [['zoom', this.zoom ? 'Alejar' : 'Acercar', x], ['guardar', 'Guardar', x + w + 4]] as const) {
        caja(g, bx, y, w, alto, P.madera, P.linea);
        this.poner(texto(escena, bx + Math.floor((w - medir(rotulo)) / 2), centradoY(y, alto), rotulo, P.hueso), 3);
        this.botones.push({ que, x: bx, y, an: w, al: alto });
      }
      ocupado.push(...this.botones);
    }

    // Los nombres: primero los pueblos, de mayor a menor; el que no entra sin pisar a otro no se escribe.
    const enCarta = (p: { x: number; y: number }): { x: number; y: number } => ({ x: Math.round((p.x - x0) / escala), y: Math.round((p.y - y0) / escala) });
    this.puntos = todos.map((s) => ({ id: s.id, ...enCarta(s.pos) }));
    const primero = (s: (typeof todos)[number]): number => (s.id === m.rumbo ? 99 : s.clase === 'pueblo' ? peso(s) : 0);
    const conocidos = new Set(m.sabe);
    const sitios = todos.filter((s) => this.zoom || primero(s) > 0)
      .sort((a, b) => primero(b) - primero(a))
      .map((s) => ({ nombre: nombreSitio(s, anio), ...enCarta(s.pos), color: s.id === m.rumbo ? P.rojo : conocidos.has(s.id) ? P.tinta : P.tintaSuave }));
    if (this.zoom) sitios.unshift({ nombre: 'Tu pago', ...enCarta({ x: 1024, y: 700 }), color: P.tinta });
    if (va) this.camino(yo, enCarta(va.pos), an, al);
    const dentro = { x: BORDE, y: BORDE, an: an - BORDE * 2, al: al - BORDE * 2 };
    for (const q of acomodarNombres(sitios, medir, dentro, ocupado)) {
      // Una sombra de papel alrededor de la letra: se lee sobre cualquier dibujo.
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) this.poner(texto(escena, q.x + dx, q.y + dy, q.nombre, P.papelLuz), 1);
      this.poner(texto(escena, q.x, q.y, q.nombre, q.color), 2);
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

  /** De donde se está a donde se va: puntos colorados, y un redondel en el lugar. */
  private camino(de: { x: number; y: number }, a: { x: number; y: number }, an: number, al: number): void {
    const g = this.poner(this.escena.add.graphics(), 1);
    g.fillStyle(rgb(P.rojo));
    const punto = (x: number, y: number, lado: number): void => {
      if (x > BORDE + 2 && y > BORDE + 2 && x < an - BORDE - 4 && y < al - BORDE - 4) g.fillRect(x, y, lado, lado);
    };
    const n = Math.hypot(a.x - de.x, a.y - de.y);
    for (let s = 8; s < n - 11; s += 6) punto(Math.round(de.x + ((a.x - de.x) * s) / n), Math.round(de.y + ((a.y - de.y) * s) / n), 2);
    for (let k = 0; k < 48; k++) punto(Math.round(a.x + Math.cos((k * Math.PI) / 24) * 10), Math.round(a.y + Math.sin((k * Math.PI) / 24) * 10), 1);
  }

  private poner<T extends Phaser.GameObjects.Graphics | Phaser.GameObjects.Image | Phaser.GameObjects.BitmapText>(o: T, encima: number): T {
    o.setScrollFactor(0).setDepth(PROFUNDIDAD + encima);
    this.piezas.push(o);
    return o;
  }
}
