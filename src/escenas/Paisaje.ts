/** Lo que cambia sobre el pago: el monte talado, las casas, las obras y los montones. Solo mira el Mundo. */
import motor from 'motor-phaser';
import { P } from '../arte/paleta.ts';
import { banderaEn } from '../sim/bandos.ts';
import { farolPrendido, puertaCerrada } from '../sim/ciudad.ts';
import { FAROLES, portonEn } from '../sim/traza.ts';
import { tapadosPorObras } from '../sim/alambre-cajas.ts';
import { cortado } from '../sim/lugares.ts';
import { CASAS, adentroDe, objeto, type Punto } from '../sim/mapa.ts';
import type { ClaseObra, Mundo } from '../sim/tipos.ts';
import { conUva } from '../sim/vendimia.ts';
import { PLANTA, enCaja } from '../sim/vivo.ts';
import { SOBRE_NOCHE } from './Actores.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { rgb } from './dibujo.ts';
import type { Fijas, Pieza } from './Zonas.ts';
import { cuadroMonton, piezasCasa, piezasHecha, piezasObra, type PiezaObra } from './mundo-vista.ts';

type Puesta = { img: Phaser.GameObjects.Image; casa: Punto | null; techo: boolean; llama: boolean };
/** Cuánto tiembla el árbol con cada hachazo y cuánto se ve volteado, en milisegundos. */
const GOLPE = 180;
const CAIDO = 1600;

export class Paisaje {
  private escena: Phaser.Scene;
  private fijas: Fijas;
  private cuadros: Set<string>;
  /** Objetos del mapa que hoy no se ven como al principio. La pieza cambia si su zona se soltó y volvió. */
  private tocados = new Map<number, { pieza: Pieza; cuadro: string }>();
  private tapados = new Map<number, Pieza>();
  private golpeados = new Map<number, number>();
  private caidos: { img: Phaser.GameObjects.Image; queda: number }[] = [];
  private casas: { puestas: Puesta[]; arcon: Phaser.GameObjects.Image | null }[];
  private puestas: Puesta[] = [];
  private clave = '';
  private silueta: { img: Phaser.GameObjects.Image; dx: number; dy: number }[] = [];
  private claveSilueta: ClaseObra | null = null;
  private planta: Phaser.GameObjects.Graphics;

  constructor(escena: Phaser.Scene, fijas: Fijas) {
    this.escena = escena;
    this.fijas = fijas;
    this.cuadros = new Set(escena.textures.get(OBJETOS_ATLAS).getFrameNames());
    this.casas = CASAS.map((c) => ({
      puestas: piezasCasa().flatMap((p) => this.poner(p, c, c) ?? []),
      arcon: this.imagen('arcon-0', c.arcon.x, c.arcon.y, c.arcon.y),
    }));
    this.planta = escena.add.graphics().setDepth(SOBRE_NOCHE + 1);
  }

  /** Apoyo centro abajo, con 2 px libres. Si el atlas no trae el cuadro, nada: dibujaría otro. */
  private imagen(cuadro: string, x: number, y: number, prof: number): Phaser.GameObjects.Image | null {
    if (!this.cuadros.has(cuadro)) return null;
    const img = this.escena.add.image(x, y, OBJETOS_ATLAS, cuadro);
    return img.setOrigin(0.5, (img.height - 2) / img.height).setDepth(prof);
  }

  private poner(p: PiezaObra, de: Punto, casa: Punto | null): Puesta | null {
    const x = Math.round(de.x) + Math.round(p.dx);
    const y = Math.round(de.y) + p.dy;
    // Los íconos de materiales son chicos y se apoyan en su borde.
    const img = this.imagen(p.cuadro, x, y, Math.round(de.y) + p.prof);
    return img && { img, casa: p.techo ? casa : null, techo: !!p.techo, llama: p.cuadro === 'fogon-0' };
  }

  golpe(m: Mundo, donde: Punto): void {
    let mejor = -1;
    let d = 30;
    for (const a of m.arboles) {
      const q = objeto(a.objeto);
      if (!q) continue;
      const e = Math.hypot(q.x - donde.x, q.y - donde.y);
      if (e <= d) { d = e; mejor = a.objeto; }
    }
    if (mejor >= 0) this.golpeados.set(mejor, GOLPE);
  }

  /** El árbol volteado, un momento, del lado al que cayó. */
  cayo(m: Mundo, id: number): void {
    const q = objeto(id);
    if (!q) return;
    const lado = m.arboles.find((a) => a.objeto === id)?.lado ?? 1;
    const img = this.imagen(`caido-${q.tipo}`, q.x + lado * 24, q.y + 3, q.y + 0.5);
    if (img) this.caidos.push({ img: img.setFlipX(lado < 0), queda: CAIDO });
  }

  private cambiarCuadro(p: Pieza, cuadro: string): void {
    if (!this.cuadros.has(cuadro)) return;
    p.img.setFrame(cuadro, true, false);
    p.img.setOrigin(0.5, (p.img.height - 2) / p.img.height).setFlipX(cuadro === p.cuadro && p.objeto.espejo);
  }

  private monte(m: Mundo, ms: number, reloj: number): void {
    const { piezas } = this.fijas;
    const ahora = new Map<number, { cuadro: string; tiembla: boolean }>();
    if (!conUva(m)) for (const p of this.fijas.de('parra')) ahora.set(p.id, { cuadro: `parra-${p.objeto.variante + 2}`, tiembla: false });
    for (const p of this.fijas.de('puerta')) {
      const cual = portonEn(p.x, p.y - 8);
      if (cual) ahora.set(p.id, { cuadro: `puerta-${puertaCerrada(m, cual) ? 1 : 0}`, tiembla: false });
    }
    for (const p of this.fijas.de('mastil')) ahora.set(p.id, { cuadro: `mastil-${banderaEn(m.minuto)}`, tiembla: false });
    for (const p of this.fijas.de('farol')) {
      const i = FAROLES.findIndex((f) => f.x === p.x && f.y === p.y);
      if (i >= 0 && farolPrendido(m, i)) ahora.set(p.id, { cuadro: 'farol-1', tiembla: false });
    }
    for (const c of m.cortados) if (piezas.has(c.objeto) && cortado(m, c.objeto)) ahora.set(c.objeto, { cuadro: 'pajonal-cortado', tiembla: false });
    for (const a of m.arboles) {
      const p = piezas.get(a.objeto);
      if (p) ahora.set(a.objeto, { cuadro: a.estado === 'tocon' ? `tocon-${p.objeto.tipo}` : p.cuadro, tiembla: a.estado === 'cayendo' });
    }
    for (const q of m.alambre.abiertas) { const p = piezas.get(q.objeto); if (p) ahora.set(p.id, { cuadro: `${p.objeto.tipo}-abierta`, tiembla: false }); }
    for (const q of m.alambre.cortes) { const p = piezas.get(q.objeto); if (p) ahora.set(p.id, { cuadro: `${p.objeto.tipo}-cortado`, tiembla: false }); }
    // Los postes de obra que ya terminaste.
    for (const id of m.alambre.clavados) { const p = piezas.get(id); if (p) ahora.set(id, { cuadro: ((p.x % 32) + 32) % 32 === 16 ? 'alambre-0' : 'alambreV-0', tiembla: false }); }
    this.tapar(tapadosPorObras(m));
    for (const [i, t] of this.tocados) {
      const p = piezas.get(i);
      if (p === t.pieza && ahora.has(i)) continue;
      if (p === t.pieza) {
        this.cambiarCuadro(p, p.cuadro);
        p.img.x = p.x;
      }
      this.tocados.delete(i);
    }
    for (const [i, q] of ahora) {
      const p = piezas.get(i)!;
      if (this.tocados.get(i)?.cuadro !== q.cuadro) {
        this.cambiarCuadro(p, q.cuadro);
        this.tocados.set(i, { pieza: p, cuadro: q.cuadro });
      }
      const resto = Math.max(0, (this.golpeados.get(i) ?? 0) - ms);
      if (resto) this.golpeados.set(i, resto);
      else this.golpeados.delete(i);
      // Un píxel a cada lado: con el golpe y mientras cruje.
      p.img.x = p.x + (resto || q.tiembla ? (Math.floor(reloj / 60) % 2 ? 1 : -1) : 0);
    }
  }

  /** El alambre que caería encima de algo tuyo no va. */
  private tapar(ids: ReadonlySet<number>): void {
    for (const [id, p] of this.tapados) if (!ids.has(id) || this.fijas.piezas.get(id) !== p) {
      if (this.fijas.piezas.get(id) === p) p.img.setVisible(!p.sin);
      this.tapados.delete(id);
    }
    for (const id of ids) { const p = this.fijas.piezas.get(id); if (p) { p.img.setVisible(false); this.tapados.set(id, p); } }
  }

  /** abierto: el montón que se está mirando, para dibujar el arcón con la tapa levantada. */
  actualizar(m: Mundo, ms: number, reloj: number, abierto: number | null): void {
    this.monte(m, ms, reloj);
    for (let i = this.caidos.length - 1; i >= 0; i--) {
      const c = this.caidos[i]!;
      c.queda -= ms;
      if (c.queda <= 0) { c.img.destroy(); this.caidos.splice(i, 1); }
    }

    const { pos } = m.jugador;
    const mirado = abierto === null ? undefined : m.montones.find((q) => q.id === abierto);
    this.casas.forEach((c, i) => {
      const casa = CASAS[i]!;
      for (const p of c.puestas) if (p.techo) p.img.setVisible(!adentroDe(casa, pos));
      const cuadro = mirado?.casa === casa.id ? 'arcon-1' : 'arcon-0';
      if (c.arcon && this.cuadros.has(cuadro)) c.arcon.setFrame(cuadro, false, false);
    });

    // Las obras y los montones se rearman solo cuando cambia algo de lo que se ve.
    const obras = m.obras.map((o) => ({ o, piezas: piezasObra(m, o, mirado?.obra === o.id, o.clase === 'enramada' && enCaja(PLANTA.enramada, o.pos, pos)) }));
    // Los escondites no se dibujan nunca; arcones y estantes son su propio mueble.
    const montones = m.montones.filter((q) => q.clase === 'suelo' || q.clase === 'pila').map((q) => ({ q, cuadro: cuadroMonton(q) }));
    const clave = obras.map(({ o, piezas }) => `${o.id},${o.pos.x},${o.pos.y},${piezas.map((p) => `${p.cuadro}${p.dy}${p.prof}`).join()}`).join(';')
      + '|' + montones.map(({ q, cuadro }) => `${q.pos.x},${q.pos.y},${cuadro}`).join(';');
    if (clave !== this.clave) {
      this.clave = clave;
      for (const p of this.puestas) p.img.destroy();
      this.puestas = [];
      for (const { o, piezas } of obras)
        for (const p of piezas) {
          const puesta = this.poner(p, o.pos, o.pos);
          if (puesta) this.puestas.push(puesta);
        }
      for (const { q, cuadro } of montones) {
        const x = Math.round(q.pos.x);
        const y = Math.round(q.pos.y);
        // En el suelo: quien se para al lado queda por delante.
        const img = this.imagen(cuadro, x, y, y - 6);
        if (img) this.puestas.push({ img, casa: null, techo: false, llama: false });
      }
    }
    const llama = `fogon-${Math.floor(reloj / 140) % 3}`;
    for (const p of this.puestas) {
      if (p.llama) p.img.setFrame(llama, false, false);
      if (p.casa) p.img.setVisible(!adentroDe(p.casa, pos));
    }
  }

  /** Lo que se va a plantar, medio transparente; todo rojo si ahí no se puede. null lo saca. */
  colocar(minuto: number, clase: ClaseObra | null, en: Punto = { x: 0, y: 0 }, puede = false): void {
    if (clase !== this.claveSilueta) {
      this.claveSilueta = clase;
      for (const s of this.silueta) s.img.destroy();
      this.silueta = clase === null ? [] : piezasHecha(clase, null, minuto).flatMap((p) => {
        const img = this.imagen(p.cuadro, 0, 0, SOBRE_NOCHE);
        return img ? [{ img, dx: p.dx, dy: p.dy }] : [];
      });
    }
    const g = this.planta.clear();
    if (clase === null) return;
    const color = rgb(puede ? P.hueso : P.rojo);
    const x = Math.round(en.x);
    const y = Math.round(en.y);
    for (const s of this.silueta) {
      s.img.setPosition(x + s.dx, y + s.dy).setAlpha(puede ? 0.75 : 0.5);
      if (puede) s.img.clearTint();
      else s.img.setTint(color).setTintMode(motor.TintModes.FILL);
    }
    const c = PLANTA[clase];
    const an = c.x1 - c.x0;
    const al = c.y1 - c.y0;
    // El lugar que ocupa, con borde doble: se ve sobre cualquier fondo.
    g.fillStyle(color, 0.2).fillRect(x + c.x0, y + c.y0, an, al);
    for (const [d, tono] of [[0, rgb(P.linea)], [1, color]] as const) {
      g.fillStyle(tono);
      g.fillRect(x + c.x0 + d, y + c.y0 + d, an - 2 * d, 1).fillRect(x + c.x0 + d, y + c.y1 - 1 - d, an - 2 * d, 1);
      g.fillRect(x + c.x0 + d, y + c.y0 + d, 1, al - 2 * d).fillRect(x + c.x1 - 1 - d, y + c.y0 + d, 1, al - 2 * d);
    }
  }
}
