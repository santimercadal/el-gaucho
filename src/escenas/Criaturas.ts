/** El perro, los perros ajenos, la luz mala, el hombre del papel, el baile, el canasto y la marca. Solo mira el Mundo. */
import { GENTE } from '../arte/gente.ts';
import { Lienzo } from '../arte/lienzo.ts';
import { P } from '../arte/paleta.ts';
import { CASAS, type Punto } from '../sim/mapa.ts';
import type { Mundo } from '../sim/tipos.ts';
import { SOBRE_NOCHE } from './Actores.ts';
import { apoyar, caja, cuadroEn, medidor, rgb, texto, textura } from './dibujo.ts';
import { bitMarca } from './elegir.ts';
import { Elenco } from './Elenco.ts';
import { delCuerpo, enPantalla, rumboHacia, rumbos } from './iso.ts';
import { cuadroPerro, figuraDe, llevaCanasto } from './mundo-vista.ts';
import { LADO_MARCA } from './paneles-etapa3.ts';

const MARCA_CHICA = 'marca-chica';
/** La marca sobre el anca, a la mitad: cada punto junta un cuadrado de 2×2. */
const LADO_CHICA = Math.ceil(LADO_MARCA / 2);
const LADRIDO = 900;

export class Criaturas {
  private escena: Phaser.Scene;
  private elenco: Elenco;
  private antes: Punto;
  private andando = 0;
  /** Lo que le queda de ladrido al perro de cada casa. */
  private ajenos = CASAS.map((c) => ({ pos: { x: c.x + 38, y: c.y + 8 }, ladra: 0 }));
  private brillo: Phaser.GameObjects.Graphics;
  private dueno: Punto | null = null;
  private rumboDueno = 2;
  private claveMarca = '';
  private globos: { piezas: Phaser.GameObjects.GameObject[]; queda: number }[] = [];
  private nota = 0;

  constructor(escena: Phaser.Scene, m: Mundo) {
    this.escena = escena;
    this.elenco = new Elenco(escena);
    this.antes = { ...m.perro.pos };
    this.brillo = escena.add.graphics().setDepth(SOBRE_NOCHE - 1);
  }

  ladrido(donde: Punto): void {
    for (const a of this.ajenos) if (Math.hypot(a.pos.x - donde.x, a.pos.y - donde.y) < 40) a.ladra = LADRIDO;
    this.globo(donde, '¡Guau!');
  }

  globo(donde: Punto, dicho: string): void {
    const an = Math.ceil(medidor(this.escena)(dicho)) + 8, e = enPantalla(donde);
    const x = Math.round(e.x - an / 2);
    const y = e.y - 34;
    const g = this.escena.add.graphics().setDepth(SOBRE_NOCHE + 2);
    caja(g, x, y, an, 13, P.cal, P.linea);
    this.globos.push({ piezas: [g, texto(this.escena, x + 4, y, dicho, P.linea).setDepth(SOBRE_NOCHE + 3)], queda: LADRIDO });
  }

  actualizar(m: Mundo, ms: number, reloj: number, reducido: boolean, vacas: ReadonlyMap<number, Phaser.GameObjects.Image>): void {
    const e = this.elenco, { pos } = m.jugador;
    e.empezar();
    this.perroAlDia(m, ms);
    this.ajenos.forEach((a, i) => {
      a.ladra = Math.max(0, a.ladra - ms);
      e.bicho(`ajeno-${i}`, a.ladra ? 'perro-ajeno-ladra' : 'perro-ajeno-quieto', a.pos, 1);
    });
    this.luzAlDia(m, reloj, reducido);
    this.visitaAlDia(m, reloj);
    this.baileAlDia(m, ms, reducido);
    this.marcasAlDia(m, vacas);
    // Sobre la cabeza, por delante de quien lo lleva.
    if (llevaCanasto(m) && e.hay('canasto-lleno')) apoyar(cuadroEn(e.imagen('canasto'), 'canasto-lleno').setOrigin(0.5, 1), pos, (m.jugador.agachado ? 18 : 24) + (figuraDe(m).puesta.sombrero ? 2 : 0), 0.4).setVisible(true);
    e.terminar();

    for (let i = this.globos.length - 1; i >= 0; i--) {
      const g = this.globos[i]!;
      g.queda -= ms;
      if (g.queda > 0) continue;
      for (const p of g.piezas) p.destroy();
      this.globos.splice(i, 1);
    }
  }

  private perroAlDia(m: Mundo, ms: number): void {
    const p = m.perro;
    if (p.estado === 'seFue') return;
    if (p.pos.x !== this.antes.x || p.pos.y !== this.antes.y) this.andando = 150;
    else this.andando = Math.max(0, this.andando - ms);
    this.antes = { ...p.pos };
    this.elenco.bicho('perro', cuadroPerro(p, this.andando > 0), p.pos, rumbos.seguirLado('perro', p.pos, p.mirada.espejo));
  }

  private luzAlDia(m: Mundo, reloj: number, reducido: boolean): void {
    const g = this.brillo.clear();
    const l = m.luz;
    if (!l || l.estado !== 'ronda') return;
    const paso = reducido ? 0 : Math.floor(reloj / 260) % 2;
    const { x, y } = enPantalla(l.pos, 8);
    this.elenco.cosa('luz', `luz-${1 + paso}`, l.pos)?.setOrigin(0.5).setPosition(x, y).setDepth(SOBRE_NOCHE);
    // Un resplandor en anillos, para que se vea de lejos sobre la noche.
    for (const r of [14 + paso, 9, 5]) {
      g.fillStyle(rgb(P.aguaLuz), 0.1);
      for (let dy = -r; dy < r; dy++) {
        const medio = Math.round(Math.sqrt(r * r - (dy + 0.5) * (dy + 0.5)));
        g.fillRect(x - medio, y + dy, medio * 2, 1);
      }
    }
  }

  private visitaAlDia(m: Mundo, reloj: number): void {
    const v = m.visita;
    if (!v) { this.dueno = null; return; }
    const antes = this.dueno ?? v.pos, camina = v.estado !== 'espera';
    const dx = camina ? v.pos.x - antes.x : m.jugador.pos.x - v.pos.x, dy = camina ? v.pos.y - antes.y : m.jugador.pos.y - v.pos.y;
    if (Math.hypot(dx, dy) > 0.2) this.rumboDueno = rumboHacia(dx, dy);
    this.dueno = { ...v.pos };
    this.elenco.gente('dueno', { aspecto: GENTE.dueno }, v.pos, this.rumboDueno, camina ? ([1, 0, 2, 0] as const)[Math.floor(reloj / 170) % 4]! : 0);
  }

  private baileAlDia(m: Mundo, ms: number, reducido: boolean): void {
    const b = m.baile;
    const musico = b && m.vecinos.find((v) => v.presente && v.quien === (b.invitados.includes('paisano') ? 'paisano' : b.invitados[0]));
    if (!b || !musico) return;
    const rumbo = rumbos.ver(`vecino-${musico.quien}`), mano = delCuerpo(rumbo, 4, 1, 6);
    // De espaldas la tapa el cuerpo.
    const img = this.elenco.cosa('guitarra', 'guitarra', musico.pos, false, rumbo > 3 && rumbo < 7 ? -0.2 : 0.2);
    img?.setPosition(img.x + mano.x, img.y + mano.y);
    this.nota += ms;
    // Con la pelea se corta la música.
    if (this.nota < 700 || b.pelea === 'ahora' || !this.elenco.hay('signo-nota')) return;
    this.nota = 0;
    const lado = Math.random() * 30 - 15, e = enPantalla(musico.pos);
    const nota = this.escena.add.image(Math.round(e.x + lado), e.y - 36, 'objetos', 'signo-nota').setDepth(SOBRE_NOCHE);
    this.globos.push({ piezas: [nota], queda: 650 });
    if (!reducido) nota.y -= Math.round(Math.abs(lado) / 3);
  }

  private marcasAlDia(m: Mundo, vacas: ReadonlyMap<number, Phaser.GameObjects.Image>): void {
    const clave = m.marca?.join() ?? '';
    if (!clave) return;
    if (clave !== this.claveMarca) {
      this.claveMarca = clave;
      const l = new Lienzo(LADO_CHICA, LADO_CHICA);
      for (let y = 0; y < LADO_MARCA; y++)
        for (let x = 0; x < LADO_MARCA; x++) if (bitMarca(m.marca!, x, y)) l.punto(x >> 1, y >> 1, P.linea);
      textura(this.escena, MARCA_CHICA, l);
    }
    for (const v of m.vacas) {
      const vaca = vacas.get(v.id), rumbo = rumbos.ver(`vaca-${v.id}`);
      // De frente, el anca no se ve.
      if (!v.mia || v.estado === 'muerta' || v.estado === 'osamenta' || !vaca?.visible || rumbo === 1) continue;
      const anca = rumbo === 5 ? delCuerpo(5, -10, 0, 14) : delCuerpo(rumbo, -6, rumbo === 0 || rumbo > 5 ? 5 : -5, 14);
      this.elenco.imagen(`marca-${v.id}`).setTexture(MARCA_CHICA).setOrigin(0.5).setPosition(vaca.x + anca.x, vaca.y + anca.y).setDepth(vaca.depth + 0.1).setVisible(true);
    }
  }
}
