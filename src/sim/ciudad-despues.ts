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
    posta: ['La diligencia llega tarde y se va antes. Yo cambio los caballos y los insultos.', ...(a >= 1869 ? ['Dicen que el tren va a terminar con las postas. Que venga el tren a dar agua.'] : [])],
    puestero: ['Cuidar ovejas ajenas: a ellas las visten y a mí no.', 'Conté la majada tres veces. A la segunda me dormí.'],
    alcalde: ['Antes esto era Cabildo. Ahora es Jefatura: el mismo escritorio y otro sello.', 'Tengo tres pleitos por un mismo mojón. Los tres tienen razón, según los tres.'],
    letrado: ['Me recibí acá, en la Universidad. No hizo falta cruzar medio mundo para que me pregunten si va a llover.', 'La ley es clara. Los que la leen, no.'],
    barraquero: ['Cueros, cerda y lana. La lana la pide Europa; el olor me lo quedo yo.', 'Miro marca por marca. Después miro la cara del que los trae.'],
    capataz: ['Mi abuelo compró su libertad cargando bultos. Yo los cuento, y cobro por contar.', 'El barco no espera. El que espera es uno, y sin cobrar.'],
    aguatero: [a >= 1871 ? 'Pusieron caños y el agua viene sola. A mí me quedan las casas que no pagan el caño.' : 'El agua buena está afuera, en los pozos. Acá adentro es toda salada, como los precios.', 'Subo la calle lleno y la bajo cansado.'],
    lavandera: ['Lavo para la mitad de esta ciudad. Sé quién se cambia y quién no.', 'Mi tía abuela juntó real por real para la libertad de su hermano. Yo junto para una máquina de coser.'],
    marinero: ['Mi barco es a vapor. Sale cuando quiere el carbón, que tampoco quiere nunca.', '¿Cómo se dice «rum»? Ah, caña. No es lo mismo, pero se aprende.'],
    comica: ['Hago de reina los domingos. Los lunes remiendo la corona.', a >= 1857 ? 'En el Solís cantan en italiano. A nosotros nos entienden, que es peor.' : 'El público aplaude poco y come mucho. Prefiero al revés.'],
    tendera: ['Género de Francia, botones de Inglaterra y paciencia de acá.', 'La ropa no hace al hombre, pero le abre la puerta.'],
    farolero: [aGas() ? 'Ahora es a gas. Alumbra mejor y me chamusca igual.' : 'Prendo la ciudad todas las noches y nadie me la agradece hasta que me olvido.', 'Con viento sur, prendo el mismo farol tres veces.'],
    oficial: ['Orden, papeles y silencio. Con dos de los tres me arreglo.', 'Cambió tres veces el gobierno, y ninguna mi sueldo.'],
  };
  return l[o];
}
/** Cómo se llama hoy el teatro. */
export const elTeatro = (): string => (otraGente() ? 'el San Felipe' : 'la Casa de Comedias');
export const comedias = (): string => mayuscula(elTeatro());
