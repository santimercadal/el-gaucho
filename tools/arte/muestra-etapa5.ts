/** Lámina de los dibujos de la etapa 5 junto a lo que ya estaba: node tools/arte/muestra-etapa5.ts salida.png [parte] [zoom] */
import { writeFileSync } from 'node:fs';
import { dibujarBrazos, dibujarGuri } from '../../src/arte/guri.ts';
import { Lienzo, azar } from '../../src/arte/lienzo.ts';
import { P } from '../../src/arte/paleta.ts';
import { ASPECTO_INICIAL as A, dibujarPersonaje, type Aspecto, type Vista } from '../../src/arte/personaje.ts';
import { ETAPA5, ITEMS5 } from './etapa5.ts';
import { EXTRAS } from './extras.ts';
import { dibujarObjeto } from './objetos.ts';
import { aPNG } from './png.ts';

const [salida, parte = 'todo', z = '6'] = process.argv.slice(2);
if (!salida) throw new Error('Uso: node tools/arte/muestra-etapa5.ts salida.png [cosas|chicos|todo] [zoom]');

const cuadro = (nombre: string): Lienzo => {
  const e = EXTRAS.find((q) => q.nombre === nombre);
  if (!e) throw new Error(`Falta ${nombre}`);
  return e.dibujar();
};
const vecinos = [dibujarObjeto('vaca', 1), dibujarPersonaje(A, 'frente', 0), dibujarObjeto('cardo', 0)];

/** Una tira: los cuadros apoyados en la misma línea. */
const tira = (cosas: Lienzo[]): Lienzo => {
  const l = new Lienzo(cosas.reduce((s, c) => s + c.an + 3, 3), Math.max(...cosas.map((c) => c.al)) + 4);
  let x = 3;
  for (const c of cosas) { l.pegar(c, x, l.al - 2 - c.al); x += c.an + 3; }
  return l;
};
const n = (nombres: string[]) => nombres.map(cuadro);
const tres = (base: string) => [0, 1, 2].map((p) => `${base}-${p}`);

const COSAS: Lienzo[] = [
  tira([...Object.values(ITEMS5).map((f) => f()), cuadro('item-galleta'), cuadro('item-cuero'), cuadro('item-yuyos')]),
  tira([dibujarObjeto('marcela', 0), dibujarObjeto('marcela', 1), dibujarObjeto('guaco', 0), dibujarObjeto('guaco', 1), vecinos[2]!, ...n(['icono-infeccion', 'icono-descompostura', 'icono-pulmonia', 'icono-viruela', 'icono-coral', 'icono-salud', 'icono-empacho', 'icono-almanaque', 'icono-familia', 'icono-bolsa'])]),
  tira(n(['coral-quieta', 'coral-alerta', 'coral-ataca', 'coral-muerta', 'coral-anda-1', 'coral-anda-2', 'vibora-quieta'])),
  tira([vecinos[0]!, ...n([...tres('ternero'), 'ternero-atado']), vecinos[1]!]),
  tira([...n([...tres('oveja'), 'oveja-maneada', ...tres('oveja-esquilada')]), vecinos[1]!]),
  tira([...n(['parva', 'gavilla', 'brasero-yerra']), dibujarObjeto('fogon', 0), ...n(['vellon', 'balde', 'cuna']), vecinos[1]!]),
  (() => {
    const campo = new Lienzo(96, 64);
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const alto = x + y <= 2; campo.pegar(cuadro(alto ? 'trigal-0' : 'trigal-1'), x * 16, y * 16 + (alto ? 0 : 10)); }
    for (let x = 0; x < 3; x++) campo.pegar(cuadro('trigal-1'), x * 16 + 48, 0).pegar(cuadro('trigal-1'), x * 16 + 48, 16);
    for (let x = 0; x < 6; x++) campo.pegar(cuadro('cerco'), x * 16, 42);
    return tira([campo, cuadro('era'), vecinos[1]!]);
  })(),
];

const otro: Aspecto = { ...A, piel: 3, pelo: 1, peinado: 1, prenda: 3, tela: 2, chiripa: 3, diseno: 0 };
const trenza: Aspecto = { ...A, piel: 0, pelo: 3, peinado: 2, prenda: 1, tela: 4, chiripa: 5 };
const rodete: Aspecto = { ...A, piel: 4, pelo: 0, peinado: 3, prenda: 2, tela: 0, guarda: 3, chiripa: 1 };
const VISTAS: Vista[] = ['frente', 'costado', 'espalda'];
const enBrazos = (a: Aspecto): Lienzo => {
  const l = dibujarPersonaje({ ...otro, piel: 1 }, 'frente', 0);
  return l.pegar(dibujarBrazos(a), 5, 17);
};
const CHICOS: Lienzo[] = [
  ...[A, otro, trenza, rodete].map((a) => tira([dibujarPersonaje(a, 'frente', 0), ...VISTAS.flatMap((v) => ([0, 1, 2] as const).map((p) => dibujarGuri(a, v, p, 'guri')))])),
  ...[A, otro, trenza, rodete].map((a) => tira([dibujarPersonaje(a, 'frente', 0), ...VISTAS.flatMap((v) => ([0, 1, 2] as const).map((p) => dibujarGuri(a, v, p, 'grande')))])),
  tira([dibujarBrazos(A), dibujarBrazos(otro), dibujarBrazos(rodete), enBrazos(A), cuadro('cuna').pegar(dibujarBrazos(trenza), 8, 3)]),
];

const tiras = parte === 'chicos' ? CHICOS : parte === 'cosas' ? COSAS : [...COSAS, ...CHICOS];
const an = Math.max(...tiras.map((t) => t.an));
const al = tiras.reduce((s, t) => s + t.al, 0);
// Cada tira sobre pasto y, al lado, sobre fondo oscuro.
const hojas = new Lienzo(an * 2, al);
for (let y = 0; y < al; y++)
  for (let x = 0; x < an * 2; x++) hojas.punto(x, y, x >= an ? P.maderaHonda : azar(x, y, 7) < 0.08 ? P.pastoLuz : azar(x, y, 8) < 0.06 ? P.pastoSombra : P.pasto);
let y = 0;
for (const t of tiras) { hojas.pegar(t, 0, y).pegar(t, an, y); y += t.al; }
writeFileSync(salida, aPNG(hojas.ampliar(Number(z))));
console.log(`${ETAPA5.length + Object.keys(ITEMS5).length} cuadros nuevos; lámina ${hojas.an * Number(z)}×${hojas.al * Number(z)}`);
