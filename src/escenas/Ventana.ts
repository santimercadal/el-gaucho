/** Dibuja un panel y lo maneja con teclado, mouse y dedo. No sabe nada del Mundo. */
import { P } from '../arte/paleta.ts';
import { conTeclas, renglon } from '../plataforma/ajustes.ts';
import type { Accion } from '../plataforma/entrada.ts';
import { sonar } from '../plataforma/sonido.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { Charla } from './Charla.ts';
import { bitMarca } from './elegir.ts';
import { caja, centradoVarios, centradoY, medidor, rgb, texto, tonoFondo, velo } from './dibujo.ts';
import { adentro, envolver, moverFoco, sinTecla, type Medir, type Rect, type Rumbo } from './logica.ts';
import type { Opcion, Panel } from './paneles.ts';
import { moverEnFicha } from './ventana-ficha.ts';
import { conDedo } from '../plataforma/tacto.ts';
import { enfocables, medirPanel, type Boton, type Medidas } from './ventana-medidas.ts';

const PROFUNDIDAD = 2e6;
const RUMBOS: Partial<Record<Accion, Rumbo>> = { arriba: 'arriba', abajo: 'abajo', izquierda: 'izquierda', derecha: 'derecha' };

/** El mismo panel, sin nombrar teclas ni mouse. */
const paraElDedo = (p: Panel): Panel => ({
  ...rotulados(p, sinTecla),
  parrafos: p.parrafos.map((q) => ({ ...q, texto: sinTecla(q.texto) })),
  ...(p.charla ? { charla: { ...rotulados(p, sinTecla).charla!, dicho: sinTecla(p.charla.dicho), avisos: p.charla.avisos.map((q) => ({ ...q, texto: sinTecla(q.texto) })) } } : {}),
});
/** Y con las teclas que cada uno se puso. */
const conLasSuyas = (p: Panel): Panel => rotulados(p, conTeclas);
/** El panel con cada rótulo de botón pasado por `f`. */
const rotulados = (p: Panel, f: (s: string) => string): Panel => {
  const r = (o: Opcion): Opcion => ({ ...o, rotulo: f(o.rotulo) });
  const c = p.charla;
  return { ...p, pie: p.pie.map(r), ...(c ? { charla: { ...c, acciones: c.acciones.map(r), respuestas: c.respuestas.map(r), salida: c.salida && r(c.salida) } } : {}) };
};

export class Ventana {
  private panel: Panel | null = null;
  private medidas: Medidas | null = null;
  private piezas: Phaser.GameObjects.GameObject[] = [];
  private foco = '';
  private pagina = 0;
  private medir: Medir;
  private escena: Phaser.Scene;
  private fila: () => number;
  /** La textura del retrato, si el panel lo pide. */
  retrato: string | null = null;
  /** La portada no oscurece lo que tiene detrás. */
  sinVelo = false;
  /** El botón que se está apretando: se dibuja hundido. */
  private hundido = '';
  private charla: Charla;

  constructor(escena: Phaser.Scene, fila: () => number) {
    this.escena = escena;
    this.fila = fila;
    this.medir = medidor(escena);
    this.charla = new Charla(escena);
  }

  /** Mientras se charla: quién habla y desde qué fila hacia abajo tapa el cuadro. */
  get hablando(): { pos: { x: number; y: number } | null; arriba: number; tapa: readonly Rect[] } | null {
    const h = this.panel?.charla, arriba = this.charla.arriba;
    return h && arriba !== null ? { pos: h.pos, arriba, tapa: this.charla.tapa } : null;
  }

  /** Un cuadro: en la charla el texto va apareciendo. */
  cuadro(ms: number): void {
    if (this.panel?.charla) this.charla.avanzar(ms);
  }

  /** Dónde quedó el renglón para escribir, si el panel tiene uno. */
  get campo(): { x: number; y: number; an: number; al: number } | null {
    return this.medidas?.campo ?? null;
  }

  /** Dónde quedó el panel. */
  get lugar(): { x: number; y: number; an: number; al: number } | null {
    return this.medidas?.caja ?? null;
  }

  get abierta(): boolean {
    return this.panel !== null;
  }

  /** `nuevo`: es otro panel, así que el foco y la página arrancan de cero. */
  mostrar(panel: Panel, nuevo = false): void {
    if (nuevo) { this.foco = ''; this.pagina = 0; this.hundido = ''; }
    this.panel = panel;
    this.dibujar();
  }

  cerrar(): void {
    this.panel = null;
    this.medidas = null;
    this.hundido = '';
    this.charla.cerrar();
    this.borrar();
  }

  /** Devuelve lo elegido: el id de una opción, 'cerrar' o null. */
  tecla(accion: Accion): string | null {
    const antes = this.foco;
    const elegido = this.conTecla(accion);
    if (elegido !== null && this.foco === antes) sonar('boton');
    else if (this.foco !== antes) sonar('foco');
    return elegido;
  }

  private conTecla(accion: Accion): string | null {
    if (!this.panel || !this.medidas) return null;
    if (accion === 'volver') return this.panel.cerrar ? 'cerrar' : null;
    if (accion === 'confirmar') {
      // Con el texto a medias, lo primero es mostrarlo entero.
      if (this.panel.charla && this.charla.completar()) return null;
      // En los casilleros, confirmar lo que ya está elegido pasa a sus botones.
      const primero = this.medidas.ficha && this.foco === this.panel.elegida && this.medidas.pie.find((b) => b.opcion?.enFicha && b.opcion.activo !== false);
      if (!primero) return this.activar(this.foco);
      this.foco = primero.id;
      this.dibujar();
      return null;
    }
    const cosas = enfocables(this.medidas);
    if (accion === 'siguiente') {
      const i = cosas.findIndex((c) => c.id === this.foco);
      this.foco = cosas[(i + 1) % cosas.length]?.id ?? '';
    } else {
      const rumbo = RUMBOS[accion];
      if (!rumbo) return null;
      if (this.medidas.ficha) {
        this.foco = moverEnFicha(this.medidas, this.foco, rumbo, this.panel.elegida);
        // Andar por los casilleros ya va mostrando cada cosa.
        if (this.foco !== this.panel.elegida && this.medidas.lista.some((b) => b.id === this.foco)) return this.foco;
        this.dibujar();
        return null;
      }
      const enLista = this.medidas.lista.some((b) => b.id === this.foco);
      const costado = rumbo === 'izquierda' || rumbo === 'derecha';
      // En la lista, los costados pasan de página. En la charla van en dos columnas: se pasa recién en el borde.
      const otro = this.panel.charla ? moverFoco(cosas, this.foco, rumbo) : this.foco;
      if (enLista && this.medidas.paginas > 1 && costado && otro === this.foco) this.hojear(rumbo === 'derecha' ? 1 : -1);
      else this.foco = moverFoco(cosas, this.foco, rumbo);
    }
    this.dibujar();
    return null;
  }

  pulsar(x: number, y: number): string | null {
    if (!this.medidas) return null;
    const b = enfocables(this.medidas).find((q) => adentro(q, x, y));
    const h = this.panel?.charla;
    // Un toque completa lo que se está diciendo y otro sigue, caiga donde caiga. Irse se puede siempre.
    if (h && b?.id !== 'cerrar' && b?.id !== 'chau') {
      if (this.charla.completar()) return null;
      if (!b) {
        const sigue = enfocables(this.medidas).find((q) => q.id === 'mas-texto' || q.id === 'seguir');
        if (!sigue) return null;
        this.foco = sigue.id;
        const elegido = this.activar(sigue.id);
        sonar('boton');
        return elegido;
      }
    }
    if (!b) return null;
    this.foco = b.id;
    const elegido = this.activar(b.id);
    sonar('boton');
    if (elegido === null) this.dibujar();
    return elegido;
  }

  /** El que tiene el foco. */
  get enfocado(): string {
    return this.foco;
  }

  /** Apretar sin elegir todavía: el botón se hunde. Con `soltar` en el mismo lugar se elige. */
  apretar(x: number, y: number): string | null {
    const b = this.medidas && enfocables(this.medidas).find((q) => adentro(q, x, y));
    if (!b) return null;
    this.foco = this.hundido = b.id;
    this.dibujar();
    return b.id;
  }

  soltar(x: number, y: number): string | null {
    const id = this.hundido;
    if (!id) return null;
    this.hundido = '';
    const elegido = this.pulsar(x, y);
    if (elegido === id) return elegido;
    this.dibujar();
    return null;
  }

  private activar(id: string): string | null {
    if (id === 'mas-texto') {
      this.charla.seguir();
      this.foco = '';
      this.dibujar();
      return null;
    }
    if (id === 'pag-' || id === 'pag+') {
      this.hojear(id === 'pag+' ? 1 : -1);
      this.foco = id;
      this.dibujar();
      return null;
    }
    return this.medidas && enfocables(this.medidas).some((c) => c.id === id) ? id : null;
  }

  private hojear(paso: number): void {
    const m = this.medidas!;
    this.pagina = (m.pagina + paso + m.paginas) % m.paginas;
    // En la charla, sin foco va a la primera de la hoja.
    this.foco = this.panel!.charla ? '' : this.panel!.lista[(this.pagina - m.aparte) * m.porPagina]?.id ?? 'pag+';
  }

  private borrar(): void {
    for (const p of this.piezas) p.destroy();
    this.piezas = [];
  }

  redibujar(): void {
    if (this.panel) this.dibujar();
  }

  private poner<T extends Phaser.GameObjects.Graphics | Phaser.GameObjects.BitmapText | Phaser.GameObjects.Image>(o: T): T {
    o.setScrollFactor(0).setDepth(PROFUNDIDAD + this.piezas.length);
    this.piezas.push(o);
    return o;
  }

  private escribir(x: number, y: number, s: string, color: number): Phaser.GameObjects.BitmapText {
    return this.poner(texto(this.escena, x, y, s, color));
  }

  private dibujar(): void {
    const panel = conDedo() ? paraElDedo(this.panel!) : conLasSuyas(this.panel!);
    this.borrar();
    const { width: an, height: al } = this.escena.scale;
    if (panel.charla) { this.charlar(panel, an, al); return; }
    this.charla.cerrar();
    const m = medirPanel(panel, an, al, this.fila(), this.medir, this.pagina);
    this.medidas = m;
    this.pagina = m.pagina;

    // El foco se conserva si sigue estando; si no, va a lo elegido o a lo primero.
    const cosas = enfocables(m);
    if (!cosas.some((c) => c.id === this.foco)) {
      const elegida = cosas.find((c) => c.id === panel.elegida);
      this.foco = (elegida ?? cosas[0])?.id ?? '';
    }

    const fondo = this.poner(this.escena.add.graphics());
    if (!this.sinVelo) fondo.fillStyle(rgb(P.linea), velo()).fillRect(0, 0, an, al);
    caja(fondo, m.caja.x - 1, m.caja.y - 1, m.caja.an + 2, m.caja.al + 2, P.paja, P.linea);
    fondo.fillStyle(rgb(tonoFondo(P.maderaHonda))).fillRect(m.caja.x + 1, m.caja.y + 1, m.caja.an - 2, m.caja.al - 2);
    fondo.fillStyle(rgb(P.pajaHonda)).fillRect(m.caja.x + 4, m.titulo.y + m.titulo.al, m.caja.an - 8, 1);
    this.escribir(m.titulo.x, centradoY(m.titulo.y, m.titulo.al), panel.titulo, P.pajaLuz);

    const colores: Record<string, number> = { tenue: P.calHonda, alerta: P.rosado, titulo: P.pajaLuz };
    const enFicha = (x: number): boolean => !!m.ficha && x >= m.ficha.caja.x;
    for (const r of m.renglones) if (!enFicha(r.x)) this.escribir(r.x, r.y - 1, r.texto, colores[r.tono ?? ''] ?? P.hueso);

    if (m.retrato && this.retrato) {
      const g = this.poner(this.escena.add.graphics());
      caja(g, m.retrato.x - 2, m.retrato.y - 2, m.retrato.an + 4, m.retrato.al + 4, P.pasto, P.pajaHonda);
      this.poner(this.escena.add.image(m.retrato.x, m.retrato.y, this.retrato).setOrigin(0).setScale(m.retrato.escala));
    }

    if (m.grilla.length) this.cuadricula(m.grilla, panel.grilla!);
    if (m.campo) {
      const c = m.campo;
      const g = this.poner(this.escena.add.graphics());
      caja(g, c.x, c.y, c.an, c.al, P.cal, P.fuego);
      const t = this.escribir(c.x + 5, centradoY(c.y, c.al), panel.campo!, P.linea);
      // La rayita de donde se escribe.
      const cursor = this.poner(this.escena.add.graphics());
      cursor.fillStyle(rgb(P.linea)).fillRect(t.x + (panel.campo ? Math.ceil(t.width) + 1 : 0), c.y + 5, 1, c.al - 9);
    }
    if (m.ficha) this.casilleros(m, panel);
    else for (const b of m.lista) this.opcion(b, panel.elegida === b.id);
    if (m.paginador) {
      const p = m.paginador;
      this.boton(p.antes, '←');
      this.boton(p.despues, '→');
      const t = this.escribir(0, centradoY(p.y, p.antes.al), p.texto, P.calHonda);
      t.x = Math.floor((p.antes.x + p.despues.x + p.despues.an - t.width) / 2);
    }
    for (const b of m.pie) this.boton(b, b.opcion!.rotulo);
    if (m.cerrar) {
      // Se toca en todo el rincón, pero se dibuja cuadrado y despegado del marco.
      const c = m.cerrar, lado = (c.al - 5) | 1;
      this.boton({ ...c, x: c.x + c.an - 2 - lado, y: c.y + 2, an: lado, al: lado }, '×');
    }
  }

  /** El cuadro de charla: abajo, sin velo, con el mundo a la vista. */
  private charlar(panel: Panel, an: number, al: number): void {
    const h = panel.charla!;
    const m = this.charla.medir(h, an, al, this.fila(), this.medir, this.pagina, panel.cerrar).base;
    this.medidas = m;
    this.pagina = m.pagina;
    const cosas = enfocables(m);
    if (!cosas.some((c) => c.id === this.foco)) this.foco = cosas[0]?.id ?? '';
    this.charla.dibujar({
      graficos: () => this.poner(this.escena.add.graphics()),
      texto: (x, y, s, color) => this.escribir(x, y, s, color),
      imagen: (x, y, clave) => this.poner(this.escena.add.image(x, y, clave).setOrigin(0)),
    });
    for (const b of m.lista) if (b.id === 'pag+') this.boton(b, b.opcion!.detalle ? `${b.opcion!.rotulo} ${b.opcion!.detalle}` : b.opcion!.rotulo);
      else this.opcion(b, false);
    for (const b of m.pie) this.boton(b, b.opcion!.rotulo);
    if (m.cerrar) this.boton(m.cerrar, '×');
  }

  /** La carga, los cuadritos con lo que se lleva y la ficha de lo elegido. */
  private casilleros(m: Medidas, panel: Panel): void {
    const f = m.ficha!;
    const atlas = this.escena.textures.get(OBJETOS_ATLAS);
    const g = this.poner(this.escena.add.graphics());
    if (f.carga && panel.carga) {
      const { parte, marca, texto: dice } = panel.carga;
      const t = this.escribir(f.carga.x, f.carga.y - 1, dice, parte > marca ? P.rosado : P.calHonda);
      const bx = f.carga.x + Math.ceil(t.width) + 6;
      const an = f.carga.x + f.carga.an - bx;
      caja(g, bx, f.carga.y + 2, an, 6, P.linea, P.linea);
      g.fillStyle(rgb(parte > marca ? P.rojo : P.paja)).fillRect(bx + 1, f.carga.y + 3, Math.round((an - 2) * parte), 4);
      g.fillStyle(rgb(P.hueso)).fillRect(bx + 1 + Math.round((an - 2) * marca), f.carga.y + 2, 1, 6);
    }
    for (const c of f.vacias) caja(g, c.x, c.y, c.an, c.al, P.maderaHonda, P.linea);
    caja(g, f.caja.x, f.caja.y, f.caja.an, f.caja.al, P.maderaSombra, P.linea);
    if (f.icono && panel.ficha?.icono && atlas.has(panel.ficha.icono)) this.poner(this.escena.add.image(f.icono.x, f.icono.y, OBJETOS_ATLAS, panel.ficha.icono).setOrigin(0).setScale(f.icono.por));
    for (const q of f.pide) {
      if (atlas.has(q.icono)) this.poner(this.escena.add.image(q.x, q.y, OBJETOS_ATLAS, q.icono).setOrigin(0).setAlpha(q.falta ? 0.45 : 1));
      this.escribir(q.x + 20, centradoY(q.y, 16), q.texto, q.falta ? P.rosado : P.hueso);
    }
    for (const b of m.lista) this.casillero(b, panel.elegida === b.id);
    for (const r of m.renglones) if (r.x >= f.caja.x) this.escribir(r.x, r.y - 1, r.texto, r.tono === 'titulo' ? P.pajaLuz : r.tono === 'alerta' ? P.rosado : r.tono === 'tenue' ? P.calHonda : P.hueso);
  }

  private casillero(b: Boton, elegida: boolean): void {
    const o = b.opcion!;
    const g = this.poner(this.escena.add.graphics());
    const enfocado = this.foco === b.id;
    caja(g, b.x, b.y, b.an, b.al, elegida ? P.maderaLuz : o.tenue ? P.maderaSombra : P.madera, enfocado ? P.fuegoBlanco : elegida ? P.paja : o.destacado ? P.rojo : P.linea);
    if (enfocado) g.fillStyle(rgb(P.fuegoBlanco)).fillRect(b.x + 1, b.y + 1, b.an - 2, 1).fillRect(b.x + 1, b.y + b.al - 2, b.an - 2, 1).fillRect(b.x + 1, b.y + 1, 1, b.al - 2).fillRect(b.x + b.an - 2, b.y + 1, 1, b.al - 2);
    if (o.icono && this.escena.textures.get(OBJETOS_ATLAS).has(o.icono))
      this.poner(this.escena.add.image(b.x + ((b.an - 16) >> 1), b.y + ((b.al - 16) >> 1) - (o.barra === undefined ? 0 : 1), OBJETOS_ATLAS, o.icono).setOrigin(0).setAlpha(o.tenue ? 0.45 : 1));
    if (o.barra !== undefined) {
      const l = this.poner(this.escena.add.graphics());
      l.fillStyle(rgb(P.linea)).fillRect(b.x + 3, b.y + b.al - 5, b.an - 6, 3);
      l.fillStyle(rgb(o.barra < 0.35 ? P.rojo : P.pastoLuz)).fillRect(b.x + 4, b.y + b.al - 4, Math.max(1, Math.round((b.an - 8) * Math.min(1, o.barra))), 1);
    }
    if (!o.esquina) return;
    const an = Math.ceil(this.medir(o.esquina));
    // Con un borde oscuro alrededor, el número se lee sobre cualquier dibujo.
    const x = b.x + b.an - an - 2, y = b.y + b.al - (o.barra === undefined ? 12 : 16);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) this.escribir(x + dx, y + dy, o.esquina, P.linea);
    this.escribir(x, y, o.esquina, P.fuegoBlanco);
  }

  /** Qué casilla de la marca hay ahí, para pintar arrastrando. */
  casilla(x: number, y: number): string | null {
    return this.medidas?.grilla.find((q) => adentro(q, x, y))?.id ?? null;
  }

  /** La marca sobre cuero, y al costado como se ve a tamaño real. */
  private cuadricula(casillas: Boton[], dibujo: number[]): void {
    const g = this.poner(this.escena.add.graphics());
    const lado = casillas[0]!.an;
    const { x, y } = casillas[0]!;
    caja(g, x - 2, y - 2, lado * 11 + 4, lado * 11 + 4, P.maderaLuz, P.linea);
    const muestra = x + lado * 11 + 8;
    caja(g, muestra - 3, y - 2, 17, 17, P.maderaLuz, P.linea);
    casillas.forEach((c, i) => {
      const cx = i % 11;
      const cy = Math.floor(i / 11);
      const marcada = bitMarca(dibujo, cx, cy);
      g.fillStyle(rgb(marcada ? P.linea : P.maderaLuz)).fillRect(c.x, c.y, lado, lado);
      g.fillStyle(rgb(P.madera)).fillRect(c.x + lado - 1, c.y, 1, lado).fillRect(c.x, c.y + lado - 1, lado, 1);
      if (marcada) g.fillStyle(rgb(P.linea)).fillRect(muestra + cx, y + 1 + cy, 1, 1);
    });
    const enfocada = casillas.find((c) => c.id === this.foco);
    if (!enfocada) return;
    const { x: fx, y: fy } = enfocada;
    g.fillStyle(rgb(P.fuegoBlanco)).fillRect(fx, fy, lado, 1).fillRect(fx, fy + lado - 1, lado, 1).fillRect(fx, fy, 1, lado).fillRect(fx + lado - 1, fy, 1, lado);
  }

  /** Lo que se aprieta baja un píxel. */
  private donde(b: Boton): Boton {
    return this.hundido === b.id ? { ...b, y: b.y + 1, al: b.al - 1 } : b;
  }

  private boton(quieto: Boton, rotulo: string): void {
    const b = this.donde(quieto);
    const g = this.poner(this.escena.add.graphics());
    const apagado = b.opcion?.activo === false;
    this.marco(g, b, apagado ? P.maderaHonda : b.opcion?.destacado ? P.rojo : P.madera);
    if (!apagado && this.hundido !== b.id) g.fillStyle(rgb(b.opcion?.destacado ? P.rosado : P.maderaLuz)).fillRect(b.x + 1, b.y + 1, b.an - 2, 1);
    const t = this.escribir(0, centradoY(b.y, b.al), rotulo, apagado ? P.piedraSombra : P.hueso);
    t.x = b.x + Math.floor((b.an - t.width) / 2);
  }

  /** Una opción de la lista: ícono, nombre y, a la derecha, el detalle. */
  private opcion(quieto: Boton, elegida: boolean): void {
    const b = this.donde(quieto);
    const o = b.opcion!;
    const g = this.poner(this.escena.add.graphics());
    const apagada = o.activo === false;
    this.marco(g, b, elegida ? P.madera : apagada ? P.maderaHonda : P.maderaSombra);
    // El marco del foco ocupa tres píxeles: lo de adentro empieza después.
    let x = b.x + 7;
    // Un ícono que el atlas no trae dibujaría el primer cuadro: mejor nada.
    if (o.icono && this.escena.textures.get(OBJETOS_ATLAS).has(o.icono)) {
      const img = this.poner(this.escena.add.image(0, 0, OBJETOS_ATLAS, o.icono).setOrigin(0).setAlpha(apagada ? 0.45 : 1));
      img.setPosition(b.x + 4 + Math.floor((16 - img.width) / 2), b.y + Math.floor((b.al - img.height) / 2));
      x = b.x + 24;
    }
    // Los escalones se dibujan en el lugar del detalle.
    const detalle = o.detalle && !o.escalones ? this.escribir(0, centradoY(b.y, b.al), o.detalle, apagada || o.tenue ? P.calHonda : P.calSombra) : null;
    if (detalle) detalle.x = b.x + b.an - Math.ceil(detalle.width) - 7;
    // La barra va pegada al detalle: cuánto se lleva andado.
    const ancho = o.barra === undefined ? 0 : Math.min(48, Math.floor(b.an / 5));
    const bx = (detalle ? detalle.x - 4 : b.x + b.an - 7) - ancho;
    if (ancho) {
      const by = b.y + Math.floor((b.al - 5) / 2);
      caja(g, bx, by, ancho, 5, P.maderaHonda, P.linea);
      g.fillStyle(rgb(P.pajaLuz)).fillRect(bx + 1, by + 1, Math.round((ancho - 2) * Math.min(1, o.barra!)), 3);
    }
    const gradas = o.escalones ? this.escalones(g, b, o.escalones) : 0;
    const todo = b.x + b.an - 6 - x;
    const libre = gradas ? gradas - 6 - x : ancho ? bx - 4 - x : detalle ? detalle.x - 6 - x : todo;
    const color = o.destacado ? P.rosado : o.tenue || apagada ? P.calHonda : P.hueso;
    // Una pregunta larga usa dos renglones si la fila alcanza; si no, se corta con puntos.
    const renglones = envolver(o.rotulo, libre, this.medir);
    const paso = renglon() - 1;
    const caben = Math.max(1, Math.floor((b.al - 1) / paso));
    // Un nombre y un detalle que no entran lado a lado van uno abajo del otro, sin partir palabras.
    const apretado = renglones.length > caben || o.rotulo.split(' ').some((w) => this.medir(w) > libre);
    if (apretado && detalle && !ancho && b.al >= 22 && this.medir(o.rotulo) <= todo && this.medir(o.detalle!) <= todo) {
      const y = centradoVarios(b.y, b.al, 2, paso);
      detalle.setPosition(x, y + paso);
      this.escribir(x, y, o.rotulo, color);
      return;
    }
    if (renglones.length > caben) {
      let ultimo = renglones.slice(caben - 1).join(' ');
      while (ultimo && this.medir(`${ultimo}…`) > libre) ultimo = ultimo.slice(0, -1);
      renglones.splice(caben - 1, renglones.length, `${ultimo.trimEnd()}…`);
    }
    const arriba = centradoVarios(b.y, b.al, renglones.length, paso);
    renglones.forEach((r, i) => this.escribir(x, arriba + i * paso, r, color));
  }

  /** Una escalerita: llenos los que van, huecos los que faltan. Devuelve dónde empieza. */
  private escalones(g: Phaser.GameObjects.Graphics, b: Boton, { van, de }: { van: number; de: number }): number {
    const x = b.x + b.an - 7 - (de * 7 - 2), base = b.y + Math.floor((b.al + 11) / 2);
    for (let i = 0; i < de; i++) {
      const alto = 4 + i + (i >> 1), px = x + i * 7;
      caja(g, px, base - alto, 5, alto, i < van ? P.pajaLuz : P.maderaHonda, P.linea);
    }
    return x;
  }

  private marco(g: Phaser.GameObjects.Graphics, b: Boton, fondo: number): void {
    const enfocado = this.foco === b.id;
    const apretado = this.hundido === b.id;
    caja(g, b.x, b.y, b.an, b.al, apretado ? P.maderaHonda : fondo, enfocado ? P.fuegoBlanco : P.linea);
    // El foco lleva marco doble: se ve también sin distinguir colores.
    if (enfocado) {
      g.fillStyle(rgb(P.fuegoBlanco));
      g.fillRect(b.x + 1, b.y + 1, 2, b.al - 2).fillRect(b.x + b.an - 3, b.y + 1, 2, b.al - 2);
    }
  }
}
