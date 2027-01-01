/** La mesa de juego a pantalla completa: truco, conga y taba. Muestra de a uno lo que pasó, pide el turno de los demás y manda lo que se elige. */
import { enMonedas, reales } from '../sim/avisos.ts';
import { CASILLEROS, cuadroNaipe, hojaDeNaipes, type Talle } from '../arte/naipes.ts';
import { P } from '../arte/paleta.ts';
import type { Accion } from '../plataforma/entrada.ts';
import { sonar } from '../plataforma/sonido.ts';
import { sucesosMesa, turnoDe } from '../sim/mesa.ts';
import { aspectoParroquiano, elParroquiano } from '../sim/parroquia.ts';
import { malPulso } from '../sim/tragos.ts';
import type { Mesa, Mundo, Pedido } from '../sim/tipos.ts';
import type { CaraTaba } from '../sim/tipos-juegos.ts';
import { OBJETOS_ATLAS } from './Carga.ts';
import { deMesa } from './sonidos.ts';
import { caja, centradoVarios, centradoY, medidor, rgb, texto, textura } from './dibujo.ts';
import { RETRATO, retratar } from './retrato.ts';
import { adentro, envolver, moverFoco, type Enfocable, type Medir, type Rect, type Rumbo } from './logica.ts';
import { CARTA, CHICA, apilar, medirMesa, parada, repartirMano, type Asiento, type Fila, type MedidasMesa } from './mesa-medidas.ts';
import { botones, contar, corto, jugadaDeCarta, manoDe, ordenada, queDecidir, sueltoDe, type BotonMesa, type Modo } from './mesa-textos.ts';

const PROFUNDIDAD = 2e6;
const RUMBOS: Partial<Record<Accion, Rumbo>> = { arriba: 'arriba', abajo: 'abajo', izquierda: 'izquierda', derecha: 'derecha' };
/** Lo que piensa cada uno antes de jugar, y lo que tarda en ir y venir la marca del pulso. */
const PIENSA = 420, VUELO = 900, VAIVEN = 1150;
export type Salida = { a: 'levantarse' } | { a: 'otra' };

/** La plata que hay arriba de la mesa: la de cada rival, lo que pusiste en monedas y el pozo. */
const enLaMesa = (q: Mesa): number =>
  q.vale * (q.sillas.length - 1) + (q.apuesta.clase === 'plata' ? q.vale : q.apuesta.clase === 'lote' ? q.apuesta.plata : 0) + q.pozo;

export class MesaJuego {
  private escena: Phaser.Scene;
  private m: Mundo;
  private pedir: (p: Pedido) => { ok: boolean; dicho: string };
  private salir: (s: Salida) => void;
  private fila: () => number;
  private medir: Medir;
  private piezas: Phaser.GameObjects.GameObject[] = [];
  private medidas!: MedidasMesa;
  private focos: (Enfocable & { boton?: BotonMesa; naipe?: number })[] = [];
  private foco = '';
  private modo: Modo = 'juego';
  private espera = 500;
  private hablo = -1;
  private globo: { silla: number; texto: string } | null = null;
  private gesto: { silla: number; texto: string } | null = null;
  private nota = '';
  /** El tablero que se muestra va atrás de las cuentas hasta que se cuentan. */
  private tantos: [number, number] = [0, 0];
  private plata: number;
  /** null: no se está midiendo el tiro. */
  private pulso: number | null = null;
  private marca: Phaser.GameObjects.Graphics | null = null;
  private taba: { img: Phaser.GameObjects.Image; t: number; cara: CaraTaba } | null = null;
  private cayo: CaraTaba | null = null;
  private reducido: boolean;
  private quieta = 0;

  constructor(escena: Phaser.Scene, m: Mundo, o: { pedir: (p: Pedido) => { ok: boolean; dicho: string }; salir: (s: Salida) => void; fila: () => number; reducido: boolean }) {
    this.escena = escena;
    this.m = m;
    this.pedir = o.pedir;
    this.salir = o.salir;
    this.fila = o.fila;
    this.reducido = o.reducido;
    this.medir = medidor(escena);
    this.plata = m.jugador.plata;
    for (const talle of ['grande', 'chica'] as const) this.hoja(talle);
    const q = m.mesa!;
    q.sillas.forEach((id) => { const p = elParroquiano(id); if (p) retratar(escena, `mesa-${id}`, { aspecto: aspectoParroquiano(p) }); });
    if (q.juego === 'truco') this.tantos = [...q.partida.puntos];
    this.dibujar();
  }

  private hoja(talle: Talle): void {
    const clave = `naipes-${talle}`;
    if (this.escena.textures.exists(clave)) return;
    const t = textura(this.escena, clave, hojaDeNaipes(talle));
    for (let i = 0; i < CASILLEROS; i++) {
      const q = cuadroNaipe(i === 40 ? 'dorso' : i, talle);
      t.add(`${i}`, 0, q.x, q.y, q.an, q.al);
    }
  }

  cerrar(): void {
    this.borrar();
  }
  private borrar(): void {
    for (const p of this.piezas) p.destroy();
    this.piezas = [];
    this.marca = null;
    this.taba = null;
  }

  // ---------- Entrada ----------

  tecla(a: Accion): void {
    if (this.pulso !== null) { if (a === 'confirmar') this.soltar(); else if (a === 'volver') { this.pulso = null; this.dibujar(); } return; }
    if (this.ocupada()) { if (a === 'confirmar') this.espera = 0; return; }
    if (a === 'volver') return this.usar(this.modo === 'juego' ? 'irse' : 'volver');
    if (a === 'confirmar') return this.usar(this.foco);
    const rumbo = RUMBOS[a];
    if (a === 'siguiente') this.foco = this.focos[(this.focos.findIndex((f) => f.id === this.foco) + 1) % this.focos.length]?.id ?? '';
    else if (rumbo) this.foco = this.mover(rumbo);
    else return;
    this.dibujar();
  }
  /** De las cartas a los botones y de vuelta con las flechas de los costados, aunque no estén a la misma altura. */
  private mover(rumbo: Rumbo): string {
    const a = moverFoco(this.focos, this.foco, rumbo);
    if (a !== this.foco || rumbo === 'arriba' || rumbo === 'abajo') return a;
    const era = this.focos.find((f) => f.id === this.foco);
    const otros = this.focos.filter((f) => (rumbo === 'derecha' ? !!f.boton && !era?.boton : !f.boton && !!era?.boton));
    return (rumbo === 'derecha' ? otros[0] : otros.at(-1))?.id ?? a;
  }
  apoyar(x: number, y: number): void {
    if (this.pulso !== null) return this.soltar();
    if (this.ocupada()) { this.espera = 0; return; }
    const f = this.tocado(x, y);
    if (f) this.usar(f.id);
  }
  pasar(x: number, y: number): void {
    const f = this.tocado(x, y);
    if (!f || f.id === this.foco || this.ocupada() || this.pulso !== null) return;
    this.foco = f.id;
    this.dibujar();
  }
  /** Las cartas se enciman: vale la de más arriba. */
  private tocado(x: number, y: number): (typeof this.focos)[number] | undefined {
    return this.focos.findLast((f) => adentro(f, x, y));
  }
  private ocupada(): boolean {
    const q = this.m.mesa;
    return !q || !this.quieta || this.espera > 0 || !!this.taba || sucesosMesa(this.m).length > 0 || (!q.fin && turnoDe(q) !== 0);
  }

  private usar(id: string): void {
    const f = this.focos.find((q) => q.id === id);
    if (id === 'volver') { this.modo = 'juego'; return this.dibujar(); }
    if (!f && id !== 'irse') return;
    if (this.m.mesa?.fin) return this.salir({ a: id === 'otra' ? 'otra' : 'levantarse' });
    if (id === 'irse-si') return this.salir({ a: 'levantarse' });
    if (id === 'irse' || id === 'senas' || id === 'cortar') { this.modo = id; this.foco = ''; return this.dibujar(); }
    if (id === 'tirar') { this.pulso = 0; this.nota = 'Soltala cuando la marca pase por el medio.'; return this.dibujar(); }
    const jugada = f?.naipe !== undefined ? jugadaDeCarta(this.m.mesa!, f.naipe, this.modo) : f?.boton?.jugada;
    if (jugada) this.mandar({ tipo: 'jugada', jugada });
    else if (f?.boton?.pedido) this.mandar(f.boton.pedido);
  }
  private soltar(): void {
    const p = this.pulso!;
    this.pulso = null;
    this.mandar({ tipo: 'jugada', jugada: { tipo: 'tirar', pulso: 1 - Math.abs(p - 0.5) * 2 } });
  }
  private mandar(p: Pedido): void {
    this.modo = 'juego';
    this.foco = '';
    this.hablo = -1;
    this.gesto = null;
    this.cayo = null;
    this.plata = this.m.jugador.plata;
    const { dicho } = this.pedir(p);
    this.nota = dicho;
    // Lo que contestó el mundo se alcanza a leer.
    this.espera = dicho ? 1500 : 0;
    this.quieta = 0;
    if (this.m.mesa) this.dibujar();
  }

  // ---------- El paso ----------

  actualizar(ms: number): void {
    if (this.taba) return this.volar(ms);
    if (this.pulso !== null) return this.medirPulso(ms);
    if (this.espera > 0) { this.espera -= ms; if (this.espera > 0) return; }
    const q = this.m.mesa;
    if (!q) return;
    const s = sucesosMesa(this.m).shift();
    if (s) {
      this.quieta = 0;
      const suena = deMesa(s);
      if (suena) sonar(suena);
      const e = contar(q, s, this.hablo);
      this.hablo = s.de === 'mesa' && s.que.tipo === 'habla' && s.que.frase ? s.que.silla : -1;
      if (e.globo) this.globo = e.globo;
      if (e.gesto) this.gesto = e.gesto;
      if (e.nota) this.nota = e.nota;
      if (s.de === 'truco' && s.que.tipo === 'puntos') this.tantos[s.que.equipo] = Math.max(0, this.tantos[s.que.equipo] + s.que.cuantos);
      this.espera = e.ms;
      if (s.de === 'taba' && s.que.tipo === 'cae') { this.nota = ''; this.dibujar(); return this.lanzar(s.que.cara, s.que.silla); }
      if (e.ms) this.dibujar();
      return;
    }
    if (!this.quieta) {
      // Se terminó de contar: queda lo que hay que decidir.
      this.quieta = 1;
      this.globo = null;
      if (q.juego === 'truco') this.tantos = [...q.partida.puntos];
      const cambio = q.juego === 'taba' ? this.m.jugador.plata - this.plata : 0;
      this.plata = this.m.jugador.plata;
      this.nota = `${cambio ? `${cambio > 0 ? `Ganaste ${cambio}` : `Perdiste ${-cambio}`}. ` : ''}${q.fin && this.nota ? this.nota : queDecidir(q, this.modo)}`;
      if (!q.fin && turnoDe(q) > 0) this.espera = PIENSA;
      return this.dibujar();
    }
    if (!q.fin && turnoDe(q) > 0) {
      this.gesto = null;
      this.cayo = null;
      const { ok, dicho } = this.pedir({ tipo: 'turno' });
      this.quieta = 0;
      if (dicho) this.nota = dicho;
      if (!ok) this.espera = 1000;
    }
  }
  private medirPulso(ms: number): void {
    const antes = this.pulso!;
    // Con vino encima la marca va más rápido.
    const paso = ms / (VAIVEN * (1 - 0.4 * malPulso(this.m)));
    this.reloj = (this.reloj + paso) % 2;
    this.pulso = this.reloj < 1 ? this.reloj : 2 - this.reloj;
    if (antes !== this.pulso) this.pintarPulso();
  }
  private reloj = 0;
  private lanzar(cara: CaraTaba, silla: number): void {
    this.espera = 1000;
    this.nota = '';
    const c = this.medidas.cancha;
    const img = this.poner(this.escena.add.image(0, 0, OBJETOS_ATLAS, 'taba-gira-0').setOrigin(0.5, 1).setScale(2));
    this.taba = { img, t: this.reducido ? VUELO : 0, cara };
    this.hablo = silla;
    img.setPosition(c.x, c.y + 40);
  }
  private volar(ms: number): void {
    const v = this.taba!;
    v.t += ms;
    const c = this.medidas.cancha;
    const f = Math.min(1, v.t / VUELO);
    const x = Math.round(c.x + 14 + (c.an - 60) * f);
    v.img.setPosition(x, Math.round(c.y + 46 - Math.sin(f * Math.PI) * 58));
    v.img.setFrame(f < 1 ? `taba-gira-${Math.floor(v.t / 70) % 3}` : `taba-${v.cara}`, false, false);
    if (f < 1) return;
    this.cayo = v.cara;
    this.taba = null;
    this.nota = contar(this.m.mesa!, { de: 'taba', que: { tipo: 'cae', silla: this.hablo, cara: v.cara } }, -1).nota!;
    this.hablo = -1;
    this.dibujar();
  }

  // ---------- Dibujo ----------

  private poner<T extends Phaser.GameObjects.Graphics | Phaser.GameObjects.BitmapText | Phaser.GameObjects.Image>(o: T): T {
    o.setScrollFactor(0).setDepth(PROFUNDIDAD + this.piezas.length);
    this.piezas.push(o);
    return o;
  }
  private grafico(): Phaser.GameObjects.Graphics { return this.poner(this.escena.add.graphics()); }
  private escribir(x: number, y: number, s: string, color: number): Phaser.GameObjects.BitmapText { return this.poner(texto(this.escena, x, y, s, color)); }
  /** Letra clara con sombra, para leer sobre las tablas. */
  private rotulo(x: number, y: number, s: string, color: number): void {
    this.escribir(x + 1, y + 1, s, P.linea);
    this.escribir(x, y, s, color);
  }
  private naipe(x: number, y: number, n: number | 'dorso', talle: Talle): Phaser.GameObjects.Image {
    return this.poner(this.escena.add.image(x, y, `naipes-${talle}`, `${n === 'dorso' ? 40 : n}`).setOrigin(0));
  }
  private abanico(f: Fila, cartas: readonly (number | 'dorso')[], marcada = -1): void {
    cartas.forEach((n, i) => {
      this.naipe(f.x + f.paso * i, f.y, n, 'chica');
      if (n === marcada) this.borde({ x: f.x + f.paso * i - 1, y: f.y - 1, an: CHICA.an + 2, al: CHICA.al + 2 }, P.fuegoLuz);
    });
  }
  private borde(r: Rect, color: number, g = this.grafico()): void {
    g.fillStyle(rgb(color)).fillRect(r.x, r.y, r.an, 1).fillRect(r.x, r.y + r.al - 1, r.an, 1).fillRect(r.x, r.y, 1, r.al).fillRect(r.x + r.an - 1, r.y, 1, r.al);
  }

  dibujar(): void {
    const q = this.m.mesa;
    if (!q) return;
    const vuela = this.taba;
    this.borrar();
    const { width: an, height: al } = this.escena.scale;
    const k = (this.medidas = medirMesa(an, al, q.juego, q.sillas.length));
    for (let y = 0; y < al; y += 64) for (let x = 0; x < an; x += 64) this.poner(this.escena.add.image(x, y, OBJETOS_ATLAS, q.juego === 'taba' ? 'mesa-pasto' : 'mesa-tablas').setOrigin(0));
    const g = this.grafico();
    const corte: Rect = parada(an, al) ? { x: 0, y: k.pano.al, an, al: al - k.pano.al } : { x: k.pano.an + 2, y: 0, an: an - k.pano.an - 2, al };
    g.fillStyle(rgb(P.linea), 0.45).fillRect(corte.x, corte.y, corte.an, corte.al);
    g.fillStyle(rgb(P.linea)).fillRect(corte.x, corte.y, corte.y ? an : 1, corte.y ? 1 : al);

    this.rivales(q, k);
    if (q.juego === 'truco') this.truco(q, k);
    else if (q.juego === 'conga') this.conga(q, k);
    else this.cancha(q, k);
    this.enfocables(q, k, an, al);
    // Con varios rivales el globo va en el mismo lugar que el gesto.
    if (this.gesto && (!this.globo || q.sillas.length === 2 || q.juego === 'taba')) this.alMedio(k.gesto, k.gesto.y, this.gesto.texto, P.pajaLuz);
    // Mientras no puse cartas, ese lugar es de la nota.
    const anNota = q.juego === 'truco' && !q.partida.mesa[0]!.length ? k.pano.an - k.nota.x - 4 : k.nota.an;
    if (this.nota) envolver(this.nota, anNota, this.medir).slice(0, 3).forEach((r, i) => {
      if (q.juego === 'taba') this.alMedio(k.nota, k.nota.y + i * 11 - 1, r, P.hueso);
      else this.rotulo(k.nota.x, k.nota.y + i * 11 - 1, r, P.hueso);
    });
    if (this.globo) this.hablar(k);
    if (vuela) { this.lanzar(vuela.cara, this.hablo); this.taba!.t = vuela.t; }
  }
  /** Un renglón centrado en ese ancho. */
  private alMedio(r: { x: number; an: number }, y: number, s: string, color: number): void {
    const t = this.cortar(s, r.an);
    this.rotulo(r.x + Math.floor((r.an - this.medir(t)) / 2), y, t, color);
  }
  /** Lo que se lee de cada rival: al medio de su lugar, o al lado del retrato si es uno solo. */
  private deAsiento(a: Asiento, y: number, s: string, color: number): void {
    if (a.medio) this.alMedio(a.nombre, y, s, color);
    else this.rotulo(a.nombre.x, y, this.cortar(s, a.nombre.an), color);
  }
  private cortar(s: string, an: number): string {
    if (this.medir(s) <= an) return s;
    while (s && this.medir(`${s}…`) > an) s = s.slice(0, -1);
    return `${s.trimEnd()}…`;
  }

  private rivales(q: Mesa, k: MedidasMesa): void {
    const toca = turnoDe(q);
    for (const a of k.asientos) {
      const { retrato: r } = a;
      const amigo = q.juego === 'truco' && a.silla % 2 === 0;
      const g = this.grafico();
      caja(g, r.x, r.y, r.an, r.al, P.maderaHonda, toca === a.silla ? P.fuegoLuz : amigo ? P.hojaLuz : P.linea);
      // De la cabeza al pecho.
      const alto = Math.floor((r.al - 2) / r.escala);
      this.poner(this.escena.add.image(r.x, r.y + 1, `mesa-${q.sillas[a.silla]}`).setOrigin(0).setCrop(0, 1, RETRATO.an, alto).setScale(r.escala)).y -= r.escala;
      const fuera = q.juego === 'conga' && q.partida.afuera[a.silla];
      const nombre = q.juego === 'conga' ? `${corto(q, a.silla)}: ${fuera ? 'afuera' : q.partida.puntos[a.silla]}` : corto(q, a.silla);
      this.deAsiento(a, a.nombre.y, nombre, fuera ? P.calHonda : amigo ? P.pastoLuz : P.hueso);
    }
  }

  private truco(q: Mesa & { juego: 'truco' }, k: MedidasMesa): void {
    const t = q.partida;
    const cuentas = t.fase !== 'juega' && t.vistas.some((v) => v.length > 0);
    const v = t.ganadas.length - 1;
    const ultima = v >= 0 && t.ganadas[v] !== null ? t.mesa[t.ganadas[v]!]![v] ?? -1 : -1;
    for (const a of k.asientos) {
      const jugo = cuentas ? t.vistas[a.silla]! : t.mesa[a.silla]!;
      if (a.dorsos) this.abanico(a.dorsos, Array<'dorso'>(Math.max(0, 3 - jugo.length)).fill('dorso'));
      this.abanico(a.medio ? { ...a.jugadas, x: a.jugadas.x + Math.floor(((3 - Math.max(1, jugo.length)) * a.jugadas.paso) / 2) } : a.jugadas, jugo, ultima);
      if (t.afuera[a.silla]) { if (a.medio) this.alMedio(a.nombre, a.jugadas.y + 10, 'Al mazo', P.calSombra); else this.rotulo(a.jugadas.x, a.jugadas.y + 10, 'Al mazo', P.calSombra); }
    }
    this.naipe(k.mazo.x + 2, k.mazo.y - 1, 'dorso', 'chica');
    this.naipe(k.mazo.x, k.mazo.y, 'dorso', 'chica');
    this.naipe(k.pozo.x, k.pozo.y, t.muestra, 'chica');
    this.abanico(k.mias, t.mesa[0]!, ultima);
    this.tablero(q, k.tantos);
    this.monedas(k.mazo.x, k.mazo.y - 5, enLaMesa(q));
  }
  /** Lo que se juega, en monedas apiladas: el oro atrás, la plata adelante. x, y: donde apoya la primera. */
  private monedas(x: number, y: number, cuanto: number): void {
    const { onzas, pesos, reales: chicas } = enMonedas(cuanto);
    let px = x;
    for (const [cual, n, an] of [['onza', Math.min(onzas, 10), 13], ['peso', pesos, 13], ['real', chicas, 9]] as const) {
      if (!n) continue;
      // Cada pila se corre un pelo, como quien las deja caer.
      for (let i = 0; i < n; i++) this.poner(this.escena.add.image(px + (i % 3 === 1 ? 1 : 0), y - i * 2, OBJETOS_ATLAS, `moneda-${cual}`).setOrigin(0, 1));
      px += an + 1;
    }
  }
  /** Los tantos con palitos: cada cinco se cierra un cuadrado, con la raya entre malas y buenas. */
  private tablero(q: Mesa & { juego: 'truco' }, r: Rect): void {
    const g = this.grafico();
    caja(g, r.x, r.y, r.an, r.al, P.maderaHonda, P.linea);
    const mitad = q.partida.hasta / 2;
    const porFila = mitad / 5;
    const nombres = q.sillas.length === 2 ? ['Vos', corto(q, 1)] : ['Uds.', 'Ellos'];
    for (const e of [0, 1] as const) {
      const x0 = r.x + 4 + e * 41;
      this.escribir(x0, r.y, this.cortar(nombres[e]!, 38), P.calSombra);
      this.escribir(x0, r.y + 33, `${this.tantos[e]}`, P.pajaLuz);
      g.fillStyle(rgb(P.madera)).fillRect(x0, r.y + 23, 36, 1);
      for (let i = 0; i < this.tantos[e]; i++) {
        const c = Math.floor(i / 5);
        const x = x0 + (c % porFila) * 9;
        const y = r.y + 13 + Math.floor(c / porFila) * 12;
        g.fillStyle(rgb(P.pajaLuz));
        // Izquierda, arriba, derecha, abajo y la que cruza.
        if (i % 5 === 0) g.fillRect(x, y, 1, 7);
        else if (i % 5 === 1) g.fillRect(x, y, 7, 1);
        else if (i % 5 === 2) g.fillRect(x + 6, y, 1, 7);
        else if (i % 5 === 3) g.fillRect(x, y + 6, 7, 1);
        else { g.fillStyle(rgb(P.fuegoLuz)); for (let d = 1; d < 6; d++) g.fillRect(x + d, y + 6 - d, 1, 1); }
      }
    }
    const va = q.apuesta.clase === 'caballo' ? 'Va el caballo' : q.apuesta.clase === 'palabra' ? `De palabra: ${q.vale}` : `Van ${reales(q.vale)}`;
    this.escribir(r.x + 4, r.y + 46, this.cortar(va, r.an - 8), P.calHonda);
  }

  private conga(q: Mesa & { juego: 'conga' }, k: MedidasMesa): void {
    const c = q.partida;
    const cuentas = c.fase === 'muestra' || c.fase === 'termino' || c.fase === 'reenganche';
    for (const a of k.asientos) {
      const cartas = c.manos[a.silla]!;
      if (cuentas) this.abanico(a.jugadas, ordenada(cartas));
      else if (a.dorsos) this.abanico(a.dorsos, cartas.map(() => 'dorso' as const));
    }
    for (const d of [2, 1, 0]) this.naipe(k.mazo.x + d, k.mazo.y - d, 'dorso', 'grande');
    const arriba = c.pozo.at(-1);
    if (arriba !== undefined) this.naipe(k.pozo.x, k.pozo.y, arriba, 'grande');
    else this.borde(k.pozo, P.maderaSombra);
    this.monedas(k.mazo.x, k.mazo.y - 6, enLaMesa(q));
    this.rotulo(k.nota.x, k.nota.y + 28, `Vos: ${c.puntos[0]} · suelto ${sueltoDe(q)}`, P.pajaLuz);
    this.rotulo(k.nota.x, k.nota.y - 13, `Van ${q.vale}${q.pozo ? ` + ${q.pozo}` : ''}, a ${c.hasta}`, P.calSombra);
  }

  private cancha(q: Mesa & { juego: 'taba' }, k: MedidasMesa): void {
    this.poner(this.escena.add.image(k.cancha.x, k.cancha.y, OBJETOS_ATLAS, 'cancha-taba').setOrigin(0).setScale(2));
    if (this.cayo) this.poner(this.escena.add.image(k.cancha.x + 14 + k.cancha.an - 60, k.cancha.y + 46, OBJETOS_ATLAS, `taba-${this.cayo}`).setOrigin(0.5, 1).setScale(2));
    this.monedas(k.cancha.x - 30, k.cancha.y + k.cancha.al - 4, enLaMesa(q));
    k.asientos.forEach((a) => this.deAsiento(a, a.nombre.y + (a.retrato.escala === 2 ? 13 : 11), `${q.partida.suertes[a.silla]} de ${q.partida.tiros[a.silla]}`, P.calSombra));
    this.alMedio({ x: 4, an: k.pano.an - 8 }, k.pulso.y - 15, `Tenés ${reales(this.m.jugador.plata)}. Van ${q.vale} por tiro.`, P.pajaLuz);
    if (this.pulso !== null) { this.marca = this.grafico(); this.pintarPulso(); }
  }
  private pintarPulso(): void {
    const g = this.marca;
    if (!g) return;
    const { pulso: r } = this.medidas;
    g.clear();
    caja(g, r.x, r.y, r.an, r.al, P.maderaHonda, P.linea);
    const zona = (parte: number, color: number): void => { const w = Math.round(r.an * parte / 2) * 2; g.fillStyle(rgb(color)).fillRect(r.x + (r.an - w) / 2, r.y + 2, w, r.al - 4); };
    zona(0.62, P.tejaSombra);
    zona(0.34, P.paja);
    zona(0.12, P.hojaLuz);
    const x = r.x + 2 + Math.round((this.pulso ?? 0) * (r.an - 6));
    g.fillStyle(rgb(P.linea)).fillRect(x - 1, r.y - 2, 4, r.al + 4);
    g.fillStyle(rgb(P.fuegoBlanco)).fillRect(x, r.y - 1, 2, r.al + 2);
  }

  private enfocables(q: Mesa, k: MedidasMesa, an: number, al: number): void {
    const libre = !this.ocupada() && this.pulso === null;
    const mano = manoDe(q);
    const lugares = repartirMano(k.mano, mano.length);
    this.focos = [];
    if (libre) {
      mano.forEach((naipe, i) => { if (jugadaDeCarta(q, naipe, this.modo)) this.focos.push({ id: `n:${naipe}`, naipe, ...lugares[i]! }); });
      const bs = botones(this.m, this.modo);
      const rs = apilar(an, al, bs.length, this.fila());
      bs.forEach((boton, i) => this.focos.push({ id: boton.id, boton, ...rs[i]! }));
      // El mazo y el pozo se pueden tocar, además de sus botones.
      if (!this.focos.some((f) => f.id === this.foco)) this.foco = (this.focos.find((f) => f.boton?.destacado && f.id !== 'cortar') ?? this.focos[0])?.id ?? '';
    }
    mano.forEach((n, i) => {
      const r = lugares[i]!;
      const f = this.focos.find((x) => x.naipe === n);
      const alza = f && f.id === this.foco ? 5 : 0;
      this.naipe(r.x, r.y - alza, n, 'grande');
      if (alza) this.borde({ x: r.x - 1, y: r.y - alza - 1, an: CARTA.an + 2, al: CARTA.al + 2 }, P.fuegoBlanco);
    });
    if (libre && q.juego === 'conga') for (const [id, r] of [['mazo', k.mazo], ['pozo', k.pozo]] as const) {
      const f = this.focos.find((x) => x.id === id);
      if (!f) continue;
      if (this.foco === id) this.borde({ x: r.x - 1, y: r.y - 1, an: r.an + 2, al: r.al + 2 }, P.fuegoBlanco);
      this.focos.push({ ...f, ...r });
    }
    for (const f of this.focos) if (f.boton && (f.x > k.pano.an || f.y >= k.pano.al)) this.boton(f, f.boton);
  }
  private boton(r: Rect, b: BotonMesa): void {
    const g = this.grafico();
    const con = this.foco === b.id;
    caja(g, r.x, r.y, r.an, r.al, b.destacado ? P.rojo : P.madera, con ? P.fuegoBlanco : P.linea);
    g.fillStyle(rgb(b.destacado ? P.rosado : P.maderaLuz)).fillRect(r.x + 1, r.y + 1, r.an - 2, 1);
    if (con) g.fillStyle(rgb(P.fuegoBlanco)).fillRect(r.x + 1, r.y + 1, 2, r.al - 2).fillRect(r.x + r.an - 3, r.y + 1, 2, r.al - 2);
    const s = this.cortar(b.rotulo, r.an - 8);
    this.escribir(r.x + Math.floor((r.an - this.medir(s)) / 2), centradoY(r.y, r.al), s, P.hueso);
  }

  /** El globo sale de quien habla: los de enfrente, arriba; lo propio, desde la mano. */
  private hablar(k: MedidasMesa): void {
    const { silla, texto: dicho } = this.globo!;
    const renglones = envolver(dicho, Math.min(170, k.globo.an - 12), this.medir).slice(0, 3);
    const w = Math.ceil(Math.max(...renglones.map(this.medir))) + 10;
    const h = renglones.length * 11 + 6;
    const a = k.asientos.find((q) => q.silla === silla);
    const punta = a ? a.retrato.x + Math.floor(a.retrato.an / 2) : k.mano.x + Math.floor(k.mano.an / 2);
    const x = Math.max(k.globo.x, Math.min(k.globo.x + k.globo.an - w, punta - (a ? 14 : Math.floor(w / 2))));
    const y = a ? k.globo.y + 3 : k.mano.y - h - 8;
    const g = this.grafico();
    caja(g, x, y, w, h, P.cal, P.linea);
    const px = Math.max(x + 3, Math.min(x + w - 6, punta));
    if (a) g.fillStyle(rgb(P.linea)).fillRect(px - 1, y - 3, 4, 3).fillStyle(rgb(P.cal)).fillRect(px, y - 2, 2, 3);
    else g.fillStyle(rgb(P.linea)).fillRect(px - 1, y + h, 4, 3).fillStyle(rgb(P.cal)).fillRect(px, y + h - 1, 2, 3);
    renglones.forEach((r, i) => this.escribir(x + 5, centradoVarios(y, h, renglones.length) + i * 11, r, P.linea));
  }
}
