/** Lo que se sabe y lo que eso abre: cinco ramas, veinte destrezas y quién enseña. */
import { cartel } from './avisos.ts';
import { DESTREZA, ENSENA, type Maestro } from './numeros-gente.ts';
import { LAZO, RADIO, RENOMBRE, TRATO } from './numeros.ts';
import { MINUTOS_DIA } from './tiempo.ts';
import type { Mundo, Pedido, QuienVecino, Saber } from './tipos.ts';

export type Rama = 'campo' | 'caballo' | 'pelea' | 'monte' | 'palabra';
export const RAMAS: readonly { id: Rama; nombre: string; saberes: readonly Saber[]; sube: string }[] = [
  { id: 'campo', nombre: 'Campo', saberes: ['campo', 'lazo', 'manos'], sube: 'Sube carneando, cuereando, enlazando y levantando cosas.' },
  { id: 'caballo', nombre: 'Caballo', saberes: ['caballo'], sube: 'Sube andando a caballo y domando.' },
  { id: 'pelea', nombre: 'Pelea', saberes: ['pelea'], sube: 'Sube a las piñas y en los asaltos, ganes o pierdas.' },
  { id: 'monte', nombre: 'Monte', saberes: ['monte'], sube: 'Sube agachado cerca de quien te puede ver, zafando, talando y siguiendo animales.' },
  { id: 'palabra', nombre: 'Palabra', saberes: ['palabra', 'mañas'], sube: 'Sube conversando, convidando, pidiendo plazo, mintiendo y en la mesa.' },
];

const d = <T extends string>(id: T, rama: Rama, saber: Saber, umbral: number, nombre: string, que: string): { id: T; rama: Rama; saber: Saber; umbral: number; nombre: string; que: string } =>
  ({ id, rama, saber, umbral, nombre, que });
export const DESTREZAS = [
  d('lazoFirme', 'campo', 'lazo', 15, 'Lazo firme', 'La franja buena al enlazar es más ancha.'),
  d('cuchilloParejo', 'campo', 'campo', 35, 'Cuchillo parejo', 'El cuero no se arruina aunque cortes la faena.'),
  d('buenasManos', 'campo', 'manos', 55, 'Buenas manos', 'Las obras se levantan en un tercio menos.'),
  d('baqueano', 'campo', 'campo', 75, 'Baqueano', 'Al llegar ves el doble en la carta, y los pasos antes de ir.'),
  d('enPelo', 'caballo', 'caballo', 15, 'En pelo', 'Sin recado el caballo se cansa como con recado.'),
  d('domador', 'caballo', 'caballo', 35, 'Domador', 'Aguantás una sacudida más en la jineteada.'),
  d('buenJinete', 'caballo', 'caballo', 55, 'Buen jinete', 'Tu caballo recupera el aire antes.'),
  d('tropillero', 'caballo', 'caballo', 75, 'Tropillero', 'Tus caballos te siguen de lejos y no se quedan.'),
  d('guardia', 'pelea', 'pelea', 15, 'Guardia', 'A las piñas, lo que te pegan duele menos.'),
  d('ponchoAlBrazo', 'pelea', 'pelea', 35, 'Poncho al brazo', 'En un asalto, con poncho y facón, salís con la mitad de la herida.'),
  d('leerAlOtro', 'pelea', 'pelea', 55, 'Leer al otro', 'Ves venir el golpe de verdad más seguido.'),
  d('respeto', 'pelea', 'pelea', 75, 'Respeto', 'El matrero solo sigue de largo, y a cobrarte no viene nadie solo.'),
  d('pasoCallado', 'monte', 'monte', 15, 'Paso callado', 'Agachado, te ven y te huelen recién de más cerca.'),
  d('leerRastros', 'monte', 'monte', 35, 'Leer rastros', 'La carta anota las tropas y los baguales que andan cerca.'),
  d('hacerseHumo', 'monte', 'monte', 55, 'Hacerse humo', 'Las partidas se cansan antes de correrte.'),
  d('refugio', 'monte', 'monte', 75, 'Refugio', 'Dormir en el monte te repara como una enramada y nadie te encuentra.'),
  d('regatear', 'palabra', 'palabra', 15, 'Regatear', 'Comprás más barato y vendés más caro.'),
  d('caraDePiedra', 'palabra', 'mañas', 35, 'Cara de piedra', 'La mentira se te nota menos, en el truco y fuera.'),
  d('labia', 'palabra', 'palabra', 55, 'Labia', 'Pedir plazo y convencer te sale más seguido.'),
  d('mandar', 'palabra', 'palabra', 75, 'Mandar', 'Entran dos más en tu gente y tardan más en irse.'),
];
export type IdDestreza = (typeof DESTREZAS)[number]['id'];
export type Destreza = (typeof DESTREZAS)[number];

export const puede = (m: Pick<Mundo, 'yo'>, id: IdDestreza): boolean => {
  const q = DESTREZAS.find((x) => x.id === id)!;
  return m.yo.sabe[q.saber] >= q.umbral;
};

// ---------- Aprender ----------
type Sabido = Record<Saber, number>;
export const nivelRama = (sabe: Sabido, rama: Rama): number => Math.max(...RAMAS.find((r) => r.id === rama)!.saberes.map((s) => sabe[s]));
/** Con dos ramas más altas y ya pasadas del tope, a esta le cuesta: no alcanza la vida para todo. */
export function frenada(sabe: Sabido, rama: Rama): boolean {
  const mio = nivelRama(sabe, rama);
  return RAMAS.filter((r) => r.id !== rama && nivelRama(sabe, r.id) > DESTREZA.tope && nivelRama(sabe, r.id) > mio).length >= 2;
}

const redondo = (v: number): number => Math.round(v * 1000) / 1000;
/** Cuanto más se sabe, más cuesta. tope: la regla de las dos ramas, que es de quien juega. */
export function aprende(sabe: Sabido, que: Saber, cuanto: number, tope = false): void {
  const antes = sabe[que];
  let suma = cuanto * (1 - antes / 125);
  if (tope && frenada(sabe, RAMAS.find((r) => r.saberes.includes(que))!.id)) {
    const libre = Math.max(0, Math.min(suma, DESTREZA.tope - antes));
    suma = libre + (suma - libre) * DESTREZA.resto;
  }
  sabe[que] = redondo(Math.min(100, antes + suma));
}

/** Lo que aprende quien juega, con el cartel cuando se le abre algo. */
export function aprendeVos(m: Mundo, que: Saber, cuanto: number): void {
  const antes = m.yo.sabe[que];
  aprende(m.yo.sabe, que, cuanto, true);
  for (const q of DESTREZAS) if (q.saber === que && antes < q.umbral && m.yo.sabe[que] >= q.umbral) cartel(m, `Aprendiste ${q.nombre}. ${q.que}`);
}

// ---------- Lo que se aprende de a poco, mirando el campo ----------
const quietos = new WeakMap<Mundo, number>();
/** Agachado y sin que te vean, cerca de quien podría. */
export function acechar(m: Mundo, dt: number): void {
  let t = (quietos.get(m) ?? 0) + dt;
  if (t >= DESTREZA.cadaAcecho) { t = 0; aprendeVos(m, 'monte', DESTREZA.sube.acecho); }
  quietos.set(m, t);
}
const leidos = new WeakMap<Mundo, Set<number>>();
/** Dar con animales sueltos enseña a leer el campo: una vez por cada grupo. */
export function seguirRastro(m: Mundo, grupo: number): void {
  let s = leidos.get(m);
  if (!s) leidos.set(m, (s = new Set()));
  if (s.has(grupo)) return;
  s.add(grupo);
  aprendeVos(m, 'monte', DESTREZA.sube.rastro);
}

// ---------- Lo que abre cada una ----------
/** La franja del lazo, sin contar el vino. */
export function franjaLazo(m: Pick<Mundo, 'yo'>, base: readonly number[] = [LAZO.desde, LAZO.hasta]): [number, number] {
  const mas = puede(m, 'lazoFirme') ? DESTREZA.lazoFirme : 0;
  return [base[0]! - mas, base[1]! + mas];
}
export const fallasMax = (m: Pick<Mundo, 'yo'>, base: number): number => base + (puede(m, 'domador') ? DESTREZA.domador : 0);
/** Parte de la distancia a la que te perciben. */
export const sigilo = (m: Pick<Mundo, 'yo' | 'jugador'>): number => (m.jugador.agachado && puede(m, 'pasoCallado') ? DESTREZA.pasoCallado : 1);
/** Lo que se suma a las chances de convencer. */
export const labia = (m: Pick<Mundo, 'yo'>): number => (puede(m, 'labia') ? DESTREZA.labia : 0);
/** Por cuánto se multiplica lo que pagás y lo que cobrás. */
export const regateo = (m: Pick<Mundo, 'yo'>): { paga: number; cobra: number } =>
  puede(m, 'regatear') ? { paga: 1 - DESTREZA.regatear, cobra: 1 + DESTREZA.regatear } : { paga: 1, cobra: 1 };

// ---------- Quien sabe, enseña ----------
export type Ensena = Maestro & { amigo: boolean };
/** Quién está al alcance y qué enseña. */
export function maestroDe(m: Mundo, quien: string): Ensena | null {
  const cerca = (p: { x: number; y: number }): boolean => Math.hypot(p.x - m.jugador.pos.x, p.y - m.jugador.pos.y) <= RADIO.trato;
  const v = m.vecinos.find((q) => q.quien === quien);
  if (v) return v.presente && cerca(v.pos) ? { ...ENSENA.vecinos[v.quien], amigo: m.trato[quien as QuienVecino] >= TRATO.amigo } : null;
  const g = m.gente.find((q) => q.quien === quien);
  return g && cerca(g.pos) ? { ...ENSENA.sitios[g.oficio], amigo: (m.renombre[g.sitio] ?? 0) >= RENOMBRE.amigo } : null;
}

const LECCION: Record<Saber, string> = {
  campo: 'Te hizo carnear hasta que el cuero salió entero.', lazo: 'Armada, revoleo y tiro, hasta que te dolió el hombro.',
  caballo: 'Te tuvo dos horas arriba del caballo, sin riendas la mitad.', manos: 'Te enseñó a trabar un horcón y a atar con tiento.',
  palabra: 'Te explicó cuándo hablar y, sobre todo, cuándo callarse.', 'mañas': 'Te mostró unos trucos que no conviene andar contando.',
  pelea: 'Te tuvo cubriéndote hasta que dejaste de cerrar los ojos.', monte: 'Caminaron el monte sin quebrar una rama, o casi.',
};
const CLAVE = 'ensenar:';
const hoy = (m: Mundo): string => `${CLAVE}${Math.floor(m.minuto / MINUTOS_DIA)}`;

export function ensenar(m: Mundo, quien: string, q: Ensena | null = maestroDe(m, quien)): boolean {
  const no = (texto: string): boolean => { cartel(m, texto); return false; };
  if (m.jugador.durmiendo || m.pinas) return no('Ahora no.');
  if (!q) return no('No está para enseñarte.');
  if (!q.amigo) return no('«Primero nos conocemos. Después vemos.»');
  if (m.sabidos.includes(hoy(m))) return no('Por hoy ya aprendiste bastante. Volvé otro día.');
  if (m.yo.sabe[q.saber] >= q.hasta) return no('«Hasta acá llego yo. De eso ya sabés tanto como el que más por estos lados.»');
  const antes = m.yo.sabe[q.saber];
  cartel(m, LECCION[q.saber]);
  aprendeVos(m, q.saber, ENSENA.rinde);
  // Nadie enseña más de lo que sabe.
  m.yo.sabe[q.saber] = Math.max(antes, Math.min(q.hasta, m.yo.sabe[q.saber]));
  // Queda anotado el día en lo sabido, de a uno: no hace falta guardar nada más.
  m.sabidos = [...m.sabidos.filter((s) => !s.startsWith(CLAVE)), hoy(m)];
  return true;
}
export const pedidoSaberes = (m: Mundo, p: Pedido): boolean | null => (p.tipo === 'aprenderDe' ? typeof p.quien === 'string' && ensenar(m, p.quien) : null);
