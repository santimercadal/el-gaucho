/** La partida de Latorre y el que anda suelto. La llama cruces.ts, con la partida de siempre. */
import { avisar, cartel, reales } from './avisos.ts';
import { papeleta } from './cabildo-papeles.ts';
import { prender } from './cabildo-preso.ts';
import { detalleDe, multaVago } from './charla-pais.ts';
import { AVISO_VAGO } from './charla-sueltos.ts';
import { CONCHABO, DESDE, VAGO } from './numeros-sueltos.ts';
import { darConchabo, tieneConchabo } from './sueltos-conchabo.ts';
import { mesDe } from './tiempo.ts';
import type { Cruce, Mundo } from './tipos.ts';

export const enLatorre = (minuto: number): boolean => { const k = mesDe(minuto); return k >= DESDE.partida && k < DESDE.partidaFin; };

/** La partida te paró y ya miró la papeleta: ¿trabajás? La primera vez avisa. */
export function mirarConchabo(m: Mundo): void {
  const c = m.cruce;
  if (!c || c.clase !== 'partida' || !enLatorre(m.minuto) || tieneConchabo(m) || papeleta(m) || m.yo.genero === 'ella') return;
  const det = detalleDe(c);
  if (det.leva) return;
  if (m.sueltos.avisado) { det.vago = true; return; }
  m.sueltos.avisado = true;
  // Si además hay otra cuenta, se arregla en el mismo alto; si no, sigue viaje.
  cartel(m, AVISO_VAGO);
}

const obra = new WeakSet<Mundo>();
const libre = (m: Mundo, c: Cruce, texto: string): void => {
  const det = detalleDe(c);
  delete det.vago;
  det.final = [texto];
  cartel(m, texto);
};
/** Cuando te lo cobran por las malas: paga el que puede, y el que no, adentro. */
export function cobrarVago(m: Mundo, c: Cruce): void {
  const debe = multaVago(detalleDe(c).factor);
  if (m.jugador.plata >= debe) {
    m.jugador.plata -= debe;
    libre(m, c, `«Son ${reales(debe)}. Y consígase un patrón.»`);
    return;
  }
  delete detalleDe(c).vago;
  cartel(m, '«Sin plata y sin trabajo. Camine.»');
  prender(m, 'sinPapeles');
}

export function pedidoVago(m: Mundo, c: Cruce, que: string, perseguir: (c: Cruce) => void): boolean {
  switch (que) {
    case 'pagar':
      if (m.jugador.plata < multaVago(detalleDe(c).factor)) return false;
      cobrarVago(m, c);
      return true;
    case 'ir':
      libre(m, c, '«A palear. El camino no se compone solo.»');
      obra.add(m);
      return true;
    case 'negarse':
      delete detalleDe(c).vago;
      prender(m, 'sinPapeles');
      return true;
    case 'monte':
      perseguir(c);
      avisar(m, { tipo: 'grito', donde: { ...c.pos }, texto: '¡Alto, vago!' });
      return true;
    default: return false;
  }
}

/** El mes de pico y pala: comido, mal comido. */
export function pasarObra(m: Mundo, pasar: (m: Mundo, minutos: number) => void): void {
  if (!obra.delete(m)) return;
  for (let falta = VAGO.obra; falta > 0 && !m.muerte; falta -= 360) {
    pasar(m, Math.min(360, falta));
    const q = m.jugador.cuerpo;
    for (const k of ['comida', 'agua', 'sueno', 'calor'] as const) q[k] = Math.max(q[k], 45);
  }
  if (m.muerte) return;
  darConchabo(m, CONCHABO.obra, 'la obra pública');
  cartel(m, 'Un mes de camino. Te dan un papel que dice que trabajaste, y ampollas que lo confirman.');
}
