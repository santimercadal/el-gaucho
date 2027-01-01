/**
 * Hace sonar lo que hay en `banco.ts`. Arranca con el primer toque o tecla, como pide el navegador; si el navegador
 * no deja o no tiene audio, todo esto no hace nada y el juego sigue igual.
 *
 *   ambiente ─┐
 *   efectos ──┴─ mundo (se calla en pausa) ─┐
 *   menú (botones y muestras) ──────────────┴─ general ─ tope ─ parlante
 */
import { ajustes, alCambiarAjustes, type Ajustes } from './ajustes.ts';
import { AMBIENTES, FRECUENCIA, SONIDOS, sintetizar, sintetizarAmbiente, type Ambiente, type Id, type Receta } from './banco.ts';

/** Volumen de cada escalón, del 0 al 5: parejos para el oído, no para la cuenta. */
export const ESCALON = [0, 0.1, 0.22, 0.4, 0.65, 1] as const;
const volumen = (v: string): number => ESCALON[Number(v)] ?? 0;
export const encendido = (a: Ajustes = ajustes()): boolean => a.sonido === 'si' && volumen(a.volGeneral) > 0;

/** Como mucho, tantos efectos a la vez. */
export const VOCES = 14;
export type Voz = { id: Id; p: number; hasta: number; cortar?(): void };

/** Quién entra: no se repite lo mismo enseguida y, si no hay lugar, sale el menos importante y más viejo. */
export class Cupo {
  readonly voces: Voz[] = [];
  private ultima = new Map<Id, number>();

  pide(id: Id, ahora: number, largo: number): Voz | null {
    const q: Receta = SONIDOS[id];
    if (ahora - (this.ultima.get(id) ?? -1e9) < q.cada / 1000) return null;
    for (let i = this.voces.length - 1; i >= 0; i--) if (this.voces[i]!.hasta <= ahora) this.voces.splice(i, 1);
    if (this.voces.length >= VOCES) {
      let peor = 0;
      for (let i = 1; i < this.voces.length; i++) if (this.voces[i]!.p < this.voces[peor]!.p) peor = i;
      if (this.voces[peor]!.p > q.p) return null;
      this.voces.splice(peor, 1)[0]!.cortar?.();
    }
    this.ultima.set(id, ahora);
    const voz: Voz = { id, p: q.p, hasta: ahora + largo };
    this.voces.push(voz);
    return voz;
  }
  vaciar(): void {
    for (const v of this.voces.splice(0)) v.cortar?.();
    this.ultima.clear();
  }
}

/** Lineal hasta 0,6 y de ahí se redondea: por más que se junten sonidos, no pasa de 0,85 (-1,4 dB). */
export function curvaTope(n = 2049): Float32Array<ArrayBuffer> {
  const r = new Float32Array(new ArrayBuffer(n * 4));
  for (let i = 0; i < n; i++) {
    const v = (i / (n - 1)) * 2 - 1, a = Math.abs(v);
    r[i] = a <= 0.6 ? v : Math.sign(v) * (0.6 + 0.25 * Math.tanh((a - 0.6) / 0.25));
  }
  return r;
}

export type Lazo = { vol: number; pan: number; /** Corte del filtro en hercios, para el viento. */ corte?: number };

/** La mesa de mezclas, sobre un contexto cualquiera: el de verdad o uno que graba, para medir. */
export class Mezcla {
  readonly ctx: BaseAudioContext;
  private general: GainNode;
  private mundo: GainNode;
  private efectos: GainNode;
  private fondo: GainNode;
  private menu: GainNode;
  private cupo = new Cupo();
  private buffers = new Map<string, AudioBuffer>();
  private prueba: AudioBufferSourceNode | null = null;
  private lazos = new Map<Ambiente, { fuente: AudioBufferSourceNode; filtro: BiquadFilterNode | null; g: GainNode; pan: StereoPannerNode | null; pedido: Lazo; callado: number }>();

  constructor(ctx: BaseAudioContext) {
    this.ctx = ctx;
    const tope = ctx.createWaveShaper();
    tope.curve = curvaTope();
    tope.connect(ctx.destination);
    // Realce parejo: sin esto se oye bajito en el teléfono. El tope cuida las puntas.
    const realce = this.bus(tope);
    realce.gain.value = 1.7;
    this.general = this.bus(realce);
    this.mundo = this.bus(this.general);
    this.menu = this.bus(this.general);
    this.efectos = this.bus(this.mundo);
    this.fondo = this.bus(this.mundo);
  }

  private bus(a: AudioNode): GainNode {
    const g = this.ctx.createGain();
    g.connect(a);
    return g;
  }
  private paneo(a: AudioNode): StereoPannerNode | null {
    if (!this.ctx.createStereoPanner) return null;
    const p = this.ctx.createStereoPanner();
    p.connect(a);
    return p;
  }

  volumenes(a: Ajustes): void {
    const t = this.ctx.currentTime, poner = (g: GainNode, v: number): void => { g.gain.setTargetAtTime(v, t, 0.02); };
    poner(this.general, a.sonido === 'si' ? volumen(a.volGeneral) : 0);
    poner(this.efectos, volumen(a.volEfectos));
    poner(this.menu, volumen(a.volEfectos));
    poner(this.fondo, volumen(a.volAmbiente));
  }

  /** Con un fundido corto: de golpe hace clic. */
  pausar(si: boolean): void {
    this.mundo.gain.setTargetAtTime(si ? 0 : 1, this.ctx.currentTime, 0.04);
  }

  private buffer(clave: string, armar: () => Float32Array): AudioBuffer {
    let b = this.buffers.get(clave);
    if (b) return b;
    const x = armar();
    b = this.ctx.createBuffer(1, x.length, FRECUENCIA);
    b.getChannelData(0).set(x);
    this.buffers.set(clave, b);
    return b;
  }

  /** vol y pan: lo que le toca por la distancia. Un poco de azar en el tono y el volumen, para que no canse. */
  efecto(id: Id, vol = 1, pan = 0, cuando = this.ctx.currentTime, azar: () => number = Math.random): boolean {
    const q: Receta = SONIDOS[id];
    if (vol < 0.02) return false;
    const toma = Math.floor(azar() * q.tomas);
    const b = this.buffer(`${id}:${toma}`, () => sintetizar(id, toma));
    // Las notas de aviso y de menú no se desafinan.
    const tono = q.g === 'menu' || q.g === 'aviso' ? 1 : 0.94 + azar() * 0.12;
    const voz = this.cupo.pide(id, cuando, b.duration / tono);
    if (!voz) return false;
    const destino = q.g === 'menu' ? this.menu : this.efectos;
    const g = this.ctx.createGain();
    g.gain.value = Math.min(1, vol) * q.v * (0.9 + azar() * 0.2);
    const p = this.paneo(destino);
    if (p) p.pan.value = Math.max(-1, Math.min(1, pan));
    g.connect(p ?? destino);
    const fuente = this.ctx.createBufferSource();
    fuente.buffer = b;
    fuente.playbackRate.value = tono;
    fuente.connect(g);
    fuente.onended = () => { g.disconnect(); p?.disconnect(); };
    voz.cortar = () => { g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.015); fuente.stop(this.ctx.currentTime + 0.08); };
    fuente.start(cuando);
    return true;
  }

  /** Cómo tiene que quedar cada ambiente. Se llega de a poco; el que queda mudo un rato se apaga. */
  ambiente(capas: Partial<Record<Ambiente, Lazo>>, cuando = this.ctx.currentTime, lento = 0.7): void {
    let armados = 0;
    for (const id of Object.keys(AMBIENTES) as Ambiente[]) {
      const q = capas[id] ?? { vol: 0, pan: 0 };
      let l = this.lazos.get(id);
      if (!l) {
        // De a uno por cuadro, así armarlos no traba el juego.
        if (q.vol < 0.01 || armados++) continue;
        const g = this.ctx.createGain();
        g.gain.value = 0;
        const pan = this.paneo(this.fondo);
        g.connect(pan ?? this.fondo);
        let filtro: BiquadFilterNode | null = null;
        if (id === 'viento') { filtro = this.ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = q.corte ?? 600; filtro.connect(g); }
        const fuente = this.ctx.createBufferSource();
        fuente.buffer = this.buffer(`a:${id}`, () => sintetizarAmbiente(id));
        fuente.loop = true;
        fuente.connect(filtro ?? g);
        fuente.start(cuando);
        l = { fuente, filtro, g, pan, pedido: { vol: 0, pan: 0 }, callado: 0 };
        this.lazos.set(id, l);
      }
      const p = l.pedido;
      // No se le manda nada al audio si casi no cambió.
      if (Math.abs(q.vol - p.vol) > 0.005 || (q.vol === 0) !== (p.vol === 0)) { l.g.gain.setTargetAtTime(q.vol, cuando, lento); p.vol = q.vol; }
      if (l.pan && Math.abs(q.pan - p.pan) > 0.03) { l.pan.pan.setTargetAtTime(q.pan, cuando, 0.3); p.pan = q.pan; }
      if (l.filtro && q.corte !== undefined && Math.abs(q.corte - (p.corte ?? 0)) > 30) { l.filtro.frequency.setTargetAtTime(q.corte, cuando, 0.35); p.corte = q.corte; }
      if (q.vol < 0.005) {
        l.callado ||= cuando;
        if (cuando - l.callado > 6) { l.fuente.stop(); l.g.disconnect(); this.lazos.delete(id); }
      } else l.callado = 0;
    }
  }

  /** Un ratito de campo al volumen de ambiente. Va derecho al general: se oye aunque el mundo esté en pausa. */
  muestraAmbiente(a: Ajustes, cuando = this.ctx.currentTime): void {
    const g = this.ctx.createGain(), v = volumen(a.volAmbiente);
    if (!v) return;
    g.connect(this.general);
    g.gain.setValueAtTime(0, cuando);
    g.gain.linearRampToValueAtTime(v, cuando + 0.08);
    g.gain.setValueAtTime(v, cuando + 0.7);
    g.gain.linearRampToValueAtTime(0, cuando + 1);
    this.prueba?.stop(cuando);
    const fuente = (this.prueba = this.ctx.createBufferSource());
    fuente.buffer = this.buffer('a:grillos', () => sintetizarAmbiente('grillos'));
    fuente.connect(g);
    fuente.onended = () => g.disconnect();
    fuente.start(cuando);
    fuente.stop(cuando + 1.05);
  }

  /** Corta todo lo que esté sonando. */
  callar(): void {
    this.cupo.vaciar();
    for (const l of this.lazos.values()) { l.fuente.stop(); l.g.disconnect(); }
    this.lazos.clear();
  }

  get sonando(): number {
    return this.cupo.voces.filter((v) => v.hasta > this.ctx.currentTime).length + this.lazos.size;
  }
}

// ───────── El de verdad ─────────

let mezcla: Mezcla | null = null;
let ctx: AudioContext | null = null;
let armado = false;
let enPausa = false;
let sinAudio = false;

const oculto = (): boolean => typeof document !== 'undefined' && document.hidden;
/** Suena de verdad: prendido, a la vista y con el navegador dejando. */
const listo = (): Mezcla | null => (mezcla && ctx?.state === 'running' && encendido() && !oculto() ? mezcla : null);

/** En cada toque o tecla: crea el audio la primera vez y lo despierta si quedó dormido o, en el iPhone, «interrupted». */
function despertar(): void {
  if (sinAudio || !encendido() || oculto()) return;
  try {
    if (!ctx) {
      const Contexto = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Contexto) { sinAudio = true; return; }
      ctx = new Contexto();
      mezcla = new Mezcla(ctx);
      mezcla.volumenes(ajustes());
      mezcla.pausar(enPausa);
    }
    if (ctx.state !== 'running') void ctx.resume()?.catch(() => {});
  } catch {
    // Sin audio se juega igual.
    sinAudio = true;
    ctx = null;
    mezcla = null;
  }
}

let dormir: ReturnType<typeof setTimeout> | undefined;
/** Apagado, a cero o con la pestaña tapada: se corta todo y el audio se detiene, no solo se baja. */
function acomodar(): void {
  clearTimeout(dormir);
  if (!ctx || !mezcla) return;
  if (encendido() && !oculto()) {
    mezcla.volumenes(ajustes());
    void ctx.resume()?.catch(() => {});
    return;
  }
  mezcla.volumenes({ ...ajustes(), sonido: 'no' });
  dormir = setTimeout(() => {
    if (!encendido()) mezcla?.callar();
    void ctx?.suspend()?.catch(() => {});
  }, 120);
}

/** Se puede llamar las veces que sea. */
export function arrancarSonido(): void {
  if (armado || typeof window === 'undefined') return;
  armado = true;
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) window.addEventListener(e, despertar, true);
  document.addEventListener('visibilitychange', acomodar);
  window.addEventListener('pagehide', acomodar);
  window.addEventListener('pageshow', acomodar);
  alCambiarAjustes(() => { acomodar(); despertar(); });
}

export function sonar(id: Id, vol = 1, pan = 0): void {
  listo()?.efecto(id, vol, pan);
}
export function ambientar(capas: Partial<Record<Ambiente, Lazo>>): void {
  listo()?.ambiente(capas);
}
export function pausarSonido(si: boolean): void {
  enPausa = si;
  mezcla?.pausar(si);
}
/** Al salir de una pantalla: lo del mundo se va apagando solo. */
export function callarMundo(): void {
  listo()?.ambiente({}, undefined, 0.15);
}
/** Al mover un volumen. */
export function muestra(de: 'efectos' | 'ambiente'): void {
  despertar();
  const m = listo();
  if (de === 'efectos') m?.efecto('muestra');
  else m?.muestraAmbiente(ajustes());
}
/** Para las pruebas en el navegador. */
export const estadoDelSonido = (): { estado: string; sonando: number } => ({ estado: ctx?.state ?? 'sin', sonando: mezcla?.sonando ?? 0 });
