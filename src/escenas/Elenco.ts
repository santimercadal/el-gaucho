/** Las imágenes de lo que va y viene, por clave: se piden en cada cuadro y lo que no se pidió se va. */
import type { Punto } from '../sim/pais.ts';
import { AGUA_NADANDO, ponerAnimal, ponerCaballo, ponerCrio, ponerGente, type Monta, type Vestido } from './Album.ts';
import { apoyar, cuadroEn } from './dibujo.ts';

type Imagen = Phaser.GameObjects.Image;
/** Los que se dibujan para donde miran. Lo demás sale del atlas. */
const ANIMAL = /^(vaca|ternera|ternero|buey|oveja|perro|nandu|venado|vibora|coral|tatu|mulita|peludo|chancho)-/;

export class Elenco {
  private escena: Phaser.Scene;
  private cuadros: Set<string>;
  private puestas = new Map<string, { img: Imagen; tic: number }>();
  private tic = 0;

  constructor(escena: Phaser.Scene) {
    this.escena = escena;
    this.cuadros = new Set(escena.textures.get('objetos').getFrameNames());
  }

  empezar(): void {
    this.tic++;
  }
  terminar(): void {
    for (const [k, q] of this.puestas) if (q.tic !== this.tic) { q.img.destroy(); this.puestas.delete(k); }
  }
  /** Si estaba en el cuadro anterior. */
  estaba(k: string): boolean {
    return this.puestas.has(k);
  }

  imagen(k: string): Imagen {
    let q = this.puestas.get(k);
    if (!q) this.puestas.set(k, (q = { img: this.escena.add.image(0, 0, 'objetos').setVisible(false), tic: 0 }));
    q.tic = this.tic;
    return q.img;
  }
  gente(k: string, quien: Vestido, pos: Punto, rumbo: number, paso: 0 | 1 | 2, sobre = 0): Imagen {
    const img = this.imagen(k);
    return apoyar(img, pos, 0, sobre).setVisible(ponerGente(img, quien, rumbo, paso));
  }
  caballo(k: string, q: Monta, pos: Punto, rumbo: number, jinete: Vestido | null = null, ancas: Vestido | null = null): Imagen {
    const img = this.imagen(k);
    return apoyar(img, pos, q.nada ? -AGUA_NADANDO : 0).setVisible(ponerCaballo(img, q, rumbo, jinete, ancas));
  }
  crio(k: string, quien: Vestido, pos: Punto, rumbo: number, alto: number): Imagen {
    const img = this.imagen(k);
    return apoyar(img, pos, alto, 0.2).setVisible(ponerCrio(img, quien.aspecto, rumbo));
  }
  /** Un animal, o cualquier cuadro del atlas si no lo es. null: ese nombre no está. */
  bicho(k: string, nombre: string, pos: Punto, rumbo: number, sobre = 0): Imagen | null {
    if (!ANIMAL.test(nombre)) return this.cosa(k, nombre, pos, rumbo > 2 && rumbo < 7, sobre);
    const img = this.imagen(k);
    return apoyar(img, pos, 0, sobre).setVisible(ponerAnimal(img, nombre, rumbo));
  }
  /** Un nombre que no está dibujaría en silencio cualquier otra cosa. */
  cosa(k: string, nombre: string, pos: Punto, espejo = false, sobre = 0): Imagen | null {
    const cual = espejo && this.cuadros.has(`${nombre}-e`) ? `${nombre}-e` : nombre;
    return this.cuadros.has(cual) ? apoyar(cuadroEn(this.imagen(k), cual), pos, 0, sobre).setVisible(true) : null;
  }
  hay(nombre: string): boolean {
    return this.cuadros.has(nombre);
  }
}
