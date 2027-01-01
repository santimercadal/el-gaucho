/** Teclado y palanca táctil. */
export type Accion = 'arriba' | 'abajo' | 'izquierda' | 'derecha' | 'confirmar' | 'volver' | 'bolsa' | 'agacharse' | 'siguiente' | 'construir' | 'obra' | 'montar' | 'mapa' | 'almanaque' | 'familia' | 'saberes' | 'fabricar' | 'arma' | 'correr';
export type Direccion = { x: number; y: number };

const TECLAS: Record<string, Accion> = {
  ArrowUp: 'arriba', KeyW: 'arriba', ArrowDown: 'abajo', KeyS: 'abajo', ArrowLeft: 'izquierda', KeyA: 'izquierda',
  ArrowRight: 'derecha', KeyD: 'derecha', KeyE: 'confirmar', Space: 'confirmar', Enter: 'confirmar', NumpadEnter: 'confirmar',
  Escape: 'volver', KeyB: 'bolsa', KeyC: 'construir', KeyF: 'obra', KeyV: 'montar', KeyM: 'mapa', KeyL: 'almanaque', KeyG: 'familia', KeyH: 'saberes', KeyT: 'fabricar', KeyR: 'arma', ShiftLeft: 'correr', ShiftRight: 'correr', KeyQ: 'agacharse', Tab: 'siguiente',
};
/** Estas valen una vez por pulsación, aunque se dejen apretadas. */
const UNA_VEZ: Accion[] = ['confirmar', 'volver', 'bolsa', 'agacharse', 'construir', 'obra', 'montar', 'mapa', 'almanaque', 'familia', 'saberes', 'fabricar', 'arma', 'correr'];

export function conectarTeclado(alPulsar: (a: Accion) => void, alSoltarTodo: () => void = () => {}) {
  const apretadas = new Map<string, Accion>();
  const bajar = (e: KeyboardEvent): void => {
    const accion = TECLAS[e.code];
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

export const RADIO_PALANCA = 24;
/** El circulito del medio: adentro se camina, y más allá se corre. */
export const RADIO_PASEO = 11;
const ZONA_MUERTA = 5;

/** La palanca nace donde se apoya el pulgar, en la mitad izquierda de la pantalla. */
export class Palanca {
  private dedo: number | null = null;
  origen: Direccion = { x: 0, y: 0 };
  punta: Direccion = { x: 0, y: 0 };

  get activa(): boolean {
    return this.dedo !== null;
  }
  apoyar(dedo: number, x: number, y: number, anPantalla: number): void {
    if (this.activa || x >= anPantalla / 2) return;
    this.dedo = dedo;
    this.origen = { x: Math.round(x), y: Math.round(y) };
    this.punta = { ...this.origen };
  }
  arrastrar(dedo: number, x: number, y: number): void {
    if (dedo !== this.dedo) return;
    const dx = x - this.origen.x;
    const dy = y - this.origen.y;
    const f = Math.min(1, RADIO_PALANCA / (Math.hypot(dx, dy) || 1));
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
    return this.activa && this.estirada > RADIO_PASEO;
  }
  direccion(): Direccion {
    const x = this.punta.x - this.origen.x;
    const y = this.punta.y - this.origen.y;
    return this.activa && this.estirada > ZONA_MUERTA ? { x, y } : { x: 0, y: 0 };
  }
}
