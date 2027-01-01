/**
 * Qué suena, cuándo, qué tan fuerte y de qué lado. Mira el Mundo y lo que pasa, y no toca ni el navegador ni
 * Phaser: quien lo hace sonar se le pasa (ver `plataforma/sonido.ts`). La simulación no sabe que hay sonido.
 */
import type { Ambiente, Id } from '../plataforma/banco.ts';
import type { Lazo } from '../plataforma/sonido.ts';
import { aireDe, montado } from '../sim/caballos.ts';
import { techoCiudad } from '../sim/ciudad-techo.ts';
import { techoPropio } from '../sim/lugares.ts';
import { CASAS, adentroDe, type Punto } from '../sim/mapa.ts';
import type { SucesoMesa } from '../sim/mesa.ts';
import { SITIOS } from '../sim/sitios.ts';
import { orillaAgua, orillaCosta, terreno, type Terreno } from '../sim/terreno.ts';
import { fechaDe, type Estacion } from '../sim/tiempo.ts';
import type { AccionPosible, Aviso, Clima, Mundo, Pedido } from '../sim/tipos.ts';
import { PLAZA, enCiudad, enMuelle } from '../sim/traza.ts';
import { intensidad, mojadoDe } from './cielo.ts';
import { enPantalla } from './iso.ts';
import { viento } from './viento.ts';

export type Salida = { sonar(id: Id, vol?: number, pan?: number): void; ambientar(capas: Partial<Record<Ambiente, Lazo>>): void };

const acotar = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
export type Lugar = { vol: number; pan: number };

/** De la distancia en pantalla: más bajo y más hacia su lado cuanto más lejos. */
export function lejos(donde: Punto, yo: Punto, alcance = 460): Lugar {
  const a = enPantalla(donde), b = enPantalla(yo), dx = a.x - b.x, d = Math.hypot(dx, a.y - b.y);
  return { vol: acotar(1 - d / alcance) ** 1.5, pan: acotar(dx / 360, -0.8, 0.8) };
}

/** Lo apisonado de la plaza, sin las veredas de alrededor. */
const enPlaza = (x: number, y: number): boolean => x >= PLAZA.x0 + 9 && x < PLAZA.x1 - 9 && y >= PLAZA.y0 + 9 && y < PLAZA.y1;

/** Lo que pisa: el muelle es tabla, la ciudad empedrado, y la plaza y adentro de un rancho, tierra. */
export function pasoDe(t: Terreno, donde: { muelle?: boolean; plaza?: boolean; ciudad?: boolean; adentro?: boolean }): Id {
  if (donde.muelle) return 'pasoMadera';
  if (t === 'agua' || t === 'paso') return 'pasoAgua';
  if (donde.ciudad && !donde.plaza) return 'pasoPiedra';
  return t === 'camino' || donde.plaza || donde.adentro ? 'pasoTierra' : 'pasoPasto';
}

// ───────── El ambiente ─────────

/** Lo que hace falta saber del lugar y de la hora. */
export type Entorno = {
  hora: number; luz: number; estacion: Estacion; clima: Clima;
  /** 0 a 1. */ lluvia: number; mojado: number; fuerza: number; rafaga: number;
  adentro: boolean;
  /** 1 en Montevideo, menos en un pueblo, 0 en el campo. */
  ciudad: number;
  arroyo: Lugar | null; olas: Lugar | null; fuego: Lugar | null;
};

const NADA: Lazo = { vol: 0, pan: 0 };

export function mezclaDe(e: Entorno): Record<Ambiente, Lazo> {
  const noche = 1 - e.luz, techo = e.adentro ? 0.3 : 1, seco = e.lluvia ? 0 : 1, campo = 1 - e.ciudad * 0.75;
  const soplo = Math.abs(e.fuerza);
  const calor = e.estacion === 'verano' && e.hora >= 10 && e.hora < 18 && (e.clima === 'despejado' || e.clima === 'nublado');
  const grillos = e.estacion === 'invierno' ? 0.25 : e.estacion === 'otoño' ? 0.7 : 1;
  const de = (q: Lugar | null, k: number): Lazo => (q ? { vol: q.vol * k, pan: q.pan } : NADA);
  return {
    viento: { vol: acotar(0.16 + soplo * 0.7 + e.rafaga * 0.3) * (e.adentro ? 0.35 : 1), pan: acotar(e.fuerza * 0.25, -0.25, 0.25), corte: Math.round((260 + soplo * 900 + e.rafaga * 800) * (e.adentro ? 0.5 : 1)) },
    grillos: { vol: noche * seco * grillos * campo * techo * 0.75, pan: 0.15 },
    chicharras: { vol: calor ? campo * techo * 0.55 : 0, pan: -0.2 },
    arroyo: de(e.arroyo, e.adentro ? 0.3 : 0.9),
    olas: de(e.olas, e.adentro ? 0.35 : 1),
    lluviaPasto: { vol: e.lluvia * (e.adentro ? 0.15 : 1), pan: 0 },
    lluviaTecho: { vol: e.adentro ? e.lluvia : 0, pan: 0 },
    // La ciudad duerme de noche y con lluvia se mete adentro.
    murmullo: { vol: e.ciudad * e.luz * (1 - e.lluvia * 0.7) * techo * 0.7, pan: 0 },
    fuego: de(e.fuego, 1),
  };
}

/** Lo que suena de a ratos: cada cuánto, en segundos, o nada si no corresponde. */
export function ratosDe(e: Entorno): { id: Id; entre: [number, number]; vol: number }[] {
  const r: { id: Id; entre: [number, number]; vol: number }[] = [];
  const seco = !e.lluvia && !e.adentro;
  if (seco && !e.ciudad && e.luz > 0.5 && e.hora >= 5 && e.hora < 11 && e.estacion !== 'invierno') r.push({ id: 'trino', entre: [3, 9], vol: 0.8 });
  const charco = Math.max(e.arroyo?.vol ?? 0, e.mojado > 0.4 ? 0.35 : 0);
  if (!e.adentro && e.luz < 0.4 && charco > 0.05 && e.estacion !== 'invierno') r.push({ id: 'rana', entre: [0.5, 2.5], vol: charco });
  return r;
}

/** El ángelus: al amanecer, al mediodía y a la oración. Devuelve si entre un minuto y otro tocó alguna. */
export function tocaCampana(antes: number, ahora: number): boolean {
  if (ahora <= antes || ahora - antes > 30) return false;
  return [6 * 60, 12 * 60, 19 * 60].some((h) => Math.floor((ahora - h) / 1440) > Math.floor((antes - h) / 1440));
}

/** El agua más cercana alrededor: se tantea en anillos. cual: negativo adentro del agua. */
export function aguaCerca(p: Punto, cual: (x: number, y: number) => number, alcance = 420): Lugar | null {
  let mejor = alcance, donde: Punto | null = null;
  for (const r of [0, 50, 110, 190, 290]) {
    if (r >= mejor) break;
    for (let i = 0; i < (r ? 12 : 1); i++) {
      const q = { x: p.x + Math.cos((i * Math.PI) / 6) * r, y: p.y + Math.sin((i * Math.PI) / 6) * r };
      const d = cual(q.x, q.y), total = r + Math.max(0, d);
      if (d < 130 && total < mejor) { mejor = total; donde = q; }
    }
  }
  if (!donde) return null;
  // Para qué lado está: hacia donde la distancia a la orilla baja.
  const gx = cual(donde.x + 16, donde.y) - cual(donde.x - 16, donde.y), gy = cual(donde.x, donde.y + 16) - cual(donde.x, donde.y - 16), g = Math.hypot(gx, gy) || 1;
  return { vol: acotar(1 - mejor / alcance) ** 1.5, pan: lejos({ x: p.x - (gx / g) * mejor, y: p.y - (gy / g) * mejor }, p).pan };
}

const bajoTecho = (m: Mundo): boolean => techoCiudad(m) || !!techoPropio(m, m.jugador.pos) || CASAS.some((c) => adentroDe(c, m.jugador.pos));

export function entornoDe(m: Mundo, fuegos: Iterable<Punto>): Entorno {
  const f = fechaDe(m.minuto), p = m.jugador.pos, e = enPantalla(p);
  const soplo = viento(e.x, e.y, m.minuto, m.clima);
  let ciudad = enCiudad(p.x, p.y) ? 1 : 0;
  if (!ciudad && SITIOS.some((s) => s.clase === 'pueblo' && s.desde <= f.anio && Math.hypot(s.pos.x - p.x, s.pos.y - p.y) < s.radio + 60)) ciudad = 0.4;
  let fuego: Lugar | null = null;
  const probar = (q: Punto): void => { const l = lejos(q, p, 260); if (l.vol > (fuego?.vol ?? 0.01)) fuego = l; };
  for (const q of fuegos) probar(q);
  for (const o of m.obras) if (o.clase === 'fogon' && o.avance >= 1 && o.hasta > m.minuto) probar(o.pos);
  const olas = aguaCerca(p, orillaCosta, 480), arroyo = aguaCerca(p, orillaAgua);
  return {
    hora: f.hora, luz: f.luz, estacion: f.estacion, clima: m.clima, lluvia: intensidad(m.clima, m.minuto), mojado: mojadoDe(m.crecida.chica),
    fuerza: soplo.fuerza, rafaga: soplo.rafaga, adentro: bajoTecho(m), ciudad, fuego, olas,
    // Sobre la costa manda la ola.
    arroyo: arroyo && (!olas || arroyo.vol > olas.vol + 0.15) ? arroyo : null,
  };
}

// ───────── Lo que pasa ─────────

const DE_PEDIDO: Partial<Record<Pedido['tipo'], Id>> = {
  comer: 'comer', tomarChifle: 'tomar', tomarVino: 'tomar', trago: 'tomar', convidar: 'tomar', remedio: 'tomar',
  fabricar: 'hecho', plantar: 'pala', desarmar: 'martillo', poner: 'bulto', mudarse: 'bulto', esconder: 'pala', cavar: 'pala', enterrar: 'pala',
  meter: 'bulto', sacar: 'bulto', llevar: 'bulto', cargar: 'bulto', descargar: 'bulto', mover: 'bulto', tirar: 'bulto', maleta: 'montar',
  montar: 'montar', caballo: 'montar', empunar: 'bulto', ponerse: 'bulto', sacarse: 'bulto', colgar: 'bulto', vendarse: 'bulto', usarYuyos: 'juntar', lavarse: 'chapuzon', echarLena: 'bulto',
};
export function dePedido(p: Pedido): Id | null {
  if (p.tipo === 'mate') return p.que === 'cebar' ? 'mate' : p.que === 'poner' ? 'hervor' : p.que === 'sacar' ? 'bulto' : null;
  return DE_PEDIDO[p.tipo] ?? null;
}

export function deMesa(s: SucesoMesa): Id | null {
  const t = s.que.tipo;
  if (s.de === 'taba') return t === 'cae' ? 'taba' : null;
  return t === 'reparte' ? 'repartir' : t === 'carta' || t === 'tira' || t === 'levanta' || t === 'corta' || t === 'mazo' ? 'naipe' : null;
}

/** Lo que se repite mientras se sostiene una acción: qué y cada cuántos milisegundos. */
export function deTrabajo(a: AccionPosible, m: Mundo): { id: Id; cada: number } | null {
  if (a.tipo === 'trabajar') {
    // El hacha suena con cada golpe que avisa el mundo.
    const q = ({ paja: ['siega', 560], piedra: ['pico', 700], ramas: ['juntar', 450], levantar: ['martillo', 480], reparar: ['martillo', 480], marcar: ['hervor', 900], cosechar: ['juntar', 500], cavarLuz: ['pala', 800], talar: null } as const)[a.tarea];
    return q && { id: q[0], cada: q[1] };
  }
  if (a.tipo === 'enterrar' || (a.tipo === 'cazar' && a.que === 'cavar')) return { id: 'pala', cada: 800 };
  if (a.tipo === 'carnear' || (a.tipo === 'cazar' && a.que === 'carnear')) return { id: 'bulto', cada: 650 };
  if ((a.tipo === 'enlazar' || a.tipo === 'enlazarCaballo') && a.punteria > 0) return { id: 'revoleo', cada: 360 };
  if (a.tipo === 'faena' && m.faena?.clase === 'trigo' && m.faena.paso === 'segar') return { id: 'siega', cada: 560 };
  return null;
}

// ───────── El oído ─────────

/** Cada cuánto se vuelve a mirar el lugar. */
const MIRADA = 200;

/** Acuerda lo de antes para notar lo que cambia: un pie que apoya, la plata que entra, un techo. */
export class Oido {
  private salida: Salida;
  private azar: () => number;
  private m: Mundo | null = null;
  private entorno: Entorno | null = null;
  private falta = 0;
  private pies = new Map<string, number>();
  private proximo = new Map<string, number>();
  private truenos: number[] = [];
  private rayos = -1;
  private plata = 0;
  private minuto = 0;
  private adentro = false;
  private montado = false;
  private apuntan = false;
  private ladra = false;
  private apretaba = false;
  private revoleando = false;
  private talando = false;
  private trabajo = 0;
  private pos: Punto = { x: 0, y: 0 };

  constructor(salida: Salida, azar: () => number = Math.random) {
    this.salida = salida;
    this.azar = azar;
  }

  private en(id: Id, donde: Punto, k = 1, alcance?: number): void {
    const l = lejos(donde, this.m!.jugador.pos, alcance);
    if (l.vol * k > 0.02) this.salida.sonar(id, l.vol * k, l.pan);
  }

  /** Partida nueva o recién abierta: se anota cómo está, sin que suene nada por la diferencia. */
  private seguir(m: Mundo): void {
    if (this.m === m) return;
    this.m = m;
    this.plata = m.jugador.plata;
    this.minuto = m.minuto;
    this.adentro = bajoTecho(m);
    this.montado = !!montado(m);
    this.pos = { ...m.jugador.pos };
    this.rayos = -1;
    this.entorno = null;
    this.falta = 0;
    this.pies.clear();
  }

  private pisa(clave: string, paso: number): boolean {
    const antes = this.pies.get(clave);
    this.pies.set(clave, paso);
    return paso !== 0 && antes !== undefined && antes !== paso;
  }

  /** Una vez por cuadro. reloj: el mismo con el que se dibuja el galope. */
  cuadro(m: Mundo, ms: number, reloj: number, o: { fuegos: Iterable<Punto>; rayos: number }): void {
    this.seguir(m);
    this.falta -= ms;
    if (this.falta <= 0 || !this.entorno) {
      this.falta = MIRADA;
      this.entorno = entornoDe(m, o.fuegos);
      this.salida.ambientar(mezclaDe(this.entorno));
    }
    this.andar(m, reloj);
    this.avisosDelMundo(m);
    this.deARatos(m, this.entorno, ms);
    this.cielo(ms, o.rayos);
    this.monedas(m);
    const adentro = bajoTecho(m), corrio = Math.hypot(m.jugador.pos.x - this.pos.x, m.jugador.pos.y - this.pos.y);
    if (adentro !== this.adentro) { if (corrio < 60 && !m.jugador.durmiendo) this.salida.sonar('puerta'); this.falta = 0; }
    this.adentro = adentro;
    this.pos = { ...m.jugador.pos };
    if (ms && tocaCampana(this.minuto, m.minuto)) {
      const p = m.jugador.pos, cerca = SITIOS.find((s) => (s.clase === 'pueblo' || s.clase === 'ciudad') && s.desde <= fechaDe(m.minuto).anio && Math.hypot(s.pos.x - p.x, s.pos.y - p.y) < 1600);
      if (cerca) { const l = lejos(cerca.pos, p, 2600); this.salida.sonar('campana', l.vol * (this.adentro ? 0.5 : 1), l.pan); }
    }
    this.minuto = m.minuto;
  }

  /** Los pies del que juega y las patas de los caballos, al compás de lo que se dibuja. */
  private andar(m: Mundo, reloj: number): void {
    const j = m.jugador, c = montado(m);
    for (const q of m.caballos) {
      const aire = aireDe(q), yo = q === c;
      if (aire === 'quieto' || aire === 'pasta' || aire === 'corcovo') continue;
      const vol = yo ? 1 : 0.8;
      if (aire === 'nada') { if (this.pisa(`n${q.id}`, 1 + (Math.floor(reloj / 520) % 2))) this.en('pasoAgua', q.pos, vol); continue; }
      // El galope es una tanda de tres golpes por cada vuelta del dibujo.
      if (aire === 'galope') { if (this.pisa(`g${q.id}`, 1 + (Math.floor(reloj / 285) % 2))) this.en('galope', q.pos, vol); continue; }
      if (this.pisa(`c${q.id}`, q.mirada.paso)) {
        this.en('casco', q.pos, vol * (aire === 'trote' ? 1 : 0.6));
        if (terreno(q.pos.x, q.pos.y) !== 'pasto' && terreno(q.pos.x, q.pos.y) !== 'camino') this.en('pasoAgua', q.pos, vol * 0.7);
      }
    }
    if (!c && this.pisa('yo', j.mirada.paso)) {
      const id = pasoDe(terreno(j.pos.x, j.pos.y), { muelle: enMuelle(j.pos.x, j.pos.y), plaza: enPlaza(j.pos.x, j.pos.y), ciudad: enCiudad(j.pos.x, j.pos.y), adentro: this.adentro });
      this.salida.sonar(id, j.agachado ? 0.35 : j.corre ? 1 : 0.7, 0);
    }
  }

  private avisosDelMundo(m: Mundo): void {
    const apuntan = m.peones.some((p) => p.estado === 'apunta');
    if (apuntan && !this.apuntan) this.salida.sonar('peligro');
    this.apuntan = apuntan;
    const ladra = m.perro.estado === 'ladra';
    if (ladra && !this.ladra) this.en('ladrido', m.perro.pos);
    this.ladra = ladra;
    this.montado = !!montado(m);
  }

  private cada(clave: string, ms: number, [a, b]: readonly [number, number]): boolean {
    const q = (this.proximo.get(clave) ?? (a + this.azar() * (b - a)) * 1000) - ms;
    this.proximo.set(clave, q > 0 ? q : (a + this.azar() * (b - a)) * 1000);
    return q <= 0;
  }

  private deARatos(m: Mundo, e: Entorno, ms: number): void {
    for (const r of ratosDe(e)) if (this.cada(r.id, ms, r.entre)) this.salida.sonar(r.id, r.vol * (0.5 + this.azar() * 0.5), this.azar() * 1.4 - 0.7);
    if (this.cada('hacienda', ms, [5, 12])) {
      const p = m.jugador.pos, cerca = (q: { pos: Punto }): boolean => Math.hypot(q.pos.x - p.x, q.pos.y - p.y) < 420;
      const animales = [
        ...m.vacas.filter((v) => v.estado !== 'muerta' && v.estado !== 'osamenta' && cerca(v)).map((v) => ({ id: 'mugido' as Id, pos: v.pos })),
        ...m.bichos.filter((b) => b.clase === 'oveja' && !b.estado && cerca(b)).map((b) => ({ id: 'oveja' as Id, pos: b.pos })),
      ];
      const q = animales[Math.floor(this.azar() * animales.length)];
      if (q) this.en(q.id, q.pos, 0.85);
    }
  }

  /** El trueno llega después del relámpago que se ve. */
  private cielo(ms: number, rayos: number): void {
    if (this.rayos >= 0 && rayos > this.rayos) this.truenos.push(350 + this.azar() * 1900);
    this.rayos = rayos;
    for (let i = this.truenos.length - 1; i >= 0; i--) {
      this.truenos[i]! -= ms;
      if (this.truenos[i]! > 0) continue;
      this.truenos.splice(i, 1);
      this.salida.sonar('trueno', (this.adentro ? 0.5 : 1) * (0.6 + this.azar() * 0.4), this.azar() - 0.5);
    }
  }

  private monedas(m: Mundo): void {
    if (m.jugador.plata !== this.plata) this.salida.sonar(m.jugador.plata > this.plata ? 'cobrar' : 'pagar');
    this.plata = m.jugador.plata;
  }

  /** La acción que se está sosteniendo. */
  accion(m: Mundo, posible: AccionPosible | null, accion: boolean, ms: number): void {
    this.seguir(m);
    const nueva = accion && !this.apretaba;
    this.apretaba = accion;
    const revoleaba = this.revoleando;
    this.revoleando = accion && (posible?.tipo === 'enlazar' || posible?.tipo === 'enlazarCaballo');
    if (revoleaba && !accion) this.salida.sonar('lazo');
    this.talando = accion && posible?.tipo === 'trabajar' && posible.tarea === 'talar';
    if (!accion || !posible) { this.trabajo = 0; return; }
    if (nueva) {
      if (posible.tipo === 'tomarAgua') this.salida.sonar('tomar');
      if (posible.tipo === 'asar') this.salida.sonar('hervor');
      if (posible.tipo === 'compas') this.salida.sonar(posible.tarea === 'pisar' ? 'pasoAgua' : 'juntar');
    }
    const t = deTrabajo(posible, m);
    if (!t) { this.trabajo = 0; return; }
    this.trabajo -= ms;
    if (this.trabajo <= 0) { this.trabajo = t.cada; this.salida.sonar(t.id); }
  }

  /** Los mismos avisos que la escena muestra. */
  avisos(m: Mundo, avisos: readonly Aviso[]): void {
    this.seguir(m);
    for (const a of avisos) {
      switch (a.tipo) {
        case 'disparo': this.en(a.canon ? 'canon' : 'trabuco', a.desde, 1, a.canon ? 2200 : 1100); break;
        case 'tiro': this.en(a.que === 'flecha' ? 'arco' : 'boleadoras', a.desde); break;
        case 'golpe': this.en(this.talando ? 'hacha' : 'facon', a.donde); break;
        case 'cruje': this.salida.sonar('cruje'); break;
        case 'cayo': this.salida.sonar('arbol'); break;
        case 'ladrido': this.en('ladrido', a.donde, 1, 700); break;
        case 'relincho': this.en('relincho', a.donde, 1, 700); break;
        case 'rompio': this.en('rompe', a.donde); break;
        case 'corcovo': this.en('corcovo', a.donde); break;
        case 'chapuzon': this.en('chapuzon', a.donde); break;
        case 'pastoSeMueve': this.en('siega', a.donde, 1); this.salida.sonar('peligro'); break;
        case 'picadura': this.salida.sonar('herida'); break;
        // Si venía montado y ya no, se cayó.
        case 'herida': this.salida.sonar(this.montado && !montado(m) ? 'caida' : 'herida'); break;
        case 'murio': this.salida.sonar('muerte'); break;
        case 'consiguio': this.salida.sonar('juntar'); break;
        case 'grito': this.en('foco', a.donde); break;
      }
    }
    this.monedas(m);
  }

  pedido(m: Mundo, p: Pedido, ok: boolean): void {
    this.seguir(m);
    const id = ok ? dePedido(p) : null;
    if (id) this.salida.sonar(id);
    this.monedas(m);
  }
}
