/**
 * La pausa, encima del juego, y los ajustes, que también se abren desde la portada. Dibuja con la misma ventana
 * de los demás paneles. Mientras está abierta, quien la abrió no corre el mundo.
 */
import { ajustes, ponerAjustes } from '../plataforma/ajustes.ts';
import { capturarTecla, type Accion } from '../plataforma/entrada.ts';
import { medirPantalla, tamanosDe } from '../plataforma/pantalla.ts';
import { muestra } from '../plataforma/sonido.ts';
import { conDedo } from '../plataforma/tacto.ts';
import { elegir, panelDePausa, ponerTecla, volver, type Contexto, type Paso, type Raiz, type Vista } from './paneles-pausa.ts';
import { Ventana } from './Ventana.ts';

export type Salidas = {
  /** Se cierra y se sigue donde se estaba. */
  seguir(): void;
  /** Devuelve lo que hay que contar, o nada si desde acá no se puede. */
  copiar?(): string;
  portada?(): void;
};

export class Pausa {
  private escena: Phaser.Scene;
  private raiz: Raiz;
  private salidas: Salidas;
  private ventana: Ventana;
  private vista: Vista;
  private dejarDeEsperar: (() => void) | null = null;

  constructor(escena: Phaser.Scene, raiz: Raiz, salidas: Salidas) {
    this.escena = escena;
    this.raiz = raiz;
    this.salidas = salidas;
    this.vista = raiz === 'pausa' ? { v: 'pausa', mensaje: '' } : { v: 'ajustes' };
    const css = (): number => medirPantalla(escena.game.canvas.parentElement!).zoom / (window.devicePixelRatio || 1);
    this.ventana = new Ventana(escena, () => (conDedo() ? Math.max(20, Math.ceil(44 / css())) : 20));
    this.dibujar(true);
  }

  private contexto(): Contexto {
    return { dedo: conDedo(), ajustes: ajustes(), tamanos: tamanosDe(this.escena.game.canvas.parentElement!) };
  }

  dibujar(nuevo = false): void {
    this.ventana.mostrar(panelDePausa(this.vista, this.raiz, this.contexto()), nuevo);
  }

  tecla(a: Accion): void {
    if (a === 'volver') return this.dar(volver(this.vista, this.raiz));
    // En una opción, los costados cambian el valor.
    if ((a === 'izquierda' || a === 'derecha') && this.ventana.enfocado.startsWith('op:')) return this.dar(elegir(this.vista, this.raiz, this.ventana.enfocado, this.contexto(), a === 'derecha' ? 1 : -1, true));
    const id = this.ventana.tecla(a);
    if (id) this.dar(elegir(this.vista, this.raiz, id, this.contexto()));
  }

  apretar(x: number, y: number): void {
    this.ventana.apretar(x, y);
  }

  soltar(x: number, y: number): void {
    const id = this.ventana.soltar(x, y);
    if (id) this.dar(elegir(this.vista, this.raiz, id, this.contexto()));
  }

  private dar(p: Paso): void {
    this.dejarDeEsperar?.();
    this.dejarDeEsperar = null;
    const otra = !!p.vista && p.vista.v !== this.vista.v;
    if (p.vista) this.vista = p.vista;
    const v = this.vista;
    if (v.v === 'teclas' && v.esperando) this.dejarDeEsperar = capturarTecla((codigo) => {
      this.dejarDeEsperar = null;
      this.vista = { v: 'teclas', esperando: null };
      if (codigo) ponerAjustes(ponerTecla(ajustes(), v.esperando!, codigo));
      this.dibujar();
    });
    if (p.hacer === 'seguir') return this.salidas.seguir();
    if (p.hacer === 'portada') return this.salidas.portada?.();
    if (p.hacer === 'copiar' && this.salidas.copiar) this.vista = { v: 'pausa', mensaje: this.salidas.copiar() };
    // Guardar avisa a la escena, que vuelve a acomodar todo.
    if (p.ajustes) ponerAjustes(p.ajustes);
    if (p.muestra) muestra(p.muestra);
    this.dibujar(otra);
  }

  cerrar(): void {
    this.dejarDeEsperar?.();
    this.dejarDeEsperar = null;
    this.ventana.cerrar();
  }
}
