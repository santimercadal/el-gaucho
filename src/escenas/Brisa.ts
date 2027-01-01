/**
 * El campo con vida: las matas de pasto y los juncos que se mecen, las copas que se corren con la ráfaga, las ondas
 * del agua, el humo, el polvo del galope y las hojas del otoño. Es adorno: no choca, no estorba y no guarda nada.
 */
import { ALTO, ANCHO, PIE_X, PIE_Y, cuadrosVivos } from '../arte/vivo.ts';
import { azar, ruido } from '../arte/lienzo.ts';
import { pisoEn } from '../arte/suelo.ts';
import { movimientoReducido } from '../plataforma/partida.ts';
import { montado } from '../sim/caballos.ts';
import { utileria } from '../sim/campana.ts';
import { llueve } from '../sim/clima.ts';
import { CASAS, orillaAgua, type Punto, type Tipo } from '../sim/mapa.ts';
import { fecha } from '../sim/mundo.ts';
import type { Mundo } from '../sim/tipos.ts';
import { estacionDeMes, rafaga, viento, type Viento } from '../sim/viento.ts';
import { PLANTA } from '../sim/vivo.ts';
import { epocaDe, mesActual } from '../sim/zonas.ts';
import { enMundo, enPantalla, hondo, hondura } from './iso.ts';
import type { Fijas, Pieza } from './Zonas.ts';

/** Una celda de mundo, como mucho una mata. */
const CELDA = 19;
/** Aire alrededor de la pantalla, y cuánto se tiene que mover la cámara para volver a mirar qué falta. */
const AIRE = 40, CORRIDA = 24;
/** Cuántas celdas nuevas se averiguan por cuadro (la primera vez, todas). */
const CUPO = 70;
const ARBOLES: readonly Tipo[] = ['tala', 'coronilla', 'espinillo', 'ceibo', 'sauce', 'ombu', 'palmera'];
/** Los que pierden la hoja o al menos la van soltando. */
const DE_HOJA: readonly Tipo[] = ['tala', 'espinillo', 'ceibo', 'sauce', 'ombu'];

const FLOTAN: readonly Tipo[] = ['bote', 'barco'];
/** La boca de las chimeneas de la ciudad, desde el pie de cada casa (ver tools/arte/iso/ciudad.ts). */
const CHIMENEAS: Readonly<Record<string, readonly [u: number, v: number]>> = { 'casona-0': [76, -65], 'azotea-0': [69, -70], 'azotea-1': [15, -97] };
type Planta = { img: Phaser.GameObjects.Image; x: number; y: number; forma: string; cuadro: string; fuerza: number };
type Agua = { img: Phaser.GameObjects.Image; u: number; que: 'onda' | 'espuma'; fase: number };
type Brizna = { img: Phaser.GameObjects.Image; u: number; v: number; vu: number; vv: number; edad: number; vida: number; que: 'humo' | 'polvo' | 'hoja'; suelo: number; i: number };
/** Las nubecitas de polvo no nacen todas iguales: unas ya vienen más abiertas. */
const ventaja = (que: Brizna['que']): number => (que === 'polvo' ? Math.random() * 0.4 : 0);

export class Brisa {
  private escena: Phaser.Scene;
  private fijas: Fijas;
  /** «Menos movimiento»: nada se mece ni vuela. Se puede cambiar desde la pausa, con el juego andando. */
  private get quieto(): boolean { return movimientoReducido(); }
  private frenado = false;
  private celdas = new Map<string, { u: number; v: number; planta: Planta | null; agua: Agua | null }>();
  private libres: Phaser.GameObjects.Image[] = [];
  private copas = new Map<number, Phaser.GameObjects.Image>();
  private vuelan: Brizna[] = [];
  private corrido = { x: 0, y: 0 };
  private estacion = -1;
  private textura = '';
  private mirada: { x: number; y: number } | null = null;
  private faltan = false;
  private obras = '';
  private orden = -1;
  private paso = 0;
  private antes: Punto | null = null;
  private espera = { humo: 0, polvo: 0, hoja: 0 };

  constructor(escena: Phaser.Scene, fijas: Fijas) {
    this.escena = escena;
    this.fijas = fijas;
  }

  private vestuario(estacion: number): void {
    this.estacion = estacion;
    this.textura = `brisa-${estacion}`;
    if (this.escena.textures.exists(this.textura)) return;
    const cuadros = cuadrosVivos(estacion), porFila = 24;
    const t = this.escena.textures.createCanvas(this.textura, porFila * ANCHO, Math.ceil(cuadros.length / porFila) * ALTO)!;
    cuadros.forEach(([nombre, l], i) => {
      const x = (i % porFila) * ANCHO, y = Math.floor(i / porFila) * ALTO;
      const datos = new ImageData(l.an, l.al);
      for (let k = 0; k < l.px.length; k++) { const q = l.px[k]!; datos.data.set([(q >>> 16) & 255, (q >>> 8) & 255, q & 255, q >>> 24], k * 4); }
      t.context.putImageData(datos, x, y);
      t.add(nombre, 0, x, y, ANCHO, ALTO);
    });
    t.refresh();
    t.setFilter(1); // NEAREST
  }

  private imagen(cuadro: string, u: number, v: number): Phaser.GameObjects.Image {
    const img = this.libres.pop() ?? this.escena.add.image(0, 0, this.textura, cuadro);
    return img.setTexture(this.textura, cuadro).setOrigin(PIE_X / ANCHO, PIE_Y / ALTO).setPosition(u, v).setAlpha(1).setFlipX(false).setVisible(true);
  }
  private soltar(img: Phaser.GameObjects.Image): void { this.libres.push(img.setVisible(false)); }
  private vaciar(): void {
    for (const c of this.celdas.values()) { if (c.planta) this.soltar(c.planta.img); if (c.agua) this.soltar(c.agua.img); }
    this.celdas.clear();
    this.mirada = null;
  }

  /** Lo tuyo tapa el pasto: las obras y lo que dejaste en el suelo se ven enteros. */
  private ocupado(m: Mundo, x: number, y: number): boolean {
    for (const o of m.obras) {
      const c = PLANTA[o.clase], dx = x - o.pos.x, dy = y - o.pos.y;
      if (dx > c.x0 - 6 && dx < c.x1 + 6 && dy > c.y0 - 6 && dy < c.y1 + 8) return true;
    }
    if (m.montones.some((q) => Math.abs(q.pos.x - x) < 14 && Math.abs(q.pos.y - y) < 14)) return true;
    if (utileria(m).some((q) => Math.abs(q.pos.x - x) < 22 && Math.abs(q.pos.y - y) < 22)) return true;
    return CASAS.some((c) => Math.abs(x - c.x) < 66 && y - c.y > -70 && y - c.y < 24);
  }

  /** Qué mata (u onda) le toca a una celda. Sale solo de su lugar: siempre la misma. */
  private sembrar(m: Mundo, i: number, j: number): { planta: Planta | null; agua: Agua | null } {
    const x = i * CELDA + Math.floor(azar(i, j, 701) * CELDA), y = j * CELDA + Math.floor(azar(i, j, 702) * CELDA);
    const suerte = azar(i, j, 703), cual = azar(i, j, 704);
    const nada = { planta: null, agua: null };
    const piso = pisoEn(x, y, epocaDe(fecha(m).anio));
    if (piso === 'nada' || this.ocupado(m, x, y)) return nada;
    if (piso === 'agua') {
      const d = orillaAgua(x, y), borde = d > -4;
      if (suerte > (borde ? 0.65 : d < -12 ? 0.24 : 0)) return nada;
      const e = enPantalla({ x, y }), que = borde ? 'espuma' as const : 'onda' as const;
      return { planta: null, agua: { img: this.imagen(`${que}-0`, e.x, e.y).setDepth(-1e6 + 2), u: e.x, que, fase: cual * 40 } };
    }
    // Las matas van en manchones, con claros entre medio: ni alfombra ni salpicado parejo.
    const tupido = ruido(x, y, 110, 705), flor = this.estacion === 3 ? 0.18 : this.estacion === 2 ? 0 : 0.05;
    let cuanto = tupido > 0.56 ? 0.62 : tupido > 0.45 ? 0.24 : 0.06, forma: string, tono = 1;
    const n = cual < 0.5 ? 0 : 1;
    if (piso === 'orilla') {
      const juncal = ruido(x, y, 55, 706) > 0.48;
      cuanto = juncal ? 0.7 : 0.25; forma = juncal ? `junco${n}` : `media${n}`; tono = juncal ? 0 : 2;
    } else if (piso === 'humedo') { cuanto += 0.14; forma = suerte < cuanto * 0.55 ? `alta${n}` : `media${n}`; tono = cual < 0.3 ? 1 : 2; }
    else if (piso === 'sierra') { cuanto *= 0.5; forma = `mata${n}`; tono = 3; }
    else if (piso === 'paja') { cuanto *= 0.35; forma = cual < 0.5 ? `media${cual < 0.25 ? 0 : 1}` : `mata${n}`; tono = 4; }
    else {
      forma = tupido > 0.66 && cual < 0.45 ? `alta${cual < 0.22 ? 0 : 1}` : tupido > 0.52 ? `media${n}` : `mata${n}`;
      tono = piso === 'claro' ? 0 : piso === 'oscuro' ? 2 : piso === 'seco' ? 3 : 1;
      if (azar(i, j, 707) < flor && tupido > 0.45) forma = 'flor';
    }
    if (suerte > cuanto) return nada;
    const e = enPantalla({ x, y }), cuadro = `${forma}-${forma.startsWith('junco') ? 0 : tono}`;
    const img = this.imagen(`${cuadro}-0`, e.x, e.y).setDepth(hondo({ x, y }));
    return { planta: { img, x, y, forma, cuadro, fuerza: 0 }, agua: null };
  }

  /** Arma lo que entra en la pantalla y suelta lo que salió. */
  private mirar(m: Mundo, sx: number, sy: number, an: number, al: number): void {
    const moved = !this.mirada || Math.abs(sx - this.mirada.x) > CORRIDA || Math.abs(sy - this.mirada.y) > CORRIDA;
    if (!moved && !this.faltan) return;
    const primera = !this.mirada;
    this.mirada = { x: sx, y: sy };
    const u0 = sx - AIRE, u1 = sx + an + AIRE, v0 = sy - AIRE / 2, v1 = sy + al + AIRE;
    for (const [k, c] of this.celdas) {
      if (c.u >= u0 - CORRIDA && c.u <= u1 + CORRIDA && c.v >= v0 - CORRIDA && c.v <= v1 + CORRIDA) continue;
      if (c.planta) this.soltar(c.planta.img);
      if (c.agua) this.soltar(c.agua.img);
      this.celdas.delete(k);
    }
    let cupo = primera ? 1e9 : CUPO;
    this.faltan = false;
    const esquinas = [[u0, v0], [u1, v0], [u0, v1], [u1, v1]].map(([x, y]) => enMundo({ x: x!, y: y! }));
    const i0 = Math.floor(Math.min(...esquinas.map((q) => q.x)) / CELDA), i1 = Math.floor(Math.max(...esquinas.map((q) => q.x)) / CELDA);
    const j0 = Math.floor(Math.min(...esquinas.map((q) => q.y)) / CELDA), j1 = Math.floor(Math.max(...esquinas.map((q) => q.y)) / CELDA);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const u = (i - j) * CELDA, v = ((i + j + 1) * CELDA) / 2;
      if (u < u0 || u > u1 || v < v0 || v > v1) continue;
      const k = `${i},${j}`;
      if (this.celdas.has(k)) continue;
      if (cupo-- <= 0) { this.faltan = true; return; }
      this.celdas.set(k, { u, v, ...this.sembrar(m, i, j) });
    }
  }

  actualizar(m: Mundo, ms: number, reloj: number): void {
    const estacion = estacionDeMes(mesActual());
    if (estacion !== this.estacion) { this.vaciar(); for (const b of this.vuelan) b.img.destroy(); for (const i of this.libres) i.destroy(); this.vuelan = []; this.libres = []; this.vestuario(estacion); }
    // Si plantaste algo o dejaste algo en el suelo, se siembra de nuevo alrededor.
    const obras = `${m.obras.length},${m.montones.length}`;
    if (obras !== this.obras) { this.obras = obras; this.vaciar(); }
    const cam = this.escena.cameras.main, an = this.escena.scale.width, al = this.escena.scale.height;
    this.mirar(m, cam.scrollX, cam.scrollY, an, al);
    if (this.orden !== hondura.version) {
      this.orden = hondura.version;
      for (const c of this.celdas.values()) if (c.planta) c.planta.img.setDepth(hondo(c.planta));
    }
    const v = viento(m.minuto, m.clima), lento = Math.min(ms, 60);
    if (this.quieto) { if (!this.frenado) this.frenar(); return; }
    this.frenado = false;
    const anda = (0.07 + v.fuerza * 0.09) * lento;
    this.corrido.x += v.x * anda;
    this.corrido.y += v.y * anda;
    // Lo que flota sube y baja un píxel, cada uno a su tiempo.
    for (const tipo of FLOTAN) for (const p of this.fijas.de(tipo)) p.img.y = enPantalla(p).y + (Math.sin(reloj / (620 - v.fuerza * 250) + p.x * 0.13) > 0.35 ? 1 : 0);
    // El pasto no necesita más de quince vaivenes por segundo.
    this.paso += lento;
    if (this.paso >= 66) { this.paso = 0; this.mecer(v, reloj); this.mecerCopas(v, cam.scrollX, cam.scrollY, an, al); }
    this.soplar(m, v, lento, cam.scrollX, cam.scrollY, an, al);
  }

  /** Todo a su lugar: las matas paradas, sin copas corridas ni nada en el aire. */
  private frenar(): void {
    this.frenado = true;
    for (const c of this.celdas.values()) {
      if (c.planta) { c.planta.fuerza = 0; c.planta.img.setFrame(`${c.planta.cuadro}-0`, false, false); }
      if (c.agua) { c.agua.img.setVisible(true).setFrame(`${c.agua.que}-1`, false, false).x = c.agua.u; }
    }
    for (const copa of this.copas.values()) copa.destroy();
    this.copas.clear();
    for (const b of this.vuelan) this.soltar(b.img);
    this.vuelan = [];
    this.antes = null;
    for (const tipo of FLOTAN) for (const p of this.fijas.de(tipo)) p.img.y = enPantalla(p).y;
  }

  private mecer(v: Viento, reloj: number): void {
    const empuje = 2.2 + v.fuerza * 2, izquierda = v.x < v.y;
    for (const c of this.celdas.values()) {
      const p = c.planta;
      if (p) {
        const g = rafaga(p.x, p.y, this.corrido);
        let f = Math.min(3, Math.round(g * empuje));
        // Metida en la ráfaga, la mata además tiembla, cada una a su tiempo.
        if (f >= 2 && Math.sin(reloj / 120 + p.x * 0.7 + p.y * 0.3) > 0.35) f--;
        // Al pasar la ráfaga, la mata rebota apenas para el otro lado.
        if (f === 0 && p.fuerza > 0) f = p.fuerza > 1 ? 1 : -1;
        if (f !== p.fuerza) { p.fuerza = f; p.img.setFrame(`${p.cuadro}-${f}`, false, false).setFlipX(izquierda); }
      }
      const a = c.agua;
      if (a) {
        const t = (reloj / (a.que === 'espuma' ? 420 : 300) + a.fase) % 7;
        a.img.setVisible(t < 3.6);
        if (t < 3.6) { a.img.setFrame(`${a.que}-${t < 1 ? 0 : t < 2.6 ? 1 : 2}`, false, false); a.img.x = a.u + Math.floor(t); }
      }
    }
  }

  /** La copa de arriba se corre un píxel: una copia encima, solo mientras sopla. */
  private mecerCopas(v: Viento, sx: number, sy: number, an: number, al: number): void {
    const vistos = new Set<number>();
    for (const tipo of ARBOLES) for (const p of this.fijas.de(tipo)) {
      const img = p.img;
      if (p.u < sx - 60 || p.u > sx + an + 60 || img.y < sy - 20 || img.y > sy + al + 90) continue;
      // Con el hachazo, volteado o hecho tocón, ya lo mueve el paisaje.
      if (!img.visible || img.x !== p.u || img.frame.name !== p.cuadro) continue;
      const g = rafaga(p.x, p.y, this.corrido);
      if (g < 0.35) continue;
      vistos.add(p.id);
      let copa = this.copas.get(p.id);
      if (!copa) this.copas.set(p.id, (copa = this.escena.add.image(0, 0, img.texture.key, p.cuadro)));
      copa.setTexture(img.texture.key, p.cuadro).setOrigin(img.originX, img.originY).setCrop(0, 0, img.frame.width, Math.floor(img.frame.height * 0.5))
        .setPosition(p.u + (g > 0.8 && v.fuerza > 0.6 ? 2 : 1) * (v.x < v.y ? -1 : 1), img.y).setDepth(img.depth + 0.01);
    }
    for (const [id, copa] of this.copas) if (!vistos.has(id)) { copa.destroy(); this.copas.delete(id); }
  }

  private lanzar(que: Brizna['que'], u: number, v: number, vu: number, vv: number, vida: number, hondura_: number, i = 0, suelo = 0): void {
    const img = this.imagen(`${que}-${que === 'hoja' ? i : 0}`, Math.round(u), Math.round(v)).setDepth(hondura_);
    if (que === 'polvo') img.setFlipX(Math.random() < 0.5);
    this.vuelan.push({ img, u, v, vu, vv, edad: vida * ventaja(que), vida, que, suelo, i });
  }

  /** De dónde sale humo: los fogones prendidos y, a la hora de cocinar o con frío, algunas cocinas. */
  private humeros(m: Mundo, sx: number, sy: number, an: number, al: number): [u: number, v: number, hondo: number, ralo: boolean][] {
    const r: [number, number, number, boolean][] = [];
    const ve = (u: number, v: number): boolean => u > sx - 30 && u < sx + an + 30 && v > sy - 10 && v < sy + al + 60;
    for (const p of this.fijas.de('fogon')) if (p.img.visible && ve(p.u, p.img.y)) r.push([p.u, p.img.y - 14, p.img.depth + 1, false]);
    for (const o of m.obras) if (o.clase === 'fogon' && o.avance >= 1 && o.hasta > m.minuto) { const e = enPantalla(o.pos); if (ve(e.x, e.y)) r.push([e.x, e.y - 14, hondo(o.pos) + 1, false]); }
    const h = fecha(m).hora;
    if (this.estacion === 2 || (h >= 6 && h < 9) || (h >= 11 && h < 13) || (h >= 18 && h < 22))
    {
      for (const p of this.fijas.de('rancho')) if (azar(p.x, p.y, 720) < 0.6 && ve(p.u, p.img.y - 60)) r.push([p.u + 28, p.img.y - 72, p.img.depth + 1, true]);
      for (const tipo of ['casona', 'azotea'] as const) for (const p of this.fijas.de(tipo)) {
        const boca = CHIMENEAS[p.cuadro];
        if (boca && p.img.visible && azar(p.x, p.y, 721) < 0.7 && ve(p.u + boca[0], p.img.y + boca[1])) r.push([p.u + (p.img.flipX ? -boca[0] : boca[0]), p.img.y + boca[1], p.img.depth + 1, true]);
      }
    }
    return r;
  }

  private soplar(m: Mundo, v: Viento, ms: number, sx: number, sy: number, an: number, al: number): void {
    // Para dónde empuja en la pantalla.
    const du = (v.x - v.y) * (4 + v.fuerza * 16), e = this.espera;
    if ((e.humo -= ms) <= 0) {
      e.humo = 280;
      for (const [u, y, d, ralo] of this.humeros(m, sx, sy, an, al)) {
        if (ralo && Math.random() < 0.15) continue;
        // La bocanada se dibuja ocho píxeles arriba de su apoyo: se la baja para que salga de la boca.
        this.lanzar('humo', u + Math.floor(Math.random() * 3) - 1, y + 6, du * 0.55, -13, llueve(m.clima) ? 1200 : 2600, d);
      }
    }
    const j = m.jugador, antes = this.antes;
    this.antes = { x: j.pos.x, y: j.pos.y };
    e.polvo -= ms;
    const velocidad = antes && ms > 0 ? (Math.hypot(j.pos.x - antes.x, j.pos.y - antes.y) * 1000) / ms : 0;
    if (montado(m) && velocidad > 110 && velocidad < 600 && e.polvo <= 0 && !llueve(m.clima)) {
      e.polvo = 45;
      const piso = pisoEn(j.pos.x, j.pos.y, epocaDe(fecha(m).anio));
      if (piso === 'nada' || piso === 'seco' || piso === 'sierra' || piso === 'paja' || piso === 'claro' || piso === 'pasto' || piso === 'oscuro') {
        const p = enPantalla(j.pos), q = enPantalla(antes!), n = Math.hypot(p.x - q.x, p.y - q.y) || 1, ux = (p.x - q.x) / n, uy = (p.y - q.y) / n;
        // En el pasto verde levanta menos que en el camino o en lo seco.
        // Dos nubecitas que salen de las patas, se abren para los costados y quedan atrás.
        for (const lado of [-1, 1])
          this.lanzar('polvo', p.x - ux * 10 - uy * lado * 5 + Math.random() * 6 - 3, p.y - uy * 7 + ux * lado * 5 + Math.random() * 4 + 3, ux * 22 - uy * lado * 20 + du * 0.2, -10 - Math.random() * 20, 650 + Math.random() * 450, hondo(j.pos) - 0.6);
      }
    }
    if (this.estacion === 1 && (e.hoja -= ms) <= 0) {
      e.hoja = 130 - v.fuerza * 80;
      const arboles: Pieza[] = [];
      for (const tipo of DE_HOJA) for (const p of this.fijas.de(tipo)) if (p.u > sx - 20 && p.u < sx + an + 20 && p.img.y > sy && p.img.y < sy + al + 40 && p.img.frame.name === p.cuadro) arboles.push(p);
      const p = arboles[Math.floor(Math.random() * arboles.length)];
      if (p) this.lanzar('hoja', p.u + Math.random() * 30 - 15, p.img.y - 24 - Math.random() * 24, du * 0.5, 11 + Math.random() * 6, 5200, p.img.depth + 2, Math.floor(Math.random() * 4), p.img.y + Math.floor(Math.random() * 14) - 4);
    }
    for (let k = this.vuelan.length - 1; k >= 0; k--) {
      const b = this.vuelan[k]!;
      b.edad += ms;
      if (b.edad >= b.vida) { this.soltar(b.img); this.vuelan.splice(k, 1); continue; }
      const t = b.edad / b.vida, s = ms / 1000;
      if (b.que === 'hoja') {
        if (b.v < b.suelo) {
          b.u += (b.vu + Math.sin(b.edad / 260 + b.i) * 13) * s; b.v += b.vv * s;
          b.img.setFrame(`hoja-${(b.i + Math.floor(b.edad / 190)) % 4}`, false, false);
        }
        b.img.setAlpha(t > 0.85 ? 0.5 : 1);
      } else {
        b.u += b.vu * s * (0.4 + t); b.v += b.vv * s * (1.2 - t * 0.6);
        b.img.setFrame(`${b.que}-${Math.min(2, Math.floor(t * 3.2))}`, false, false);
        b.img.setAlpha(Math.round((b.que === 'humo' ? 0.95 * (1 - t * t) : 1 - t * 0.85) * 8) / 8);
      }
      b.img.setPosition(Math.round(b.u), Math.round(b.v));
    }
  }
}
