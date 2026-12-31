/** Los caballos, los bichos del campo, la gente de los sitios y los que se cruzan. Solo mira el Mundo. */
import { azar } from '../arte/lienzo.ts';
import { MARCHAS, type Marcha, type Montura } from '../arte/iso/caballo.ts';
import { P } from '../arte/paleta.ts';
import { LIMITES, type Aspecto, type Figura } from '../arte/personaje.ts';
import { aireDe } from '../sim/caballos.ts';
import { aspectoCobrador } from '../sim/deudas.ts';
import type { Punto } from '../sim/mapa.ts';
import { retratoDe } from '../sim/charla-seguidores.ts';
import { aCaballo } from '../sim/seguidores.ts';
import { terreno } from '../sim/terreno.ts';
import { MESAS, aspectoParroquiano, elParroquiano, presentes } from '../sim/parroquia.ts';
import type { Caballo, Companero, Cruce, Mundo } from '../sim/tipos.ts';
import type { Monta } from './Album.ts';
import { rgb } from './dibujo.ts';
import { Elenco } from './Elenco.ts';
import { enPantalla, hondo, rumboHacia, rumbos, seVe, type Vista } from './iso.ts';

const A_CABALLO: Figura = { puesta: { sombrero: true, torso: true, panuelo: true, chiripa: true, botas: true }, mojado: 0, postura: 'montado', arma: 'nada' };

export const monturaDe = (c: Pick<Caballo, 'recado' | 'carga'>): Montura => (!c.recado ? 'pelo' : c.carga.length ? 'cargado' : 'recado');
export function marchaDe(aire: ReturnType<typeof aireDe>, paso: 0 | 1 | 2, ms: number): Marcha {
  if (aire === 'galope') return MARCHAS[3 + (Math.floor(ms / 95) % 3)]!;
  if (aire === 'corcovo') return MARCHAS[7 + (Math.floor(ms / 190) % 2)]!;
  if (aire === 'pasta') return 'pasta';
  return paso === 1 ? 'paso1' : paso === 2 ? 'paso2' : 'quieto';
}
export function montaDe(c: Caballo, ms: number): Monta {
  const aire = aireDe(c);
  return { pelaje: c.pelaje, montura: monturaDe(c), marcha: marchaDe(aire, c.mirada.paso, ms), nada: aire === 'nada' };
}
/** Un punto a tanto para atrás y para la derecha de quien mira hacia ese rumbo. */
export function detras(pos: Punto, rumbo: number, atras: number, derecha: number): Punto {
  const a = (rumbo * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a);
  return { x: pos.x - c * atras - s * derecha, y: pos.y - s * atras + c * derecha };
}

export class Tropilla {
  private elenco: Elenco;
  private agua: Phaser.GameObjects.Graphics;

  constructor(escena: Phaser.Scene) {
    this.elenco = new Elenco(escena);
    this.agua = escena.add.graphics();
  }

  actualizar(m: Mundo, ms: number, vista: Vista): void {
    const e = this.elenco, ve = (p: Punto): boolean => seVe(vista, p, 60, 70);
    this.agua.clear();
    e.empezar();
    for (const c of m.caballos) {
      if (!ve(c.pos)) continue;
      const q = montaDe(c, ms), rumbo = rumbos.seguir(`caballo-${c.id}`, c.pos, c.mirada);
      if (q.nada) this.estela(c.pos, ms);
      // El que lleva a quien juega se dibuja con quien juega.
      if (c.estado !== 'montado') e.caballo(`caballo-${c.id}`, q, c.pos, rumbo);
    }
    // Las yeguas de la trilla, en pelo.
    m.faena?.bestias.forEach((b, i) => {
      if (b.clase !== 'yegua' || !ve(b.pos)) return;
      e.caballo(`faena-${i}`, { pelaje: (i * 3 + 1) % 10, montura: 'pelo', marcha: marchaDe('paso', b.paso, ms), nada: false }, b.pos, rumbos.seguirLado(`faena-${i}`, b.pos, b.espejo));
    });
    for (const b of m.bichos) {
      if (!ve(b.pos)) continue;
      const k = `bicho-${b.id}`, rumbo = rumbos.seguirLado(k, b.pos, b.espejo);
      if (b.estado === 'cueva') { e.cosa(k, 'cueva', b.pos); continue; }
      // El chancho plantado escarba con la pata antes de embestir.
      const paso = b.humor === 'bufa' ? Math.floor(ms / 140) % 2 : b.corre && !b.paso ? 1 : b.paso;
      e.bicho(k, b.estado === 'caido' ? (b.clase === 'oveja' ? 'oveja-maneada' : `${b.clase}-caido`) : `${b.clase}-${paso}`, b.pos, b.humor === 'bufa' ? rumboHacia(m.jugador.pos.x - b.pos.x, m.jugador.pos.y - b.pos.y) : rumbo);
    }

    for (const g of m.gente) if (ve(g.pos)) e.gente(g.quien, { aspecto: g.aspecto }, g.pos, rumbos.seguir(g.quien, g.pos, g.mirada), g.mirada.paso);
    // En la mesa, cada uno la mira.
    for (const mesa of MESAS) if (ve(mesa.pos)) for (const { quien, pos } of presentes(m, mesa.id)) e.gente(`mesa-${quien.id}`, { aspecto: aspectoParroquiano(quien) }, pos, rumboHacia(mesa.pos.x - pos.x, mesa.pos.y - 8 - pos.y), 0);
    const c = m.cobrador;
    if (c && ve(c.pos)) {
      const p = elParroquiano(c.con), aspecto = p ? aspectoParroquiano(p) : aspectoCobrador(), rumbo = rumbos.seguir('cobrador', c.pos, c.mirada);
      for (let i = 0; i < c.cuantos; i++) e.gente(`cobra-${c.con}-${i}`, { aspecto: i ? acompanante(aspecto, i, 17, 'tropero') : aspecto }, detras(c.pos, rumbo, i ? 8 : 0, i === 1 ? -15 : i === 2 ? 15 : 0), rumbo, c.mirada.paso);
    }
    for (const q of m.companeros) if (q.pos && ve(q.pos)) this.companero(m, q, ms);
    if (m.cruce && ve(m.cruce.pos)) this.cruzar(m.cruce, ms);
    e.terminar();
  }

  /** La línea del agua contra el cuerpo del que nada. */
  private estela(pos: Punto, ms: number): void {
    const { x, y } = enPantalla(pos), late = Math.floor(ms / 260) % 2;
    this.agua.setDepth(hondo(pos) - 0.4);
    for (const [rx, color] of [[23 + late * 2, P.espuma], [29 - late * 2, P.aguaLuz]] as const) {
      this.agua.fillStyle(rgb(color));
      for (let i = 0; i < 40; i++) if ((i + late) % 5 > 1) this.agua.fillRect(x + Math.round(Math.cos((i * Math.PI) / 20) * rx), y + Math.round((Math.sin((i * Math.PI) / 20) * rx) / 2), 2, 1);
    }
  }

  /** Uno de los tuyos: montado si vas a caballo, y si no, con el suyo de tiro. */
  private companero(m: Mundo, c: Companero, ms: number): void {
    const e = this.elenco, k = `mio-${c.id}`, pos = c.pos!, { aspecto } = retratoDe(c.id), rumbo = rumbos.seguir(k, pos, c.mirada);
    const flete = (marcha: Marcha, nada: boolean): Monta => ({ pelaje: c.caballo, montura: 'recado', marcha, nada });
    if (!aCaballo(m, c)) {
      e.gente(k, { aspecto }, pos, rumbo, c.mirada.paso);
      if (c.caballo >= 0) e.caballo(`${k}-flete`, flete(marchaDe('paso', c.mirada.paso, ms), false), detras(pos, rumbo, 36, 6), rumbo);
      return;
    }
    const nada = terreno(pos.x, pos.y) === 'agua';
    const corre = c.mirada.paso && Math.hypot(pos.x - m.jugador.pos.x, pos.y - m.jugador.pos.y) > 110;
    if (nada) this.estela(pos, ms);
    e.caballo(k, flete(marchaDe(corre && !nada ? 'galope' : 'paso', c.mirada.paso, ms), nada), pos, rumbo, { aspecto, figura: A_CABALLO });
  }

  /** Quien viene por el camino y los que lo acompañan, en fila detrás. */
  private cruzar(c: Cruce, ms: number): void {
    const e = this.elenco, { mirada } = c, rumbo = rumbos.seguir(`cruce-${c.clase}-${c.nombre}`, c.pos, mirada);
    const van = Math.max(1, Math.min(5, c.cuantos));
    const caminando = c.clase === 'familia', largo = caminando ? 24 : 46;
    for (let i = 0; i < van; i++) {
      const pos = detras(c.pos, rumbo, largo * i, i ? (i % 2 ? 11 : -9) : 0);
      const k = `cruce-${c.clase}-${c.nombre}-${i}`;
      const aspecto = i ? acompanante(c.aspecto, i, c.nombre.length, c.clase) : c.aspecto;
      if (caminando) { e.gente(k, { aspecto }, pos, rumbo, mirada.paso); continue; }
      const montura = c.clase === 'charruas' ? 'pelo' : c.clase === 'mercachifle' ? 'cargado' : 'recado';
      e.caballo(k, { pelaje: (c.pelaje + i * 3) % 10, montura, marcha: marchaDe(c.estado === 'persigue' ? 'galope' : 'paso', mirada.paso, ms + i * 60), nada: false }, pos, rumbo, { aspecto, figura: A_CABALLO });
    }
    if (caminando) e.cosa('carreta', `cruce-carreta-${rumbo}`, detras(c.pos, rumbo, largo * (van - 1) + 74, 0));
    if (c.clase === 'tropero') for (let i = 0; i < 4; i++) e.bicho(`tropa-${i}`, `vaca-${i % 3}${mirada.paso ? `-${mirada.paso}` : ''}`, detras(c.pos, rumbo, van * largo + 12 + i * 32, i % 2 ? 17 : -13), rumbo);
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
