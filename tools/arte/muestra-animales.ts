/** Hoja de animales para mirar: node tools/arte/muestra-animales.ts salida.png */
import { dibujarAnimal } from '../../src/arte/iso/animales.ts';
import { hoja } from './hoja.ts';
const N = ['vaca-0', 'vaca-1-1', 'vaca-2-2', 'vaca-1m', 'vaca-durham-0', 'vaca-durham-1', 'vaca-durham-2', 'vaca-hereford-0', 'vaca-angus-0', 'vaca-mestiza-durham-0', 'vaca-mestiza-durham-1', 'vaca-mestiza-durham-2', 'vaca-mestiza-hereford-0', 'vaca-mestiza-hereford-2',
  'vaca-mestiza-angus-0', 'vaca-mestiza-angus-2', 'vaca-caida-0', 'vaca-caida-hereford-0', 'ternera-criolla-2', 'ternero-1', 'ternero-atado', 'buey-1', 'oveja-0', 'oveja-1', 'oveja-esquilada-2', 'oveja-maneada', 'perro-quieto', 'perro-1', 'perro-echado', 'perro-ladra', 'perro-ajeno-quieto', 'perro-ajeno-ladra', 'perro-flaco',
  'nandu-0', 'nandu-1', 'venado-0', 'venado-2', 'nandu-caido', 'venado-caido', 'tatu-0', 'tatu-caido', 'mulita-1', 'mulita-caido', 'peludo-0', 'peludo-caido', 'chancho-0', 'chancho-1', 'chancho-caido', 'vibora-quieta', 'vibora-alerta', 'vibora-anda-1', 'vibora-ataca', 'coral-quieta', 'coral-anda-2', 'coral-muerta'];
hoja(N.flatMap((n) => [0, 1, 2, 3, 4, 5, 6, 7].map((r) => dibujarAnimal(n, r))), 24, 64, 56, process.argv[2]!, 2);
