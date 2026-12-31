/** Todo lo que está parado sobre el campo: objetos del mapa, gente, animales y restos. Solo mira el Mundo. */
import { GENTE, GENTE_DESPUES } from '../arte/gente.ts';
import { MOJADO, P, TELAS } from '../arte/paleta.ts';
import { ACOSTADO_AL, ACOSTADO_APOYO, CUADRO_AL, CUADRO_AN, PIES, type Aspecto, type Figura } from '../arte/personaje.ts';
import { aireDe, montado } from '../sim/caballos.ts';
import { techoCiudad } from '../sim/ciudad-techo.ts';
import { CARNEADA, type Punto } from '../sim/mapa.ts';
import { juntado } from '../sim/salud.ts';
import { aspectoDeHoy } from '../sim/familia.ts';
import { llevaBombacha, otraGente } from '../sim/epoca.ts';
import { cortado } from '../sim/faenas.ts';
import { PRENDAS_CUERPO, type Mundo, type PrendaCuerpo } from '../sim/tipos.ts';
import { Campana } from './Campana.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { SOMBRITA, rgb, texto, texturaFigura } from './dibujo.ts';
import { Tropilla, type Montado } from './Tropilla.ts';
import { Fijas, type Vista } from './Zonas.ts';
import { claveFigura, cuadroTumba, cuadroVaca, cuadroVibora, figuraDe, peonArmado, signoPeon } from './mundo-vista.ts';

type Persona = { img: Phaser.GameObjects.Image; sombra: Phaser.GameObjects.Image };
/** Sobre la noche: lo que hay que ver aunque esté oscuro. */
export const SOBRE_NOCHE = 8e5;

const claveGente = (quien: 'peon0' | 'peon1', armado: boolean): string => `gente-${quien}-${armado ? 'armado' : 'quieto'}`;
const ARMADO: Figura = { puesta: { sombrero: true, torso: true, panuelo: true, chiripa: true, botas: true }, mojado: 0, postura: 'parado', arma: 'trabuco' };

export class Actores {
  private escena: Phaser.Scene;
  readonly fijas: Fijas;
  readonly tropilla: Tropilla;
  /** Soldados, carpas y humo de las campañas. */
  readonly campana: Campana;
  /** Por el id de cada una. */
  readonly vacas = new Map<number, Phaser.GameObjects.Image>();
  private peones: (Persona & { signo: Phaser.GameObjects.Image })[] = [];
  private vecinos: Persona[] = [];
  private viboras: Phaser.GameObjects.Image[] = [];
  private tumbas: Phaser.GameObjects.Image[] = [];
  private colgadas: Phaser.GameObjects.Image[] = [];
  private puesto: Phaser.GameObjects.Image[] = [];
  private cuerda: Phaser.GameObjects.Graphics;
  private lapida: Phaser.GameObjects.BitmapText;
  private yo: Persona;
  private claveTumbas = '';
  private claveRopa = '';
  private clavePago = '';
  private aspecto: Aspecto;
  /** Dónde va sentado quien juega, o null si está a pie. */
  asiento: Montado | null = null;
  private vestido = new Map<string, string>();
  /** El bulto o los baldes de la changa. */
  private carga: Phaser.GameObjects.Image;

  constructor(escena: Phaser.Scene, m: Mundo) {
    this.escena = escena;
    this.aspecto = m.aspecto;
    this.fijas = new Fijas(escena);
    this.tropilla = new Tropilla(escena);
    this.campana = new Campana(escena);
    escena.events.once('shutdown', () => this.campana.destruir());

    this.vestirPago(m);
    this.peones = m.peones.map((_, i) => ({
      ...this.persona(claveGente(i ? 'peon1' : 'peon0', false)),
      signo: escena.add.image(0, 0, OBJETOS_ATLAS, 'signo-duda').setVisible(false),
    }));
    this.vecinos = m.vecinos.map((v) => this.persona(`gente-${v.quien}`));

    this.puesto = ([['carneada-1', -20, -10], ['carneada-0', 24, -8]] as const).map(([n, dx, dy]) => {
      const img = escena.add.image(CARNEADA.x + dx, CARNEADA.y + dy, OBJETOS_ATLAS, n);
      return img.setOrigin(0.5, (img.height - 2) / img.height).setDepth(CARNEADA.y + dy);
    });
    this.cuerda = escena.add.graphics();
    this.lapida = texto(escena, 0, 0, '', P.hueso).setDepth(SOBRE_NOCHE).setVisible(false);
    this.yo = this.persona(this.vestir(figuraDe(m)));
    this.carga = escena.add.image(0, 0, OBJETOS_ATLAS, 'carga-bulto').setVisible(false);
  }

  /** Peones y vecinos, según el año: después de 1850 en los puestos del pago hay otra gente. Solo se redibuja si cambió algo. */
  private vestirPago(m: Mundo): void {
    const gente = otraGente() ? GENTE_DESPUES : GENTE;
    const clave = `${otraGente()}-${llevaBombacha(GENTE.peon0)}-${llevaBombacha(gente.paisano)}`;
    if (clave === this.clavePago) return;
    this.clavePago = clave;
    for (const quien of ['peon0', 'peon1'] as const) {
      texturaFigura(this.escena, claveGente(quien, false), GENTE[quien]);
      texturaFigura(this.escena, claveGente(quien, true), GENTE[quien], ARMADO);
    }
    for (const v of m.vecinos) texturaFigura(this.escena, `gente-${v.quien}`, gente[v.quien]);
  }

  private persona(clave: string): Persona {
    const sombra = this.escena.add.image(0, 0, SOMBRITA);
    const img = this.escena.add.image(0, 0, clave, 'frente-0').setOrigin(0.5, PIES / CUADRO_AL);
    return { img, sombra };
  }

  /** La textura de quien juega se redibuja solo si cambió la figura. */
  private vestir(figura: Figura): string {
    const clave = `yo-${figura.postura}-${figura.arma}${figura.enRistre ? '-r' : ''}`;
    const sello = `${claveFigura(figura)}-${this.aspecto.pelo}-${this.aspecto.prenda}${this.aspecto.tela}${llevaBombacha(this.aspecto) ? '-b' : ''}`;
    if (this.vestido.get(clave) !== sello) {
      texturaFigura(this.escena, clave, this.aspecto, figura);
      this.vestido.set(clave, sello);
    }
    return clave;
  }

  /** Lo que se acarrea: el bulto va al hombro; los baldes, a los lados, y de costado se ve uno. */
  private cargar(m: Mundo, x: number, y: number, espejo: boolean, parado: boolean): void {
    const c = m.ciudad.changa;
    const lleva = !!c?.lleva && c.clase !== 'faroles' && parado;
    this.carga.setVisible(lleva);
    if (!lleva) return;
    const { vista } = m.jugador.mirada;
    if (c.clase === 'bultos') {
      const lado = vista === 'costado' ? (espejo ? 8 : -8) : vista === 'frente' ? -11 : 11;
      this.carga.setFrame('carga-bulto').setPosition(x + lado, y - 11).setOrigin(0.5, 1).setDepth(vista === 'costado' ? y + 0.1 : y + 0.3);
    } else if (vista === 'costado') this.carga.setFrame('carga-balde').setPosition(x, y - 1).setOrigin(0.5, 1).setDepth(y + 0.3);
    else this.carga.setFrame('carga-agua').setPosition(x, y + 1).setOrigin(0.5, 1).setDepth(vista === 'frente' ? y + 0.1 : y + 0.3);
  }

  private ubicar(p: Persona, x: number, y: number, profundidad = y): void {
    p.img.setPosition(x, y).setDepth(profundidad);
    p.sombra.setPosition(x, y - 1).setDepth(profundidad - 0.5);
  }

  actualizar(m: Mundo, ms: number, arma: Figura['arma'], hacia: Punto | null, vista: Vista): void {
    const ve = (x: number, y: number, medio: number, al: number): boolean =>
      x + medio > vista.x && x - medio < vista.x + vista.an && y + 6 > vista.y && y - al < vista.y + vista.al;
    const { pos: yo } = m.jugador;
    // Con los años salen canas.
    this.aspecto = aspectoDeHoy(m.aspecto, m.yo.nacio, m.minuto);
    this.vestirPago(m);
    this.fijas.actualizar(vista);
    for (const p of this.fijas.piezas.values()) {
      let visible = !p.sin && ve(p.x, p.y, p.medio, p.al);
      if (visible && (p.objeto.tipo === 'marcela' || p.objeto.tipo === 'guaco')) visible = !juntado(m, p.id);
      if (visible && m.faena && cortado(m, p.objeto)) visible = false;
      p.img.setVisible(visible);
      if (!visible || p.al < 40) continue;
      // Un árbol por delante deja ver a quien juega.
      const tapa = p.y > yo.y && Math.abs(p.x - yo.x) < p.medio + 2 && p.y - p.al < yo.y - 6;
      p.img.setAlpha(tapa ? 0.45 : 1);
    }
    const llama = `fogon-${Math.floor(ms / 140) % 3}`;
    for (const { img } of this.fijas.de('fogon')) if (img.visible) img.setFrame(llama, false, false);

    // Quien juega.
    const j = m.jugador;
    const figura = figuraDe(m, arma);
    // Con la lanza y a la carrera, se baja para cargar.
    const corre = figura.arma === 'lanza' && figura.postura === 'montado' ? montado(m) : null;
    if (corre && aireDe(corre) === 'galope') figura.enRistre = true;
    const clave = this.vestir(figura);
    const x = Math.round(j.pos.x);
    const y = Math.round(j.pos.y);
    const acostado = figura.postura === 'acostado';
    let cuadro = acostado ? 'frente-0' : `${j.mirada.vista}-${j.mirada.paso}`;
    let espejo = !acostado && j.mirada.espejo;
    if (hacia && !acostado) { cuadro = 'costado-0'; espejo = hacia.x < j.pos.x; }
    const c = figura.postura === 'montado' ? montado(m) : null;
    const asiento = this.asiento = c && this.tropilla.asiento(c, ms);
    if (asiento) {
      this.yo.img.setTexture(clave, `${asiento.vista}-0`).setOrigin(0).setFlipX(asiento.espejo).setCrop();
      this.yo.img.setPosition(asiento.x, asiento.y).setDepth(y + 0.2);
      // Nadando, el agua le llega a la cintura.
      if (asiento.alto < CUADRO_AL) this.yo.img.setCrop(0, 0, CUADRO_AN, asiento.alto);
    } else {
      this.yo.img.setCrop().setTexture(clave, cuadro).setOrigin(0.5, acostado ? ACOSTADO_APOYO / ACOSTADO_AL : PIES / CUADRO_AL).setFlipX(espejo);
      this.ubicar(this.yo, x, y, y + 0.2);
    }
    this.yo.sombra.setVisible(!acostado && !asiento);
    // Durmiendo en el cuarto o la casa se está adentro: no se ve.
    this.yo.img.setVisible(!techoCiudad(m));
    this.cargar(m, x, y, espejo, !acostado && !asiento);
    this.tropilla.actualizar(m, ms, vista);
    this.campana.actualizar(m, ms, vista);

    for (const [id, img] of this.vacas) if (!m.vacas.some((v) => v.id === id)) { img.destroy(); this.vacas.delete(id); }
    for (const v of m.vacas) {
      let img = this.vacas.get(v.id);
      if (!img) this.vacas.set(v.id, (img = this.escena.add.image(0, 0, OBJETOS_ATLAS, 'vaca-0')));
      const vx = Math.round(v.pos.x);
      const vy = Math.round(v.pos.y);
      const enElSuelo = v.estado === 'muerta' || v.estado === 'osamenta';
      img.setFrame(cuadroVaca(v), true, false);
      img.setOrigin(0.5, (img.height - 2) / img.height).setPosition(vx, vy).setFlipX(v.espejo)
        // Lo que está en el suelo queda debajo de quien se para al lado.
        .setDepth(enElSuelo ? vy - 6 : vy).setVisible(ve(vx, vy, 24, 36));
    }

    m.peones.forEach((p, i) => {
      const e = this.peones[i]!;
      const px = Math.round(p.pos.x);
      const py = Math.round(p.pos.y);
      const visible = ve(px, py, 16, 50);
      e.img.setTexture(claveGente(i ? 'peon1' : 'peon0', peonArmado(p)), `${p.mirada.vista}-${p.mirada.paso}`).setFlipX(p.mirada.espejo).setVisible(visible);
      e.sombra.setVisible(visible);
      this.ubicar(e, px, py);
      const signo = signoPeon(p);
      e.signo.setVisible(!!signo && visible);
      if (signo) e.signo.setFrame(signo, true, false).setOrigin(0.5, 1).setPosition(px, py - 31).setDepth(SOBRE_NOCHE);
    });

    m.vecinos.forEach((v, i) => {
      const e = this.vecinos[i]!;
      const visible = v.presente && ve(v.pos.x, v.pos.y, 12, 34);
      e.img.setFrame(`${v.mirada.vista}-${v.mirada.paso}`, false, false).setFlipX(v.mirada.espejo).setVisible(visible);
      e.sombra.setVisible(visible);
      this.ubicar(e, Math.round(v.pos.x), Math.round(v.pos.y));
    });

    while (this.viboras.length < m.viboras.length) this.viboras.push(this.escena.add.image(0, 0, OBJETOS_ATLAS, 'vibora-quieta').setOrigin(0.5, 13 / 16));
    this.viboras.forEach((img, i) => {
      const v = m.viboras[i];
      if (!v) { img.setVisible(false); return; }
      const vx = Math.round(v.pos.x);
      const vy = Math.round(v.pos.y);
      // Apenas por delante del pajonal donde vive.
      img.setFrame(cuadroVibora(v, ms), false, false).setPosition(vx, vy).setFlipX(v.espejo).setDepth(vy + 0.4).setVisible(ve(vx, vy, 16, 20));
    });

    this.tumbasAlDia(m);
    this.ropaAlDia(m);
    for (const img of this.puesto) img.setVisible(m.carneada.activa && ve(img.x, img.y, 24, 40));
  }

  /** Cruz si hubo entierro; si no, el cuerpo donde cayó, con los restos de su poncho. */
  private tumbasAlDia(m: Mundo): void {
    const clave = m.tumbas.map((t) => `${t.pos.x},${t.pos.y},${cuadroTumba(m, t)}`).join(';');
    if (clave !== this.claveTumbas) {
      this.claveTumbas = clave;
      for (const t of this.tumbas) t.destroy();
      this.tumbas = [];
      const atlas = this.escena.textures.get(OBJETOS_ATLAS);
      const poner = (cuadro: string, x: number, y: number, profundidad: number): Phaser.GameObjects.Image => {
        const img = this.escena.add.image(x, y, OBJETOS_ATLAS, cuadro);
        img.setOrigin(0.5, (img.height - 2) / img.height).setDepth(profundidad);
        this.tumbas.push(img);
        return img;
      };
      for (const t of m.tumbas) {
        const x = Math.round(t.pos.x);
        const y = Math.round(t.pos.y);
        const cuadro = cuadroTumba(m, t);
        // Si el atlas todavía no trae los restos, al menos se marca el lugar.
        poner(atlas.has(cuadro) ? cuadro : 'cruz', x, y, cuadro === 'cruz' ? y - 1 : y - 7);
        if (cuadro === 'resto-0' && atlas.has('resto-ropa')) poner('resto-ropa', x, y, y - 6.9).setTint(rgb((TELAS[t.tela] ?? TELAS[0]!).base));
      }
    }
    // El nombre se lee solo de cerca y solo en la cruz.
    const { pos } = m.jugador;
    const cerca = m.muerte ? undefined : m.tumbas.find((t) => t.enterrada && Math.hypot(t.pos.x - pos.x, t.pos.y - pos.y) < 36);
    this.lapida.setVisible(!!cerca);
    if (cerca) {
      this.lapida.setText(cerca.nombre);
      this.lapida.setPosition(Math.round(cerca.pos.x - this.lapida.width / 2), Math.round(cerca.pos.y) - 40);
    }
  }

  /** La ropa colgada: cada prenda teñida con su color, más oscura si todavía está mojada. */
  private ropaAlDia(m: Mundo): void {
    const colgadas = PRENDAS_CUERPO.filter((p) => m.jugador.ropa[p].donde === 'colgada' && m.jugador.ropa[p].lugar);
    const clave = colgadas.map((p) => `${p}:${m.jugador.ropa[p].lugar!.x},${m.jugador.ropa[p].lugar!.y}:${m.jugador.ropa[p].agua >= 25}`).join(';');
    if (clave === this.claveRopa) return;
    this.claveRopa = clave;
    for (const i of this.colgadas) i.destroy();
    this.cuerda.clear();
    this.colgadas = colgadas.map((p) => {
      const e = m.jugador.ropa[p];
      // La simulación las guarda juntas; acá se separan para que se vea cada una.
      const x = Math.round(e.lugar!.x + (PRENDAS_CUERPO.indexOf(p) - 2) * 7);
      const y = Math.round(e.lugar!.y);
      const color = this.tinte(p, m.aspecto);
      const tinte = e.agua >= 25 ? (MOJADO[1]!.get(color) ?? color) : color;
      this.cuerda.fillStyle(rgb(P.maderaHonda)).fillRect(x - 8, y - 20, 16, 1).fillRect(x - 8, y - 20, 1, 20).fillRect(x + 7, y - 20, 1, 20);
      return this.escena.add.image(x, y - 1, OBJETOS_ATLAS, `cuelga-${p}`).setOrigin(0.5, 1).setTint(rgb(tinte)).setDepth(y - 0.3);
    });
    if (colgadas.length) this.cuerda.setDepth(Math.round(m.jugador.ropa[colgadas[0]!].lugar!.y) - 0.4);
  }

  private tinte(p: PrendaCuerpo, a: Aspecto): number {
    if (p === 'botas') return P.maderaLuz;
    const i = p === 'sombrero' ? a.colorSombrero : p === 'torso' ? a.tela : p === 'panuelo' ? a.panuelo : a.chiripa;
    return (TELAS[i] ?? TELAS[0]!).base;
  }
}
