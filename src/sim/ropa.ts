/** Cada prenda guarda su agua: se moja con la lluvia y el paso, y se seca al sol o al fogón. */
import { llueve } from './clima.ts';
import { cartel } from './avisos.ts';
import { terreno } from './mapa.ts';
import { montado, nadando } from './caballos.ts';
import { cercaDeFogon, perchaEn, resguardo } from './lugares.ts';
import { ROPA } from './numeros.ts';
import { fecha } from './tiempo.ts';
import { PRENDAS_CUERPO, type Mundo } from './tipos.ts';

/** 0 seco, 1 húmedo, 2 empapado: promedio de lo puesto. */
export function mojado(m: Mundo): 0 | 1 | 2 {
  const puestas = PRENDAS_CUERPO.map((p) => m.jugador.ropa[p]).filter((e) => e.donde === 'puesta');
  const promedio = puestas.reduce((s, e) => s + e.agua, 0) / (puestas.length || 1);
  return promedio < ROPA.seco ? 0 : promedio < ROPA.empapado ? 1 : 2;
}

export function mojarYSecar(m: Mundo, dt: number): void {
  const antes = mojado(m);
  const { jugador: j } = m;
  const lluvia = llueve(m.clima) ? (m.clima === 'tormenta' ? ROPA.tormenta : ROPA.lluvia) : 0;
  const sol = m.clima === 'despejado' && fecha(m).luz > 0.5 ? ROPA.sol : ROPA.sombra;
  // A caballo el vado se cruza seco; a nado se moja todo.
  const nada = nadando(j.pos);
  const vadeando = !nada && !montado(m) && terreno(j.pos.x, j.pos.y) === 'paso';
  const conPoncho = m.aspecto.prenda === 0 && j.ropa.torso.donde === 'puesta' && j.ropa.torso.agua < ROPA.poncho;
  for (const p of PRENDAS_CUERPO) {
    const e = j.ropa[p];
    if (e.donde !== 'puesta' && e.donde !== 'colgada') continue;
    const donde = e.donde === 'puesta' ? j.pos : e.lugar ?? j.pos;
    let agua = 0;
    if (lluvia && !(conPoncho && e.donde === 'puesta' && (p === 'panuelo' || p === 'chiripa'))) agua += lluvia * (1 - resguardo(m, donde)) * dt;
    if (e.donde === 'puesta' && nada && p !== 'sombrero') agua += ROPA.nado * dt;
    if (e.donde === 'puesta' && vadeando && (p === 'botas' || p === 'chiripa')) agua += ROPA.paso * dt;
    if (!agua) {
      const fuego = cercaDeFogon(m, donde);
      // En la percha del rancho seca el doble que al aire con sol, haya el tiempo que haya.
      const percha = e.donde === 'colgada' && perchaEn(m, donde) !== null;
      agua = -(fuego ? ROPA.fogon : percha ? ROPA.sol : sol) * (e.donde === 'colgada' && (fuego || percha) ? ROPA.colgada : 1) * dt;
    }
    e.agua = Math.max(0, Math.min(100, e.agua + agua));
  }
  const ahora = mojado(m);
  if (ahora === 2 && antes < 2) cartel(m, 'La ropa quedó empapada.');
}
