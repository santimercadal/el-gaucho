/** El juego: lee el Mundo, le manda órdenes y pedidos, y muestra lo que pasa. */
import motor from 'motor-phaser';
import { Lienzo, SOMBRA } from '../arte/lienzo.ts';
import { P } from '../arte/paleta.ts';
import { Palanca, RADIO_PALANCA, conectarTeclado, type Accion } from '../plataforma/entrada.ts';
import { medirPantalla } from '../plataforma/pantalla.ts';
import { faltaAvisarGuardado, guardarPartida, movimientoReducido, pedirPermanencia, seguirPartida } from '../plataforma/partida.ts';
import { fraseGrito } from '../sim/charla.ts';
import { limpiarNombre, LARGO_NOMBRE } from '../sim/guardado.ts';
import { MUNDO_AL, MUNDO_AN, OBJETOS, PUESTOS, TROZO, type Punto } from '../sim/mapa.ts';
import { accionPosible, avanzar, pedir } from '../sim/mundo.ts';
import { DORMIR, LAZO, TALA, VENDIMIA, VINO } from '../sim/numeros.ts';
import { puedePlantar } from '../sim/obras.ts';
import { MINUTOS_POR_SEGUNDO } from '../sim/tiempo.ts';
import type { AccionPosible, Aviso, ClaseObra, Mundo, Orden, Pedido } from '../sim/tipos.ts';
import { Actores, SOBRE_NOCHE } from './Actores.ts';
import { Ambiente } from './Ambiente.ts';
import { TROZOS, claveSuelo } from './Carga.ts';
import { CampoTexto } from './campo-texto.ts';
import { Criaturas } from './Criaturas.ts';
import { caja, medidor, rgb, texto, textura, texturaFigura } from './dibujo.ts';
import { bitMarca, pintar, responder, type Respuesta } from './elegir.ts';
import { Hud } from './Hud.ts';
import { adentro, envolver } from './logica.ts';
import { ayudaDeSabina, figuraDe, herramienta, laObra, lugarColocar, obraCercana, personaAlAzar, rotuloAccion } from './mundo-vista.ts';
import { Paisaje } from './Paisaje.ts';
import { NOMBRE_ARTICULO, armar, type Estado } from './paneles.ts';
import { Ventana } from './Ventana.ts';

const QUIETO: Orden = { dir: { x: 0, y: 0 }, accion: false, agachado: false };
const CADA_GUARDADO = 10_000;
const RETRATO = 'retrato';
/** Segundos que Sabina deja cada frase de la primera ayuda. */
const FRASE = 6;

export class Campo extends motor.Scene {
  private mundo!: Mundo;
  private actores!: Actores;
  private paisaje!: Paisaje;
  private criaturas!: Criaturas;
  private sombras!: Phaser.GameObjects.Graphics;
  private escrito: CampoTexto | null = null;
  /** La obra que se está ubicando, antes de plantarla. */
  private colocando: ClaseObra | null = null;
  /** Arrastrando sobre la marca: si pinta o borra. */
  private pintando: boolean | null = null;
  private bautizo = false;
  private ambiente!: Ambiente;
  private hud!: Hud;
  private ventana!: Ventana;
  private teclado!: ReturnType<typeof conectarTeclado>;
  private palanca = new Palanca();
  private aro!: Phaser.GameObjects.Image;
  private perilla!: Phaser.GameObjects.Image;
  private lazo!: Phaser.GameObjects.Graphics;
  private medidores!: Phaser.GameObjects.Graphics;
  private grito!: { fondo: Phaser.GameObjects.Graphics; texto: Phaser.GameObjects.BitmapText; queda: number };
  private pausa: Phaser.GameObjects.GameObject[] = [];
  private estado: Estado | null = null;
  private enPausa = false;
  private agachadoFijo = false;
  private dedoAccion: number | null = null;
  private pulso = false;
  private apretaba = false;
  /** Después de un panel, el botón no vale hasta que se suelte. */
  private esperaSoltar = false;
  private reloj = 0;
  private desdeGuardado = 0;
  private desdePanel = 0;
  private muerto = 0;
  /** Milisegundos que el hacha se ve abajo después de pegar. */
  private hachazo = 0;
  private ronquido = 0;
  private tactil = false;
  private reducido = false;

  constructor() {
    super('campo');
  }

  create(): void {
    this.mundo = this.registry.get('mundo') as Mundo;
    this.palanca = new Palanca();
    this.estado = null;
    this.enPausa = false;
    this.pausa = [];
    this.colocando = null;
    this.pintando = null;
    this.bautizo = false;
    this.escrito = null;
    this.agachadoFijo = false;
    this.dedoAccion = null;
    this.pulso = false;
    this.apretaba = false;
    this.esperaSoltar = true;
    this.reloj = this.desdeGuardado = this.desdePanel = this.muerto = this.ronquido = 0;
    this.tactil = (this.registry.get('tactil') as boolean | undefined) ?? window.matchMedia('(pointer: coarse)').matches;
    this.reducido = movimientoReducido();
    seguirPartida(this.mundo);
    pedirPermanencia();
    this.cameras.main.setRoundPixels(true);

    for (const { cx, cy } of TROZOS) this.add.image(cx * TROZO, cy * TROZO, claveSuelo(cx, cy)).setOrigin(0).setDepth(-10);
    this.actores = new Actores(this, this.mundo);
    this.paisaje = new Paisaje(this, this.actores.fijas);
    this.criaturas = new Criaturas(this, this.mundo);
    // Lo que se avisa en el suelo: por encima del pasto y debajo de todo lo parado.
    this.sombras = this.add.graphics().setDepth(-5);
    this.ambiente = new Ambiente(this);
    this.hud = new Hud(this);
    this.ventana = new Ventana(this, () => (this.tactil ? Math.max(20, Math.ceil(40 / this.css())) : 20));
    this.lazo = this.add.graphics();
    this.medidores = this.add.graphics().setDepth(SOBRE_NOCHE + 1);
    this.grito = { fondo: this.add.graphics().setDepth(SOBRE_NOCHE + 2), texto: texto(this, 0, 0, '', P.linea).setDepth(SOBRE_NOCHE + 3), queda: 0 };
    this.crearPalanca();

    this.teclado = conectarTeclado((a) => this.tecla(a));
    this.input.addPointer(2);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.apoyar(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      this.palanca.arrastrar(p.id, p.x, p.y);
      if (p.isDown) this.repintar(p.x, p.y);
    });
    const soltar = (p: Phaser.Input.Pointer): void => {
      this.pintando = null;
      this.palanca.levantar(p.id);
      if (p.id === this.dedoAccion) this.dedoAccion = null;
    };
    this.input.on('pointerup', soltar);
    this.input.on('pointerupoutside', soltar);

    const pausar = (): void => this.pausar(true);
    const seguir = (): void => this.pausar(false);
    const verse = (): void => this.pausar(document.hidden);
    window.addEventListener('blur', pausar);
    window.addEventListener('focus', seguir);
    document.addEventListener('visibilitychange', verse);
    const acomodar = (): void => this.acomodar();
    this.scale.on('resize', acomodar);
    this.events.once('shutdown', () => {
      this.sacarCampo();
      guardarPartida(this.mundo);
      seguirPartida(null);
      this.teclado.cerrar();
      this.scale.off('resize', acomodar);
      window.removeEventListener('blur', pausar);
      window.removeEventListener('focus', seguir);
      document.removeEventListener('visibilitychange', verse);
      for (const e of ['pointerdown', 'pointermove', 'pointerup', 'pointerupoutside']) this.input.off(e);
    });
    this.acomodar();
    this.mostrarMundo(0, null, false);
    guardarPartida(this.mundo);
  }

  /** Cuántos píxeles CSS mide un píxel del juego. */
  private css(): number {
    return medirPantalla(this.game.canvas.parentElement!).zoom / (window.devicePixelRatio || 1);
  }

  private acomodar(): void {
    this.palanca.soltar();
    this.dedoAccion = null;
    this.hud.acomodar(this.css(), this.tactil);
    this.ventana.redibujar();
    this.ubicarCampo();
    if (this.enPausa) { this.enPausa = false; this.pausar(true); }
    this.enfocar();
    // Con un panel abierto el mundo no corre: la pantalla se rearma acá.
    if (this.estado || this.enPausa) this.mostrarMundo(0, null, false);
  }

  private pausar(si: boolean): void {
    if (si === this.enPausa) return;
    this.enPausa = si;
    for (const o of this.pausa) o.destroy();
    this.pausa = [];
    if (!si) return;
    this.teclado.soltar();
    this.palanca.soltar();
    this.dedoAccion = null;
    this.esperaSoltar = true;
    if (this.estado) return;
    const { width: an, height: al } = this.scale;
    const g = this.add.graphics().setScrollFactor(0).setDepth(3e6);
    g.fillStyle(rgb(P.linea), 0.6).fillRect(0, 0, an, al);
    const t = texto(this, 0, Math.floor(al / 2) - 6, 'En pausa', P.hueso).setScrollFactor(0).setDepth(3e6 + 1);
    t.x = Math.floor((an - t.width) / 2);
    caja(g, t.x - 8, t.y - 4, Math.ceil(t.width) + 16, 20, P.maderaHonda, P.paja);
    this.pausa = [g, t];
  }

  // ---------- Entrada ----------

  private tecla(a: Accion): void {
    if (this.enPausa) return this.pausar(false);
    if (this.estado) {
      if (a === 'bolsa' && (this.estado.tipo === 'bolsa' || this.estado.tipo === 'ropa')) return this.cerrar();
      if (a === 'construir' && this.estado.tipo === 'construir') return this.cerrar();
      if (a === 'construir' && this.estado.tipo === 'bolsa') return this.elegir('construir');
      if (a === 'obra') return this.estado.tipo === 'obra' ? this.cerrar() : undefined;
      const id = this.ventana.tecla(a);
      if (id) this.elegir(id);
      return;
    }
    if (a === 'volver') return this.colocando ? this.dejarDeColocar() : this.irAlMenu();
    if (a === 'confirmar') this.pulso = true;
    if (this.mundo.muerte) return;
    if (a === 'bolsa') this.abrirBolsa();
    if (a === 'construir') this.abrir({ tipo: 'construir', elegida: this.colocando ?? 'enramada' });
    const obra = a === 'obra' && !this.mundo.jugador.durmiendo ? obraCercana(this.mundo) : undefined;
    if (obra) this.abrir({ tipo: 'obra', obra: obra.id, vista: 'obra', mensaje: '' });
  }

  private apoyar(p: Phaser.Input.Pointer): void {
    if (this.enPausa) return this.pausar(false);
    if (p.wasTouch && !this.tactil) {
      this.tactil = true;
      this.registry.set('tactil', true);
      this.acomodar();
    }
    if (this.estado) {
      // Un instante de gracia: el mismo toque que abrió el panel no elige nada.
      const id = this.desdePanel > 200 ? this.ventana.pulsar(p.x, p.y) : null;
      if (!id) return;
      if (this.estado.tipo === 'marca' && id.startsWith('g:')) {
        const [, x, y] = id.split(':').map(Number);
        this.pintando = !bitMarca(this.estado.dibujo, x!, y!);
      }
      this.elegir(id);
      return;
    }
    if (this.mundo.muerte) return;
    const { botones } = this.hud.disposicion;
    const cartel = this.hud.cartelAccion;
    if (adentro(botones.accion, p.x, p.y) || (!p.wasTouch && cartel && adentro(cartel, p.x, p.y))) {
      this.dedoAccion = p.id;
      this.pulso = true;
    } else if (adentro(botones.agacharse, p.x, p.y)) this.agachadoFijo = !this.agachadoFijo;
    else if (adentro(botones.bolsa, p.x, p.y)) this.abrirBolsa();
    else this.palanca.apoyar(p.id, p.x, p.y, this.scale.width);
  }

  // ---------- Paneles ----------

  /** Al salir de la escena se guarda sola. */
  private irAlMenu(): void {
    this.estado = null;
    this.ventana.cerrar();
    this.scene.start('inicio');
  }

  private repintar(x: number, y: number): void {
    const e = this.estado;
    if (e?.tipo !== 'marca' || this.pintando === null) return;
    const id = this.ventana.casilla(x, y);
    if (!id) return;
    const [, cx, cy] = id.split(':').map(Number);
    if (bitMarca(e.dibujo, cx!, cy!) === this.pintando) return;
    this.estado = { ...e, dibujo: pintar(e.dibujo, cx!, cy!, this.pintando) };
    this.refrescar();
  }

  private dejarDeColocar(): void {
    this.colocando = null;
    this.paisaje.colocar(this.mundo.minuto, null);
  }

  private abrirBolsa(): void {
    this.abrir({ tipo: 'bolsa', elegido: 0, tirando: false, mensaje: '' });
  }

  private abrir(estado: Estado): void {
    if (this.colocando) this.dejarDeColocar();
    this.estado = estado;
    this.desdePanel = 0;
    this.palanca.soltar();
    this.dedoAccion = null;
    this.pulso = false;
    this.aro.setVisible(false);
    this.perilla.setVisible(false);
    this.refrescar(true);
  }

  private refrescar(nuevo = false): void {
    const e = this.estado;
    if (!e) return;
    this.ventana.retrato = null;
    if (e.tipo === 'ropa') {
      texturaFigura(this, RETRATO, this.mundo.aspecto, { ...figuraDe(this.mundo), postura: 'parado' });
      this.ventana.retrato = { clave: RETRATO, cuadro: 'frente-0' };
    }
    this.ventana.mostrar(armar(this.mundo, e), nuevo);
    if (e.tipo === 'bautizar') this.ponerCampo(e.nombre);
    else this.sacarCampo();
    // Lo que cambió con un pedido (males, barras, ropa puesta) se ve también detrás del panel.
    this.mostrarMundo(0, accionPosible(this.mundo), false);
  }

  private ponerCampo(nombre: string): void {
    this.escrito ??= new CampoTexto(this.game.canvas, 'Nombre del perro', LARGO_NOMBRE, nombre, limpiarNombre, {
      cambia: (s) => {
        if (this.estado?.tipo !== 'bautizar') return;
        this.estado = { ...this.estado, nombre: s, mensaje: '' };
        this.refrescar();
      },
      entra: () => this.elegir('nombrar'),
      sale: () => this.cerrar(),
    });
    this.ubicarCampo();
  }

  private ubicarCampo(): void {
    const r = this.ventana.campo;
    if (r) this.escrito?.ubicar(r, this.css());
  }

  private sacarCampo(): void {
    this.escrito?.cerrar();
    this.escrito = null;
  }

  private cerrar(): void {
    this.sacarCampo();
    this.pintando = null;
    this.estado = null;
    this.ventana.cerrar();
    this.teclado.soltar();
    this.esperaSoltar = true;
    guardarPartida(this.mundo);
  }

  /** Manda un pedido y devuelve lo que la simulación contestó. */
  private pedido(p: Pedido): { ok: boolean; dicho: string } {
    const ok = pedir(this.mundo, p);
    const avisos = avanzar(this.mundo, QUIETO, 0);
    this.atender(avisos);
    return { ok, dicho: avisos.flatMap((a) => (a.tipo === 'cartel' ? [a.texto] : [])).join(' ') };
  }

  private elegir(id: string): void {
    const e = this.estado;
    const r = e && responder(this.mundo, e, id);
    if (r) this.responderCon(r);
  }

  private responderCon(r: Respuesta): void {
    const m = this.mundo;
    switch (r.a) {
      case 'cerrar': return this.cerrar();
      case 'menu': return this.irAlMenu();
      case 'colocar':
        this.cerrar();
        this.colocando = r.obra;
        return;
      case 'heredar':
        this.registry.set('modo', 'heredar');
        this.registry.set('borrador', personaAlAzar(m.nombre, Math.random));
        this.estado = null;
        this.ventana.cerrar();
        this.scene.start('creador');
        return;
      case 'pedir': {
        const { ok, dicho } = this.pedido(r.pedido);
        if (m.muerte) return this.cerrar();
        return this.responderCon(r.luego(ok, dicho));
      }
      case 'panel':
        if (r.nuevo) return this.abrir(r.estado);
        this.estado = r.estado;
        this.refrescar();
    }
  }

  // ---------- Paso de juego ----------

  update(_: number, delta: number): void {
    const ms = Math.min(delta, 50);
    if (this.enPausa) return;
    this.desdeGuardado += ms;
    if (this.desdeGuardado >= CADA_GUARDADO) { this.desdeGuardado = 0; guardarPartida(this.mundo); }
    if (faltaAvisarGuardado()) this.hud.cartel('El navegador no deja guardar: si cerrás, se pierde la partida.');
    if (this.estado) {
      this.desdePanel += ms;
      const e = this.estado;
      if (e.tipo === 'anios' && e.paso < 2 && this.desdePanel > (e.paso + 1) * 1600) {
        this.estado = { ...e, paso: e.paso + 1 };
        this.refrescar();
      }
      return;
    }

    const m = this.mundo;
    this.reloj += ms;
    if (m.muerte) {
      this.muerto += ms;
      if (this.muerto > 1600) return this.abrir({ tipo: 'muerte' });
    }
    // El perro que acaba de ser tuyo: se le pone nombre, una sola vez.
    const { perro } = m;
    if (!this.bautizo && !m.muerte && !perro.nombre && (perro.estado === 'sigue' || perro.estado === 'queda' || perro.estado === 'ladra')) {
      this.bautizo = true;
      return this.abrir({ tipo: 'bautizar', nombre: '', mensaje: '' });
    }

    let accion = this.pulso || this.teclado.apretada('confirmar') || this.dedoAccion !== null;
    this.pulso = false;
    if (this.esperaSoltar) {
      if (!accion) this.esperaSoltar = false;
      accion = false;
    }
    const teclas = this.teclado.direccion();
    const dir = teclas.x || teclas.y ? teclas : this.palanca.direccion();
    let posible = accionPosible(m);
    const nueva = accion && !this.apretaba;
    this.apretaba = accion;
    if (this.colocando) {
      this.ubicar(this.colocando, dir, nueva, ms);
      return;
    }
    if (nueva && posible?.tipo === 'hablar') return this.abrir({ tipo: 'charla', quien: posible.quien, paginas: null, pagina: 0, mensaje: '' });
    if (nueva && posible?.tipo === 'recoger') return this.abrir({ tipo: 'saqueo', tumba: posible.tumba, mensaje: '' });
    if (nueva && posible?.tipo === 'verMonton') return this.abrir({ tipo: 'monton', monton: posible.monton, lado: 'sacar', mensaje: '' });
    if (nueva && posible?.tipo === 'verObra') return this.abrir({ tipo: 'obra', obra: posible.obra, vista: 'obra', mensaje: '' });
    if (nueva && posible?.tipo === 'verPerro') return this.abrir({ tipo: 'perro', mensaje: '' });
    if (nueva && posible?.tipo === 'verVisita') return this.abrir({ tipo: 'visita', mensaje: '' });
    if (nueva && posible?.tipo === 'verPelea') return this.abrir({ tipo: 'pelea', mensaje: '' });
    if (nueva && m.jugador.durmiendo) {
      this.pedido({ tipo: 'despertar' });
      this.esperaSoltar = true;
      accion = false;
    }

    const durmiendo = m.jugador.durmiendo;
    this.atender(avanzar(m, { dir, accion, agachado: this.agachadoFijo || this.teclado.apretada('agacharse') }, ms / 1000));
    if (durmiendo !== m.jugador.durmiendo) guardarPartida(m);
    posible = accionPosible(m);
    this.mostrarMundo(ms, posible, accion);
  }

  /** Modo colocar: se camina para mover la silueta; la acción la planta. */
  private ubicar(clase: ClaseObra, dir: Punto, planta: boolean, ms: number): void {
    const m = this.mundo;
    if (m.muerte || m.jugador.durmiendo) return this.dejarDeColocar();
    this.atender(avanzar(m, { dir, accion: false, agachado: this.agachadoFijo || this.teclado.apretada('agacharse') }, ms / 1000));
    const lugar = puedePlantar(m, clase, lugarColocar(m, clase));
    if (planta) {
      this.esperaSoltar = true;
      if (lugar.motivo === null) {
        const { ok, dicho } = this.pedido({ tipo: 'plantar', obra: clase, pos: lugar.pos });
        if (ok) {
          this.dejarDeColocar();
          if (!dicho) this.hud.cartel(`Marcaste el lugar para ${laObra(clase)}.`);
          guardarPartida(m);
        } else if (!dicho) this.hud.cartel('Ahí no se puede.');
      } else this.hud.cartel(lugar.motivo);
    }
    this.mostrarMundo(ms, null, false);
  }

  private atender(avisos: Aviso[]): void {
    for (const a of avisos) {
      switch (a.tipo) {
        case 'cartel': this.hud.cartel(a.texto); break;
        case 'consiguio': this.hud.cartel(`Conseguiste: ${NOMBRE_ARTICULO[a.articulo]}${a.cantidad > 1 ? ` ×${a.cantidad}` : ''}`); break;
        case 'grito': this.gritar(a.donde, a.texto || fraseGrito(this.mundo)); break;
        case 'disparo': this.ambiente.disparo(a.desde, a.hasta, a.acerto); break;
        case 'pastoSeMueve': this.ambiente.moverPasto(a.donde, this.actores.matas); break;
        case 'herida':
        case 'picadura': this.ambiente.herir(); break;
        case 'golpe':
          this.hachazo = 220;
          this.paisaje.golpe(this.mundo, a.donde);
          this.ambiente.astillas(a.donde);
          break;
        case 'cruje': this.hud.cartel('¡Cruje! Salí del lado que marca la flecha.'); break;
        case 'cayo':
          this.paisaje.cayo(this.mundo, a.objeto);
          this.ambiente.sacudir();
          break;
        case 'ladrido': this.criaturas.ladrido(a.donde); break;
        case 'rompio':
          this.ambiente.efecto('salpica', a.donde.x, a.donde.y - 8, 500, 0).setTint(rgb(P.rojo));
          break;
        case 'murio': guardarPartida(this.mundo); break;
      }
    }
  }

  private gritar(donde: Punto, dicho: string): void {
    const medir = medidor(this);
    const renglones = envolver(dicho, 130, medir);
    const an = Math.ceil(Math.max(...renglones.map(medir))) + 10;
    const al = renglones.length * 11 + 6;
    const x = Math.round(donde.x - an / 2);
    const y = Math.round(donde.y) - 48 - al;
    const g = this.grito.fondo.clear().setVisible(true);
    caja(g, x, y, an, al, P.cal, P.linea);
    g.fillStyle(rgb(P.linea)).fillRect(Math.round(donde.x) - 1, y + al, 2, 3);
    this.grito.texto.setText(renglones.join('\n')).setPosition(x + 5, y + 1).setVisible(true);
    this.grito.queda = 2200;
  }

  /** Hacia dónde mira quien trabaja: la vaca, el árbol o la obra. */
  private mirando(a: AccionPosible | null): Punto | null {
    const m = this.mundo;
    if (a?.tipo === 'carnear') return m.vacas.find((v) => v.estado === 'muerta' && Math.hypot(v.pos.x - m.jugador.pos.x, v.pos.y - m.jugador.pos.y) < 40)?.pos ?? null;
    if (a?.tipo !== 'trabajar') return null;
    if (a.tarea === 'talar' || a.tarea === 'paja') return OBJETOS[a.id] ?? null;
    if (a.tarea === 'marcar') return m.vacas.find((v) => v.id === a.id)?.pos ?? null;
    return m.obras.find((o) => o.id === a.id)?.pos ?? null;
  }

  private mostrarMundo(ms: number, posible: AccionPosible | null, accion: boolean): void {
    const m = this.mundo;
    const j = m.jugador;
    this.enfocar();
    const cam = this.cameras.main;
    this.hachazo = Math.max(0, this.hachazo - ms);
    const haciendo = accion ? posible : null;
    this.actores.actualizar(m, this.reloj, herramienta(haciendo, this.hachazo > 0), this.mirando(haciendo), { x: cam.scrollX, y: cam.scrollY, an: this.scale.width, al: this.scale.height });
    this.paisaje.actualizar(m, ms, this.reloj, this.estado?.tipo === 'monton' ? this.estado.monton : null);
    this.criaturas.actualizar(m, ms, this.reloj, this.reducido, this.actores.vacas);
    let lugar: { pos: Punto; motivo: string | null } | null = null;
    if (this.colocando) {
      lugar = puedePlantar(m, this.colocando, lugarColocar(m, this.colocando));
      this.paisaje.colocar(m.minuto, this.colocando, lugar.pos, lugar.motivo === null);
    }
    this.ambiente.actualizar(m, ms);
    this.dibujarTrazos(posible, accion);

    this.grito.queda -= ms;
    if (this.grito.queda <= 0) { this.grito.fondo.setVisible(false); this.grito.texto.setVisible(false); }
    if (j.durmiendo) {
      this.ronquido += ms;
      if (this.ronquido > 900) { this.ronquido = 0; this.ambiente.letra('z', j.pos.x + 10, j.pos.y - 22, P.hueso); }
    }

    this.aro.setVisible(this.palanca.activa).setPosition(this.palanca.origen.x, this.palanca.origen.y);
    this.perilla.setVisible(this.palanca.activa).setPosition(this.palanca.punta.x, this.palanca.punta.y);

    const apuntando = accion && posible?.tipo === 'enlazar' && posible.punteria > 0;
    // Caído de sueño no se puede despertar hasta reponer un poco: hay que decirlo.
    const dormido = j.cuerpo.sueno < DORMIR.minimo ? 'Te caíste de sueño. Dormís un rato'
      : this.tactil ? 'Dormís. Movete para despertarte' : 'Dormís. Despertarte';
    const salir = this.tactil ? 'La bolsa cancela' : 'Esc: cancelar';
    const colocar = lugar && this.colocando
      ? `${lugar.motivo === null ? `Plantar ${laObra(this.colocando)} acá` : `${lugar.motivo.replace(/\.$/, '')}. Movete`}. ${salir}`
      : '';
    const rotulo = m.muerte ? '' : colocar || (j.durmiendo ? dormido : posible ? rotuloAccion(m, posible, apuntando) : '');
    const alLado = m.muerte || j.durmiendo || this.colocando || posible?.tipo === 'verObra' ? undefined : obraCercana(m);
    const obra = alLado ? `Ver ${laObra(alLado.clase)}` : '';
    // La primera ayuda la da Sabina, sin frenar el juego.
    const frase = Math.floor((m.minuto - m.vida.nacio) / MINUTOS_POR_SEGUNDO / FRASE);
    // Se la oye de cerca: lejos del rancho no hay quien hable.
    const cerca = Math.hypot(j.pos.x - PUESTOS.curandera.x, j.pos.y - PUESTOS.curandera.y) < 200;
    const ayuda = !m.tumbas.length && !m.muerte && !j.durmiendo && cerca ? ayudaDeSabina(this.tactil)[frase] : undefined;
    this.hud.decir(ayuda ? `Sabina: ${ayuda}` : null);
    this.hud.actualizar(m, ms, { rotulo, obra, activa: !!posible || j.durmiendo || lugar?.motivo === null, agachado: j.agachado }, this.reducido);
  }

  /** Cámara centrada en el personaje, sin salirse del mundo. */
  private enfocar(): void {
    const { width: an, height: al } = this.scale;
    const eje = (v: number, vista: number, mundo: number): number =>
      Math.round(vista >= mundo ? (mundo - vista) / 2 : Math.max(0, Math.min(mundo - vista, v - vista / 2)));
    const { pos } = this.mundo.jugador;
    const t = this.ambiente.temblor();
    // Con vino encima, el campo se mece apenas, siempre en píxeles enteros.
    const mareo = this.mundo.jugador.males.borracho !== undefined && !this.reducido && !this.mundo.muerte;
    const vx = mareo ? Math.round(Math.sin(this.reloj / 900) * 3) : 0;
    const vy = mareo ? Math.round(Math.sin(this.reloj / 1400) * 2) : 0;
    this.cameras.main.setScroll(eje(Math.round(pos.x) + vx, an, MUNDO_AN) + t.x, eje(Math.round(pos.y) - 12 + vy, al, MUNDO_AL) + t.y);
  }

  /** El lazo, el medidor de puntería, los avances y la mira de los peones. */
  private dibujarTrazos(posible: AccionPosible | null, accion: boolean): void {
    const m = this.mundo;
    const j = m.jugador;
    const x = Math.round(j.pos.x);
    const y = Math.round(j.pos.y);
    const lazo = this.lazo.clear().setDepth(y + 0.4);
    const g = this.medidores.clear();

    const enlazada = m.vacas.find((v) => v.estado === 'enlazada');
    if (enlazada) {
      const lado = enlazada.pos.x >= j.pos.x ? 1 : -1;
      const cuello = { x: Math.round(enlazada.pos.x) + (enlazada.espejo ? -8 : 8), y: Math.round(enlazada.pos.y) - 17 };
      this.soga(lazo, { x: x + lado * 6, y: y - 11 }, cuello, posible?.tipo === 'sujetar' ? 0 : 7);
      this.anillo(lazo, cuello.x, cuello.y + 1, 4, 5);
    }

    if (posible?.tipo === 'enlazar') {
      const vaca = m.vacas.find((v) => v.id === posible.vaca);
      if (vaca) {
        // Marca sobre la vaca a la que se le tira.
        const vx = Math.round(vaca.pos.x);
        const vy = Math.round(vaca.pos.y) - 36;
        g.fillStyle(rgb(P.linea)).fillRect(vx - 4, vy - 1, 9, 3).fillRect(vx - 2, vy + 2, 5, 2).fillRect(vx - 1, vy + 4, 3, 1);
        g.fillStyle(rgb(P.flor)).fillRect(vx - 3, vy, 7, 1).fillRect(vx - 2, vy + 1, 5, 1).fillRect(vx - 1, vy + 2, 3, 1).fillRect(vx, vy + 3, 1, 1);
      }
      if (accion && posible.punteria > 0) {
        const giro = [-2, 0, 2, 0][Math.floor(this.reloj / 90) % 4]!;
        this.anillo(lazo, x + giro, y - 35, 8, 3);
        this.soga(lazo, { x, y: y - 14 }, { x: x + giro, y: y - 32 }, 0);
        // Medidor: la franja clara es donde conviene soltar (los mismos límites que usa el lazo).
        const an = 64;
        const bx = x - an / 2;
        const by = y - 52;
        caja(g, bx - 1, by - 1, an + 2, 9, P.maderaHonda, P.linea);
        // Con vino encima la franja se achica.
        const mareo = j.males.borracho === undefined ? 0 : VINO.franja;
        const desde = Math.round(an * (LAZO.desde + mareo));
        caja(g, bx + desde, by, Math.round(an * (LAZO.hasta - mareo)) - desde, 7, P.pastoLuz, P.hueso);
        caja(g, bx + Math.round((an - 3) * posible.punteria) - 1, by - 3, 5, 13, P.flor, P.linea);
      }
    }

    if (posible?.tipo === 'compas') {
      // El pulso va y viene: se aprieta cuando está en la franja clara.
      const an = 64;
      const bx = x - an / 2;
      const by = y - 52;
      caja(g, bx - 1, by - 1, an + 2, 9, P.maderaHonda, P.linea);
      const desde = Math.round(an * VENDIMIA.franja[0]!);
      caja(g, bx + desde, by, Math.round(an * VENDIMIA.franja[1]!) - desde, 7, P.pastoLuz, P.hueso);
      caja(g, bx + Math.round((an - 3) * posible.pulso) - 1, by - 3, 5, 13, P.flor, P.linea);
      caja(g, x - 17, by + 11, 34, 5, P.maderaHonda, P.linea);
      g.fillStyle(rgb(P.pajaLuz)).fillRect(x - 16, by + 12, Math.round(32 * posible.avance), 3);
    }

    this.avisarCaidas(g);

    const avance = posible && (posible.tipo === 'carnear' || posible.tipo === 'ayudar' || posible.tipo === 'enterrar' || posible.tipo === 'trabajar') ? posible.avance : 0;
    if (avance > 0 && avance < 1) {
      caja(g, x - 17, y - 42, 34, 7, P.maderaHonda, P.linea);
      g.fillStyle(rgb(P.pajaLuz)).fillRect(x - 16, y - 41, Math.round(32 * avance), 5);
    }

    for (const p of m.peones) {
      if (p.estado !== 'apunta') continue;
      // Puntos que van llenando el camino del tiro: cuando llegan, dispara.
      const de = { x: Math.round(p.pos.x), y: Math.round(p.pos.y) - 13 };
      const a = { x, y: y - 13 };
      const largo = Math.hypot(a.x - de.x, a.y - de.y);
      for (let d = 12; d < largo - 6; d += 7) {
        const px = Math.round(de.x + ((a.x - de.x) * d) / largo);
        const py = Math.round(de.y + ((a.y - de.y) * d) / largo);
        if (d / largo <= p.apunta) {
          g.fillStyle(rgb(P.linea)).fillRect(px - 2, py - 2, 4, 4);
          g.fillStyle(rgb(P.rojo)).fillRect(px - 1, py - 1, 2, 2);
        } else g.fillStyle(rgb(P.hueso), 0.7).fillRect(px - 1, py - 1, 1, 1);
      }
      // Y una barra bajo la mira, sobre su cabeza.
      const arriba = Math.round(p.pos.y) - 30;
      caja(g, de.x - 11, arriba, 22, 5, P.maderaHonda, P.linea);
      g.fillStyle(rgb(P.rojo)).fillRect(de.x - 10, arriba + 1, Math.round(20 * p.apunta), 3);
    }
  }

  /** El árbol que cruje: la franja donde va a caer y una flecha hacia ese lado. */
  private avisarCaidas(g: Phaser.GameObjects.Graphics): void {
    const suelo = this.sombras.clear();
    for (const a of this.mundo.arboles) {
      if (a.estado !== 'cayendo') continue;
      const q = OBJETOS[a.objeto]!;
      const desde = a.lado > 0 ? q.x : q.x - TALA.largo;
      suelo.fillStyle(rgb(P.rojo), 0.4).fillRect(desde, q.y - TALA.ancho, TALA.largo, TALA.ancho * 2);
      suelo.fillStyle(rgb(P.flor));
      for (let x = desde; x < desde + TALA.largo; x += 6) suelo.fillRect(x, q.y - TALA.ancho, 3, 1).fillRect(x, q.y + TALA.ancho - 1, 3, 1);
      // La flecha, arriba de todo: se ve aunque sea de noche.
      const punta = q.x + a.lado * (TALA.largo - 4);
      const y = q.y - 14;
      for (const [color, borde] of [[P.linea, 1], [P.flor, 0]] as const) {
        g.fillStyle(rgb(color));
        for (let i = 0; i <= 6 + borde; i++) g.fillRect(punta - a.lado * i, y - i - borde, 1, i * 2 + 1 + borde * 2);
        g.fillRect(punta - a.lado * 17 - borde, y - 2 - borde, 11 + borde * 2, 5 + borde * 2);
      }
    }
  }

  /** Soga de píxeles entre dos puntos, con la panza que hace al aflojarse. */
  private soga(g: Phaser.GameObjects.Graphics, a: Punto, b: Punto, panza: number): void {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y) + panza)));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const px = Math.round(a.x + (b.x - a.x) * t);
      const py = Math.round(a.y + (b.y - a.y) * t + panza * 4 * t * (1 - t));
      g.fillStyle(rgb(P.linea)).fillRect(px, py + 1, 1, 1);
      g.fillStyle(rgb(P.pajaLuz)).fillRect(px, py, 1, 1);
    }
  }

  private anillo(g: Phaser.GameObjects.Graphics, x: number, y: number, rx: number, ry: number): void {
    g.fillStyle(rgb(P.pajaLuz));
    for (let i = 0; i < 24; i++) g.fillRect(x + Math.round(Math.cos((i * Math.PI) / 12) * rx), y + Math.round(Math.sin((i * Math.PI) / 12) * ry), 1, 1);
  }

  private crearPalanca(): void {
    const disco = (clave: string, radio: number, relleno: number, borde: number): Phaser.GameObjects.Image => {
      const d = radio * 2 + 1;
      const l = new Lienzo(d, d);
      l.elipse(0, 0, d, d, borde);
      l.elipse(1, 1, d - 2, d - 2, relleno);
      textura(this, clave, l);
      return this.add.image(0, 0, clave).setScrollFactor(0).setDepth(1e6 - 1).setVisible(false);
    };
    this.aro = disco('aro', RADIO_PALANCA, SOMBRA, P.hueso);
    this.perilla = disco('perilla', 7, P.cal, P.linea);
  }
}
