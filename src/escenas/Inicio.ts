/** La portada: seguir, empezar, y llevarse o abrir una copia. Lo que pisa una partida pide confirmación. */
import motor from 'motor-phaser';
import { conectarTeclado } from '../plataforma/entrada.ts';
import { alCambiarManera, conDedo, recienCambio } from '../plataforma/tacto.ts';
import { medirPantalla } from '../plataforma/pantalla.ts';
import { abrirCopia, bajarCopia, guardarPartida } from '../plataforma/partida.ts';
import { INICIO } from '../sim/mapa.ts';
import { MESES, fechaDe } from '../sim/tiempo.ts';
import type { Mundo } from '../sim/tipos.ts';
import type { Panel } from './paneles.ts';
import { medidor, texto } from './dibujo.ts';
import { P } from '../arte/paleta.ts';
import { Ventana } from './Ventana.ts';
import { Suelo } from './Zonas.ts';

export class Inicio extends motor.Scene {
  private ventana!: Ventana;
  private suelo!: Suelo;
  private confirma: 'nueva' | 'copia' | null = null;
  /** La partida del archivo recién abierto, todavía sin aceptar. */
  private copia: Mundo | null = null;
  private mensaje = '';
  private cartel: Phaser.GameObjects.BitmapText[] = [];

  constructor() {
    super('inicio');
  }

  create(): void {
    this.confirma = this.copia = null;
    this.mensaje = '';
    this.cartel = [];
    this.cameras.main.setRoundPixels(true);
    this.suelo = new Suelo(this);
    const css = (): number => medirPantalla(this.game.canvas.parentElement!).zoom / (window.devicePixelRatio || 1);
    this.ventana = new Ventana(this, () => (conDedo() ? Math.max(20, Math.ceil(40 / css())) : 20));

    const enfocar = (): void => {
      const { width: an, height: al } = this.scale;
      const centro = this.actual()?.jugador.pos ?? INICIO;
      this.cameras.main.setScroll(Math.round(centro.x - an / 2), Math.round(centro.y - al / 2));
    };
    const redibujar = (): void => { enfocar(); this.ventana.redibujar(); this.titular(); };
    const teclado = conectarTeclado((a) => {
      if (a === 'volver' && this.confirma) return this.elegir('no', false);
      const id = this.ventana.tecla(a);
      if (id) this.elegir(id, false);
    });
    const dejar = alCambiarManera(redibujar);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (recienCambio()) return;
      const id = this.ventana.pulsar(p.x, p.y);
      if (id) this.elegir(id, true);
    });
    this.scale.on('resize', redibujar);
    this.events.once('shutdown', () => {
      teclado.cerrar();
      dejar();
      this.scale.off('resize', redibujar);
      this.input.off('pointerdown');
      this.ventana.cerrar();
    });
    enfocar();
    this.mostrar(true);
  }

  private mostrar(nuevo: boolean): void {
    this.ventana.mostrar({ ...this.panel(), angosto: true }, nuevo);
    this.titular();
  }

  /** El nombre del juego, grande y al medio de lo que queda libre arriba del panel. */
  private titular(): void {
    for (const t of this.cartel) t.destroy();
    this.cartel = [];
    const nombre = 'El Gaucho', libre = this.ventana.lugar?.y ?? 0, ancho = medidor(this)(nombre);
    // Las mayúsculas miden 7 de alto.
    const k = Math.min(5, Math.floor((this.scale.width * 0.8) / ancho), Math.floor((libre - 10) / 9));
    if (k < 2) return;
    const x = Math.floor((this.scale.width - ancho * k) / 2), y = Math.floor((libre - 7 * k) / 2) - 3 * k;
    this.cartel = ([[k, P.linea], [0, P.pajaLuz]] as const).map(([d, color], i) => texto(this, x + d, y + d, nombre, color).setScale(k).setScrollFactor(0).setDepth(3e6 + i));
  }

  update(): void {
    const { scrollX, scrollY } = this.cameras.main;
    const m = this.actual();
    this.suelo.actualizar({ x: scrollX, y: scrollY, an: this.scale.width, al: this.scale.height }, m ? fechaDe(m.minuto).anio : 1797);
  }

  private actual(): Mundo | null {
    return this.registry.get('mundo') as Mundo | null;
  }

  private panel(): Panel {
    const m = this.actual();
    const cuando = (q: Mundo): string => { const f = fechaDe(q.minuto); return `${q.nombre}, ${MESES[f.mes]} de ${f.anio}`; };
    if (m && this.confirma === 'nueva') return {
      titulo: '¿Empezar de nuevo?',
      parrafos: [{ texto: `Cuando salgas al campo se borra la partida de ${m.nombre}. Si la querés conservar, guardá antes una copia.`, tono: 'alerta' }],
      lista: [], pie: [{ id: 'no', rotulo: 'No, volver' }, { id: 'si', rotulo: 'Sí, de nuevo', destacado: true }], cerrar: false,
    };
    if (m && this.copia && this.confirma === 'copia') return {
      titulo: '¿Abrir la copia?',
      parrafos: [{ texto: `La copia es de ${cuando(this.copia)}.` }, { texto: `Reemplaza a la partida de ahora: ${cuando(m)}.`, tono: 'alerta' }],
      lista: [], pie: [{ id: 'no', rotulo: 'No, volver' }, { id: 'aceptar', rotulo: 'Sí, abrirla', destacado: true }], cerrar: false,
    };
    const aviso = this.mensaje ? [{ texto: this.mensaje, tono: 'alerta' as const }] : [];
    if (!m) return {
      titulo: 'Banda Oriental, 1797',
      parrafos: [{ texto: 'No sos nadie todavía.' }, ...aviso],
      lista: [], pie: [{ id: 'si', rotulo: 'Empezar', destacado: true }, { id: 'abrir', rotulo: 'Abrir una copia' }], cerrar: false,
    };
    return {
      titulo: 'Hay una partida empezada',
      parrafos: [{ texto: `${cuando(m)}.` }, ...aviso],
      lista: [
        { id: 'seguir', rotulo: 'Seguir' }, { id: 'nueva', rotulo: 'Empezar de nuevo' },
        { id: 'bajar', rotulo: 'Guardar una copia' }, { id: 'abrir', rotulo: 'Abrir una copia' },
      ],
      pie: [], cerrar: false,
    };
  }

  private elegir(id: string, conPuntero: boolean): void {
    if (id === 'seguir') return void this.scene.start('campo');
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
      if (!this.scene.isActive()) return;
      if (m && !this.actual()) return this.usar(m);
      this.copia = m;
      this.confirma = m ? 'copia' : null;
      this.mensaje = m ? '' : 'Ese archivo no es una partida de El Gaucho.';
      this.mostrar(true);
    });
    this.mostrar(id !== 'bajar');
  }

  private usar(m: Mundo): void {
    this.registry.set('mundo', m);
    this.registry.set('modo', 'nueva');
    this.registry.remove('borrador');
    guardarPartida(m);
    this.scene.start('campo');
  }
}
