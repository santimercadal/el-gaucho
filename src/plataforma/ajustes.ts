/**
 * Lo que cada uno acomoda a su gusto: pantalla, accesibilidad y teclas. Va aparte de la partida, con clave propia,
 * y al leerlo se revisa entero: lo que venga raro vuelve a como estaba de fábrica.
 * Agregar una opción es sumar un campo a `Ajustes` y una fila a `FILAS`.
 */
import type { Accion } from './entrada.ts';

export const CLAVE_AJUSTES = 'el-gaucho:ajustes';

export type Ajustes = {
  texto: 'lento' | 'normal' | 'rapido' | 'ya';
  tamano: 'chico' | 'normal' | 'grande';
  avisos: 'cortos' | 'largos';
  ayudas: 'si' | 'no';
  letra: 'normal' | 'grande';
  contraste: 'normal' | 'alto';
  movimiento: 'todo' | 'menos';
  sostener: 'mantener' | 'tocar';
  lado: 'izquierda' | 'derecha';
  botones: 'normales' | 'grandes';
  sonido: 'si' | 'no';
  /** Escalones de 0 a 5. */
  volGeneral: Escalon; volAmbiente: Escalon; volEfectos: Escalon;
  /** Solo las teclas cambiadas: acción y código de tecla. */
  teclas: Partial<Record<Accion, string>>;
};
export type Escalon = '0' | '1' | '2' | '3' | '4' | '5';
export type Clave = Exclude<keyof Ajustes, 'teclas'>;

export type Seccion = 'juego' | 'sonido' | 'acceso';
export const SECCIONES: readonly { id: Seccion; rotulo: string }[] = [
  { id: 'juego', rotulo: 'El juego' }, { id: 'sonido', rotulo: 'Sonido' }, { id: 'acceso', rotulo: 'Accesibilidad' },
];

export type Fila = {
  clave: Clave; seccion: Seccion; rotulo: string;
  /** El primero es el de fábrica, salvo que diga `defecto`. */
  valores: readonly { v: string; rotulo: string }[];
  /** Solo se muestra jugando así. */
  solo?: 'dedo' | 'teclado';
  /** Se guarda y se lee, pero todavía no cambia nada a la vista: no se ofrece. */
  oculta?: boolean;
  defecto?: string;
  /** Los valores son escalones de menor a mayor: se dibujan y las flechas no dan la vuelta. */
  escala?: boolean;
};

const ESCALONES = ['0', '1', '2', '3', '4', '5'].map((v) => ({ v, rotulo: `${v} de 5` }));
const volumen = (clave: Clave, rotulo: string, defecto: Escalon): Fila => ({ clave, seccion: 'sonido', rotulo, defecto, escala: true, valores: ESCALONES });

export const FILAS: readonly Fila[] = [
  // La velocidad del texto la va a usar la charla: queda lista, sin fila a la vista.
  { clave: 'texto', seccion: 'juego', rotulo: 'Texto', oculta: true, valores: [{ v: 'normal', rotulo: 'Normal' }, { v: 'lento', rotulo: 'Lento' }, { v: 'rapido', rotulo: 'Rápido' }, { v: 'ya', rotulo: 'De una' }] },
  { clave: 'tamano', seccion: 'juego', rotulo: 'Tamaño', valores: [{ v: 'normal', rotulo: 'Normal' }, { v: 'grande', rotulo: 'Grande' }, { v: 'chico', rotulo: 'Chico' }] },
  { clave: 'avisos', seccion: 'juego', rotulo: 'Avisos', valores: [{ v: 'cortos', rotulo: 'Cortos' }, { v: 'largos', rotulo: 'Largos' }] },
  { clave: 'ayudas', seccion: 'juego', rotulo: 'Ayudas', valores: [{ v: 'si', rotulo: 'A la vista' }, { v: 'no', rotulo: 'Ocultas' }] },
  { clave: 'sonido', seccion: 'sonido', rotulo: 'Sonido', valores: [{ v: 'si', rotulo: 'Prendido' }, { v: 'no', rotulo: 'Apagado' }] },
  volumen('volGeneral', 'General', '4'),
  volumen('volAmbiente', 'Ambiente', '4'),
  volumen('volEfectos', 'Efectos', '4'),
  { clave: 'letra', seccion: 'acceso', rotulo: 'Letra', valores: [{ v: 'normal', rotulo: 'Normal' }, { v: 'grande', rotulo: 'Grande' }] },
  { clave: 'contraste', seccion: 'acceso', rotulo: 'Contraste', valores: [{ v: 'normal', rotulo: 'Normal' }, { v: 'alto', rotulo: 'Alto' }] },
  { clave: 'movimiento', seccion: 'acceso', rotulo: 'Movimiento y destellos', valores: [{ v: 'todo', rotulo: 'Todos' }, { v: 'menos', rotulo: 'Menos' }] },
  { clave: 'sostener', seccion: 'acceso', rotulo: 'Acciones largas', valores: [{ v: 'mantener', rotulo: 'Mantener' }, { v: 'tocar', rotulo: 'Un toque' }] },
  { clave: 'lado', seccion: 'acceso', rotulo: 'Palanca', solo: 'dedo', valores: [{ v: 'izquierda', rotulo: 'A la izquierda' }, { v: 'derecha', rotulo: 'A la derecha' }] },
  { clave: 'botones', seccion: 'acceso', rotulo: 'Botones y palanca', solo: 'dedo', valores: [{ v: 'normales', rotulo: 'Normales' }, { v: 'grandes', rotulo: 'Grandes' }] },
];

// ───────── Teclas ─────────

/** Las acciones a las que se les puede cambiar la tecla, con la de siempre. Escape y Tab quedan fijas. */
export const REASIGNABLES: readonly { accion: Accion; rotulo: string; tecla: string; /** Otras que hacen lo mismo y no se cambian. */ otras?: readonly string[] }[] = [
  { accion: 'arriba', rotulo: 'Arriba', tecla: 'KeyW', otras: ['ArrowUp'] },
  { accion: 'abajo', rotulo: 'Abajo', tecla: 'KeyS', otras: ['ArrowDown'] },
  { accion: 'izquierda', rotulo: 'Izquierda', tecla: 'KeyA', otras: ['ArrowLeft'] },
  { accion: 'derecha', rotulo: 'Derecha', tecla: 'KeyD', otras: ['ArrowRight'] },
  { accion: 'confirmar', rotulo: 'Hacer', tecla: 'KeyE', otras: ['Space', 'Enter', 'NumpadEnter'] },
  { accion: 'correr', rotulo: 'Correr', tecla: 'ShiftLeft', otras: ['ShiftRight'] },
  { accion: 'agacharse', rotulo: 'Agacharse', tecla: 'KeyQ' },
  { accion: 'bolsa', rotulo: 'Bolsa', tecla: 'KeyB' },
  { accion: 'fabricar', rotulo: 'Fabricar', tecla: 'KeyT' },
  { accion: 'construir', rotulo: 'Construir', tecla: 'KeyC' },
  { accion: 'obra', rotulo: 'Ver lo de al lado', tecla: 'KeyF' },
  { accion: 'montar', rotulo: 'Montar', tecla: 'KeyV' },
  { accion: 'arma', rotulo: 'Cambiar de arma', tecla: 'KeyR' },
  { accion: 'mapa', rotulo: 'Mapa', tecla: 'KeyM' },
  { accion: 'almanaque', rotulo: 'Almanaque', tecla: 'KeyL' },
  { accion: 'familia', rotulo: 'Los tuyos', tecla: 'KeyG' },
  { accion: 'saberes', rotulo: 'Saberes', tecla: 'KeyH' },
];
const FIJAS: Record<string, Accion> = { Escape: 'volver', Tab: 'siguiente' };

/** Lo que se puede poner como tecla. */
const SIRVE = /^(Key[A-Z]|Digit[0-9]|Numpad[A-Za-z0-9]+|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space|Enter|Backspace|Backquote|Minus|Equal|BracketLeft|BracketRight|Semicolon|Quote|Backslash|Comma|Period|Slash|IntlBackslash)$/;
export const sirveDeTecla = (codigo: unknown): codigo is string => typeof codigo === 'string' && codigo.length <= 20 && SIRVE.test(codigo);

const NOMBRES: Record<string, string> = {
  Space: 'Espacio', Enter: 'Enter', NumpadEnter: 'Enter num.', Backspace: 'Borrar', ShiftLeft: 'Shift', ShiftRight: 'Shift der.',
  ArrowLeft: '←', ArrowRight: '→', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']',
  Semicolon: ';', Quote: "'", Backslash: '\\', Comma: ',', Period: '.', Slash: '/', IntlBackslash: '<',
};
/** Cómo se escribe una tecla en pantalla. La fuente no tiene flechas para arriba y abajo. */
export const nombreDeTecla = (codigo: string): string => {
  if (codigo === 'ArrowUp') return 'Fl. arriba';
  if (codigo === 'ArrowDown') return 'Fl. abajo';
  return NOMBRES[codigo] ?? codigo.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ');
};

export const teclaPrincipal = (a: Ajustes, accion: Accion): string => a.teclas[accion] ?? REASIGNABLES.find((r) => r.accion === accion)?.tecla ?? '';

/** Qué hace cada tecla. Lo elegido a mano manda sobre lo de siempre. */
export function mapaDeTeclas(a: Ajustes): Record<string, Accion> {
  const r: Record<string, Accion> = {};
  for (const q of REASIGNABLES) for (const t of q.otras ?? []) r[t] = q.accion;
  for (const q of REASIGNABLES) if (!a.teclas[q.accion]) r[q.tecla] = q.accion;
  for (const q of REASIGNABLES) { const t = a.teclas[q.accion]; if (t) r[t] = q.accion; }
  return { ...r, ...FIJAS };
}

export type Choque = { tecla: string; acciones: Accion[] };
/** Las teclas que piden dos acciones a la vez. */
export function choques(a: Ajustes): Choque[] {
  const de = new Map<string, Accion[]>();
  for (const q of REASIGNABLES) for (const t of [teclaPrincipal(a, q.accion), ...(q.otras ?? [])]) {
    const l = de.get(t) ?? [];
    if (!l.includes(q.accion)) l.push(q.accion);
    de.set(t, l);
  }
  return [...de].filter(([, l]) => l.length > 1).map(([tecla, acciones]) => ({ tecla, acciones }));
}
export const rotuloDeAccion = (accion: Accion): string => REASIGNABLES.find((r) => r.accion === accion)?.rotulo ?? accion;

// ───────── Leer y guardar ─────────

export const porDefecto = (): Ajustes => ({ ...(Object.fromEntries(FILAS.map((f) => [f.clave, f.defecto ?? f.valores[0]!.v])) as Omit<Ajustes, 'teclas'>), teclas: {} });

const esObjeto = (d: unknown): d is Record<string, unknown> => typeof d === 'object' && d !== null && !Array.isArray(d);

export function validarAjustes(dato: unknown): Ajustes {
  const r = porDefecto() as unknown as Record<string, unknown>;
  if (!esObjeto(dato)) return r as unknown as Ajustes;
  for (const f of FILAS) {
    const v = Object.hasOwn(dato, f.clave) ? dato[f.clave] : undefined;
    if (f.valores.some((q) => q.v === v)) r[f.clave] = v;
  }
  const teclas = Object.hasOwn(dato, 'teclas') ? dato.teclas : null;
  if (esObjeto(teclas)) {
    const limpias: Record<string, string> = {};
    for (const q of REASIGNABLES) {
      const t = Object.hasOwn(teclas, q.accion) ? teclas[q.accion] : undefined;
      if (sirveDeTecla(t) && t !== q.tecla) limpias[q.accion] = t;
    }
    r.teclas = limpias;
  }
  return r as unknown as Ajustes;
}

export function leerAjustes(texto: string | null): Ajustes {
  // Más largo que esto no lo escribió el juego.
  if (texto === null || texto.length > 4000) return porDefecto();
  try { return validarAjustes(JSON.parse(texto)); } catch { return porDefecto(); }
}

let actual: Ajustes | null = null;
const oyentes = new Set<() => void>();

/** Los de ahora. Si el navegador no deja leer ni guardar, se juega igual con los de fábrica. */
export function ajustes(): Ajustes {
  if (actual) return actual;
  let texto: string | null = null;
  try { texto = globalThis.localStorage?.getItem(CLAVE_AJUSTES) ?? null; } catch { /* sin guardado */ }
  actual = leerAjustes(texto);
  return actual;
}

export function ponerAjustes(nuevos: Ajustes): void {
  actual = validarAjustes(nuevos);
  try { globalThis.localStorage?.setItem(CLAVE_AJUSTES, JSON.stringify(actual)); } catch { /* vale hasta cerrar */ }
  for (const f of [...oyentes]) f();
}
export const cambiarAjuste = (clave: Clave, valor: string): void => ponerAjustes({ ...ajustes(), [clave]: valor } as Ajustes);

/** Avisa cada vez que cambia algo. Devuelve cómo dejar de oír. */
export function alCambiarAjustes(f: () => void): () => void {
  oyentes.add(f);
  return () => { oyentes.delete(f); };
}
/** Olvida lo leído: la próxima vuelve a leer del navegador. */
export function olvidarAjustes(): void {
  actual = null;
}

/** Cuánto tarda en aparecer cada letra al escribirse de a poco, en ms. 0: de una. Para la charla. */
export const msPorLetra = (a: Ajustes = ajustes()): number => ({ lento: 45, normal: 24, rapido: 10, ya: 0 })[a.texto];
/** Cuánto más queda a la vista lo que se avisa. */
export const duraAviso = (a: Ajustes = ajustes()): number => (a.avisos === 'largos' ? 2 : 1);
/** El paso entre renglones: la letra grande es más alta. */
export const renglon = (a: Ajustes = ajustes()): number => (a.letra === 'grande' ? 13 : 11);

/** Los rótulos que terminan nombrando su tecla («Bolsa (B)») muestran la que esté puesta hoy. */
export const conTeclas = (dicho: string, a: Ajustes = ajustes()): string => dicho.replace(/\(([A-Z])\)$/, (todo, letra: string) => {
  const q = REASIGNABLES.find((r) => r.tecla === `Key${letra}`);
  return q ? `(${nombreDeTecla(teclaPrincipal(a, q.accion))})` : todo;
});
/** La tecla puesta hoy en una acción, como se escribe. */
export const teclaDe = (accion: Accion, a: Ajustes = ajustes()): string => nombreDeTecla(teclaPrincipal(a, accion));
