import { conDedo } from './tacto.ts';

const MARCA = 'en-el-campo';
/**
 * El botón de volver del teléfono: sin esto cierra la aplicación en medio de la partida.
 * Deja un paso de más en el historial, avisa cuando se vuelve y lo repone. Devuelve cómo dejar de oír.
 */
export function alVolverAtras(f: () => void): () => void {
  const reponer = (): void => { if (conDedo() && history.state !== MARCA) history.pushState(MARCA, ''); };
  const volver = (): void => { f(); reponer(); };
  reponer();
  window.addEventListener('popstate', volver);
  return () => window.removeEventListener('popstate', volver);
}
