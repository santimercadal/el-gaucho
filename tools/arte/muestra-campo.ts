/** Lámina ampliada de lo del campo con vida, para mirar los dibujos. Uso: node tools/arte/muestra-campo.ts [salida.png] */
import { writeFileSync } from 'node:fs';
import { Lienzo, SOMBRA, oscurecer } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { MATAS, TONOS, cuadrosVivos } from '../../src/arte/vivo.ts';
import { MUNDO } from './iso/mundo.ts';
import { aPNG } from './png.ts';

const FONDO = P.pasto, AN = 560;
const arboles = ['tala', 'coronilla', 'espinillo', 'ceibo', 'sauce', 'palmera'].flatMap((t) => [0, 1, 2, 3].map((v) => `${t}-${v}`));
const otros = [0, 1, 2, 3, 4, 5].map((v) => `rancho-${v}`).concat('detalle-tinaja', 'detalle-lenia', 'detalle-ropa-0', 'detalle-ropa-1', 'mata-0', 'mata-1');
const vivos = new Map(cuadrosVivos(1));
const piezas: Lienzo[] = [...arboles, ...otros].map((n) => MUNDO.get(n)!().l);
for (const f of MATAS) for (let t = 0; t < (f.startsWith('junco') ? 1 : TONOS.length); t++) piezas.push(vivos.get(`${f}-${t}-0`)!);
for (const f of MATAS) piezas.push(...[-1, 1, 2, 3].map((v) => vivos.get(`${f}-1-${v}`) ?? vivos.get(`${f}-0-${v}`)!));
for (const [n, l] of vivos) if (/^(onda|espuma|humo|polvo|hoja)-/.test(n)) piezas.push(l);
const puestos: [Lienzo, number, number][] = [];
let x = 4, y = 4, alto = 0;
for (const l of piezas) {
  if (x + l.an > AN) { x = 4; y += alto + 4; alto = 0; }
  puestos.push([l, x, y]); x += l.an + 4; alto = Math.max(alto, l.al);
}
const hoja = new Lienzo(AN, y + alto + 4);
hoja.rect(0, 0, hoja.an, hoja.al, FONDO);
for (const [l, px, py] of puestos) for (let j = 0; j < l.al; j++) for (let i = 0; i < l.an; i++) {
  const q = l.leer(i, j);
  if (q) hoja.punto(px + i, py + j, q === SOMBRA ? oscurecer(hoja.leer(px + i, py + j)) : q);
}
writeFileSync(process.argv[2] ?? 'muestra-campo.png', aPNG(hoja.ampliar(3)));
