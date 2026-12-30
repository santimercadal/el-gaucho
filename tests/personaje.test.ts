import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { GENTE } from '../src/arte/gente.ts';
import type { Lienzo } from '../src/arte/lienzo.ts';
import { MOJADO, P, PELOS, PIELES, TELAS } from '../src/arte/paleta.ts';
import { ACOSTADO_AL, ACOSTADO_AN, ACOSTADO_APOYO, ASPECTO_INICIAL, CUADRO_AL, CUADRO_AN, LIMITES, PIES, VISTAS, dibujarPersonaje, hojaPersonaje, type Aspecto, type Figura } from '../src/arte/personaje.ts';

function variantes(): Aspecto[] {
  const campos = Object.keys(LIMITES) as (keyof Aspecto)[];
  const r: Aspecto[] = [];
  // Cada opción de cada campo, sobre cada prenda.
  for (let prenda = 0; prenda < LIMITES.prenda; prenda++)
    for (const campo of campos) for (let v = 0; v < LIMITES[campo]; v++) r.push({ ...ASPECTO_INICIAL, prenda, [campo]: v });
  // Y todas las combinaciones de lo que cambia la silueta.
  for (let peinado = 0; peinado < LIMITES.peinado; peinado++)
    for (let barba = 0; barba < LIMITES.barba; barba++)
      for (let sombrero = 0; sombrero < LIMITES.sombrero; sombrero++)
        for (let prenda = 0; prenda < LIMITES.prenda; prenda++) r.push({ ...ASPECTO_INICIAL, peinado, barba, sombrero, prenda });
  return r;
}
const alfa = (l: Lienzo, x: number, y: number): number => l.leer(x, y) >>> 24;

test('personaje: alfa pleno o nada, sin tocar bordes y simétrico de frente y espalda', () => {
  for (const a of variantes())
    for (const vista of VISTAS)
      for (const paso of [0, 1, 2] as const) {
        const l = dibujarPersonaje(a, vista, paso);
        const donde = `${vista} paso ${paso} ${JSON.stringify(a)}`;
        for (let y = 0; y < CUADRO_AL; y++) {
          assert.equal(alfa(l, 0, y) | alfa(l, CUADRO_AN - 1, y), 0, `toca el costado: ${donde}`);
          for (let x = 0; x < CUADRO_AN; x++) {
            assert.ok(alfa(l, x, y) === 0 || alfa(l, x, y) === 255, `alfa parcial: ${donde}`);
            if (paso === 0 && vista !== 'costado') assert.equal(alfa(l, x, y), alfa(l, CUADRO_AN - 1 - x, y), `asimetría en ${x},${y}: ${donde}`);
          }
        }
        for (let x = 0; x < CUADRO_AN; x++) assert.equal(alfa(l, x, 0), 0, `toca arriba: ${donde}`);
      }
});

// Huella de 3000 aspectos, calculada antes de sumar la figura: sin figura no puede cambiar ni un píxel.
test('personaje: sin figura es idéntico al de antes', () => {
  const VIEJOS = { piel: 5, peinado: 3, pelo: 5, barba: 3, sombrero: 4, colorSombrero: 7, prenda: 3, diseno: 6, tela: 7, guarda: 7, panuelo: 7, chiripa: 7 };
  const h = createHash('sha256');
  let semilla = 1797;
  const al = (n: number): number => { semilla = (Math.imul(semilla, 1664525) + 1013904223) >>> 0; return Math.floor((semilla / 4294967296) * n); };
  for (let i = 0; i < 3000; i++) {
    const a = { ...ASPECTO_INICIAL };
    for (const [k, n] of Object.entries(VIEJOS)) a[k as keyof Aspecto] = al(n);
    for (const v of ['frente', 'costado', 'espalda'] as const) for (const p of [0, 1, 2] as const) h.update(new Uint8Array(dibujarPersonaje(a, v, p).px.buffer));
  }
  assert.equal(h.digest('hex'), '07cf444780fc092b254d53aa1bf951a3719966ab2f49d39553b3a17357521a21');
});

const PUESTA = { sombrero: true, torso: true, panuelo: true, chiripa: true, botas: true };
const figura = (f: Partial<Figura> = {}): Figura => ({ puesta: PUESTA, mojado: 0, postura: 'parado', arma: 'nada', ...f });
const PRENDAS_SUELTAS = Object.keys(PUESTA) as (keyof typeof PUESTA)[];
const DESVESTIDO = Object.fromEntries(PRENDAS_SUELTAS.map((k) => [k, false])) as typeof PUESTA;
const PALETA = new Set<number>([0, ...Object.values(P), ...[...PIELES, ...PELOS, ...TELAS].flatMap((q) => [q.base, q.sombra, q.luz]), ...MOJADO.flatMap((m) => [...m.values()])]);
/** Gente y un aspecto por cada opción de cada campo. */
const MUESTRA: Aspecto[] = [
  ...Object.values(GENTE),
  ...(Object.keys(LIMITES) as (keyof Aspecto)[]).flatMap((k) => Array.from({ length: LIMITES[k] }, (_, v) => ({ ...ASPECTO_INICIAL, [k]: v }))),
];
const filasLlenas = (l: Lienzo): number[] => [...Array(l.al).keys()].filter((y) => [...Array(l.an).keys()].some((x) => alfa(l, x, y)));
const iguales = (a: Lienzo, b: Lienzo): boolean => a.an === b.an && a.px.every((q, i) => q === b.px[i]);

test('personaje: toda figura entra en su cuadro, apoya en la misma fila y usa solo la paleta', () => {
  const figuras: Figura[] = [];
  for (const puesta of [PUESTA, DESVESTIDO, ...PRENDAS_SUELTAS.map((k) => ({ ...PUESTA, [k]: false }))])
    for (const postura of ['parado', 'agachado', 'acostado'] as const)
      for (const arma of ['nada', 'facon', 'trabuco', 'hachaAlta', 'hachaBaja'] as const) figuras.push(figura({ puesta, postura, arma, mojado: arma === 'nada' ? 0 : arma === 'facon' ? 1 : 2 }));
  for (const a of MUESTRA)
    for (const f of figuras)
      for (const vista of VISTAS)
        for (const paso of [0, 1, 2] as const) {
          const l = dibujarPersonaje(a, vista, paso, f);
          const donde = () => `${vista} paso ${paso} ${JSON.stringify(f)} ${JSON.stringify(a)}`;
          const acostado = f.postura === 'acostado';
          assert.deepEqual([l.an, l.al], acostado ? [ACOSTADO_AN, ACOSTADO_AL] : [CUADRO_AN, CUADRO_AL]);
          for (let i = 0; i < l.px.length; i++) if (!PALETA.has(l.px[i]!)) assert.fail(`color ajeno: ${donde()}`);
          for (let y = 0; y < l.al; y++) if (alfa(l, 0, y) | alfa(l, l.an - 1, y)) assert.fail(`toca el costado: ${donde()}`);
          const filas = filasLlenas(l);
          if (!(filas[0]! > 0 && filas.at(-1)! < l.al - 1)) assert.fail(`toca arriba o abajo: ${donde()}`);
          if (filas.at(-1) !== (acostado ? ACOSTADO_APOYO : PIES) - 1) assert.fail(`no apoya: ${filas.at(-1)} ${donde()}`);
        }
});

test('personaje: cada cambio de figura se ve', () => {
  // En camisa y lampiño: la barba tapa el pañuelo y el poncho tapa el chiripá.
  const a = { ...ASPECTO_INICIAL, barba: 0, prenda: 1 };
  for (const vista of VISTAS) {
    const normal = dibujarPersonaje(a, vista, 0);
    assert.ok(iguales(dibujarPersonaje(a, vista, 0, figura()), normal));
    for (const k of PRENDAS_SUELTAS) assert.ok(!iguales(dibujarPersonaje(a, vista, 0, figura({ puesta: { ...PUESTA, [k]: false } })), normal), `${k} ${vista}`);
    const [humedo, empapado] = [1, 2].map((m) => dibujarPersonaje(a, vista, 0, figura({ mojado: m as 1 | 2 })));
    assert.ok(!iguales(humedo!, normal) && !iguales(empapado!, humedo!));
    for (const arma of ['facon', 'trabuco', 'hachaAlta', 'hachaBaja'] as const) assert.ok(!iguales(dibujarPersonaje(a, vista, 0, figura({ arma })), normal), `${arma} ${vista}`);
    const agachado = dibujarPersonaje(a, vista, 0, figura({ postura: 'agachado' }));
    assert.ok(filasLlenas(agachado)[0]! >= filasLlenas(normal)[0]! + 4, 'agachado es más bajo');
  }
});

test('personaje: acostado se distingue qué tiene puesto', () => {
  const a = { ...ASPECTO_INICIAL, barba: 0 };
  const echado = (prenda: number, puesta = PUESTA): Lienzo => dibujarPersonaje({ ...a, prenda }, 'frente', 0, figura({ postura: 'acostado', puesta }));
  assert.equal(new Set([0, 1, 2, 3].map((p) => echado(p).px.join())).size, 4);
  for (const k of PRENDAS_SUELTAS.filter((q) => q !== 'sombrero')) assert.ok(!iguales(echado(1, { ...PUESTA, [k]: false }), echado(1)), k);
});

test('personaje: sin nada puesto queda la ropa de abajo, blanca', () => {
  for (let prenda = 0; prenda < LIMITES.prenda; prenda++)
    for (const vista of VISTAS) {
      const l = dibujarPersonaje({ ...ASPECTO_INICIAL, prenda, barba: 0 }, vista, 0, figura({ puesta: DESVESTIDO }));
      for (const y of [23, 24]) assert.ok([...Array(CUADRO_AN).keys()].some((x) => l.leer(x, y) === P.hueso || l.leer(x, y) === P.calSombra), `prenda ${prenda} ${vista} fila ${y}`);
    }
});

test('personaje: la hoja sale del tamaño de sus cuadros', () => {
  assert.deepEqual([hojaPersonaje(ASPECTO_INICIAL).an, hojaPersonaje(ASPECTO_INICIAL).al], [72, 96]);
  const h = hojaPersonaje(ASPECTO_INICIAL, figura({ postura: 'acostado' }));
  assert.deepEqual([h.an, h.al], [96, 72]);
});

test('gente: aspectos válidos y todos distintos', () => {
  for (const [quien, a] of Object.entries(GENTE))
    for (const k of Object.keys(LIMITES) as (keyof Aspecto)[]) assert.ok(Number.isInteger(a[k]) && a[k] >= 0 && a[k] < LIMITES[k], `${quien} ${k}`);
  for (const vista of VISTAS) assert.equal(new Set(Object.values(GENTE).map((a) => dibujarPersonaje(a, vista, 0).px.join())).size, Object.keys(GENTE).length);
});
