/** Las cuentas de las barras y de la plata de la pantalla: cuándo se achican, cuándo avisan y a quién se debe. Sin Phaser. */
import { apuro, debeEnTotal } from '../sim/deudas.ts';
import { nombreCon } from '../sim/parroquia.ts';
import type { Mundo } from '../sim/tipos.ts';

// ───────── Las barras ─────────

/** llena: chiquita. media: entera. baja: avisa con forma y latido. */
export type Estado = 'llena' | 'media' | 'baja';
/** Desde acá se da por llena, y no se vuelve a abrir hasta bajar un poco: así no tiembla en el borde. */
export const LLENA = 90;
export const YA_NO_LLENA = 87;

export function estadoDe(v: number, aviso: number, antes: Estado = 'media'): Estado {
  if (v < aviso) return 'baja';
  return v >= (antes === 'llena' ? YA_NO_LLENA : LLENA) ? 'llena' : 'media';
}
export const LARGO: Record<Estado, number> = { llena: 14, media: 42, baja: 44 };

/** Píxeles de relleno de una barra de `an` de largo: con algo de sobra, al menos uno. */
export const relleno = (v: number, an: number): number => Math.max(v > 0 ? 1 : 0, Math.min(an, Math.round((an * v) / 100)));

/** El largo crece o se achica de a píxeles enteros, cerca de 2 por cuadro. */
export function acercar(an: number, meta: number, ms: number): number {
  const paso = Math.max(1, Math.round(ms / 8));
  return an < meta ? Math.min(meta, an + paso) : Math.max(meta, an - paso);
}

/** Dos golpes seguidos por segundo, como el corazón. Con menos movimiento queda en el golpe: cambia de forma y no late. */
export function latido(t: number, quieto: boolean): boolean {
  if (quieto) return true;
  const q = t % 1000;
  return q < 140 || (q >= 240 && q < 380);
}

/** Lo que se pierde o se gana de golpe. de: desde dónde venía; queda: ms que sigue a la vista. */
export type Golpe = { antes: number; de: number; queda: number };
export const DURA_GOLPE = 700;
/** Menos que esto en un cuadro es el desgaste de siempre. */
export const SALTO = 2.5;
export const golpeNuevo = (v: number): Golpe => ({ antes: v, de: v, queda: 0 });
export function seguirGolpe(g: Golpe, v: number, ms: number): Golpe {
  const salto = v - g.antes;
  const queda = Math.max(0, g.queda - ms);
  if (Math.abs(salto) < SALTO) return { antes: v, de: queda ? g.de : v, queda };
  // Dos golpes seguidos se suman, si van para el mismo lado.
  const sigue = queda > 0 && Math.sign(g.antes - g.de) === Math.sign(salto);
  return { antes: v, de: sigue ? g.de : g.antes, queda: DURA_GOLPE };
}

/** El aire propio aparece al usarlo o cuando falta, y se queda un momento después de llenarse. */
export const AIRE_QUEDA = 1200;
export function aireALaVista(aire: number, corre: boolean, queda: number, ms: number): { ve: boolean; queda: number } {
  if (corre || aire < 99) return { ve: true, queda: AIRE_QUEDA };
  const q = Math.max(0, queda - ms);
  return { ve: q > 0, queda: q };
}

// ───────── La plata ─────────

/** Cuál de los montones se dibuja: nada, unos reales, un peso fuerte, varios, una onza, muchas onzas. En reales. */
export function monton(plata: number): 0 | 1 | 2 | 3 | 4 | 5 {
  if (plata <= 0) return 0;
  return plata < 8 ? 1 : plata < 32 ? 2 : plata < 128 ? 3 : plata < 512 ? 4 : 5;
}

export type Acreedores = {
  total: number; cuantos: number;
  /** El que más apura. */ con: string; nombre: string;
  /** 0: al día. 1: atrasada. 2: te buscan. */ apuro: 0 | 1 | 2;
};
/**
 * A quién se debe: el total y, si son varios, el que más apura. Primero el que ya está cobrando, después el más
 * atrasado, el de juego y el más viejo.
 */
export function acreedores(m: Mundo): Acreedores | null {
  const viene = m.cobrador && m.cobrador.estado !== 'seVa' ? m.cobrador.con : '';
  const peso = (d: Mundo['deudas'][number]): number => (d.con === viene ? 3 : apuro(m, d));
  const orden = [...m.deudas].sort((a, b) => peso(b) - peso(a)
    || Number(b.clase === 'juego') - Number(a.clase === 'juego') || a.desde - b.desde || b.cuanto - a.cuanto);
  const d = orden[0];
  if (!d) return null;
  return { total: debeEnTotal(m), cuantos: orden.length, con: d.con, nombre: nombreCon(d.con), apuro: Math.min(2, peso(d)) as 0 | 1 | 2 };
}

/** Un nombre que entre en `an`: si es largo se le saca lo de atrás, sin dejar solo un «Don» o una «Ña». */
export function nombreCorto(nombre: string, an: number, medir: (s: string) => number): string {
  let palabras = nombre.split(' ');
  const minimo = /^(Don|Doña|Ña|El|La)$/.test(palabras[0]!) ? 2 : 1;
  while (palabras.length > minimo && medir(palabras.join(' ')) > an) palabras = palabras.slice(0, -1);
  return palabras.join(' ');
}
