/** Hojas de gente y caballos para mirar: node tools/arte/muestra-iso.ts carpeta */
import { MARCHAS, dibujarCaballoIso, type Montura } from '../../src/arte/iso/caballo.ts';
import { TALLES, dibujarPersonaIso } from '../../src/arte/iso/persona.ts';
import type { Cuadro } from '../../src/arte/iso/solido.ts';
import { ASPECTO_INICIAL as A, COMO_SIEMPRE as F, type Figura } from '../../src/arte/personaje.ts';
import type { Uniforme } from '../../src/sim/tipos-campana.ts';
import { hoja } from './hoja.ts';

const [, , carpeta] = process.argv;
const R = [0, 1, 2, 3, 4, 5, 6, 7];
const ella = { ...A, prenda: 3, tela: 0, chiripa: 3, sombrero: 0, peinado: 2, pelo: 1, barba: 0, piel: 2, panuelo: 1 };
const peon = { ...A, prenda: 1, tela: 0, chiripa: 1, sombrero: 2, colorSombrero: 1, peinado: 1, barba: 1, piel: 3, panuelo: 3 };
const con = (q: Partial<Figura>): Figura => ({ ...F, ...q });
const gente: Cuadro[] = [];
for (const a of [A, ella, peon, { ...peon, sombrero: 3, prenda: 2 }, { ...ella, sombrero: 4 }]) for (const r of R) gente.push(dibujarPersonaIso(a, r, ([0, 1, 2] as const)[r % 3]));
for (const postura of ['agachado', 'acostado'] as const) for (const r of R) gente.push(dibujarPersonaIso(r % 2 ? peon : A, r, 0, con({ postura })));
for (const arma of ['facon', 'trabuco', 'hachaAlta', 'hachaBaja', 'lanza', 'sable', 'fusil', 'caronero', 'arco', 'arcoTenso', 'honda', 'hondaGira', 'bolas', 'bolasGira'] as const) for (const r of R) gente.push(dibujarPersonaIso(r % 2 ? peon : A, r, 0, con({ arma, ...(arma === 'lanza' ? { divisa: 1 } : {}) })));
for (const r of R) gente.push(dibujarPersonaIso(A, r, 0, con({ arma: 'fusil', postura: 'agachado' })));
(['realista', 'ingles', 'porteno', 'libertos', 'blandengue', 'portugues', 'imperio'] as Uniforme[]).forEach((uniforme) => { for (const r of R) gente.push(dibujarPersonaIso(A, r, 0, con({ uniforme, arma: r % 2 ? 'fusil' : 'nada' }))); });
for (const r of R) gente.push(dibujarPersonaIso(A, r, 0, con({ puesta: { sombrero: r % 2 > 0, torso: r % 3 > 0, panuelo: false, chiripa: r < 4, botas: r > 5 }, mojado: ([0, 1, 2] as const)[r % 3]!, bombacha: r > 2 })));
for (const t of ['mozo', 'guri'] as const) for (const r of R) gente.push(dibujarPersonaIso(r % 2 ? { ...ella } : { ...peon, sombrero: 1 }, r, ([0, 1, 2] as const)[r % 3], F, TALLES[t]));
hoja(gente, 16, 56, 56, `${carpeta}/gente.png`, 2);

const c: Cuadro[] = [];
for (const m of MARCHAS) for (const r of R) c.push(dibujarCaballoIso(MARCHAS.indexOf(m), r, m, (['recado', 'pelo', 'cargado'] as Montura[])[MARCHAS.indexOf(m) % 3]!));
for (const r of R) c.push(dibujarCaballoIso(9, r, 'quieto', 'pelo'));
for (const arma of ['nada', 'lanza', 'sable'] as const) for (const r of R) c.push(dibujarCaballoIso(r, r, arma === 'nada' ? 'quieto' : 'galope1', 'recado', { aspecto: r % 2 ? peon : A, figura: con({ arma, enRistre: r > 3 && arma === 'lanza' }), ...(arma === 'nada' && r % 2 ? { ancas: { aspecto: ella, figura: F } } : {}) }));
hoja(c, 16, 88, 76, `${carpeta}/caballos.png`, 2);
