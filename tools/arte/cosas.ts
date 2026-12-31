/** La luz mala y la guitarra. */
import { Lienzo, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { parte, volumen, type Pt } from './objetos.ts';
import type { Extra } from './extras.ts';

function hoja(nombre: string, an: number, al: number, fn: (l: Lienzo) => void): Extra {
  return { nombre, dibujar: () => { const l = new Lienzo(an, al); fn(l); return l; } };
}

// ───────────────────────── Luz mala y guitarra ─────────────────────────

/** Sin contorno y deshilachada: un resplandor verdoso que no se sabe qué es. */
const luzMala = (fase: number) => (l: Lienzo): void => {
  for (let y = 1; y < 15; y++)
    for (let x = 1; x < 15; x++) {
      const d = Math.hypot(x - 7.5, (y - 8.5 + fase) * 1.05);
      const par = (x + y + fase) % 2 === 0;
      if (d < 1.8) l.punto(x, y, P.hueso);
      else if (d < 3.2) l.punto(x, y, P.espuma);
      else if (d < 4.6) l.punto(x, y, par ? P.espuma : P.aguaLuz);
      else if (d < 6.2 && par && azar(x, y, 440 + fase) < 0.6) l.punto(x, y, P.aguaLuz);
    }
  // Lengüita que sube
  for (const [x, y] of fase ? ([[8, 3], [9, 2], [6, 4]] as Pt[]) : ([[7, 3], [6, 2], [9, 4]] as Pt[])) l.punto(x, y, P.espuma);
};

const guitarra = (l: Lienzo): void => {
  parte(l, (t) => {
    t.elipse(1, 11, 10, 8, P.tierra);
    t.elipse(2, 8, 8, 6, P.tierra);
    t.rect(1, 13, 1, 2, 0);
    volumen(t, P.tierra, P.tierraLuz, P.tierraSombra, 2);
    t.elipse(4, 11, 4, 4, P.maderaHonda);
    t.rect(3, 16, 6, 1, P.maderaSombra);
  });
  parte(l, (t) => { t.rect(5, 4, 2, 7, P.maderaSombra); t.rect(4, 1, 4, 4, P.madera); t.rect(4, 1, 4, 1, P.maderaLuz); });
  l.punto(3, 2, P.hueso);
  l.punto(8, 3, P.hueso);
  for (let y = 5; y < 16; y += 1) if (y % 2 || y < 11) l.punto(5, y, P.hueso);
};

export const COSAS: Extra[] = [
  hoja('luz-1', 16, 16, luzMala(0)),
  hoja('luz-2', 16, 16, luzMala(1)),
  hoja('guitarra', 12, 20, guitarra),
];
