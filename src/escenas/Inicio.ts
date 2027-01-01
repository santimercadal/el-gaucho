/** La portada: seguir, empezar, ajustar, y llevarse o abrir una copia. Lo que pisa una partida pide confirmación. */
import motor from 'motor-phaser';
import { alCambiarAjustes } from '../plataforma/ajustes.ts';
import { alVolverAtras } from '../plataforma/atras.ts';
import { conectarTeclado, type Accion } from '../plataforma/entrada.ts';
import { alCambiarManera, conDedo, recienCambio } from '../plataforma/tacto.ts';
import { medirPantalla } from '../plataforma/pantalla.ts';
import { ambientar, arrancarSonido, pausarSonido } from '../plataforma/sonido.ts';
import { mezclaDe } from './sonidos.ts';
import { abrirCopia, bajarCopia, guardarPartida } from '../plataforma/partida.ts';
import { dondeEstoy } from '../sim/carta.ts';
import { MESES, fechaDe } from '../sim/tiempo.ts';
import type { Mundo } from '../sim/tipos.ts';
import type { Panel } from './paneles.ts';
import { medidor, texto } from './dibujo.ts';
import { P } from '../arte/paleta.ts';
import { Pausa } from './Pausa.ts';
import { PortadaFondo } from './PortadaFondo.ts';
import { Ventana } from './Ventana.ts';

export class Inicio extends motor.Scene {
  private ventana!: Ventana;
  private fondo!: PortadaFondo;
  private ajustar: Pausa | null = null;
  private confirma: 'nueva' | 'copia' | null = null;
  /** La partida del archivo recién abierto, todavía sin aceptar. */
  private copia: Mundo | null = null;
  private mensaje = '';
  private cartel: Phaser.GameObjects.BitmapText[] = [];
  /** Deja de oír el botón de volver del teléfono: solo se atiende con algo abierto, para que en la portada salga. */
  private sinAtras: (() => void) | null = null;

  constructor() {
    super('inicio');
  }

  create(): void {
    this.confirma = this.copia = null;
    this.ajustar = null;
    this.sinAtras = null;
    this.mensaje = '';
    this.cartel = [];
    arrancarSonido();
    pausarSonido(false);
    this.cameras.main.setRoundPixels(true);
    this.fondo = new PortadaFondo(this);
    const css = (): number => medirPantalla(this.game.canvas.parentElement!).zoom / (window.devicePixelRatio || 1);
    this.ventana = new Ventana(this, () => (conDedo() ? Math.max(20, Math.ceil(44 / css())) : 20));
    this.ventana.sinVelo = true;

    const redibujar = (): void => {
      if (this.ajustar) this.ajustar.dibujar();
      else this.ventana.redibujar();
      this.acomodar();
    };
    const teclado = conectarTeclado((a) => this.tecla(a));
    const dejar = alCambiarManera(redibujar);
    const sinAjustes = alCambiarAjustes(redibujar);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (recienCambio()) return;
      if (this.ajustar) return this.ajustar.apretar(p.x, p.y);
      // El selector de archivos solo abre si se pide en el mismo toque: ese no espera a que se levante.
      if (this.ventana.apretar(p.x, p.y) === 'abrir') this.elegir('abrir', true);
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.ajustar) return this.ajustar.soltar(p.x, p.y);
      const id = this.ventana.soltar(p.x, p.y);
      if (id && id !== 'abrir') this.elegir(id, false);
    });
    this.scale.on('resize', redibujar);
    this.events.once('shutdown', () => {
      teclado.cerrar();
      dejar();
      sinAjustes();
      this.sinAtras?.();
      this.sinAtras = null;
      this.ajustar?.cerrar();
      this.ajustar = null;
      this.scale.off('resize', redibujar);
      this.input.off('pointerdown');
      this.input.off('pointerup');
      this.ventana.cerrar();
    });
    this.mostrar(true);
  }

  private tecla(a: Accion): void {
    if (this.ajustar) return this.ajustar.tecla(a);
    if (a === 'volver' && this.confirma) return this.elegir('no', false);
    const id = this.ventana.tecla(a);
    if (id) this.elegir(id, false);
  }

  private mostrar(nuevo: boolean): void {
    this.ventana.mostrar({ ...this.panel(), angosto: true, abajo: true }, nuevo);
    this.acomodar();
  }

  /** El campo y el nombre del juego, según lo que deje libre el panel. */
  private acomodar(): void {
    const libre = this.ajustar ? this.scale.height : this.ventana.lugar?.y ?? this.scale.height;
    this.fondo.acomodar(libre, this.minuto());
    this.titular(this.ajustar ? 0 : libre);
    if (this.confirma || this.ajustar) this.sinAtras ??= alVolverAtras(() => this.tecla('volver'));
    else { this.sinAtras?.(); this.sinAtras = null; }
  }

  /** El nombre del juego, grande, en lo alto de lo que queda libre arriba del panel. */
  private titular(libre: number): void {
    for (const t of this.cartel) t.destroy();
    this.cartel = [];
    const nombre = 'El Gaucho', ancho = medidor(this)(nombre);
    // Las mayúsculas miden 7 de alto.
    const k = Math.min(4, Math.floor((this.scale.width * 0.7) / ancho), Math.floor((libre - 10) / 12));
    if (k < 2) return;
    const x = Math.floor((this.scale.width - ancho * k) / 2), y = Math.floor((libre - 7 * k) * 0.3) - 3 * k;
    // Con contorno entero: se lee igual sobre el pasto claro que sobre una copa oscura.
    const o = Math.ceil(k / 2);
    const capas: [number, number, number][] = [[-o, -o, P.linea], [0, -o, P.linea], [o, -o, P.linea], [-o, 0, P.linea], [o, 0, P.linea], [-o, o, P.linea], [0, o, P.linea], [o, o, P.linea], [0, 2 * o, P.linea], [o, 2 * o, P.linea], [0, 0, P.pajaLuz]];
    this.cartel = capas.map(([dx, dy, color], i) => texto(this, x + dx, y + dy, nombre, color).setScale(k).setScrollFactor(0).setDepth(1e6 + i));
  }

  update(_: number, delta: number): void {
    const minuto = this.minuto();
    const f = fechaDe(minuto);
    this.fondo.actualizar(Math.min(delta, 50), minuto, this.actual() ? f.anio : 1797);
    // En la portada se oye el campo a esa hora, apenas.
    ambientar(mezclaDe({ hora: f.hora, luz: f.luz, estacion: f.estacion, clima: 'despejado', lluvia: 0, mojado: 0, fuerza: 0.2, rafaga: 0, adentro: false, ciudad: 0, arroyo: null, olas: null, fuego: null }));
  }

  /** La hora de la partida; sin partida, la del reloj de verdad. */
  private minuto(): number {
    return this.actual()?.minuto ?? new Date().getHours() * 60;
  }

  private actual(): Mundo | null {
    return this.registry.get('mundo') as Mundo | null;
  }

  private panel(): Panel {
    const m = this.actual();
    const cuando = (q: Mundo): string => { const f = fechaDe(q.minuto); return `${MESES[f.mes]!.replace(/^./, (c) => c.toUpperCase())} de ${f.anio}`; };
    if (m && this.confirma === 'nueva') return {
      titulo: '¿Empezar de nuevo?',
      parrafos: [{ texto: `Cuando salgas al campo se borra la partida de ${m.nombre}. Si la querés conservar, guardá antes una copia.`, tono: 'alerta' }],
      lista: [], pie: [{ id: 'no', rotulo: 'No, volver' }, { id: 'si', rotulo: 'Sí, de nuevo', destacado: true }], cerrar: false,
    };
    if (m && this.copia && this.confirma === 'copia') return {
      titulo: '¿Abrir la copia?',
      parrafos: [{ texto: `La copia es de ${this.copia.nombre}. ${cuando(this.copia)}.` }, { texto: `Reemplaza a la partida de ahora: ${m.nombre}. ${cuando(m)}.`, tono: 'alerta' }],
      lista: [], pie: [{ id: 'no', rotulo: 'No, volver' }, { id: 'aceptar', rotulo: 'Sí, abrirla', destacado: true }], cerrar: false,
    };
    const aviso = this.mensaje ? [{ texto: this.mensaje, tono: 'alerta' as const }] : [];
    if (!m) return {
      titulo: 'Banda Oriental, 1797',
      parrafos: [{ texto: 'No sos nadie todavía.' }, ...aviso],
      lista: [], pie: [{ id: 'si', rotulo: 'Empezar', destacado: true, solo: true }, { id: 'ajustes', rotulo: 'Ajustes' }, { id: 'abrir', rotulo: 'Abrir una copia' }], cerrar: false,
    };
    return {
      titulo: m.nombre,
      parrafos: [{ texto: `${cuando(m)} · ${dondeEstoy(m)}` }, ...aviso],
      lista: [], cerrar: false,
      pie: [
        { id: 'seguir', rotulo: 'Continuar', destacado: true, solo: true },
        { id: 'nueva', rotulo: 'Empezar de nuevo' }, { id: 'ajustes', rotulo: 'Ajustes' },
        { id: 'bajar', rotulo: 'Guardar una copia' }, { id: 'abrir', rotulo: 'Abrir una copia' },
      ],
    };
  }

  private abrirAjustes(): void {
    this.ventana.cerrar();
    this.ajustar = new Pausa(this, 'ajustes', {
      seguir: () => {
        this.ajustar?.cerrar();
        this.ajustar = null;
        this.mostrar(true);
      },
    });
    this.acomodar();
  }

  private elegir(id: string, conPuntero: boolean): void {
    if (id === 'seguir') return void this.scene.start('campo');
    if (id === 'ajustes') return this.abrirAjustes();
    if (id === 'si') {
      this.registry.set('modo', 'nueva');
      this.registry.remove('borrador');
      return void this.scene.start('creador');
    }
    if (id === 'aceptar' && this.copia) return this.usar(this.copia);
    this.mensaje = '';
    this.confirma = id === 'nueva' ? 'nueva' : null;
    if (id === 'no') this.copia = null;
    if (id === 'bajar') this.mensaje = bajarCopia(this.actual()!) ? 'Se bajó un archivo con tu partida. Guardalo bien.' : 'No se pudo armar la copia.';
    if (id === 'abrir') abrirCopia(conPuntero, (m) => {
      // El archivo puede llegar cuando ya no se está en la portada.
      if (!this.scene.isActive() || this.ajustar) return;
      if (m && !this.actual()) return this.usar(m);
      this.copia = m;
      this.confirma = m ? 'copia' : null;
      this.mensaje = m ? '' : 'Ese archivo no es una partida de El Gaucho.';
      this.mostrar(true);
    });
    this.mostrar(id !== 'bajar' && id !== 'abrir');
  }

  private usar(m: Mundo): void {
    this.registry.set('mundo', m);
    this.registry.set('modo', 'nueva');
    this.registry.remove('borrador');
    guardarPartida(m);
    this.scene.start('campo');
  }
}
