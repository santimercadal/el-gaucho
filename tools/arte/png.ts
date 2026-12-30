import { deflateSync } from 'node:zlib';
import type { Lienzo } from '../../src/arte/lienzo.ts';

const tabla = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc = (b: Uint8Array): number => {
  let r = 0xffffffff;
  for (const x of b) r = tabla[(r ^ x) & 255]! ^ (r >>> 8);
  return (r ^ 0xffffffff) >>> 0;
};
function trozo(tipo: string, datos: Uint8Array): Buffer {
  const cuerpo = Buffer.concat([Buffer.from(tipo, 'latin1'), datos]);
  const r = Buffer.alloc(cuerpo.length + 8);
  r.writeUInt32BE(datos.length, 0);
  cuerpo.copy(r, 4);
  r.writeUInt32BE(crc(cuerpo), cuerpo.length + 4);
  return r;
}
/** PNG con paleta: pesa una fracción de uno a todo color y no pierde nada. */
export function aPNG(l: Lienzo): Buffer {
  const indices = new Map<number, number>();
  for (const q of l.px) if (!indices.has(q)) indices.set(q, 0);
  const colores = [...indices.keys()].sort((a, b) => (a >>> 24) - (b >>> 24)); // transparentes primero: tRNS corto
  if (colores.length > 256) throw new Error(`Demasiados colores: ${colores.length}`);
  colores.forEach((q, i) => indices.set(q, i));
  const bits = colores.length <= 16 ? 4 : 8;
  const ancho = Math.ceil((l.an * bits) / 8);
  const crudo = Buffer.alloc((ancho + 1) * l.al);
  for (let y = 0; y < l.al; y++)
    for (let x = 0; x < l.an; x++) {
      const i = indices.get(l.px[y * l.an + x]!)!;
      const o = y * (ancho + 1) + 1;
      if (bits === 8) crudo[o + x] = i;
      else crudo[o + (x >> 1)]! |= x & 1 ? i : i << 4;
    }
  const cab = Buffer.alloc(13);
  cab.writeUInt32BE(l.an, 0);
  cab.writeUInt32BE(l.al, 4);
  cab[8] = bits;
  cab[9] = 3;
  const plte = Buffer.from(colores.flatMap((q) => [(q >>> 16) & 255, (q >>> 8) & 255, q & 255]));
  const trns = Buffer.from(colores.filter((q) => q >>> 24 < 255).map((q) => q >>> 24));
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', cab), trozo('PLTE', plte),
    ...(trns.length ? [trozo('tRNS', trns)] : []), trozo('IDAT', deflateSync(crudo, { level: 9 })), trozo('IEND', Buffer.alloc(0)),
  ]);
}
