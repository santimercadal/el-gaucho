/** Montevideo y la gente del país después de 1829: quién atiende, cómo se llama el oficio y qué cuenta. Lo dudoso está en docs/etapa-10.md. */
import { aGas, enRepublica, otraGente } from './epoca.ts';
import type { OficioSitio } from './sitios.ts';
import { CIUDADANOS } from './traza.ts';
import { anioActual } from './zonas.ts';

/** En el mismo orden que CIUDADANOS: mismos puestos, otra generación. Nombres inventados. */
const DESPUES: Record<(typeof CIUDADANOS)[number]['oficio'], string> = {
  alcalde: 'Don Saturnino Varela', escribano: 'Don Abel Requena', letrado: 'Doctor Zabala', barraquero: 'Don Otto Brauer', patrona: 'Doña Filomena',
  capataz: 'Zenón Viana', aguatero: 'Martín Silva', lavandera: 'Agustina Maciel', marinero: 'Jim Doyle', comica: 'Carolina Ferri', tendera: 'Doña Amelia Puig',
  farolero: 'Beltrán Paz', pulpero: 'Angelo Costa', cura: 'El padre Ramón', oficial: 'Capitán Reyes', soldado: 'Eusebio Rocha', vecina: 'Nieves la pastelera', vecino: 'Bartolo el changador',
};
type OficioCiudad = keyof typeof DESPUES;
const mayuscula = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
/** Quién atiende hoy ese puesto de la ciudad. */
export const nombreCiudad = (oficio: OficioCiudad): string => (otraGente() ? DESPUES[oficio] : CIUDADANOS.find((c) => c.oficio === oficio)!.nombre);
/** Como se lo nombra en el medio de una frase: «doña Rita», «el doctor Olivencia». */
export function tratoCiudad(oficio: OficioCiudad): string {
  const n = nombreCiudad(oficio);
  const [t, primero] = n.split(' ');
  return t === 'Doctor' ? `el doctor ${primero}` : t === 'Don' || t === 'Doña' ? `${t.toLowerCase()} ${primero}` : t!;
}
/** Con mayúscula, para empezar: «Don Jaume», «Josefa». */
export const llamaCiudad = (oficio: OficioCiudad): string => mayuscula(tratoCiudad(oficio));

/** Los oficios que cambiaron de nombre con la República. */
const OFICIO_REPUBLICA: Partial<Record<OficioSitio, string>> = { alcalde: 'jefe político', soldado: 'policía' };
export const oficioHoy = (o: OficioSitio): string | undefined => (enRepublica() ? OFICIO_REPUBLICA[o] : undefined);
/** «el alcalde» o «el jefe político». */
export const autoridad = (): string => `el ${oficioHoy('alcalde') ?? 'alcalde'}`;
export const Autoridad = (): string => mayuscula(autoridad());

/** Lo que cuenta de lo suyo la otra generación. Quien no está acá sigue contando lo de siempre. */
export function vidaDespues(o: OficioSitio): readonly string[] | undefined {
  if (!otraGente()) return undefined;
  const a = anioActual();
  const l: Partial<Record<OficioSitio, readonly string[]>> = {
    posta: ['La diligencia llega tarde y se va antes. Yo cambio los caballos y me quedo con los insultos.', ...(a >= 1869 ? ['Dicen que el tren va a terminar con las postas. Quiero ver al tren tomando agua en un balde.'] : [])],
    puestero: ['Cuido ovejas ajenas. A ellas las esquilan una vez al año; a mí, todos los sábados, en la pulpería.', 'Conté la majada tres veces. A la segunda me dormí.', 'Antes los perros cuidaban de los tigres. Ahora cuidan de los otros perros.'],
    alcalde: ['Antes esto era Cabildo. Ahora es Jefatura: el mismo escritorio y otro sello.', 'Tengo un pleito por un mojón que camina. De noche, dicen los dos.', 'Vinieron a votar los muertos. Muy correctos, todos con la misma letra.'],
    letrado: ['Me recibí acá, en la Universidad. No hizo falta cruzar medio mundo para que me pregunten si va a llover.', 'Mi abuelo peleó por este código y mi padre contra él. Yo cobro por explicarlo.', 'Me escriben de campaña: «Doctor, ¿el alambre tiene razón?». Según quién lo haya puesto.'],
    barraquero: ['Cueros, cerda y lana. La lana la pide Europa; el olor me lo quedo yo.', 'De Hamburgo me escriben que la lana llega con abrojos. Les cobro los abrojos aparte.', 'Vine por dos años. Mis hijos ya se ríen de cómo pronuncio «carro».'],
    capataz: ['Mi abuelo compró su libertad cargando bultos. Yo los cuento, y cobro por contar.', 'Hoy bajó un piano. Ocho hombres y una señora gritando. Llegó desafinado, la señora también.', 'A los nuevos les digo: la espalda es una sola. Después me ven agacharme y se ríen.'],
    aguatero: [a >= 1871 ? 'Pusieron caños y el agua viene sola. A mí me quedan las casas que no pagan el caño.' : 'El agua buena sigue afuera, en los pozos. Ni tres gobiernos la entraron.', 'Mi padre tenía un buey. Yo tengo una mula: discute más, pero sube.', 'El domingo toco el tambor en la sala. El lunes la pipa pesa el doble.'],
    lavandera: ['Plancho almidonado para gente que no dobla ni el codo.', 'Una señora quiso pagarme con un vestido viejo. Lo vendí el mismo día, en la puerta de enfrente.', 'Mi tía abuela juntó real por real para la libertad de su hermano. Yo junto para una máquina de coser.'],
    marinero: ['Mi barco es a vapor. Sale cuando quiere el carbón, que tampoco quiere nunca.', 'Crucé el mar por hambre, de chico. Desde entonces como rápido.', 'Canto a la noche, de pura costumbre. Los de la pensión ya me pidieron otra costumbre.'],
    comica: ['El domingo muero de amor y el lunes zurzo la mortaja.', 'Me escribió un admirador. Quería saber cuánto cobro por cantar en un velorio.', a >= 1857 ? 'En el Solís cantan en italiano. A nosotros nos entienden, que es peor.' : 'Ayer lloró un comandante en la tercera fila. Lo miré toda la función, para que no parara.'],
    tendera: ['Género de Francia, botones de Inglaterra y paciencia de acá.', 'Mi abuela vendía pañuelos en este mostrador. Me dejó las tijeras y la lista de las que no pagan.', 'Ahora quieren el figurín de París. Les muestro el de hace dos años y se van felices.'],
    farolero: [aGas() ? 'Ahora es a gas. Alumbra mejor y me chamusca igual.' : 'Mi tío prendía con sebo. Yo con aceite, que huele a otra cosa pero mancha igual.', 'Antes de prender golpeo el vidrio, por los bichos. Algunos contestan.', 'A la una ya sé quién llega solo y quién no llega.'],
    oficial: ['Llevo tres banderas dobladas en el baúl. Una por cada vez que me dijeron que era la última.', 'Cambió tres veces el gobierno, y ninguna mi sueldo.'],
  };
  return l[o];
}
/** Cómo se llama hoy el teatro. */
export const elTeatro = (): string => (otraGente() ? 'el San Felipe' : 'la Casa de Comedias');
export const comedias = (): string => mayuscula(elTeatro());
