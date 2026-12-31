/** Lo que se dice en los paneles de Montevideo. Puro: no cambia el Mundo ni gasta azar. Lo histórico dudoso está anotado en docs/etapa-8.md. */
import { noticia } from './charla-pais.ts';
import { asiento, type Asiento } from './ciudad-vida.ts';
import { llamaCiudad } from './ciudad-despues.ts';
import { otraGente } from './epoca.ts';
import { fecha } from './tiempo.ts';
import type { Joao } from './tipos-ciudad.ts';
import type { Mundo } from './tipos.ts';

const elegir = <T>(m: Mundo, l: readonly T[]): T => l[fecha(m).dia % l.length]!;

export const obra = (m: Mundo): string => {
  const { anio } = fecha(m);
  const propias = anio >= 1855 ? ['una zarzuela, con tres finales y ninguno corto'] : anio >= 1825 ? ['una pieza patriótica, con el público de pie'] : anio >= 1817 ? ['una loa a la corte, en dos idiomas'] : anio >= 1811 ? ['una pieza de la patria, según quién mande la sala'] : ['una loa al Rey, larga como un invierno'];
  return elegir(m, ['un sainete de enredos, con un marido adentro de un baúl', 'un drama de espada, con un traidor de bigote pintado', ...propias]);
};

export const ASIENTO: Record<Asiento, { nombre: string; que: string }> = {
  luneta: { nombre: 'la luneta, sentado adelante', que: 'Vestido así te dan banco. Los de atrás, parados, miran tu nuca.' },
  parado: { nombre: 'atrás, de pie', que: 'Con esa ropa no hay banco que valga. De pie, entre sebo de vela y codos.' },
  cazuela: { nombre: 'la cazuela, arriba, solo mujeres', que: 'Las mujeres aparte, con portera en la escalera. Como si fueran a escaparse.' },
  arriba: { nombre: 'arriba de todo, aparte', que: 'A los negros y mulatos los mandan arriba, paguen lo que paguen.' },
};

/** Lo que se comenta a la salida: nadie celebra cómo está repartida la sala. */
export const comentario = (m: Mundo): string => ({
  luneta: otraGente() ? `${llamaCiudad('comica')}, en voz baja: «Buen banco. Ahora se sienta el que paga. No es justicia, pero se le parece de lejos».` : 'Josefa, en voz baja: «Buen banco. Mire quién quedó arriba, y pregúntese quién lo decidió».',
  parado: 'Un changador: «El de levita paga cuatro y se duerme. Yo pago uno y me entero de todo».',
  cazuela: 'Una vecina: «Nos encierran en la cazuela por decencia. Qué decentes, los de abajo».',
  arriba: 'Jacinta, a tu lado: «Nuestra plata vale igual en la puerta. Adentro, se ve que no».',
})[asiento(m)];

export const josefa = (m: Mundo): string => `${llamaCiudad('comica')}: «¿Se enteró? ${noticia(fecha(m))}»`;

export const TAMBORES_TEXTO = [
  'En el recinto cada nación arma su ronda, con sus mayores al frente. Te señalan dónde pararte, y de ahí mirás.',
  'Los tambores suben por los pies. Se canta en lenguas que cruzaron el mar contra la voluntad de quienes las traían.',
];

export const DESTINO: Record<NonNullable<Joao['destino']>, string> = {
  puerto: 'João se quedó en el puerto, changando por su cuenta. Ahora cobra lo que carga.',
  campo: 'João se fue a una chacra, de peón con paga. Dice que quiere ver crecer algo suyo.',
  norte: 'João siguió al norte, pasando el río Negro. Mandó decir que está vivo y que no lo busquen.',
  armas: 'João se presentó al cuerpo de libertos. Dijo que ya que iba a pelear, elegía él por qué.',
};

export const historiaJoao = 'Jacinta: «Mi hermano João está esclavizado en la barraca de don Jaume. Lavo ropa y junto para comprar su libertad. Ya junté algo».';

export function estadoJoao(m: Mundo): string {
  const j = m.ciudad.joao;
  if (j.huye) return 'João viene atrás tuyo. Sacalo por las peñas, agachado, antes que aclare.';
  if (j.pleito) return 'El pedido está en manos del defensor. Falta el fallo.';
  if (j.quiere) return 'João dijo que sí. Andá de noche a la puerta de la barraca.';
  if (j.tasado) return 'El juez fijó el precio. Don Jaume firma de mala gana, pero firma.';
  if (j.recargo) return 'Desde que los vieron, don Jaume lo tiene vigilado y pide más.';
  if (j.subio) return 'Don Jaume subió el precio cuando vio la plata.';
  return 'Ella decide con él cada paso. Vos podés ayudar.';
}

export const quienCuida: Record<'bultos' | 'agua' | 'faroles', { titulo: string; que: string; pide: string }> = {
  bultos: { titulo: 'El puerto', que: '«Bultos del muelle a la barraca, uno por uno. Pago al final, no antes.»', pide: 'Cargar bultos' },
  agua: { titulo: 'El agua', que: '«Del pozo a las casas que piden. Los baldes pesan más a la vuelta que a la ida.»', pide: 'Repartir agua' },
  faroles: { titulo: 'Los faroles', que: '«Al anochecer, uno por uno. Si llueve, con paciencia.»', pide: 'Prender faroles' },
};
