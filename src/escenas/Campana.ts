/** La gente y las cosas de las campañas: soldados a pie y a caballo, carpas, fogones, banderas y humo. Solo mira el Mundo. */
import { APOYO, ASIENTO, CABALLO_AL, CABALLO_AN, CUADROS, MARCHAS, cuadroCaballo, type Marcha } from '../arte/caballo.ts';
import { ACOSTADO_AL, ACOSTADO_APOYO, CUADRO_AL, CUADRO_AN, MONTADO, PIES, VISTAS, type Figura } from '../arte/personaje.ts';
import { figurantes, utileria } from '../sim/campana.ts';
import type { Punto } from '../sim/mapa.ts';
import type { Figurante, Utileria } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import { SOBRE_NOCHE } from './Actores.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { dibujosDe } from './Dibujos.ts';
import { SOMBRITA, texturaFigura } from './dibujo.ts';
import { marchaDe } from './Tropilla.ts';
import type { Vista } from './Zonas.ts';

type Imagen = Phaser.GameObjects.Image;

/** Cuántas hojas de figuras se guardan. Las que se están viendo nunca se tiran. */
export const TOPE_TEXTURAS = 96;
/** Milisegundos por cuadro para dibujar hojas nuevas: lo que no entra se hace en el que sigue. */
const PRESUPUESTO = 1;

const PUESTA: Figura['puesta'] = { sombrero: true, torso: true, panuelo: true, chiripa: true, botas: true };

/** Cómo se lo ve: a caballo manda la montura; acostado no tiene nada en la mano. */
export function figuraDeFigurante(f: Figurante): Figura {
  const montado = f.caballo >= 0 && f.postura !== 'acostado';
  const arma = f.postura === 'acostado' ? 'nada' : f.arma;
  return {
    puesta: PUESTA, mojado: 0, postura: montado ? 'montado' : f.postura, arma,
    ...(f.uniforme ? { uniforme: f.uniforme } : {}),
    ...(montado && arma === 'lanza' && f.marcha === 'galope' ? { enRistre: true } : {}),
  };
}

/** Una textura por combinación de aspecto, uniforme, arma y postura: nunca una por persona. */
export function claveFigurante(f: Figurante): string {
  const q = figuraDeFigurante(f);
  return `tropa-${Object.values(f.aspecto).join('.')}-${q.uniforme ?? 'gaucho'}-${q.arma}-${q.postura}${q.enRistre ? '-r' : ''}`;
}

/** Las carretas de campaña van cargadas: las del mapa, con toldo, ya usan 'carreta-0' y 'carreta-1'. */
export const cuadroDeUtileria = (cuadro: string): string => (/^carreta-[01]$/.test(cuadro) ? cuadro.replace('carreta-', 'carreta-campana-') : cuadro);

type Persona = { img: Imagen; sombra: Imagen; signo: Imagen | null; bandera: Imagen | null; flete: Imagen | null; delante: Imagen | null; clave: string | null };
type Efecto = { img: Imagen; desde: number; dura: number; cuadros: string[]; x: number; y: number; corre: number; sube: number };

export class Campana {
  private escena: Phaser.Scene;
  private cuadros: Set<string>;
  private gente = new Map<string, Persona>();
  private cosas = new Map<string, Imagen>();
  /** Clave de cada hoja y el último cuadro en que se usó. */
  private hojas = new Map<string, number>();
  private efectos: Efecto[] = [];
  private tic = 0;
  private reloj = 0;

  constructor(escena: Phaser.Scene) {
    this.escena = escena;
    this.cuadros = new Set(escena.textures.get(OBJETOS_ATLAS).getFrameNames());
  }

  actualizar(m: Mundo, ms: number, vista: Vista): void {
    this.pintar(figurantes(m), utileria(m), ms, vista);
  }

  /** ms: el reloj del juego. */
  pintar(figuras: Figurante[], cosas: Utileria[], ms: number, vista: Vista): void {
    this.tic++;
    this.reloj = ms;
    const ve = (p: Punto, medio: number, alto: number): boolean =>
      p.x + medio > vista.x && p.x - medio < vista.x + vista.an && p.y + 12 > vista.y && p.y - alto < vista.y + vista.al;

    const vivos = new Set<string>();
    const empezo = performance.now();
    let nuevas = 0;
    for (const f of figuras) {
      if (!ve(f.pos, 48, 72)) continue;
      vivos.add(f.id);
      let p = this.gente.get(f.id);
      if (!p) this.gente.set(f.id, (p = { img: this.imagen(), sombra: this.escena.add.image(0, 0, SOMBRITA), signo: null, bandera: null, flete: null, delante: null, clave: null }));
      const clave = claveFigurante(f);
      if (!this.hojas.has(clave) && (!nuevas || performance.now() - empezo < PRESUPUESTO)) {
        texturaFigura(this.escena, clave, f.aspecto, figuraDeFigurante(f));
        this.hojas.set(clave, this.tic);
        nuevas++;
      }
      // Mientras la hoja nueva no está, sigue con la de antes.
      if (this.hojas.has(clave)) p.clave = clave;
      if (p.clave) this.hojas.set(p.clave, this.tic);
      this.persona(p, f, ms);
    }
    for (const [id, p] of this.gente) if (!vivos.has(id)) { this.borrar(p); this.gente.delete(id); }
    this.limpiar();

    const puestas = new Set<string>();
    cosas.forEach((u, i) => {
      if (!ve(u.pos, 56, 64)) return;
      const base = cuadroDeUtileria(u.cuadro);
      // Cada una arranca en otro momento: no todos los fuegos a la vez.
      const cuadro = u.cuadros ? cuadroDeUtileria(`${u.cuadro}-${(Math.floor(ms / 150) + i) % u.cuadros}`) : base;
      // Un nombre que no está dibujaría en silencio cualquier otra cosa.
      if (!this.cuadros.has(cuadro)) return;
      puestas.add(u.id);
      let img = this.cosas.get(u.id);
      if (!img) this.cosas.set(u.id, (img = this.escena.add.image(0, 0, OBJETOS_ATLAS, cuadro)));
      const y = Math.round(u.pos.y);
      img.setFrame(cuadro, true, false).setOrigin(0.5, (img.height - 2) / img.height).setPosition(Math.round(u.pos.x), y).setFlipX(u.espejo).setDepth(u.piso ? y - 30 : y);
    });
    for (const [id, img] of this.cosas) if (!puestas.has(id)) { img.destroy(); this.cosas.delete(id); }

    this.humear(ms);
  }

  /** El fogonazo y la nube de un tiro, hacia donde se apunta. canon: la nube grande, desde la boca de la pieza. */
  disparo(desde: Punto, hasta: Punto, canon = false): void {
    const lado = Math.sign(hasta.x - desde.x) || 1;
    const x = Math.round(desde.x) + lado * (canon ? 26 : 14);
    const y = Math.round(desde.y) - (canon ? 12 : 14);
    this.efecto(['fogonazo'], x, y, 110, 0, 0);
    this.efecto(['humo-0', 'humo-1', 'humo-2', 'humo-3'], x + lado * 4, y + 8, canon ? 2400 : 1500, lado * 10, 10);
    if (canon) this.efecto(['humo-1', 'humo-2', 'humo-3'], x + lado * 18, y + 12, 1900, lado * 14, 6);
  }

  destruir(): void {
    for (const p of this.gente.values()) this.borrar(p);
    for (const img of this.cosas.values()) img.destroy();
    for (const e of this.efectos) e.img.destroy();
    for (const clave of this.hojas.keys()) this.escena.textures.remove(clave);
    this.gente.clear();
    this.cosas.clear();
    this.hojas.clear();
    this.efectos = [];
  }

  private imagen(): Imagen {
    return this.escena.add.image(0, 0, OBJETOS_ATLAS).setVisible(false);
  }

  private borrar(p: Persona): void {
    for (const img of [p.img, p.sombra, p.signo, p.bandera, p.flete, p.delante]) img?.destroy();
  }

  /** Pasado el tope, se van las hojas que hace más que no se usan. */
  private limpiar(): void {
    if (this.hojas.size <= TOPE_TEXTURAS) return;
    const viejas = [...this.hojas].filter(([, tic]) => tic < this.tic).sort((a, b) => a[1] - b[1]);
    for (const [clave] of viejas.slice(0, this.hojas.size - TOPE_TEXTURAS)) {
      this.escena.textures.remove(clave);
      this.hojas.delete(clave);
    }
  }

  private persona(p: Persona, f: Figurante, ms: number): void {
    const x = Math.round(f.pos.x);
    const y = Math.round(f.pos.y);
    const { vista, paso } = f.mirada;
    const acostado = f.postura === 'acostado';
    const monta = f.caballo >= 0 && !acostado;
    const espejo = !acostado && vista === 'costado' && f.mirada.espejo;
    let listo = !!p.clave;
    /** Dónde queda la coronilla: de ahí cuelga el signo. */
    let cabeza = acostado ? y - 14 : f.postura === 'agachado' ? y - 27 : y - 32;

    if (monta) {
      const marcha: Marcha = f.marcha === 'galope' ? marchaDe('galope', 0, ms + x * 7) : marchaDe('paso', f.marcha === 'paso' ? paso : 0, ms);
      const pelaje = f.caballo % 10;
      p.flete ??= this.imagen().setOrigin(0);
      const cuadro = cuadroCaballo(vista, marcha);
      const fx = x - CABALLO_AN / 2;
      const hoja = this.hojaDe('caballo', pelaje);
      if (hoja) p.flete.setTexture(hoja, cuadro).setOrigin(0).setFlipX(espejo).setPosition(fx, y - APOYO).setDepth(y);
      p.flete.setVisible(!!hoja);
      // De costado nada tapa al jinete.
      const tapa = vista === 'costado' ? null : this.hojaDe('delante', pelaje);
      if (tapa) p.delante = (p.delante ?? this.imagen()).setTexture(tapa, cuadro).setOrigin(0).setFlipX(espejo).setPosition(fx, y - APOYO).setDepth(y + 0.3);
      p.delante?.setVisible(!!tapa);
      // Hasta que el caballo esté dibujado no se ve a nadie sentado en el aire.
      listo &&= !!hoja;
      const a = ASIENTO[vista][marcha];
      const izquierda = a.x - MONTADO.x;
      const sx = fx + (espejo ? CABALLO_AN - CUADRO_AN - izquierda : izquierda);
      const sy = y - APOYO + a.y - MONTADO.y;
      cabeza = sy;
      if (p.clave) p.img.setTexture(p.clave, `${vista}-0`).setOrigin(0).setFlipX(espejo).setPosition(sx, sy).setDepth(y + 0.2);
    } else {
      p.flete?.setVisible(false);
      p.delante?.setVisible(false);
      if (p.clave) {
        p.img.setTexture(p.clave, acostado ? 'frente-0' : `${vista}-${paso}`)
          .setOrigin(0.5, acostado ? ACOSTADO_APOYO / ACOSTADO_AL : PIES / CUADRO_AL)
          .setFlipX(acostado ? f.mirada.espejo : espejo).setPosition(x, y)
          // Quien está en el suelo queda debajo de quien se para al lado.
          .setDepth(acostado ? y - 6 : y);
      }
    }
    p.img.setVisible(listo);
    p.sombra.setPosition(x, y - 1).setDepth(y - 0.5).setVisible(listo && !monta && !acostado);

    const signo = f.signo && `signo-${f.signo}`;
    if (signo && this.cuadros.has(signo)) {
      p.signo ??= this.escena.add.image(0, 0, OBJETOS_ATLAS, signo);
      p.signo.setFrame(signo, true, false).setOrigin(0.5, 1).setPosition(x, cabeza + 1).setDepth(SOBRE_NOCHE).setVisible(listo);
    } else p.signo?.setVisible(false);

    const paño = f.bandera && `bandera-${f.bandera}-${Math.floor(ms / 170) % 3}`;
    if (paño && !acostado && this.cuadros.has(paño)) {
      p.bandera ??= this.escena.add.image(0, 0, OBJETOS_ATLAS, paño);
      // El paño queda hacia atrás y el asta, en la mano del lado de adelante.
      const lado = vista === 'costado' ? (espejo ? -8 : 8) : vista === 'frente' ? 9 : -9;
      const alReves = vista === 'costado' && !espejo;
      p.bandera.setFrame(paño, true, false).setOrigin((alReves ? 21 : 20) / 42, 50 / 52).setFlipX(alReves)
        .setPosition(x + lado, monta ? y - 18 : y - 4).setDepth(y + (vista === 'espalda' ? -0.1 : 0.4)).setVisible(listo);
    } else p.bandera?.setVisible(false);
  }

  /** La hoja de ese pelaje, ensillado, o null mientras se dibuja. Son las mismas que usa la tropilla. */
  private hojaDe(que: 'caballo' | 'delante', pelaje: number): string | null {
    const clave = `${que}-${pelaje}-recado`;
    const dibujos = dibujosDe(this.escena);
    if (dibujos.hay(clave)) return clave;
    dibujos.pedir({ clave, que, pelaje, montura: 'recado' }, (t) => {
      for (const q of CUADROS) t.add(cuadroCaballo(q.vista, q.marcha), 0, MARCHAS.indexOf(q.marcha) * CABALLO_AN, VISTAS.indexOf(q.vista) * CABALLO_AL, CABALLO_AN, CABALLO_AL);
    });
    return null;
  }

  private efecto(cuadros: string[], x: number, y: number, dura: number, corre: number, sube: number): void {
    // Una descarga cerrada no llena la memoria.
    if (this.efectos.length >= 60) this.efectos.shift()!.img.destroy();
    const img = this.escena.add.image(x, y, OBJETOS_ATLAS, cuadros[0]!).setDepth(SOBRE_NOCHE);
    this.efectos.push({ img, desde: this.reloj, dura, cuadros, x, y, corre, sube });
  }

  private humear(ms: number): void {
    for (let i = this.efectos.length - 1; i >= 0; i--) {
      const e = this.efectos[i]!;
      const k = (ms - e.desde) / e.dura;
      if (k >= 1 || k < 0) { e.img.destroy(); this.efectos.splice(i, 1); continue; }
      e.img.setFrame(e.cuadros[Math.floor(k * e.cuadros.length)]!, false, false)
        .setPosition(e.x + Math.round(e.corre * k), e.y - Math.round(e.sube * k)).setAlpha(k > 0.7 ? 0.6 : 1);
    }
  }
}
