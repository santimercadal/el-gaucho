/** El juego: lee el Mundo, le manda órdenes y pedidos, y muestra lo que pasa. */
import motor from 'motor-phaser';
import { Lienzo, SOMBRA } from '../arte/lienzo.ts';
import { P } from '../arte/paleta.ts';
import { Palanca, RADIO_PALANCA, conectarTeclado, type Accion } from '../plataforma/entrada.ts';
import { medirPantalla } from '../plataforma/pantalla.ts';
import { faltaAvisarGuardado, guardarPartida, movimientoReducido, pedirPermanencia, seguirPartida } from '../plataforma/partida.ts';
import { fraseGrito, respuesta } from '../sim/charla.ts';
import { MUNDO_AL, MUNDO_AN, PUESTOS, TROZO, type Punto } from '../sim/mapa.ts';
import { accionPosible, avanzar, pedir } from '../sim/mundo.ts';
import { DORMIR, LAZO } from '../sim/numeros.ts';
import { MINUTOS_POR_SEGUNDO } from '../sim/tiempo.ts';
import type { AccionPosible, Aviso, Mundo, Orden, Pedido, PrendaCuerpo } from '../sim/tipos.ts';
import { Actores, SOBRE_NOCHE } from './Actores.ts';
import { Ambiente } from './Ambiente.ts';
import { TROZOS, claveSuelo } from './Carga.ts';
import { caja, medidor, rgb, texto, textura, texturaFigura } from './dibujo.ts';
import { Hud } from './Hud.ts';
import { adentro, envolver } from './logica.ts';
import { ayudaDeSabina, figuraDe, personaAlAzar, rotuloAccion } from './mundo-vista.ts';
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
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.palanca.arrastrar(p.id, p.x, p.y));
    const soltar = (p: Phaser.Input.Pointer): void => {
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
      const id = this.ventana.tecla(a);
      if (id) this.elegir(id);
      return;
    }
    if (a === 'volver') return this.irAlMenu();
    if (a === 'confirmar') this.pulso = true;
    if (a === 'bolsa' && !this.mundo.muerte) this.abrirBolsa();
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
      if (id) this.elegir(id);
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

  private abrirBolsa(): void {
    this.abrir({ tipo: 'bolsa', elegido: 0, tirando: false, mensaje: '' });
  }

  private abrir(estado: Estado): void {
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
      texturaFigura(this, RETRATO, this.mundo.aspecto, { ...figuraDe(this.mundo, false), postura: 'parado' });
      this.ventana.retrato = { clave: RETRATO, cuadro: 'frente-0' };
    }
    this.ventana.mostrar(armar(this.mundo, e), nuevo);
    // Lo que cambió con un pedido (males, barras, ropa puesta) se ve también detrás del panel.
    this.mostrarMundo(0, accionPosible(this.mundo), false);
  }

  private cerrar(): void {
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
    if (!e) return;
    if (id === 'cerrar') return this.cerrar();
    const [clase, ...resto] = id.split(':');
    const dato = resto.join(':');
    const m = this.mundo;
    switch (e.tipo) {
      case 'bolsa': {
        if (clase === 'b') { this.estado = { ...e, elegido: Number(dato), tirando: false, mensaje: '' }; break; }
        if (id === 'ver-ropa') return this.abrir({ tipo: 'ropa', elegida: 'torso', mensaje: '' });
        if (id === 'menu') return this.irAlMenu();
        if (id === 'tirar' && !e.tirando) { this.estado = { ...e, tirando: true }; break; }
        const p: Pedido | null = id === 'comer' ? { tipo: 'comer', bulto: e.elegido } : id === 'tirar' ? { tipo: 'tirar', bulto: e.elegido }
          : id === 'trago' ? { tipo: 'tomarChifle' } : id === 'yuyos' ? { tipo: 'usarYuyos' } : id === 'vendarse' ? { tipo: 'vendarse' } : null;
        if (!p) return;
        const { dicho } = this.pedido(p);
        const elegido = Math.max(0, Math.min(e.elegido, m.jugador.bolsa.length - 1));
        this.estado = { ...e, elegido, tirando: false, mensaje: dicho };
        break;
      }
      case 'ropa': {
        if (clase === 'r') { this.estado = { ...e, elegida: dato as PrendaCuerpo, mensaje: '' }; break; }
        if (id === 'ver-bolsa') return this.abrirBolsa();
        if (id !== 'sacarse' && id !== 'ponerse' && id !== 'colgar' && id !== 'vendarse') return;
        const { dicho } = this.pedido(id === 'vendarse' ? { tipo: 'vendarse' } : { tipo: id, prenda: e.elegida });
        this.estado = { ...e, mensaje: dicho };
        break;
      }
      case 'charla': {
        if (clase === 't') {
          // La respuesta se arma antes de anotar la pregunta: así se sabe si ya la habías hecho.
          const paginas = respuesta(m, e.quien, dato);
          this.pedido({ tipo: 'preguntar', tema: dato });
          this.estado = { ...e, paginas, pagina: 0, mensaje: '' };
          break;
        }
        if (id === 'chau') return this.cerrar();
        if (id === 'tratar') return this.abrir({ tipo: 'trato', modo: 'comprar', elegido: 0, mensaje: '' });
        if (id === 'seguir') {
          const otra = e.pagina + 1 < (e.paginas?.length ?? 0);
          this.estado = otra ? { ...e, pagina: e.pagina + 1 } : { ...e, paginas: null, pagina: 0 };
          break;
        }
        if (id === 'curarse') {
          const { ok, dicho } = this.pedido({ tipo: 'curarse' });
          this.estado = { ...e, mensaje: dicho || (ok ? '' : '«No tenés nada que yo pueda curar.»') };
          break;
        }
        return;
      }
      case 'trato': {
        if (id === 'volver') return this.abrir({ tipo: 'charla', quien: 'pulpero', paginas: null, pagina: 0, mensaje: '' });
        if (id === 'modo') return this.abrir({ ...e, modo: e.modo === 'comprar' ? 'vender' : 'comprar', mensaje: '' });
        if (clase !== 'c' && clase !== 'v') return;
        const plata = m.jugador.plata;
        const { ok, dicho } = clase === 'c' ? this.pedido({ tipo: 'comprar', articulo: dato as 'galleta' }) : this.pedido({ tipo: 'vender', bulto: Number(dato) });
        const diferencia = m.jugador.plata - plata;
        const cuenta = !ok ? '' : diferencia > 0 ? `Cobraste ${diferencia}.` : `Pagaste ${-diferencia}.`;
        this.estado = { ...e, mensaje: [dicho, cuenta].filter(Boolean).join(' ') };
        break;
      }
      case 'saqueo': {
        if (id === 'dejar') return this.cerrar();
        if (id === 'enterrar') {
          const { ok, dicho } = this.pedido({ tipo: 'enterrar', tumba: e.tumba });
          if (ok) return this.cerrar();
          this.estado = { ...e, mensaje: dicho || 'Ahora no se puede.' };
          break;
        }
        if (clase !== 'l' && id !== 'todo') return;
        const que = id === 'todo' ? 'todo' : dato === 'plata' ? 'plata' : Number(dato);
        const { ok, dicho } = this.pedido({ tipo: 'llevar', tumba: e.tumba, que });
        this.estado = { ...e, mensaje: dicho || (ok ? '' : 'No podés cargar más.') };
        break;
      }
      case 'muerte':
        if (id === 'anios') this.abrir({ tipo: 'anios', paso: 0 });
        return;
      case 'anios':
        if (id !== 'heredar') return;
        this.registry.set('modo', 'heredar');
        this.registry.set('borrador', personaAlAzar(m.nombre, Math.random));
        this.estado = null;
        this.ventana.cerrar();
        this.scene.start('creador');
        return;
    }
    if (m.muerte) return this.cerrar();
    this.refrescar();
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
    if (nueva && posible?.tipo === 'hablar') return this.abrir({ tipo: 'charla', quien: posible.quien, paginas: null, pagina: 0, mensaje: '' });
    if (nueva && posible?.tipo === 'recoger') return this.abrir({ tipo: 'saqueo', tumba: posible.tumba, mensaje: '' });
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

  private atender(avisos: Aviso[]): void {
    for (const a of avisos) {
      switch (a.tipo) {
        case 'cartel': this.hud.cartel(a.texto); break;
        case 'consiguio': this.hud.cartel(`Conseguiste: ${NOMBRE_ARTICULO[a.articulo]}${a.cantidad > 1 ? ` ×${a.cantidad}` : ''}`); break;
        case 'grito': this.gritar(a.donde, fraseGrito(this.mundo)); break;
        case 'disparo': this.ambiente.disparo(a.desde, a.hasta, a.acerto); break;
        case 'pastoSeMueve': this.ambiente.moverPasto(a.donde, this.actores.matas); break;
        case 'herida':
        case 'picadura': this.ambiente.herir(); break;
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

  private mostrarMundo(ms: number, posible: AccionPosible | null, accion: boolean): void {
    const m = this.mundo;
    const j = m.jugador;
    this.enfocar();
    const cam = this.cameras.main;
    const carneando = accion && posible?.tipo === 'carnear';
    this.actores.actualizar(m, this.reloj, carneando, { x: cam.scrollX, y: cam.scrollY, an: this.scale.width, al: this.scale.height });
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
    const rotulo = m.muerte ? '' : j.durmiendo ? dormido : posible ? rotuloAccion(m, posible, apuntando) : '';
    // La primera ayuda la da Sabina, sin frenar el juego.
    const frase = Math.floor((m.minuto - m.vida.nacio) / MINUTOS_POR_SEGUNDO / FRASE);
    // Se la oye de cerca: lejos del rancho no hay quien hable.
    const cerca = Math.hypot(j.pos.x - PUESTOS.curandera.x, j.pos.y - PUESTOS.curandera.y) < 200;
    const ayuda = !m.tumbas.length && !m.muerte && !j.durmiendo && cerca ? ayudaDeSabina(this.tactil)[frase] : undefined;
    this.hud.decir(ayuda ? `Sabina: ${ayuda}` : null);
    this.hud.actualizar(m, ms, { rotulo, activa: !!posible || j.durmiendo, agachado: j.agachado }, this.reducido);
  }

  /** Cámara centrada en el personaje, sin salirse del mundo. */
  private enfocar(): void {
    const { width: an, height: al } = this.scale;
    const eje = (v: number, vista: number, mundo: number): number =>
      Math.round(vista >= mundo ? (mundo - vista) / 2 : Math.max(0, Math.min(mundo - vista, v - vista / 2)));
    const { pos } = this.mundo.jugador;
    const t = this.ambiente.temblor();
    this.cameras.main.setScroll(eje(Math.round(pos.x), an, MUNDO_AN) + t.x, eje(Math.round(pos.y) - 12, al, MUNDO_AL) + t.y);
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
        const desde = Math.round(an * LAZO.desde);
        caja(g, bx + desde, by, Math.round(an * LAZO.hasta) - desde, 7, P.pastoLuz, P.hueso);
        caja(g, bx + Math.round((an - 3) * posible.punteria) - 1, by - 3, 5, 13, P.flor, P.linea);
      }
    }

    const avance = posible && (posible.tipo === 'carnear' || posible.tipo === 'ayudar' || posible.tipo === 'enterrar') ? posible.avance : 0;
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
