/** Lámina de los dibujos de la etapa 6: node tools/arte/muestra-etapa6.ts salida.png [grande|chica|cosas|todo] [zoom] */
import { writeFileSync } from 'node:fs';
import { hojaDeNaipes, type Talle } from '../../src/arte/naipes.ts';
import { Lienzo } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { dibujarPersonaje, ASPECTO_INICIAL } from '../../src/arte/personaje.ts';
import { dibujarNaipe } from '../../src/arte/naipes.ts';
import { ETAPA6 } from './etapa6.ts';
import { dibujarObjeto } from './objetos.ts';
import { aPNG } from './png.ts';

const [salida, parte = 'todo', z = '4'] = process.argv.slice(2);
if (!salida) throw new Error('Uso: node tools/arte/muestra-etapa6.ts salida.png [grande|chica|cosas|todo] [zoom]');

/** La hoja sobre fondo de paño, con aire entre casilleros. */
function separada(talle: Talle, filas?: [number, number]): Lienzo {
  const h = hojaDeNaipes(talle);
  const an = h.an / 10;
  const al = h.al / 5;
  const [de, a] = filas ?? [0, 5];
  const l = new Lienzo(10 * (an + 3) + 3, (a - de) * (al + 3) + 3);
  l.rect(0, 0, l.an, l.al, P.maderaHonda);
  for (let f = de; f < a; f++)
    for (let c = 0; c < 10; c++)
      for (let y = 0; y < al; y++)
        for (let x = 0; x < an; x++) {
          const q = h.leer(c * an + x, f * al + y);
          if (q) l.punto(3 + c * (an + 3) + x, 3 + (f - de) * (al + 3) + y, q);
        }
  return l;
}

const cuadro = (n: string): Lienzo => ETAPA6.find((e) => e.nombre === n)!.dibujar();
const tira = (cosas: Lienzo[], fondo: number): Lienzo => {
  const l = new Lienzo(cosas.reduce((s, c) => s + c.an + 4, 4), Math.max(...cosas.map((c) => c.al)) + 6);
  l.rect(0, 0, l.an, l.al, fondo);
  let x = 4;
  for (const c of cosas) { l.pegar(c, x, l.al - 3 - c.al); x += c.an + 4; }
  return l;
};
const n = (nombres: string[]) => nombres.map(cuadro);

/** Las cosas sueltas, lo del patio junto a un paisano, y la mesa armada. */
function cosas(): Lienzo[] {
  const taba = ['suerte', 'culo', 'costado', 'pinino', 'gira-0', 'gira-1', 'gira-2'].map((k) => `taba-${k}`);
  const mesa = new Lienzo(192, 128);
  for (let y = 0; y < 128; y += 64) for (let x = 0; x < 192; x += 64) mesa.pegar(cuadro('mesa-tablas'), x, y);
  mesa.pegar(cuadro('vaso'), 8, 10).pegar(cuadro('vela'), 164, 8).pegar(cuadro('porotos-5'), 6, 96).pegar(cuadro('poroto'), 38, 104)
    .pegar(cuadro('monedas'), 154, 92).pegar(cuadro('moneda'), 136, 104);
  [0, 16, 29].forEach((c, i) => mesa.pegar(dibujarNaipe(c, 'grande'), 52 + i * 30, 62));
  [8, 23].forEach((c, i) => mesa.pegar(dibujarNaipe(c, 'chica'), 72 + i * 28, 22));
  return [
    tira(n(taba), P.tierra),
    tira(n(taba), P.maderaHonda),
    tira([...n(['vaso', 'vela', 'poroto', 'porotos-5', 'moneda', 'monedas', 'item-cana', 'item-naipes'])], P.maderaSombra),
    tira([...n(['mesita', 'barril-vasos', 'cancha-taba']), dibujarObjeto('barril', 0), dibujarPersonaje(ASPECTO_INICIAL, 'frente', 0)], P.pasto),
    mesa,
  ];
}

const [p, filas] = parte.split(':');
const rango = filas?.split('-').map(Number) as [number, number] | undefined;
const hojas = p === 'grande' || p === 'chica' ? [separada(p, rango)] : p === 'cosas' ? cosas() : [separada('grande'), separada('chica'), ...cosas()];
const todo = new Lienzo(Math.max(...hojas.map((h) => h.an)), hojas.reduce((s, h) => s + h.al, 0));
let y = 0;
for (const h of hojas) { todo.pegar(h, 0, y); y += h.al; }
writeFileSync(salida, aPNG(todo.ampliar(Number(z))));
console.log(`lámina ${todo.an * Number(z)}x${todo.al * Number(z)}`);
