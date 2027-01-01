import { Lienzo, c } from '../../src/arte/lienzo.ts';
// Letra de 5×7 por columnas (bit 0 = arriba), espacio a ~. Se recorta para que sea proporcional.
const D = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43 007F414141 0204081020 004141417F 0402010204 4040404040 0003070800 2054547840 7F28444438 3844444428 384444287F 3854545418 00087E0902 18A4A49C78 7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 7C04780478 7C08040478 3844444438 FC18242418 18242418FC 7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C 4428102844 4C9090907C 4464544C44 0008364100 0000770000 0041360800 0201020402'.split(' ');
type Glifo = { cod: number; col: number[]; arriba: number[] };
export const ALTO = 12; // 2 filas de tilde + 1 de aire + 7 + 1 de cola + 1 de aire
/**
 * La letra grande es la misma, dos píxeles más alta: de cada letra se repiten dos filas donde los trazos son derechos.
 * El ancho no cambia, así nada se corre. Fila de la grande → fila de la chica.
 */
const ALTA_MAYUSCULA = [0, 1, 2, 3, 4, 4, 5, 6, 7, 8, 8, 9, 10, 11];
const ALTA_MINUSCULA = [0, 1, 2, 3, 4, 5, 6, 6, 7, 8, 8, 9, 10, 11];
export function hacerFuente(grande = false): { hoja: Lienzo; xml: string } {
  const alto = grande ? ALTA_MAYUSCULA.length : ALTO;
  const g: Glifo[] = D.map((h, i) => ({ cod: 32 + i, col: [0, 2, 4, 6, 8].map((k) => parseInt(h.slice(k, k + 2), 16)), arriba: [] }));
  const de = (ch: string): number[] => g[ch.charCodeAt(0) - 32]!.col;
  const suma = (ch: string, base: string, fn: (col: number[], tope: number) => void): void => {
    const mayus = base === base.toUpperCase();
    const col = (base === 'i' ? [0, 0x44, 0x7c, 0x40, 0] : [...de(base)]).map((v) => v << 3);
    fn(col, mayus ? 0 : 2);
    g.push({ cod: ch.charCodeAt(0), col, arriba: [1] });
  };
  const tilde = (col: number[], y: number): void => { col[3]! |= 1 << y; col[2]! |= 2 << y; };
  for (const [a, b] of [['á', 'a'], ['é', 'e'], ['í', 'i'], ['ó', 'o'], ['ú', 'u'], ['Á', 'A'], ['É', 'E'], ['Í', 'I'], ['Ó', 'O'], ['Ú', 'U']] as const) suma(a, b, tilde);
  const virgulilla = (col: number[], y: number): void => { col[0]! |= 2 << y; col[1]! |= 1 << y; col[2]! |= 1 << y; col[2]! |= 2 << y; col[3]! |= 2 << y; col[4]! |= 1 << y; };
  suma('ñ', 'n', (col, y) => virgulilla(col, y));
  suma('Ñ', 'N', (col, y) => virgulilla(col, y - 0));
  // Los nombres portugueses.
  for (const [a, b] of [['ã', 'a'], ['õ', 'o'], ['Ã', 'A'], ['Õ', 'O']] as const) suma(a, b, virgulilla);
  const gorro = (col: number[], y: number): void => { col[1]! |= 2 << y; col[2]! |= 1 << y; col[3]! |= 2 << y; };
  for (const [a, b] of [['â', 'a'], ['ê', 'e'], ['ô', 'o']] as const) suma(a, b, gorro);
  const cola = (col: number[]): void => { col[2]! |= 1 << 10; col[1]! |= 1 << 11; };
  suma('ç', 'c', cola); suma('Ç', 'C', cola);
  const dieresis = (col: number[], y: number): void => { col[1]! |= 1 << y; col[3]! |= 1 << y; };
  suma('ü', 'u', dieresis); suma('Ü', 'U', dieresis);
  const vuelta = (h: number): number => { let r = 0; for (let k = 0; k < 7; k++) if (h & (1 << k)) r |= 1 << (6 - k); return r; };
  g.push({ cod: '¿'.charCodeAt(0), col: [...de('?')].reverse().map(vuelta), arriba: [] }, { cod: '¡'.charCodeAt(0), col: de('!').map(vuelta), arriba: [] });
  g.push({ cod: '·'.charCodeAt(0), col: [0, 0, 0x08, 0, 0], arriba: [] }, { cod: '←'.charCodeAt(0), col: [0x08, 0x1c, 0x3e, 0x7f, 0], arriba: [] }, { cod: '→'.charCodeAt(0), col: [0x7f, 0x3e, 0x1c, 0x08, 0], arriba: [] });
  // La raya larga lleva siete columnas: se distingue del guion.
  for (const [ch, col] of [['—', [8, 8, 8, 8, 8, 8, 8]], ['×', [0x22, 0x14, 0x08, 0x14, 0x22]], ['…', [0x40, 0, 0x40, 0, 0x40]], ['«', [0x08, 0x14, 0, 0x08, 0x14]], ['»', [0x14, 0x08, 0, 0x14, 0x08]]] as const)
    g.push({ cod: ch.charCodeAt(0), col: [...col], arriba: [] });
  const blanco = c(0xffffff);
  const hoja = new Lienzo(128, 128);
  let x = 1;
  let y = 1;
  const filas = g.sort((a, b) => a.cod - b.cod).map((q) => {
    const col = q.arriba.length ? q.col : q.col.map((v) => v << 3);
    let i = 0;
    let f = col.length - 1;
    if (q.cod === 32) f = 1;
    else { while (!col[i]) i++; while (!col[f]) f--; }
    const an = f - i + 1;
    if (x + an + 1 > 128) { x = 1; y += alto + 1; }
    const letra = String.fromCharCode(q.cod);
    const filas = !grande ? null : letra !== letra.toUpperCase() ? ALTA_MINUSCULA : ALTA_MAYUSCULA;
    for (let k = i; k <= f; k++) for (let b = 0; b < alto; b++) if (col[k]! & (1 << (filas ? filas[b]! : b))) hoja.punto(x + k - i, y + b, blanco);
    const s = `<char id="${q.cod}" x="${x}" y="${y}" width="${an}" height="${alto}" xoffset="0" yoffset="${grande ? -1 : 0}" xadvance="${an + 1}" page="0" chnl="15"/>`;
    x += an + 1;
    return s;
  });
  const xml = `<?xml version="1.0"?><font><info face="gaucho" size="${ALTO}"/><common lineHeight="${ALTO}" base="10" scaleW="128" scaleH="128" pages="1"/><pages><page id="0" file="${grande ? 'fuente-grande' : 'fuente'}.png"/></pages><chars count="${filas.length}">${filas.join('')}</chars></font>\n`;
  return { hoja, xml };
}
