/** Barras, reloj, carteles, cartel de acción y botones. Se redibuja solo lo que cambia. */
import { P } from '../arte/paleta.ts';
import { NECESIDAD } from '../sim/numeros.ts';
import { fecha } from '../sim/mundo.ts';
import { MESES } from '../sim/tiempo.ts';
import type { Mal, Mundo } from '../sim/tipos.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { caja, centradoY, medidor, rgb, texto } from './dibujo.ts';
import { colaNueva, correrCola, disponer, encolar, envolver, type Disposicion, type Medir, type Rect } from './logica.ts';

const PROFUNDIDAD = 1e6;
const BARRAS = [['salud', 'icono-salud', P.rojo], ['comida', 'icono-comida', P.paja], ['agua', 'icono-agua', P.aguaLuz], ['sueno', 'icono-sueno', P.florVioleta], ['calor', 'icono-calor', P.fuego]] as const;
const MALES: Record<Mal, string> = { veneno: 'Veneno', sangrado: 'Sangrás', empacho: 'Empacho', enfriado: 'Fiebre' };

export type Pie = { rotulo: string; activa: boolean; agachado: boolean };
type Cosa = Phaser.GameObjects.Graphics | Phaser.GameObjects.BitmapText | Phaser.GameObjects.Image;

export class Hud {
  disposicion!: Disposicion;
  /** El cartel de acción que está a la vista, para poder pulsarlo con el mouse. */
  cartelAccion: Rect | null = null;
  private escena: Phaser.Scene;
  private medir: Medir;
  private tactil = false;
  private cola = colaNueva();
  private habla: string | null = null;
  private barras: Phaser.GameObjects.Graphics;
  private iconos: Phaser.GameObjects.Image[];
  private males: Cosa[] = [];
  private reloj: Phaser.GameObjects.Graphics;
  private hora: Phaser.GameObjects.BitmapText;
  private cielo: Phaser.GameObjects.BitmapText;
  private carteles: Cosa[] = [];
  private accion: Cosa[] = [];
  private botones: Cosa[] = [];
  private claves = { barras: '', reloj: '', accion: '-', botones: '', males: '-' };
  private sucio = true;

  constructor(escena: Phaser.Scene) {
    this.escena = escena;
    this.medir = medidor(escena);
    this.barras = this.fijo(escena.add.graphics());
    this.reloj = this.fijo(escena.add.graphics());
    this.iconos = BARRAS.map(([, icono]) => this.fijo(escena.add.image(0, 0, OBJETOS_ATLAS, icono).setOrigin(0), 1));
    this.hora = this.fijo(texto(escena, 0, 0, '', P.hueso), 1);
    this.cielo = this.fijo(texto(escena, 0, 0, '', P.aguaLuz), 1);
  }

  private fijo<T extends Cosa>(o: T, encima = 0): T {
    o.setScrollFactor(0).setDepth(PROFUNDIDAD + encima);
    return o;
  }

  acomodar(css: number, tactil: boolean): void {
    this.tactil = tactil;
    this.disposicion = disponer(this.escena.scale.width, this.escena.scale.height, css, tactil);
    this.claves = { barras: '', reloj: '', accion: '-', botones: '', males: '-' };
    this.sucio = true;
  }

  cartel(s: string): void {
    encolar(this.cola, s);
  }

  /** Lo que alguien dice en el mundo, abajo, mientras el juego sigue. */
  decir(s: string | null): void {
    if (s === this.habla) return;
    this.habla = s;
    this.sucio = true;
  }

  actualizar(m: Mundo, ms: number, pie: Pie, reducido: boolean): void {
    if (correrCola(this.cola, ms)) this.sucio = true;
    this.pintarBarras(m, reducido);
    this.pintarReloj(m);
    this.pintarAccion(pie);
    this.pintarBotones(pie);
    if (this.sucio) this.pintarCarteles();
  }

  private pintarBarras(m: Mundo, reducido: boolean): void {
    const c = m.jugador.cuerpo;
    // El marco de lo que está mal late despacio (una vez por segundo).
    const late = reducido ? 0 : Math.floor(this.escena.time.now / 500) % 2;
    const clave = BARRAS.map(([k]) => Math.ceil(c[k] / 2) + (c[k] < NECESIDAD.aviso ? late * 100 : 0)).join();
    if (clave !== this.claves.barras) {
      this.claves.barras = clave;
      const g = this.barras.clear();
      const { x, y } = this.disposicion.barras;
      BARRAS.forEach(([k, , color], i) => {
        const v = c[k];
        const mal = v < NECESIDAD.aviso;
        const fila = y + i * 11;
        // Lo que baja se alarga y cambia de marco: se nota sin mirar el color.
        const an = mal ? 54 : v < 50 ? 47 : 40;
        g.fillStyle(rgb(P.linea), 0.75).fillRect(x, fila - 1, 11, 11);
        this.iconos[i]!.setPosition(x + 1, fila);
        caja(g, x + 12, fila + 1, an, 7, P.maderaHonda, mal ? (late ? P.rojo : P.fuegoBlanco) : P.linea);
        g.fillStyle(rgb(mal ? P.rojo : color)).fillRect(x + 13, fila + 2, Math.max(v > 0 ? 1 : 0, Math.round(((an - 2) * v) / 100)), 5);
        if (mal) g.fillStyle(rgb(P.hueso)).fillRect(x + 13, fila + 2, 1, 5);
      });
    }

    const males = Object.keys(m.jugador.males).join() + (m.buscado > 0 ? `|${Math.ceil(m.buscado / 20)}` : '');
    if (males === this.claves.males) return;
    this.claves.males = males;
    for (const o of this.males) o.destroy();
    this.males = [];
    let y = this.disposicion.barras.y + BARRAS.length * 11 + 2;
    for (const mal of Object.keys(m.jugador.males) as Mal[]) {
      const g = this.fijo(this.escena.add.graphics());
      caja(g, 3, y, Math.ceil(this.medir(MALES[mal])) + 18, 13, P.rojoSombra, P.linea);
      this.males.push(g,
        this.fijo(this.escena.add.image(5, y + 2, OBJETOS_ATLAS, `icono-${mal}`).setOrigin(0), 1),
        this.fijo(texto(this.escena, 17, centradoY(y, 13), MALES[mal], P.hueso), 1));
      y += 14;
    }
    if (m.buscado > 0) {
      const { reloj } = this.disposicion;
      const ry = reloj.y + reloj.al + 2;
      const g = this.fijo(this.escena.add.graphics());
      const an = 92;
      const rx = reloj.x + reloj.an - an;
      caja(g, rx, ry, an, 13, P.rojoSombra, P.linea);
      const nivel = Math.ceil(m.buscado / 20);
      for (let i = 0; i < 5; i++) caja(g, rx + an - 32 + i * 6, ry + 3, 5, 7, i < nivel ? P.flor : P.maderaHonda, P.linea);
      this.males.push(g, this.fijo(texto(this.escena, rx + 4, centradoY(ry, 13), 'Te buscan', P.hueso), 1));
    }
  }

  private pintarReloj(m: Mundo): void {
    const f = fecha(m);
    const cielo = m.clima === 'despejado' ? '' : m.clima === 'nublado' ? 'Nublado' : m.clima === 'lluvia' ? 'Llueve' : 'Tormenta';
    // Los minutos van de diez en diez: a este paso el reloj no necesita más.
    const hora = `${f.hora}:${String(f.minuto - (f.minuto % 10)).padStart(2, '0')} · ${MESES[f.mes]} ${f.anio}`;
    if (hora + cielo === this.claves.reloj) return;
    this.claves.reloj = hora + cielo;
    const { reloj } = this.disposicion;
    const an = Math.ceil(this.medir(hora)) + 10;
    const x = reloj.x + reloj.an - an;
    const g = this.reloj.clear();
    caja(g, x, reloj.y, an, reloj.al, P.maderaHonda, P.paja);
    this.hora.setText(hora).setPosition(x + 5, centradoY(reloj.y, reloj.al));
    // Debajo de "Te buscan", que va pegado al reloj.
    const anCielo = Math.ceil(this.medir(cielo)) + 8;
    const cx = reloj.x + reloj.an - anCielo;
    const cy = reloj.y + reloj.al + 16;
    if (cielo) caja(g, cx, cy, anCielo, 13, P.maderaHonda, P.linea);
    this.cielo.setText(cielo).setPosition(cx + 4, centradoY(cy, 13));
  }

  private pintarAccion(pie: Pie): void {
    if (pie.rotulo === this.claves.accion) return;
    this.claves.accion = pie.rotulo;
    for (const o of this.accion) o.destroy();
    this.accion = [];
    this.cartelAccion = null;
    this.sucio = true;
    if (!pie.rotulo) return;
    const zona = this.disposicion.accion;
    const prefijo = 22;
    const renglones = envolver(pie.rotulo, zona.an - prefijo - 10, this.medir);
    const an = Math.min(zona.an, Math.ceil(Math.max(...renglones.map(this.medir))) + prefijo + 10);
    const al = Math.max(22, renglones.length * 11 + 8);
    const x = zona.x + Math.floor((zona.an - an) / 2);
    const y = zona.y + zona.al - al;
    this.cartelAccion = { x, y, an, al };
    const g = this.fijo(this.escena.add.graphics());
    caja(g, x, y, an, al, P.maderaHonda, P.paja);
    this.accion.push(g);
    const medio = y + Math.floor(al / 2);
    if (this.tactil) this.accion.push(this.fijo(this.escena.add.image(x + 5, medio - 8, OBJETOS_ATLAS, 'icono-mano').setOrigin(0), 1));
    else {
      caja(g, x + 6, medio - 7, 14, 14, P.cal, P.linea);
      this.accion.push(this.fijo(texto(this.escena, x + 10, centradoY(medio - 7, 14), 'E', P.linea), 1));
    }
    renglones.forEach((r, i) => this.accion.push(this.fijo(texto(this.escena, x + prefijo + 4, centradoY(y, al) - (renglones.length - 1) * 5 + i * 11, r, P.hueso), 1)));
  }

  private pintarBotones(pie: Pie): void {
    const clave = `${pie.activa},${pie.agachado}`;
    if (clave === this.claves.botones) return;
    this.claves.botones = clave;
    for (const o of this.botones) o.destroy();
    const { botones } = this.disposicion;
    const g = this.fijo(this.escena.add.graphics());
    this.botones = [g];
    const lista = [[botones.accion, 'icono-mano', 'E', pie.activa], [botones.agacharse, 'icono-agachado', 'Q', pie.agachado], [botones.bolsa, 'icono-bolsa', 'B', false]] as const;
    for (const [r, icono, tecla, prendido] of lista) {
      g.fillStyle(rgb(P.linea), 0.85).fillRect(r.x + 1, r.y, r.an - 2, r.al).fillRect(r.x, r.y + 1, r.an, r.al - 2);
      g.fillStyle(rgb(prendido ? P.pajaSombra : P.madera)).fillRect(r.x + 2, r.y + 2, r.an - 4, r.al - 4);
      g.fillStyle(rgb(prendido ? P.pajaLuz : P.maderaLuz)).fillRect(r.x + 2, r.y + 2, r.an - 4, 1);
      this.botones.push(this.fijo(this.escena.add.image(r.x + Math.floor((r.an - 16) / 2), r.y + Math.floor((r.al - 16) / 2), OBJETOS_ATLAS, icono).setOrigin(0), 1));
      if (this.tactil) continue;
      // La tecla, en su propia chapita: suelta sobre el pasto claro no se lee.
      const medio = r.y + Math.floor(r.al / 2);
      caja(g, r.x - 12, medio - 6, 10, 13, P.maderaHonda, P.linea);
      this.botones.push(this.fijo(texto(this.escena, r.x - 10, centradoY(medio - 6, 13), tecla, P.hueso), 1));
    }
  }

  private pintarCarteles(): void {
    this.sucio = false;
    for (const o of this.carteles) o.destroy();
    this.carteles = [];
    const d = this.disposicion;
    const globo = (dicho: string, x: number, an: number, y: (al: number) => number, borde: number, color: number): number => {
      const renglones = envolver(dicho, an - 12, this.medir);
      const ancho = Math.ceil(Math.max(...renglones.map(this.medir))) + 12;
      const al = renglones.length * 11 + 8;
      const gx = x + Math.floor((an - ancho) / 2);
      const gy = y(al);
      const g = this.fijo(this.escena.add.graphics(), 2);
      caja(g, gx, gy, ancho, al, P.maderaHonda, borde);
      this.carteles.push(g);
      renglones.forEach((r, i) => this.carteles.push(this.fijo(texto(this.escena, gx + Math.floor((ancho - this.medir(r)) / 2), gy + 3 + i * 11, r, color), 3)));
      return al;
    };
    let y = d.carteles.y;
    for (const q of this.cola.visibles) y += globo(q.texto, d.carteles.x, d.carteles.an, () => y, P.paja, P.hueso) + 3;
    if (this.habla) {
      const piso = this.cartelAccion?.y ?? d.accion.y + d.accion.al;
      const an = Math.min(d.accion.an, 280);
      globo(this.habla, d.accion.x + Math.floor((d.accion.an - an) / 2), an, (al) => piso - al - 4, P.hojaLuz, P.pajaLuz);
    }
  }
}
