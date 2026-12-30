/** La faena en curso, la gente con vida propia, la pareja y los hijos. Solo mira el Mundo. */
import { BRAZOS_AL, dibujarBrazos } from '../arte/guri.ts';
import { CUADRO_AL, CUADRO_AN, MONTADO, PIES, type Aspecto } from '../arte/personaje.ts';
import { puestosDe } from '../sim/faenas.ts';
import { aspectoDeHoy, enAncas, talleDe } from '../sim/familia.ts';
import type { Punto } from '../sim/mapa.ts';
import { paseantes } from '../sim/paseantes.ts';
import { CORRAL } from '../sim/numeros-faenas.ts';
import type { Mirada, Mundo } from '../sim/tipos.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { cuadroBestia } from './mundo-vista.ts';
import { SOMBRITA, textura, texturaChico, texturaFigura } from './dibujo.ts';
import type { Montado } from './Tropilla.ts';
import { BAJO_TODO, type Vista } from './Zonas.ts';

type Imagen = Phaser.GameObjects.Image;
/** En ancas: cuánto va detrás del jinete, y a qué alto de las patas le queda la cadera. */
const ANCAS = { atras: 9, cadera: 7, pierna: 4 };
type Quien = { img: Imagen; sombra: Imagen; cuna: Imagen | null; clave: string; sello: string };

export class Vida {
  private escena: Phaser.Scene;
  private cuadros: Set<string>;
  /** Lo de la faena se dibuja con las mismas imágenes de siempre: se piden y se guardan. */
  private piezas: Imagen[] = [];
  private gente = new Map<string, Quien>();
  private antes: Punto = { x: -1e9, y: 0 };

  constructor(escena: Phaser.Scene) {
    this.escena = escena;
    this.cuadros = new Set(escena.textures.get(OBJETOS_ATLAS).getFrameNames());
  }

  actualizar(m: Mundo, vista: Vista, asiento: Montado | null): void {
    const ve = (p: Punto): boolean => p.x + 60 > vista.x && p.x - 60 < vista.x + vista.an && p.y + 12 > vista.y && p.y - 70 < vista.y + vista.al;
    this.faena(m, ve);
    const presentes = new Set<string>();
    for (const p of m.personas) {
      if (!p.pos || !ve(p.pos)) continue;
      const k = `persona-${p.id}`;
      presentes.add(k);
      this.poner(k, 'adulto', aspectoDeHoy(p.aspecto, p.nacio, m.minuto), p.pos, p.mirada);
    }
    // Los paseantes salen y se van fuera de cuadro; si el lugar recién se abre, ya están.
    const corrida = Math.abs(vista.x - this.antes.x) > 200 || Math.abs(vista.y - this.antes.y) > 200;
    this.antes = { x: vista.x, y: vista.y };
    for (const p of paseantes(m)) {
      if (!ve(p.pos)) continue;
      const estaba = this.gente.has(p.id);
      const borde = p.pos.x < vista.x || p.pos.x > vista.x + vista.an || p.pos.y < vista.y + 4 || p.pos.y - 34 > vista.y + vista.al;
      if (!estaba && !(p.anda && (borde || corrida))) continue;
      presentes.add(p.id);
      this.poner(p.id, p.guri ? 'guri' : 'adulto', p.aspecto, p.pos, p.mirada);
    }
    const atras = asiento && enAncas(m);
    for (const h of m.hijos) {
      if (!h.pos || !ve(h.pos)) continue;
      const k = `hijo-${h.id}`;
      presentes.add(k);
      this.poner(k, talleDe(h, m.minuto), h.aspecto, h.pos, h.mirada);
      if (h === atras) this.enAncas(this.gente.get(k)!, asiento!, Math.round(m.jugador.pos.y));
    }
    for (const [k, q] of this.gente) if (!presentes.has(k)) this.sacar(k, q);
  }

  private faena(m: Mundo, ve: (p: Punto) => boolean): void {
    const f = m.faena;
    let van = 0;
    const pieza = (cuadro: string, x: number, y: number, espejo: boolean, prof: number): void => {
      if (!this.cuadros.has(cuadro)) return;
      const img = this.piezas[van] ?? (this.piezas[van] = this.escena.add.image(0, 0, OBJETOS_ATLAS));
      van++;
      img.setFrame(cuadro, true, false).setOrigin(0.5, 1).setPosition(Math.round(x), Math.round(y)).setFlipX(espejo).setDepth(prof).setVisible(true);
    };
    if (f) {
      // Lo del piso va sobre el suelo y debajo de las sombras.
      for (const q of puestosDe(m)) if (ve(q)) pieza(q.cuadro, q.x, q.y, false, q.piso ? BAJO_TODO + 0.5 : Math.round(q.y));
      f.bestias.forEach((b, i) => {
        const echado = f.clase === 'yerra' && f.paso === 'marcar' && i === f.hechos;
        const cuadro = echado ? 'ternero-atado' : cuadroBestia(b, i);
        if (!cuadro || !ve(b.pos)) return;
        if (!echado && cuadro !== 'oveja-maneada') { pieza(cuadro, b.pos.x, b.pos.y + 2, b.espejo, Math.round(b.pos.y)); return; }
        // Echado ocupa más: se corre para adentro y mira al medio, así el cerco no le tapa la cabeza.
        const dx = b.pos.x - f.pos.x;
        const borde = CORRAL.ancho - 22;
        pieza(cuadro, f.pos.x + Math.max(-borde, Math.min(borde, dx)), b.pos.y + 2, dx > 0, Math.round(b.pos.y) - 6);
      });
    }
    for (let i = van; i < this.piezas.length; i++) this.piezas[i]!.setVisible(false);
  }

  private poner(k: string, talle: 'adulto' | ReturnType<typeof talleDe>, aspecto: Aspecto, pos: Punto, mirada: Mirada): void {
    const sello = `${talle}-${Object.values(aspecto).join()}`;
    let q = this.gente.get(k);
    if (q && q.sello !== sello) { this.sacar(k, q); q = undefined; }
    if (!q) {
      const clave = `vida-${k}-${talle}`;
      if (talle === 'adulto') texturaFigura(this.escena, clave, aspecto);
      else if (talle === 'brazos') textura(this.escena, clave, dibujarBrazos(aspecto));
      else texturaChico(this.escena, clave, aspecto, talle);
      const enBrazos = talle === 'brazos';
      q = {
        clave, sello, sombra: this.escena.add.image(0, 0, SOMBRITA).setVisible(!enBrazos), img: this.escena.add.image(0, 0, clave, enBrazos ? undefined : 'frente-0'),
        cuna: enBrazos ? this.escena.add.image(0, 0, OBJETOS_ATLAS, 'cuna') : null,
      };
      this.gente.set(k, q);
    }
    const x = Math.round(pos.x);
    const y = Math.round(pos.y);
    if (q.cuna) {
      q.cuna.setOrigin(0.5, 20 / 22).setPosition(x, y).setDepth(y);
      q.img.setOrigin(0).setPosition(x - 7, y - 11 - BRAZOS_AL + 3).setDepth(y + 0.1);
      return;
    }
    q.img.setCrop().setFrame(`${mirada.vista}-${mirada.paso}`, false, false).setOrigin(0.5, PIES / CUADRO_AL).setFlipX(mirada.espejo).setPosition(x, y).setDepth(y);
    q.sombra.setPosition(x, y - 1).setDepth(y - 0.5).setVisible(true);
  }

  /** Sentado detrás de quien juega, agarrado de la cintura. */
  private enAncas(q: Quien, a: Montado, y: number): void {
    if (q.cuna) return;
    const lado = a.vista === 'costado' ? (a.espejo ? ANCAS.atras : -ANCAS.atras) : a.vista === 'frente' ? 4 : 0;
    const lomo = a.y + MONTADO.y + (a.vista === 'espalda' ? 3 : a.vista === 'frente' ? -4 : 0);
    // De espaldas es quien queda más cerca de la cámara; de frente asoma por atrás del hombro.
    q.img.setFrame(`${a.vista}-0`, false, false).setOrigin(0).setFlipX(a.espejo).setPosition(a.x + lado, lomo + ANCAS.cadera - PIES).setDepth(y + (a.vista === 'frente' ? 0.15 : a.vista === 'espalda' ? 0.4 : 0.18));
    q.img.setCrop(0, 0, CUADRO_AN, PIES - ANCAS.cadera + ANCAS.pierna);
    q.sombra.setVisible(false);
  }

  private sacar(k: string, q: Quien): void {
    q.img.destroy();
    q.sombra.destroy();
    q.cuna?.destroy();
    this.escena.textures.remove(q.clave);
    this.gente.delete(k);
  }
}
