/** Lo que se dice alrededor del alambre. La gente es inventada. */
import type { Aspecto } from '../arte/personaje.ts';
import { azar } from '../arte/lienzo.ts';

const A = (o: Partial<Aspecto>): Aspecto => ({ piel: 1, peinado: 0, pelo: 0, barba: 0, sombrero: 0, colorSombrero: 5, prenda: 1, diseno: 0, tela: 0, guarda: 0, panuelo: 0, chiripa: 5, ...o });
/** El capataz vasco de gorro colorado, y dos peones. Pocas caras: cada una es una textura. */
const JEFES = [A({ piel: 0, pelo: 1, barba: 1, sombrero: 3, colorSombrero: 1, panuelo: 3, chiripa: 3 }), A({ piel: 0, pelo: 4, barba: 2, sombrero: 3, colorSombrero: 6, prenda: 2, guarda: 5, chiripa: 6 })];
const PEONES = [A({ piel: 2, sombrero: 1, tela: 4, panuelo: 1 }), A({ piel: 4, sombrero: 2, colorSombrero: 2, tela: 5, panuelo: 2, chiripa: 6 }), A({ piel: 3, peinado: 1, sombrero: 2, colorSombrero: 1, tela: 3, panuelo: 0 }), A({ piel: 1, barba: 2, sombrero: 1, colorSombrero: 6, tela: 0, panuelo: 4 })];
const cuenta = (id: string): number => [...id].reduce((s, q) => (s * 31 + q.charCodeAt(0)) >>> 0, 7);
export const caras = (id: string): [Aspecto, Aspecto, Aspecto] => { const n = cuenta(id); return [JEFES[n % 2]!, PEONES[n % 4]!, PEONES[(n + 1 + (n >> 4) % 3) % 4]!]; };
export const capataz = (id: string): string => ['Echeverría', 'Iriarte', 'Etchart', 'Goyeneche'][cuenta(id) % 4]!;
export const DE_OBRA = ['«La próxima, más derecho.»', '«Para no ser vasco, no está mal.»', '«Póngase guantes. Las manos no las vende el almacén.»', '«Los postes le van a durar más que usted.»', '«Ahora, para volver a su casa, tiene que abrir la portera.»'];
export const SALUDOS = [
  '«Buenas. Siete reales la cuadra: pozo, poste, tirón y atadura. El que sabe, come; el que no, aprende.»',
  '«Coronilla en la punta, ñandubay en el medio. El alambre viene de Inglaterra y el mal humor lo pongo yo.»',
  '«¿Que esto era campo abierto? Abierto se iba la hacienda. Agarre la pala.»',
  '«Mi hermano tiene tambo y se levanta antes que las vacas. Yo, con el alambre, duermo hasta las cuatro.»',
];
export const saludo = (id: string, dia: number): string => SALUDOS[Math.floor(azar(cuenta(id) % 997, dia, 911) * SALUDOS.length)]!;
