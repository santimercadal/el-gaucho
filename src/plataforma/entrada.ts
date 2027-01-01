/** Teclado y palanca táctil. */
import { ajustes, mapaDeTeclas, sirveDeTecla, type Ajustes } from './ajustes.ts';

export type Accion = 'arriba' | 'abajo' | 'izquierda' | 'derecha' | 'confirmar' | 'volver' | 'bolsa' | 'agacharse' | 'siguiente' | 'construir' | 'obra' | 'montar' | 'mapa' | 'almanaque' | 'familia' | 'saberes' | 'fabricar' | 'arma' | 'correr';
export type Direccion = { x: number; y: number };

/** Estas valen una vez por pulsación, aunque se dejen apretadas. */
const UNA_VEZ: Accion[] = ['confirmar', 'volver', 'bolsa', 'agacharse', 'construir', 'obra', 'montar', 'mapa', 'almanaque', 'familia', 'saberes', 'fabricar', 'arma', 'correr'];

export function conectarTeclado(alPulsar: (a: Accion) => void, alSoltarTodo: () => void = () => {}) {
  const apretadas = new Map<string, Accion>();
  let leidos: Ajustes | null = null, mapa: Record<string, Accion> = {};
  const hace = (codigo: string): Accion | undefined => {
    if (leidos !== ajustes()) { leidos = ajustes(); mapa = mapaDeTeclas(leidos); apretadas.clear(); }
    return mapa[codigo];
  };
  const bajar = (e: KeyboardEvent): void => {
    const accion = hace(e.code);
    // Mientras se escribe el nombre, el teclado es del campo de texto.
    if (!accion || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
    e.preventDefault();
    apretadas.set(e.code, accion);
    if (e.repeat && UNA_VEZ.includes(accion)) return;
    alPulsar(accion);
  };
  const subir = (e: KeyboardEvent): void => { apretadas.delete(e.code); };
  const soltarTodo = (): void => { apretadas.clear(); alSoltarTodo(); };
  window.addEventListener('keydown', bajar);
  window.addEventListener('keyup', subir);
  window.addEventListener('blur', soltarTodo);
  const hay = (a: Accion): boolean => [...apretadas.values()].includes(a);
  return {
    apretada: hay,
    soltar: (): void => apretadas.clear(),
    direccion(): Direccion {
      return { x: Number(hay('derecha')) - Number(hay('izquierda')), y: Number(hay('abajo')) - Number(hay('arriba')) };
    },
    cerrar(): void {
      window.removeEventListener('keydown', bajar);
      window.removeEventListener('keyup', subir);
      window.removeEventListener('blur', soltarTodo);
    },
  };
}

/**
 * La próxima tecla que se apriete, para ponérsela a una acción. Nadie más la oye. Con Escape no se elige ninguna.
 * Devuelve cómo dejar de esperar.
 */
export function capturarTecla(alElegir: (codigo: string | null) => void): () => void {
  const bajar = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat || (e.code !== 'Escape' && !sirveDeTecla(e.code))) return;
    dejar();
    alElegir(e.code === 'Escape' ? null : e.code);
  };
  const dejar = (): void => window.removeEventListener('keydown', bajar, true);
  window.addEventListener('keydown', bajar, true);
  return dejar;
}

/**
 * «Tocar una vez» en vez de mantener: un toque empieza la acción larga y otro la corta. También se corta sola
 * cuando ya no se puede, o al caminar (salvo revoleando el lazo, que se hace andando).
 */
export class Enganche {
  private puesto: string | null = null;
  /** Después de soltar, el botón no vale hasta que se levante. */
  private tragando = false;

  get activo(): boolean {
    return this.puesto !== null;
  }
  soltar(): void {
    this.puesto = null;
    this.tragando = false;
  }
  /** flanco: recién se apretó. sostenible: qué acción larga hay ahora, o null. Devuelve si cuenta como apretado. */
  paso(flanco: boolean, apretado: boolean, sostenible: string | null, caminando: boolean): boolean {
    if (this.tragando) {
      if (!apretado) this.tragando = false;
      return false;
    }
    if (this.puesto === null) {
      if (flanco && sostenible) this.puesto = sostenible;
      return apretado;
    }
    if (flanco) {
      this.puesto = null;
      this.tragando = true;
      return false;
    }
    if (this.puesto !== sostenible || (caminando && !sostenible.startsWith('enlazar'))) { this.puesto = null; return apretado; }
    return true;
  }
}

export const RADIO_PALANCA = 24;
/** El circulito del medio: adentro se camina, y más allá se corre. */
export const RADIO_PASEO = 11;
const ZONA_MUERTA = 5;

/** La palanca nace donde se apoya el pulgar, en una mitad de la pantalla: la izquierda, o la derecha para zurdos. */
export class Palanca {
  private dedo: number | null = null;
  /** Cuánto se agranda con «botones grandes»: 1 o 1,5. */
  escala = 1;
  aLaDerecha = false;

  get radio(): number {
    return RADIO_PALANCA * this.escala;
  }
  get paseo(): number {
    return Math.round(RADIO_PASEO * this.escala);
  }
  origen: Direccion = { x: 0, y: 0 };
  punta: Direccion = { x: 0, y: 0 };

  get activa(): boolean {
    return this.dedo !== null;
  }
  apoyar(dedo: number, x: number, y: number, anPantalla: number): void {
    if (this.activa || (this.aLaDerecha ? x < anPantalla / 2 : x >= anPantalla / 2)) return;
    this.dedo = dedo;
    this.origen = { x: Math.round(x), y: Math.round(y) };
    this.punta = { ...this.origen };
  }
  arrastrar(dedo: number, x: number, y: number): void {
    if (dedo !== this.dedo) return;
    const dx = x - this.origen.x;
    const dy = y - this.origen.y;
    const f = Math.min(1, this.radio / (Math.hypot(dx, dy) || 1));
    this.punta = { x: Math.round(this.origen.x + dx * f), y: Math.round(this.origen.y + dy * f) };
  }
  levantar(dedo: number): void {
    if (dedo === this.dedo) this.dedo = null;
  }
  soltar(): void {
    this.dedo = null;
  }
  private get estirada(): number {
    return Math.hypot(this.punta.x - this.origen.x, this.punta.y - this.origen.y);
  }
  get corre(): boolean {
    return this.activa && this.estirada > this.paseo;
  }
  direccion(): Direccion {
    const x = this.punta.x - this.origen.x;
    const y = this.punta.y - this.origen.y;
    return this.activa && this.estirada > ZONA_MUERTA ? { x, y } : { x: 0, y: 0 };
  }
}
