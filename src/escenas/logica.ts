/** Lo puro de la pantalla: cuentas y armados sin Phaser, para probar con node. */

export type Rect = { x: number; y: number; an: number; al: number };
export type Medir = (s: string) => number;

export const adentro = (r: Rect, x: number, y: number): boolean => x >= r.x && x < r.x + r.an && y >= r.y && y < r.y + r.al;
export const seTocan = (a: Rect, b: Rect): boolean => a.x < b.x + b.an && b.x < a.x + a.an && a.y < b.y + b.al && b.y < a.y + a.al;

/** Parte un texto en renglones que no pasen de `ancho`. Una palabra sola más larga se corta. */
export function envolver(texto: string, ancho: number, medir: Medir): string[] {
  const renglones: string[] = [];
  let actual = '';
  for (let palabra of texto.split(' ')) {
    const junto = actual ? `${actual} ${palabra}` : palabra;
    if (medir(junto) <= ancho) { actual = junto; continue; }
    if (actual) renglones.push(actual);
    while (palabra.length > 1 && medir(palabra) > ancho) {
      let n = palabra.length - 1;
      while (n > 1 && medir(palabra.slice(0, n)) > ancho) n--;
      renglones.push(palabra.slice(0, n));
      palabra = palabra.slice(n);
    }
    actual = palabra;
  }
  if (actual) renglones.push(actual);
  return renglones;
}

// ───────── Foco ─────────

export type Rumbo = 'arriba' | 'abajo' | 'izquierda' | 'derecha';
export type Enfocable = Rect & { id: string };

/** El vecino más cercano en ese rumbo; si no hay, da la vuelta (arriba y abajo) o no se mueve (costados). */
export function moverFoco(cosas: readonly Enfocable[], actual: string, rumbo: Rumbo): string {
  const desde = cosas.find((c) => c.id === actual);
  if (!desde) return cosas[0]?.id ?? actual;
  const vertical = rumbo === 'arriba' || rumbo === 'abajo';
  const signo = rumbo === 'abajo' || rumbo === 'derecha' ? 1 : -1;
  const cx = (r: Rect): number => r.x + r.an / 2;
  const cy = (r: Rect): number => r.y + r.al / 2;
  let mejor: Enfocable | null = null;
  let puntaje = Infinity;
  for (const c of cosas) {
    if (c === desde) continue;
    const dx = cx(c) - cx(desde);
    const dy = cy(c) - cy(desde);
    const avance = (vertical ? dy : dx) * signo;
    if (avance <= 0.5) continue;
    if (!vertical && Math.abs(dy) > Math.max(c.al, desde.al) / 2) continue;
    // Arriba y abajo: primero la fila más cercana y, dentro de ella, lo más alineado.
    const p = vertical ? avance * 1000 + Math.abs(dx) : avance;
    if (p < puntaje) { puntaje = p; mejor = c; }
  }
  if (mejor) return mejor.id;
  if (!vertical) return actual;
  const orden = [...cosas].sort((a, b) => cy(a) - cy(b) || cx(a) - cx(b));
  return (signo > 0 ? orden[0] : orden[orden.length - 1])!.id;
}

// ───────── Carteles ─────────

export type Cartel = { texto: string; resto: number };
export type Cola = { visibles: Cartel[]; espera: string[]; /** Por cuánto se estira lo que dura cada uno. */ dura: number };
export const colaNueva = (): Cola => ({ visibles: [], espera: [], dura: 1 });
export const VISIBLES = 2;
const duracion = (texto: string): number => Math.min(7000, 2200 + texto.length * 50);

/** solo: lo último tapa a lo anterior. Es para cuando hay algo que mirar en el medio de la pantalla. */
export function encolar(c: Cola, texto: string, solo = false): void {
  if (solo) {
    c.espera = [];
    for (const q of c.visibles) if (q.texto !== texto) q.resto = 0;
  }
  // Lo que ya está a la vista se renueva; lo que ya espera no se repite.
  const v = c.visibles.find((q) => q.texto === texto);
  if (v) { v.resto = duracion(texto) * c.dura; return; }
  if (c.espera.includes(texto)) return;
  c.espera.push(texto);
  if (c.espera.length > 6) c.espera.shift();
}

/** Devuelve true si cambió lo que se ve. entran: si esos textos caben juntos; el que no, espera. Uno solo entra siempre. */
export function correrCola(c: Cola, ms: number, entran: (textos: string[]) => boolean = () => true): boolean {
  let cambio = false;
  for (const q of c.visibles) q.resto -= ms;
  const quedan = c.visibles.filter((q) => q.resto > 0);
  if (quedan.length !== c.visibles.length) cambio = true;
  c.visibles = quedan;
  while (c.visibles.length < VISIBLES && c.espera.length && (!c.visibles.length || entran([...c.visibles.map((q) => q.texto), c.espera[0]!]))) {
    const texto = c.espera.shift()!;
    c.visibles.push({ texto, resto: duracion(texto) * c.dura });
    cambio = true;
  }
  return cambio;
}

// ───────── Noche ─────────

export const ALFA_NOCHE = [0, 0.16, 0.3, 0.44, 0.56] as const;
/** Escalones de oscuridad a partir de la luz (1 pleno día, 0 noche cerrada). */
export const escalonNoche = (luz: number): number => (luz >= 0.9 ? 0 : luz >= 0.65 ? 1 : luz >= 0.4 ? 2 : luz >= 0.12 ? 3 : 4);

/** Radios de los anillos de un fogón y cuánto de la oscuridad queda en cada uno. */
export const ANILLOS = [{ radio: 34, parte: 0 }, { radio: 52, parte: 0.35 }, { radio: 70, parte: 0.65 }] as const;
export type Franja = Rect & { alfa: number };

/** La noche como rectángulos en coordenadas de pantalla, con círculos escalonados de luz. */
export function franjasDeNoche(an: number, al: number, fuegos: readonly { x: number; y: number }[], alfa: number): Franja[] {
  const franjas: Franja[] = [];
  if (alfa <= 0) return franjas;
  const grande = ANILLOS[ANILLOS.length - 1]!.radio;
  const cerca = fuegos.filter((f) => f.x > -grande && f.x < an + grande && f.y > -grande && f.y < al + grande);
  let lisoDesde = 0;
  const cerrar = (hasta: number): void => { if (hasta > lisoDesde) franjas.push({ x: 0, y: lisoDesde, an, al: hasta - lisoDesde, alfa }); };
  for (let y = 0; y < al; y++) {
    const cortes: { x0: number; x1: number; parte: number }[][] = [];
    for (const f of cerca) {
      const dy = y + 0.5 - f.y;
      if (Math.abs(dy) >= grande) continue;
      cortes.push(ANILLOS.filter((a) => Math.abs(dy) < a.radio).map((a) => {
        const medio = Math.round(Math.sqrt(a.radio * a.radio - dy * dy));
        return { x0: Math.round(f.x) - medio, x1: Math.round(f.x) + medio, parte: a.parte };
      }));
    }
    if (!cortes.length) continue;
    cerrar(y);
    lisoDesde = y + 1;
    const bordes = [...new Set([0, an, ...cortes.flatMap((c) => c.flatMap((q) => [q.x0, q.x1]))])]
      .filter((x) => x >= 0 && x <= an)
      .sort((a, b) => a - b);
    for (let i = 1; i < bordes.length; i++) {
      const x0 = bordes[i - 1]!;
      const x1 = bordes[i]!;
      // Con varios fuegos manda el que más alumbra.
      const parte = Math.min(1, ...cortes.map((c) => c.find((q) => q.x0 <= x0 && q.x1 >= x1)?.parte ?? 1));
      if (parte > 0) franjas.push({ x: x0, y, an: x1 - x0, al: 1, alfa: alfa * parte });
    }
  }
  cerrar(al);
  return franjas;
}

// ───────── Disposición de la pantalla de juego ─────────

/** Los botones del teléfono: de abajo para arriba, los de la orilla y los de al lado. */
export const BOTONES = ['accion', 'agacharse', 'bolsa', 'mapa', 'arma', 'montar'] as const;
export type Boton = (typeof BOTONES)[number];
export type Disposicion = {
  barras: Rect; reloj: Rect; carteles: Rect; accion: Rect; boton: number;
  /** Solo se ven y se tocan jugando con el dedo. */ botones: Record<Boton, Rect>;
  /** El chico de arriba, que abre la pausa. Solo con el dedo. */ pausa: Rect;
};
/** izquierda: los botones de ese lado, y la palanca del otro. grandes: para dedos grandes. */
export type Mano = { izquierda?: boolean; grandes?: boolean };

/** Columna (desde la orilla) y piso (desde abajo) de cada botón: de a dos columnas, o de a tres si no entra a lo alto. */
const EN_DOS: Record<Boton, [number, number]> = { accion: [1, 1], agacharse: [1, 2], bolsa: [1, 3], mapa: [1, 4], arma: [2, 1], montar: [2, 2] };
const EN_TRES: Record<Boton, [number, number]> = { accion: [1, 1], agacharse: [1, 2], arma: [2, 1], montar: [2, 2], bolsa: [3, 1], mapa: [3, 2] };

/**
 * Dónde va cada cosa. `css` es cuántos píxeles CSS mide un píxel del juego: con el dedo los botones
 * no bajan de 44 px CSS. `accion` es la franja de abajo donde va el cartel de la acción.
 */
export function disponer(an: number, al: number, css: number, tactil: boolean, { izquierda = false, grandes = false }: Mano = {}): Disposicion {
  // Par, para que el ícono de 16 quede justo al medio.
  const lado = (px: number): number => Math.max(22, Math.ceil(px / css / 2) * 2);
  const t = lado(tactil ? (grandes ? 62 : 48) : 30);
  // Del lado izquierdo tienen las barras encima, y del derecho, el reloj.
  const apretado = al - 4 * (t + 6) < (izquierda ? 115 : 70);
  const columnas = apretado ? 3 : 2;
  const lugares = apretado ? EN_TRES : EN_DOS;
  const boton = (b: Boton): Rect => {
    const [columna, piso] = lugares[b];
    return { x: izquierda ? 6 + (t + 6) * (columna - 1) : an - (t + 6) * columna, y: al - (t + 6) * piso, an: t, al: t };
  };
  const chico = lado(44);
  const pausa: Rect = { x: an - chico - 3, y: 3, an: chico, al: chico };
  // Con el dedo el reloj le hace lugar al botón de pausa, que va en la punta.
  const corre = tactil ? chico + 3 : 0;
  const barras: Rect = { x: 3, y: 3, an: 68, al: 69 };
  const reloj: Rect = { x: an - 119 - corre, y: 3, an: 116, al: 16 };
  // Arriba: centrados si entran; si no, en el hueco entre las barras y el reloj. Nunca tapan el medio.
  const libre = an - 2 * (122 + corre);
  const hueco = an - 124 - 76 - corre;
  const carteles: Rect = libre >= 200
    ? { x: Math.floor((an - Math.min(libre, 300)) / 2), y: 3, an: Math.min(libre, 300), al: 80 }
    : hueco >= 120 ? { x: 76, y: 3, an: Math.min(hueco, 300), al: 80 }
      // Pantalla angosta: debajo de las barras; si hay más cosas ahí, el Hud lo baja.
      : { x: 6, y: 128, an: an - 12, al: 80 };
  const accionAl = 30;
  const ocupan = (t + 6) * columnas + 6;
  return {
    barras, reloj, carteles, boton: t, pausa,
    accion: { x: tactil && izquierda ? ocupan : 4, y: al - accionAl - 4, an: tactil ? an - ocupan - 4 : an - 8, al: accionAl },
    botones: Object.fromEntries(BOTONES.map((b) => [b, boton(b)])) as Record<Boton, Rect>,
  };
}

/** Como envolver, pero con los renglones parejos: así un cartel centrado no deja una palabra sola abajo. */
export function envolverParejo(s: string, an: number, medir: Medir): string[] {
  let r = envolver(s, an, medir);
  const n = r.length;
  if (n < 2) return r;
  for (let w = an - 6; w > an / 2; w -= 6) {
    const q = envolver(s, w, medir);
    if (q.length > n || q.some((t) => medir(t) > w)) break;
    r = q;
  }
  return r;
}

/** Lo mismo, dicho para quien juega con el dedo, sin nombrar teclas ni mouse: «Bolsa (B)» es «Bolsa». */
export const sinTecla = (dicho: string): string => dicho.replace(/ \([A-Z]\)$/, '').replace('Escribilo y apretá Enter.', 'Tocá el renglón y escribilo.').replace('con el mouse, o con las flechas y E.', 'con el dedo.');

const RUMBOS = ['este', 'sudeste', 'sur', 'sudoeste', 'oeste', 'noroeste', 'norte', 'noreste'] as const;
/** Para dónde queda, en el mundo: x al este, y al sur. */
export const enRumbo = (dx: number, dy: number): string => RUMBOS[(Math.round((Math.atan2(dy, dx) * 4) / Math.PI) + 8) % 8]!;
export function enLeguas(n: number): string {
  if (n < 0.5) return 'menos de media legua';
  const q = n < 3 ? Math.round(n * 2) / 2 : Math.round(n);
  return q === 0.5 ? 'media legua' : q === 1 ? 'una legua' : `${Math.floor(q)} leguas${q % 1 ? ' y media' : ''}`.replace('1 leguas y media', 'legua y media');
}

/** Escribe cada nombre al lado de su punto, sin pisar a otro, ni el dibujo de otro lugar, ni salirse. El que no entra queda afuera. */
export function acomodarNombres<T extends { nombre: string; x: number; y: number }>(l: readonly T[], medir: Medir, marco: Rect, ocupado: readonly Rect[], dibujos: readonly { x: number; y: number }[] = []): T[] {
  const tomado = [...ocupado];
  const r: T[] = [];
  for (const q of l) {
    const an = Math.ceil(medir(q.nombre));
    if (!adentro(marco, q.x, q.y)) continue;
    const ajenos = dibujos.filter((d) => d.x !== q.x || d.y !== q.y).map((d) => ({ x: d.x - 12, y: d.y - 5, an: 26, al: 9 }));
    for (const [x, y] of [[q.x + 9, q.y - 8], [q.x - 9 - an, q.y - 8], [q.x - Math.floor(an / 2), q.y + 4], [q.x - Math.floor(an / 2), q.y - 20]] as const) {
      const caja = { x: x - 1, y: y + 1, an: an + 2, al: 12 };
      if (caja.x < marco.x || caja.y < marco.y || caja.x + caja.an > marco.x + marco.an || caja.y + caja.al > marco.y + marco.al || tomado.some((t) => seTocan(t, caja)) || ajenos.some((t) => seTocan(t, { ...caja, y: caja.y + 2, al: 9 }))) continue;
      tomado.push(caja);
      r.push({ ...q, x, y });
      break;
    }
  }
  return r;
}
