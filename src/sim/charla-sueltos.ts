/**
 * Lo que dice y quién es la gente de los rancheríos, y lo que dice la partida al que anda suelto.
 * Gente inventada; lo que les pasa es lo que cuentan las fuentes de docs/etapa-10.md. Puro.
 */
import { reales } from './avisos.ts';
import type { Saber } from './tipos.ts';

export type Arquetipo = {
  mujer: boolean; origen: 'criollo' | 'canario' | 'africano' | 'guarani' | 'charrua' | 'portugues';
  nombres: readonly [string, string, string, string];
  /** En 1876. */ edad: number; fuiste: string; porQue: string; quiere: string; dice: readonly [string, string, string];
  /** Al recibir algo. */ gracias: string;
  /** Sale de noche a cuatrerear. */ cuatrea?: true;
  /** Puede irse a tu rancho: lo que sabe, si anda a caballo y qué dice al venirse. */
  suma?: { sabe: Partial<Record<Saber, number>>; caballo: boolean; viene: string };
};

/** El orden es el del rancherío del pago: los primeros seis están desde el principio. */
export const GENTE: readonly Arquetipo[] = [
  {
    mujer: false, origen: 'criollo', nombres: ['Don Anacleto Vera', 'Don Liborio Paz', 'Don Ceferino Lema', 'Don Hilario Sosa'], edad: 66,
    fuiste: 'puestero', porQue: 'Vendieron el campo con puesto y puestero. Al puestero no lo quisieron.', quiere: 'Morirse en un lugar de donde no lo corran después.',
    dice: ['«Cuarenta años cuidando vacas ajenas. No me quedó ni una de recuerdo.»', '«El mayordomo nuevo es muy educado. Me corrió de usted.»', '«A este perro lo eché tres veces. Es el único que no me hace caso y se queda.»'],
    gracias: '«Dios se lo pague. Yo ya no prometo.»',
  },
  {
    mujer: true, origen: 'canario', nombres: ['Candelaria Melián', 'Catalina Perdomo', 'María Acosta', 'Juana Cabrera'], edad: 33,
    fuiste: 'lavandera de la estancia', porQue: 'El dueño nuevo manda la ropa al pueblo. Con tres gurises, no se mudó sola.', quiere: 'Que el mayor aprenda letras. Y jabón.',
    dice: ['«Lavé quince años las camisas de esa casa. Ahora las conozco de verlas pasar.»', '«El mayor ya lee los carteles de la portera. Todos dicen que no se pase.»', '«Lo que sobra en el campo es agua para lavar. Ropa ajena, no.»'],
    gracias: '«Esto va a la olla, que la olla es de cinco.»',
    suma: { sabe: { manos: 55, palabra: 35, campo: 30 }, caballo: false, viene: '«Voy con los gurises. Si el rancho gotea, lo arreglo yo, pero avisá.»' },
  },
  {
    mujer: false, origen: 'africano', nombres: ['Benito Olivera', 'Joaquín Congo', 'Mateo Cabinda', 'Antonio Mina'], edad: 50,
    fuiste: 'soldado de tres guerras', porQue: 'Peleó en la Grande, en el Paraguay y con las lanzas. En la estancia toman peones jóvenes.', quiere: 'La pensión que le prometieron en la segunda guerra.',
    dice: ['«Tres guerras. En las tres me dijeron que después se arreglaba.»', '«Del Paraguay traje una bala y ninguna medalla. La bala sigue conmigo.»', '«Sé caminar de noche sin que me oigan. Me lo enseñó el ejército, así que es legal.»'],
    gracias: '«Se agradece. Es más de lo que mandó el gobierno en diez años.»', cuatrea: true,
    suma: { sabe: { pelea: 65, monte: 40, caballo: 30 }, caballo: false, viene: '«Voy. Guardia no hago más de noche; todo lo demás, sí.»' },
  },
  {
    mujer: true, origen: 'guarani', nombres: ['Rosa Arapí', 'Juana Mbaracá', 'Isabel Guaracy', 'Lucía Abiaré'], edad: 41,
    fuiste: 'chacrera de agregada', porQue: 'Sembraba en un rincón prestado de palabra. Llegó el hilo y la palabra quedó del otro lado.', quiere: 'Un pedazo para el maíz, sin portera.',
    dice: ['«Mi maíz quedó adentro del alambre. Las vacas del señor lo están disfrutando.»', '«Mi abuela hizo iglesias en las Misiones. Yo hago ollas. Las ollas se venden.»', '«Papel no tengo. Tengo memoria: me acuerdo quién dijo que me podía quedar.»'],
    gracias: '«Bueno. Sentate, que te convido lo que haya.»',
    suma: { sabe: { manos: 65, campo: 55, monte: 30 }, caballo: false, viene: '«Voy, si me das un pedazo para sembrar. Lo demás lo pongo yo.»' },
  },
  {
    mujer: false, origen: 'criollo', nombres: ['Eusebio Ríos', 'Cipriano Núñez', 'Nicasio Ledesma', 'Tiburcio Lema'], edad: 28,
    fuiste: 'domador', porQue: 'Con los potreros, uno solo doma para tres estancias. Fue el que sobró dos veces.', quiere: 'Unos potros y que le paguen por cabeza.',
    dice: ['«Mi abuela era charrúa y domaba hablando. A mí me sale la mitad.»', '«Un alambrado no voltea a nadie. Pero raya lindo un caballo.»', '«Pedí trabajo en la estancia. Me ofrecieron mirar.»'],
    gracias: '«Te debo una. Si es un potro, te la pago enseguida.»', cuatrea: true,
    suma: { sabe: { caballo: 75, lazo: 45, campo: 30 }, caballo: true, viene: '«Voy. Yo pongo el caballo y las costillas.»' },
  },
  {
    mujer: false, origen: 'criollo', nombres: ['Ramón Sosa', 'Servando Vera', 'Fructuoso Paz', 'Crispín Ríos'], edad: 37,
    fuiste: 'agregado', porQue: 'Vivía en ese campo antes que el dueño. El dueño tiene papel.', quiere: 'Trabajo, o un hilo cortado. Lo que salga primero.',
    dice: ['«Me echaron con mucho respeto: me dejaron llevar lo mío. Entró en el caballo que no tengo.»', '«Antes una res para comer no se le negaba a nadie. Ahora tiene número.»', '«De acá no me corro. El camino es del gobierno, y el gobierno todavía no vino a la orilla.»'],
    gracias: '«Lindo. Hoy se come sin pedirle permiso a nadie.»', cuatrea: true,
    suma: { sabe: { campo: 50, lazo: 40, pelea: 30 }, caballo: false, viene: '«Voy. A agregado sé jugar de memoria.»' },
  },
  {
    mujer: true, origen: 'criollo', nombres: ['Dominga Olivera', 'Petrona Lema', 'Eulalia Vera', 'Jacinta Paz'], edad: 46,
    fuiste: 'agregada', porQue: 'Cebaba mate, criaba gallinas y curaba empachos por techo. La patrona nueva trajo boticario.', quiere: 'Gallinas. Diez, y que nadie las cuente.',
    dice: ['«El boticario cobra. Yo cobraba en huevos, que es más digno.»', '«Acá somos pocos y todos saben todo. Hasta lo que una todavía no hizo.»', '«El perro es de todos. Cuando muerde, es del viejo.»'],
    gracias: '«Que no te falte. Y si te falta, vení, que miramos.»',
    suma: { sabe: { manos: 55, palabra: 45, campo: 25 }, caballo: false, viene: '«Voy con las dos gallinas que me quedan. Son parientes.»' },
  },
  {
    mujer: false, origen: 'canario', nombres: ['Iñaki Etcheverry', 'Martín Ibarra', 'Pedro Aguirre', 'Joanes Larralde'], edad: 31,
    fuiste: 'alambrador', porQue: 'Vasco. Alambró tres estancias. Se terminaron las tres.', quiere: 'Un campito propio, con alambre alrededor. Sabe cómo se hace.',
    dice: ['«Buen alambre hago. Por eso estoy acá: ya no queda qué cerrar.»', '«En mi pueblo también había cercos, de piedra. Mi abuelo saltaba uno todas las noches, pero por mi abuela.»', '«Me miran feo, los demás. Después me piden prestada la tenaza.»'],
    gracias: '«Eskerrik asko. Gracias, quiere decir. Gratis, no.»',
    suma: { sabe: { manos: 70, campo: 40 }, caballo: false, viene: '«Voy. Postes los pongo derechos, cobre o no cobre. Prefiero cobrar.»' },
  },
  {
    mujer: true, origen: 'africano', nombres: ['Rosario Benguela', 'Teresa Congo', 'María Cabinda', 'Juana Mina'], edad: 26,
    fuiste: 'esquiladora', porQue: 'La esquila es en primavera. El resto del año hay que comer igual.', quiere: 'Juntar para una tijera propia y esquilar por su cuenta.',
    dice: ['«Sesenta ovejas por día. De octubre a noviembre me quieren muchísimo.»', '«Mi madre nació esclava en una casa con techo. Yo nací libre y el techo es de lata. De lo primero no me quejo, de la lata sí.»', '«Cuando junte para la tijera, el capataz va a tener que decirme señora.»'],
    gracias: '«Va derecho a la tijera. Bueno, la mitad.»',
    suma: { sabe: { manos: 60, campo: 40, lazo: 20 }, caballo: false, viene: '«Voy. En octubre me voy a esquilar y vuelvo. Aviso, para que no llores.»' },
  },
  {
    mujer: false, origen: 'criollo', nombres: ['Hilario Acosta', 'Bartolo Núñez', 'Sebastián Ríos', 'Domingo Sosa'], edad: 44,
    fuiste: 'tropero', porQue: 'La tropa va por el camino, entre alambres, y con la mitad de la gente. Se habla de un tren.', quiere: 'Que el tren no llegue. Si llega, subirse.',
    dice: ['«Dicen que el tren lleva doscientas vacas y no toma mate. No me quiero ni imaginar.»', '«Antes cortaba campo. Ahora doy la vuelta por donde diga la portera.»', '«Sé dónde hay agua de acá al Río Negro. Toda atrás de un hilo.»'],
    gracias: '«Buena gente. Quedan dos, y la otra no soy yo.»', cuatrea: true,
    suma: { sabe: { caballo: 55, lazo: 50, monte: 45 }, caballo: true, viene: '«Voy. Tengo un mancarrón y muchas opiniones.»' },
  },
  {
    mujer: true, origen: 'criollo', nombres: ['Manuela Ledesma', 'Tomasa Ríos', 'Petrona Paz', 'Dominga Vera'], edad: 55,
    fuiste: 'cocinera de estancia', porQue: 'Cocinaba para cuarenta peones. Quedaron seis, y los seis comen charque.', quiere: 'Una olla grande y a quién llenar.',
    dice: ['«Sé hacer comida para cuarenta. Para uno no me sale: por eso somos tantos acá.»', '«El dueño vive en la ciudad. La vaca también se va para allá, salada.»', '«Acá el que trae leña come. El que trae cuentos también, pero último.»'],
    gracias: '«A la olla. Arrimate a la hora y no preguntes qué es.»',
  },
  {
    mujer: false, origen: 'portugues', nombres: ['Bento Pires', 'Pedro Macedo', 'Joaquim Sá', 'João Lema'], edad: 18,
    fuiste: 'boyero', porQue: 'El boyero cuidaba que las vacas no se fueran. Para eso ahora está el alambre.', quiere: 'Cualquier cosa que no haga un poste mejor que él.',
    dice: ['«Me reemplazó un palo. Y el palo no come.»', '«En la partida me dijeron vago. Les pregunté en qué querían que trabajara. No sabían.»', '«Dicen que en Montevideo pagan por cualquier cosa. Yo cualquier cosa hago.»'],
    gracias: '«¿Para mí solo? No. Acá nada es para uno solo.»',
    suma: { sabe: { campo: 30, lazo: 25, monte: 25 }, caballo: false, viene: '«¡Voy! ¿No hay que dar examen?»' },
  },
];

/** Lo que dice el que se enteró de que fuiste con el cuento. */
export const ALCAHUETE = ['«Con alcahuetes no se habla.»', '«La partida te queda para aquel lado.»', '«Acá no hay nada tuyo. Ni el saludo.»'] as const;
export const NEGADO = '«Lugar hay. Para vos, no.»';

export const TRAMA = {
  propone: '«Hay una colorada que duerme contra el alambre, del lado de adentro. Se corta, se saca, y mitad para vos y mitad para las ollas.»',
  va: '«Vamos. La tenaza la llevo yo. Buscá el hilo y pisá despacio.»',
  no: '«Está bien. No viste nada y yo no dije nada.»',
  soplo: 'El cabo anotó el nombre, te dio unos reales y no te miró a los ojos.',
  amanece: 'Clarea. «Otra noche será», y se vuelve al fogón.',
  sinHilo: 'Acá no hay hilo que cortar. Buscá un alambrado.',
  limpio: 'Cortaste, la sacaron y la carnearon en el bajo. La mitad queda en el rancherío.',
  oido: 'Se oyó. Un perro, una voz, y alguien que sabe quién anda de noche.',
} as const;

// ---------- La partida y el que anda suelto ----------
export const AVISO_VAGO = '«Sin conchabo y sin papeleta. El gobierno no quiere gente suelta. Va de aviso: la próxima se paga.»';
type Opcion = { que: 'pagar' | 'ir' | 'negarse' | 'monte'; rotulo: string };
export function vistaVago(debe: number, plata: number, alcanzado: boolean): { parrafos: string[]; opciones: Opcion[] } {
  return {
    parrafos: [alcanzado ? '«Corrés lindo para no tener nada que hacer.»' : '«¿Trabaja? ¿Para quién? ¿Con qué papel?»',
      `«El coronel quiere el campo sin vagos. Son ${reales(debe)}, un mes en la obra pública, o el calabozo.»`],
    opciones: [
      ...(plata >= debe ? [{ que: 'pagar', rotulo: `Pagar (${reales(debe)})` } as const] : []),
      { que: 'ir', rotulo: 'Ir a la obra pública' }, { que: 'negarse', rotulo: 'Ni plata ni pala' },
      ...(alcanzado ? [] : [{ que: 'monte', rotulo: 'Rajar' } as const]),
    ],
  };
}
