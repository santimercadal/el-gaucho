/** El juego: lee el Mundo, le manda órdenes y pedidos, y muestra lo que pasa. */
import motor from 'motor-phaser';
import { Lienzo, SOMBRA } from '../arte/lienzo.ts';
import { P } from '../arte/paleta.ts';
import { alVolverAtras } from '../plataforma/atras.ts';
import { ajustes, alCambiarAjustes, teclaDe } from '../plataforma/ajustes.ts';
import { Enganche, Palanca, RADIO_PALANCA, RADIO_PASEO, conectarTeclado, type Accion } from '../plataforma/entrada.ts';
import { alCambiarManera, conDedo, recienCambio } from '../plataforma/tacto.ts';
import { medirPantalla } from '../plataforma/pantalla.ts';
import { ambientar, callarMundo, pausarSonido, sonar } from '../plataforma/sonido.ts';
import { bajarCopia, faltaAvisarGuardado, guardarPartida, movimientoReducido, pedirPermanencia, seguirPartida } from '../plataforma/partida.ts';
import { calderaCerca } from '../sim/mate.ts';
import { caballoAlLado, elCaballo, montado, nombreCaballo } from '../sim/caballos.ts';
import { fraseGrito } from '../sim/charla.ts';
import { limpiarNombre, LARGO_NOMBRE } from '../sim/guardado.ts';
import { PUESTOS, objeto, type Punto } from '../sim/mapa.ts';
import { buscado } from '../sim/faena-tambo.ts';
import { era, segados, trozo } from '../sim/faena-trigo.ts';
import { aspectoDeHoy, sucesores } from '../sim/familia.ts';
import { fallasMax, franjaLazo } from '../sim/destrezas.ts';
import { apuntando, siguienteArma } from '../sim/armas.ts';
import { accionPosible, avanzar, fecha, heredar, pedir } from '../sim/mundo.ts';
import { CABALLO, DORMIR, TALA, VENDIMIA, VINO } from '../sim/numeros.ts';
import { puedePlantar } from '../sim/obras.ts';
import { MINUTOS_POR_SEGUNDO } from '../sim/tiempo.ts';
import type { AccionPosible, Aviso, ClaseObra, Manera, Mundo, Orden, Pedido } from '../sim/tipos.ts';
import { Actores, SOBRE_NOCHE } from './Actores.ts';
import { quienSaluda, SALUDO, saludoCorto, saludosNuevos, type Quien } from '../sim/charla-caja.ts';
import { Ambiente } from './Ambiente.ts';
import { CampoTexto } from './campo-texto.ts';
import { Criaturas } from './Criaturas.ts';
import { caja, fuenteActual, medidor, rgb, texto, textura, tonoTexto } from './dibujo.ts';
import { retratar } from './retrato.ts';
import { bitMarca, pintar, responder, type Respuesta } from './elegir.ts';
import { Hud } from './Hud.ts';
import { adentro, envolver } from './logica.ts';
import { ayudaDeSabina, figuraDe, herramienta, laObra, lugarColocar, obraCercana, personaAlAzar, rotuloAccion } from './mundo-vista.ts';
import { Mapa } from './Mapa.ts';
import { MesaJuego } from './MesaJuego.ts';
import { Paisaje } from './Paisaje.ts';
import { Pausa } from './Pausa.ts';
import { Oido } from './sonidos.ts';
import { abrirMate, rotuloMate } from './paneles-mate.ts';
import { NOMBRE_ARTICULO, armar, type Estado } from './paneles.ts';
import { Ventana } from './Ventana.ts';
import { Vida } from './Vida.ts';
import { BAJO_TODO, Suelo } from './Zonas.ts';
import { andarDe, bordeDe, delCuerpo, enPantalla, filasDe, hondo, rumbos, type Vista } from './iso.ts';

const QUIETO: Orden = { dir: { x: 0, y: 0 }, accion: false, agachado: false };
const CADA_GUARDADO = 10_000;
/** Con cuánto aire vuelve a correr solo el que se quedó sin nada y no aflojó la palanca. */
const RESPIRO = 60;
const RETRATO = 'retrato';
const CARA = 'retrato-cara';
/** Segundos que Sabina deja cada frase de la primera ayuda. */
const FRASE = 6;

/** La acción de ahora que pide dejar el botón apretado, o null. Las de compás no: ahí cada toque cuenta. */
export function sostenible(a: AccionPosible | null): string | null {
  if (!a) return null;
  if (a.tipo === 'trabajar') return `trabajar:${a.tarea}`;
  if (a.tipo === 'faena') return a.pulso === null ? 'faena' : null;
  return a.tipo === 'enlazar' || a.tipo === 'enlazarCaballo' || a.tipo === 'sujetar' || a.tipo === 'sujetarCaballo'
    || a.tipo === 'carnear' || a.tipo === 'cazar' || a.tipo === 'ayudar' || a.tipo === 'enterrar' ? a.tipo : null;
}

export class Campo extends motor.Scene {
  private mundo!: Mundo;
  private suelo!: Suelo;
  private actores!: Actores;
  private paisaje!: Paisaje;
  private criaturas!: Criaturas;
  private vida!: Vida;
  private sombras!: Phaser.GameObjects.Graphics;
  private escrito: CampoTexto | null = null;
  /** El mapa de papel, mientras se mira: el mundo espera. */
  private mapa: Mapa | null = null;
  /** La partida que se está jugando en la pulpería. */
  private mesa: MesaJuego | null = null;
  /** La obra que se está ubicando, antes de plantarla. */
  private colocando: ClaseObra | null = null;
  /** De qué va el rancho que se está ubicando. */
  private manera: Manera | undefined;
  /** Arrastrando sobre la marca: si pinta o borra. */
  private pintando: boolean | null = null;
  private bautizo = false;
  private ambiente!: Ambiente;
  private oido!: Oido;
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
  /** La pausa con sus ajustes: mientras está, el mundo no corre. */
  private menu: Pausa | null = null;
  private enganche = new Enganche();
  /** Con «un toque», correr queda puesto hasta tocar de nuevo. */
  private corriendo = false;
  private apretado = false;
  private estado: Estado | null = null;
  private enPausa = false;
  private agachadoFijo = false;
  /** Se quedó sin aire con la palanca a fondo: sigue al paso hasta que lo recupera o levanta el pulgar. */
  private jadea = false;
  private dedoAccion: number | null = null;
  private pulso = false;
  private apretaba = false;
  /** Después de un panel, el botón no vale hasta que se suelte. */
  private esperaSoltar = false;
  private reloj = 0;
  private desdeGuardado = 0;
  private desdePanel = 0;
  /** Lo que la cámara se corre para la charla. */
  private corrida: Punto = { x: 0, y: 0 };
  private sinBotones = false;
  private saludos = saludosNuevos();
  private muerto = 0;
  /** Milisegundos que el hacha se ve abajo después de pegar. */
  private hachazo = 0;
  private ronquido = 0;
  /** Milisegundos que queda a la vista la ayuda de a caballo; se da una vez por salida al campo. */
  private ensena = 0;
  private enseno = false;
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
    this.menu = null;
    this.enganche = new Enganche();
    this.corriendo = this.apretado = false;
    this.colocando = null;
    this.pintando = null;
    this.bautizo = false;
    this.escrito = null;
    this.mapa = null;
    this.mesa = null;
    this.agachadoFijo = this.jadea = false;
    this.dedoAccion = null;
    this.pulso = false;
    this.apretaba = false;
    this.esperaSoltar = true;
    this.reloj = this.desdeGuardado = this.desdePanel = this.muerto = this.ronquido = this.ensena = 0;
    this.corrida = { x: 0, y: 0 };
    this.sinBotones = false;
    this.saludos = saludosNuevos();
    this.enseno = false;
    this.tactil = conDedo();
    this.reducido = movimientoReducido();
    seguirPartida(this.mundo);
    pedirPermanencia();
    this.cameras.main.setRoundPixels(true);

    this.suelo = new Suelo(this);
    this.actores = new Actores(this);
    this.paisaje = new Paisaje(this, this.actores.fijas);
    this.criaturas = new Criaturas(this, this.mundo);
    this.vida = new Vida(this);
    // Lo que se avisa en el suelo: por encima del pasto y debajo de todo lo parado.
    this.sombras = this.add.graphics().setDepth(BAJO_TODO + 1);
    this.ambiente = new Ambiente(this);
    this.oido = new Oido({ sonar, ambientar });
    pausarSonido(false);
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
      if (p.isDown) this.mapa?.arrastrar(p.id, p.x, p.y);
      if (p.isDown) this.repintar(p.x, p.y);
      this.mesa?.pasar(p.x, p.y);
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.menu?.soltar(p.x, p.y));
    const soltar = (p: Phaser.Input.Pointer): void => {
      this.pintando = null;
      if (this.mapa?.soltar(p.id, p.x, p.y)) this.guardarMapa();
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
    const dejar = alCambiarManera(() => { this.tactil = conDedo(); this.agachadoFijo = false; this.acomodar(); });
    const sinAtras = alVolverAtras(() => this.atras());
    const sinAjustes = alCambiarAjustes(() => this.conLosAjustes());
    this.events.once('shutdown', () => {
      this.sacarCampo();
      guardarPartida(this.mundo);
      seguirPartida(null);
      this.teclado.cerrar();
      dejar();
      sinAtras();
      sinAjustes();
      this.menu?.cerrar();
      this.menu = null;
      callarMundo();
      pausarSonido(false);
      this.scale.off('resize', acomodar);
      window.removeEventListener('blur', pausar);
      window.removeEventListener('focus', seguir);
      document.removeEventListener('visibilitychange', verse);
      for (const e of ['pointerdown', 'pointermove', 'pointerup', 'pointerupoutside']) this.input.off(e);
    });
    this.conLosAjustes();
    this.mostrarMundo(0, null, false);
    guardarPartida(this.mundo);
  }

  /** Al abrir la escena y cada vez que se toca un ajuste. */
  private conLosAjustes(): void {
    const { lado, botones } = ajustes();
    this.reducido = movimientoReducido();
    this.palanca.aLaDerecha = lado === 'derecha';
    this.palanca.escala = botones === 'grandes' ? 1.5 : 1;
    this.enganche.soltar();
    this.corriendo = this.agachadoFijo = false;
    this.grito.texto.setFont(fuenteActual()).setTint(rgb(tonoTexto(P.linea)));
    this.acomodar();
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
    this.sinBotones = false;
    this.hudEnCharla();
    this.ubicarCampo();
    this.mapa?.dibujar();
    this.mesa?.dibujar();
    if (this.enPausa) { this.enPausa = false; this.pausar(true); }
    this.menu?.dibujar();
    this.enfocar();
    // Con un panel abierto el mundo no corre: la pantalla se rearma acá.
    if (this.estado || this.mapa || this.mesa || this.menu || this.enPausa) this.mostrarMundo(0, null, false);
  }

  private pausar(si: boolean): void {
    if (si === this.enPausa) return;
    this.enPausa = si;
    pausarSonido(si || !!this.menu);
    for (const o of this.pausa) o.destroy();
    this.pausa = [];
    if (!si) return;
    this.teclado.soltar();
    this.palanca.soltar();
    this.dedoAccion = null;
    this.esperaSoltar = true;
    if (this.estado || this.mapa || this.menu) return;
    const { width: an, height: al } = this.scale;
    const g = this.add.graphics().setScrollFactor(0).setDepth(3e6);
    g.fillStyle(rgb(P.linea), 0.6).fillRect(0, 0, an, al);
    const t = texto(this, 0, Math.floor(al / 2) - 6, 'En pausa', P.hueso).setScrollFactor(0).setDepth(3e6 + 1);
    t.x = Math.floor((an - t.width) / 2);
    caja(g, t.x - 8, t.y - 4, Math.ceil(t.width) + 16, 20, P.maderaHonda, P.paja);
    this.pausa = [g, t];
  }

  // ---------- La pausa ----------

  private abrirPausa(): void {
    if (this.menu) return;
    this.soltarTodo();
    pausarSonido(true);
    guardarPartida(this.mundo);
    this.menu = new Pausa(this, 'pausa', {
      seguir: () => this.cerrarPausa(),
      copiar: () => {
        guardarPartida(this.mundo);
        return bajarCopia(this.mundo) ? 'Se bajó un archivo con tu partida. Guardalo bien.' : 'No se pudo armar la copia.';
      },
      portada: () => this.irAlMenu(),
    });
  }

  private cerrarPausa(): void {
    this.menu?.cerrar();
    this.menu = null;
    pausarSonido(false);
    this.soltarTodo();
    // Lo que se haya cambiado se ve antes de que el mundo vuelva a andar.
    this.mostrarMundo(0, accionPosible(this.mundo), false);
  }

  private soltarTodo(): void {
    this.teclado.soltar();
    this.palanca.soltar();
    this.enganche.soltar();
    this.dedoAccion = null;
    this.pulso = false;
    this.esperaSoltar = true;
    this.aro.setVisible(false);
    this.perilla.setVisible(false);
  }

  // ---------- Entrada ----------

  private tecla(a: Accion): void {
    if (this.enPausa) return this.pausar(false);
    if (this.menu) return this.menu.tecla(a);
    if (this.mapa) { if (!this.mapa.tecla(a)) this.guardarMapa(); return; }
    if (this.mesa) return this.mesa.tecla(a);
    if (this.estado) {
      if (a === 'bolsa' && this.estado.tipo === 'fabricar') return this.elegir('ver-bolsa');
      if (a === 'construir' && this.estado.tipo === 'fabricar') return this.elegir('construir');
      if (a === 'fabricar') {
        if (this.estado.tipo === 'fabricar') return this.cerrar();
        return this.estado.tipo === 'bolsa' || this.estado.tipo === 'construir' ? this.abrir({ tipo: 'fabricar', mensaje: '' }) : undefined;
      }
      if (a === 'bolsa' && (this.estado.tipo === 'bolsa' || this.estado.tipo === 'ropa')) return this.cerrar();
      if (a === 'construir' && this.estado.tipo === 'construir') return this.cerrar();
      if (a === 'construir' && this.estado.tipo === 'bolsa') return this.elegir('construir');
      if (a === 'obra') return this.estado.tipo === 'obra' || this.estado.tipo === 'faena' ? this.cerrar() : undefined;
      if (a === 'almanaque' || a === 'familia' || a === 'saberes') {
        const t = this.estado.tipo;
        if (t === a) return this.cerrar();
        // De uno al otro se pasa con su tecla; desde lo demás, no se pisa lo que se está haciendo.
        if (t === 'almanaque' || t === 'familia' || t === 'saberes' || t === 'bolsa') this.abrir({ tipo: a, mensaje: '' });
        return;
      }
      const id = this.ventana.tecla(a);
      if (id) this.elegir(id);
      return;
    }
    if (a === 'volver') return this.colocando ? this.dejarDeColocar() : this.abrirPausa();
    if (a === 'confirmar') this.pulso = true;
    if (ajustes().sostener === 'tocar') {
      if (a === 'correr') this.corriendo = !this.corriendo;
      if (a === 'agacharse') this.agachadoFijo = !this.agachadoFijo;
    }
    if (this.mundo.muerte) return;
    if (a === 'bolsa') this.abrirBolsa();
    if (a === 'construir') this.abrir({ tipo: 'construir', elegida: this.colocando ?? 'enramada', ...(this.colocando && this.manera ? { manera: this.manera } : null) });
    if (a === 'almanaque' || a === 'familia' || a === 'saberes') return this.abrir({ tipo: a, mensaje: '' });
    if (this.mundo.jugador.durmiendo) return;
    if (a === 'fabricar') return this.abrir({ tipo: 'fabricar', mensaje: '' });
    if (a === 'mapa') return this.abrirMapa();
    if (a === 'arma') { this.pedido({ tipo: 'empunar', arma: siguienteArma(this.mundo) }); return; }
    if (a === 'montar') this.pedido({ tipo: 'montar' });
    if (a !== 'obra') return;
    const lado = this.alLado();
    if (lado?.tipo === 'caballo') this.abrir({ tipo: 'caballo', caballo: lado.id, vista: 'caballo', lado: 'cargar', mensaje: '' });
    else if (lado?.tipo === 'mate') this.abrir(abrirMate());
    else if (lado?.tipo === 'faena') this.abrir({ tipo: 'faena', mensaje: '' });
    else if (lado) this.abrir({ tipo: 'obra', obra: lado.id, vista: 'obra', mensaje: '' });
  }

  private abrirMapa(): void {
    if (this.colocando) this.dejarDeColocar();
    this.palanca.soltar();
    this.dedoAccion = null;
    this.pulso = false;
    this.mapa = new Mapa(this, this.mundo, (sitio) => this.pedido({ tipo: 'rumbo', sitio }), () => Math.max(20, Math.ceil(44 / this.css())));
  }
  /** Se abre sola cuando hay partida: también al volver a una guardada. */
  private abrirMesa(): void {
    this.palanca.soltar();
    this.dedoAccion = null;
    this.pulso = false;
    this.aro.setVisible(false);
    this.perilla.setVisible(false);
    this.mesa = new MesaJuego(this, this.mundo, {
      pedir: (p) => this.pedido(p),
      fila: () => (this.tactil ? Math.max(18, Math.ceil(40 / this.css())) : 18),
      reducido: this.reducido,
      salir: (s) => {
        const { lugar = '', sillas = [] } = this.mundo.mesa ?? {};
        this.pedido({ tipo: 'levantarse' });
        this.guardarMesa();
        // Quien quedó debiendo decide ahí mismo, con el otro enfrente.
        const debe = this.mundo.deudas.find((d) => sillas.includes(d.con));
        if (debe) this.abrir({ tipo: 'libreta', con: debe.con, mensaje: '', trasMesa: s.a === 'otra' ? lugar : '' });
        else if (s.a === 'otra') this.abrir({ tipo: 'mesa', lugar, paso: 'juego', juego: null, con: [], hasta: 30, pagina: 0, mensaje: '' });
      },
    });
  }
  private guardarMesa(): void {
    this.mesa?.cerrar();
    this.mesa = null;
    this.teclado.soltar();
    this.esperaSoltar = true;
    guardarPartida(this.mundo);
  }
  private guardarMapa(): void {
    this.mapa?.cerrar();
    this.mapa = null;
    this.teclado.soltar();
    this.esperaSoltar = true;
  }

  /** Lo que abre la F: el caballo que se monta, o lo que quede más cerca entre un caballo tuyo y una obra. */
  private alLado(): { tipo: 'caballo' | 'obra' | 'faena' | 'mate'; id: number; rotulo: string } | null {
    const m = this.mundo;
    if (m.faena) return { tipo: 'faena', id: 0, rotulo: 'La faena' };
    // La caldera que ya está en el fuego no espera.
    if (calderaCerca(m)) return { tipo: 'mate', id: 0, rotulo: rotuloMate(m) };
    const { pos } = m.jugador;
    const c = caballoAlLado(m);
    const o = obraCercana(m);
    const lejos = (p: Punto): number => Math.hypot(p.x - pos.x, p.y - pos.y);
    if (c && (c.estado === 'montado' || !o || lejos(c.pos) <= lejos(o.pos))) return { tipo: 'caballo', id: c.id, rotulo: `Ver ${nombreCaballo(c)}` };
    return o ? { tipo: 'obra', id: o.id, rotulo: `Ver ${laObra(o.clase)}` } : rotuloMate(m) ? { tipo: 'mate', id: 0, rotulo: rotuloMate(m) } : null;
  }

  private apoyar(p: Phaser.Input.Pointer): void {
    if (this.enPausa) return this.pausar(false);
    if (recienCambio() && (this.menu || this.mapa || this.mesa || this.estado)) return;
    if (this.menu) return this.menu.apretar(p.x, p.y);
    if (this.mapa) return this.mapa.apoyar(p.id, p.x, p.y);
    if (this.mesa) return this.mesa.apoyar(p.x, p.y);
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
    const { cartelAccion, cartelObra } = this.hud;
    const boton = this.hud.botonEn(p.x, p.y);
    if (boton === 'pausa') return this.abrirPausa();
    if (boton === 'accion' || (!p.wasTouch && cartelAccion && adentro(cartelAccion, p.x, p.y))) {
      this.dedoAccion = p.id;
      this.pulso = true;
    } else if (boton === 'agacharse') { this.agachadoFijo = !this.agachadoFijo; }
    else if (boton) this.tecla(boton);
    else if (cartelObra && adentro(cartelObra, p.x, p.y)) this.tecla('obra');
    else if (p.wasTouch) this.palanca.apoyar(p.id, p.x, p.y, this.scale.width);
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
    // Al abrir un arcón o un montón de cosas guardadas.
    if (estado.tipo === 'monton' || (estado.tipo === 'ciudad' && estado.vista === 'cuarto')) sonar('arcon');
    if (this.colocando) this.dejarDeColocar();
    this.estado = estado;
    this.desdePanel = 0;
    // El globo de un saludo no queda colgado sobre el panel.
    this.grito.queda = 0;
    this.grito.fondo.setVisible(false);
    this.grito.texto.setVisible(false);
    this.enganche.soltar();
    this.corriendo = false;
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
      retratar(this, RETRATO, { aspecto: aspectoDeHoy(this.mundo.aspecto, this.mundo.yo.nacio, this.mundo.minuto), figura: { ...figuraDe(this.mundo), postura: 'parado', arma: 'nada', enRistre: false } });
      this.ventana.retrato = RETRATO;
    }
    const panel = armar(this.mundo, e);
    if (panel.cara) {
      const { aspecto, chico } = panel.cara;
      retratar(this, CARA, { aspecto, talle: chico === 'guri' ? 'guri' : chico ? 'mozo' : 'grande' });
      this.ventana.retrato = CARA;
    }
    this.ventana.mostrar(panel, nuevo);
    this.hudEnCharla();
    if (e.tipo === 'bautizar') this.ponerCampo('Nombre del perro', e.nombre);
    else if (e.tipo === 'bautizarCaballo') this.ponerCampo('Nombre del caballo', e.nombre);
    else if (e.tipo === 'hijo' && e.nombrando) this.ponerCampo('Nombre del hijo o la hija', e.nombre);
    else if (e.tipo === 'bando' && e.vista === 'levantar') this.ponerCampo('Nombre de tu bando', e.nombre ?? '');
    else this.sacarCampo();
    // Lo que cambió con un pedido (males, barras, ropa puesta) se ve también detrás del panel.
    this.mostrarMundo(0, accionPosible(this.mundo), false);
  }

  /** En la charla los botones táctiles se guardan: el cuadro ocupa su lugar. */
  private hudEnCharla(): void {
    const charla = !!this.ventana.hablando;
    if (charla === this.sinBotones) return;
    this.sinBotones = charla;
    this.hud.acomodar(this.css(), charla ? false : this.tactil);
  }

  private ponerCampo(rotulo: string, nombre: string): void {
    this.escrito ??= new CampoTexto(this.game.canvas, rotulo, LARGO_NOMBRE, nombre, limpiarNombre, {
      cambia: (s) => {
        if (this.estado?.tipo !== 'bautizar' && this.estado?.tipo !== 'bautizarCaballo' && this.estado?.tipo !== 'hijo' && this.estado?.tipo !== 'bando') return;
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
    this.hudEnCharla();
    this.teclado.soltar();
    this.esperaSoltar = true;
    guardarPartida(this.mundo);
  }

  /** Manda un pedido y devuelve lo que la simulación contestó. */
  private pedido(p: Pedido, luego: ((ok: boolean, dicho: string) => void) | null = null): { ok: boolean; dicho: string } {
    const ok = pedir(this.mundo, p);
    const avisos = avanzar(this.mundo, QUIETO, 0);
    this.oido.pedido(this.mundo, p, ok);
    const dicho = avisos.flatMap((a) => (a.tipo === 'cartel' ? [a.texto] : [])).join(' ');
    if (!luego) { this.atender(avisos); return { ok, dicho }; }
    this.atender(avisos.filter((a) => a.tipo !== 'cartel'));
    if (!this.mundo.muerte) luego(ok, dicho);
    // Lo que el panel ya está contando no se repite atrás.
    const e = this.estado;
    const contado = e && 'mensaje' in e ? e.mensaje : '';
    this.atender(avisos.filter((a) => a.tipo === 'cartel' && !contado.includes(a.texto)));
    return { ok, dicho };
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
      case 'menu':
        // «Menú» en la bolsa o en la celda: se cierra eso y se abre la pausa.
        this.cerrar();
        return this.abrirPausa();
      case 'amanecer':
        guardarPartida(m);
        this.estado = null;
        this.ventana.cerrar();
        this.scene.restart();
        return;
      case 'colocar':
        this.cerrar();
        this.colocando = r.obra;
        this.manera = r.manera;
        return;
      case 'heredar': {
        const q = r.quien === 'nadie' ? undefined : sucesores(m).find((s) => s.quien === r.quien);
        if (q) {
          // Los tuyos ya tienen nombre y cara: se sigue de una.
          heredar(m, q.nombre, q.aspecto, q.quien);
          guardarPartida(m);
          this.estado = null;
          this.ventana.cerrar();
          this.scene.restart();
          return;
        }
        this.registry.set('modo', 'heredar');
        this.registry.set('borrador', personaAlAzar(m.nombre, Math.random));
        this.estado = null;
        this.ventana.cerrar();
        this.scene.start('creador');
        return;
      }
      case 'pedir': {
        this.pedido(r.pedido, (ok, dicho) => this.responderCon(r.luego(ok, dicho)));
        if (m.muerte) this.cerrar();
        return;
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
    // En pausa no pasa nada: ni el reloj, ni la gente, ni el clima, ni lo que se aprieta.
    if (this.enPausa || this.menu) return;
    this.desdeGuardado += ms;
    if (this.desdeGuardado >= CADA_GUARDADO) { this.desdeGuardado = 0; guardarPartida(this.mundo); }
    if (faltaAvisarGuardado()) this.hud.cartel('El navegador no deja guardar: si cerrás, se pierde la partida.');
    if (this.mapa) return this.mapa.actualizar(ms);
    if (this.mesa) {
      if (!this.mundo.mesa || this.mundo.muerte) return this.guardarMesa();
      return this.mesa.actualizar(ms);
    }
    if (this.estado) {
      this.cargarSuelo();
      this.desdePanel += ms;
      this.ventana.cuadro(ms);
      // El mundo está quieto, pero la cámara se acomoda para la charla.
      if (this.deslizar(ms)) this.mostrarMundo(0, accionPosible(this.mundo), false);
      const e = this.estado;
      if (e.tipo === 'anios' && e.paso < 2 && this.desdePanel > (e.paso + 1) * 1600) {
        this.estado = { ...e, paso: e.paso + 1 };
        this.refrescar();
      }
      return;
    }

    const m = this.mundo;
    // Al llegar de golpe a otro lado se espera a que el suelo esté dibujado: es menos de un segundo.
    if (!this.cargarSuelo()) return;
    this.reloj += ms;
    if (m.mesa && !m.muerte) return this.abrirMesa();
    if (m.pinas && !m.muerte) return this.abrir({ tipo: 'pinas', mensaje: '' });
    if (m.cabildo.preso && !m.muerte) return this.abrir({ tipo: 'preso', vista: 'preso', mensaje: '' });
    if (m.guerra.preso && !m.muerte) return this.abrir({ tipo: 'campana', de: 'guerra', vista: 'preso', mensaje: '' });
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
    const flanco = accion && !this.apretado;
    this.apretado = accion;
    this.pulso = false;
    if (this.esperaSoltar) {
      if (!accion) this.esperaSoltar = false;
      accion = false;
    }
    const teclas = this.teclado.direccion();
    // Las teclas y la palanca van con la pantalla.
    const dir = andarDe(teclas.x || teclas.y ? teclas : this.palanca.direccion());
    if (montado(m)) this.agachadoFijo = false;
    let posible = accionPosible(m);
    if (ajustes().sostener === 'tocar') accion = this.enganche.paso(flanco && !this.esperaSoltar, accion, sostenible(posible), !!(dir.x || dir.y));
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
    if (nueva && posible?.tipo === 'verMesa') return this.abrir({ tipo: 'mesa', lugar: posible.lugar, paso: 'juego', juego: null, con: [], hasta: 30, pagina: 0, mensaje: '' });
    if (nueva && posible?.tipo === 'verCompanero') return this.abrir({ tipo: 'tuGente', vista: 'gente', quien: posible.quien, mensaje: '' });
    if (nueva && posible?.tipo === 'verCobrador') return this.abrir({ tipo: 'cobrador', vista: 'habla', mensaje: '' });
    if (nueva && posible?.tipo === 'hablarCon') return this.abrir({ tipo: 'gente', quien: posible.quien, vista: 'charla', paginas: null, pagina: 0, mensaje: '' });
    if (nueva && posible?.tipo === 'verGuardia') return this.abrir({ tipo: 'guardia', mensaje: '' });
    if (nueva && posible?.tipo === 'verCuarto') return this.abrir({ tipo: 'ciudad', vista: 'cuarto', mensaje: '' });
    if (nueva && posible?.tipo === 'verCampana') return this.abrir({ tipo: 'campana', de: posible.de, vista: posible.vista, ...(posible.dato === undefined ? {} : { dato: posible.dato }), mensaje: '' });
    if (nueva && posible?.tipo === 'verCabildo') return this.abrir({ tipo: 'cabildo', vista: 'mesa', mensaje: '' });
    if (nueva && posible?.tipo === 'verCruce') return this.abrir({ tipo: 'cruce', mensaje: '' });
    if (nueva && posible?.tipo === 'verPersona') return this.abrir({ tipo: 'persona', persona: posible.persona, paginas: null, pagina: 0, mensaje: '' });
    if (nueva && posible?.tipo === 'verHijo') return this.abrir({ tipo: 'hijo', hijo: posible.hijo, paginas: null, pagina: 0, mensaje: '', nombre: '' });
    if (nueva && posible?.tipo === 'verPelea') return this.abrir({ tipo: 'pelea', mensaje: '' });
    if (nueva && m.jugador.durmiendo) {
      this.pedido({ tipo: 'despertar' });
      this.esperaSoltar = true;
      accion = false;
    }

    const durmiendo = m.jugador.durmiendo;
    this.atender(avanzar(m, { dir, accion, agachado: this.quiereAgacharse(), corre: this.quiereCorrer() }, ms / 1000));
    if (durmiendo !== m.jugador.durmiendo) guardarPartida(m);
    posible = accionPosible(m);
    // Terminada la charla, la cámara vuelve de a poco.
    this.deslizar(ms);
    this.mostrarMundo(ms, posible, accion);
    this.saludar();
  }

  /** Agachado: lo que quedó puesto con un toque, o la tecla apretada. */
  private quiereAgacharse(): boolean {
    return this.agachadoFijo || (ajustes().sostener === 'mantener' && this.teclado.apretada('agacharse'));
  }

  /** La palanca a fondo corre, o galopa si se va montado. */
  private quiereCorrer(): boolean {
    const { aire } = this.mundo.jugador;
    if (!this.palanca.activa || aire >= RESPIRO) this.jadea = false;
    else if (aire === 0) this.jadea = true;
    const tecla = ajustes().sostener === 'tocar' ? this.corriendo : this.teclado.apretada('correr');
    return tecla || (this.palanca.corre && (!this.jadea || !!montado(this.mundo)));
  }

  /** El botón o el gesto de volver del teléfono: cierra lo que esté abierto. Andando abre la pausa, que no pierde nada. */
  private atras(): void {
    if (this.enPausa || this.menu || this.mapa || this.mesa || this.estado || this.colocando) this.tecla('volver');
    else this.abrirPausa();
  }

  /** Modo colocar: se camina para mover la silueta; la acción la planta. */
  private ubicar(clase: ClaseObra, dir: Punto, planta: boolean, ms: number): void {
    const m = this.mundo;
    if (m.muerte || m.jugador.durmiendo) return this.dejarDeColocar();
    this.atender(avanzar(m, { dir, accion: false, agachado: this.quiereAgacharse(), corre: this.quiereCorrer() }, ms / 1000));
    const lugar = puedePlantar(m, clase, lugarColocar(m, clase), this.manera);
    if (planta) {
      this.esperaSoltar = true;
      if (lugar.motivo === null) {
        const { ok, dicho } = this.pedido({ tipo: 'plantar', obra: clase, pos: lugar.pos, ...(this.manera ? { manera: this.manera } : null) });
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
    this.oido.avisos(this.mundo, avisos);
    for (const a of avisos) {
      switch (a.tipo) {
        case 'cartel': this.hud.cartel(a.texto, !!this.mundo.faena); break;
        case 'consiguio': this.hud.cartel(`Conseguiste: ${NOMBRE_ARTICULO[a.articulo]}${a.cantidad > 1 ? ` ×${a.cantidad}` : ''}`); break;
        case 'grito': this.gritar(a.donde, a.texto || fraseGrito(this.mundo)); break;
        case 'disparo':
          if (!a.canon) { this.ambiente.disparo(a.desde, a.hasta, a.acerto); break; }
          this.actores.campana.disparo(a.desde, a.hasta, true);
          // La bala levanta tierra donde pica.
          for (const dx of [-12, 0, 12]) this.salpicar(a.hasta, dx, dx ? 2 : 8, 480, 10).setTint(rgb(P.tierraLuz));
          if (Math.hypot(a.hasta.x - this.mundo.jugador.pos.x, a.hasta.y - this.mundo.jugador.pos.y) < 120) this.ambiente.sacudir();
          break;
        case 'pastoSeMueve': this.ambiente.moverPasto(a.donde, this.actores.fijas); break;
        case 'herida':
        case 'picadura': this.ambiente.herir(); break;
        case 'tiro': this.ambiente.volar(a.que, a.desde, a.hasta); break;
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
          this.salpicar(a.donde, 0, 8, 500, 0).setTint(rgb(P.rojo));
          break;
        case 'chapuzon': for (const dx of [-14, -5, 5, 14]) this.salpicar(a.donde, dx, 4 + (Math.abs(dx) < 10 ? 4 : 0), 420, 8); break;
        case 'corcovo': this.ambiente.sacudir(); break;
        case 'relincho': this.criaturas.globo(a.donde, '¡Hiii!'); break;
        case 'llegada': break;
        case 'murio': guardarPartida(this.mundo); break;
      }
    }
  }

  private salpicar(donde: Punto, dx: number, alto: number, ms: number, sube: number): Phaser.GameObjects.Image {
    const e = enPantalla(donde);
    return this.ambiente.efecto('salpica', e.x + dx, e.y - alto, ms, sube);
  }

  private gritar(donde: Punto, dicho: string, sube = 0, dura = 2200): void {
    const e = enPantalla(donde);
    const medir = medidor(this);
    const renglones = envolver(dicho, 130, medir);
    const an = Math.ceil(Math.max(...renglones.map(medir))) + 10;
    const al = renglones.length * 11 + 6;
    const x = Math.round(e.x - an / 2);
    const y = e.y - 46 - al - sube;
    const g = this.grito.fondo.clear().setVisible(true);
    caja(g, x, y, an, al, P.cal, P.linea);
    g.fillStyle(rgb(P.linea)).fillRect(e.x - 1, y + al, 2, 3);
    this.grito.texto.setText(renglones.join('\n')).setPosition(x + 5, y + 1).setVisible(true);
    this.grito.queda = dura;
  }

  /** Quien está cerca saluda al verte pasar, en un globo: no abre nada ni frena. Uno por vez. */
  private saludar(): void {
    const m = this.mundo, yo = m.jugador.pos;
    if (m.muerte || m.jugador.durmiendo || m.cobrador || m.pinas) return;
    const a = (p: Punto): number => Math.hypot(p.x - yo.x, p.y - yo.y);
    const gente: { clave: string; dist: number; pos: Punto; quien: Quien; oficio: string }[] = [];
    for (const v of m.vecinos) if (v.presente) gente.push({ clave: `vecino:${v.quien}`, dist: a(v.pos), pos: v.pos, quien: { tipo: 'vecino', id: v.quien }, oficio: v.quien });
    for (const g of m.gente) if (a(g.pos) < 200) gente.push({ clave: `sitio:${g.quien}`, dist: a(g.pos), pos: g.pos, quien: { tipo: 'sitio', id: g.quien }, oficio: g.oficio });
    // Con alguien del pago que no se conoce no hay saludo: primero hay que presentarse.
    for (const p of m.personas) if (p.pos && p.conocio >= 0 && a(p.pos) < 200) gente.push({ clave: `persona:${p.id}`, dist: a(p.pos), pos: p.pos, quien: { tipo: 'persona', id: p.id }, oficio: '' });
    const clave = quienSaluda(this.saludos, gente, this.reloj);
    const q = gente.find((g) => g.clave === clave);
    if (!q || this.grito.queda > 0) return;
    // Por arriba de cualquier cabeza que el globo taparía.
    const de = enPantalla(q.pos);
    let sube = 0;
    for (const o of gente) {
      if (o === q) continue;
      const e = enPantalla(o.pos);
      if (Math.abs(e.x - de.x) < 70 && e.y < de.y - 20 && e.y > de.y - 90) sube = Math.max(sube, de.y - e.y);
    }
    this.gritar(q.pos, saludoCorto(m, q.quien, q.oficio, this.reloj / 977 + q.pos.x), sube, SALUDO.dura);
  }

  /** Hacia dónde mira quien trabaja: la vaca, el árbol o la obra. */
  private mirando(a: AccionPosible | null): Punto | null {
    const m = this.mundo;
    // En las faenas se camina casi todo el tiempo: solo se mira al animal cuando se lo trabaja quieto.
    const f = m.faena;
    if (a?.tipo === 'faena') return f && f.clase !== 'trigo' && f.paso !== 'enlazar' && f.paso !== 'arrinconar' && f.paso !== 'arrimar' ? f.bestias[f.hechos]?.pos ?? null : null;
    if (a?.tipo === 'gesta') return apuntando(m);
    if (a?.tipo === 'carnear') return m.vacas.find((v) => v.estado === 'muerta' && Math.hypot(v.pos.x - m.jugador.pos.x, v.pos.y - m.jugador.pos.y) < 40)?.pos ?? null;
    if (a?.tipo === 'cazar') return m.bichos.find((b) => b.id === a.bicho)?.pos ?? null;
    if (a?.tipo !== 'trabajar') return null;
    if (a.tarea === 'talar' || a.tarea === 'paja' || a.tarea === 'piedra' || a.tarea === 'ramas') return objeto(a.id) ?? null;
    if (a.tarea === 'marcar') return m.vacas.find((v) => v.id === a.id)?.pos ?? null;
    return m.obras.find((o) => o.id === a.id)?.pos ?? null;
  }

  private mostrarMundo(ms: number, posible: AccionPosible | null, accion: boolean): void {
    const m = this.mundo;
    const j = m.jugador;
    rumbos.correr();
    this.enfocar();
    const vista = this.vista();
    this.hachazo = Math.max(0, this.hachazo - ms);
    const haciendo = accion ? posible : null;
    this.actores.actualizar(m, this.reloj, herramienta(haciendo, this.hachazo > 0), this.mirando(haciendo), vista);
    this.paisaje.actualizar(m, ms, this.reloj, this.estado?.tipo === 'monton' ? this.estado.monton : null);
    this.criaturas.actualizar(m, ms, this.reloj, this.reducido, this.actores.vacas);
    this.vida.actualizar(m, vista);
    let lugar: { pos: Punto; motivo: string | null } | null = null;
    if (this.colocando) {
      lugar = puedePlantar(m, this.colocando, lugarColocar(m, this.colocando), this.manera);
      this.paisaje.colocar(m.minuto, this.colocando, lugar.pos, lugar.motivo === null, this.manera);
    }
    this.ambiente.actualizar(m, ms, this.actores.fijas);
    if (ms) this.oido.accion(m, posible, accion, ms);
    this.oido.cuadro(m, ms, this.reloj, { fuegos: this.actores.fijas.de('fogon'), rayos: this.ambiente.rayos });
    this.dibujarTrazos(posible, accion);

    this.grito.queda -= ms;
    if (this.grito.queda <= 0) { this.grito.fondo.setVisible(false); this.grito.texto.setVisible(false); }
    if (j.durmiendo) {
      this.ronquido += ms;
      if (this.ronquido > 900) { this.ronquido = 0; const e = enPantalla(j.pos); this.ambiente.letra('z', e.x + 10, e.y - 22, P.hueso); }
    }

    const ancha = this.palanca.escala > 1 ? '-grande' : '';
    this.aro.setTexture(`aro${ancha}`).setVisible(this.palanca.activa).setPosition(this.palanca.origen.x, this.palanca.origen.y);
    this.perilla.setTexture(this.palanca.corre ? 'perilla-corre' : 'perilla').setVisible(this.palanca.activa).setPosition(this.palanca.punta.x, this.palanca.punta.y);

    const apuntando = accion && (posible?.tipo === 'enlazar' || posible?.tipo === 'enlazarCaballo') && posible.punteria > 0;
    // Caído de sueño no se puede despertar hasta reponer un poco: hay que decirlo.
    const dormido = j.cuerpo.sueno < DORMIR.minimo ? 'Te caíste de sueño. Dormís un rato'
      : this.tactil ? 'Dormís. Movete para despertarte' : 'Dormís. Despertarte';
    const salir = this.tactil ? 'La bolsa cancela' : 'Esc: cancelar';
    const colocar = lugar && this.colocando
      ? `${lugar.motivo === null ? `Plantar ${laObra(this.colocando)} acá` : `${lugar.motivo.replace(/\.$/, '')}. Movete`}. ${salir}`
      : '';
    // Andando a caballo, bajarse y mirarlo son de siempre: se anuncian al montar y después no tapan el camino.
    const callado = !this.ensena && !this.tactil && !!montado(m);
    const rotulo = m.muerte ? '' : colocar || (j.durmiendo ? dormido : posible && !(callado && posible.tipo === 'bajarse') ? rotuloAccion(m, posible, apuntando) : '');
    const alLado = m.muerte || callado || j.durmiendo || this.colocando || posible?.tipo === 'jineteada' ? null : this.alLado();
    const obra = alLado && !(alLado.tipo === 'obra' && posible?.tipo === 'verObra') ? alLado.rotulo : '';
    // La primera ayuda la da Sabina, sin frenar el juego.
    const frase = Math.floor((m.minuto - m.vida.nacio) / MINUTOS_POR_SEGUNDO / FRASE);
    // Se la oye de cerca: lejos del rancho no hay quien hable.
    const cerca = Math.hypot(j.pos.x - PUESTOS.curandera.x, j.pos.y - PUESTOS.curandera.y) < 200;
    const conAyudas = ajustes().ayudas === 'si';
    const ayuda = conAyudas && !m.tumbas.length && !m.muerte && !j.durmiendo && cerca ? ayudaDeSabina(this.tactil)[frase] : undefined;
    if (!this.enseno && montado(m) && posible?.tipo !== 'jineteada') { this.enseno = true; this.ensena = 9000; }
    this.ensena = Math.max(0, this.ensena - ms);
    const deACaballo = !conAyudas || !this.ensena || !montado(m) ? null : this.tactil ? 'Con la palanca a fondo galopa. Con la herradura te bajás o le silbás.'
      : `${teclaDe('correr')}: galopar. ${teclaDe('montar')}: bajarte o silbarle. ${teclaDe('obra')}: ver el caballo. ${teclaDe('mapa')}: mapa.`;
    // Con el cuadro de charla abajo no se anuncia nada más.
    const charlando = !!this.ventana.hablando;
    this.hud.decir(charlando ? null : ayuda ? `Sabina: ${ayuda}` : deACaballo);
    this.hud.actualizar(m, ms, charlando ? { rotulo: '', obra: '', activa: false, agachado: j.agachado, fija: false } : { rotulo, obra, activa: !!posible || j.durmiendo || lugar?.motivo === null, agachado: j.agachado, fija: this.enganche.activo }, this.reducido);
  }

  private vista(): Vista {
    const { scrollX, scrollY } = this.cameras.main;
    return { x: scrollX, y: scrollY, an: this.scale.width, al: this.scale.height };
  }
  /** Pide el suelo de alrededor. Devuelve si lo que se ve ya está. */
  private cargarSuelo(): boolean {
    this.suelo.actualizar(this.vista(), fecha(this.mundo).anio);
    return this.suelo.listo;
  }

  /** Cámara centrada en el personaje. */
  private enfocar(): void {
    const { width: an, height: al } = this.scale;
    const pos = enPantalla(this.mundo.jugador.pos);
    const t = this.ambiente.temblor();
    // Con vino encima, el campo se mece apenas, siempre en píxeles enteros.
    const mareo = this.mundo.jugador.males.borracho !== undefined && !this.reducido && !this.mundo.muerte;
    const vx = mareo ? Math.round(Math.sin(this.reloj / 900) * 3) : 0;
    const vy = mareo ? Math.round(Math.sin(this.reloj / 1400) * 2) : 0;
    const alto = montado(this.mundo) ? 24 : 16;
    if (this.reducido) this.corrida = this.haciaLaCharla();
    this.cameras.main.setScroll(pos.x + vx - Math.floor(an / 2) + t.x + Math.round(this.corrida.x), pos.y - alto + vy - Math.floor(al / 2) + t.y + Math.round(this.corrida.y));
  }

  /** Cuánto hay que correr la cámara para que en la charla se vean los dos arriba del cuadro. Sin charla, nada. */
  private haciaLaCharla(): Punto {
    const h = this.estado ? this.ventana.hablando : null;
    if (!h) return { x: 0, y: 0 };
    const { width: an, height: al } = this.scale;
    const yo = enPantalla(this.mundo.jugador.pos), alto = montado(this.mundo) ? 24 : 16;
    const otro = h.pos ? enPantalla(h.pos) : yo;
    // Si quedó lejos no se lo persigue: se mira a quien juega.
    const cerca = Math.abs(otro.x - yo.x) < an * 0.6 && Math.abs(otro.y - yo.y) < h.arriba * 0.6;
    const medio = cerca ? { x: (yo.x + otro.x) / 2, y: (yo.y - alto + otro.y - 16) / 2 } : { x: yo.x, y: yo.y - alto };
    return { x: Math.round(medio.x - yo.x), y: Math.round(medio.y - (yo.y - alto) + (al / 2 - h.arriba / 2)) };
  }

  /** La cámara va y vuelve de a poco. Devuelve si todavía se está moviendo. */
  private deslizar(ms: number): boolean {
    const a = this.haciaLaCharla(), c = this.corrida;
    const dx = a.x - c.x, dy = a.y - c.y;
    if (!dx && !dy) return false;
    const k = this.reducido ? 1 : Math.min(1, ms / 90);
    this.corrida = { x: Math.abs(dx) < 1 ? a.x : c.x + dx * k, y: Math.abs(dy) < 1 ? a.y : c.y + dy * k };
    return true;
  }

  /** El lazo, el medidor de puntería, los avances y la mira de los peones. */
  private dibujarTrazos(posible: AccionPosible | null, accion: boolean): void {
    const m = this.mundo;
    const j = m.jugador;
    const { x, y } = enPantalla(j.pos);
    const lazo = this.lazo.clear().setDepth(hondo(j.pos) + 0.4);
    const g = this.medidores.clear();

    const arriba = montado(m);
    // De a caballo, la mano que tira el lazo queda más alta.
    const mano = arriba ? 34 : 15;
    const vaca = m.vacas.find((v) => v.estado === 'enlazada');
    const bagual = m.caballos.find((c) => c.estado === 'enlazado');
    const enlazado = vaca ? { p: vaca.pos, k: `vaca-${vaca.id}`, adelante: 12, alto: 15 } : bagual ? { p: bagual.pos, k: `caballo-${bagual.id}`, adelante: 13, alto: 25 } : null;
    const e = enlazado && enPantalla(enlazado.p), d = enlazado && delCuerpo(rumbos.ver(enlazado.k), enlazado.adelante, 0, enlazado.alto);
    const cuello = e && d ? { x: e.x + d.x, y: e.y + d.y } : null;
    if (cuello) {
      const lado = cuello.x >= x ? 1 : -1;
      this.soga(lazo, { x: x + lado * 6, y: y - mano }, cuello, posible?.tipo === 'sujetar' || posible?.tipo === 'sujetarCaballo' ? 0 : 7);
      this.anillo(lazo, cuello.x, cuello.y + 1, 4, 5);
    }

    if (posible?.tipo === 'enlazar' || posible?.tipo === 'enlazarCaballo') {
      const blanco = posible.tipo === 'enlazar' ? m.vacas.find((v) => v.id === posible.vaca)?.pos : elCaballo(m, posible.caballo)?.pos;
      if (blanco) {
        // Marca sobre el animal al que se le tira.
        const e = enPantalla(blanco), vx = e.x, vy = e.y - (posible.tipo === 'enlazar' ? 42 : 58);
        g.fillStyle(rgb(P.linea)).fillRect(vx - 4, vy - 1, 9, 3).fillRect(vx - 2, vy + 2, 5, 2).fillRect(vx - 1, vy + 4, 3, 1);
        g.fillStyle(rgb(P.flor)).fillRect(vx - 3, vy, 7, 1).fillRect(vx - 2, vy + 1, 5, 1).fillRect(vx - 1, vy + 2, 3, 1).fillRect(vx, vy + 3, 1, 1);
      }
      if (accion && posible.punteria > 0) {
        const giro = [-2, 0, 2, 0][Math.floor(this.reloj / 90) % 4]!;
        const sube = mano - 15;
        this.anillo(lazo, x + giro, y - 45 - sube, 10, 4);
        this.soga(lazo, { x, y: y - 18 - sube }, { x: x + giro, y: y - 41 - sube }, 0);
        // La franja clara es donde conviene soltar (los mismos límites que usa el lazo). Con vino encima se achica.
        const mareo = j.males.borracho === undefined ? 0 : VINO.franja;
        const [desde, hasta] = franjaLazo(m);
        this.medidor(g, x, y - 64 - sube, desde + mareo, hasta - mareo, posible.punteria);
      }
    }

    if (posible?.tipo === 'faena') this.trazosFaena(posible, lazo, g, x, y);

    // El pulso va y viene: se aprieta cuando está en la franja clara.
    if (posible?.tipo === 'compas' || posible?.tipo === 'jineteada') {
      const doma = posible.tipo === 'jineteada';
      const mareo = doma && j.males.borracho !== undefined ? VINO.franja : 0;
      const [desde, hasta] = doma ? CABALLO.franja : VENDIMIA.franja;
      const by = y - (doma ? 84 : 58);
      this.medidor(g, x, by, desde! + mareo, hasta! - mareo, posible.pulso);
      caja(g, x - 17, by + 11, 34, 5, P.maderaHonda, P.linea);
      g.fillStyle(rgb(P.pajaLuz)).fillRect(x - 16, by + 12, Math.round(32 * posible.avance), 3);
      // Las sacudidas que todavía se aguantan.
      if (posible.tipo === 'jineteada') for (let i = 0; i < fallasMax(m, CABALLO.fallas); i++) caja(g, x + 21 + i * 6, by + 11, 5, 5, i < fallasMax(m, CABALLO.fallas) - posible.fallas ? P.rojo : P.maderaHonda, P.linea);
    }

    this.avisarCaidas(g);

    const avance = posible && (posible.tipo === 'carnear' || posible.tipo === 'cazar' || posible.tipo === 'ayudar' || posible.tipo === 'enterrar' || posible.tipo === 'trabajar') ? posible.avance : 0;
    if (avance > 0 && avance < 1) {
      caja(g, x - 17, y - 52, 34, 7, P.maderaHonda, P.linea);
      g.fillStyle(rgb(P.pajaLuz)).fillRect(x - 16, y - 51, Math.round(32 * avance), 5);
    }

    for (const p of m.peones) {
      if (p.estado !== 'apunta') continue;
      // Puntos que van llenando el camino del tiro: cuando llegan, dispara.
      const q = enPantalla(p.pos), de = { x: q.x, y: q.y - 17 };
      const a = { x, y: y - 17 };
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
      const arriba = q.y - 38;
      caja(g, de.x - 11, arriba, 22, 5, P.maderaHonda, P.linea);
      g.fillStyle(rgb(P.rojo)).fillRect(de.x - 10, arriba + 1, Math.round(20 * p.apunta), 3);
    }
  }

  /** El pulso y lo que va de la faena, y el lazo entre la mano y el ternero. */
  private trazosFaena(a: Extract<AccionPosible, { tipo: 'faena' }>, lazo: Phaser.GameObjects.Graphics, g: Phaser.GameObjects.Graphics, x: number, y: number): void {
    const f = this.mundo.faena;
    if (!f) return;
    const b = f.bestias[f.hechos];
    if (f.clase === 'yerra' && b) {
      const e = enPantalla(b.pos), d = delCuerpo(rumbos.ver(`faena-${f.hechos}`), 8, 0, 10), bx = e.x + d.x, by = e.y + d.y;
      if (f.paso === 'enlazar' && a.pulso !== null) {
        const giro = [-2, 0, 2, 0][Math.floor(this.reloj / 90) % 4]!;
        this.anillo(lazo, x + giro, y - 45, 10, 4);
        this.soga(lazo, { x, y: y - 18 }, { x: x + giro, y: y - 41 }, 0);
      } else if (f.paso !== 'enlazar') {
        // Tirante cuando tira; con panza cuando afloja.
        this.soga(lazo, { x: x + (bx >= x ? 6 : -6), y: y - 15 }, { x: bx, y: by }, f.paso === 'voltear' && f.fuerza > 0.5 ? 0 : 6);
        if (f.paso === 'voltear') this.anillo(lazo, bx, by + 1, 4, 4);
      }
    }
    // Por dónde sigue la hilera, o a qué animal hay que ir.
    const meta = f.clase === 'trigo' && f.paso === 'segar' ? trozo(f, segados(f)) : f.clase === 'tambo' ? buscado(f) : null;
    if (meta) {
      const e = enPantalla(meta), tx = e.x;
      const ty = e.y - (f.clase === 'trigo' ? 26 : 46) - (Math.floor(this.reloj / 400) % 2);
      lazo.fillStyle(rgb(P.linea));
      for (let i = 0; i < 6; i++) lazo.fillRect(tx - 6 + i, ty - 1 + i, 13 - i * 2, 2);
      lazo.fillStyle(rgb(P.pajaLuz));
      for (let i = 0; i < 5; i++) lazo.fillRect(tx - 4 + i, ty + i, 9 - i * 2, 1);
    }
    if (f.clase === 'trigo' && f.paso === 'aventar' && f.fuerza > 0.3) {
      // El viento se ve en la paja que vuela: cuanto más sopla, más paja y más lejos.
      const c = enPantalla(era(f));
      const van = Math.round(f.fuerza * 26);
      for (let i = 0; i < van; i++) {
        const t = ((this.reducido ? 0 : this.reloj) / 1100 + i * 0.381) % 1;
        const px = Math.round(c.x - 34 + ((i * 17) % 50) + t * 120 * f.fuerza);
        const py = Math.round(c.y - 6 + ((i * 23) % 24) - Math.sin(t * Math.PI) * (14 + (i % 5) * 4));
        lazo.fillStyle(rgb(i % 3 ? P.pajaLuz : P.paja)).fillRect(px, py, i % 2 ? 3 : 2, 1);
      }
    }
    const arriba = y - (montado(this.mundo) ? 84 : 58);
    if (a.pulso !== null) this.medidor(g, x, arriba, a.franja[0], a.franja[1], a.pulso);
    if (a.avance > 0) {
      caja(g, x - 17, arriba + 11, 34, 5, P.maderaHonda, P.linea);
      g.fillStyle(rgb(P.pajaLuz)).fillRect(x - 16, arriba + 12, Math.round(32 * a.avance), 3);
    }
  }

  /** El árbol que cruje: la franja donde va a caer y una flecha hacia ese lado. */
  private avisarCaidas(g: Phaser.GameObjects.Graphics): void {
    const suelo = this.sombras.clear();
    for (const a of this.mundo.arboles) {
      if (a.estado !== 'cayendo') continue;
      const q = objeto(a.objeto);
      if (!q) continue;
      const desde = a.lado > 0 ? q.x : q.x - TALA.largo;
      const franja = { x0: desde, x1: desde + TALA.largo, y0: q.y - TALA.ancho, y1: q.y + TALA.ancho };
      suelo.fillStyle(rgb(P.rojo), 0.4);
      filasDe(franja, (x, y, an) => { suelo.fillRect(x, y, an, 1); });
      suelo.fillStyle(rgb(P.flor));
      bordeDe(franja, (x, y, an) => { if (y % 4 < 2) suelo.fillRect(x, y, an, 1); });
      // La flecha, arriba de todo: se ve aunque sea de noche. Al este es abajo a la derecha.
      const punta = enPantalla({ x: q.x + a.lado * (TALA.largo - 4), y: q.y }, 11);
      for (const [color, borde] of [[P.linea, 1], [P.flor, 0]] as const) {
        g.fillStyle(rgb(color));
        for (let i = -borde; i <= 9 + borde; i++) {
          const y = punta.y - a.lado * (i >> 1);
          g.fillRect(punta.x - a.lado * i, y - 2 - borde, 1, 4 + borde * 2);
        }
        // La punta, en ángulo recto: una pata horizontal y una parada.
        g.fillRect(Math.min(punta.x, punta.x - a.lado * 9) - borde, punta.y - 1 - borde, 10 + borde * 2, 3 + borde * 2);
        g.fillRect(punta.x - 1 - borde, Math.min(punta.y, punta.y - a.lado * 8) - borde, 3 + borde * 2, 9 + borde * 2);
      }
    }
  }

  /** Barra de 64 con la franja buena más clara y la aguja en su lugar. */
  private medidor(g: Phaser.GameObjects.Graphics, x: number, y: number, desde: number, hasta: number, aguja: number): void {
    const an = 64;
    const bx = x - an / 2;
    caja(g, bx - 1, y - 1, an + 2, 9, P.maderaHonda, P.linea);
    const a = Math.round(an * desde);
    caja(g, bx + a, y, Math.round(an * hasta) - a, 7, P.pastoLuz, P.hueso);
    caja(g, bx + Math.round((an - 3) * aguja) - 1, y - 3, 5, 13, P.flor, P.linea);
  }

  /** Soga de píxeles entre dos puntos, con la panza que hace al aflojarse. */
  private soga(g: Phaser.GameObjects.Graphics, a: Punto, b: Punto, panza: number): void {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y) + panza)));
    // Primero toda la sombra: si no, en un tramo parado la de cada punto tapa al siguiente.
    for (const [color, baja] of [[P.linea, 1], [P.pajaLuz, 0]] as const) {
      g.fillStyle(rgb(color));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        g.fillRect(Math.round(a.x + (b.x - a.x) * t), Math.round(a.y + (b.y - a.y) * t + panza * 4 * t * (1 - t)) + baja, 1, 1);
      }
    }
  }

  private anillo(g: Phaser.GameObjects.Graphics, x: number, y: number, rx: number, ry: number): void {
    g.fillStyle(rgb(P.pajaLuz));
    for (let i = 0; i < 24; i++) g.fillRect(x + Math.round(Math.cos((i * Math.PI) / 12) * rx), y + Math.round(Math.sin((i * Math.PI) / 12) * ry), 1, 1);
  }

  private crearPalanca(): void {
    const disco = (clave: string, radio: number, relleno: number, borde: number, adentro = 0): Phaser.GameObjects.Image => {
      const d = radio * 2 + 1;
      const l = new Lienzo(d, d);
      l.elipse(0, 0, d, d, borde);
      l.elipse(1, 1, d - 2, d - 2, relleno);
      if (adentro) {
        const a = adentro * 2 + 1;
        l.elipse(radio - adentro, radio - adentro, a, a, borde);
        l.elipse(radio - adentro + 1, radio - adentro + 1, a - 2, a - 2, relleno);
      }
      textura(this, clave, l);
      return this.add.image(0, 0, clave).setScrollFactor(0).setDepth(1e6 - 1).setVisible(false);
    };
    disco('aro-grande', Math.round(RADIO_PALANCA * 1.5), SOMBRA, P.hueso, Math.round(RADIO_PASEO * 1.5)).destroy();
    this.aro = disco('aro', RADIO_PALANCA, SOMBRA, P.hueso, RADIO_PASEO);
    disco('perilla-corre', 7, P.pajaLuz, P.linea).destroy();
    this.perilla = disco('perilla', 7, P.cal, P.linea);
  }
}
