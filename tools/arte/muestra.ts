/** Compone un pedazo cualquiera del mundo para revisar: node tools/arte/muestra.ts salida.png [x y an al zoom] [sin-techo] [anio=1797] */
import { writeFileSync } from 'node:fs';
import { ASPECTO_INICIAL as A, PIES, dibujarPersonaje, type Aspecto, type Vista } from '../../src/arte/personaje.ts';
import { CASAS, MUNDO_AL, MUNDO_AN, TIPOS, TROZO } from '../../src/sim/mapa.ts';
import { anioDelMapa, objetosDeZona } from '../../src/sim/zonas.ts';
import { EXTRAS } from './extras.ts';
import { dibujarObjeto } from './objetos.ts';
import { aPNG } from './png.ts';
import { dibujarSuelo } from '../../src/arte/suelo.ts';

const [salida, ...resto] = process.argv.slice(2);
const sinTecho = resto.includes('sin-techo');
const anio = Number(resto.find((r) => r.startsWith('anio='))?.slice(5) ?? 1797);
const num = resto.filter((r) => r !== 'sin-techo' && !r.startsWith('anio='));
if (!salida) throw new Error('Uso: node tools/arte/muestra.ts salida.png [x y an al zoom]');
const [x = 0, y = 0, an = MUNDO_AN, al = MUNDO_AL, zoom = 1] = num.map(Number);
const l = dibujarSuelo(x, y, an, al, anio);
anioDelMapa(anio);
// Lo parado en las zonas que tocan la ventana, con margen para lo alto que asoma.
const objetos = [];
for (let zy = Math.floor(y / TROZO); zy <= Math.floor((y + al + 140) / TROZO); zy++)
  for (let zx = Math.floor((x - 80) / TROZO); zx <= Math.floor((x + an + 80) / TROZO); zx++) objetos.push(...objetosDeZona(zx, zy));

// Las casas van en capas: el piso debajo de todo; frente y techo se ordenan por el punto de la casa.
const cuadro = (nombre: string) => EXTRAS.find((e) => e.nombre === nombre)!.dibujar();
const capa = (nombre: string, c: { x: number; y: number }) => l.pegar(cuadro(nombre), c.x - 66 - x, c.y - 98 - y);
for (const c of CASAS) capa('casa-fondo', c);

const gente: [number, number, Vista, Aspecto][] = [
  [0.3, 0.8, 'frente', A],
  [0.45, 0.88, 'costado', { ...A, tela: 2, guarda: 5, sombrero: 3, colorSombrero: 1, diseno: 2 }],
  [0.62, 0.74, 'espalda', { ...A, tela: 3, guarda: 0, diseno: 3 }],
  [0.74, 0.9, 'frente', { ...A, prenda: 1, tela: 0, chiripa: 3, sombrero: 0, peinado: 1, pelo: 1, barba: 0, piel: 0, panuelo: 1 }],
];
const cosas = [
  ...objetos.map((o) => ({ y: o.y, dibujar: () => l.pegar(dibujarObjeto(o.tipo, o.variante), Math.round(o.x - TIPOS[o.tipo].an / 2) - x, Math.round(o.y) - (TIPOS[o.tipo].al - 2) - y, o.espejo) })),
  ...CASAS.flatMap((c) => [
    { y: c.arcon.y, dibujar: () => l.pegar(cuadro('arcon-0'), c.arcon.x - 11 - x, c.arcon.y - 18 - y) },
    { y: c.y, dibujar: () => { capa('casa-frente', c); if (!sinTecho) capa('casa-techo', c); } },
  ]),
  ...gente.map(([fx, fy, vista, asp]) => {
    const px = x + Math.round(an * fx);
    const py = y + Math.round(al * fy);
    return { y: py, dibujar: () => l.pegar(dibujarPersonaje(asp, vista, 0), px - 12 - x, py - PIES - y) };
  }),
];
cosas.sort((a, b) => a.y - b.y).forEach((c) => c.dibujar());
writeFileSync(salida, aPNG(zoom > 1 ? l.ampliar(zoom) : l));
