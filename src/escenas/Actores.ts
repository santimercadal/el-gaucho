/** Todo lo que está parado sobre el campo: objetos del mapa, gente, animales y restos. Solo mira el Mundo. */
import { GENTE, GENTE_DESPUES } from '../arte/gente.ts';
import { MOJADO, P, TELAS } from '../arte/paleta.ts';
import type { Aspecto, Figura } from '../arte/personaje.ts';
import { aireDe, montado } from '../sim/caballos.ts';
import { techoCiudad } from '../sim/ciudad-techo.ts';
import { CARNEADA, type Punto } from '../sim/mapa.ts';
import { juntado } from '../sim/salud.ts';
import { aspectoDeHoy, enAncas } from '../sim/familia.ts';
import { otraGente } from '../sim/epoca.ts';
import { cortado } from '../sim/faenas.ts';
import { PRENDAS_CUERPO, type Mundo, type PrendaCuerpo } from '../sim/tipos.ts';
import { Campana } from './Campana.ts';
import { cuadroEn, rgb, texto } from './dibujo.ts';
import { Elenco } from './Elenco.ts';
import { delCuerpo, enPantalla, hondo, rumboHacia, rumbos, seVe, type Vista } from './iso.ts';
import { Tropilla, montaDe } from './Tropilla.ts';
import { vestidoDeHijo } from './Vida.ts';
import { Fijas } from './Zonas.ts';
import { cuadroTumba, cuadroVaca, cuadroVibora, figuraDe, peonArmado, signoPeon } from './mundo-vista.ts';

/** Sobre la noche: lo que hay que ver aunque esté oscuro. */
export const SOBRE_NOCHE = 8e5;

const ARMADO: Figura = { puesta: { sombrero: true, torso: true, panuelo: true, chiripa: true, botas: true }, mojado: 0, postura: 'parado', arma: 'trabuco' };

export class Actores {
  readonly fijas: Fijas;
  readonly tropilla: Tropilla;
  /** Soldados, carpas y humo de las campañas. */
  readonly campana: Campana;
  private elenco: Elenco;
  /** Las que se ven, por el id de cada una. */
  readonly vacas = new Map<number, Phaser.GameObjects.Image>();
  /** Para dónde quedó mirando quien juega. */
  rumbo = 2;
  private cuerda: Phaser.GameObjects.Graphics;
  private lapida: Phaser.GameObjects.BitmapText;

  constructor(escena: Phaser.Scene) {
    this.fijas = new Fijas(escena);
    this.tropilla = new Tropilla(escena);
    this.campana = new Campana(escena);
    this.elenco = new Elenco(escena);
    escena.events.once('shutdown', () => this.campana.destruir());
    this.cuerda = escena.add.graphics();
    this.lapida = texto(escena, 0, 0, '', P.hueso).setDepth(SOBRE_NOCHE).setVisible(false);
  }

  actualizar(m: Mundo, ms: number, arma: Figura['arma'], hacia: Punto | null, vista: Vista): void {
    const e = this.elenco, ve = (p: Punto, medio = 30, alto = 60): boolean => seVe(vista, p, medio, alto);
    const j = m.jugador;
    this.fijas.actualizar(vista);
    const profYo = hondo(j.pos), yo = enPantalla(j.pos);
    for (const p of this.fijas.piezas.values()) {
      const { img } = p, x = img.x - img.displayOriginX, y = img.y - img.displayOriginY;
      let visible = !p.sin && x < vista.x + vista.an && x + img.width > vista.x && y < vista.y + vista.al && y + img.height > vista.y;
      if (visible && (p.objeto.tipo === 'marcela' || p.objeto.tipo === 'guaco')) visible = !juntado(m, p.id);
      if (visible && m.faena && cortado(m, p.objeto)) visible = false;
      img.setVisible(visible);
      if (!visible || img.height < 40) continue;
      // Lo alto deja ver a quien juega cuando se le pone adelante. A la derecha del dibujo solo está la sombra.
      const tapa = img.depth > profYo && yo.x > x + 2 && yo.x < x + img.width * 0.88 && yo.y - 30 < y + img.height && yo.y - 12 > y;
      img.setAlpha(tapa ? 0.45 : 1);
    }
    const llama = `fogon-${Math.floor(ms / 140) % 3}`;
    for (const { img } of this.fijas.de('fogon')) if (img.visible) cuadroEn(img, llama);

    e.empezar();
    this.quienJuega(m, ms, arma, hacia);
    this.tropilla.actualizar(m, ms, vista);
    this.campana.actualizar(m, ms, vista);

    this.vacas.clear();
    for (const v of m.vacas) {
      if (!ve(v.pos)) continue;
      const caida = v.estado === 'muerta' || v.estado === 'osamenta', k = `vaca-${v.id}`;
      const img = e.bicho(k, cuadroVaca(v), v.pos, caida ? (v.espejo ? 4 : 0) : rumbos.seguirLado(k, v.pos, v.espejo));
      if (img) this.vacas.set(v.id, img);
    }
    m.peones.forEach((p, i) => {
      if (!ve(p.pos)) return;
      const k = `peon-${i}`, img = e.gente(k, { aspecto: GENTE[i ? 'peon1' : 'peon0'], ...(peonArmado(p) ? { figura: ARMADO } : {}) }, p.pos, rumbos.seguir(k, p.pos, p.mirada), p.mirada.paso);
      const signo = signoPeon(p);
      if (signo) cuadroEn(e.imagen(`${k}-signo`), signo).setOrigin(0.5, 1).setPosition(img.x, img.y - 38).setDepth(SOBRE_NOCHE).setVisible(true);
    });
    // Después de 1850 en los puestos del pago hay otra gente.
    const gente = otraGente() ? GENTE_DESPUES : GENTE;
    for (const v of m.vecinos) if (v.presente && ve(v.pos)) {
      const k = `vecino-${v.quien}`;
      e.gente(k, { aspecto: gente[v.quien] }, v.pos, rumbos.seguir(k, v.pos, v.mirada), v.mirada.paso);
    }
    // Apenas por delante del pajonal donde vive.
    m.viboras.forEach((v, i) => { if (ve(v.pos)) e.bicho(`vibora-${i}`, cuadroVibora(v, ms), v.pos, rumbos.seguirLado(`vibora-${i}`, v.pos, v.espejo), 0.4); });
    if (m.carneada.activa) for (const [n, dx, dy] of [['carneada-1', -20, -10], ['carneada-0', 24, -8]] as const) {
      const p = { x: CARNEADA.x + dx, y: CARNEADA.y + dy };
      if (ve(p)) e.cosa(n, n, p);
    }
    this.tumbas(m, ve);
    this.ropa(m, ve);
    e.terminar();
  }

  private quienJuega(m: Mundo, ms: number, arma: Figura['arma'], hacia: Punto | null): void {
    const j = m.jugador, figura = figuraDe(m, arma, ms);
    // Con los años salen canas.
    const quien = { aspecto: aspectoDeHoy(m.aspecto, m.yo.nacio, m.minuto), figura };
    const c = figura.postura === 'montado' ? montado(m) : null, acostado = figura.postura === 'acostado';
    // Con la lanza y a la carrera, se baja para cargar.
    if (c && figura.arma === 'lanza' && aireDe(c) === 'galope') figura.enRistre = true;
    this.rumbo = rumbos.seguir('yo', j.pos, c ? c.mirada : j.mirada);
    if (hacia && !acostado) this.rumbo = rumboHacia(hacia.x - j.pos.x, hacia.y - j.pos.y);
    // Durmiendo en el cuarto o la casa se está adentro: no se ve.
    const afuera = !techoCiudad(m);
    if (c) {
      const h = enAncas(m);
      this.elenco.caballo('yo', montaDe(c, ms), j.pos, this.rumbo, quien, h ? vestidoDeHijo(h, m.minuto) : null);
      return;
    }
    const img = this.elenco.gente('yo', quien, j.pos, acostado ? 0 : this.rumbo, hacia ? 0 : j.mirada.paso, 0.2);
    img.setVisible(img.visible && afuera);
    if (!acostado && afuera) this.cargar(m, img);
  }

  /** Lo que se acarrea: el bulto va al hombro; los baldes, uno en cada mano, y de costado se ve el de este lado. */
  private cargar(m: Mundo, yo: Phaser.GameObjects.Image): void {
    const c = m.ciudad.changa, r = this.rumbo;
    if (!c?.lleva || c.clase === 'faroles') return;
    const img = this.elenco.imagen('carga').setVisible(true);
    const deFrente = r === 1, deEspaldas = r === 5, lado = r === 0 || r > 5 ? 1 : -1;
    if (c.clase === 'bultos') {
      const d = delCuerpo(r, -1, deFrente || deEspaldas ? 6 : lado * 4, 16);
      cuadroEn(img, 'carga-bulto').setOrigin(0.5, 1).setPosition(yo.x + d.x, yo.y + d.y).setDepth(yo.depth + 0.1);
    } else {
      const d = delCuerpo(r, 0, deFrente || deEspaldas ? 0 : lado * 7, 0);
      cuadroEn(img, deFrente || deEspaldas ? 'carga-agua' : 'carga-balde').setOrigin(0.5, 1).setPosition(yo.x + d.x, yo.y + d.y).setDepth(yo.depth + (deEspaldas ? -0.1 : 0.1));
    }
  }

  /** Cruz si hubo entierro; si no, el cuerpo donde cayó, con los restos de su poncho. */
  private tumbas(m: Mundo, ve: (p: Punto) => boolean): void {
    const e = this.elenco;
    m.tumbas.forEach((t, i) => {
      if (!ve(t.pos)) return;
      const cuadro = cuadroTumba(m, t);
      e.cosa(`tumba-${i}`, cuadro, t.pos, false, -0.2);
      if (cuadro === 'resto-0') e.cosa(`tumba-ropa-${i}`, 'resto-ropa', t.pos, false, -0.1)?.setTint(rgb((TELAS[t.tela] ?? TELAS[0]!).base));
    });
    // El nombre se lee solo de cerca y solo en la cruz.
    const { pos } = m.jugador;
    const cerca = m.muerte ? undefined : m.tumbas.find((t) => t.enterrada && Math.hypot(t.pos.x - pos.x, t.pos.y - pos.y) < 36);
    this.lapida.setVisible(!!cerca);
    if (!cerca) return;
    const p = enPantalla(cerca.pos);
    this.lapida.setText(cerca.nombre).setPosition(Math.round(p.x - this.lapida.width / 2), p.y - 44);
  }

  /** La ropa colgada de su cuerda: cada prenda teñida con su color, más oscura si todavía está mojada. */
  private ropa(m: Mundo, ve: (p: Punto) => boolean): void {
    this.cuerda.clear();
    const colgadas = PRENDAS_CUERPO.filter((p) => m.jugador.ropa[p].donde === 'colgada' && m.jugador.ropa[p].lugar && ve(m.jugador.ropa[p].lugar!));
    for (const p of colgadas) {
      const q = m.jugador.ropa[p], i = PRENDAS_CUERPO.indexOf(p) - 2;
      // La simulación las guarda juntas; acá se separan para que se vea cada una.
      const lugar = { x: Math.round(q.lugar!.x) + i * 9, y: Math.round(q.lugar!.y) }, d = enPantalla(lugar);
      const color = this.tinte(p, m.aspecto);
      this.elenco.cosa(`cuelga-${p}`, `cuelga-${p}`, lugar)?.setOrigin(0.5, 1).setPosition(d.x, d.y - 3).setTint(rgb(q.agua >= 25 ? (MOJADO[1]!.get(color) ?? color) : color));
      this.cuerda.setDepth(hondo(lugar) - 0.4).fillStyle(rgb(P.maderaHonda)).fillRect(d.x - 5, d.y - 25, 1, 23).fillRect(d.x + 5, d.y - 20, 1, 23);
      for (let k = -5; k <= 5; k++) this.cuerda.fillRect(d.x + k, d.y - 22 + Math.floor(k / 2), 1, 1);
    }
  }

  private tinte(p: PrendaCuerpo, a: Aspecto): number {
    if (p === 'botas') return P.maderaLuz;
    const i = p === 'sombrero' ? a.colorSombrero : p === 'torso' ? a.tela : p === 'panuelo' ? a.panuelo : a.chiripa;
    return (TELAS[i] ?? TELAS[0]!).base;
  }
}
