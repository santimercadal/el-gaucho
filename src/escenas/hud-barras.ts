/**
 * Las barras, en píxeles: la llena se achica a un ícono y un cabo; la que se usa lleva medallón y marco; la que está
 * baja cambia de forma (medallón con puntas, rayado, cartel de «!») y late. Se entiende sin color.
 */
import { P } from '../arte/paleta.ts';
import { ajustes } from '../plataforma/ajustes.ts';
import { montado } from '../sim/caballos.ts';
import { AGUANTE, CABALLO, NECESIDAD } from '../sim/numeros.ts';
import type { Mundo } from '../sim/tipos.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { rgb, tonoFondo } from './dibujo.ts';
import { LARGO, acercar, aireALaVista, estadoDe, golpeNuevo, latido, relleno, seguirGolpe, type Estado, type Golpe } from './hud-cuentas.ts';

type Tonos = readonly [luz: number, base: number, sombra: number];
const ROJO: Tonos = [P.rojoLuz, P.rojo, P.rojoSombra];
type Barra = { icono: string; /** Cuando está baja, si cambia de dibujo. */ bajo?: string; tonos: Tonos; poco: number; caballo?: true };
const PROPIAS = [
  { de: 'salud', icono: 'icono-salud', tonos: ROJO, poco: NECESIDAD.aviso },
  { de: 'comida', icono: 'icono-comida', tonos: [P.pajaLuz, P.paja, P.pajaSombra], poco: NECESIDAD.aviso },
  { de: 'agua', icono: 'icono-agua', tonos: [P.espuma, P.aguaLuz, P.agua], poco: NECESIDAD.aviso },
  { de: 'sueno', icono: 'icono-sueno', tonos: [P.rosado, P.florVioleta, P.azul], poco: NECESIDAD.aviso },
  // Con frío el fueguito se vuelve copo.
  { de: 'calor', icono: 'icono-calor', bajo: 'icono-enfriado', tonos: [P.fuegoLuz, P.fuego, P.brasa], poco: NECESIDAD.aviso },
] as const satisfies readonly (Barra & { de: keyof Mundo['jugador']['cuerpo'] })[];
const AIRE: Barra = { icono: 'icono-aguante', tonos: [P.secoLuz, P.pastoLuz, P.pastoSombra], poco: AGUANTE.minimo };
const FLETE = [
  { de: 'aire', icono: 'icono-aire', tonos: [P.espuma, P.hojaLuz, P.hoja], poco: CABALLO.minimoAire, caballo: true },
  { de: 'fondo', icono: 'icono-fondo', tonos: [P.tierraLuz, P.tierra, P.tierraSombra], poco: CABALLO.cansado, caballo: true },
] as const satisfies readonly (Barra & { de: 'aire' | 'fondo' })[];
const TODAS: readonly Barra[] = [...PROPIAS, AIRE, ...FLETE];
const FILA_AIRE = PROPIAS.length;

/** Alto de la fila de cada estado, con su aire. */
const ALTO: Record<Estado, number> = { llena: 10, media: 13, baja: 16 };
/** El cartel de «!» que sigue a la barra baja. l: contorno, Y: fondo, O: el signo. */
const AVISO = ['....l....', '...lYl...', '...lOl...', '..lYOYl..', '..lYOYl..', '.lYYYYYl.', '.lYYOYYl.', 'lYYYYYYYl', 'lllllllll'];
/** El mismo cartel en tiras de un color: Phaser recorre los rectángulos en cada cuadro, y así son menos. */
const TIRAS = AVISO.flatMap((f, y) => [...f.matchAll(/l+|O+|Y+/g)].map((q) => [q.index, y, q[0].length, q[0][0]!] as const));

type Dato = { estado: Estado; an: number; golpe: Golpe };

export class Barras {
  private g: Phaser.GameObjects.Graphics;
  private iconos: Phaser.GameObjects.Image[];
  private datos: (Dato | null)[] = TODAS.map(() => null);
  private aire = 0;
  private clave = '';
  /** Dónde quedó la fila del aire y hasta dónde llega, para la tecla de correr. */
  yAire: number | null = null;
  finAire = 0;

  constructor(escena: Phaser.Scene, fijo: <T extends Phaser.GameObjects.Graphics | Phaser.GameObjects.Image>(o: T, encima?: number) => T) {
    this.g = fijo(escena.add.graphics());
    this.iconos = TODAS.map(() => fijo(escena.add.image(0, 0, OBJETOS_ATLAS, 'icono-salud').setOrigin(0).setVisible(false), 1));
  }

  /** Cambió la pantalla o los ajustes: se redibuja todo. */
  olvidar(): void {
    this.clave = '';
  }
  /** Otra partida: nada de lo de antes es un golpe. */
  reiniciar(): void {
    this.datos = TODAS.map(() => null);
    this.aire = 0;
    this.clave = '';
  }

  /** Dibuja todas y devuelve lo que ocupan. pista: mostrar la fila del aire aunque esté lleno, sin barra. */
  pintar(m: Mundo, ms: number, t: number, quieto: boolean, x: number, y: number, pista: boolean): { an: number; al: number } {
    const flete = montado(m);
    const vista = aireALaVista(m.jugador.aire, m.jugador.corre, this.aire, ms);
    this.aire = vista.queda;
    const valores: (number | null)[] = [
      ...PROPIAS.map((b) => m.jugador.cuerpo[b.de]),
      vista.ve ? m.jugador.aire : null,
      ...FLETE.map((b) => (flete ? flete[b.de] : null)),
    ];
    const beat = latido(t, quieto);
    const filas: { i: number; y: number; estado: Estado; an: number; w: number; g0: number }[] = [];
    let fy = y, an = 0;
    this.yAire = null;
    valores.forEach((v, i) => {
      if (i === FILA_AIRE + 1 && flete) fy += 3;
      // Sin usarlo, la fila del aire queda solo para enseñar la tecla.
      if (i === FILA_AIRE && v === null) {
        this.datos[i] = null;
        if (pista) { this.yAire = fy; this.finAire = 14; filas.push({ i, y: fy, estado: 'llena', an: 0, w: 0, g0: 0 }); fy += ALTO.llena; }
        return;
      }
      if (v === null) { this.datos[i] = null; return; }
      const b = TODAS[i]!;
      let d = this.datos[i];
      const estado = estadoDe(v, b.poco, d?.estado);
      if (!d) d = this.datos[i] = { estado, an: LARGO[estado], golpe: golpeNuevo(v) };
      d.estado = estado;
      d.an = acercar(d.an, LARGO[estado], ms);
      d.golpe = seguirGolpe(d.golpe, v, ms);
      const dentro = d.an - (estado === 'llena' ? 2 : 4);
      filas.push({ i, y: fy, estado, an: d.an, w: relleno(v, dentro), g0: d.golpe.queda ? relleno(d.golpe.de, dentro) : relleno(v, dentro) });
      if (i === FILA_AIRE) { this.yAire = fy; this.finAire = 15 + d.an + (estado === 'baja' ? 10 : 0); }
      an = Math.max(an, 15 + d.an + (estado === 'baja' ? 10 : 0));
      fy += ALTO[estado];
    });

    const alto = ajustes().contraste === 'alto';
    const clave = `${x},${y},${alto}|` + filas.map((f) => `${f.i}:${f.y}:${f.estado}:${f.an}:${f.w}:${f.g0}${f.estado === 'baja' && beat ? '*' : ''}`).join();
    if (clave !== this.clave) {
      this.clave = clave;
      const g = this.g.clear();
      this.iconos.forEach((q) => q.setVisible(false));
      for (const f of filas) {
        const b = TODAS[f.i]!;
        const bajo = f.estado === 'baja';
        const fondo = b.caballo ? P.tierraHonda : P.maderaHonda;
        const icono = this.iconos[f.i]!.setVisible(true).setFrame(bajo && b.bajo ? b.bajo : b.icono);
        if (f.estado === 'llena') icono.setPosition(x + 3, f.y);
        else if (f.estado === 'media') { medallon(g, x + 2, f.y + 1, fondo, alto); icono.setPosition(x + 3, f.y + 2); }
        else { estrella(g, x + 7, f.y + 7, beat); icono.setPosition(x + 3, f.y + 3); }
        if (!f.an) continue;
        if (f.estado === 'llena') cabo(g, x + 14, f.y + 2, f.an, f.w, b.tonos);
        else barra(g, x + 15, f.y + (bajo ? 3 : 2), f.an, f.w, f.g0, b.tonos, bajo, bajo && beat, alto);
        if (bajo) aviso(g, x + 16 + f.an, f.y + 3, beat);
      }
    }
    return { an: Math.max(an, 20), al: fy - y };
  }
}

const px = (g: Phaser.GameObjects.Graphics, color: number, x: number, y: number, an: number, al: number): void => {
  if (an > 0 && al > 0) g.fillStyle(rgb(color)).fillRect(x, y, an, al);
};
/** Rectángulo sin las cuatro esquinas. */
const redondo = (g: Phaser.GameObjects.Graphics, color: number, x: number, y: number, an: number, al: number): void => {
  px(g, color, x + 1, y, an - 2, al);
  px(g, color, x, y + 1, an, al - 2);
};

/** El redondel del ícono, de 11 por 11, con luz arriba. */
function medallon(g: Phaser.GameObjects.Graphics, x: number, y: number, fondo: number, alto: boolean): void {
  redondo(g, P.linea, x, y, 11, 11);
  px(g, tonoFondo(fondo), x + 1, y + 1, 9, 9);
  px(g, alto ? P.pajaLuz : P.pajaSombra, x + 2, y + 1, 7, 1);
}

/** El de lo que está mal: con una punta de cada lado. En el golpe del latido le crece un borde claro. */
function estrella(g: Phaser.GameObjects.Graphics, cx: number, cy: number, grande: boolean): void {
  const forma = (color: number, r: number): void => {
    redondo(g, color, cx - r, cy - r, r * 2 + 1, r * 2 + 1);
    px(g, color, cx - 1, cy - r - 1, 3, r * 2 + 3);
    px(g, color, cx - r - 1, cy - 1, r * 2 + 3, 3);
  };
  if (grande) forma(P.hueso, 6);
  forma(P.linea, 5);
  px(g, P.rojoSombra, cx - 4, cy - 4, 9, 9);
}

/** La llena: un cabo chico, sin marco. */
function cabo(g: Phaser.GameObjects.Graphics, x: number, y: number, an: number, w: number, [luz, base, sombra]: Tonos): void {
  redondo(g, P.linea, x, y, an, 5);
  px(g, tonoFondo(P.maderaHonda), x + 1, y + 1, an - 2, 3);
  px(g, luz, x + 1, y + 1, w, 1);
  px(g, base, x + 1, y + 2, w, 1);
  px(g, sombra, x + 1, y + 3, w, 1);
}

/** La entera, de 9 de alto: contorno, marco de cuero con luz arriba y 5 filas de relleno. */
function barra(g: Phaser.GameObjects.Graphics, x: number, y: number, an: number, w: number, g0: number, tonos: Tonos, bajo: boolean, golpe: boolean, alto: boolean): void {
  redondo(g, P.linea, x, y, an, 9);
  const [arriba, lado, abajo] = golpe ? [P.hueso, P.hueso, P.calSombra] : alto ? [P.hueso, P.pajaLuz, P.paja] : [P.pajaLuz, P.paja, P.pajaHonda];
  px(g, lado, x + 1, y + 1, an - 2, 7);
  px(g, arriba, x + 1, y + 1, an - 2, 1);
  px(g, abajo, x + 1, y + 7, an - 2, 1);
  const ix = x + 2, iy = y + 2;
  px(g, tonoFondo(P.maderaHonda), ix, iy, an - 4, 5);
  px(g, P.linea, ix, iy, an - 4, 1);
  const [luz, base, sombra] = bajo ? ROJO : tonos;
  px(g, luz, ix, iy, w, 1);
  px(g, base, ix, iy + 1, w, 3);
  px(g, sombra, ix, iy + 4, w, 1);
  // Rayado en diagonal: lo que está mal se nota en blanco y negro.
  if (bajo) for (let j = 0; j < 5; j++) for (let i = -(j % 4); i < w; i += 4) px(g, P.linea, ix + Math.max(0, i), iy + j, Math.min(w, i + 2) - Math.max(0, i), 1);
  // Lo que se fue de golpe queda blanco un momento; lo que llegó, también.
  if (g0 > w) px(g, P.hueso, ix + w, iy, g0 - w, 5);
  else if (g0 < w) { px(g, P.fuegoBlanco, ix + g0, iy, w - g0, 5); px(g, P.hueso, ix + g0, iy, w - g0, 2); }
}

function aviso(g: Phaser.GameObjects.Graphics, x: number, y: number, golpe: boolean): void {
  for (const [i, j, an, k] of TIRAS) px(g, k === 'Y' ? (golpe ? P.hueso : P.flor) : P.linea, x + i, y + j, an, 1);
}

/** El cartel de «!» suelto, para la deuda que apura. */
export const dibujarAviso = aviso;
