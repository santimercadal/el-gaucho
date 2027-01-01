/** Barras, reloj, carteles, cartel de acción y botones. Se redibuja solo lo que cambia. */
import { P } from '../arte/paleta.ts';
import { ajustes, duraAviso, renglon, teclaDe } from '../plataforma/ajustes.ts';
import { cuantasTira, siguienteArma } from '../sim/armas.ts';
import { armaEnMano, esDeTiro } from '../sim/armas-mano.ts';
import { montado } from '../sim/caballos.ts';
import { AGUANTE, CABALLO, NECESIDAD } from '../sim/numeros.ts';
import { fecha } from '../sim/mundo.ts';
import { MESES } from '../sim/tiempo.ts';
import { debeEnTotal } from '../sim/deudas.ts';
import type { Caballo, Mal, Mundo } from '../sim/tipos.ts';
import { destino } from '../sim/carta.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { caja, centradoVarios, centradoY, fuenteActual, medidor, rgb, texto, tonoTexto } from './dibujo.ts';
import { enPantalla, rumboHacia } from './iso.ts';
import { BOTONES, adentro, colaNueva, correrCola, disponer, encolar, enLeguas, envolver, envolverParejo, type Boton, type Disposicion, type Medir, type Rect } from './logica.ts';

const PROFUNDIDAD = 1e6;
const BARRAS = [['salud', 'icono-salud', P.rojo], ['comida', 'icono-comida', P.paja], ['agua', 'icono-agua', P.aguaLuz], ['sueno', 'icono-sueno', P.florVioleta], ['calor', 'icono-calor', P.fuego]] as const;
/** La del aire propio, para correr. Se achica y se pone roja cuando no alcanza para arrancar. */
const FILAS = BARRAS.length + 1;
/** Las del caballo que se monta, debajo de las propias. */
const FLETE = [['aire', 'icono-aire', P.pastoLuz, CABALLO.minimoAire], ['fondo', 'icono-fondo', P.paja, CABALLO.cansado]] as const;
/** Cuánto queda a la vista lo que entró o salió, en ms. */
const CAMBIO_PLATA = 2200;
/** Alto del renglón de la plata, con su aire. */
const RENGLON_PLATA = 16;
/** Y el del arma que se lleva en la mano, que muestra el ícono entero. */
const RENGLON_ARMA = 23;
/** La flecha del rumbo, para arriba y para arriba a la derecha: las otras seis salen girando estas dos. */
const FLECHAS = [
  ['....f....', '...fff...', '..fffff..', '.fffffff.', '...fff...', '...fff...', '...fff...', '...fff...', '.........'],
  ['.........', '..ffffff.', '...fffff.', '....ffff.', '...fffff.', '..fff.ff.', '.fff...f.', '..f......', '.........'],
] as const;
/** ¿Va pintado ese píxel de la flecha, mirando para ese rumbo de pantalla (0 este, en el sentido del reloj)? */
function enFlecha(rumbo: number, x: number, y: number): boolean {
  let a = x, b = y;
  for (let k = Math.floor(((rumbo + 2) % 8) / 2); k > 0; k--) [a, b] = [b, 8 - a];
  return FLECHAS[rumbo % 2 ? 1 : 0]![b]![a] === 'f';
}
const MALES: Record<Mal, string> = { veneno: 'Veneno', sangrado: 'Sangrás', empacho: 'Empacho', enfriado: 'Fiebre', borracho: 'Mareado',
  infeccion: 'Infección', descompostura: 'Descompostura', pulmonia: 'Pulmonía', viruela: 'Viruela', coral: 'Ves doble' };

/** obra: lo que abre la tecla F, o nada. */
export type Pie = { rotulo: string; obra: string; activa: boolean; agachado: boolean; /** La acción quedó enganchada con un toque. */ fija?: boolean };
/** Lo que muestra cada botón del teléfono; null: ahora no hace falta. */
function iconoDe(m: Mundo, b: Boton): string | null {
  switch (b) {
    case 'accion': return 'icono-mano';
    // A caballo no hay cómo agacharse.
    case 'agacharse': return montado(m) ? null : 'icono-agachado';
    case 'montar': return m.caballos.some((c) => c.dueno === 'mio') ? 'icono-herradura' : null;
    case 'arma': { const a = armaEnMano(m) ?? siguienteArma(m); return a && `item-${a}`; }
    default: return `icono-${b}`;
  }
}
type Cosa = Phaser.GameObjects.Graphics | Phaser.GameObjects.BitmapText | Phaser.GameObjects.Image;

export class Hud {
  disposicion!: Disposicion;
  /** El cartel de acción que está a la vista, para poder pulsarlo con el mouse. */
  cartelAccion: Rect | null = null;
  /** El de la obra, el caballo o el mate que se tiene al lado. */
  cartelObra: Rect | null = null;
  private aLaVista: Boton[] = [];
  /** Ya corrió alguna vez: la tecla no hace falta recordarla. */
  private corrio = false;
  private escena: Phaser.Scene;
  /** Lo que ocupa la columna de la izquierda, con el arma y los males. */
  private columna = { an: 0, al: 0 };
  /** Lo que se dice en el mundo va por encima de los carteles de abajo. */
  private pisoHabla = 0;
  private medir: Medir;
  private tactil = false;
  private cola = colaNueva();
  private habla: string | null = null;
  private barras: Phaser.GameObjects.Graphics;
  private iconos: Phaser.GameObjects.Image[];
  private males: Cosa[] = [];
  private arma: Cosa[] = [];
  private plata: Cosa[] = [];
  /** La última plata vista, y lo que cambió hace poco. */
  private tenia: number | null = null;
  private cambio = { cuanto: 0, queda: 0 };
  private flete: Phaser.GameObjects.Graphics;
  private aguante: Phaser.GameObjects.Graphics;
  private deAguante: Cosa[];
  private iconosFlete: Phaser.GameObjects.Image[];
  private reloj: Phaser.GameObjects.Graphics;
  private hora: Phaser.GameObjects.BitmapText;
  private cielo: Phaser.GameObjects.BitmapText;
  private rumbo: Cosa[] = [];
  private carteles: Cosa[] = [];
  private accion: Cosa[] = [];
  private botones: Cosa[] = [];
  private claves = { barras: '', flete: '-', reloj: '', accion: '-', botones: '', males: '-', plata: '', rumbo: '', arma: '-', aguante: '' };
  private sucio = true;

  constructor(escena: Phaser.Scene) {
    this.escena = escena;
    this.medir = medidor(escena);
    this.barras = this.fijo(escena.add.graphics());
    this.reloj = this.fijo(escena.add.graphics());
    this.iconos = BARRAS.map(([, icono]) => this.fijo(escena.add.image(0, 0, OBJETOS_ATLAS, icono).setOrigin(0), 1));
    this.aguante = this.fijo(escena.add.graphics());
    this.deAguante = [this.fijo(escena.add.image(0, 0, OBJETOS_ATLAS, 'icono-aguante').setOrigin(0), 1), this.fijo(texto(escena, 0, 0, 'Shift', P.linea), 1)];
    this.flete = this.fijo(escena.add.graphics());
    this.iconosFlete = FLETE.map(([, icono]) => {
      const img = this.fijo(escena.add.image(0, 0, OBJETOS_ATLAS).setOrigin(0).setVisible(false), 1);
      return escena.textures.get(OBJETOS_ATLAS).has(icono) ? img.setFrame(icono, true, false) : img;
    });
    this.hora = this.fijo(texto(escena, 0, 0, '', P.hueso), 1);
    this.cielo = this.fijo(texto(escena, 0, 0, '', P.aguaLuz), 1);
  }

  private fijo<T extends Cosa>(o: T, encima = 0): T {
    o.setScrollFactor(0).setDepth(PROFUNDIDAD + encima);
    return o;
  }

  acomodar(css: number, tactil: boolean): void {
    this.tactil = tactil;
    const { lado, botones } = ajustes();
    // La palanca a la derecha deja los botones a la izquierda.
    this.disposicion = disponer(this.escena.scale.width, this.escena.scale.height, css, tactil, { izquierda: lado === 'derecha', grandes: botones === 'grandes' });
    this.cola.dura = duraAviso();
    // Lo que se escribió una vez cambia de letra y de tono con los ajustes.
    for (const t of [this.hora, this.cielo, this.deAguante[1] as Phaser.GameObjects.BitmapText]) t.setFont(fuenteActual());
    this.hora.setTint(rgb(tonoTexto(P.hueso)));
    this.cielo.setTint(rgb(tonoTexto(P.aguaLuz)));
    this.claves = { barras: '', flete: '-', reloj: '', accion: '-', botones: '', males: '-', plata: '', rumbo: '', arma: '-', aguante: '' };
    this.sucio = true;
  }

  cartel(s: string, solo = false): void {
    encolar(this.cola, s, solo);
  }

  /** Dos carteles largos juntos llegarían al medio de la pantalla: el segundo espera a que se vaya el primero. */
  private readonly entran = (textos: string[]): boolean => {
    const { an, al } = this.disposicion.carteles;
    return textos.reduce((s, q) => s + envolver(q, an - 12, this.medir).length * renglon() + 11, 0) <= al;
  };

  /** Lo que alguien dice en el mundo, abajo, mientras el juego sigue. */
  decir(s: string | null): void {
    if (s === this.habla) return;
    this.habla = s;
    this.sucio = true;
  }

  actualizar(m: Mundo, ms: number, pie: Pie, reducido: boolean): void {
    if (correrCola(this.cola, ms, this.entran)) this.sucio = true;
    this.pintarBarras(m, reducido);
    this.pintarPlata(m, ms);
    this.pintarReloj(m);
    this.pintarRumbo(m);
    this.pintarAccion(pie);
    this.pintarBotones(m, pie);
    if (this.sucio) this.pintarCarteles();
  }

  private pintarBarras(m: Mundo, reducido: boolean): void {
    const c = m.jugador.cuerpo;
    // El marco de lo que está mal late despacio (una vez por segundo).
    const late = reducido ? 0 : Math.floor(this.escena.time.now / 500) % 2;
    const clave = BARRAS.map(([k]) => Math.ceil(c[k] / 2) + (c[k] < NECESIDAD.aviso ? late * 100 : 0)).join();
    if (clave !== this.claves.barras) {
      this.claves.barras = clave;
      const g = this.barras.clear();
      const { x, y } = this.disposicion.barras;
      BARRAS.forEach(([k, , color], i) => {
        const v = c[k];
        const mal = v < NECESIDAD.aviso;
        const fila = y + i * 11;
        // Lo que baja se alarga y cambia de marco: se nota sin mirar el color.
        const an = mal ? 54 : v < 50 ? 47 : 40;
        g.fillStyle(rgb(P.linea), 0.75).fillRect(x, fila - 1, 11, 11);
        this.iconos[i]!.setPosition(x + 1, fila);
        caja(g, x + 12, fila + 1, an, 7, P.maderaHonda, mal ? (late ? P.rojo : P.fuegoBlanco) : P.linea);
        g.fillStyle(rgb(mal ? P.rojo : color)).fillRect(x + 13, fila + 2, Math.max(v > 0 ? 1 : 0, Math.round(((an - 2) * v) / 100)), 5);
        if (mal) g.fillStyle(rgb(P.hueso)).fillRect(x + 13, fila + 2, 1, 5);
      });
    }

    this.pintarAguante(m);
    const flete = montado(m);
    const alto = flete ? FLETE.length * 11 + 3 : 0;
    this.pintarFlete(flete);
    const conArma = this.pintarArma(m, this.disposicion.barras.y + FILAS * 11 + 2 + alto + RENGLON_PLATA) ? RENGLON_ARMA : 0;
    const males = alto + conArma + Object.keys(m.jugador.males).join() + (m.buscado > 0 ? `|${Math.ceil(m.buscado / 20)}` : '');
    if (males === this.claves.males) return;
    this.claves.males = males;
    for (const o of this.males) o.destroy();
    this.males = [];
    let y = this.disposicion.barras.y + FILAS * 11 + 2 + alto + RENGLON_PLATA + conArma, an = 72;
    for (const mal of Object.keys(m.jugador.males) as Mal[]) {
      const g = this.fijo(this.escena.add.graphics());
      caja(g, 3, y, Math.ceil(this.medir(MALES[mal])) + 18, 13, P.rojoSombra, P.linea);
      const icono = `icono-${mal}`;
      this.males.push(g);
      if (this.escena.textures.get(OBJETOS_ATLAS).has(icono)) this.males.push(this.fijo(this.escena.add.image(5, y + 2, OBJETOS_ATLAS, icono).setOrigin(0), 1));
      this.males.push(
        this.fijo(texto(this.escena, 17, centradoY(y, 13), MALES[mal], P.hueso), 1));
      an = Math.max(an, Math.ceil(this.medir(MALES[mal])) + 21);
      y += 14;
    }
    if (an !== this.columna.an || y !== this.columna.al) { this.columna = { an, al: y }; this.sucio = true; }
    if (m.buscado > 0) {
      const { reloj } = this.disposicion;
      const ry = reloj.y + reloj.al + 2;
      const g = this.fijo(this.escena.add.graphics());
      const an = 92;
      const rx = reloj.x + reloj.an - an;
      caja(g, rx, ry, an, 13, P.rojoSombra, P.linea);
      const nivel = Math.ceil(m.buscado / 20);
      for (let i = 0; i < 5; i++) caja(g, rx + an - 32 + i * 6, ry + 3, 5, 7, i < nivel ? P.flor : P.maderaHonda, P.linea);
      this.males.push(g, this.fijo(texto(this.escena, rx + 4, centradoY(ry, 13), 'Te buscan', P.hueso), 1));
    }
  }

  /** El arma en la mano, con lo que queda para tirar y la tecla que pasa a la otra. Devuelve si hay algo que mostrar. */
  private pintarArma(m: Mundo, y: number): boolean {
    const arma = armaEnMano(m);
    const queda = !arma || !esDeTiro(arma) ? '' : arma === 'trabuco' ? `${m.armas.cargado ? 'cargado' : 'sin cargar'} · ${cuantasTira(m, arma)}` : `×${cuantasTira(m, arma)}`;
    const clave = `${arma}|${queda}|${y}|${this.tactil}`;
    if (clave === this.claves.arma) return !!arma;
    this.claves.arma = clave;
    for (const o of this.arma) o.destroy();
    this.arma = [];
    if (!arma) return false;
    const g = this.fijo(this.escena.add.graphics());
    const an = Math.ceil(this.medir(queda));
    const x = 3 + 20 + (an ? an + 4 : 0);
    const tecla = this.tactil || ajustes().ayudas === 'no' ? '' : teclaDe('arma');
    const anTecla = tecla ? Math.max(13, Math.ceil(this.medir(tecla)) + 7) : 0;
    caja(g, 3, y, x + (anTecla ? anTecla + 3 : 0) - 3, 20, P.maderaHonda, P.linea);
    this.arma = [g, this.fijo(this.escena.add.image(5, y + 2, OBJETOS_ATLAS, `item-${arma}`).setOrigin(0), 1)];
    const seca = esDeTiro(arma) && (arma === 'trabuco' ? !m.armas.cargado : !cuantasTira(m, arma));
    if (queda) this.arma.push(this.fijo(texto(this.escena, 24, centradoY(y, 20), queda, seca ? P.rosado : P.hueso), 1));
    if (tecla) {
      caja(g, x, y + 3, anTecla, 13, P.cal, P.linea);
      this.arma.push(this.fijo(texto(this.escena, x + Math.ceil((anTecla - this.medir(tecla)) / 2), centradoY(y + 3, 13), tecla, P.linea), 1));
    }
    return true;
  }

  /** La plata que se lleva y lo que se debe, debajo de las barras. Lo que entra o sale se muestra un momento al lado. */
  private pintarPlata(m: Mundo, ms: number): void {
    const hay = m.jugador.plata;
    if (this.tenia !== null && hay !== this.tenia) this.cambio = { cuanto: (this.cambio.queda > 0 ? this.cambio.cuanto : 0) + hay - this.tenia, queda: CAMBIO_PLATA };
    this.tenia = hay;
    this.cambio.queda = Math.max(0, this.cambio.queda - ms);
    const debe = debeEnTotal(m);
    const cambio = this.cambio.queda && this.cambio.cuanto ? `${this.cambio.cuanto > 0 ? '+' : ''}${this.cambio.cuanto}` : '';
    const y = this.disposicion.barras.y + FILAS * 11 + 2 + (montado(m) ? FLETE.length * 11 + 3 : 0);
    const clave = `${hay}|${debe}|${cambio}|${y}`;
    if (clave === this.claves.plata) return;
    this.claves.plata = clave;
    for (const o of this.plata) o.destroy();
    const g = this.fijo(this.escena.add.graphics());
    this.plata = [g, this.fijo(this.escena.add.image(5, y + 2, OBJETOS_ATLAS, 'icono-plata').setOrigin(0), 1)];
    let x = 17;
    const escribir = (s: string, color: number): void => {
      this.plata.push(this.fijo(texto(this.escena, x, centradoY(y, 13), s, color), 1));
      x += Math.ceil(this.medir(s)) + 5;
    };
    escribir(`${hay}`, P.hueso);
    if (debe) escribir(`debés ${debe}`, P.rosado);
    caja(g, 3, y, x - 3, 13, P.maderaHonda, debe ? P.rojo : P.linea);
    x += 3;
    if (cambio) {
      const x0 = x - 3;
      escribir(cambio, this.cambio.cuanto > 0 ? P.pajaLuz : P.rosado);
      caja(g, x0, y, x - x0, 13, P.linea, P.linea);
    }
  }

  /** El aire y el fondo del caballo, solo cuando se lo monta. */
  /** Tu aire, con la tecla de correr al lado. A caballo la tecla hace galopar. */
  private pintarAguante(m: Mundo): void {
    const { aire } = m.jugador;
    const { x } = this.disposicion.barras;
    const mal = aire < AGUANTE.minimo;
    this.corrio ||= m.jugador.corre;
    // Mientras hay un cartel, la tecla se corre: ahí no entran los dos.
    const nombre = teclaDe('correr');
    const conTecla = !this.tactil && ajustes().ayudas === 'si' && !this.corrio && (!this.cola.visibles.length || this.disposicion.carteles.x > x + 98);
    const clave = `${Math.ceil(aire / 2)}${mal}${conTecla}`;
    if (clave === this.claves.aguante) return;
    this.claves.aguante = clave;
    const y = this.disposicion.barras.y + BARRAS.length * 11;
    const g = this.aguante.clear();
    const [icono, tecla] = this.deAguante as [Cosa, Cosa];
    const an = mal ? 47 : 40;
    g.fillStyle(rgb(P.linea), 0.75).fillRect(x, y - 1, 11, 11);
    icono.setPosition(x + 1, y);
    caja(g, x + 12, y + 1, an, 7, P.maderaHonda, mal ? P.rojo : P.linea);
    g.fillStyle(rgb(mal ? P.rojo : P.pastoLuz)).fillRect(x + 13, y + 2, Math.max(aire > 0 ? 1 : 0, Math.round(((an - 2) * aire) / 100)), 5);
    tecla.setVisible(conTecla);
    if (!conTecla) return;
    (tecla as Phaser.GameObjects.BitmapText).setText(nombre);
    caja(g, x + 62, y - 2, Math.ceil(this.medir(nombre)) + 6, 13, P.cal, P.linea);
    tecla.setPosition(x + 65, centradoY(y - 2, 13));
  }

  private pintarFlete(c: Caballo | null): void {
    const clave = c ? FLETE.map(([k, , , poco]) => `${Math.ceil(c[k] / 2)}${c[k] < poco ? '!' : ''}`).join() : '';
    if (clave === this.claves.flete) return;
    this.claves.flete = clave;
    const g = this.flete.clear();
    this.iconosFlete.forEach((i) => i.setVisible(!!c));
    if (!c) return;
    const { x } = this.disposicion.barras;
    const y = this.disposicion.barras.y + FILAS * 11 + 3;
    FLETE.forEach(([k, , color, poco], i) => {
      const v = c[k];
      const mal = v < poco;
      const fila = y + i * 11;
      const an = mal ? 47 : 40;
      g.fillStyle(rgb(P.linea), 0.75).fillRect(x, fila - 1, 11, 11);
      this.iconosFlete[i]!.setPosition(x + 1, fila);
      caja(g, x + 12, fila + 1, an, 7, P.maderaHonda, mal ? P.rojo : P.linea);
      g.fillStyle(rgb(mal ? P.rojo : color)).fillRect(x + 13, fila + 2, Math.max(v > 0 ? 1 : 0, Math.round(((an - 2) * v) / 100)), 5);
    });
  }

  private pintarReloj(m: Mundo): void {
    const f = fecha(m);
    const cielo = m.clima === 'despejado' ? '' : m.clima === 'nublado' ? 'Nublado' : m.clima === 'lluvia' ? 'Llueve' : 'Tormenta';
    // Los minutos van de diez en diez: a este paso el reloj no necesita más.
    const hora = `${f.hora}:${String(f.minuto - (f.minuto % 10)).padStart(2, '0')} · ${MESES[f.mes]} ${f.anio}`;
    const clave = `${hora}${cielo}${m.buscado > 0}`;
    if (clave === this.claves.reloj) return;
    this.claves.reloj = clave;
    const { reloj } = this.disposicion;
    const an = Math.ceil(this.medir(hora)) + 10;
    const x = reloj.x + reloj.an - an;
    const g = this.reloj.clear();
    caja(g, x, reloj.y, an, reloj.al, P.maderaHonda, P.paja);
    this.hora.setText(hora).setPosition(x + 5, centradoY(reloj.y, reloj.al));
    // Debajo de "Te buscan", si está: va pegado al reloj.
    const anCielo = Math.ceil(this.medir(cielo)) + 8;
    const cx = reloj.x + reloj.an - anCielo;
    const cy = reloj.y + reloj.al + 2 + (m.buscado > 0 ? 14 : 0);
    if (cielo) caja(g, cx, cy, anCielo, 13, P.maderaHonda, P.linea);
    this.cielo.setText(cielo).setPosition(cx + 4, centradoY(cy, 13));
  }

  /** Para dónde queda el lugar elegido en el mapa, debajo del reloj. */
  private pintarRumbo(m: Mundo): void {
    const va = destino(m);
    const cerca = va && enPantalla({ x: va.pos.x - m.jugador.pos.x, y: va.pos.y - m.jugador.pos.y });
    const hacia = cerca ? rumboHacia(cerca.x, cerca.y * 2) : 0;
    const { reloj } = this.disposicion;
    const y = reloj.y + reloj.al + 2 + (m.clima !== 'despejado' ? 14 : 0) + (m.buscado > 0 ? 14 : 0);
    const clave = va ? `${va.nombre}|${enLeguas(va.leguas)}|${hacia}|${y}` : '';
    if (clave === this.claves.rumbo) return;
    this.claves.rumbo = clave;
    for (const o of this.rumbo) o.destroy();
    this.rumbo = [];
    if (!va) return;
    const renglones = [...envolver(va.nombre, reloj.an - 24, this.medir), ...envolver(enLeguas(va.leguas), reloj.an - 24, this.medir)];
    const an = Math.max(...renglones.map((r) => Math.ceil(this.medir(r)))) + 23;
    const al = renglones.length * 11 + 4;
    const x = reloj.x + reloj.an - an;
    const g = this.fijo(this.escena.add.graphics());
    caja(g, x, y, an, al, P.maderaHonda, P.paja);
    const fy = y + Math.floor((al - 9) / 2);
    g.fillStyle(rgb(P.pajaLuz));
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) if (enFlecha(hacia, i, j)) g.fillRect(x + 5 + i, fy + j, 1, 1);
    this.rumbo.push(g, ...renglones.map((r, i) => this.fijo(texto(this.escena, x + 18, y + 1 + i * 11, r, P.hueso), 1)));
  }

  private pintarAccion(pie: Pie): void {
    const clave = `${pie.rotulo}|${pie.obra}`;
    if (clave === this.claves.accion) return;
    this.claves.accion = clave;
    for (const o of this.accion) o.destroy();
    this.accion = [];
    this.cartelAccion = this.cartelObra = null;
    this.sucio = true;
    const zona = this.disposicion.accion;
    this.pisoHabla = zona.y + zona.al;
    if (!pie.rotulo) { this.pintarObra(pie.obra); return; }
    const tecla = teclaDe('confirmar'), anTecla = Math.max(13, Math.ceil(this.medir(tecla)) + 7);
    const prefijo = this.tactil ? 22 : ajustes().ayudas === 'no' ? 4 : anTecla + 9;
    const renglones = envolver(pie.rotulo, zona.an - prefijo - 10, this.medir);
    const an = Math.min(zona.an, Math.ceil(Math.max(...renglones.map(this.medir))) + prefijo + 10);
    const al = Math.max(22, renglones.length * renglon() + 8);
    const x = zona.x + Math.floor((zona.an - an) / 2);
    const y = zona.y + zona.al - al;
    this.cartelAccion = { x, y, an, al };
    this.pisoHabla = y;
    const g = this.fijo(this.escena.add.graphics());
    caja(g, x, y, an, al, P.maderaHonda, P.paja);
    this.accion.push(g);
    const medio = y + Math.floor(al / 2);
    if (this.tactil) this.accion.push(this.fijo(this.escena.add.image(x + 5, medio - 8, OBJETOS_ATLAS, 'icono-mano').setOrigin(0), 1));
    else if (ajustes().ayudas === 'si') {
      caja(g, x + 6, medio - 7, anTecla, 13, P.cal, P.linea);
      this.accion.push(this.fijo(texto(this.escena, x + 6 + Math.ceil((anTecla - this.medir(tecla)) / 2), centradoY(medio - 7, 13), tecla, P.linea), 1));
    }
    renglones.forEach((r, i) => this.accion.push(this.fijo(texto(this.escena, x + prefijo + 4, centradoVarios(y, al, renglones.length, renglon()) + i * renglon(), r, P.hueso), 1)));
    this.pintarObra(pie.obra);
  }

  /** La segunda tecla, arriba de la acción: abre el panel de la obra que se tiene al lado. */
  private pintarObra(rotulo: string): void {
    if (!rotulo) return;
    const zona = this.disposicion.accion;
    // Con el dedo va sin la letra y más alto, para acertarle.
    const conTecla = !this.tactil && ajustes().ayudas === 'si';
    const tecla = teclaDe('obra'), anTecla = Math.max(13, Math.ceil(this.medir(tecla)) + 7);
    const an = Math.min(zona.an, Math.ceil(this.medir(rotulo)) + (conTecla ? anTecla + 15 : 16));
    const al = this.tactil ? Math.max(22, this.disposicion.boton - 6) : 17;
    const x = zona.x + Math.floor((zona.an - an) / 2);
    const y = this.pisoHabla - al - 2;
    const g = this.fijo(this.escena.add.graphics());
    caja(g, x, y, an, al, P.maderaHonda, P.linea);
    this.accion.push(g, this.fijo(texto(this.escena, x + (conTecla ? anTecla + 9 : 8), centradoY(y, al), rotulo, P.hueso), 1));
    if (conTecla) { caja(g, x + 4, y + 2, anTecla, 13, P.cal, P.linea); this.accion.push(this.fijo(texto(this.escena, x + 4 + Math.ceil((anTecla - this.medir(tecla)) / 2), centradoY(y + 2, 13), tecla, P.linea), 1)); }
    this.cartelObra = { x, y, an, al };
    this.pisoHabla = y;
  }

  /** Qué botón hay ahí. Con teclado y mouse no hay ninguno. */
  botonEn(x: number, y: number): Boton | 'pausa' | null {
    if (this.tactil && adentro(this.disposicion.pausa, x, y)) return 'pausa';
    return this.aLaVista.find((b) => adentro(this.disposicion.botones[b], x, y)) ?? null;
  }

  private pintarBotones(m: Mundo, pie: Pie): void {
    const iconos = this.tactil ? BOTONES.map((b) => iconoDe(m, b)) : [];
    const prendido: Partial<Record<Boton, boolean>> = { accion: pie.activa, agacharse: pie.agachado, arma: !!armaEnMano(m), montar: !!montado(m) };
    const clave = iconos.map((i, n) => `${i}${prendido[BOTONES[n]!] ? '+' : ''}`).join() + this.tactil + !!pie.fija;
    if (clave === this.claves.botones) return;
    this.claves.botones = clave;
    for (const o of this.botones) o.destroy();
    this.botones = [];
    this.aLaVista = BOTONES.filter((_, n) => iconos[n]);
    if (!this.tactil) return;
    const g = this.fijo(this.escena.add.graphics());
    this.botones.push(g);
    this.pintarBotonPausa(g);
    for (const b of this.aLaVista) {
      const r = this.disposicion.botones[b];
      // Enganchada con un toque: el botón queda hundido, distinto del que solo está prendido.
      const hundido = b === 'accion' && !!pie.fija, baja = hundido ? 1 : 0;
      this.marcoBoton(g, r, !!prendido[b], hundido);
      this.botones.push(this.fijo(this.escena.add.image(r.x + Math.floor((r.an - 16) / 2), r.y + Math.floor((r.al - 16) / 2) + baja, OBJETOS_ATLAS, iconos[BOTONES.indexOf(b)]!).setOrigin(0), 1));
    }
  }

  private marcoBoton(g: Phaser.GameObjects.Graphics, r: Rect, prendido: boolean, hundido: boolean): void {
    const y = r.y + (hundido ? 1 : 0), al = r.al - (hundido ? 1 : 0);
    g.fillStyle(rgb(P.linea), 0.85).fillRect(r.x + 1, y, r.an - 2, al).fillRect(r.x, y + 1, r.an, al - 2);
    g.fillStyle(rgb(hundido ? P.maderaHonda : prendido ? P.pajaSombra : P.madera)).fillRect(r.x + 2, y + 2, r.an - 4, al - 4);
    g.fillStyle(rgb(hundido ? P.pajaHonda : prendido ? P.pajaLuz : P.maderaLuz)).fillRect(r.x + 2, y + 2, r.an - 4, 1);
  }

  /** Dos rayas, arriba en la punta. */
  private pintarBotonPausa(g: Phaser.GameObjects.Graphics): void {
    const r = this.disposicion.pausa;
    this.marcoBoton(g, r, false, false);
    const x = r.x + Math.floor(r.an / 2), y = r.y + Math.floor((r.al - 12) / 2);
    for (const dx of [-5, 1]) {
      g.fillStyle(rgb(P.linea)).fillRect(x + dx - 1, y - 1, 6, 14);
      g.fillStyle(rgb(P.hueso)).fillRect(x + dx, y, 4, 12);
      g.fillStyle(rgb(P.calSombra)).fillRect(x + dx, y + 10, 4, 2);
    }
  }

  private pintarCarteles(): void {
    this.sucio = false;
    for (const o of this.carteles) o.destroy();
    this.carteles = [];
    const d = this.disposicion;
    const globo = (dicho: string, x: number, an: number, y: (al: number) => number, borde: number, color: number): number => {
      const renglones = envolverParejo(dicho, an - 12, this.medir);
      const ancho = Math.ceil(Math.max(...renglones.map(this.medir))) + 12;
      const al = renglones.length * renglon() + 8;
      const gx = x + Math.floor((an - ancho) / 2);
      const gy = y(al);
      const g = this.fijo(this.escena.add.graphics(), 2);
      caja(g, gx, gy, ancho, al, P.maderaHonda, borde);
      this.carteles.push(g);
      renglones.forEach((r, i) => this.carteles.push(this.fijo(texto(this.escena, gx + Math.floor((ancho - this.medir(r)) / 2), gy + 3 + i * renglon(), r, color), 3)));
      return al;
    };
    // En pantallas angostas van debajo de toda la columna; en las demás, al lado.
    let y = d.carteles.x < 72 ? Math.max(d.carteles.y, this.columna.al + 3) : d.carteles.y;
    for (const q of this.cola.visibles) y += globo(q.texto, d.carteles.x, d.carteles.an, () => y, P.paja, P.hueso) + 3;
    if (this.habla) {
      const piso = this.pisoHabla;
      // Si la columna de la izquierda llega hasta ahí abajo, se corre al costado.
      const corre = this.columna.al > piso - 38 ? this.columna.an + 4 - d.accion.x : 0;
      const sitio = d.accion.an - corre;
      const an = Math.min(sitio, 280);
      globo(this.habla, d.accion.x + corre + Math.floor((sitio - an) / 2), an, (al) => piso - al - 4, P.hojaLuz, P.pajaLuz);
    }
  }
}
