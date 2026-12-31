/** El epílogo: el alambrado, las vacas mejoradas y la gente que sobra. */
import { ALAMBRE10 } from './etapa10-alambre.ts';
import { ANOS10 } from './etapa10-anos.ts';
import { RAZAS10 } from './etapa10-razas.ts';
import { SUELTOS10 } from './etapa10-sueltos.ts';
import type { Extra } from './extras.ts';

export const ETAPA10: Extra[] = [...ANOS10, ...ALAMBRE10, ...RAZAS10, ...SUELTOS10];
