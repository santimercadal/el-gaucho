/** Si se juega con el dedo o con teclado y mouse. Lo dice el aparato al abrir, y después lo último que se usó. */
type Oyente = () => void;
const oyentes = new Set<Oyente>();
let dedo = typeof window !== 'undefined' && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
let cuando = -Infinity;
/** Las teclas del juego. Las del volumen o las del teclado en pantalla no cuentan. */
const DE_TECLADO = /^(Key[A-Z]|Arrow\w+|Space|Enter|Escape|Tab|Shift\w+)$/;

export const conDedo = (): boolean => dedo;
/** Recién se cambió, y con eso la pantalla: lo que se tocó puede haberse corrido de lugar. */
export const recienCambio = (): boolean => performance.now() - cuando < 250;
/** Avisa cada vez que se pasa de una manera a la otra. Devuelve cómo dejar de oír. */
export function alCambiarManera(f: Oyente): Oyente {
  oyentes.add(f);
  return () => { oyentes.delete(f); };
}
function pasar(a: boolean): void {
  if (a === dedo) return;
  dedo = a;
  cuando = performance.now();
  for (const f of [...oyentes]) f();
}
export function vigilarManera(): void {
  // En la captura: se entera antes que el juego, que ya dibuja lo que corresponde.
  window.addEventListener('pointerdown', (e) => pasar(e.pointerType !== 'mouse'), true);
  window.addEventListener('keydown', (e) => { if (!(e.target instanceof HTMLInputElement) && DE_TECLADO.test(e.code)) pasar(false); }, true);
}
