/** Los vecinos de después de 1850: otra gente en los mismos puestos. Puro, y con la misma forma que charla.ts. */
import type { Persona, Trato } from './charla.ts';
import { APELLIDO } from './numeros-anos.ts';
import type { Mundo, QuienVecino } from './tipos.ts';

type Comun = Pick<Persona, 'conocido' | 'nota'>;
const VOS: Comun = {
  conocido: {
    normal: ['{n}. Arrimate, que hay agua caliente.'], carneada: '{n}, dicen que diste una mano en la carneada. Bien ahí.',
    veneno: '¡{n}, te picó! A lo de Braulia, y despacio.', herida: '{n}, venís perdiendo sangre. Atate eso.', mojado: '{n}, chorreás. Al fogón.', desvestido: '{n}, andás con poca ropa.',
    noche: '{n}, qué horas.', lluvia: 'Entrá, {n}, que llueve hasta para los patos.', famaBuena: '{n}, se habla bien de vos. Aprovechá.', famaMala: 'Vos, {n}. Se cuentan cosas.', buscado: '{n}, el comisario preguntó por vos. Yo no vi nada.',
    difunto: '{n}, supe lo de {d}. Hoy no se cobra el mate.', perdido: 'De {d} no se supo más, {n}. Yo cebo uno de más, por costumbre.',
  },
  nota: {
    veneno: 'Te picó algo. Quieto el cuerpo, y a lo de Braulia.', herida: 'Estás sangrando. Atate eso.', mojado: 'Secate, que después viene la tos.', buscado: 'La policía anda preguntando. No me cuentes por qué.', desvestido: 'Abrigate, que esto no es la playa.',
    noche: 'Es tarde para andar por el campo.', lluvia: 'Con esta agua, mejor adentro.', famaBuena: 'Se habla bien de vos.', famaMala: 'Se habla de vos. No bien.',
  },
};
const USTED: Comun = {
  conocido: {
    normal: ['Buenas, {n}. Pase.'], carneada: '{n}, dicen que estuvo de carneada. Buen provecho.',
    veneno: '¡{n}, eso es mordedura! A lo de Braulia, despacio.', herida: '{n}, está sangrando. Átese eso.', mojado: '{n}, viene hecho sopa. Séquese.', desvestido: '{n}, con esa ropa se va a enfermar.',
    noche: 'Tarde llega, {n}.', lluvia: 'Con esta agua y usted acá, {n}.', famaBuena: '{n}, me hablan bien de usted.', famaMala: 'Ah, {n}. Me hablan de usted, y no bien.', buscado: '{n}, el comisario preguntó por usted.',
    difunto: '{n}, supe lo de {d}. Lo lamento.', perdido: '{n}, ojalá me equivoque: de {d} no se supo más.',
  },
  nota: {
    veneno: 'Eso es una mordedura. Vaya a lo de Braulia, pero despacio.', herida: 'Está sangrando. Átese eso.', mojado: 'Séquese, haga el favor.', buscado: 'La policía preguntó por usted. No dije nada.', desvestido: 'Póngase algo, que refresca.',
    noche: 'Es tarde.', lluvia: 'Con este tiempo no se viaja.', famaBuena: 'Me hablan bien de usted.', famaMala: 'Me hablan de usted. No bien.',
  },
};
type Datos = Omit<Persona, 'conocido' | 'nota'> & { conocido?: Partial<Persona['conocido']>; nota?: Partial<Persona['nota']> };
const con = (voz: Comun, d: Datos): Persona => ({ ...d, conocido: { ...voz.conocido, ...d.conocido }, nota: { ...voz.nota, ...d.nota } });

/** Las divisas, contadas por quien vende a las dos. */
function divisas(t: number): string[] {
  if (t < 1865) return ['Blancos y colorados. A los dos les vendo caña, y a los dos les escondo la del otro.', 'Dicen que la política es para los del pueblo. Después vienen a buscar los caballos acá.'];
  if (t < 1870.2) return ['Hay guerra en el Paraguay. Se llevaron muchachos de acá, y del que vuelve no se sabe si volvió.', 'El que habla de gloria, por lo general, no fue.'];
  if (t < 1872.3) return ['Andan a lanza desde hace dos años, vecinos contra vecinos. Dicen que están por firmar.', 'Yo no pregunto divisa. Pregunto quién paga.'];
  if (t < 1875) return ['Firmaron en abril del 72. Unos se quedan con el gobierno y otros con algunos departamentos. Ya es algo.', 'Por las dudas, la trastienda la dejo cerrada.'];
  if (t < 1880.25) return ['Mandan los militares. Dicen que hay orden. Se nota en que nadie habla fuerte.', 'A los estancieros les gusta. A los que duermen en el camino, menos.'];
  return ['Latorre se fue y dijo que éramos ingobernables. A mí me debía una damajuana la mitad de su tropa.', 'Vendrá otro. Siempre viene otro.'];
}

export const GENTE_DESPUES: Record<QuienVecino, Persona> = {
  curandera: con(VOS, {
    nombre: 'Braulia, la curandera',
    saludos: ['Pasá. Si duele, decí dónde. Si no duele, sentate igual.', 'Cuidado con el banco, que baila.', 'Decime, que estoy atando yuyos y no levanto la vista.'],
    conocido: { normal: ['{n}. Venís caminando derecho: buena señal.', '{n}, sentate, que ya casi termino con esto.'], veneno: '¡{n}, te picó! Quieto el cuerpo y dejame mirar.', herida: '{n}, vení a la luz. Apretá ahí, que ya miro.' },
    nota: { veneno: 'Te picó. No camines más de lo que haga falta.', herida: 'Estás perdiendo color. Apretá ahí.' },
    repetido: ['Ya te lo dije. Va de nuevo, por si estabas mirando el techo.', 'Otra vez. Bueno.'], desconocido: 'De eso no sé. De lo que sé, tampoco sé tanto.',
    temas: [
      { id: 'd-curandera-quien', pregunta: '¿Quién te enseñó a curar?', dice: () => ['Una Sabina, que vivía en este rancho. Yo era gurisa y le tenía miedo.', 'Me tuvo tres años juntando yuyos antes de decirme para qué eran.'] },
      { id: 'd-curandera-agua', pregunta: '¿Qué agua puedo tomar?', dice: () => ['La que corre. Y con los lavaderos de lana río arriba, ni esa sin mirarla.', 'Si dudás, hervila. La leña es más barata que yo.'] },
      { id: 'd-curandera-herida', pregunta: '¿Cómo cuido una herida?', dice: () => ['Agua limpia, trapo limpio y paciencia. Lo tercero no se consigue en la pulpería.', 'Si se pone roja y late, vení. No esperes a que huela.'] },
      { id: 'd-curandera-vibora', pregunta: '¿Y si me pica una yarará?', dice: () => ['No corras, no te tajees y no tomes caña. Venite despacio.', 'A veces llego y a veces no.'] },
      { id: 'd-curandera-medico', pregunta: '¿No hay médico?', dice: () => ['En el pueblo. Viene si le pagan el viaje, y el viaje es largo.', 'No le tengo celos. Él corta y yo coso.'] },
    ],
  }),
  pulpero: con(USTED, {
    nombre: 'Etchart, el pulpero',
    saludos: ['Buenas. Se compra, se vende y se fía poco.', 'Pase. La reja es por costumbre, no por usted.', 'Diga qué precisa, que se lo busco. Si no está, se lo cambio por otra cosa.'],
    conocido: { normal: ['{n}. ¿Qué lleva hoy?', 'Buenas, {n}. Llegó mercadería. Lo demás es polvo.'], noche: 'Tarde llega, {n}. El querosén también se paga.', famaBuena: '{n}, me hablan bien de usted. Le bajo un poco la voz, no el precio.' },
    repetido: ['Se lo dije. Se lo digo.', 'Va de nuevo, sin cargo.'], desconocido: 'De eso no vendo.',
    temas: [
      { id: 'd-pulpero-cueros', pregunta: '¿Compra cueros?', dice: () => ['Cueros y lana. La lana sube cuando hay guerra lejos. Una vergüenza, pero sube.', 'El que trae marca ajena, a la mitad. Eso no cambió nunca.'] },
      { id: 'd-pulpero-fiado', pregunta: '¿Me fía?', dice: () => ['Con la libreta. La heredé con la pulpería: hay deudas ahí de gente que ya no tiene ni nietos.', 'La plata ahora es en pesos y centésimos. Yo cuento en reales, que es como me pagan.'] },
      { id: 'd-pulpero-divisas', pregunta: '¿Qué hay de los blancos y los colorados?', dice: (c) => divisas(c.t) },
      { id: 'd-pulpero-tren', pregunta: '¿Es cierto lo del tren?', dice: () => ['Un fierro que echa humo y sale de Montevideo. Dicen que va a llegar a todas partes. A acá, no dicen.', 'Mi cuñado subió. Se bajó igual que antes, pero más lejos.'] },
      { id: 'd-pulpero-vida', pregunta: '¿Usted de dónde es?', dice: () => ['Vasco, de aquel lado de la montaña. Vine a cuidar ovejas y terminé cuidando borrachos.', 'La reja la compré con el nombre del de antes: un tal Mosquera. Me lo siguen diciendo.'] },
    ],
  }),
  paisano: con(VOS, {
    nombre: 'Goyo Lemos',
    saludos: ['Buenas. ¿Tenés tabaco? No, digo, por conversar.', 'Pará el pingo, que lo que está lejos no se va a ir.', 'Acá andamos. Cada vez menos lugar para andar.'],
    conocido: { normal: ['{n}. Todavía queda campo, aunque sea para saludarse.', '¡{n}! ¿Pasaste por la portera o por el alambre?'], buscado: '{n}, anda la policía con tu nombre en un papel. Mal escrito, pero tu nombre.' },
    repetido: ['Eso ya te lo conté. Esta vez lo cuento mejor.', 'Dale, otra vuelta.'], desconocido: 'No sé. Pero si querés, invento.',
    temas: [
      { id: 'd-paisano-alambre', pregunta: '¿Qué opinás del alambre?', dice: (c) => (c.t < 1872 ? ['Por allá ya empezaron. Siete hilos y un letrero.', 'Mi caballo no lee.'] : ['Antes para ir al arroyo se iba al arroyo. Ahora hay que preguntar de quién es.', 'El vecino alambró y me dejó afuera. Afuera de qué, no sé, si yo estaba acá.']) },
      { id: 'd-paisano-trabajo', pregunta: '¿Hay trabajo?', dice: () => ['Alambrar. Te pagan por poner los hilos que después te dejan sin trabajo.', 'Y la esquila, un mes. Los otros once son largos.'] },
      { id: 'd-paisano-charruas', pregunta: '¿Y los charrúas?', dice: () => ['En el 31 los llamaron a Salsipuedes, a una junta con el gobierno. Era para matarlos.', 'A las mujeres y a los hijos los repartieron por las casas. Acá nadie lo cuenta en voz alta.', 'Hay quien tiene abuela de ellos y baja la vista cuando lo dice. Yo no la bajo.'] },
      { id: 'd-paisano-yarara', pregunta: '¿Hay víboras por acá?', dice: () => ['En los pajonales, igual que siempre. A esas no las alambró nadie.'] },
      { id: 'paisano-rumores', pregunta: '¿Qué se anda diciendo?', dice: (c) => [c.elegir(['Que en un bolicho apareció uno con plata de antes. De la que se enterraba.', 'Que un puestero oye de noche carretas que ya no pasan.', 'Que el que no tenga papel de su tierra, que lo vaya buscando.'])] },
    ],
  }),
  carneador: con(VOS, {
    nombre: 'Liborio, el carneador',
    saludos: ['Buenas. No pises la sangre, que resbala.', 'Llegás para la mejor parte: la que falta limpiar.', 'Decí, que con las manos trabajo y con la oreja descanso.'],
    conocido: { normal: ['{n}. Tenés cara de hambre. O de cuchillo.', '{n}, arrimate, pero no al filo.'] },
    repetido: ['Te lo dije recién. O el mes pasado. Va de nuevo.', 'Oreja y memoria son dos cosas.'], desconocido: 'De eso no sé. Preguntame por dónde se corta.',
    temas: [
      { id: 'd-carneador-corte', pregunta: '¿Cómo se saca bien un cuero?', dice: () => ['Sin apuro y sin parar. El tajo se paga dos veces: en el cuero y en la vergüenza.', 'Filo corto, mano larga.'] },
      { id: 'd-carneador-saladero', pregunta: '¿Trabajaste en el saladero?', dice: () => ['Seis zafras. Entra la vaca caminando y sale en tiras. El charque se va en barco, para dar de comer a esclavos.', 'Un día pensé en eso y me vine.'] },
      { id: 'd-carneador-gente', pregunta: '¿De dónde es tu gente?', dice: () => ['Mi madre nació esclava. La soltó la ley, en el 42, en plena guerra.', 'A los hombres los soltaron para hacerlos soldados. Mi tío estrenó la libertad en una trinchera.', 'Mi madre decía que la ley llegó tarde y con uniforme.'] },
      { id: 'd-carneador-asado', pregunta: '¿Y el asado?', dice: () => ['Con cuero, si la vaca no la va a reclamar nadie. Si la reclaman, con más razón.'] },
    ],
  }),
  carneadora: con(VOS, {
    nombre: 'Nemesia, la carneadora',
    saludos: ['Sentate, que parado se come mal.', 'Si venís por el guiso, falta. Si venís por la charla, está a punto.', 'Buenas. Pasame ese palo, ya que estás.'],
    conocido: { normal: ['{n}, llegaste justo para arrimar leña.', '{n}. Comé algo, que después hablamos.'], famaMala: '{n}, se cuentan cosas. Igual comé, que no soy juez.' },
    repetido: ['Te lo repito, pero revolvé.', 'Ya lo oíste. Oílo otra vez.'], desconocido: 'De eso, ni idea. Probá el guiso.',
    temas: [
      { id: 'd-carneadora-guiso', pregunta: '¿Qué cocinás?', dice: () => ['Guiso de oveja. Vaca se come menos: ahora tiene dueño, marca y abogado.', 'Los gringos de la chacra me enseñaron los fideos. Yo les enseñé a no asustarse del mate.'] },
      { id: 'd-carneadora-hombres', pregunta: '¿Hay hombres en tu casa?', dice: (c) => (c.t < 1870.3 ? ['Uno está en el Paraguay. El otro se escondió en el monte para no ir. Los dos me tienen sin dormir.'] : ['Tuve un hermano en el Paraguay. Volvió una carta, que no era de él.', 'Los demás andan. Andar es lo que saben hacer.']) },
      { id: 'd-carneadora-escuela', pregunta: '¿Hay escuela?', dice: (c) => (c.t < 1877.6 ? ['En el pueblo, para el que pueda ir y tenga con qué. La mía aprendió a contar con las ovejas.'] : ['Ahora dicen que es para todos, gratis y obligada. Está a tres leguas.', 'La mía va a caballo, con otros dos arriba. El caballo ya casi lee.']) },
      { id: 'd-carneadora-carne', pregunta: '¿Cómo guardo la carne?', dice: () => ['Charque, como siempre. Sal, sol y espantar moscas.', 'La fresca, en verano, no pasa la noche.'] },
    ],
  }),
  puestero: con(VOS, {
    nombre: 'Ceferino, el puestero',
    saludos: ['Ah. Gente.', 'Buenas. Hoy ya hablé con el perro, así que me agarrás en voz.', 'Pasá. Cerrá la portera.'],
    conocido: { normal: ['{n}. Cerraste la portera, espero.', '{n}. Dos visitas en un mes. Esto es un pueblo.'] },
    repetido: ['Ya lo dije. No me gastes la voz.', 'Van dos. A la tercera le cobro.'], desconocido: 'No sé. Acá no pasa nadie que me lo diga.',
    temas: [
      { id: 'd-puestero-trabajo', pregunta: '¿Qué hacés acá?', dice: () => ['Cuento ovejas. De día por trabajo y de noche para dormir. Se me mezclan.', 'Antes un puesto cuidaba el rincón. Ahora lo cuida el alambre, y a mí me sobra el día.'] },
      { id: 'd-puestero-ovejas', pregunta: '¿Y las vacas?', dice: () => ['Hay. Pero la oveja manda: lana todos los años y no discute.', 'El patrón trajo carneros de Francia, con papeles. Tienen más papeles que yo.'] },
      { id: 'd-puestero-solo', pregunta: '¿No te cansa estar solo?', dice: () => ['Solo estuve en el sitio, con diez mil alrededor. Acá estoy tranquilo.'] },
      { id: 'd-puestero-patron', pregunta: '¿Quién es el patrón?', dice: () => ['Uno que compró. Antes era de otro que heredó. El campo no se enteró de ninguno.'] },
    ],
  }),
  chacarera: con(USTED, {
    nombre: 'Assunta, la chacarera',
    saludos: ['Buen día. Pise por el borde, que ahí sembré.', 'Buenas. El perro no hace nada. El gallo sí.', 'Pase, pase. Si trae barro, límpiese; si no trae, mejor.'],
    conocido: { normal: ['{n}, buen día. Mire qué linda viene la parra.', '{n}. Le guardé unos tomates. Son feos, pero son.'] },
    repetido: ['Se lo repito, que con mi acento a veces no se entiende.', 'Otra vez, sí, con gusto.'], desconocido: 'Eso en mi pueblo se llamaba de otra manera y tampoco lo sabía.',
    temas: [
      { id: 'd-chacarera-vida', pregunta: '¿De dónde vinieron?', dice: () => ['De Liguria, en un barco que olía a pies. Dijeron que acá regalaban la tierra.', 'La tierra la arrendamos. Lo que regalaban era el viaje de ida.'] },
      { id: 'd-chacarera-vid', pregunta: '¿Y las parras?', dice: () => ['Ya estaban. Las plantó una canaria, me dijeron: Candelaria. Tenía buena mano.', 'Yo les hablo en mi lengua y dan uva igual.'] },
      { id: 'd-chacarera-vecinos', pregunta: '¿Cómo la tratan?', dice: () => ['«Gringa.» Después piden pan. Después dicen «doña». Llevó cinco años.'] },
      { id: 'd-chacarera-trigo', pregunta: '¿Cómo viene el trigo?', dice: () => ['Si llueve, bien. Si no viene la langosta, mejor. Si no viene la guerra, ya es fiesta.'] },
    ],
  }),
  chacarero: con(USTED, {
    nombre: 'Bautista, el chacarero',
    saludos: ['Buen día. Hable, que yo escucho y cavo.', 'Eh. Cuidado con la azada.', 'Buenas. ¿Viene a trabajar o a mirar? Mirar también cansa.'],
    conocido: { normal: ['{n}. Bien. Todo bien. Falta agua.', 'Buen día, {n}. Agarre esa punta.'] },
    repetido: ['Eh, se lo dije. Se lo digo.', 'De nuevo. Bueno.'], desconocido: 'No sé. Pregúntele a Assunta, que sabe hasta lo que no.',
    temas: [
      { id: 'd-chacarero-tierra', pregunta: '¿La tierra es suya?', dice: () => ['No. Una parte de cada bolsa es del dueño. Él pone el campo y yo pongo la espalda.', 'Un día voy a comprar. Assunta dice qué día. Yo digo que sí.'] },
      { id: 'd-chacarero-viva', pregunta: '¿Cómo planto un sarmiento?', dice: () => ['Dos yemas abajo y dos arriba. Apretar la tierra. Esperar tres años.', 'El que no sabe esperar, que plante zapallo.'] },
      { id: 'd-chacarero-guerra', pregunta: '¿Lo molestan las guerras?', dice: (c) => (c.t < 1872.3 ? ['Pasan unos y se llevan el caballo. Pasan los otros y preguntan por qué se lo di a los primeros.'] : ['Ahora menos. Antes escondía el caballo adentro. Assunta le puso nombre y no lo quería sacar.']) },
    ],
  }),
};
export const TRATO_DESPUES = (de: Record<QuienVecino, Trato>): Record<QuienVecino, Trato> => ({ ...de, chacarero: { ...de.chacarero, robo: 'Me revolvió la casa. Assunta no habla de otra cosa. Yo tampoco.' } });

/** Los que se acuerdan del apellido, bien, mal o a medias. */
const APELLIDOS: Partial<Record<QuienVecino, { buena: string; mala: string; comun: string }>> = {
  pulpero: { buena: '¿Usted es de los de {a}? En la libreta vieja no deben nada. Pase, pase.', mala: '¿Usted es de los de {a}? Entonces, las manos arriba del mostrador. No se ofenda.', comun: '¿Usted es de los de {a}? Me suena. Todavía no sé si bien.' },
  paisano: { buena: '¿Usted es de los de {a}? Mi padre los nombraba, y mi padre no nombraba a nadie.', mala: '¿Usted es de los de {a}? Ah. No, nada. Cuido el caballo, nomás.', comun: '¿Usted es de los de {a}? Conozco el rancho. Desde el camino, digo.' },
  puestero: { buena: '¿De los de {a}? Le dieron de comer a mi madre, en la guerra. Pase cuando quiera.', mala: '¿De los de {a}? Mi madre contaba. Cierre la portera, y del lado de afuera.', comun: '¿De los de {a}? Todavía hay gente ahí. Mire usted.' },
};
/** Lo primero que dice alguno, después de los años. null: no es de los que se acuerdan. */
export function deLosDe(m: Mundo, quien: QuienVecino): string | null {
  const q = APELLIDOS[quien];
  if (!q || m.anos.salto === null || !m.anos.apellido) return null;
  const { fama, apellido } = m.anos;
  return (fama >= APELLIDO.buena ? q.buena : fama <= APELLIDO.mala ? q.mala : q.comun).replace('{a}', () => apellido);
}
