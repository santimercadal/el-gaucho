import motor from 'motor-phaser';
import { Lienzo, azar } from '../arte/lienzo.ts';
import { P, PELOS, PIELES, TELAS, type Tono } from '../arte/paleta.ts';
import {
  ASPECTO_INICIAL, BARBAS, CUADRO_AL, CUADRO_AN, DISENOS, LIMITES, PEINADOS, PIES, PRENDAS, SOMBREROS, VISTAS, type Aspecto,
} from '../arte/personaje.ts';
import { conectarTeclado, type Accion } from '../plataforma/entrada.ts';
import { AN_MINIMO, medirPantalla } from '../plataforma/pantalla.ts';
import { guardarPartida } from '../plataforma/partida.ts';
import { LARGO_NOMBRE, NOMBRE_INICIAL, limpiarNombre } from '../sim/guardado.ts';
import { crearMundo, heredar } from '../sim/mundo.ts';
import type { Mundo } from '../sim/tipos.ts';
import { PERSONAJE, SOMBRA_AL, SOMBRA_AN, SOMBRITA, caja, centradoY, rgb, texto, textura, texturaPersonaje } from './dibujo.ts';

type Campo = keyof Aspecto;
type Opcion = { campo: Campo; rotulo: (a: Aspecto) => string; nombres?: string[]; tonos?: Tono[]; aplica?: (a: Aspecto) => boolean };
const fijo = (s: string) => () => s;

const GRUPOS: { titulo: string; opciones: Opcion[] }[] = [
  { titulo: 'Cara', opciones: [
    { campo: 'piel', rotulo: fijo('Piel'), tonos: PIELES },
    { campo: 'peinado', rotulo: fijo('Peinado'), nombres: PEINADOS },
    { campo: 'pelo', rotulo: fijo('Pelo'), tonos: PELOS },
    { campo: 'barba', rotulo: fijo('Barba'), nombres: BARBAS },
  ] },
  { titulo: 'Cabeza', opciones: [
    { campo: 'sombrero', rotulo: fijo('Sombrero'), nombres: SOMBREROS },
    { campo: 'colorSombrero', rotulo: fijo('Color'), tonos: TELAS, aplica: (a) => a.sombrero !== 0 },
  ] },
  { titulo: 'Ropa', opciones: [
    { campo: 'prenda', rotulo: fijo('Prenda'), nombres: PRENDAS },
    { campo: 'diseno', rotulo: fijo('Diseño'), nombres: DISENOS, aplica: (a) => a.prenda === 0 },
    { campo: 'tela', rotulo: fijo('Color'), tonos: TELAS },
    // En el chaleco, el segundo color es el del chaleco mismo.
    { campo: 'guarda', rotulo: (a) => (a.prenda === 2 ? 'Chaleco' : 'Guarda'), tonos: TELAS, aplica: (a) => a.prenda === 2 || (a.prenda === 0 && a.diseno !== 0) },
    { campo: 'panuelo', rotulo: fijo('Pañuelo'), tonos: TELAS },
    { campo: 'chiripa', rotulo: (a) => (a.prenda === 3 ? 'Pollera' : 'Chiripá'), tonos: TELAS },
  ] },
];

/** Las vistas al girar; la cuarta es el costado espejado. */
const GIROS = [{ vista: 0, espejo: false }, { vista: 1, espejo: false }, { vista: 2, espejo: false }, { vista: 1, espejo: true }];
const PASOS = [1, 0, 2, 0];
const FONDO = 'fondo-creador';

type Zona = { x: number; y: number; an: number; al: number; foco: string; accion: () => void };

/** Lo que se está armando; recién al salir al campo pasa a ser una partida. */
type Borrador = { nombre: string; aspecto: Aspecto };

export class Creador extends motor.Scene {
  private partida!: Borrador;
  private giro = 0;
  private grupo = 0;
  private foco = 'f:piel';
  private conTeclas = false;
  private tiempo = 0;
  private piezas: Phaser.GameObjects.GameObject[] = [];
  private zonas: Zona[] = [];
  private orden: string[] = [];
  private muneco!: Phaser.GameObjects.Image;
  private entradaNombre!: HTMLInputElement;
  private cursorNombre: Phaser.GameObjects.Graphics | null = null;

  constructor() {
    super('creador');
  }

  create(): void {
    const previo = this.registry.get('borrador') as Borrador | undefined;
    this.partida = previo ?? { nombre: NOMBRE_INICIAL, aspecto: { ...ASPECTO_INICIAL } };
    this.registry.set('borrador', this.partida);
    this.piezas = [];
    this.tiempo = 0;
    texturaPersonaje(this, this.partida.aspecto);
    this.crearCampoNombre();
    const teclado = conectarTeclado((a) => this.tecla(a));
    const redibujar = (): void => this.dibujar();
    this.scale.on('resize', redibujar);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.conTeclas = false;
      this.entradaNombre.blur();
      const z = this.zonas.find((q) => p.x >= q.x && p.x < q.x + q.an && p.y >= q.y && p.y < q.y + q.al);
      if (!z) return this.dibujar();
      this.foco = z.foco;
      z.accion();
    });
    this.events.once('shutdown', () => {
      teclado.cerrar();
      this.scale.off('resize', redibujar);
      this.input.off('pointerdown');
      this.entradaNombre.remove();
    });
    this.dibujar();
  }

  update(_: number, delta: number): void {
    this.tiempo += Math.min(delta, 100);
    const g = GIROS[this.giro]!;
    this.muneco.setFrame(`${VISTAS[g.vista]}-${PASOS[Math.floor(this.tiempo / 170) % PASOS.length]}`);
    this.cursorNombre?.setVisible(Math.floor(this.tiempo / 500) % 2 === 0);
  }

  // ---------- Acciones ----------

  private cambiar(o: Opcion, paso: number): void {
    const a = this.partida.aspecto;
    if (o.aplica && !o.aplica(a)) return;
    a[o.campo] = (a[o.campo] + paso + LIMITES[o.campo]) % LIMITES[o.campo];
    this.actualizar();
  }

  private alAzar(): void {
    for (const k of Object.keys(LIMITES) as Campo[]) this.partida.aspecto[k] = Math.floor(Math.random() * LIMITES[k]);
    this.actualizar();
  }

  private actualizar(): void {
    texturaPersonaje(this, this.partida.aspecto);
    this.dibujar();
  }

  private girar(paso: number): void {
    this.giro = (this.giro + paso + GIROS.length) % GIROS.length;
    this.dibujar();
  }

  private pestana(paso: number): void {
    this.grupo = (this.grupo + paso + GRUPOS.length) % GRUPOS.length;
    this.dibujar();
  }

  private salir(): void {
    this.entradaNombre.blur();
    const nombre = limpiarNombre(this.partida.nombre) || NOMBRE_INICIAL;
    const { aspecto } = this.partida;
    let mundo = this.registry.get('mundo') as Mundo | null;
    if (mundo && this.registry.get('modo') === 'heredar') heredar(mundo, nombre, aspecto);
    else mundo = crearMundo((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0, nombre, aspecto);
    this.registry.set('mundo', mundo);
    this.registry.set('modo', 'nueva');
    this.registry.remove('borrador');
    guardarPartida(mundo);
    this.scene.start('campo');
  }

  private tecla(accion: Accion): void {
    this.conTeclas = true;
    if (accion === 'volver') {
      // Solo se vuelve atrás si todavía no se tocó la partida anterior.
      if (this.registry.get('modo') !== 'heredar') this.scene.start('inicio');
      return;
    }
    if (accion !== 'arriba' && accion !== 'abajo' && accion !== 'izquierda' && accion !== 'derecha' && accion !== 'confirmar' && accion !== 'siguiente') return;
    if (accion === 'siguiente') {
      this.foco = this.orden[(this.orden.indexOf(this.foco) + 1) % this.orden.length]!;
      this.dibujar();
      return;
    }
    if (accion === 'arriba' || accion === 'abajo') {
      const i = this.orden.indexOf(this.foco);
      this.foco = this.orden[(i + (accion === 'arriba' ? -1 : 1) + this.orden.length) % this.orden.length]!;
      this.dibujar();
      return;
    }
    const paso = accion === 'izquierda' ? -1 : 1;
    const confirma = accion === 'confirmar';
    if (this.foco === 'girar') this.girar(paso);
    else if (this.foco === 'pestana') this.pestana(paso);
    else if (this.foco === 'nombre') {
      if (confirma) this.entradaNombre.focus();
    } else if (this.foco === 'azar' || this.foco === 'salir') {
      if (confirma) {
        if (this.foco === 'azar') this.alAzar();
        else this.salir();
      } else {
        this.foco = this.foco === 'azar' ? 'salir' : 'azar';
        this.dibujar();
      }
    } else {
      const o = GRUPOS.flatMap((g) => g.opciones).find((q) => `f:${q.campo}` === this.foco);
      if (o) this.cambiar(o, paso);
    }
  }

  // ---------- Nombre ----------

  private crearCampoNombre(): void {
    const campo = document.createElement('input');
    campo.type = 'text';
    campo.className = 'campo-nombre';
    campo.maxLength = LARGO_NOMBRE;
    campo.autocomplete = 'off';
    campo.spellcheck = false;
    campo.setAttribute('autocapitalize', 'words');
    campo.setAttribute('enterkeyhint', 'done');
    campo.setAttribute('aria-label', 'Nombre del personaje');
    campo.value = this.partida.nombre;
    campo.addEventListener('focus', () => {
      this.foco = 'nombre';
      campo.setSelectionRange(campo.value.length, campo.value.length);
      this.dibujar();
    });
    campo.addEventListener('input', (e) => {
      if ((e as InputEvent).isComposing) return;
      // Se limpia mientras se escribe, pero sin comerse el espacio entre dos palabras.
      const espacio = /\s$/.test(campo.value) ? ' ' : '';
      const limpio = limpiarNombre(campo.value);
      const vivo = (limpio ? limpio + espacio : '').slice(0, LARGO_NOMBRE);
      if (campo.value !== vivo) campo.value = vivo;
      this.partida.nombre = vivo;
      this.dibujar();
    });
    campo.addEventListener('blur', () => {
      this.partida.nombre = limpiarNombre(campo.value) || NOMBRE_INICIAL;
      campo.value = this.partida.nombre;
      // Puede llegar mientras la escena se está cerrando.
      if (this.scene.isActive()) this.dibujar();
    });
    campo.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      campo.blur();
    });
    this.game.canvas.parentElement!.append(campo);
    this.entradaNombre = campo;
  }

  private ubicarCampoNombre(x: number, y: number, an: number, al: number): void {
    const lienzo = this.game.canvas;
    const z = medirPantalla(lienzo.parentElement!).zoom / (window.devicePixelRatio || 1);
    const s = this.entradaNombre.style;
    s.left = `${lienzo.offsetLeft + x * z}px`;
    s.top = `${lienzo.offsetTop + y * z}px`;
    s.width = `${an * z}px`;
    s.height = `${al * z}px`;
  }

  // ---------- Dibujo ----------

  private poner<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.piezas.push(o);
    return o;
  }

  private escribir(x: number, y: number, s: string, color: number): Phaser.GameObjects.BitmapText {
    return this.poner(texto(this, x, y, s, color));
  }

  private centrar(x: number, y: number, an: number, al: number, s: string, color: number): void {
    const t = this.escribir(x, centradoY(y, al), s, color);
    t.x = x + Math.floor((an - t.width) / 2);
  }

  private boton(g: Phaser.GameObjects.Graphics, z: Zona, rotulo: string, fondo: number = P.madera, brillo: number = P.maderaLuz): void {
    const enfocado = this.conTeclas && this.foco === z.foco;
    caja(g, z.x, z.y, z.an, z.al, fondo, enfocado ? P.fuegoBlanco : P.linea);
    g.fillStyle(rgb(brillo)).fillRect(z.x + 1, z.y + 1, z.an - 2, 1);
    this.centrar(z.x, z.y, z.an, z.al, rotulo, P.hueso);
    this.zonas.push(z);
  }

  private dibujar(): void {
    for (const p of this.piezas) p.destroy();
    this.piezas = [];
    this.zonas = [];
    this.orden = ['girar'];
    this.cursorNombre = null;
    const an = this.scale.width;
    const al = this.scale.height;
    // Parada solo si además sobra alto; si no, rinde más lado a lado.
    const vertical = al > an && (al >= 420 || an < AN_MINIMO);

    // Reparto: el personaje a la izquierda, o arriba en pantallas paradas.
    const izq = vertical ? an : Math.max(104, Math.min(200, Math.floor(an * 0.36)));
    const porAlto = Math.floor((vertical ? al * 0.28 : al - 34) / CUADRO_AL);
    const porAncho = Math.floor((izq - 8) / CUADRO_AN);
    const escala = Math.max(2, Math.min(vertical ? 8 : 6, porAncho, vertical ? Math.max(4, porAlto) : porAlto));
    const alVista = vertical ? CUADRO_AL * escala + 36 : al;
    this.dibujarVista(izq, alVista, escala);

    const px = vertical ? 0 : izq;
    const py = vertical ? alVista : 0;
    const pAn = an - px;
    const pAl = al - py;
    const g = this.poner(this.add.graphics());
    g.fillStyle(rgb(P.maderaHonda)).fillRect(px, py, pAn, pAl);
    g.fillStyle(rgb(P.linea)).fillRect(px, py, vertical ? pAn : 1, vertical ? 1 : pAl);
    g.fillStyle(rgb(P.maderaSombra)).fillRect(vertical ? px : px + 1, vertical ? py + 1 : py, vertical ? pAn : 1, vertical ? 1 : pAl);

    // Todo junto con títulos si entra; si no, una pestaña por grupo.
    const ancho = Math.min(pAn - 8, vertical ? 320 : 260);
    const x = px + Math.floor((pAn - ancho) / 2);
    const altoBoton = vertical ? 32 : 20;
    const altoNombre = vertical ? 28 : 18;
    const filas = GRUPOS.reduce((n, q) => n + q.opciones.length, 0);
    const mayor = Math.max(...GRUPOS.map((q) => q.opciones.length));
    // Las filas crecen hasta donde haya lugar: en el teléfono se tocan con el pulgar.
    const fijo = altoNombre + 4 + 4 + altoBoton;
    const fijoEntero = fijo + GRUPOS.length * 14;
    const entran = (ocupado: number, n: number): number => Math.floor((pAl - 8 - ocupado) / n);
    const entero = entran(fijoEntero, filas) >= (vertical ? 22 : 16);
    const fila = Math.max(16, Math.min(vertical ? 36 : 22, entero ? entran(fijoEntero, filas) : entran(fijo + 20, mayor)));
    const total = entero ? fijoEntero + filas * fila : fijo + 20 + mayor * fila;
    let y = py + Math.max(1, Math.floor((pAl - total) / 2));

    this.dibujarNombre(g, x, y, ancho, altoNombre);
    y += altoNombre + 4;

    if (!entero) {
      this.orden.push('pestana');
      const w = Math.floor(ancho / GRUPOS.length);
      GRUPOS.forEach((q, i) => {
        const z: Zona = { x: x + i * w, y, an: i === GRUPOS.length - 1 ? ancho - i * w : w, al: 18, foco: 'pestana', accion: () => { this.grupo = i; this.dibujar(); } };
        const elegido = i === this.grupo;
        caja(g, z.x, z.y, z.an, z.al, elegido ? P.madera : P.maderaHonda, elegido && this.conTeclas && this.foco === 'pestana' ? P.fuegoBlanco : P.maderaSombra);
        if (elegido) g.fillStyle(rgb(P.paja)).fillRect(z.x + 1, z.y + z.al - 3, z.an - 2, 2);
        this.centrar(z.x, z.y, z.an, z.al - 1, q.titulo, elegido ? P.hueso : P.calHonda);
        this.zonas.push(z);
      });
      y += 20;
    }

    const inicio = y;
    for (const q of entero ? GRUPOS : [GRUPOS[this.grupo]!]) {
      if (entero) {
        this.escribir(x + 2, centradoY(y, 14), q.titulo, P.pajaLuz);
        const desde = x + 46;
        g.fillStyle(rgb(P.pajaHonda)).fillRect(desde, y + 7, x + ancho - desde, 1);
        y += 14;
      }
      for (const o of q.opciones) {
        this.dibujarOpcion(g, o, x, y, ancho, fila);
        y += fila;
      }
    }
    if (!entero) y = inicio + mayor * fila; // los botones no saltan al cambiar de pestaña
    y += 4;

    const anAzar = Math.floor(ancho * 0.36);
    this.orden.push('azar', 'salir');
    this.boton(g, { x, y, an: anAzar, al: altoBoton, foco: 'azar', accion: () => this.alAzar() }, 'Al azar');
    this.boton(g, { x: x + anAzar + 4, y, an: ancho - anAzar - 4, al: altoBoton, foco: 'salir', accion: () => this.salir() }, 'Salir al campo', P.rojo, P.rosado);

    // Si el foco quedó en algo que ya no está (cambió la pestaña o la pantalla), se reubica.
    if (!this.orden.includes(this.foco)) this.foco = this.orden.includes('pestana') ? 'pestana' : 'salir';
  }

  private dibujarVista(an: number, al: number, escala: number): void {
    // Pasto en la misma escala que el personaje, para que los píxeles midan todos igual.
    const pasto = new Lienzo(Math.ceil(an / escala), Math.ceil(al / escala));
    pasto.rect(0, 0, pasto.an, pasto.al, P.pasto);
    for (let y = 0; y < pasto.al; y++)
      for (let x = 0; x < pasto.an; x++) {
        const s = azar(x, y, 5);
        if (s > 0.975) { pasto.punto(x, y, P.pastoSombra); pasto.punto(x + 1, y - 1, P.pastoSombra); }
        else if (s < 0.03) pasto.punto(x, y, P.pastoLuz);
      }
    textura(this, FONDO, pasto);
    this.poner(this.add.image(0, 0, FONDO).setOrigin(0).setScale(escala));

    const cx = Math.floor(an / 2);
    const arriba = Math.max(2, Math.floor((al - (CUADRO_AL * escala + 20)) / 2));
    const pie = arriba + PIES * escala;
    this.poner(this.add.image(cx - (SOMBRA_AN / 2) * escala, pie - Math.ceil(SOMBRA_AL / 2) * escala, SOMBRITA).setOrigin(0).setScale(escala));
    const g = GIROS[this.giro]!;
    this.muneco = this.poner(
      this.add.image(cx - (CUADRO_AN / 2) * escala, arriba, PERSONAJE, `${VISTAS[g.vista]}-0`).setOrigin(0).setScale(escala).setFlipX(g.espejo),
    );

    const botones = this.poner(this.add.graphics());
    const y = arriba + CUADRO_AL * escala + 1;
    const lado = Math.min(36, Math.floor(an / 2) - 6);
    this.boton(botones, { x: cx - lado - 3, y, an: lado, al: 18, foco: 'girar', accion: () => this.girar(-1) }, '←');
    this.boton(botones, { x: cx + 3, y, an: lado, al: 18, foco: 'girar', accion: () => this.girar(1) }, '→');
    // Tocar al personaje también lo gira.
    this.zonas.push({ x: 0, y: arriba, an, al: CUADRO_AL * escala, foco: 'girar', accion: () => this.girar(1) });
  }

  private dibujarNombre(g: Phaser.GameObjects.Graphics, x: number, y: number, an: number, al: number): void {
    this.orden.push('nombre');
    const escribiendo = document.activeElement === this.entradaNombre;
    const enfocado = escribiendo || (this.conTeclas && this.foco === 'nombre');
    caja(g, x, y, an, al, P.cal, enfocado ? P.fuego : P.linea);
    g.fillStyle(rgb(P.calSombra)).fillRect(x + 1, y + 1, an - 2, 1);
    this.escribir(x + 5, centradoY(y, al), 'Nombre', P.maderaSombra);
    const t = this.escribir(x + 52, centradoY(y, al), this.partida.nombre, P.linea);
    if (escribiendo) {
      this.cursorNombre = this.poner(this.add.graphics());
      this.cursorNombre.fillStyle(rgb(P.linea)).fillRect(t.x + (this.partida.nombre ? Math.ceil(t.width) + 1 : 0), y + 5, 1, al - 9);
    }
    this.ubicarCampoNombre(x, y, an, al);
  }

  private dibujarOpcion(g: Phaser.GameObjects.Graphics, o: Opcion, x: number, y: number, an: number, al: number): void {
    const a = this.partida.aspecto;
    const aplica = !o.aplica || o.aplica(a);
    const foco = `f:${o.campo}`;
    if (aplica) this.orden.push(foco);
    const enfocado = aplica && this.conTeclas && this.foco === foco;
    caja(g, x, y, an, al - 1, aplica ? P.maderaSombra : P.maderaHonda, enfocado ? P.fuegoBlanco : aplica ? P.maderaSombra : P.maderaHonda);
    this.escribir(x + 4, centradoY(y, al - 1), o.rotulo(a), aplica ? P.cal : P.piedraSombra);

    const flecha = Math.max(14, al - 1);
    const izq = x + 72;
    const der = x + an - flecha;
    for (const [fx, signo, paso] of [[izq, '←', -1], [der, '→', 1]] as const) {
      if (aplica) caja(g, fx, y, flecha, al - 1, P.madera, P.linea);
      this.centrar(fx, y, flecha, al - 1, signo, aplica ? P.hueso : P.piedraSombra);
      if (aplica) this.zonas.push({ x: fx, y, an: flecha, al, foco, accion: () => this.cambiar(o, paso) });
    }

    const tono = o.tonos?.[a[o.campo]];
    const nombre = tono?.nombre ?? o.nombres?.[a[o.campo]] ?? '';
    const t = this.escribir(0, centradoY(y, al - 1), aplica ? nombre : '-', aplica ? P.hueso : P.piedraSombra);
    const muestra = tono && aplica ? 12 : 0;
    const centro = izq + flecha;
    const desde = centro + Math.floor((der - centro - muestra - t.width) / 2);
    t.x = desde + muestra;
    if (muestra) caja(g, desde, y + Math.floor((al - 1 - 9) / 2), 9, 9, tono!.base, P.linea);
    // El resto de la fila avanza al valor siguiente.
    if (aplica) this.zonas.push({ x, y, an, al, foco, accion: () => this.cambiar(o, 1) });
  }
}
