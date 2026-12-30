/** El perro, los perros ajenos, la luz mala, el hombre del papel, el baile, el canasto y la marca. Solo mira el Mundo. */
import { GENTE } from '../arte/gente.ts';
import { Lienzo } from '../arte/lienzo.ts';
import { P } from '../arte/paleta.ts';
import { CUADRO_AL, PIES } from '../arte/personaje.ts';
import { CASAS, type Punto } from '../sim/mapa.ts';
import type { Mundo } from '../sim/tipos.ts';
import { SOBRE_NOCHE } from './Actores.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { SOMBRITA, caja, medidor, rgb, texto, textura, texturaFigura } from './dibujo.ts';
import { bitMarca } from './elegir.ts';
import { cuadroPerro, figuraDe, llevaCanasto } from './mundo-vista.ts';
import { LADO_MARCA } from './paneles-etapa3.ts';

const MARCA_CHICA = 'marca-chica';
/** La marca sobre el anca, a la mitad: cada punto junta un cuadrado de 2×2. */
const LADO_CHICA = Math.ceil(LADO_MARCA / 2);
const LADRIDO = 900;

export class Criaturas {
  private escena: Phaser.Scene;
  private cuadros: Set<string>;
  private perro: Phaser.GameObjects.Image;
  private antes: Punto;
  private andando = 0;
  private ajenos: { img: Phaser.GameObjects.Image; ladra: number }[];
  private luz: Phaser.GameObjects.Image;
  private brillo: Phaser.GameObjects.Graphics;
  private dueno: { img: Phaser.GameObjects.Image; sombra: Phaser.GameObjects.Image; antes: Punto } | null = null;
  private guitarra: Phaser.GameObjects.Image;
  private canasto: Phaser.GameObjects.Image;
  private marcas: Phaser.GameObjects.Image[] = [];
  private claveMarca = '';
  private globos: { piezas: Phaser.GameObjects.GameObject[]; queda: number }[] = [];
  private nota = 0;

  constructor(escena: Phaser.Scene, m: Mundo) {
    this.escena = escena;
    this.cuadros = new Set(escena.textures.get(OBJETOS_ATLAS).getFrameNames());
    const chico = (): Phaser.GameObjects.Image => escena.add.image(0, 0, OBJETOS_ATLAS).setVisible(false);
    this.perro = chico();
    this.antes = { ...m.perro.pos };
    this.ajenos = CASAS.map((c) => {
      const img = chico().setPosition(c.x + 38, c.y + 8).setDepth(c.y + 8);
      this.cuadro(img, 'perro-ajeno-quieto', 'perro-ajeno');
      return { img, ladra: 0 };
    });
    this.luz = chico().setDepth(SOBRE_NOCHE);
    this.brillo = escena.add.graphics().setDepth(SOBRE_NOCHE - 1);
    this.guitarra = chico();
    this.canasto = chico();
  }

  /** Pone el primer cuadro que exista; si no hay ninguno, esconde. */
  private cuadro(img: Phaser.GameObjects.Image, ...nombres: string[]): boolean {
    const n = nombres.find((q) => this.cuadros.has(q));
    if (!n) { img.setVisible(false); return false; }
    img.setFrame(n, true, false);
    img.setOrigin(0.5, (img.height - 2) / img.height).setVisible(true);
    return true;
  }

  ladrido(donde: Punto): void {
    for (const a of this.ajenos) if (Math.hypot(a.img.x - donde.x, a.img.y - donde.y) < 40) a.ladra = LADRIDO;
    this.globo(donde, '¡Guau!');
  }

  globo(donde: Punto, dicho: string): void {
    const an = Math.ceil(medidor(this.escena)(dicho)) + 8;
    const x = Math.round(donde.x - an / 2);
    const y = Math.round(donde.y) - 34;
    const g = this.escena.add.graphics().setDepth(SOBRE_NOCHE + 2);
    caja(g, x, y, an, 13, P.cal, P.linea);
    this.globos.push({ piezas: [g, texto(this.escena, x + 4, y, dicho, P.linea).setDepth(SOBRE_NOCHE + 3)], queda: LADRIDO });
  }

  actualizar(m: Mundo, ms: number, reloj: number, reducido: boolean, vacas: ReadonlyMap<number, Phaser.GameObjects.Image>): void {
    this.perroAlDia(m, ms);
    for (const a of this.ajenos) {
      if (!a.ladra) continue;
      a.ladra = Math.max(0, a.ladra - ms);
      this.cuadro(a.img, ...(a.ladra ? ['perro-ajeno-ladra'] : []), 'perro-ajeno-quieto', 'perro-ajeno');
    }
    this.luzAlDia(m, reloj, reducido);
    this.visitaAlDia(m, reloj);
    this.baileAlDia(m, ms, reducido);
    this.marcasAlDia(m, vacas);

    const { pos } = m.jugador;
    if (llevaCanasto(m) && this.cuadro(this.canasto, 'canasto-lleno')) {
      const y = Math.round(pos.y);
      // Sobre la cabeza, por delante de quien lo lleva.
      this.canasto.setOrigin(0.5, 1).setPosition(Math.round(pos.x), y - (m.jugador.agachado ? 20 : 26) + (figuraDe(m).puesta.sombrero ? 0 : 3)).setDepth(y + 0.3);
    } else this.canasto.setVisible(false);

    for (let i = this.globos.length - 1; i >= 0; i--) {
      const g = this.globos[i]!;
      g.queda -= ms;
      if (g.queda > 0) continue;
      for (const p of g.piezas) p.destroy();
      this.globos.splice(i, 1);
    }
  }

  private perroAlDia(m: Mundo, ms: number): void {
    const p = m.perro;
    if (p.estado === 'seFue') { this.perro.setVisible(false); return; }
    if (p.pos.x !== this.antes.x || p.pos.y !== this.antes.y) this.andando = 150;
    else this.andando = Math.max(0, this.andando - ms);
    this.antes = { ...p.pos };
    const x = Math.round(p.pos.x);
    const y = Math.round(p.pos.y);
    if (this.cuadro(this.perro, cuadroPerro(p, this.andando > 0), 'perro-quieto')) this.perro.setPosition(x, y).setFlipX(p.mirada.espejo).setDepth(y);
  }

  private luzAlDia(m: Mundo, reloj: number, reducido: boolean): void {
    const g = this.brillo.clear();
    const l = m.luz;
    if (!l || l.estado !== 'ronda') { this.luz.setVisible(false); return; }
    const paso = reducido ? 0 : Math.floor(reloj / 260) % 2;
    const x = Math.round(l.pos.x);
    const y = Math.round(l.pos.y) - 8;
    if (this.cuadro(this.luz, `luz-${1 + paso}`)) this.luz.setOrigin(0.5).setPosition(x, y);
    // Un resplandor en anillos, para que se vea de lejos sobre la noche.
    for (const r of [14 + paso, 9, 5]) {
      g.fillStyle(rgb(P.aguaLuz), 0.1);
      for (let dy = -r; dy < r; dy++) {
        const medio = Math.round(Math.sqrt(r * r - (dy + 0.5) * (dy + 0.5)));
        g.fillRect(x - medio, y + dy, medio * 2, 1);
      }
    }
  }

  private visitaAlDia(m: Mundo, reloj: number): void {
    const v = m.visita;
    if (!v) { this.dueno?.img.setVisible(false); this.dueno?.sombra.setVisible(false); return; }
    if (!this.dueno) {
      texturaFigura(this.escena, 'gente-dueno', GENTE.dueno);
      this.dueno = { sombra: this.escena.add.image(0, 0, SOMBRITA), img: this.escena.add.image(0, 0, 'gente-dueno', 'frente-0').setOrigin(0.5, PIES / CUADRO_AL), antes: { ...v.pos } };
    }
    const d = this.dueno;
    const dx = v.pos.x - d.antes.x;
    const dy = v.pos.y - d.antes.y;
    d.antes = { ...v.pos };
    const camina = v.estado !== 'espera';
    const hacia = camina ? { x: dx, y: dy } : { x: m.jugador.pos.x - v.pos.x, y: m.jugador.pos.y - v.pos.y };
    const vista = Math.abs(hacia.x) > Math.abs(hacia.y) ? 'costado' : hacia.y < 0 ? 'espalda' : 'frente';
    const x = Math.round(v.pos.x);
    const y = Math.round(v.pos.y);
    d.img.setFrame(`${vista}-${camina ? [1, 0, 2, 0][Math.floor(reloj / 170) % 4] : 0}`, false, false)
      .setFlipX(vista === 'costado' && hacia.x < 0).setPosition(x, y).setDepth(y).setVisible(true);
    d.sombra.setPosition(x, y - 1).setDepth(y - 0.5).setVisible(true);
  }

  private baileAlDia(m: Mundo, ms: number, reducido: boolean): void {
    const b = m.baile;
    const musico = b && m.vecinos.find((v) => v.presente && v.quien === (b.invitados.includes('paisano') ? 'paisano' : b.invitados[0]));
    if (!b || !musico) { this.guitarra.setVisible(false); return; }
    const x = Math.round(musico.pos.x);
    const y = Math.round(musico.pos.y);
    if (this.cuadro(this.guitarra, 'guitarra')) this.guitarra.setPosition(x + 6, y - 2).setDepth(y + 0.1);
    this.nota += ms;
    // Con la pelea se corta la música.
    if (this.nota < 700 || b.pelea === 'ahora' || !this.cuadros.has('signo-nota')) return;
    this.nota = 0;
    const lado = Math.random() * 30 - 15;
    const img = this.escena.add.image(Math.round(x + lado), y - 36, OBJETOS_ATLAS, 'signo-nota').setDepth(SOBRE_NOCHE);
    this.globos.push({ piezas: [img], queda: 650 });
    if (!reducido) img.y -= Math.round(Math.abs(lado) / 3);
  }

  private marcasAlDia(m: Mundo, vacas: ReadonlyMap<number, Phaser.GameObjects.Image>): void {
    const clave = m.marca?.join() ?? '';
    if (clave && clave !== this.claveMarca) {
      this.claveMarca = clave;
      const l = new Lienzo(LADO_CHICA, LADO_CHICA);
      for (let y = 0; y < LADO_MARCA; y++)
        for (let x = 0; x < LADO_MARCA; x++) if (bitMarca(m.marca!, x, y)) l.punto(x >> 1, y >> 1, P.linea);
      textura(this.escena, MARCA_CHICA, l);
    }
    let n = 0;
    if (clave) m.vacas.forEach((v) => {
      if (!v.mia || v.estado === 'muerta' || v.estado === 'osamenta' || !vacas.get(v.id)?.visible) return;
      const img = (this.marcas[n] ??= this.escena.add.image(0, 0, MARCA_CHICA).setOrigin(0));
      const vx = Math.round(v.pos.x);
      const vy = Math.round(v.pos.y);
      // El anca queda del lado contrario a la cabeza.
      img.setPosition(v.espejo ? vx + 6 : vx - 6 - LADO_CHICA, vy - 19).setDepth(vy + 0.1).setVisible(true);
      n++;
    });
    for (let i = n; i < this.marcas.length; i++) this.marcas[i]!.setVisible(false);
  }
}
