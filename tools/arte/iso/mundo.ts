/** Todo lo que se apoya en el mundo, con el nombre que lleva en el atlas. Lo demás (íconos, naipes, carteles) va plano. */
import type { Lienzo } from '../../../src/arte/lienzo.ts';
import type { Cuadro } from '../../../src/arte/iso/solido.ts';
import { banderaDe } from '../ciudad.ts';
import { dibujarObjeto } from '../objetos.ts';
import { AJUAR } from './ajuar.ts';
import * as C from './campo.ts';
import * as U from './ciudad.ts';

const n = <T>(cuantos: number, nombre: string, hacer: (v: number) => T): [string, () => T][] => Array.from({ length: cuantos }, (_, v) => [`${nombre}-${v}`, () => hacer(v)]);
const MONTE = ['tala', 'coronilla', 'espinillo', 'ceibo', 'sauce'] as const;
const yuyo = (tipo: 'cardo' | 'marcela' | 'guaco'): [string, () => Cuadro][] => n(2, tipo, (v) => C.parado(dibujarObjeto(tipo, v) as Lienzo));

export const MUNDO: ReadonlyMap<string, () => Cuadro> = new Map<string, () => Cuadro>([
  // La ciudad y los pueblos.
  ...n(2, 'matriz', U.matriz_), ...n(2, 'iglesia', U.iglesia), ...n(2, 'capilla', U.capilla), ...n(3, 'cabildo', U.cabildo), ['fuerte-0', U.fuerte], ...n(4, 'casona', U.casona), ...n(2, 'azotea', U.azoteaCasa),
  ...n(2, 'alto', U.alto), ['comedias-0', U.comedias], ...n(2, 'barraca', U.barraca), ...n(2, 'muralla', U.muralla), ['muro-0', U.muroNorteSur], ...n(2, 'porton', U.porton), ...n(2, 'puerta', U.puerta),
  ...n(2, 'garita', U.garita), ...n(2, 'farol', U.farol), ...n(3, 'tendal', U.tendal), ...n(2, 'fardos', U.fardos), ...n(2, 'bote', U.bote), ...n(2, 'barco', U.barco),
  ['lanchon', () => U.bote(0, false, 62, 20)], ['lanchon-remo', () => U.bote(0, true, 62, 20)], ...n(7, 'mastil', (v) => C.mastil(banderaDe(v))),
  ...AJUAR,
  // Casas del campo y lo que se levanta.
  ...n(6, 'rancho', C.rancho), ['detalle-tinaja', C.detalleTinaja], ['detalle-lenia', C.detalleLenia], ...n(2, 'detalle-ropa', C.detalleRopa), ...n(2, 'pulperia', C.pulperia), ...n(2, 'rancho-lata', C.ranchoLata), ['casa-fondo', C.casaFondo], ['casa-frente', C.casaFrente], ['casa-baja', C.casaBaja], ['casa-techo', C.casaTecho],
  ...(['terron', 'piedra'] as const).flatMap((de): [string, () => Cuadro][] => [[`casa-fondo-${de}`, () => C.casaFondo(de)], [`casa-frente-${de}`, () => C.casaFrente(de)], [`casa-baja-${de}`, () => C.casaBaja(de)], [`rancho-obra-3-${de}`, () => C.ranchoObra(3, de)]]),
  ...[1, 2, 3].map((v): [string, () => Cuadro] => [`rancho-obra-${v}`, () => C.ranchoObra(v)]), ['enramada-0', () => C.enramada(false)], ['enramada-abierta', () => C.enramada(true)],
  ...n(3, 'corral', C.corral), ['cerco', () => C.cerco(false)], ['cerco-v', () => C.cerco(true)], ['corral-obra-fondo', C.corralObraFondo], ['corral-obra-frente', C.corralObraFrente],
  ...n(3, 'alambre', (v) => C.alambre('x', v)), ['alambre-2-e', () => C.alambre('x', 2, true)], ...n(4, 'alambreV', (v) => C.alambre('y', v)), ['alambre-cortado', () => C.alambreCortado('x')], ['alambreV-cortado', () => C.alambreCortado('y')],
  ...n(4, 'alambreObra', C.alambreObra), ['rollo-alambre', C.rolloAlambre], ['portera-0', () => C.portera('x', false)], ['portera-abierta', () => C.portera('x', true)], ['porteraV-0', () => C.portera('y', false)], ['porteraV-abierta', () => C.portera('y', true)],
  // Monte y yuyos.
  ...n(2, 'ombu', C.ombu), ...n(4, 'palmera', C.palmera), ...MONTE.flatMap((t): [string, () => Cuadro][] => [...n(4, t, (v) => C.arbol(t, v)), [`caido-${t}`, () => C.caido(t, false)], [`caido-${t}-e`, () => C.caido(t, true)], [`tocon-${t}`, () => C.toconDe(t)]]),
  ...n(2, 'pajonal', C.pajonal), ['pajonal-cortado', C.pajonalCortado], ...n(2, 'junco', C.junco), ...n(2, 'mata', C.mata), ...yuyo('cardo'), ...yuyo('marcela'), ...yuyo('guaco'), ...n(2, 'trigal', (v) => C.trigal(!!v)),
  ...n(4, 'parra', C.parra), ...n(3, 'parral', C.parral), ...n(2, 'roca', C.roca), ...n(2, 'piedra', C.piedra),
  // Trabajo, fuego y agua.
  ...n(3, 'fogon', C.fogon), ['fogon-apagado', () => C.fogon(0, false)], ...n(3, 'fogata', C.fogata), ['brasero-yerra', C.braseroYerra], ...n(2, 'pozo', C.pozo), ...n(2, 'palenque', C.palenque),
  ...n(3, 'estaqueadero', C.estaqueadero), ...n(2, 'estaqueado', C.estaqueado), ...n(2, 'carneada', C.carneada), ['lagar-0', C.lagar], ...n(2, 'barril', C.barril), ['barril-vasos', C.barrilVasos], ...n(2, 'noque', C.noque),
  ...n(2, 'horno', C.horno), ['mesita-0', C.mesita], ['parva', C.parva], ['gavilla', C.gavilla], ['era', C.era], ['balde', C.balde], ['vellon', C.vellon], ['canasto-lleno', C.canastoLleno],
  // Carretas y guerra.
  ...n(2, 'carreta', () => C.carreta('carga', false)), ...n(2, 'carreta', () => C.carreta('carga', true)).map(([k, f]): [string, () => Cuadro] => [`${k}-e`, f]),
  ...n(2, 'carreta-campana', (v) => C.carreta(v ? 'paja' : 'lona', false)), ...n(2, 'carreta-campana', (v) => C.carreta(v ? 'paja' : 'lona', true)).map(([k, f]): [string, () => Cuadro] => [`${k}-e`, f]),
  ['carreta-rota', () => C.carretaRota(false)], ['carreta-rota-e', () => C.carretaRota(true)], ...n(8, 'cruce-carreta', C.cruceCarreta),
  ['canon', () => C.canon(false, false)], ['canon-e', () => C.canon(false, true)], ['canon-fuego', () => C.canon(true, false)], ['canon-fuego-e', () => C.canon(true, true)], ['balas', C.balas],
  ...n(2, 'toldo', C.toldo), ...n(2, 'carpa', C.carpa), ['carpa-jefe', C.carpaJefe], ['toldito', C.toldito], ['pabellon', C.pabellon], ['mesa-campana', C.mesaCampana], ['poste-lanza', C.posteLanza], ['caballada', C.caballada],
  // Lo chico.
  ['cruz', C.cruz], ...n(2, 'osamenta', (v) => C.osamenta(v, false)), ...n(2, 'osamenta-mocha', (v) => C.osamenta(v, true)), ...n(2, 'resto', C.resto), ['resto-ropa', C.restoRopa], ['tapado', C.tapado],
  ...[1, 2, 3, 4].map((v): [string, () => Cuadro] => [`pila-${v}`, () => C.pila(v)]), ['lenos', C.lenos], ...n(3, 'monton', C.monton), ['damajuana-suelo', C.damajuana], ['tierra-removida', C.tierraRemovida], ['cueva', C.cueva], ['planta-obra', C.plantaObra], ['mate-puerta', C.matePuerta], ['caldera', () => C.calderaAlFuego(0)], ...n(3, 'caldera-canta', (v) => C.calderaAlFuego(1, v)), ...n(3, 'caldera-hierve', (v) => C.calderaAlFuego(2, v)),
  ['cuna', C.cuna], ['catre-0', C.catre], ['mesa-0', C.mesa], ['estante-0', C.estante], ['percha-0', C.percha], ...n(2, 'arcon', (v) => C.arcon(!!v)), ['trastos', C.trastos], ['tendal-pobre', C.tendalPobre],
]);
