/** Noche, lluvia, relámpagos y los efectos de lo que pasa: humo, pasto que se mueve, temblor. */
import { Lienzo } from '../arte/lienzo.ts';
import { P } from '../arte/paleta.ts';
import { movimientoReducido } from '../plataforma/partida.ts';
import { llueve } from '../sim/clima.ts';
import type { Punto } from '../sim/mapa.ts';
import { fecha } from '../sim/mundo.ts';
import type { Mundo } from '../sim/tipos.ts';
import { SOBRE_NOCHE } from './Actores.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { rgb, texto, textura } from './dibujo.ts';
import { enPantalla } from './iso.ts';
import type { Fijas } from './Zonas.ts';
import { farolPrendido } from '../sim/ciudad.ts';
import { utileria } from '../sim/campana.ts';
import { FAROLES } from '../sim/traza.ts';
import { ALFA_NOCHE, escalonNoche, franjasDeNoche } from './logica.ts';

const NOCHE = 5e5;
type Gota = { img: Phaser.GameObjects.Image; x: number; y: number };
type Efecto = { img: Phaser.GameObjects.Image | Phaser.GameObjects.BitmapText; queda: number; total: number; sube: number; y: number; x?: number; corre?: number; /** No se apaga al final. */ firme?: true };
const ASTILLA = 'astilla';
/** Un fuego que no se ve pero alumbra el borde de la pantalla. */
const cercaDe = (q: Punto, sx: number, sy: number, an: number, al: number): boolean => {
  const p = enPantalla(q);
  return p.x > sx - 80 && p.x < sx + an + 80 && p.y > sy - 80 && p.y < sy + al + 90;
};

/** La luz del farol sale del vidrio. */
const ALTO_FAROL = 26;
const farolesPrendidos = (m: Mundo): Punto[] => FAROLES.flatMap((f, i) => (farolPrendido(m, i) ? [enPantalla(f, ALTO_FAROL)] : []));

export class Ambiente {
  private escena: Phaser.Scene;
  private velo: Phaser.GameObjects.Graphics;
  private flash: Phaser.GameObjects.Graphics;
  private gotas: Gota[] = [];
  private salpicas: { img: Phaser.GameObjects.Image; queda: number }[] = [];
  private efectos: Efecto[] = [];
  private pasto: { queda: number; img: Phaser.GameObjects.Image; x: number } | null = null;
  private temblando = 0;
  private herido = 0;
  private relampago = 0;
  private proximo = 6000;
  private claveVelo = '';
  private claveFlash = '';

  constructor(escena: Phaser.Scene) {
    this.escena = escena;
    this.velo = escena.add.graphics().setScrollFactor(0).setDepth(NOCHE);
    this.flash = escena.add.graphics().setScrollFactor(0).setDepth(NOCHE + 2);
  }

  /** Se pregunta cada vez: se puede cambiar desde la pausa. */
  private get reducido(): boolean {
    return movimientoReducido();
  }

  /** Corrimiento de cámara del temblor, en píxeles enteros. */
  temblor(): Punto {
    if (this.temblando <= 0) return { x: 0, y: 0 };
    const lado = Math.floor(this.temblando / 45) % 2 ? 2 : -2;
    return { x: lado, y: lado > 0 ? -1 : 1 };
  }

  herir(): void {
    this.herido = 500;
    this.sacudir();
  }

  sacudir(): void {
    if (!this.reducido) this.temblando = 260;
  }

  /** Lo que salta con cada hachazo. */
  astillas(donde: Punto): void {
    if (!this.escena.textures.exists(ASTILLA)) {
      const l = new Lienzo(2, 2);
      l.rect(0, 0, 2, 2, P.pajaLuz);
      l.punto(1, 1, P.maderaLuz);
      textura(this.escena, ASTILLA, l);
    }
    for (const [dx, alto] of [[-12, 8], [-6, 13], [5, 11], [11, 6]] as const) {
      const e = enPantalla(donde), x = e.x, y = e.y - 10;
      const img = this.escena.add.image(x, y, ASTILLA).setDepth(SOBRE_NOCHE);
      this.efectos.push({ img, queda: 420, total: 420, sube: alto, y, x, corre: dx });
    }
  }

  /** Antes de que la yarará muerda, el pajonal se sacude. Sin movimiento, se marca con un signo. */
  moverPasto(donde: Punto, fijas: Fijas): void {
    const img = [...fijas.de('pajonal')].find((p) => Math.abs(p.x - donde.x) < 14 && Math.abs(p.y - donde.y) < 14)?.img;
    const q = enPantalla(donde);
    if (this.reducido || !img) {
      this.efecto('signo-alerta', q.x, q.y - 34, 1100, 0);
      return;
    }
    if (this.pasto) this.pasto.img.x = this.pasto.x;
    this.pasto = { queda: 900, img, x: img.x };
    for (const dx of [-9, 0, 9]) this.efecto('salpica', q.x + dx, q.y - 24 - (dx ? 0 : 5), 900, 6).setTint(rgb(P.pajaLuz));
  }

  disparo(desde: Punto, hasta: Punto, acerto: boolean): void {
    const a = enPantalla(desde, 12), b = enPantalla(hasta), d = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
    const x = a.x + ux * 14, y = a.y + uy * 11;
    this.efecto('fogonazo', x, y, 130, 0);
    this.efecto('humo', x, y - 2, 900, 14);
    this.efecto('humo', x + ux * 7, y + uy * 5 + 2, 700, 9);
    if (!acerto) this.efecto('salpica', b.x, b.y, 280, 0).setTint(rgb(P.tierraLuz));
  }

  /** La flecha o la piedra en el aire. Se dibuja una por rumbo, sin girar la imagen: así los píxeles quedan enteros. */
  volar(que: 'flecha' | 'piedra', desde: Punto, hasta: Punto): void {
    const a = enPantalla(desde, 14), b = enPantalla(hasta, 6), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    const rumbo = que === 'piedra' ? 0 : Math.round(Math.atan2(dy, dx) / (Math.PI / 8)) & 15;
    const clave = `vuela-${que}-${rumbo}`;
    if (!this.escena.textures.exists(clave)) {
      const l = new Lienzo(15, 15);
      if (que === 'piedra') { l.rect(6, 6, 3, 3, P.piedra); l.punto(6, 6, P.piedraLuz); l.punto(8, 8, P.piedraSombra); } else {
        const x = Math.cos((rumbo * Math.PI) / 8), y = Math.sin((rumbo * Math.PI) / 8);
        for (let i = -6; i <= 6; i++) l.punto(7 + Math.round(x * i), 7 + Math.round(y * i), i > 4 ? P.piedraLuz : i < -3 ? P.hueso : P.maderaLuz);
      }
      textura(this.escena, clave, l);
    }
    const ms = Math.max(90, d * 1.5);
    const img = this.escena.add.image(Math.round(a.x), Math.round(a.y), clave).setDepth(SOBRE_NOCHE);
    this.efectos.push({ img, queda: ms, total: ms, sube: -dy, y: Math.round(a.y), x: Math.round(a.x), corre: dx, firme: true });
  }

  /** x, y: en pantalla, igual que en las letras. */
  efecto(cuadro: string, x: number, y: number, ms: number, sube: number): Phaser.GameObjects.Image {
    const img = this.escena.add.image(Math.round(x), Math.round(y), OBJETOS_ATLAS, cuadro).setDepth(SOBRE_NOCHE);
    this.efectos.push({ img, queda: ms, total: ms, sube, y: Math.round(y) });
    return img;
  }

  /** Letras que suben: los ronquidos. */
  letra(s: string, x: number, y: number, color: number): void {
    const img = texto(this.escena, x, y, s, color).setDepth(SOBRE_NOCHE);
    this.efectos.push({ img, queda: 1400, total: 1400, sube: 14, y: Math.round(y) });
  }

  actualizar(m: Mundo, ms: number, fijas: Fijas): void {
    const { width: an, height: al } = this.escena.scale;
    const cam = this.escena.cameras.main;
    this.velar(m, fijas, escalonNoche(fecha(m).luz), cam.scrollX, cam.scrollY, an, al);
    this.llover(m, ms, an, al);

    // Relámpago suave, espaciado y nunca repetido; con movimiento reducido no hay.
    this.proximo -= ms;
    if (m.clima === 'tormenta' && !this.reducido && this.proximo <= 0) {
      this.relampago = 420;
      this.proximo = 12000 + Math.random() * 14000;
    }
    this.relampago = Math.max(0, this.relampago - ms);
    this.herido = Math.max(0, this.herido - ms);
    this.temblando = Math.max(0, this.temblando - ms);
    const paso = this.herido > 0 ? 3 : this.relampago > 260 ? 2 : this.relampago > 0 ? 1 : 0;
    const clave = `${paso},${an},${al}`;
    if (clave !== this.claveFlash) {
      this.claveFlash = clave;
      this.flash.clear();
      if (paso === 3) {
        // Marco rojo de una sola vez, sin destellar.
        this.flash.fillStyle(rgb(P.rojo), 0.7).fillRect(0, 0, an, 4).fillRect(0, al - 4, an, 4).fillRect(0, 4, 4, al - 8).fillRect(an - 4, 4, 4, al - 8);
      } else if (paso) this.flash.fillStyle(rgb(P.hueso), paso === 2 ? 0.2 : 0.09).fillRect(0, 0, an, al);
    }

    for (let i = this.efectos.length - 1; i >= 0; i--) {
      const e = this.efectos[i]!;
      e.queda -= ms;
      if (e.queda <= 0) { e.img.destroy(); this.efectos.splice(i, 1); continue; }
      e.img.y = e.y - Math.round(e.sube * (1 - e.queda / e.total));
      if (e.corre) e.img.x = e.x! + Math.round(e.corre * (1 - e.queda / e.total));
      if (!e.firme && e.queda < e.total * 0.3) e.img.setAlpha(0.5);
    }
    if (this.pasto) {
      this.pasto.queda -= ms;
      const sigue = this.pasto.queda > 0;
      this.pasto.img.x = sigue ? this.pasto.x + (Math.floor(this.pasto.queda / 80) % 2 ? 2 : -2) : this.pasto.x;
      if (!sigue) this.pasto = null;
    }
  }

  private velar(m: Mundo, fijas: Fijas, escalon: number, sx: number, sy: number, an: number, al: number): void {
    const nublado = m.clima === 'despejado' ? 0 : m.clima === 'nublado' ? 0.1 : m.clima === 'lluvia' ? 0.16 : 0.24;
    // Tus fogones alumbran como los demás mientras tengan leña.
    const fogones: Punto[] = escalon ? [...[...fijas.de('fogon')].filter((p) => p.img.visible || cercaDe(p, sx, sy, an, al)).map((p) => enPantalla(p)), ...m.obras.filter((o) => o.clase === 'fogon' && o.avance >= 1 && o.hasta > m.minuto).map((o) => enPantalla(o.pos)), ...farolesPrendidos(m), ...utileria(m).filter((u) => u.cuadro.startsWith('fogata') && cercaDe(u.pos, sx, sy, an, al)).map((u) => enPantalla(u.pos))] : [];
    const clave = `${escalon},${m.clima},${an},${al},${escalon ? `${sx},${sy},${fogones.map((f) => `${f.x}:${f.y}`)}` : ''}`;
    if (clave === this.claveVelo) return;
    this.claveVelo = clave;
    const g = this.velo.clear();
    if (nublado) g.fillStyle(rgb(P.piedraSombra), nublado).fillRect(0, 0, an, al);
    const fuegos = fogones.map((f) => ({ x: Math.round(f.x) - sx, y: Math.round(f.y) - 10 - sy }));
    for (const f of franjasDeNoche(an, al, fuegos, ALFA_NOCHE[escalon]!)) g.fillStyle(rgb(P.linea), f.alfa).fillRect(f.x, f.y, f.an, f.al);
  }

  private llover(m: Mundo, ms: number, an: number, al: number): void {
    const cuantas = llueve(m.clima) ? Math.min(200, Math.floor((an * al) / (m.clima === 'tormenta' ? 700 : 1400))) : 0;
    while (this.gotas.length < cuantas) {
      const img = this.escena.add.image(0, 0, OBJETOS_ATLAS, 'gota').setScrollFactor(0).setDepth(NOCHE + 1);
      this.gotas.push({ img, x: Math.random() * (an + 40), y: Math.random() * al });
    }
    this.gotas.forEach((g, i) => {
      g.img.setVisible(i < cuantas);
      if (i >= cuantas) return;
      g.y += ms * 0.26 * (1 + (i % 3) * 0.12);
      g.x -= ms * 0.05;
      if (g.y > al || g.x < -4) { g.y = -8 - (i % 9); g.x = Math.random() * (an + 40); }
      g.img.setPosition(Math.round(g.x), Math.round(g.y));
    });
    const golpes = Math.min(30, Math.floor(cuantas / 4));
    while (this.salpicas.length < golpes) {
      const img = this.escena.add.image(0, 0, OBJETOS_ATLAS, 'salpica').setScrollFactor(0).setDepth(NOCHE + 1);
      this.salpicas.push({ img, queda: Math.random() * 200 });
    }
    this.salpicas.forEach((s, i) => {
      s.img.setVisible(i < golpes);
      s.queda -= ms;
      if (s.queda > 0) return;
      s.queda = 130 + Math.random() * 120;
      s.img.setPosition(Math.floor(Math.random() * an), Math.floor(Math.random() * al));
    });
  }
}
