/** El cielo (luz de la hora, lluvia, nubes, neblina, helada, relámpagos) y los efectos de lo que pasa: humo, pasto que se mueve, temblor. */
import { Lienzo } from '../arte/lienzo.ts';
import { P } from '../arte/paleta.ts';
import { movimientoReducido } from '../plataforma/partida.ts';
import type { Punto } from '../sim/mapa.ts';
import { fecha } from '../sim/mundo.ts';
import type { Mundo } from '../sim/tipos.ts';
import { SOBRE_NOCHE } from './Actores.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { rgb, texto, textura } from './dibujo.ts';
import { enPantalla } from './iso.ts';
import type { Fijas } from './Zonas.ts';
import { farolPrendido } from '../sim/ciudad.ts';
import { utileria } from '../sim/campana.ts';
import { FAROLES } from '../sim/traza.ts';
import { DESTELLO, DESTELLO_SUAVE, aNumero, charcosDe, claridad, destello, helada, intensidad, luzDeCielo, mezclar, mojadoDe, neblina, reflejo, type Color } from './cielo.ts';
import { Lluvia } from './Lluvia.ts';
import { Luz, type Foco } from './Luz.ts';
import { Mojado } from './Mojado.ts';
import { Nubes } from './Nubes.ts';
import { Techos } from './Techos.ts';
import { viento } from './viento.ts';

/** Las capas del cielo, encima de todo lo del mundo. */
const NOCHE = 5e5;
type Efecto = { img: Phaser.GameObjects.Image | Phaser.GameObjects.BitmapText; queda: number; total: number; sube: number; y: number; x?: number; corre?: number; /** No se apaga al final. */ firme?: true };
const ASTILLA = 'astilla';
/** Un fuego que no se ve pero alumbra el borde de la pantalla. */
const cercaDe = (q: Punto, sx: number, sy: number, an: number, al: number): boolean => {
  const p = enPantalla(q);
  return p.x > sx - 80 && p.x < sx + an + 80 && p.y > sy - 80 && p.y < sy + al + 90;
};

/** La luz del farol sale del vidrio. */
const ALTO_FAROL = 26;
const farolesPrendidos = (m: Mundo): Punto[] => FAROLES.flatMap((f, i) => (farolPrendido(m, i) ? [enPantalla(f, ALTO_FAROL)] : []));

export class Ambiente {
  private escena: Phaser.Scene;
  private flash: Phaser.GameObjects.Graphics;
  private piso: Mojado;
  private lluvia: Lluvia;
  private techos: Techos;
  private nubes: Nubes;
  private luz: Luz;
  private efectos: Efecto[] = [];
  private pasto: { queda: number; img: Phaser.GameObjects.Image; x: number } | null = null;
  private temblando = 0;
  private herido = 0;
  /** Cuántos relámpagos van: el trueno lo cuenta quien hace sonar. */
  rayos = 0;
  /** Milisegundos desde que cayó el último rayo. */
  private rayo = 1e9;
  private proximo = 5000;
  private claveFlash = '';
  private reloj = 0;
  /** Lo que se ve cambiar de a poco cuando cambia el tiempo. null: recién abierto, va derecho a lo que hay. */
  private cae: { lluvia: number; nube: number } | null = null;

  constructor(escena: Phaser.Scene) {
    this.escena = escena;
    this.piso = new Mojado(escena);
    this.nubes = new Nubes(escena, this.piso, NOCHE - 4);
    this.lluvia = new Lluvia(escena, this.piso, NOCHE - 1);
    this.techos = new Techos(escena);
    this.luz = new Luz(escena, NOCHE);
    this.flash = escena.add.graphics().setScrollFactor(0).setDepth(NOCHE + 2);
  }

  /** Se pregunta cada vez: se puede cambiar desde la pausa. */
  private get reducido(): boolean {
    return movimientoReducido();
  }

  /** Corrimiento de cámara del temblor, en píxeles enteros. */
  temblor(): Punto {
    if (this.temblando <= 0) return { x: 0, y: 0 };
    const lado = Math.floor(this.temblando / 45) % 2 ? 2 : -2;
    return { x: lado, y: lado > 0 ? -1 : 1 };
  }

  herir(): void {
    this.herido = 500;
    this.sacudir();
  }

  sacudir(): void {
    if (!this.reducido) this.temblando = 260;
  }

  /** Lo que salta con cada hachazo. */
  astillas(donde: Punto): void {
    if (!this.escena.textures.exists(ASTILLA)) {
      const l = new Lienzo(2, 2);
      l.rect(0, 0, 2, 2, P.pajaLuz);
      l.punto(1, 1, P.maderaLuz);
      textura(this.escena, ASTILLA, l);
    }
    for (const [dx, alto] of [[-12, 8], [-6, 13], [5, 11], [11, 6]] as const) {
      const e = enPantalla(donde), x = e.x, y = e.y - 10;
      const img = this.escena.add.image(x, y, ASTILLA).setDepth(SOBRE_NOCHE);
      this.efectos.push({ img, queda: 420, total: 420, sube: alto, y, x, corre: dx });
    }
  }

  /** Antes de que la yarará muerda, el pajonal se sacude. Sin movimiento, se marca con un signo. */
  moverPasto(donde: Punto, fijas: Fijas): void {
    const img = [...fijas.de('pajonal')].find((p) => Math.abs(p.x - donde.x) < 14 && Math.abs(p.y - donde.y) < 14)?.img;
    const q = enPantalla(donde);
    if (this.reducido || !img) {
      this.efecto('signo-alerta', q.x, q.y - 34, 1100, 0);
      return;
    }
    if (this.pasto) this.pasto.img.x = this.pasto.x;
    this.pasto = { queda: 900, img, x: img.x };
    for (const dx of [-9, 0, 9]) this.efecto('salpica', q.x + dx, q.y - 24 - (dx ? 0 : 5), 900, 6).setTint(rgb(P.pajaLuz));
  }

  disparo(desde: Punto, hasta: Punto, acerto: boolean): void {
    const a = enPantalla(desde, 12), b = enPantalla(hasta), d = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
    const x = a.x + ux * 14, y = a.y + uy * 11;
    this.efecto('fogonazo', x, y, 130, 0);
    this.efecto('humo', x, y - 2, 900, 14);
    this.efecto('humo', x + ux * 7, y + uy * 5 + 2, 700, 9);
    if (!acerto) this.efecto('salpica', b.x, b.y, 280, 0).setTint(rgb(P.tierraLuz));
  }

  /** La flecha o la piedra en el aire. Se dibuja una por rumbo, sin girar la imagen: así los píxeles quedan enteros. */
  volar(que: 'flecha' | 'piedra', desde: Punto, hasta: Punto): void {
    const a = enPantalla(desde, 14), b = enPantalla(hasta, 6), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    const rumbo = que === 'piedra' ? 0 : Math.round(Math.atan2(dy, dx) / (Math.PI / 8)) & 15;
    const clave = `vuela-${que}-${rumbo}`;
    if (!this.escena.textures.exists(clave)) {
      const l = new Lienzo(15, 15);
      if (que === 'piedra') { l.rect(6, 6, 3, 3, P.piedra); l.punto(6, 6, P.piedraLuz); l.punto(8, 8, P.piedraSombra); } else {
        const x = Math.cos((rumbo * Math.PI) / 8), y = Math.sin((rumbo * Math.PI) / 8);
        for (let i = -6; i <= 6; i++) l.punto(7 + Math.round(x * i), 7 + Math.round(y * i), i > 4 ? P.piedraLuz : i < -3 ? P.hueso : P.maderaLuz);
      }
      textura(this.escena, clave, l);
    }
    const ms = Math.max(90, d * 1.5);
    const img = this.escena.add.image(Math.round(a.x), Math.round(a.y), clave).setDepth(SOBRE_NOCHE);
    this.efectos.push({ img, queda: ms, total: ms, sube: -dy, y: Math.round(a.y), x: Math.round(a.x), corre: dx, firme: true });
  }

  /** x, y: en pantalla, igual que en las letras. */
  efecto(cuadro: string, x: number, y: number, ms: number, sube: number): Phaser.GameObjects.Image {
    const img = this.escena.add.image(Math.round(x), Math.round(y), OBJETOS_ATLAS, cuadro).setDepth(SOBRE_NOCHE);
    this.efectos.push({ img, queda: ms, total: ms, sube, y: Math.round(y) });
    return img;
  }

  /** Letras que suben: los ronquidos. */
  letra(s: string, x: number, y: number, color: number): void {
    const img = texto(this.escena, x, y, s, color).setDepth(SOBRE_NOCHE);
    this.efectos.push({ img, queda: 1400, total: 1400, sube: 14, y: Math.round(y) });
  }

  actualizar(m: Mundo, ms: number, fijas: Fijas): void {
    this.tiempo(m, ms, fijas);
    this.herido = Math.max(0, this.herido - ms);
    this.temblando = Math.max(0, this.temblando - ms);

    for (let i = this.efectos.length - 1; i >= 0; i--) {
      const e = this.efectos[i]!;
      e.queda -= ms;
      if (e.queda <= 0) { e.img.destroy(); this.efectos.splice(i, 1); continue; }
      e.img.y = e.y - Math.round(e.sube * (1 - e.queda / e.total));
      if (e.corre) e.img.x = e.x! + Math.round(e.corre * (1 - e.queda / e.total));
      if (!e.firme && e.queda < e.total * 0.3) e.img.setAlpha(0.5);
    }
    if (this.pasto) {
      this.pasto.queda -= ms;
      const sigue = this.pasto.queda > 0;
      this.pasto.img.x = sigue ? this.pasto.x + (Math.floor(this.pasto.queda / 80) % 2 ? 2 : -2) : this.pasto.x;
      if (!sigue) this.pasto = null;
    }
  }

  private tiempo(m: Mundo, ms: number, fijas: Fijas): void {
    this.reloj += ms;
    const reducido = this.reducido, { clima, minuto } = m;
    const { width: an, height: al } = this.escena.scale;
    const { scrollX, scrollY } = this.escena.cameras.main;

    // Primero llegan el viento y las nubes; el agua arrecia de a poco y afloja de a poco.
    const quiereLluvia = intensidad(clima, minuto), quiereNube = clima === 'nublado' ? 1 : 0;
    const cae = this.cae ?? (this.cae = { lluvia: quiereLluvia, nube: quiereNube });
    cae.lluvia += (quiereLluvia - cae.lluvia) * Math.min(1, ms / 3500);
    cae.nube += (quiereNube - cae.nube) * Math.min(1, ms / 2500);
    if (cae.lluvia < 0.02 && !quiereLluvia) cae.lluvia = 0;

    const soplo = viento(scrollX + an / 2, scrollY + al / 2, minuto, clima);
    const fuerza = reducido ? soplo.fuerza * 0.6 : soplo.fuerza;
    const mojado = mojadoDe(m.crecida.chica), charcos = charcosDe(m.crecida.chica), blanco = helada(minuto, clima), niebla = neblina(minuto, clima);

    this.piso.actualizar(fecha(m).anio, mojado, charcos, reflejo(minuto, clima), blanco);
    this.lluvia.secos = cae.lluvia || clima !== 'despejado' ? Techos.secos(m) : [];
    this.lluvia.actualizar(ms, cae.lluvia, minuto, clima, fuerza, reducido);
    // Cuando para, los aleros siguen goteando un rato.
    this.techos.actualizar(m, ms, fijas, cae.lluvia, cae.lluvia ? 0 : Math.max(0, mojado - 0.7), blanco);
    this.nubes.actualizar(ms, cae.nube, niebla, fuerza, reducido);
    this.iluminar(m, ms, fijas, blanco, niebla, scrollX, scrollY, an, al);
  }

  private iluminar(m: Mundo, ms: number, fijas: Fijas, blanco: number, niebla: number, sx: number, sy: number, an: number, al: number): void {
    this.rayo += ms;
    this.proximo -= ms;
    if (m.clima === 'tormenta' && this.proximo <= 0) {
      this.rayo = 0;
      this.rayos++;
      this.proximo = 7000 + Math.random() * 12000;
    }
    const brillo = this.rayo < (this.reducido ? DESTELLO_SUAVE : DESTELLO) ? destello(this.rayo, this.reducido) : 0;

    let color: Color = luzDeCielo(m.minuto, m.clima);
    // La helada y la neblina enfrían y lavan la mañana.
    color = mezclar(color, [225, 236, 255], blanco * 0.5);
    color = mezclar(color, [226, 230, 236], niebla * 0.25);
    // Cuánto hacen falta las luces: nada con el sol afuera.
    const oscuro = Math.max(0, Math.min(1, (196 - claridad(color)) / 70));
    color = mezclar(color, [240, 244, 255], brillo);

    const focos: Foco[] = [];
    if (oscuro > 0) {
      const fuego = (p: Punto): void => { const e = enPantalla(p); focos.push({ x: e.x, y: e.y - 8, clase: 'fuego' }); };
      // Apenas un resplandor alrededor tuyo, para no perderte de vista.
      const yo = enPantalla(m.jugador.pos);
      focos.push({ x: yo.x, y: yo.y - 12, clase: 'luna' });
      // Tus fogones alumbran como los demás mientras tengan leña.
      for (const p of fijas.de('fogon')) if (p.img.visible || cercaDe(p, sx, sy, an, al)) fuego(p);
      for (const o of m.obras) if (o.clase === 'fogon' && o.avance >= 1 && o.hasta > m.minuto) fuego(o.pos);
      for (const u of utileria(m)) if (u.cuadro.startsWith('fogata') && cercaDe(u.pos, sx, sy, an, al)) fuego(u.pos);
      for (const f of farolesPrendidos(m)) focos.push({ x: f.x, y: f.y, clase: 'farol' });
    }
    this.luz.actualizar(aNumero(color), focos, oscuro * (1 - brillo), this.reloj, this.reducido);

    // Con movimiento reducido no hay fogonazo: solo aclara el mapa de luz, despacio.
    const paso = this.herido > 0 ? 9 : this.reducido ? 0 : Math.round(brillo * 4);
    const clave = `${paso},${an},${al}`;
    if (clave !== this.claveFlash) {
      this.claveFlash = clave;
      this.flash.clear();
      if (paso === 9) {
        // Marco rojo de una sola vez, sin destellar.
        this.flash.fillStyle(rgb(P.rojo), 0.7).fillRect(0, 0, an, 4).fillRect(0, al - 4, an, 4).fillRect(0, 4, 4, al - 8).fillRect(an - 4, 4, 4, al - 8);
      } else if (paso) this.flash.fillStyle(rgb(P.espuma), paso * 0.07).fillRect(0, 0, an, al);
    }
  }
}
