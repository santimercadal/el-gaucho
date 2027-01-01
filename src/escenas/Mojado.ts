/** El suelo según el tiempo: se oscurece con el agua, junta charcos siempre en los mismos lugares y se blanquea con la helada. */
import { Lienzo, azar } from '../arte/lienzo.ts';
import { P } from '../arte/paleta.ts';
import { TROZO } from '../sim/mapa.ts';
import { AGUA_S, AL_CHARCO, AN_CHARCO, CHARCOS, PASTO_S, PIEDRA_S, TAMANOS_CHARCO, TIERRA_S, charco, escarcha } from './clima-arte.ts';
import { aNumero, mezclar, type Color } from './cielo.ts';
import { textura } from './dibujo.ts';
import { BAJO_TODO, tandaDeSuelo } from './Zonas.ts';

const COLORES: [number, number[]][] = [
  [AGUA_S, [P.agua, P.aguaLuz, P.aguaHonda, P.espuma, P.marHondo]],
  [TIERRA_S, [P.tierra, P.tierraLuz, P.tierraSombra, P.tierraHonda]],
  [PIEDRA_S, [P.piedra, P.piedraLuz, P.piedraSombra, P.madera, P.maderaSombra, P.maderaLuz, P.maderaHonda]],
];
const CLASE = new Map<number, number>(COLORES.flatMap(([c, l]) => l.map((q): [number, number] => [q & 0xffffff, c])));

const CELDA_X = 44, CELDA_Y = 28;
type Charco = { x: number; y: number; an: number; al: number };

export class Mojado {
  private escena: Phaser.Scene;
  private oscuro: Phaser.GameObjects.Graphics;
  private hoja: Phaser.GameObjects.Blitter | null = null;
  private clases = new Map<string, Uint8Array>();
  private blancos = new Map<string, Phaser.GameObjects.Image>();
  private charcos: Charco[] = [];
  private claveCharcos = '';
  private claveOscuro = '';
  private tanda = '';

  constructor(escena: Phaser.Scene) {
    this.escena = escena;
    this.oscuro = escena.add.graphics().setScrollFactor(0).setDepth(BAJO_TODO + 0.3).setBlendMode(2);
    if (!escena.textures.exists('charcos')) {
      const { canvas, marcos } = apilar(Array.from({ length: CHARCOS * TAMANOS_CHARCO }, (_, i) => charco(Math.floor(i / TAMANOS_CHARCO), i % TAMANOS_CHARCO)), CHARCOS);
      const t = textura(escena, 'charcos', canvas);
      marcos.forEach((m, i) => t.add(`c${i}`, 0, m.x, m.y, m.an, m.al));
    }
    this.hoja = escena.add.blitter(0, 0, 'charcos').setDepth(BAJO_TODO + 0.8);
    // Las texturas del suelo se rehacen al volver a entrar: las de la escarcha también.
    escena.events.once('shutdown', () => this.soltar());
  }

  /** Qué hay en ese píxel del suelo (coordenadas del dibujo). -1: todavía no está dibujado. */
  clase(x: number, y: number): number {
    const cx = Math.floor(x / TROZO), cy = Math.floor(y / TROZO);
    const c = this.clases.get(`${cx},${cy}`) ?? this.leer(cx, cy);
    return c ? c[(Math.floor(y) - cy * TROZO) * TROZO + (Math.floor(x) - cx * TROZO)]! : -1;
  }

  private leer(cx: number, cy: number): Uint8Array | null {
    const clave = `${this.tanda}-${cx}-${cy}`;
    if (!this.escena.textures.exists(clave)) return null;
    const t = this.escena.textures.get(clave) as Phaser.Textures.CanvasTexture;
    const datos = new Uint32Array(t.context.getImageData(0, 0, TROZO, TROZO).data.buffer);
    const r = new Uint8Array(TROZO * TROZO);
    let antes = 0, clase = PASTO_S;
    for (let i = 0; i < datos.length; i++) {
      const q = datos[i]!;
      if (q !== antes) { antes = q; clase = CLASE.get(((q & 255) << 16) | (q & 0xff00) | ((q >>> 16) & 255)) ?? PASTO_S; }
      r[i] = clase;
    }
    if (this.clases.size >= 12) this.clases.delete(this.clases.keys().next().value!);
    this.clases.set(`${cx},${cy}`, r);
    return r;
  }

  /** Si ese punto cae en un charco de los que se ven. */
  enCharco(x: number, y: number): boolean {
    for (const c of this.charcos) if (Math.abs(x - c.x) < c.an * 0.36 && Math.abs(y - c.y) < c.al * 0.34) return true;
    return false;
  }

  /** mojado y agua: de 0 a 1. cielo: el color que reflejan los charcos. blanco: cuánta helada. */
  actualizar(anio: number, mojado: number, agua: number, cielo: Color, blanco: number): void {
    // En otra época o estación el suelo es otro: se vuelve a leer.
    const tanda = tandaDeSuelo(anio);
    if (tanda !== this.tanda) { this.tanda = tanda; this.soltar(); }
    const { width: an, height: al } = this.escena.scale;
    const { scrollX, scrollY } = this.escena.cameras.main;

    const tono = aNumero(mezclar([255, 255, 255], [206, 202, 212], mojado));
    const clave = `${tono},${an},${al}`;
    if (clave !== this.claveOscuro) {
      this.claveOscuro = clave;
      this.oscuro.clear().setVisible(mojado > 0.01);
      this.oscuro.fillStyle(tono).fillRect(0, 0, an, al);
    }
    this.encharcar(agua, aNumero(cielo), scrollX, scrollY, an, al);
    this.blanquear(blanco, scrollX, scrollY, an, al);
  }

  private encharcar(agua: number, cielo: number, sx: number, sy: number, an: number, al: number): void {
    const nivel = Math.round(agua * 24) / 24;
    const i0 = Math.floor(sx / CELDA_X) - 1, j0 = Math.floor(sy / CELDA_Y) - 1, i1 = Math.floor((sx + an) / CELDA_X) + 1, j1 = Math.floor((sy + al) / CELDA_Y) + 1;
    const clave = nivel ? `${nivel},${cielo},${i0},${j0},${i1},${j1},${this.tanda}` : '';
    if (clave === this.claveCharcos) return;
    this.claveCharcos = clave;
    const hoja = this.hoja!;
    hoja.clear();
    this.charcos = [];
    if (!nivel) return;
    let falta = false;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const suerte = azar(i, j, 77);
      // Cada charco aparece a su hora y crece; al secarse se achica en el orden inverso.
      const desde = azar(i, j, 78) * 0.55;
      if (nivel <= desde) continue;
      let tam = Math.min(TAMANOS_CHARCO - 1, Math.floor((nivel - desde) * 5));
      const x = i * CELDA_X + Math.floor(azar(i, j, 79) * 24) + (j & 1 ? CELDA_X >> 1 : 0), y = j * CELDA_Y + Math.floor(azar(i, j, 80) * 12);
      // Varios puntos por celda: en un camino angosto, alguno cae adentro.
      let puesto: [number, number] | null = null;
      for (let n = 0; n < 4 && !puesto; n++) {
        const px = x + Math.floor(azar(i + n * 131, j, 81) * 20) - 10, py = y + Math.floor(azar(i, j + n * 131, 82) * 14) - 7;
        const medio = this.clase(px, py);
        if (medio < 0) { falta = true; break; }
        // Solo en tierra y calles; en el empedrado, menos.
        if (medio !== TIERRA_S && !(medio === PIEDRA_S && suerte < 0.16)) continue;
        if (medio === TIERRA_S && suerte > 0.46) break;
        // Si no entra el grande, el que entre.
        for (let t = tam; t >= 0; t--) {
          if (this.cabe(px, py, AN_CHARCO[t]!, AL_CHARCO[t]!)) { puesto = [px, py]; tam = t; break; }
        }
      }
      if (!puesto) continue;
      const [px, py] = puesto, w = AN_CHARCO[tam]!, h = AL_CHARCO[tam]!;
      hoja.create(px - (w >> 1), py - (h >> 1), `c${(Math.floor(suerte * 997) % CHARCOS) * TAMANOS_CHARCO + tam}`).setTint(cielo);
      this.charcos.push({ x: px, y: py, an: w, al: h });
    }
    if (falta) this.claveCharcos = '';
  }

  private cabe(x: number, y: number, w: number, h: number): boolean {
    for (const [dx, dy] of [[-0.36, 0], [0.36, 0], [0, -0.34], [0, 0.34]]) {
      const c = this.clase(x + dx! * w, y + dy! * h);
      if (c !== TIERRA_S && c !== PIEDRA_S) return false;
    }
    return true;
  }

  private blanquear(blanco: number, sx: number, sy: number, an: number, al: number): void {
    const quiere = new Set<string>();
    if (blanco > 0.02) {
      let cupo = this.blancos.size ? 1 : 4;
      for (let cy = Math.floor(sy / TROZO); cy <= Math.floor((sy + al) / TROZO); cy++) for (let cx = Math.floor(sx / TROZO); cx <= Math.floor((sx + an) / TROZO); cx++) {
        const k = `${cx},${cy}`;
        quiere.add(k);
        let img = this.blancos.get(k);
        if (!img && cupo > 0) {
          const c = this.clases.get(k) ?? this.leer(cx, cy);
          if (!c) continue;
          cupo--;
          textura(this.escena, `escarcha-${k}`, escarcha(c, TROZO, cx * TROZO, cy * TROZO));
          img = this.escena.add.image(cx * TROZO, cy * TROZO, `escarcha-${k}`).setOrigin(0).setDepth(BAJO_TODO + 0.6);
          this.blancos.set(k, img);
        }
        img?.setAlpha(blanco);
      }
    }
    for (const [k, img] of this.blancos) if (!quiere.has(k)) { img.destroy(); this.escena.textures.remove(`escarcha-${k}`); this.blancos.delete(k); }
  }

  private soltar(): void {
    for (const [k, img] of this.blancos) { img.destroy(); this.escena.textures.remove(`escarcha-${k}`); }
    this.blancos.clear();
    this.clases.clear();
  }
}

/** Junta dibujos en una sola textura, en una grilla. */
export function apilar(dibujos: readonly Lienzo[], columnas: number): { canvas: Lienzo; marcos: { x: number; y: number; an: number; al: number }[] } {
  const an = Math.max(...dibujos.map((d) => d.an)), al = Math.max(...dibujos.map((d) => d.al));
  const canvas = new Lienzo((an + 1) * columnas, (al + 1) * Math.ceil(dibujos.length / columnas));
  const marcos = dibujos.map((d, i) => {
    const x = (i % columnas) * (an + 1), y = Math.floor(i / columnas) * (al + 1);
    canvas.pegar(d, x, y);
    return { x, y, an: d.an, al: d.al };
  });
  return { canvas, marcos };
}
