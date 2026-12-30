/** Las piezas que comparten las casas de Montevideo: revoques, azoteas, tejados, zaguanes, rejas y balcones. */
import { Lienzo, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { parte, pol, tenir } from './objetos.ts';
import { sobre } from './pais.ts';

export type Revoque = { base: number; luz: number; sombra: number; honda: number };
export const REVOQUES = {
  cal: { base: P.cal, luz: P.hueso, sombra: P.calSombra, honda: P.calHonda },
  ocre: { base: P.tierraLuz, luz: P.arenaLuz, sombra: P.tierra, honda: P.tierraSombra },
  rosa: { base: P.rosado, luz: P.cal, sombra: P.tejaLuz, honda: P.teja },
  celeste: { base: P.espuma, luz: P.hueso, sombra: P.aguaLuz, honda: P.agua },
  piedra: { base: P.piedraLuz, luz: P.cal, sombra: P.piedra, honda: P.piedraSombra },
} as const satisfies Record<string, Revoque>;

/** Paño de pared revocada: luz a la izquierda, sombra a la derecha, zócalo, manchas y algún saltado. */
export function pared(t: Lienzo, x0: number, y0: number, x1: number, y1: number, r: Revoque, semilla = 0): void {
  const an = x1 - x0;
  t.rect(x0, y0, an, y1 - y0, r.base);
  t.rect(x0, y0, 2, y1 - y0, r.luz);
  t.rect(x1 - 5, y0, 5, y1 - y0, r.sombra);
  t.rect(x0, y0, an, 2, r.sombra);
  t.rect(x0, y1 - 7, an, 7, P.piedra);
  t.rect(x0, y1 - 7, an, 1, P.piedraLuz);
  t.rect(x0, y1 - 2, an, 2, P.piedraSombra);
  for (let x = x0 + 9; x < x1 - 6; x += 13) t.rect(x, y1 - 6, 1, 4, P.piedraSombra);
  for (let x = x0 + 2; x < x1 - 6; x += 3) if (azar(x, semilla, 301) < 0.4) t.rect(x, y1 - 8 - (azar(x, semilla, 302) < 0.3 ? 1 : 0), 2, 1, r.sombra);
  for (let i = 0; i < Math.floor(an / 34); i++) {
    const x = x0 + 5 + Math.floor(azar(i, semilla, 303) * (an - 16));
    const y = y0 + 5 + Math.floor(azar(i, semilla, 304) * (y1 - y0 - 20));
    t.rect(x, y, 5, 1, r.sombra);
    t.rect(x + 1, y + 1, 3, 1, r.sombra);
  }
}

/** Azotea de baldosa vista desde arriba, con pretil al fondo, a los costados y al frente. 'frente' es donde empieza la pared. */
export function azoteaDe(l: Lienzo, x0: number, x1: number, arriba: number, frente: number, r: Revoque, pilares = 4): void {
  parte(l, (t) => {
    t.rect(x0 + 2, arriba + 2, x1 - x0 - 4, frente - arriba - 2, P.tierra);
    for (let y = arriba + 6; y < frente; y += 5) {
      t.rect(x0 + 2, y, x1 - x0 - 4, 1, P.tierraSombra);
      for (let x = x0 + 6 + ((y * 5) % 11); x < x1 - 4; x += 11) t.rect(x, y - 4, 1, 4, P.tierraSombra);
    }
    t.rect(x0 + 2, arriba + 4, x1 - x0 - 4, 3, P.tierraSombra);
  });
  parte(l, (t) => { t.rect(x0, arriba, x1 - x0, 5, r.base); t.rect(x0, arriba, x1 - x0, 1, r.luz); t.rect(x0, arriba + 4, x1 - x0, 1, r.honda); });
  for (const x of [x0, x1 - 5]) parte(l, (t) => { t.rect(x, arriba + 2, 5, frente - arriba - 4, r.base); t.rect(x, arriba + 2, 1, frente - arriba - 4, r.luz); t.rect(x + 3, arriba + 4, 2, frente - arriba - 6, r.sombra); });
  parte(l, (t) => { t.rect(x0, frente - 7, x1 - x0, 7, r.base); t.rect(x0, frente - 7, x1 - x0, 2, r.luz); });
  for (let i = 0; i < pilares; i++) {
    const x = x0 + Math.round((i * (x1 - x0 - 6)) / (pilares - 1));
    parte(l, (t) => { t.rect(x, frente - 10, 6, 10, r.base); t.rect(x + 4, frente - 9, 2, 9, r.sombra); t.rect(x - 1, frente - 11, 8, 2, P.teja); t.rect(x - 1, frente - 11, 8, 1, P.tejaLuz); });
  }
}

/** Faldón de tejas visto de frente, con la cumbrera atrás y el alero volado. */
export function tejado(l: Lienzo, x0: number, x1: number, arriba: number, abajo: number, entrada = 9): void {
  parte(l, (t) => {
    pol(t, [[x0 + entrada, arriba], [x1 - entrada, arriba], [x1, abajo], [x0, abajo]], P.teja);
    sobre(t, (x, y) => {
      const f = (y - arriba) / (abajo - arriba);
      const lado = x < x0 + entrada * (1 - f) + 3 ? 1 : x > x1 - entrada * (1 - f) - 5 ? -1 : 0;
      const canal = x % 4;
      let q: number = canal === 0 ? P.tejaLuz : canal === 3 ? P.tejaSombra : P.teja;
      if (lado < 0) q = canal === 3 ? P.maderaSombra : canal === 0 ? P.teja : P.tejaSombra;
      else if ((y + ((x >> 2) & 1) * 3) % 6 === 0) q = P.tejaSombra;
      if (y >= abajo - 3) q = canal === 3 ? P.maderaHonda : y === abajo - 3 ? P.tejaLuz : canal === 0 ? P.teja : P.tejaSombra;
      // Tejas viejas, con musgo
      if (y < abajo - 3 && azar(x >> 2, y / 6 | 0, 305) < 0.07) q = canal === 3 ? P.maderaSombra : P.tejaSombra;
      t.punto(x, y, q);
    });
  });
  parte(l, (t) => {
    t.rect(x0 + entrada - 1, arriba - 2, x1 - x0 - entrada * 2 + 2, 4, P.teja);
    t.rect(x0 + entrada - 1, arriba - 2, x1 - x0 - entrada * 2 + 2, 1, P.tejaLuz);
    for (let x = x0 + entrada + 4; x < x1 - entrada - 2; x += 6) t.rect(x, arriba - 2, 1, 4, P.tejaSombra);
  });
}

/** Moldura de remate entre el techo y la pared, con la sombra que tira. */
export function moldura(l: Lienzo, x0: number, x1: number, y: number, r: Revoque): void {
  parte(l, (t) => { t.rect(x0, y, x1 - x0, 4, r.base); t.rect(x0, y, x1 - x0, 1, r.luz); t.rect(x0, y + 3, x1 - x0, 1, r.honda); });
  for (let x = x0 + 1; x < x1 - 1; x++) { tenir(l, x, y + 5, r.honda); tenir(l, x, y + 6, r.sombra); }
}

/**
 * La puerta principal con marco de piedra y dintel. Abierta se ve el zaguán: la penumbra, la cancel de hierro
 * y al fondo la luz del patio con un naranjo.
 */
export function zaguan(l: Lienzo, x: number, pie: number, an: number, al: number, abierto: boolean, hoja: number = P.madera): void {
  const y = pie - al;
  parte(l, (t) => { t.rect(x - 3, y - 3, an + 6, al + 3, P.piedraLuz); t.rect(x + an + 1, y, 2, al, P.piedra); });
  parte(l, (t) => { t.rect(x - 5, y - 6, an + 10, 3, P.piedraLuz); t.rect(x - 5, y - 6, an + 10, 1, P.hueso); t.rect(x - 5, y - 4, an + 10, 1, P.piedra); });
  parte(l, (t) => {
    t.rect(x, y, an, al, abierto ? P.maderaHonda : hoja);
    if (abierto) {
      const m = x + (an >> 1);
      // El patio al fondo
      t.rect(m - 5, y + 7, 10, al - 13, P.arena);
      t.rect(m - 5, y + 7, 10, 7, P.cal);
      t.rect(m - 3, y + 11, 6, 6, P.hoja);
      t.rect(m - 2, y + 11, 3, 2, P.hojaLuz);
      t.punto(m - 1, y + 14, P.fuegoLuz);
      t.punto(m + 1, y + 12, P.fuegoLuz);
      t.rect(m, y + 17, 1, 4, P.maderaSombra);
      // El piso de baldosa del zaguán
      pol(t, [[m - 5, pie - 6], [m + 5, pie - 6], [x + an - 2, pie], [x + 2, pie]], P.tierraSombra);
      // Cancel de hierro
      for (let i = m - 5; i < m + 6; i += 3) t.rect(i, y + 7, 1, al - 13, P.linea);
      t.rect(m - 5, y + 7, 11, 1, P.linea);
      // Las hojas abiertas contra los costados
      for (const [i, q] of [[x, hoja], [x + an - 4, P.maderaSombra]] as [number, number][]) {
        t.rect(i, y, 4, al, q);
        t.rect(i + 1, y + 4, 2, 9, P.maderaHonda);
        t.rect(i + 1, y + 17, 2, Math.max(2, al - 22), P.maderaHonda);
      }
      t.rect(x, y, an, 2, P.maderaHonda);
    } else {
      for (let i = x + 3; i < x + an; i += 4) t.rect(i, y, 1, al, P.maderaSombra);
      t.rect(x, y, an, 4, P.maderaHonda);
      t.rect(x + (an >> 1) - 1, y, 2, al, P.linea);
      for (const j of [y + 8, y + al - 7]) for (let i = x + 2; i < x + an - 1; i += 4) t.punto(i, j, P.piedraLuz);
      for (const i of [x + (an >> 1) - 4, x + (an >> 1) + 2]) { t.rect(i, y + (al >> 1), 2, 3, P.paja); t.punto(i, y + (al >> 1), P.pajaLuz); }
    }
  });
  parte(l, (t) => { t.rect(x - 4, pie - 1, an + 8, 2, P.piedraLuz); });
}

/** Ventana con la reja volada a la española: sale de la pared, con su poyo y su guardapolvo. */
export function rejaVolada(l: Lienzo, x: number, y: number, an: number, al: number, postigo: number = P.madera): void {
  parte(l, (t) => {
    t.rect(x, y, an, al, P.maderaHonda);
    const m = an >> 1;
    for (const i of [x + 1, x + m + 1]) t.rect(i, y + 2, m - 2, al - 3, postigo);
    t.rect(x + 2, y + 3, m - 4, al - 5, P.aguaHonda);
    t.rect(x + m + 2, y + 3, m - 4, al - 5, P.aguaHonda);
    t.linea(x + 2, y + 8, x + 4, y + 4, P.aguaLuz);
  });
  // Los barrotes van sin contorno, así entre uno y otro se ve el postigo.
  for (let i = x; i < x + an; i += 4) { l.rect(i, y, 1, al + 1, P.linea); l.punto(i, y + 1, P.piedraLuz); }
  l.rect(x + an - 1, y, 1, al + 1, P.linea);
  for (const j of [y + 1, y + al - 5]) l.rect(x - 1, j, an + 2, 1, P.linea);
  parte(l, (t) => { pol(t, [[x - 1, y - 4], [x + an + 1, y - 4], [x + an + 3, y - 1], [x - 3, y - 1]], P.teja); t.rect(x - 1, y - 4, an + 2, 1, P.tejaLuz); });
  parte(l, (t) => { t.rect(x - 3, y + al + 1, an + 6, 3, P.piedraLuz); t.rect(x - 3, y + al + 3, an + 6, 1, P.piedra); });
  for (const i of [x - 1, x + an - 2]) parte(l, (t) => pol(t, [[i, y + al + 4], [i + 3, y + al + 4], [i + 2, y + al + 7], [i + 1, y + al + 7]], P.piedra));
}

/** Puerta-ventana de los altos: dos hojas con vidrios y postigos abiertos. */
export function puertaVentana(l: Lienzo, x: number, y: number, an: number, al: number, postigo: number): void {
  parte(l, (t) => { t.rect(x - 2, y - 2, an + 4, al + 2, P.piedraLuz); t.rect(x + an, y, 2, al, P.piedra); });
  parte(l, (t) => {
    t.rect(x, y, an, al, P.aguaHonda);
    t.rect(x + (an >> 1) - 1, y, 2, al, P.maderaLuz);
    for (let j = y + 6; j < y + al; j += 8) t.rect(x, j, an, 1, P.maderaLuz);
    t.linea(x + 1, y + 5, x + 4, y + 1, P.aguaLuz);
    t.rect(x, y, an, 1, P.maderaHonda);
  });
  for (const i of [x - 6, x + an + 2]) parte(l, (t) => {
    t.rect(i, y, 4, al - 2, postigo);
    for (let j = y + 2; j < y + al - 3; j += 3) t.rect(i, j, 4, 1, P.maderaHonda);
  });
}

/** Balcón corrido: la losa sobre ménsulas y la baranda de hierro. 'y' es el piso. */
export function balcon(l: Lienzo, x0: number, x1: number, y: number): void {
  for (let x = x0 + 6; x < x1 - 4; x += 22) parte(l, (t) => pol(t, [[x, y + 4], [x + 5, y + 4], [x + 3, y + 10], [x + 1, y + 10]], P.piedra));
  parte(l, (t) => { t.rect(x0, y, x1 - x0, 4, P.piedraLuz); t.rect(x0, y, x1 - x0, 1, P.hueso); t.rect(x0, y + 3, x1 - x0, 1, P.piedraSombra); });
  for (let x = x0 + 1; x < x1 - 1; x++) tenir(l, x, y + 6, P.calHonda);
  for (let x = x0 + 2; x < x1 - 1; x += 4) { l.rect(x, y - 11, 1, 11, P.linea); l.punto(x + 1, y - 6, P.linea); l.punto(x + 2, y - 7, P.linea); l.punto(x + 2, y - 5, P.linea); l.punto(x + 3, y - 6, P.linea); }
  parte(l, (t) => { t.rect(x0 + 1, y - 13, x1 - x0 - 2, 2, P.maderaSombra); t.rect(x0 + 1, y - 13, x1 - x0 - 2, 1, P.maderaLuz); });
}

/** Escudo de armas chico, de piedra. */
export function escudo(l: Lienzo, x: number, y: number): void {
  parte(l, (t) => {
    pol(t, [[x - 5, y], [x + 5, y], [x + 4, y + 6], [x, y + 10], [x - 4, y + 6]], P.cal);
    t.rect(x - 3, y + 1, 3, 4, P.rojo);
    t.rect(x, y + 4, 3, 3, P.azul);
    t.rect(x - 3, y - 3, 6, 3, P.paja);
    t.punto(x - 3, y - 4, P.pajaLuz);
    t.punto(x, y - 4, P.pajaLuz);
    t.punto(x + 2, y - 4, P.pajaLuz);
  });
}
