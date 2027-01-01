/** Lo que cambia sobre el pago: el monte talado, las casas, las obras y los montones. Solo mira el Mundo. */
import motor from 'motor-phaser';
import { P } from '../arte/paleta.ts';
import { banderaEn } from '../sim/bandos.ts';
import { farolPrendido, puertaCerrada } from '../sim/ciudad.ts';
import { FAROLES, portonEn } from '../sim/traza.ts';
import { tapadosPorObras } from '../sim/alambre-cajas.ts';
import { cortado } from '../sim/lugares.ts';
import { CASAS, adentroDe, objeto, type Punto } from '../sim/mapa.ts';
import type { Caja } from '../sim/mapa.ts';
import type { ClaseObra, Manera, Mundo } from '../sim/tipos.ts';
import { conUva } from '../sim/vendimia.ts';
import { PLANTA, enCaja } from '../sim/vivo.ts';
import { SOBRE_NOCHE } from './Actores.ts';
import { AJUAR_CIUDAD } from './ajuar.ts';
import { Brisa } from './Brisa.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { apoyar, cuadroEn, rgb } from './dibujo.ts';
import { bordeDe, enPantalla, filasDe, hondo, hondura } from './iso.ts';
import type { Fijas, Pieza } from './Zonas.ts';
import { cuadroMonton, piezasCasa, piezasHecha, piezasObra, type PiezaObra } from './mundo-vista.ts';

/** Cuánto tiembla el árbol con cada hachazo y cuánto se ve volteado, en milisegundos. */
const GOLPE = 180;
const CAIDO = 1600;

/** Lo que cada casa del mapa tiene arrimado: contra la pared o al costado, donde no corta el paso a la puerta. */
const ARRIMADO: Record<(typeof CASAS)[number]['id'], PiezaObra[]> = {
  chacra: [{ cuadro: 'detalle-tinaja', dx: -52, dy: 6 }, { cuadro: 'detalle-ropa-0', dx: 78, dy: -30 }],
  puesto: [{ cuadro: 'detalle-lenia', dx: -36, dy: 8 }, { cuadro: 'detalle-ropa-1', dx: -82, dy: -22 }],
};

export class Paisaje {
  private escena: Phaser.Scene;
  private fijas: Fijas;
  private cuadros: Set<string>;
  /** Objetos del mapa que hoy no se ven como al principio. La pieza cambia si su zona se soltó y volvió. */
  private tocados = new Map<number, { pieza: Pieza; cuadro: string }>();
  private tapados = new Map<number, Pieza>();
  private golpeados = new Map<number, number>();
  private caidos: { img: Phaser.GameObjects.Image; queda: number }[] = [];
  private puestas: { img: Phaser.GameObjects.Image; llama: boolean; /** Lo chico, que pregunta su lugar cada vez que se reordena lo grande. */ p?: Punto; sobre?: number }[] = [];
  private orden = -1;
  /** Lo chico de la ciudad, con su lugar. */
  private ajuar: { img: Phaser.GameObjects.Image; p: Punto }[] = [];
  private ordenAjuar = -1;
  /** Las plantas anotadas para saber qué tapa a qué. */
  private plantas: string[] = [];
  private clave = '';
  private silueta: { img: Phaser.GameObjects.Image; dx: number; dy: number }[] = [];
  private claveSilueta: string | null = null;
  private planta: Phaser.GameObjects.Graphics;
  private brisa: Brisa;

  constructor(escena: Phaser.Scene, fijas: Fijas) {
    this.escena = escena;
    this.fijas = fijas;
    this.cuadros = new Set(escena.textures.get(OBJETOS_ATLAS).getFrameNames());
    this.planta = escena.add.graphics().setDepth(SOBRE_NOCHE + 1);
    this.brisa = new Brisa(escena, fijas);
    for (const [cuadro, x, y] of AJUAR_CIUDAD) { const img = this.imagen(cuadro, { x, y }); if (img) this.ajuar.push({ img, p: { x, y } }); }
  }

  /** Si el atlas no trae el cuadro, nada: dibujaría otro. */
  private imagen(cuadro: string, p: Punto, sobre = 0): Phaser.GameObjects.Image | null {
    return this.cuadros.has(cuadro) ? apoyar(cuadroEn(this.escena.add.image(0, 0, OBJETOS_ATLAS), cuadro), p, 0, sobre) : null;
  }

  /** Las piezas de una casa o una obra. Las de planta ancha se ordenan por su planta; el techo va con el frente. */
  private armar(clave: string, piezas: PiezaObra[], de: Punto): void {
    const en = { x: Math.round(de.x), y: Math.round(de.y) };
    let techo: Phaser.GameObjects.Image | null = null;
    for (const p of [...piezas].reverse()) {
      const img = this.imagen(p.cuadro, { x: en.x + p.dx, y: en.y + p.dy });
      if (!img) continue;
      this.puestas.push({ img, llama: p.cuadro === 'fogon-0', ...(p.planta || p.techo ? {} : { p: { x: en.x + p.dx, y: en.y + p.dy } }) });
      if (p.techo) techo = img;
      if (!p.planta) continue;
      const { planta: c } = p, k = `obra-${clave}-${p.cuadro}`, arriba = p.clase === 'cuerpo' ? techo : null;
      hondura.registrar(k, { x0: en.x + c.x0, x1: en.x + c.x1, y0: en.y + c.y0, y1: en.y + c.y1, clase: p.clase ?? 'cuerpo', poner: (d) => { img.setDepth(d); arriba?.setDepth(d + 0.5); } });
      this.plantas.push(k);
    }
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
    const img = this.imagen(`caido-${q.tipo}${lado < 0 ? '-e' : ''}`, q, 0.5);
    if (img) this.caidos.push({ img, queda: CAIDO });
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
    for (const c of m.cortados) if (piezas.has(c.objeto) && cortado(m, c.objeto) && objeto(c.objeto)?.tipo === 'pajonal') ahora.set(c.objeto, { cuadro: 'pajonal-cortado', tiembla: false });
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
        this.fijas.vestir(p, p.cuadro);
        p.img.x = p.u;
      }
      this.tocados.delete(i);
    }
    for (const [i, q] of ahora) {
      const p = piezas.get(i)!;
      if (this.tocados.get(i)?.cuadro !== q.cuadro) {
        this.fijas.vestir(p, q.cuadro);
        this.tocados.set(i, { pieza: p, cuadro: q.cuadro });
      }
      const resto = Math.max(0, (this.golpeados.get(i) ?? 0) - ms);
      if (resto) this.golpeados.set(i, resto);
      else this.golpeados.delete(i);
      // Un píxel a cada lado: con el golpe y mientras cruje.
      p.img.x = p.u + (resto || q.tiembla ? (Math.floor(reloj / 60) % 2 ? 1 : -1) : 0);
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
    this.brisa.actualizar(m, ms, reloj);
    for (let i = this.caidos.length - 1; i >= 0; i--) {
      const c = this.caidos[i]!;
      c.queda -= ms;
      if (c.queda <= 0) { c.img.destroy(); this.caidos.splice(i, 1); }
    }

    const { pos } = m.jugador;
    const mirado = abierto === null ? undefined : m.montones.find((q) => q.id === abierto);
    // Las casas, las obras y los montones se rearman solo cuando cambia algo de lo que se ve.
    const obras = [
      ...CASAS.map((c) => ({ k: c.id, pos: c, piezas: [...piezasCasa(adentroDe(c, pos)), { cuadro: mirado?.casa === c.id ? 'arcon-1' : 'arcon-0', dx: c.arcon.x - c.x, dy: c.arcon.y - c.y }, ...ARRIMADO[c.id]] })),
      ...m.obras.map((o) => ({ k: `${o.id}`, pos: o.pos, piezas: piezasObra(m, o, mirado?.obra === o.id, o.clase === 'enramada' ? enCaja(PLANTA.enramada, o.pos, pos) : o.clase === 'rancho' && adentroDe(o.pos, pos)) })),
    ];
    // Los escondites no se dibujan nunca; arcones y estantes son su propio mueble.
    const montones = m.montones.filter((q) => q.clase === 'suelo' || q.clase === 'pila').map((q) => ({ q, cuadro: cuadroMonton(q) }));
    const clave = obras.map(({ k, pos: d, piezas }) => `${k},${d.x},${d.y},${piezas.map((p) => `${p.cuadro}${p.dx}`).join()}`).join(';')
      + '|' + montones.map(({ q, cuadro }) => `${q.pos.x},${q.pos.y},${cuadro}`).join(';');
    if (clave !== this.clave) {
      this.clave = clave;
      for (const p of this.puestas) p.img.destroy();
      for (const k of this.plantas) hondura.sacar(k);
      this.puestas = [];
      this.plantas = [];
      for (const { k, pos: d, piezas } of obras) this.armar(k, piezas, d);
      hondura.ordenar();
      for (const { q, cuadro } of montones) {
        const img = this.imagen(cuadro, q.pos, -0.3);
        if (img) this.puestas.push({ img, llama: false, p: q.pos, sobre: -0.3 });
      }
      this.orden = -1;
    }
    hondura.ordenar();
    if (this.orden !== hondura.version) {
      this.orden = hondura.version;
      for (const q of this.puestas) if (q.p) q.img.setDepth(hondo(q.p) + (q.sobre ?? 0));
    }
    if (this.ordenAjuar !== hondura.version) {
      this.ordenAjuar = hondura.version;
      for (const q of this.ajuar) q.img.setDepth(hondo(q.p));
    }
    const llama = `fogon-${Math.floor(reloj / 140) % 3}`;
    for (const p of this.puestas) if (p.llama) cuadroEn(p.img, llama);
  }

  /** Lo que se va a plantar, medio transparente; todo rojo si ahí no se puede. null lo saca. */
  colocar(minuto: number, clase: ClaseObra | null, en: Punto = { x: 0, y: 0 }, puede = false, manera?: Manera): void {
    const clave = clase && `${clase} ${manera ?? ''}`;
    if (clave !== this.claveSilueta) {
      this.claveSilueta = clave;
      for (const s of this.silueta) s.img.destroy();
      this.silueta = clase === null ? [] : piezasHecha(clase, null, minuto, false, false, manera).flatMap((p) => {
        const img = this.imagen(p.cuadro, p.techo ? { x: 0, y: 0 } : { x: p.dx, y: p.dy })?.setDepth(SOBRE_NOCHE);
        return img ? [{ img, dx: p.dx, dy: p.dy }] : [];
      });
    }
    const g = this.planta.clear();
    if (clase === null) return;
    const color = rgb(puede ? P.hueso : P.rojo);
    const x = Math.round(en.x);
    const y = Math.round(en.y);
    for (const s of this.silueta) {
      const e = enPantalla({ x: x + s.dx, y: y + s.dy });
      s.img.setPosition(e.x, e.y).setAlpha(puede ? 0.75 : 0.5);
      if (puede) s.img.clearTint();
      else s.img.setTint(color).setTintMode(motor.TintModes.FILL);
    }
    const c: Caja = PLANTA[clase], planta = { x0: x + c.x0, x1: x + c.x1, y0: y + c.y0, y1: y + c.y1 };
    // El lugar que ocupa, con borde doble: se ve sobre cualquier fondo.
    g.fillStyle(color, 0.2);
    filasDe(planta, (a, b, an) => { g.fillRect(a, b, an, 1); });
    for (const [d, tono] of [[0, rgb(P.linea)], [1, color]] as const) {
      g.fillStyle(tono);
      bordeDe({ x0: planta.x0 + d, x1: planta.x1 - d, y0: planta.y0 + d, y1: planta.y1 - d }, (a, b, an) => { g.fillRect(a, b, an, 1); });
    }
  }
}
