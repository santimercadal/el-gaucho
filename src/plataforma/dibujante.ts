/** Hilo aparte que dibuja lo pesado: el suelo por trozos y las hojas de los caballos. Así el juego no se traba. */
import { atender, type Encargo } from './encargos.ts';

type Hilo = { onmessage: ((e: MessageEvent<Encargo>) => void) | null; postMessage(dato: unknown, pasar: Transferable[]): void };
const hilo = self as unknown as Hilo;
hilo.onmessage = (e) => {
  const r = atender(e.data);
  hilo.postMessage(r, [r.puntos.buffer]);
};
