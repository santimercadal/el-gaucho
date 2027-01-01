/** Deja el juego guardado en el aparato, para instalarlo y jugarlo sin internet. Lo que guarda y contesta está en tools/guardia.ts. */
export async function prepararSinInternet(): Promise<void> {
  const taller = navigator.serviceWorker;
  if (!taller) return;
  try {
    const registro = await taller.register('./guardia.js', { scope: './' });
    // La versión que bajó la vez pasada entra ahora, al abrir, y nunca en medio de una partida.
    if (!registro.waiting || !taller.controller) return;
    taller.addEventListener('controllerchange', () => location.reload(), { once: true });
    registro.waiting.postMessage('entrar');
  } catch {
    // Sin esto se juega igual, pero con internet.
  }
}
