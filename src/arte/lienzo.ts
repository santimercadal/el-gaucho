/** Lienzo de píxeles puro: sirve igual en Node (generar PNG) y en el navegador. */
export const SOMBRA = 0x48000000;
export const TRANSPARENTE = 0;
export const c = (rgb: number): number => (0xff000000 | rgb) >>> 0;

export class Lienzo {
  readonly an: number;
  readonly al: number;
  readonly px: Uint32Array;
  constructor(an: number, al: number) {
    this.an = an;
    this.al = al;
    this.px = new Uint32Array(an * al);
  }
  leer(x: number, y: number): number {
    return x < 0 || y < 0 || x >= this.an || y >= this.al ? 0 : this.px[y * this.an + x]!;
  }
  punto(x: number, y: number, color: number): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.an && y < this.al) this.px[y * this.an + x] = color;
  }
  rect(x: number, y: number, an: number, al: number, color: number): void {
    for (let j = y; j < y + al; j++) for (let i = x; i < x + an; i++) this.punto(i, j, color);
  }
  /** Elipse inscripta en el rectángulo: queda simétrica con medidas pares e impares. */
  elipse(x: number, y: number, an: number, al: number, color: number): void {
    const rx = an / 2;
    const ry = al / 2;
    for (let j = 0; j < al; j++)
      for (let i = 0; i < an; i++) {
        const dx = (i + 0.5 - rx) / rx;
        const dy = (j + 0.5 - ry) / ry;
        if (dx * dx + dy * dy <= 1) this.punto(x + i, y + j, color);
      }
  }
  linea(x0: number, y0: number, x1: number, y1: number, color: number, grosor = 1): void {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= n; k++) {
      const x = Math.round(x0 + ((x1 - x0) * k) / n);
      const y = Math.round(y0 + ((y1 - y0) * k) / n);
      this.rect(x, y, grosor, 1, color);
    }
  }
  /** Contorno exterior de 1 px alrededor de todo lo opaco. */
  contorno(color: number): this {
    const marcas: number[] = [];
    for (let y = 0; y < this.al; y++)
      for (let x = 0; x < this.an; x++) {
        if (this.leer(x, y) >>> 24 === 255) continue;
        const v = [this.leer(x - 1, y), this.leer(x + 1, y), this.leer(x, y - 1), this.leer(x, y + 1)];
        if (v.some((q) => q >>> 24 === 255)) marcas.push(y * this.an + x);
      }
    for (const m of marcas) this.px[m] = color;
    return this;
  }
  pegar(otro: Lienzo, x: number, y: number, espejo = false): this {
    for (let j = 0; j < otro.al; j++)
      for (let i = 0; i < otro.an; i++) {
        const q = otro.px[j * otro.an + (espejo ? otro.an - 1 - i : i)]!;
        if (!q) continue;
        // La sombra oscurece lo que ya hay; si no hay nada, queda como sombra.
        const abajo = this.leer(x + i, y + j);
        this.punto(x + i, y + j, q === SOMBRA && abajo >>> 24 === 255 ? oscurecer(abajo) : q);
      }
    return this;
  }
  /** Mete una sombra ovalada por debajo de lo ya dibujado. */
  sombra(x: number, y: number, an: number, al: number): this {
    const s = new Lienzo(this.an, this.al);
    s.elipse(x, y, an, al, SOMBRA);
    for (let i = 0; i < this.px.length; i++) if (!this.px[i]) this.px[i] = s.px[i]!;
    return this;
  }
  ampliar(z: number): Lienzo {
    const r = new Lienzo(this.an * z, this.al * z);
    for (let y = 0; y < r.al; y++)
      for (let x = 0; x < r.an; x++) r.px[y * r.an + x] = this.leer(Math.floor(x / z), Math.floor(y / z));
    return r;
  }
}

export function oscurecer(q: number, f = 0.72): number {
  const r = Math.round(((q >>> 16) & 255) * f);
  const g = Math.round(((q >>> 8) & 255) * f);
  const b = Math.round((q & 255) * f);
  return c((r << 16) | (g << 8) | b);
}

/** Azar determinista: el mismo mundo sale siempre igual. */
export function azar(x: number, y: number, semilla = 0): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(semilla | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function ruido(x: number, y: number, escala: number, semilla = 0): number {
  const u = x / escala;
  const v = y / escala;
  const i = Math.floor(u);
  const j = Math.floor(v);
  const s = (t: number) => t * t * (3 - 2 * t);
  const a = s(u - i);
  const b = s(v - j);
  const m = (p: number, q: number, t: number) => p + (q - p) * t;
  return m(
    m(azar(i, j, semilla), azar(i + 1, j, semilla), a),
    m(azar(i, j + 1, semilla), azar(i + 1, j + 1, semilla), a),
    b,
  );
}
