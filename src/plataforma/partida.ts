/** Cuándo se guarda la partida en juego: lo pide la escena y también el navegador al irse. Y las copias en archivo. */
import { ajustes } from './ajustes.ts';
import { TOPE, aTexto, deTexto, guardar } from '../sim/guardado.ts';
import { MESES, fechaDe } from '../sim/tiempo.ts';
import type { Mundo } from '../sim/tipos.ts';

let enJuego: Mundo | null = null;
let fallo = false;
let avisado = false;

/** La partida que se está jugando, o null fuera del juego (ahí no hay nada que guardar). */
export function seguirPartida(m: Mundo | null): void {
  enJuego = m;
}

export function guardarPartida(m: Mundo | null = enJuego): void {
  if (m && !guardar(m)) fallo = true;
}

/** true una sola vez, si el navegador no dejó guardar. */
export function faltaAvisarGuardado(): boolean {
  if (!fallo || avisado) return false;
  avisado = true;
  return true;
}

export function guardarAlIrse(): void {
  window.addEventListener('pagehide', () => guardarPartida());
  document.addEventListener('visibilitychange', () => { if (document.hidden) guardarPartida(); });
}

let pedido = false;
/** Le pide al navegador que no borre lo guardado cuando le falte lugar. Si dice que no, se juega igual. */
export function pedirPermanencia(): void {
  if (pedido) return;
  pedido = true;
  void navigator.storage?.persist?.().catch(() => false);
}

/** "Ñata Paz" en marzo de 1797: el-gaucho-nata-paz-marzo-1797.json */
export function nombreDeCopia(m: Mundo): string {
  const f = fechaDe(m.minuto);
  const quien = m.nombre.normalize('NFD').replace(/[^a-zA-Z ]/g, '').trim().toLowerCase().replace(/ +/g, '-');
  return `el-gaucho-${quien || 'partida'}-${MESES[f.mes]}-${f.anio}.json`;
}

/** Baja la partida a un archivo. false si no se pudo armar. */
export function bajarCopia(m: Mundo): boolean {
  const texto = aTexto(m);
  if (!texto) return false;
  const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreDeCopia(m);
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}

/**
 * Abre el selector de archivos y devuelve la partida, o null si ese archivo no lo es.
 * Con el dedo hay que esperar a que se levante: antes, el navegador no deja abrir el selector.
 */
export function abrirCopia(conPuntero: boolean, alLeer: (m: Mundo | null) => void): void {
  const campo = document.createElement('input');
  campo.type = 'file';
  campo.accept = '.json,application/json';
  campo.addEventListener('change', () => {
    const archivo = campo.files?.[0];
    if (!archivo) return;
    // Un carácter ocupa hasta 3 bytes: más que eso no puede ser una partida, y ni se lee.
    if (archivo.size > TOPE * 3) return alLeer(null);
    archivo.text().then((t) => alLeer(deTexto(t)), () => alLeer(null));
  });
  if (conPuntero) window.addEventListener('pointerup', () => campo.click(), { once: true });
  else campo.click();
}

/** Lo que se pidió en los ajustes, o en el aparato. */
export const movimientoReducido = (): boolean => ajustes().movimiento === 'menos' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
