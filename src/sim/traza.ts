/**
 * La traza de Montevideo adentro de los muros: calles, plaza, edificios, portones y puerto. Puro dato, en coordenadas del mundo.
 * Las casas miran al sur y la calle corre delante de cada fila. Es un plano apretado, no el catastro. [a verificar: el lugar exacto de cada edificio]
 */
import type { Tipo } from './cosas.ts';
import type { Punto } from './pais.ts';

/** tipo, x, y, variante, espejo, y desde y hasta qué año está. */
export type Plantada = { tipo: Tipo; x: number; y: number; variante?: number; espejo?: boolean; desde?: number; hasta?: number };

/** El eje del muro de tierra. Al este está el campo; al oeste, la ciudad. */
export const MURO_X = 9130;
export const CENTRO_CIUDAD: Punto = { x: 8620, y: 37240 };
const [NORTE, SUR] = [36690, 37850];
/** El patio y los muros de la Ciudadela, que asoma al campo. */
export const enCiudadela = (x: number, y: number): boolean => x >= MURO_X && x < 9440 && y > 37080 && y < 37372;
/** ¿Está adentro de los muros? */
export const enCiudad = (x: number, y: number): boolean => x < MURO_X && x > 7980 && y > NORTE && y < SUR;

/** Pies de cada fila de casas; la calle va de ahí a 52 más abajo. */
export const FILAS = [36850, 36985, 37120, 37255, 37390, 37525, 37660] as const;
/** Calles que corren de norte a sur: su medio. */
export const CALLES = [8416, 8684, 8952] as const;
export const PLAZA = { x0: 8440, y0: 37124, x1: 8928, y1: 37312 } as const;
/** El muelle entra en la bahía: se camina. */
export const MUELLE = { x0: 8592, y0: 36592, x1: 8624, y1: 36736 } as const;
export const enMuelle = (x: number, y: number): boolean => x >= MUELLE.x0 && x < MUELLE.x1 && y >= MUELLE.y0 && y < MUELLE.y1;

/** Los dos portones: el hueco del muro, de y0 a y1. */
export type IdPorton = 'sanPedro' | 'sanJuan';
export const PORTONES: readonly { id: IdPorton; nombre: string; y0: number; y1: number }[] = [
  { id: 'sanPedro', nombre: 'Portón de San Pedro', y0: 36976, y1: 37048 }, { id: 'sanJuan', nombre: 'Portón de San Juan', y0: 37381, y1: 37453 },
];
export const portonEn = (x: number, y: number, d = 0): IdPorton | null => (Math.abs(x - MURO_X) > 14 + d ? null : PORTONES.find((p) => y > p.y0 - d && y < p.y1 + d)?.id ?? null);
/** Entre la punta del muro y el agua, al sur, quedan las peñas: por ahí se cuela el que se anima. */
export const PENAS = { x: MURO_X, y0: 37764, y1: SUR } as const;

const l: Plantada[] = [];
const pon = (tipo: Tipo, x: number, y: number, variante = 0, mas: Omit<Plantada, 'tipo' | 'x' | 'y' | 'variante'> = {}): void => { l.push({ tipo, x, y, variante, ...mas }); };

// ---------- El muro, de la bahía a las peñas, y la Ciudadela en el medio ----------
const PASO_MURO = 32;
/** En agosto de 1829 se mandó tirar la muralla. La Ciudadela quedó en pie, de mercado, hasta 1877. */
const CAE = { hasta: 1829 } as const;
const CIUDADELA = { hasta: 1877 } as const;
for (let y = 36704; y <= 36976; y += PASO_MURO) pon('muro', MURO_X, Math.min(y, 36976), 0, CAE);
pon('muro', MURO_X, 36976, 0, CAE);
for (let y = 37048 + PASO_MURO; y < 37381; y += PASO_MURO) pon('muro', MURO_X, y, 0, y > 37140 && y < 37345 ? CIUDADELA : CAE);
pon('muro', MURO_X, 37381, 0, CAE);
for (let y = 37453 + PASO_MURO; y <= 37764; y += PASO_MURO) pon('muro', MURO_X, y, 0, CAE);
pon('muro', MURO_X, 37764, 0, CAE);
for (const p of PORTONES) {
  pon('puerta', MURO_X, p.y1, 0, CAE);
  pon('garita', MURO_X + 38, p.y0 - 8, 0, CAE);
  pon('garita', MURO_X + 38, p.y1 + 26, 0, { espejo: true, ...CAE });
}
for (const x of [9178, 9242, 9306, 9370]) { pon('muralla', x, 37146, 0, CIUDADELA); if (x !== 9306) pon('muralla', x, 37340, 1, CIUDADELA); }
for (let y = 37178; y <= 37338; y += PASO_MURO) pon('muro', 9414, y, 0, CIUDADELA);
pon('muro', 9414, 37338, 0, CIUDADELA);
pon('muralla', 9306, 37340, 0, CIUDADELA);
pon('azotea', 9240, 37252, 0, CIUDADELA);
pon('mastil', 9350, 37262, 0);

// ---------- Casas ----------
const casas = (fila: number, cuales: [number, 'casona' | 'alto' | 'azotea' | 'rancho', number, boolean?][]): void => { for (const [x, tipo, v, espejo] of cuales) pon(tipo, x, FILAS[fila]!, v, espejo ? { espejo } : {}); };
// Fila del puerto: barracas y la aduana.
pon('barraca', 8248, FILAS[0], 0);
pon('barraca', 8514, FILAS[0], 1);
pon('pulperia', 8790, FILAS[0], 0);
casas(0, [[9030, 'casona', 0]]);
pon('fardos', 8344, 36846, 1);
pon('fardos', 8382, 36838, 0);
pon('carreta', 8632, 36844, 0);
pon('capilla', 8222, FILAS[1], 1);
casas(1, [[8338, 'alto', 0], [8762, 'alto', 1], [8874, 'casona', 2], [9030, 'casona', 1]]);
// Atrás de la Matriz vieja hay dos casas; la obra de la nueva se las lleva, y queda la huerta del cura.
pon('casona', 8494, FILAS[1], 3, { hasta: 1804 });
pon('azotea', 8606, FILAS[1], 0, { hasta: 1804, espejo: true });
for (const [x, dy] of [[8466, 52], [8610, 52], [8646, 52], [8466, 26], [8610, 26], [8646, 26]] as const) pon('parra', x, FILAS[1] - dy, 0, { desde: 1804 });
pon('tala', 8536, FILAS[1] - 48, 1, { desde: 1804 });
pon('casona', 8226, FILAS[2], 0);
casas(2, [[8338, 'casona', 3], [9030, 'azotea', 1]]);
pon('matriz', 8530, FILAS[2], 0, { hasta: 1804 });
pon('matriz', 8530, FILAS[2], 1, { desde: 1804 });
pon('cabildo', 8812, FILAS[2], 0, { hasta: 1804 });
pon('cabildo', 8812, FILAS[2], 1, { desde: 1804, hasta: 1812 });
pon('cabildo', 8812, FILAS[2], 2, { desde: 1812 });
pon('fuerte', 8282, FILAS[3], 0);
casas(3, [[9030, 'alto', 1]]);
pon('comedias', 8232, FILAS[4], 0);
casas(4, [[8348, 'casona', 2], [8494, 'alto', 1], [8606, 'casona', 1], [8762, 'casona', 0], [8874, 'alto', 0], [9030, 'casona', 3]]);
casas(5, [[8240, 'azotea', 1], [8352, 'casona', 0], [8494, 'casona', 2], [8606, 'azotea', 0], [8762, 'casona', 1], [8874, 'casona', 3], [9030, 'azotea', 1]]);
casas(6, [[8300, 'rancho', 0], [8500, 'rancho', 1], [8604, 'azotea', 1], [8770, 'rancho', 0, true], [8880, 'rancho', 1, true], [9026, 'rancho', 0]]);

// ---------- La plaza, el mercado y el puerto ----------
pon('pozo', 8684, 37222);
for (const [x, y, v] of [[8478, 37188, 0], [8546, 37196, 1], [8820, 37192, 2], [8890, 37200, 0]] as const) pon('tendal', x, y, v);
pon('carreta', 8502, 37262);
pon('palenque', 8880, 37290);
pon('mesita', 8876, 36884);
for (const [x, y, v] of [[8456, 36758, 0], [8528, 36766, 1], [8700, 36756, 0], [8196, 36762, 1], [8880, 36770, 1]] as const) pon('fardos', x, y, v);
for (const [x, y] of [[8668, 36752], [8678, 36758], [8744, 36862], [8734, 36868]] as const) pon('barril', x, y);
pon('mastil', 8384, 37262);
pon('barco', 8420, 36560, 0);
pon('barco', 8830, 36520, 1, { espejo: true });
pon('bote', 8668, 36664, 0);
pon('bote', 8552, 36640, 1);
pon('fogon', 8690, 37722);
pon('ombu', 8112, 37330, 0);
pon('horno', 8118, 37440, 0);
pon('corral', 8096, 37040, 0);
pon('corral', 8112, 37040, 1);
pon('corral', 8128, 37040, 0);

// ---------- Faroles en las esquinas ----------
for (const f of [0, 1, 3, 4, 5]) for (const x of CALLES) if (f !== 3 || x !== 8684) pon('farol', x + (x === 8952 ? 14 : -14), FILAS[f as 0]! + (f === 3 ? 62 : 10));
pon('farol', 8700, 37130);

export const TRAZA: readonly Plantada[] = l;
/** Por dónde anda el farolero, en orden de encendido. */
export const FAROLES: readonly Punto[] = l.filter((p) => p.tipo === 'farol').map((p) => ({ x: p.x, y: p.y }));

/** Dónde se para cada uno, y dónde queda cada cosa. */
export const LUGARES_CIUDAD = {
  cabildo: { x: 8812, y: 37136 }, matriz: { x: 8530, y: 37136 }, fuerte: { x: 8282, y: 37270 }, comedias: { x: 8234, y: 37404 }, barraca: { x: 8514, y: 36866 }, aduana: { x: 8248, y: 36866 },
  puerto: { x: 8610, y: 36750 }, cuarto: { x: 8762, y: 37002 }, escribania: { x: 8606, y: 37404 }, tienda: { x: 8874, y: 37002 }, casaEnVenta: { x: 8762, y: 37540 }, recinto: { x: 8690, y: 37744 },
  calabozo: { x: 8772, y: 37134 }, plaza: { x: 8684, y: 37260 },
} as const satisfies Record<string, Punto>;
export type LugarCiudad = keyof typeof LUGARES_CIUDAD;

// ---------- La gente que vive de este lado ----------
/** Con nombre y origen puestos: son siempre los mismos. El número de cada uno es su lugar en la lista y no se cambia nunca. */
export const CIUDADANOS = [
  { oficio: 'alcalde', nombre: 'Don Melchor Ibarra', origen: 'criollo', x: 8812, y: 37142 },
  { oficio: 'escribano', nombre: 'Don Fulgencio Rey', origen: 'canario', x: 8606, y: 37408 },
  { oficio: 'letrado', nombre: 'Doctor Olivencia', origen: 'criollo', x: 8700, y: 37164 },
  { oficio: 'barraquero', nombre: 'Don Jaume Puig', origen: 'canario', x: 8514, y: 36868 },
  { oficio: 'patrona', nombre: 'Doña Encarnación', origen: 'criollo', x: 8762, y: 37004, mujer: true },
  { oficio: 'capataz', nombre: 'Antonio Viana', origen: 'africano', x: 8604, y: 36762 },
  { oficio: 'aguatero', nombre: 'Tomás Benguela', origen: 'africano', x: 8652, y: 37236 },
  { oficio: 'lavandera', nombre: 'Jacinta Maciel', origen: 'africano', x: 8420, y: 37716, mujer: true },
  { oficio: 'marinero', nombre: 'Tom Reilly', origen: 'portugues', x: 8650, y: 36774 },
  { oficio: 'comica', nombre: 'Josefa Luna', origen: 'criollo', x: 8234, y: 37410, mujer: true },
  { oficio: 'tendera', nombre: 'Doña Rita Ferrer', origen: 'canario', x: 8874, y: 37004, mujer: true },
  { oficio: 'farolero', nombre: 'Casimiro Paz', origen: 'guarani', x: 8716, y: 37146 },
  { oficio: 'pulpero', nombre: 'Genaro Costa', origen: 'portugues', x: 8790, y: 36862 },
  { oficio: 'cura', nombre: 'Fray Ambrosio', origen: 'criollo', x: 8530, y: 37146 },
  { oficio: 'oficial', nombre: 'Teniente Peralta', origen: 'criollo', x: 8300, y: 37274 },
  { oficio: 'soldado', nombre: 'Benito Rocha', origen: 'criollo', x: 8880, y: 37140 },
  { oficio: 'vecina', nombre: 'Petrona la pastelera', origen: 'africano', x: 8590, y: 37216, mujer: true },
  { oficio: 'vecino', nombre: 'Nicasio el changador', origen: 'criollo', x: 8470, y: 36790 },
] as const;
