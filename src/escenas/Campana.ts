/** La gente y las cosas de las campañas: soldados a pie y a caballo, carpas, fogones, banderas y humo. Solo mira el Mundo. */
import type { Figura } from '../arte/personaje.ts';
import { figurantes, utileria } from '../sim/campana.ts';
import type { Punto } from '../sim/mapa.ts';
import type { Figurante, Utileria } from '../sim/tipos-campana.ts';
import type { Mundo } from '../sim/tipos.ts';
import { SOBRE_NOCHE } from './Actores.ts';
import type { Monta } from './Album.ts';
import { apoyar, cuadroEn } from './dibujo.ts';
import { Elenco } from './Elenco.ts';
import { delCuerpo, enPantalla, rumboDe, rumbos, seVe, type Vista } from './iso.ts';
import { marchaDe } from './Tropilla.ts';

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

/** Las carretas de campaña van cargadas: las del mapa, con toldo, ya usan 'carreta-0' y 'carreta-1'. */
export const cuadroDeUtileria = (cuadro: string): string => (/^carreta-[01]$/.test(cuadro) ? cuadro.replace('carreta-', 'carreta-campana-') : cuadro);

/** Los que están en las sogas, sin nadie arriba. */
const FLETES: readonly Monta[] = ([[1, 'quieto'], [4, 'pasta'], [6, 'quieto'], [8, 'pasta']] as const).map(([pelaje, marcha]) => ({ pelaje, montura: 'pelo', marcha, nada: false }));

/** En pantalla. */
type Efecto = { img: Phaser.GameObjects.Image; desde: number; dura: number; cuadros: string[]; x: number; y: number; corre: number; sube: number };

export class Campana {
  private escena: Phaser.Scene;
  private elenco: Elenco;
  private efectos: Efecto[] = [];
  private reloj = 0;

  constructor(escena: Phaser.Scene) {
    this.escena = escena;
    this.elenco = new Elenco(escena);
  }

  actualizar(m: Mundo, ms: number, vista: Vista): void {
    this.pintar(figurantes(m), utileria(m), ms, vista);
  }

  /** ms: el reloj del juego. */
  pintar(figuras: Figurante[], cosas: Utileria[], ms: number, vista: Vista): void {
    const e = this.elenco;
    this.reloj = ms;
    e.empezar();
    for (const f of figuras) if (seVe(vista, f.pos, 48, 84)) this.persona(f, ms);
    cosas.forEach((u, i) => {
      if (!seVe(vista, u.pos, 70, 80)) return;
      // Cada una arranca en otro momento: no todos los fuegos a la vez.
      const cuadro = cuadroDeUtileria(u.cuadros ? `${u.cuadro}-${(Math.floor(ms / 150) + i) % u.cuadros}` : u.cuadro);
      const suelto = /^flete-([0-3])$/.exec(cuadro), rumbo = u.espejo ? 4 : 0;
      const img = suelto ? e.caballo(`cosa-${u.id}`, FLETES[Number(suelto[1])]!, u.pos, rumbo) : e.bicho(`cosa-${u.id}`, cuadro, u.pos, rumbo);
      if (u.piso) img?.setDepth(img.depth - 30);
    });
    e.terminar();
    this.humear(ms);
  }

  private persona(f: Figurante, ms: number): void {
    const e = this.elenco, k = `figura-${f.id}`, acostado = f.postura === 'acostado', monta = f.caballo >= 0 && !acostado;
    const quien = { aspecto: f.aspecto, figura: figuraDeFigurante(f) }, rumbo = acostado ? rumboDe(f.mirada) : rumbos.seguir(k, f.pos, f.mirada);
    const img = monta
      ? e.caballo(k, { pelaje: f.caballo % 10, montura: 'recado', marcha: f.marcha === 'galope' ? marchaDe('galope', 0, ms + Math.round(f.pos.x) * 7) : marchaDe('paso', f.marcha === 'paso' ? f.mirada.paso : 0, ms), nada: false }, f.pos, rumbo, quien)
      : e.gente(k, quien, f.pos, rumbo, f.mirada.paso);
    if (!img.visible) return;
    const signo = f.signo && `signo-${f.signo}`;
    // El signo cuelga de la coronilla.
    if (signo && e.hay(signo)) cuadroEn(e.imagen(`${k}-signo`), signo).setOrigin(0.5, 1).setPosition(img.x, Math.round(img.y - img.displayOriginY) + 1).setDepth(SOBRE_NOCHE).setVisible(true);
    const paño = f.bandera && `bandera-${f.bandera}-${Math.floor(ms / 170) % 3}`;
    if (paño && !acostado && e.hay(paño)) {
      // El paño queda hacia atrás y el asta, en la mano.
      const mano = delCuerpo(rumbo, 4, -7, monta ? 19 : 6), alReves = rumbo < 2 || rumbo > 6;
      const b = apoyar(cuadroEn(e.imagen(`${k}-bandera`), paño), f.pos, 0, rumbo === 5 || rumbo === 4 || rumbo === 3 || rumbo === 2 ? -0.3 : 0.4);
      b.setOrigin((alReves ? 21 : 20) / 42, 50 / 52).setFlipX(alReves).setPosition(b.x + mano.x, b.y + mano.y).setVisible(true);
    }
  }

  /** El fogonazo y la nube de un tiro, hacia donde se apunta. canon: la nube grande, desde la boca de la pieza. */
  disparo(desde: Punto, hasta: Punto, canon = false): void {
    const a = enPantalla(desde, canon ? 10 : 12), b = enPantalla(hasta, 10), d = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
    const x = Math.round(a.x + ux * (canon ? 26 : 14)), y = Math.round(a.y + uy * (canon ? 20 : 11));
    this.efecto(['fogonazo'], x, y, 110, 0, 0);
    this.efecto(['humo-0', 'humo-1', 'humo-2', 'humo-3'], x + ux * 4, y + 4, canon ? 2400 : 1500, ux * 10, 10);
    if (canon) this.efecto(['humo-1', 'humo-2', 'humo-3'], x + ux * 18, y + uy * 14 + 4, 1900, ux * 14, 6);
  }

  destruir(): void {
    this.elenco.empezar();
    this.elenco.terminar();
    for (const e of this.efectos) e.img.destroy();
    this.efectos = [];
  }

  private efecto(cuadros: string[], x: number, y: number, dura: number, corre: number, sube: number): void {
    // Una descarga cerrada no llena la memoria.
    if (this.efectos.length >= 60) this.efectos.shift()!.img.destroy();
    const img = this.escena.add.image(Math.round(x), Math.round(y), 'objetos', cuadros[0]!).setOrigin(0.5).setDepth(SOBRE_NOCHE);
    this.efectos.push({ img, desde: this.reloj, dura, cuadros, x: Math.round(x), y: Math.round(y), corre, sube });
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
