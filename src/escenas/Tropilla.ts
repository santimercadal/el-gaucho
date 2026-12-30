/** Los caballos, los bichos del campo, la gente de los sitios y los que se cruzan. Solo mira el Mundo. */
import { azar } from '../arte/lienzo.ts';
import { APOYO, ASIENTO, CABALLO_AL, CABALLO_AN, CUADROS, MARCHAS, cuadroCaballo, type Marcha, type Montura } from '../arte/caballo.ts';
import { P } from '../arte/paleta.ts';
import { CUADRO_AL, CUADRO_AN, LIMITES, MONTADO, PIES, VISTAS, type Aspecto, type Figura } from '../arte/personaje.ts';
import { aireDe } from '../sim/caballos.ts';
import { aspectoCobrador } from '../sim/deudas.ts';
import type { Punto } from '../sim/mapa.ts';
import { retratoDe } from '../sim/charla-seguidores.ts';
import { aCaballo } from '../sim/seguidores.ts';
import { terreno } from '../sim/terreno.ts';
import { MESAS, aspectoParroquiano, elParroquiano, presentes } from '../sim/parroquia.ts';
import type { Caballo, Companero, Cruce, Mirada, Mundo } from '../sim/tipos.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { dibujosDe } from './Dibujos.ts';
import { SOMBRITA, rgb, texturaFigura } from './dibujo.ts';
import type { Vista } from './Zonas.ts';

type Imagen = Phaser.GameObjects.Image;
/** Dónde va el cuadro de quien monta: esquina de arriba a la izquierda, y cuántas filas asoman del agua. */
export type Montado = { x: number; y: number; vista: Mirada['vista']; espejo: boolean; alto: number };

/** Nadando se hunde tanto, y asoma hasta esta fila del cuadro. */
const HUNDE = 9;
const ASOMA = 32;
const A_CABALLO: Figura = { puesta: { sombrero: true, torso: true, panuelo: true, chiripa: true, botas: true }, mojado: 0, postura: 'montado', arma: 'nada' };
const PIE: Figura = { ...A_CABALLO, postura: 'parado' };

export const monturaDe = (c: Pick<Caballo, 'recado' | 'carga'>): Montura => (!c.recado ? 'pelo' : c.carga.length ? 'cargado' : 'recado');
export function marchaDe(aire: ReturnType<typeof aireDe>, paso: 0 | 1 | 2, ms: number): Marcha {
  if (aire === 'galope') return MARCHAS[3 + (Math.floor(ms / 95) % 3)]!;
  if (aire === 'corcovo') return MARCHAS[7 + (Math.floor(ms / 190) % 2)]!;
  if (aire === 'pasta') return 'pasta';
  return paso === 1 ? 'paso1' : paso === 2 ? 'paso2' : 'quieto';
}

type Flete = { img: Imagen; delante: Imagen };
type Paisano = { img: Imagen; sombra: Imagen; clave: string };
/** Un caballo a dibujar, sea de la partida o de alguien que se cruza. */
type Monta = { pelaje: number; montura: Montura; pos: Punto; mirada: Mirada; marcha: Marcha; nada: boolean; jinete: boolean };

export class Tropilla {
  private escena: Phaser.Scene;
  private cuadros: Set<string>;
  private fletes = new Map<string, Flete>();
  private bichos = new Map<number, Imagen>();
  private gente = new Map<string, Paisano>();
  private sueltas = new Map<string, Imagen>();
  private agua: Phaser.GameObjects.Graphics;

  constructor(escena: Phaser.Scene) {
    this.escena = escena;
    this.cuadros = new Set(escena.textures.get(OBJETOS_ATLAS).getFrameNames());
    this.agua = escena.add.graphics();
  }

  actualizar(m: Mundo, ms: number, vista: Vista): void {
    const ve = (p: Punto): boolean => p.x + 70 > vista.x && p.x - 70 < vista.x + vista.an && p.y + 12 > vista.y && p.y - 60 < vista.y + vista.al;
    this.agua.clear();
    const fletes = new Set<string>();
    for (const c of m.caballos) {
      if (!ve(c.pos)) continue;
      fletes.add(`${c.id}`);
      this.flete(`${c.id}`, this.montaDe(c, ms), ms);
    }

    // Las yeguas de la trilla: en pelo, de costado.
    m.faena?.bestias.forEach((b, i) => {
      if (b.clase !== 'yegua' || !ve(b.pos)) return;
      fletes.add(`faena-${i}`);
      const mirada: Mirada = { vista: 'costado', espejo: b.espejo, paso: b.paso };
      this.flete(`faena-${i}`, { pelaje: (i * 3 + 1) % 10, montura: 'pelo', pos: b.pos, mirada, marcha: marchaDe('paso', b.paso, ms), nada: false, jinete: false }, ms);
    });

    const vivos = new Set<number>();
    for (const b of m.bichos) {
      const cuadro = `${b.clase}-${b.corre && !b.paso ? 1 : b.paso}`;
      if (!ve(b.pos) || !this.cuadros.has(cuadro)) continue;
      vivos.add(b.id);
      let img = this.bichos.get(b.id);
      if (!img) this.bichos.set(b.id, (img = this.escena.add.image(0, 0, OBJETOS_ATLAS, cuadro)));
      const y = Math.round(b.pos.y);
      img.setFrame(cuadro, true, false).setOrigin(0.5, (img.height - 2) / img.height).setPosition(Math.round(b.pos.x), y).setFlipX(b.espejo).setDepth(y);
    }
    for (const [id, img] of this.bichos) if (!vivos.has(id)) { img.destroy(); this.bichos.delete(id); }

    const hay = new Set<string>();
    const sueltas = new Set<string>();
    for (const g of m.gente) {
      if (!ve(g.pos)) continue;
      hay.add(g.quien);
      this.paisano(g.quien, g.aspecto, PIE, g.pos, g.mirada);
    }
    for (const mesa of MESAS) if (ve(mesa.pos)) for (const { quien, pos } of presentes(m, mesa.id)) {
      const k = `mesa-${quien.id}`;
      hay.add(k);
      // Los de los costados miran a la mesa; los de atrás, para acá.
      const lado = Math.abs(pos.x - mesa.pos.x) > 24;
      this.paisano(k, aspectoParroquiano(quien), PIE, pos, { vista: lado ? 'costado' : 'frente', espejo: lado && pos.x > mesa.pos.x, paso: 0 });
    }
    const c = m.cobrador;
    if (c && ve(c.pos)) for (let i = 0; i < c.cuantos; i++) {
      const p = elParroquiano(c.con);
      const aspecto = p ? aspectoParroquiano(p) : aspectoCobrador();
      const k = `cobra-${c.con}-${i}`;
      hay.add(k);
      this.paisano(k, i ? acompanante(aspecto, i, 17, 'tropero') : aspecto, PIE, { x: c.pos.x + (i === 1 ? -17 : i === 2 ? 17 : 0), y: c.pos.y - (i ? 6 : 0) }, c.mirada);
    }
    for (const q of m.companeros) if (q.pos && ve(q.pos)) this.companero(m, q, ms, fletes, hay);
    if (m.cruce && ve(m.cruce.pos)) this.cruzar(m.cruce, ms, fletes, hay, sueltas);
    for (const [k, p] of this.gente) if (!hay.has(k)) {
      p.img.destroy();
      p.sombra.destroy();
      this.escena.textures.remove(p.clave);
      this.gente.delete(k);
    }
    for (const [k, img] of this.sueltas) if (!sueltas.has(k)) { img.destroy(); this.sueltas.delete(k); }
    for (const [k, f] of this.fletes) if (!fletes.has(k)) { f.img.destroy(); f.delante.destroy(); this.fletes.delete(k); }
  }

  /** Dónde se sienta quien monta ese caballo en este cuadro. */
  asiento(c: Caballo, ms: number): Montado {
    return this.sentar(this.montaDe(c, ms));
  }
  private montaDe(c: Caballo, ms: number): Monta {
    const aire = aireDe(c);
    return { pelaje: c.pelaje, montura: monturaDe(c), pos: c.pos, mirada: c.mirada, marcha: marchaDe(aire, c.mirada.paso, ms), nada: aire === 'nada', jinete: c.estado === 'montado' };
  }
  private sentar(q: Monta): Montado {
    const a = ASIENTO[q.mirada.vista][q.marcha];
    const izquierda = a.x - MONTADO.x;
    const espejo = q.mirada.vista === 'costado' && q.mirada.espejo;
    const arriba = a.y - MONTADO.y;
    return {
      x: Math.round(q.pos.x) - CABALLO_AN / 2 + (espejo ? CABALLO_AN - CUADRO_AN - izquierda : izquierda),
      y: Math.round(q.pos.y) - APOYO + arriba + (q.nada ? HUNDE : 0),
      vista: q.mirada.vista, espejo, alto: q.nada ? Math.min(CUADRO_AL, ASOMA - arriba) : CUADRO_AL,
    };
  }

  /** La hoja de ese pelaje y montura, o null mientras se dibuja. */
  private hoja(que: 'caballo' | 'delante', pelaje: number, montura: Montura): string | null {
    const clave = `${que}-${pelaje}-${montura}`;
    const dibujos = dibujosDe(this.escena);
    if (dibujos.hay(clave)) return clave;
    dibujos.pedir({ clave, que, pelaje, montura }, (t) => {
      for (const q of CUADROS) t.add(cuadroCaballo(q.vista, q.marcha), 0, MARCHAS.indexOf(q.marcha) * CABALLO_AN, VISTAS.indexOf(q.vista) * CABALLO_AL, CABALLO_AN, CABALLO_AL);
    });
    return null;
  }

  private flete(k: string, q: Monta, ms: number): void {
    let f = this.fletes.get(k);
    const poner = (): Imagen => this.escena.add.image(0, 0, OBJETOS_ATLAS).setOrigin(0).setVisible(false);
    if (!f) this.fletes.set(k, (f = { img: poner(), delante: poner() }));
    const espejo = q.mirada.vista === 'costado' && q.mirada.espejo;
    const x = Math.round(q.pos.x);
    const y = Math.round(q.pos.y);
    const cuadro = cuadroCaballo(q.mirada.vista, q.marcha);
    const vestir = (img: Imagen, clave: string | null, prof: number): void => {
      if (!clave) { img.setVisible(false); return; }
      img.setCrop().setTexture(clave, cuadro).setFlipX(espejo).setPosition(x - CABALLO_AN / 2, y - APOYO + (q.nada ? HUNDE : 0)).setDepth(prof).setVisible(true);
      if (q.nada) img.setCrop(0, 0, CABALLO_AN, ASOMA);
    };
    vestir(f.img, this.hoja('caballo', q.pelaje, q.montura), y);
    // De costado nada tapa al jinete.
    vestir(f.delante, q.jinete && q.mirada.vista !== 'costado' ? this.hoja('delante', q.pelaje, q.montura) : null, y + 0.3);
    if (q.nada) this.estela(x, y - APOYO + HUNDE + ASOMA, q.mirada.vista === 'costado' ? 21 : 13, ms);
  }

  /** La línea del agua contra el cuerpo del que nada. */
  private estela(x: number, y: number, medio: number, ms: number): void {
    const late = Math.floor(ms / 260) % 2;
    this.agua.setDepth(y + 20);
    this.agua.fillStyle(rgb(P.espuma)).fillRect(x - medio, y - 1, medio * 2, 1).fillRect(x - medio - 5 - late * 2, y, 6, 1).fillRect(x + medio - 1 + late * 2, y, 6, 1);
    this.agua.fillStyle(rgb(P.aguaLuz)).fillRect(x - medio + 3, y, medio * 2 - 6, 1).fillRect(x - medio - 1 + late, y + 2, medio, 1).fillRect(x + 3 - late, y + 3, medio - 4, 1);
  }

  private paisano(k: string, aspecto: Aspecto, figura: Figura, pos: Punto, mirada: Mirada): Paisano {
    let p = this.gente.get(k);
    if (!p) {
      const clave = `pais-${k}`;
      texturaFigura(this.escena, clave, aspecto, figura);
      this.gente.set(k, (p = { clave, sombra: this.escena.add.image(0, 0, SOMBRITA), img: this.escena.add.image(0, 0, clave, 'frente-0') }));
    }
    const x = Math.round(pos.x);
    const y = Math.round(pos.y);
    p.img.setFrame(`${mirada.vista}-${mirada.paso}`, false, false).setOrigin(0.5, PIES / CUADRO_AL).setFlipX(mirada.espejo).setPosition(x, y).setDepth(y);
    p.sombra.setPosition(x, y - 1).setDepth(y - 0.5);
    return p;
  }

  private suelta(k: string, cuadro: string, pos: Punto, espejo: boolean, usadas: Set<string>): void {
    if (!this.cuadros.has(cuadro)) return;
    usadas.add(k);
    let img = this.sueltas.get(k);
    if (!img) this.sueltas.set(k, (img = this.escena.add.image(0, 0, OBJETOS_ATLAS, cuadro)));
    const y = Math.round(pos.y);
    img.setFrame(cuadro, true, false).setOrigin(0.5, (img.height - 2) / img.height).setPosition(Math.round(pos.x), y).setFlipX(espejo).setDepth(y);
  }

  /** Uno de los tuyos: montado si vas a caballo, y si no, con el suyo de tiro. */
  private companero(m: Mundo, c: Companero, ms: number, fletes: Set<string>, presentes: Set<string>): void {
    const k = `mio-${c.id.replace(':', '-')}`;
    const { aspecto } = retratoDe(c.id);
    const pos = c.pos!;
    const monta = aCaballo(m, c);
    presentes.add(monta ? `${k}-monta` : k);
    if (!monta) this.paisano(k, aspecto, PIE, pos, c.mirada);
    if (c.caballo < 0) return;
    fletes.add(k);
    if (!monta) {
      const lado = c.mirada.vista === 'costado' && c.mirada.espejo ? 1 : -1;
      const mirada: Mirada = { vista: 'costado', espejo: lado > 0, paso: c.mirada.paso };
      this.flete(k, { pelaje: c.caballo, montura: 'recado', pos: { x: pos.x + lado * 34, y: pos.y - 7 }, mirada, marcha: marchaDe('paso', mirada.paso, ms), nada: false, jinete: false }, ms);
      return;
    }
    const nada = terreno(pos.x, pos.y) === 'agua';
    const corre = c.mirada.paso && Math.hypot(pos.x - m.jugador.pos.x, pos.y - m.jugador.pos.y) > 110;
    const q: Monta = { pelaje: c.caballo, montura: 'recado', pos, mirada: c.mirada, marcha: marchaDe(corre && !nada ? 'galope' : 'paso', c.mirada.paso, ms), nada, jinete: true };
    this.flete(k, q, ms);
    this.montar(k, aspecto, q);
  }
  /** Sentado en su caballo. Hasta que el caballo esté dibujado no se ve a nadie sentado en el aire. */
  private montar(k: string, aspecto: Aspecto, q: Monta): void {
    const clave = `${k}-monta`;
    const p = this.paisano(clave, aspecto, A_CABALLO, q.pos, q.mirada);
    const s = this.sentar(q);
    p.sombra.setVisible(false);
    p.img.setCrop().setFrame(`${s.vista}-0`, false, false).setOrigin(0).setFlipX(s.espejo).setPosition(s.x, s.y).setDepth(Math.round(q.pos.y) + 0.2).setVisible(this.fletes.get(k)!.img.visible);
    if (q.nada) p.img.setCrop(0, 0, CUADRO_AN, s.alto);
  }

  /** Quien viene por el camino y los que lo acompañan, en fila detrás. */
  private cruzar(c: Cruce, ms: number, fletes: Set<string>, presentes: Set<string>, sueltas: Set<string>): void {
    const { mirada } = c;
    const atras = mirada.vista === 'costado' ? { x: mirada.espejo ? 1 : -1, y: 0 } : { x: 0, y: mirada.vista === 'frente' ? -1 : 1 };
    const lugar = (i: number, largo: number): Punto => ({
      x: c.pos.x + atras.x * largo * i + (atras.x ? 0 : (i % 2 ? 1 : -1) * Math.min(i, 1) * 22),
      y: c.pos.y + atras.y * largo * 0.7 * i + (atras.x ? (i % 2 ? 10 : -8) * Math.min(i, 1) : 0),
    });
    const van = Math.max(1, Math.min(5, c.cuantos));
    const caminando = c.clase === 'familia';
    for (let i = 0; i < van; i++) {
      const pos = lugar(i, caminando ? 24 : 48);
      const k = `cruce-${c.clase}-${c.nombre}-${i}`;
      const aspecto = i ? acompanante(c.aspecto, i, c.nombre.length, c.clase) : c.aspecto;
      presentes.add(k);
      if (caminando) { this.paisano(k, aspecto, PIE, pos, mirada); continue; }
      const q: Monta = {
        pelaje: (c.pelaje + i * 3) % 10, montura: c.clase === 'charruas' ? 'pelo' : c.clase === 'mercachifle' ? 'cargado' : 'recado', pos, mirada,
        marcha: marchaDe(c.estado === 'persigue' ? 'galope' : 'paso', mirada.paso, ms + i * 60), nada: false, jinete: true,
      };
      fletes.add(k);
      this.flete(k, q, ms);
      const p = this.paisano(k, aspecto, A_CABALLO, pos, mirada);
      const s = this.sentar(q);
      p.sombra.setVisible(false);
      // Hasta que el caballo esté dibujado no se ve a nadie sentado en el aire.
      p.img.setFrame(`${s.vista}-0`, false, false).setOrigin(0).setFlipX(s.espejo).setPosition(s.x, s.y).setDepth(Math.round(pos.y) + 0.2).setVisible(this.fletes.get(k)!.img.visible);
    }
    const espejo = mirada.vista === 'costado' && mirada.espejo;
    if (caminando) this.suelta('carreta', 'cruce-carreta', lugar(van + 2, 24), espejo, sueltas);
    if (c.clase === 'tropero') for (let i = 0; i < 4; i++) {
      const paso = mirada.paso ? `-${mirada.paso}` : '';
      this.suelta(`tropa-${i}`, `vaca-${i % 3}${paso}`, { x: c.pos.x + atras.x * (van * 48 + 12 + i * 34) + (atras.x ? 0 : i * 26 - 40), y: c.pos.y + atras.y * (van * 34 + 20) + (i % 2 ? 16 : -12) }, espejo, sueltas);
    }
  }
}

/** Los que van con alguien: de su misma gente, cada uno con su cara y su ropa. Los de uniforme lo llevan todos igual. */
export function acompanante(a: Aspecto, i: number, semilla: number, clase: Cruce['clase']): Aspecto {
  const al = (k: number, n: number): number => Math.floor(azar(i, semilla, 960 + k) * n);
  const cambia = (k: keyof Aspecto, n: number): number => al(n, LIMITES[k]);
  const cara = { ...a, pelo: a.pelo === 4 && i ? al(1, 2) : a.pelo };
  if (clase === 'partida') return { ...cara, barba: cambia('barba', 2), peinado: al(3, 2), chiripa: cambia('chiripa', 4) };
  const ropa = { ...cara, colorSombrero: cambia('colorSombrero', 5), tela: cambia('tela', 6), panuelo: cambia('panuelo', 7), chiripa: cambia('chiripa', 8), diseno: cambia('diseno', 9), guarda: cambia('guarda', 10) };
  // Los charrúas van de vincha o en cabeza, con el pelo largo.
  if (clase === 'charruas') return { ...ropa, sombrero: al(11, 2) * 2 };
  // En una familia van mujeres y varones.
  const mujer = clase === 'familia' && i % 2 === (a.prenda === 3 ? 0 : 1);
  return mujer ? { ...ropa, prenda: 3, barba: 0, peinado: 1 + al(12, 3), sombrero: al(13, 2) * 4 }
    : { ...ropa, prenda: al(14, 3), barba: cambia('barba', 15), peinado: al(16, 2), sombrero: al(17, 4) };
}
