/**
 * Lo que dice la gente. Puro: no cambia el Mundo ni gasta azar de la partida.
 * Para variar se usa el día y la hora. Los ids de tema no se repiten entre personas,
 * así alcanza con mirar m.sabidos para saber si ya se preguntó.
 */
import { reales } from './avisos.ts';
import { montado } from './caballos.ts';
import { sinRepetir } from './charla-oficios.ts';
import { GENTE_DESPUES, TRATO_DESPUES, deLosDe } from './charla-despues.ts';
import { ARROYO, CARNEADA, CASAS, distancia, OBJETOS, PASO, PUESTOS, type Punto } from './mapa.ts';
import { DUENO, TRATO, VENDIMIA } from './numeros.ts';
import { otraGente } from './epoca.ts';
import { fechaDe, MINUTOS_DIA, type Fecha } from './tiempo.ts';
import type { Causa, Mundo, QuienVecino, Tumba } from './tipos.ts';
import { cuentoDeuda, dichoVecino } from './voces.ts';

/** Estados de quien juega que la gente nota, del más urgente al menos. */
type Estado = 'veneno' | 'herida' | 'mojado' | 'buscado' | 'desvestido' | 'noche' | 'lluvia' | 'famaBuena' | 'famaMala';
const URGENTES: readonly Estado[] = ['veneno', 'herida', 'mojado', 'buscado'];

type Contexto = {
  f: Fecha;
  /** Año con fracción: julio de 1805 es 1805,5. */
  t: number;
  estados: Estado[];
  noche: boolean;
  lluvia: boolean;
  /** Hubo otra vida antes de esta. */
  heredero: boolean;
  elegir: (lista: readonly string[]) => string;
};

type Tema = { id: string; pregunta: string; dice: (c: Contexto) => string[] };

/** Saludos a quien ya conoce. {n} es su nombre y {d} el de quien murió. */
type Conocido = {
  normal: readonly string[];
  /** Si ayudó en una carneada. */
  carneada: string;
  veneno: string; herida: string; mojado: string; desvestido: string;
  noche: string; lluvia: string; famaBuena: string;
  /** Los fríos. */
  famaMala: string; buscado: string;
  /** La vida anterior, dos años atrás: con cruz, o sin que se sepa qué pasó. */
  difunto: string; perdido: string;
};

export type Persona = {
  nombre: string;
  /** Saludos a quien no conoce: sin nombre. */
  saludos: readonly string[];
  conocido: Conocido;
  /** Lo que dice antes de repetir algo. */
  repetido: readonly string[];
  desconocido: string;
  /** Lo que nota al saludar y, a veces, al final de una respuesta. */
  nota: Record<Estado, string>;
  temas: readonly Tema[];
};

function contexto(m: Mundo): Contexto {
  const f = fechaDe(m.minuto);
  const noche = f.luz < 0.5;
  const lluvia = m.clima === 'lluvia' || m.clima === 'tormenta';
  const puestas = Object.values(m.jugador.ropa).filter((p) => p.donde === 'puesta');
  const agua = puestas.length ? puestas.reduce((s, p) => s + p.agua, 0) / puestas.length : 0;
  const si: Record<Estado, boolean> = {
    veneno: m.jugador.males.veneno !== undefined,
    herida: m.jugador.males.sangrado !== undefined || m.jugador.cuerpo.salud < 50,
    mojado: agua >= 65,
    buscado: m.buscado > 40,
    desvestido: m.jugador.ropa.torso.donde !== 'puesta' || m.jugador.ropa.chiripa.donde !== 'puesta',
    noche,
    lluvia,
    famaBuena: m.fama >= 30,
    famaMala: m.fama <= -30,
  };
  return {
    f, t: f.anio + f.mes / 12, noche, lluvia,
    heredero: m.tumbas.length > 0 || m.vida.nacio >= MINUTOS_DIA,
    estados: (Object.keys(si) as Estado[]).filter((e) => si[e]),
    elegir: (lista) => lista[(f.dia + f.hora) % lista.length]!,
  };
}

// --- Sabina, curandera: seca y atenta. Vos. ---

const SABINA: Persona = {
  nombre: 'Sabina',
  saludos: [
    'Sentate, si querés. El mate no se toma parado.',
    'Pasá. Si algo te duele, decilo antes de que se ponga feo.',
    'Decime. Te escucho mientras pico estos yuyos.',
  ],
  conocido: {
    normal: [
      '{n}. Sentate, que hay agua caliente.',
      'Mirá quién volvió: {n}. Y con los dos brazos.',
      '{n}, alcanzame el mortero. Después contás.',
    ],
    carneada: '{n}, supe que diste una mano en la carneada. Algo de provecho aprendiste.',
    veneno: '¡{n}, te picó! No des un paso más de la cuenta y dejame mirar.',
    herida: '{n}, venís perdiendo color. Sentate y apretá ahí, que ya miro.',
    mojado: 'Mirá cómo venís, {n}. Esa ropa al fogón, y vos también.',
    desvestido: '{n}, andás con poca ropa. Después no me vengas con la tos.',
    noche: '{n}, a estas horas. O te duele algo o no tenés sueño.',
    lluvia: 'Entrá, {n}, que con esta agua no se queda afuera ni el perro.',
    famaBuena: '{n}, se habla bien de vos. No te acostumbres, que dura poco.',
    famaMala: '¿Vos, {n}? Qué lo parió. Pasá, pero las macanas quedan en la puerta.',
    buscado: '¡La gran siete, {n}! Me vas a traer la partida hasta el catre.',
    difunto: '{n}, dos años van de {d}. Paso por la cruz cuando salgo a juntar yuyos.',
    perdido: 'Dos años que le guardo el mate a {d}, {n}: no se supo más. Lavado lo tengo.',
  },
  repetido: ['Eso ya te lo dije. Va de nuevo, y esta vez prestá atención.', 'Otra vez. Bueno, los yuyos no se apuran.'],
  desconocido: 'De eso no sé, criatura. Preguntame por lo que se cura.',
  nota: {
    veneno: '¡Te picó! Quieto el cuerpo. No camines más de lo que haga falta y dejame mirar.',
    herida: 'Estás perdiendo color. Atate un pañuelo ahí y apretá, que después miramos.',
    mojado: 'Estás chorreando. Sacate eso y colgalo cerca del fuego, antes de que te agarre el frío.',
    buscado: 'Andan preguntando por vos. Yo no vi a nadie, pero no dejes el rastro hasta mi puerta.',
    desvestido: 'Andás con poca ropa. A mí no me asusta, pero al sereno sí le interesa.',
    noche: 'Es de noche. Hablá bajo, que los bichos también escuchan.',
    lluvia: 'Con esta agua no salgas si no hace falta.',
    famaBuena: 'Me dijeron que diste una mano por ahí. Eso se sabe rápido.',
    famaMala: 'Se cuentan cosas de vos. No me las cuentes, pero cuidalas.',
  },
  temas: [
    {
      id: 'sabina-quien', pregunta: '¿Cómo llegué acá?',
      dice: (c) => c.heredero ? [
        '¿Acá? Por tus patas, supongo. A quien levanté del camino fue a otra persona.',
        'Techo hay. Lo demás, buscalo.',
      ] : [
        'Te encontré en el camino, de cara al pasto. Pensé que venías sin remedio.',
        'No preguntes quién te dejó así, que no lo vi. Techo tenés. Lo demás, buscalo.',
      ],
    },
    {
      id: 'sabina-agua', pregunta: '¿Qué agua puedo tomar?',
      dice: (c) => [
        'La que corre. La del charco quieto, con nata verde, ni para lavarte los pies.',
        'Si dudás, pasala por el fuego. Y llená el chifle antes de salir, no cuando ya no quede.',
        c.f.estacion === 'verano' ? 'Con este calor la sed te agarra antes que el hambre. Tomá aunque no tengas ganas.'
          : 'Con fresco uno se olvida de tomar. No te olvides.',
      ],
    },
    {
      id: 'sabina-carne', pregunta: '¿Y la carne pasada?',
      dice: (c) => [
        'Si cambió de color, si tiene olor o se le paran las moscas, es de los perros.',
        c.f.estacion === 'verano' ? 'En verano no te llega ni a la noche del otro día. Asala enseguida.'
          : 'Ahora aguanta un poco más, pero no la guardes por guardar.',
        'El hambre aconseja mal. La barriga cobra después.',
      ],
    },
    {
      id: 'sabina-secarse', pregunta: '¿Qué hago si me empapo?',
      dice: (c) => [
        'Sacate lo mojado y colgalo junto al fogón. Puesto también se seca, pero tarda el doble.',
        'El poncho ataja el agua un rato. Un rato, no toda la tarde.',
        c.f.estacion === 'invierno' || c.noche ? 'Con frío y la ropa mojada se enferma cualquiera. No te hagas de fierro.'
          : 'Con sol se arregla solo. De noche ya es otra cosa.',
      ],
    },
    {
      id: 'sabina-yarara', pregunta: '¿Dónde andan las víboras?',
      dice: (c) => [
        'En el pajonal, entre las piedras, abajo de la leña. La yarará no te busca: la pisás.',
        'Antes de picar, el pasto se mueve. Si lo ves moverse sin viento, por ahí no.',
        c.f.estacion === 'invierno' ? 'Con frío están más quietas. Igual, no metas la mano donde no ves.'
          : 'Con calor andan sueltas. Botas puestas y los ojos abajo.',
      ],
    },
    {
      id: 'sabina-picadura', pregunta: '¿Y si me pica una?',
      dice: () => [
        'No corras. Caminar lleva el veneno para adentro, y correr más todavía.',
        'No te tajees ni chupes la herida. Venite derecho, despacio, y ojalá a caballo.',
        'A veces llego a tiempo y a veces no. No te voy a mentir en eso.',
      ],
    },
    {
      id: 'sabina-yuyos', pregunta: '¿Para qué sirven tus yuyos?',
      dice: () => [
        'Marcela y carqueja para la barriga. Guaco para la tos. Eso me enseñó mi abuela.',
        'Alivian. Curar, cura el tiempo, cuando quiere. El que te jure otra cosa te está vendiendo algo.',
      ],
    },
    {
      id: 'sabina-herida', pregunta: '¿Cómo cuido una herida?',
      dice: () => [
        'Primero que pare la sangre: trapo limpio y apretado. El pañuelo sirve, aunque lo pierdas.',
        'Después agua que corra, taparla y no andar haciendo fuerza. Si late y se pone roja, volvé.',
      ],
    },
    {
      id: 'sabina-viruela', pregunta: '¿Qué sabés de la viruela?',
      dice: (c) => c.t < 1805.5
        ? [
          'Anda en los pueblos y en la tropa. Cuando se corre la voz, no entres. No hay yuyo para eso.',
          'He visto casas enteras. No quiero ver otra.',
        ]
        : [
          'En Montevideo ponen una vacuna. Llegó en un barco, en el cuerpo de gente traída a la fuerza.',
          'Esa gente no pidió venir ni prestar el brazo. Acordate, cuando oigas alabar al doctor.',
          'Si podés ponértela, ponétela. Mientras tanto, del pueblo con viruela, lejos.',
        ],
    },
  ],
};

// --- Mosquera, pulpero gallego y prestamista: cuida cada real. Usted. ---

function guerra(t: number): string[] {
  if (t < 1802.16) return [
    'España está en guerra con el inglés. Los barcos salen cuando pueden, que es poco.',
    'Los cueros se apilan en el puerto y bajan de precio. La yerba sube. Siempre sube algo.',
  ];
  if (t < 1804.9) return [
    'Firmaron la paz con el inglés. Salen barcos otra vez, y entran cuentas que hay que pagar.',
    'Aproveche mientras dure. Las paces de los reyes duran menos que un barril mío.',
  ];
  if (t < 1806.66) return [
    'Otra vez guerra con el inglés. Se lo dije a todos: las paces duran menos que un barril.',
    'Barco que no llega, precio que sube. No me mire así, que no lo invento yo.',
  ];
  if (t < 1807.08) return [
    'Los ingleses se metieron en Buenos Aires y los sacaron a tiros. Pero los barcos siguen ahí.',
    'Yo, si fuera Montevideo, no dormiría tranquilo.',
  ];
  if (t < 1807.7) return [
    'Montevideo está en manos inglesas. Traen género barato y hasta un papel impreso en dos lenguas.',
    'Cobran en buena plata, no lo niego. Pero entraron a cañonazos, y eso tampoco lo niego.',
  ];
  if (t < 1808.5) return [
    'Se fueron los ingleses. Dejaron mercadería, deudas y a media ciudad hablando de comercio libre.',
  ];
  if (t < 1811.15) return [
    'Ahora resulta que España y el inglés son amigos, contra el francés que se metió en casa.',
    'En Montevideo cada cual dice obedecer al rey, y ninguno al vecino. Mal asunto para el fiado.',
  ];
  if (t < 1814.5) return [
    'Levantaron la campaña y cercaron Montevideo. Unos me piden para el rey y otros para la patria.',
    'Yo vine a trabajar, no a pelear. A los dos les digo que no tengo, y a ninguno le miento del todo.',
  ];
  if (t < 1815.16) return [
    'Cayó el rey en Montevideo y entraron los de Buenos Aires. Los orientales no quedaron contentos.',
  ];
  if (t < 1816.6) return [
    'Mandan los de Artigas. Hablan de repartir tierra y de cobrar parejo. Lo segundo lo quiero ver.',
  ];
  if (t < 1817.05) return [
    'Vienen los portugueses, con tropa de verdad. Esconda lo que tenga y no me diga dónde.',
  ];
  if (t < 1820.66) return [
    'Los portugueses están en Montevideo y Artigas sigue peleando afuera. Acá llegan los dos.',
    'Al que viene con sable se le sirve primero. Después veo si paga.',
  ];
  if (t < 1822.7) return [
    'Artigas se fue al Paraguay y manda el portugués. Hay orden, dicen. El orden también cobra.',
  ];
  if (t < 1825.3) return [
    'Ahora el Brasil es imperio aparte, y nosotros adentro, sin que nadie preguntara.',
  ];
  if (t < 1825.66) return [
    'Cruzaron el río unos orientales y se armó otra vez. Mal momento para deber y para cobrar.',
  ];
  if (t < 1828.66) return [
    'Guerra con el Brasil, y el puerto ahogado. No entra ni sale nada sin que alguien lo cañonee.',
    'En Florida dicen que esto ya es libre. Los cañones todavía no se enteraron.',
  ];
  if (t >= 1851.8) return ['Se acabó la guerra grande. Dicen que no ganó nadie. Mire las estancias y va a ver que es cierto.'];
  if (t >= 1843.16) return [
    'Montevideo está sitiada otra vez. Oribe afuera, los otros adentro, y yo en el medio, con la reja.',
    'Mercadería llega la que se escapa. El precio también se escapa.',
  ];
  if (t >= 1839.2) return ['Empezó otra, y esta es entre nosotros. Blancos y colorados. Acá la divisa se deja en el palenque.'];
  if (t >= 1836.7) return ['Rivera y Oribe se pelearon, y ahora hay que elegir color. Yo vendo cinta de los dos.'];
  if (t >= 1830.6) return ['Tenemos constitución y presidente. El que lee en el mostrador dice que está muy bien escrita.', 'Para votar hay que saber leer y tener con qué. Acá, entre todos, juntamos un voto.'];
  return [
    'Firmaron la paz, con el inglés de por medio. Dicen que ahora somos un país aparte.',
    'Me alegro. Las deudas de antes siguen valiendo, por si alguien se ilusionaba.',
  ];
}

const PULPERO: Persona = {
  nombre: 'Mosquera, el pulpero',
  saludos: [
    'Buenas. Mire todo lo que quiera. Tocar, después de pagar.',
    'Diga, que el mostrador no se alquila para descansar.',
    '¿Qué va a llevar? ¿O viene a traer algo? Lo segundo me interesa.',
  ],
  conocido: {
    normal: [
      'Buenas, {n}. La libreta y yo extrañábamos su firma.',
      '{n}. Pase, mire, y esta vez lleve algo.',
      '{n}, justo abrí una barrica. No diga que no avisé.',
    ],
    carneada: '{n}, dicen que estuvo de carneada. Si hay cuero, ya sabe dónde queda la reja.',
    veneno: '¡{n}, eso es mordedura! Con Sabina, y sin correr. Muerto no me compra nadie.',
    herida: '{n}, me va a manchar el mostrador. Primero átese, después regateamos.',
    mojado: '{n}, gotea usted como queso fresco. Un paso atrás, haga el favor.',
    desvestido: '{n}, vístase. Si falta ropa, se conversa; si falta plata, no.',
    noche: 'Tarde llega, {n}. La vela se la anoto en la libreta.',
    lluvia: 'Con esta agua y usted acá, {n}. Eso es cariño o es deuda.',
    famaBuena: '{n}, me hablan bien de usted. Me preocupa: ahora va a pedir fiado.',
    famaMala: 'Ah, {n}. La pucha. Ponga la plata donde yo la vea y después hablamos.',
    buscado: '¡Qué lo parió, {n}! Preguntan por usted y usted viene a mi reja. Rápido.',
    difunto: '{n}, la cruz de {d} ya junta pasto. Dos años. Taché la cuenta, mire usted.',
    perdido: '{n}, de {d} no se supo más. Dos años y la cuenta abierta. No la tacho.',
  },
  repetido: ['Eso ya se lo conté, y gratis. Vaya de nuevo, por ser usted.', 'La memoria no se la fío. Escuche esta vez.'],
  desconocido: 'De eso no llevo cuenta. Pregúnteme por algo que se venda o se deba.',
  nota: {
    veneno: '¡Eso es una mordedura! No se me muera en la puerta. Vaya a lo de Sabina, pero despacio.',
    herida: 'Me está manchando el suelo. Átese eso y vaya a que lo vean.',
    mojado: 'Gotea usted sobre mi mercadería. Un paso atrás, haga el favor.',
    buscado: 'Los de la estancia preguntaron. No dije nada. El silencio también lleva precio.',
    desvestido: 'A esta reja se viene con más ropa. Es un consejo, no se lo cobro.',
    noche: 'Es tarde. La vela la pago yo, así que abrevie.',
    lluvia: 'Con este tiempo no viene nadie a deberme. Algo bueno tenía que tener.',
    famaBuena: 'Me hablan bien de usted. Todavía no le fío, pero ya lo estoy pensando.',
    famaMala: 'Con las cosas que oigo de usted, hoy se paga antes de mirar.',
  },
  temas: [
    {
      id: 'pulpero-cueros', pregunta: '¿Compra cueros?',
      dice: () => [
        'Compro. Entero y sin tajos vale más. El agujereado parece puntilla, y puntilla no vendo.',
        'El que trae marca ajena lo tomo a la mitad. El riesgo es mío, el descuento es suyo.',
        'Adónde van no se pregunta. Yo tampoco pregunto de dónde vienen, y así dormimos todos.',
      ],
    },
    {
      id: 'pulpero-fiado', pregunta: '¿Me fía?',
      dice: () => [
        'Fío a quien tiene con qué responder. Usted, por ahora, responde con las manos vacías.',
        'Traiga cueros, deje algo en prenda y hablamos. La libreta no se olvida de nadie.',
      ],
    },
    {
      id: 'pulpero-guerra', pregunta: '¿Qué noticias hay de la guerra?',
      dice: (c) => guerra(c.t),
    },
    {
      id: 'pulpero-puerto', pregunta: '¿Cómo es el puerto?',
      dice: (c) => [
        'Montevideo: murallas, barro y barcos. Salen cueros y sebo; entran yerba, caña y género.',
        c.t < 1812 ? 'También entran barcos con gente encadenada de África. Hay quien le llama comercio. Yo fío, no vendo gente.'
          : 'Mucha gente de África entró encadenada por ese muelle. Y no vino a que hablen por ella.',
        'Los domingos, los congos y los benguelas se juntan extramuros. Tocan, y juntan para comprar libertades.',
      ],
    },
    {
      id: 'pulpero-venta', pregunta: '¿Qué tiene para vender?',
      dice: () => [
        'Galleta dura, yuyos, algún lazo, algún facón. Lo que no está a la vista, no está.',
        'La galleta aguanta meses. Los dientes, no le garantizo.',
      ],
    },
    {
      id: 'pulpero-cana', pregunta: '¿De dónde viene la caña?',
      dice: () => [
        'Del Brasil, en barriles. Cómo cruzan la línea es asunto de los barriles.',
        'Abriga, suelta la lengua y vacía el bolsillo. La sed no la quita, y eso me conviene.',
      ],
    },
    {
      id: 'pulpero-vida', pregunta: '¿Usted de dónde es?',
      dice: () => [
        'De Galicia. Vine con dos camisas y una deuda. La deuda la pagué; las camisas duraron menos.',
        'Allá llovía más y se comía menos. No vuelvo, pero no se lo diga a mi madre.',
      ],
    },
  ],
};

// --- El paisano: de a caballo y sin apuro. Vos. ---

const PAISANO: Persona = {
  nombre: 'El paisano',
  saludos: [
    'Buenas. Apuro no tengo, así que preguntá tranquilo.',
    'Arrimate. El caballo está comiendo y yo lo acompaño.',
    'Lindo lugar para no hacer nada. Sobra lugar.',
  ],
  conocido: {
    normal: [
      '¡{n}! Arrimate, que el caballo ya te conoce.',
      'Buenas, {n}. Seguís andando, por lo que veo.',
      '{n}, sentate en la cabeza de vaca, que es la silla buena.',
    ],
    carneada: '{n}, me contaron que anduviste de carneada. Y que no estorbaste.',
    veneno: '{n}, qué color que traés. ¿Víbora? A lo de Sabina, y no corras.',
    herida: '{n}, venís sangrando. Atate eso, que la charla espera.',
    mojado: '{n}, ¿venís de nadar o te agarró el cielo? Prendé un fuego.',
    desvestido: 'Andás a lo fresco, {n}. Los mosquitos, agradecidos.',
    noche: 'De noche y por acá, {n}. Menos mal que te reconocí la voz.',
    lluvia: 'Linda agua, {n}. Para mirarla desde un techo que no tengo.',
    famaBuena: '{n}, se habla de vos, y bien. Raro en estos pagos.',
    famaMala: 'Mirá quién viene: {n}. La gran siete. Yo te saludo, pero cortito.',
    buscado: '¡Pucha, {n}! Te andan buscando y vos de paseo. Hablá bajo.',
    difunto: '{n}, pasé por la cruz de {d}. Dos años, y todavía me saco el sombrero.',
    perdido: 'Salió {d} una mañana, dijo que volvía a comer, y no se supo más. Dos años, {n}.',
  },
  repetido: ['Me parece que eso ya lo hablamos. Bueno, tiempo sobra.', 'Otra vuelta, entonces. Como quien repasa el lazo.'],
  desconocido: 'Mirá, de eso no sé nada. Y el que sabe poco, habla poco.',
  nota: {
    veneno: '¡Esa pierna no me gusta! Andá despacito a lo de Sabina. Sin correr, ¿eh?',
    herida: 'Estás sangrando feo. Primero atate, después charlamos.',
    mojado: 'Venís como si hubieras dormido en el arroyo. Prendé un fuego y colgá esa ropa.',
    buscado: 'Andan dos de la estancia preguntando por tu pinta. Yo no tengo buena memoria.',
    desvestido: 'Andás a lo fresco. Cuidá que la ropa no quede donde la encuentre otro.',
    noche: 'De noche se oye todo. Los perros cimarrones también.',
    lluvia: 'Que llueva. El pasto lo agradece más que yo.',
    famaBuena: 'Algo bueno oí de vos. No mucho, no te agrandes.',
    famaMala: 'Se dicen cosas de vos. Yo escucho a todos y creo la mitad.',
  },
  temas: [
    {
      id: 'paisano-vacas', pregunta: '¿Por qué tan flacas las vacas?',
      dice: (c) => {
        const paginas = [
          'Y... viven sueltas, andan leguas por un poco de agua, y nadie las engorda.',
          '¿Para qué? Lo que se vende es el cuero. La carne queda para el que pase, y para los caranchos.',
        ];
        if (c.t >= 1820) paginas.push(
          'Ahora, dicen... yo no vi nada, ¿eh? Dicen que los ingleses tienen unas vacas gordas como toneles.',
          'Y que un día las van a traer. Vaya a saber.',
        );
        return paginas;
      },
    },
    {
      id: 'paisano-estancia', pregunta: '¿De quién es la estancia?',
      dice: (c) => [
        'De un señor que vive en Montevideo y la mira una vez al año. Los peones la miran siempre.',
        c.t >= 1815.7 && c.t < 1820
          ? 'Dicen que Artigas reparte campos de los enemigos, y que los más infelices van primero. Ojalá.'
          : 'Suya es la marca. La vaca que la lleva es de él, aunque nunca le haya visto el hocico.',
        'Las del otro lado, las ariscas, no tienen marca. Todavía.',
      ],
    },
    {
      id: 'paisano-yerra', pregunta: '¿Qué es la yerra?',
      dice: () => [
        'Juntan los terneros, los enlazan, los voltean y les arriman la marca al rojo.',
        'Van los vecinos, hay asado y guitarra. El que enlaza bien queda dicho por todo un año.',
      ],
    },
    {
      id: 'paisano-charruas', pregunta: '¿Y los charrúas y minuanes?',
      dice: (c) => c.t >= 1831.33 ? [
        'Los llamaron a Salsipuedes, a una junta con el gobierno. Fueron, y era para matarlos.',
        'A las mujeres y a los hijos los trajeron a pie hasta Montevideo y los repartieron por las casas.',
        'Rivera los conocía por el nombre. Preguntá por qué fueron confiados y ahí tenés.',
      ] : [
        'Gente de acá, de antes que las vacas y que nosotros. Andan para el norte, con sus tolderías.',
        'Cambian caballos, tratan cuando les conviene y pelean cuando les cierran el campo. ¿Vos qué harías?',
        'Les prometen paz y les corren los límites. Si vas, andá con respeto. Son gente, no un cuento de fogón.',
      ],
    },
    {
      id: 'paisano-frontera', pregunta: '¿Qué hay para la frontera?',
      dice: (c) => {
        if (c.t < 1801.65) return [
          'Portugueses. La raya la pusieron en un papel, y el papel no salió a recorrerla.',
          'Para allá se van cueros y ganado, y de allá vienen caña y tabaco. Todo de noche, qué casualidad.',
        ];
        if (c.t < 1816.6) return [
          'Los portugueses se quedaron con las Misiones. La raya se corre, y siempre para el mismo lado.',
          'Hay guaraníes que dejaron aquellos pueblos y se vinieron. Saben de oficios más que yo de vacas.',
        ];
        if (c.t < 1825.3) return [
          '¿Qué frontera? Los portugueses, o brasileros, como gustes, están de este lado.',
        ];
        if (c.t < 1828.66) return [
          'Guerra. Tropa que va, tropa que viene, y las dos comen vaca ajena.',
        ];
        return [
          'Paz, dicen. La raya la vuelven a dibujar señores que no la van a cruzar nunca.',
        ];
      },
    },
    {
      id: 'paisano-rumores', pregunta: '¿Qué se anda diciendo?',
      dice: (c) => {
        if (c.t < 1811) return [
          'Que andan armando Blandengues para correr la campaña. Toman hasta a los que corrían ayer.',
          c.elegir([
            'Que hay quien pasó tropas enteras para el lado portugués sin mojar el recado. Habladurías.',
            'Que en el monte hay plata enterrada. Si la hubiera, el que lo cuenta no andaría de a pie.',
          ]),
        ];
        if (c.t < 1820.66) return [
          'Que se levantó medio mundo y que el otro medio está viendo para qué lado conviene.',
          'Lo oí de un chasque, que lo oyó de otro. Para cuando llega acá ya creció.',
        ];
        if (c.t < 1825.3) return [
          'Que Artigas está en Paraguay y que vuelve. Lo segundo lo dicen bajito.',
        ];
        if (c.t >= 1839.2) return ['Que hay que andar con dos divisas en la bolsa y acordarse de cuál va en cada estancia.'];
        if (c.t >= 1836.7) return ['Que ahora la gente se mira el sombrero antes que la cara. Blanco o colorado, según el pago.'];
        if (c.t >= 1828.66) return ['Que Rivera y Lavalleja no se pueden ver. Y que los dos quieren la misma silla.', 'Que los estancieros piden orden. Cuando piden orden, hay que saber dónde está el caballo.'];
        return [
          'Que Lavalleja junta gente. Y que el que tenga caballo, mejor que lo tenga a mano.',
        ];
      },
    },
    {
      id: 'paisano-yarara', pregunta: '¿Hay víboras por acá?',
      dice: () => [
        'En los pajonales. Yo paso de a caballo, que es la manera más elegante de no enterarse.',
        'De a pie, mirá donde pisás. Si el pasto se mueve solo, no es cortesía.',
      ],
    },
    {
      id: 'paisano-perros', pregunta: '¿Qué pasa con los perros sueltos?',
      dice: () => [
        'Cimarrones. Fueron de alguien, ellos o sus abuelos. Ahora andan en jauría y no reconocen a nadie.',
        'De noche, fuego. Y si aúllan cerca, no te quedes a discutir a pie.',
      ],
    },
  ],
};

// --- Eusebio, carneador: cuenta mientras tajea. Vos. ---

const CARNEADOR: Persona = {
  nombre: 'Eusebio, el carneador',
  saludos: [
    'Arrimate. Si vas a mirar, agarrá una pata, que miro mejor.',
    'Buenas. No te doy la mano porque te la dejo a la miseria.',
    'Llegaste a la hora justa: queda trabajo.',
  ],
  conocido: {
    normal: [
      '¡{n}! Agarrá una pata, que ya sabés cuál.',
      '{n}, llegás justo. Siempre justo después de lo pesado.',
      'Eh, {n}. El cuchillo tiene filo y yo, ganas de charla.',
    ],
    carneada: '¡{n}! Desde aquella carneada que no veo sujetar así. Ni tan mal.',
    veneno: '¡{n}, largá todo! Eso es picadura. A lo de Sabina, caminando.',
    herida: '{n}, con ese tajo no me tocás la carne. Vendate.',
    mojado: '{n}, chorreando no me servís. Arrimate al fuego.',
    desvestido: '{n}, venís con poca ropa. Menos para lavar.',
    noche: '{n}, ya se carneó y ya es de noche. Comé y callate.',
    lluvia: 'Con esta agua, {n}, cuidado los dedos. Los míos, sobre todo.',
    famaBuena: '{n}, me dicen que andás cumpliendo. Te guardé un cuchillo afilado.',
    famaMala: 'Vos, {n}. Caradura. Comé si querés, pero el cuchillo no te lo presto.',
    buscado: '¡La pucha, {n}! Con la partida atrás y venís a mi fogón.',
    difunto: '{n}, dos años sin {d}. Por lo menos tiene cruz. Acá se sujetaba bien.',
    perdido: 'Que cruzó al lado portugués, que anda de tropa... De {d} no se supo más, {n}.',
  },
  repetido: ['Ya te lo dije, pero tenés las manos ocupadas y la oreja libre. Ahí va.', '¿Otra vez? Bueno, mientras afilo.'],
  desconocido: 'Eso preguntáselo a otro. Yo de acá, del cuchillo, no me muevo.',
  nota: {
    veneno: '¡Largá todo! Eso es picadura. A lo de Sabina, y caminando, no corriendo.',
    herida: 'Con ese tajo no me tocás la carne. Vendate primero.',
    mojado: 'Estás chorreando. Arrimate al fuego, que temblando de chucho no me servís.',
    buscado: 'Si te andan buscando, comé de espaldas al camino. O mejor, de frente.',
    desvestido: 'Venís con poca ropa. Para mancharse menos, no es mala idea.',
    noche: 'De noche no se carnea. Se come lo que se carneó.',
    lluvia: 'Con agua se resbala el cuchillo. Ojo con los dedos.',
    famaBuena: 'Dicen que sos de dar una mano. Acá siempre falta una.',
    famaMala: 'Dicen cosas de vos. Acá el cuchillo lo tengo yo.',
  },
  temas: [
    {
      id: 'carneador-faena', pregunta: '¿Cómo se carnea?',
      dice: () => [
        'Primero sujetarla bien. Después degollar de un solo corte, que no sufra de más.',
        'Se cuerea, se abre y se despieza. Sin apuro y sin parar: el que para, enfría la mano.',
      ],
    },
    {
      id: 'carneador-cuero', pregunta: '¿Cómo cuido el cuero?',
      dice: () => [
        'La hoja casi acostada, rozando. Si la clavás, sale con ventanas.',
        'Después se estaquea, bien tirante, y a secar. Cuero arrugado, plata arrugada.',
      ],
    },
    {
      id: 'carneador-tiempo', pregunta: '¿Cuándo conviene carnear?',
      dice: (c) => [
        'Con frío, si se puede. La carne aguanta y las moscas tienen otros compromisos.',
        c.f.estacion === 'verano' ? 'Con este calor, lo que no se asa hoy se sala hoy. Mañana es de los caranchos.'
          : c.f.estacion === 'invierno' ? 'Ahora es lo mejor. Se trabaja con los dedos duros, pero nada se pierde.'
            : 'Ahora va bien, ni mucho calor ni mucho hielo.',
      ],
    },
    {
      id: 'carneador-caza', pregunta: '¿Qué se caza por acá?',
      dice: () => [
        'Tatú y mulita, a mano y agachado: si te sienten, se entierran, y hay que cavar.',
        'El peludo sale de noche. Con perro es otra cosa.',
        'El chancho cimarrón no dispara: embiste. Corréte de costado y entrale cuando queda cansado.',
      ],
    },
    {
      id: 'carneador-lazo', pregunta: '¿Cómo se usa el lazo?',
      dice: () => [
        'Revoleá sin apuro y soltá cuando sientas el peso justo. Ni antes por ansioso ni después.',
        'Si la errás, la vaca se va ofendida. Dejala que se le pase antes de arrimarte.',
      ],
    },
    {
      id: 'carneador-dueno', pregunta: '¿De quién era esta vaca?',
      dice: () => [
        'De nadie que haya venido a reclamar, hasta ahora.',
        'Mirá siempre la marca antes de enlazar. Con marca, los peones no preguntan: apuntan.',
      ],
    },
    {
      id: 'carneador-vida', pregunta: '¿Siempre hiciste esto?',
      dice: () => [
        'Fui a las vaquerías. Matábamos para sacar el cuero y la carne quedaba tirada en el campo.',
        'Acá por lo menos se come. Lo otro daba plata, a otros.',
      ],
    },
  ],
};

// --- Rosa, carneadora: manda en el fogón y no pierde de vista a nadie. Vos. ---

const CARNEADORA: Persona = {
  nombre: 'Rosa, la carneadora',
  saludos: [
    'Buenas. Acá come el que ayuda, y el que no, también, pero después.',
    'Pasá. Cuidado con el charco, que no es de agua.',
    'Justo me faltaban dos manos. ¿Traés las tuyas?',
  ],
  conocido: {
    normal: [
      '¡{n}! Sentate, que algo quedó en el fuego.',
      'Volvió {n}. Escondan las achuras.',
      '{n}, soplá ese fuego mientras me contás.',
    ],
    carneada: '{n}, desde que nos diste una mano tenés lugar en este fogón.',
    veneno: '¡{n}, sentate ya! Eso es picadura. Que te lleven a lo de Sabina.',
    herida: '{n}, así no. Atate esa herida antes de arrimarte a la carne.',
    mojado: '{n}, colgá esa ropa junto al fuego antes de que críe sapos.',
    desvestido: '{n}, ¿y el resto de la ropa? Bueno, lejos de la grasa.',
    noche: '{n}, a esta hora. Hay brasa y un hueso, arreglate.',
    lluvia: 'Arrimate, {n}. Con esta lluvia el fuego se comparte.',
    famaBuena: '{n}, me dijeron que cumplís. Para vos, el pedazo bueno.',
    famaMala: '¡Andá a la porra, {n}! Con lo que me contaron, comés último.',
    buscado: '¡Qué lo parió, {n}! Preguntaron por vos. Comé rápido y por atrás.',
    difunto: '{n}, a la cruz de {d} le llevé flores del campo. Dos años, mirá.',
    perdido: '{n}, a veces oigo el paso de {d}. Pero no: no se supo más.',
  },
  repetido: ['Te lo repito, pero a la segunda se escucha revolviendo la olla.', 'Ya lo hablamos. No importa, escuchá.'],
  desconocido: 'Mirá, de eso no te sabría decir. De sal y de fuego, preguntá lo que quieras.',
  nota: {
    veneno: '¡Sentate ahí! Te picó algo. Que te lleven a lo de Sabina, no vayas corriendo.',
    herida: 'Te lastimaste el cuero, y no el de la vaca. Atate eso ya.',
    mojado: 'Colgá esa ropa junto al fuego. Puesta te va a secar recién para Pascua.',
    buscado: 'Hubo preguntas por vos. Acá no se entrega a nadie con la boca llena.',
    desvestido: 'Acá ya vimos de todo. Igual, no te arrimes mucho a la grasa caliente.',
    noche: 'Es de noche. Quedate cerca del fuego, que lo demás no se ve.',
    lluvia: 'Con esta lluvia el fuego pide paciencia y leña seca.',
    famaBuena: 'Me dijeron que cumplís. Hoy te toca un pedazo mejor.',
    famaMala: 'Tengo oídas cosas. Comé, que después miro si cuento los cubiertos.',
  },
  temas: [
    {
      id: 'carneadora-charque', pregunta: '¿Cómo se hace el charque?',
      dice: (c) => [
        'Cortás en lonjas finas, salás sin mezquinar y colgás al aire, lejos de los perros.',
        c.lluvia ? 'Hoy no, que con esta humedad se echa a perder. Se espera el sol.'
          : 'Con sol y viento queda duro como suela y aguanta el viaje.',
      ],
    },
    {
      id: 'carneadora-asado', pregunta: '¿Cómo se asa bien?',
      dice: () => [
        'Fuego hecho brasa, la carne cerca pero no encima, y no la andés tocando.',
        'Cruda se come si no hay otra. Asada dura más y la barriga protesta menos.',
      ],
    },
    {
      id: 'carneadora-achuras', pregunta: '¿Qué son las achuras?',
      dice: () => [
        'Lo de adentro: riñones, chinchulines, mollejas. El que desprecia no sabe lo que deja.',
        'Se comen primero, que no esperan. La carne sí tiene paciencia.',
      ],
    },
    {
      id: 'carneadora-ropa', pregunta: '¿Cómo secás la ropa?',
      dice: () => [
        'Colgada junto al fogón, ni tan cerca que se chamusque ni tan lejos que ni se entere.',
        'Y una muda guardada, si tenés. El que anda mojado todo el día termina en lo de Sabina.',
      ],
    },
    {
      id: 'carneadora-gente', pregunta: '¿Quién viene a las carneadas?',
      dice: () => [
        'Vecinos, peones, algún guaraní de las Misiones que trabaja mejor que todos estos juntos.',
        'Morenos libres, criollos, algún portugués perdido. Con un cuchillo en la mano se habla igual.',
      ],
    },
    {
      id: 'carneadora-vida', pregunta: '¿Y vos cómo aprendiste?',
      dice: () => [
        'Mirando a mi madre. Cuando los hombres se van, el campo no se carnea solo.',
        'El rancho, los gurises y la marca los sostengo yo. Que no te cuenten que las mujeres ceban y nada más.',
      ],
    },
  ],
};

// --- Candelaria, chacarera: canaria, lleva las cuentas de la viña. Vos. ---

const CHACARERA: Persona = {
  nombre: 'Candelaria, la chacarera',
  saludos: [
    'Buenas. Si venís a pisar uva, primero lavate los pies.',
    'Decí rápido, que la viña no se poda con la charla.',
    'Buen día. Mirá las parras, pero con las manos quietas.',
  ],
  conocido: {
    normal: [
      '{n}. Justo pensaba en quién iba a cargar el canasto.',
      'Volvió {n}. Escondo las pasas y te atiendo.',
      '¡{n}! Probá este arrope y decime si le falta.',
    ],
    carneada: '{n}, me dicen que estuviste de carneada. Acá la sangre es de uva.',
    veneno: '¡Dios mío, {n}, te picó! Andá con Sabina, al tranco. Yo le rezo a alguien.',
    herida: '{n}, no sangres arriba de la uva. Vendate.',
    mojado: '{n}, chorreando no entrás al lagar. Secate.',
    desvestido: '{n}, con menos ropa no se cosecha más rápido.',
    noche: '{n}, a estas horas la uva duerme. Yo quería.',
    lluvia: 'Con esta agua, {n}, la uva se hincha y el vino sale flojo.',
    famaBuena: '{n}, se habla bien de vos. Veremos cuando toque cargar.',
    famaMala: 'Ah, {n}. Las manos donde yo las vea.',
    buscado: '¡{n}! Preguntaron por vos. En mi viña no quiero tiros.',
    difunto: '{n}, a la cruz de {d} le llevé una hoja de parra.',
    perdido: '{n}, de {d} no se supo más. Guardé una damajuana, por las dudas.',
  },
  repetido: ['Ya lo dije. La uva no repite, pero yo sí.', 'Otra vez. Menos mal que el vino tiene paciencia.'],
  desconocido: 'De eso no sé. De parras y de cuentas, preguntá.',
  nota: {
    veneno: '¡Te picó algo! Quieto. A lo de Sabina, y sin correr.',
    herida: 'Estás lastimado. Atate eso antes de tocar nada.',
    mojado: 'Venís hecho sopa. El fogón está para algo.',
    buscado: 'Te andan buscando. Lo que quieras decir, decilo corto.',
    desvestido: 'Andás con poca ropa. El sol de la viña no perdona.',
    noche: 'Es de noche. A esta hora se descansa, no se visita.',
    lluvia: 'Con lluvia no se corta: la uva mojada se echa a perder.',
    famaBuena: 'Me contaron que sos de cumplir. Acá se cumple cargando.',
    famaMala: 'Se cuentan cosas de vos. Las pasas están contadas.',
  },
  temas: [
    {
      id: 'chacarera-canarias', pregunta: '¿De dónde vinieron?',
      dice: () => [
        'De Canarias, los míos. Islas con viento, piedra y poca agua. Acá sobra pasto y faltan brazos.',
        'Nos dicen canarios a todos los de chacra. Algunos ni vieron el mar.',
      ],
    },
    {
      id: 'chacarera-vina', pregunta: '¿Cómo se cuida una viña?',
      dice: (c) => [
        'Poda, atada y paciencia. La hormiga, el pájaro y la vaca ajena opinan distinto.',
        c.f.estacion === 'invierno' ? 'Ahora duerme. Es cuando se poda, con los dedos duros.' : 'Se le mira la hoja todos los días. La parra avisa antes que la gente.',
      ],
    },
    {
      id: 'chacarera-vendimia', pregunta: '¿Cuándo es la vendimia?',
      dice: (c) => [
        'De febrero a abril, cuando la uva está dulce. Se corta, se carga al lagar y se pisa.',
        c.f.mes >= VENDIMIA.desdeMes && c.f.mes <= VENDIMIA.hastaMes ? 'Ahora es. De día, si querés anotarte, avisame.' : 'Ahora no es. Volvé cuando apriete el calor.',
        'Sin apuro y a compás. El que corta atolondrado se lleva el dedo.',
      ],
    },
    {
      id: 'chacarera-tiempo', pregunta: '¿Por qué demora el vino?',
      dice: () => [
        'Porque hierve solo, sin fuego, y hasta que no se calma no es vino.',
        'El que lo apura toma vinagre. Tres días acá, y todavía es vino joven y mal educado.',
      ],
    },
    {
      id: 'chacarera-cuentas', pregunta: '¿Quién manda en la chacra?',
      dice: () => [
        'Las cuentas las llevo yo. Domingo manda en el lagar, mientras no se entere de que no.',
        'Quiero vender en la ciudad sin intermediario. El pulpero quiere lo contrario, qué raro.',
      ],
    },
    {
      id: 'chacarera-vender', pregunta: '¿Qué se hace con el vino?',
      dice: () => [
        'Se toma poco, se vende algo y se regala a quien conviene tener de amigo.',
        'Mosquera lo paga según cómo salga. Vino mal pisado, precio mal pisado.',
      ],
    },
  ],
};

// --- Domingo, chacarero: callado, del lagar, desconfía del cielo. Usted. ---

const CHACARERO: Persona = {
  nombre: 'Domingo, el chacarero',
  saludos: [
    'Buenas. Si viene a mirar, hay un banco. Si viene a ayudar, no.',
    'Diga. El lagar escucha y yo también, un poco.',
    'Buen día. Cuidado con las avispas, que no saludan.',
  ],
  conocido: {
    normal: [
      '{n}. Pase. Los pies, limpios.',
      'Buenas, {n}. El lagar preguntó por usted. Poco.',
      '{n}. Hum. Bueno. Me alegra. Agarre un racimo.',
    ],
    carneada: '{n}, anduvo de carneada. Acá por lo menos la uva no patea.',
    veneno: '¡{n}, picadura! A lo de Sabina, despacito.',
    herida: '{n}, está lastimado. Siéntese lejos del mosto.',
    mojado: '{n}, se me va a aguar el vino. Séquese.',
    desvestido: '{n}, para pisar uva alcanza con las patas. El resto, vestido.',
    noche: '{n}, de noche. El vino trabaja; yo, no.',
    lluvia: 'Llueve, {n}. Yo había dicho que no iba a llover.',
    famaBuena: '{n}, me hablan bien de usted. Raro, pero me alegra.',
    famaMala: '{n}. Hum. Deje la puerta como la encontró.',
    buscado: '{n}, lo buscan. Yo estoy mirando para otro lado.',
    difunto: '{n}, pasé por la cruz de {d}. Pisaba parejo.',
    perdido: '{d} me quedó debiendo una mano de truco, {n}. Ni eso: no se supo más.',
  },
  repetido: ['Ya se lo dije. Bueno, hablo poco, algo se repite.', 'Otra vez lo mismo. Como la poda.'],
  desconocido: 'De eso no sé. Y lo que no sé, no lo piso.',
  nota: {
    veneno: '¡Picadura! Quieto y a lo de Sabina.',
    herida: 'Sangra. Atese eso, haga el favor.',
    mojado: 'Está empapado. Junto al fuego, ande.',
    buscado: 'Preguntan por usted. No me cuente por qué.',
    desvestido: 'Poca ropa. Allá usted y los mosquitos.',
    noche: 'Es de noche. Hable bajo, que el perro tiene el sueño liviano.',
    lluvia: 'Con lluvia no se corta. Se toma mate y se protesta.',
    famaBuena: 'Dicen que da una mano. Acá se aceptan dos.',
    famaMala: 'Dicen cosas. Yo cuento las damajuanas.',
  },
  temas: [
    {
      id: 'chacarero-lagar', pregunta: '¿Para qué el cuero con patas?',
      dice: () => [
        'El lagar. Ahí se pisa la uva y el mosto cae abajo. Un buey lo dio, mal de su grado.',
        'Pisar parejo. Si salta, está bailando, no pisando.',
      ],
    },
    {
      id: 'chacarero-tiempo', pregunta: '¿Y para qué esperar?',
      dice: () => [
        'El mosto hierve, se asienta y se aclara. Nada de eso se hace a los gritos.',
        'Mi padre probaba antes de tiempo. Conoció muy bien el excusado.',
      ],
    },
    {
      id: 'chacarero-cielo', pregunta: '¿Va a llover?',
      dice: (c) => [
        c.lluvia ? 'Está lloviendo. Esa la acierto.' : 'Puede que sí, puede que no. Me inclino por equivocarme.',
        'Granizo en febrero, y el año entero se va en una tarde.',
      ],
    },
    {
      id: 'chacarero-canarios', pregunta: '¿Extraña las islas?',
      dice: () => [
        'Yo nací de este lado. Extraño las islas que me contaron, que son mejores.',
        'Mi madre guardaba la llave de una casa de allá. La casa, quién sabe.',
      ],
    },
    {
      id: 'chacarero-sarmiento', pregunta: '¿Se puede plantar una parra?',
      dice: () => [
        'Con un sarmiento bien cortado, tierra suelta y agua al principio.',
        'Da a los tres años. El apurado que plante zapallos.',
      ],
    },
    {
      id: 'chacarero-ladrones', pregunta: '¿Le han robado alguna vez?',
      dice: () => [
        'Uva, siempre. Los pájaros no piden permiso y algunos cristianos tampoco.',
        'Por eso el perro. Ladra a todos, incluso a mí. Es parejo.',
      ],
    },
  ],
};

// --- Anselmo, puestero: vive solo al este y cuida tierra ajena. Vos. ---

const PUESTERO: Persona = {
  nombre: 'Anselmo, el puestero',
  saludos: [
    'Buenas. Hace días que no hablo con nadie, así que sin apuro, pero sin pasarse.',
    '¿Perdido? Acá no llega nadie a propósito.',
    'Buenas. El perro ya te olió. Yo todavía estoy viendo.',
  ],
  conocido: {
    normal: [
      '{n}. Arrimate, que el agua está por hervir.',
      'Buenas, {n}. Ya te había contado dos veces las vacas.',
      'Ladró contento el perro. Eras vos, {n}.',
    ],
    carneada: '{n}, supe de la carneada. A mí no me invitan: queda lejos, dicen.',
    veneno: 'Eso es yarará, {n}. Queda lejos Sabina. Salí ahora, sin apurar el paso.',
    herida: '{n}, venís herido. Atate, que acá no hay quien te cargue.',
    mojado: '{n}, empapado. Arrimate al fuego, que la leña es mía y sobra.',
    desvestido: '{n}, te falta ropa. Acá no pasa nadie, pero igual.',
    noche: '{n}, de noche y por acá. Casi te tiro con la caldera.',
    lluvia: 'Linda agua, {n}. El techo aguanta. Casi todo el techo.',
    famaBuena: '{n}, hasta acá llegó que sos buena gente. Tarde, como todo.',
    famaMala: '{n}. Me contaron. Lo que mires, miralo desde ahí.',
    buscado: '{n}, pasaron preguntando. Les convidé mate y nada más.',
    difunto: '{n}, a la cruz de {d} le cebo un mate cuando paso.',
    perdido: 'Campié por {d} hasta que se me cansó el caballo, {n}: no se supo más.',
  },
  repetido: ['Eso ya lo hablamos. No importa, así gasto la voz.', 'Otra vez. Bueno, al perro se lo repito más.'],
  desconocido: 'De eso acá no llega noticia. Preguntame por el campo.',
  nota: {
    veneno: '¡Picadura! A lo de Sabina, caminando. Es lejos, no pierdas tiempo.',
    herida: 'Estás sangrando. Apretá ahí.',
    mojado: 'Chorreás. Secate antes de que te agarre el chucho.',
    buscado: 'Andan atrás tuyo. Yo cuido tierra, no gente. Igual, ojo.',
    desvestido: 'Poca ropa para el viento de acá.',
    noche: 'De noche se ven luces en el campo. No todas son de cristiano.',
    lluvia: 'Con agua las vacas se arriman. Yo también.',
    famaBuena: 'Algo bueno oí. Acá las noticias llegan cansadas.',
    famaMala: 'Algo feo oí. Acá el perro es mío.',
  },
  temas: [
    {
      id: 'puestero-solo', pregunta: '¿No te cansás de estar solo?',
      dice: () => [
        'Me cansa la gente. Solo, por lo menos, sé quién dejó la tranquera abierta.',
        'Algún domingo hablo de más. Hoy puede ser uno.',
      ],
    },
    {
      id: 'puestero-tierra', pregunta: '¿De quién es esta tierra?',
      dice: () => [
        'De uno que la tiene en un papel. Yo la tengo abajo de las patas.',
        'Le cuido las vacas a cambio de rancho y carne. Sueldo, cuando se acuerda.',
      ],
    },
    {
      id: 'puestero-papel', pregunta: '¿Y si alguien se instala?',
      dice: () => [
        'Tarde o temprano cae uno con un papel. Se le paga, se le conversa o se le dice que no.',
        'El que dice que no, que cuide el techo. Vuelven con gente.',
      ],
    },
    {
      id: 'puestero-plan', pregunta: '¿Pensás quedarte siempre?',
      dice: () => [
        'Junto para unas vacas mías. Voy por la primera, que todavía es ternera y ajena.',
        'Un pedazo de campo con mi marca. No se lo digas al patrón, que se ríe.',
      ],
    },
    {
      id: 'puestero-luz', pregunta: '¿Qué es la luz mala?',
      dice: () => [
        'Una luz baja sobre el campo, de noche. Te arrimás y se corre.',
        'Dicen que es un alma. Dicen que son huesos. Yo digo buenas noches y sigo.',
        'El que la sigue agachado llega más cerca. Y a veces cava.',
      ],
    },
    {
      id: 'puestero-perros', pregunta: '¿Y tu perro?',
      dice: () => [
        'Lo gané con carne, un pedazo por día. Al tercero ya se creía dueño.',
        'Hay uno bayo suelto por el sudoeste. Arrimate agachado o quieto, y con algo para convidar.',
      ],
    },
  ],
};

const GENTE: Record<QuienVecino, Persona> = {
  curandera: SABINA, pulpero: PULPERO, paisano: PAISANO, carneador: CARNEADOR, carneadora: CARNEADORA,
  puestero: PUESTERO, chacarera: CHACARERA, chacarero: CHACARERO,
};

/** Desde 1850 los mismos puestos los tiene otra gente. */
export { otraGente };
const quienEsta = (quien: QuienVecino): Persona => (otraGente() ? GENTE_DESPUES : GENTE)[quien];
export const nombreDe = (quien: QuienVecino): string => quienEsta(quien).nombre;
/** Sin el oficio: «Sabina», «el paisano». */
export const nombreCorto = (quien: QuienVecino): string => { const n = nombreDe(quien).split(',')[0]!; return n.startsWith('El ') ? `el ${n.slice(3)}` : n; };

// --- Lo que se acuerdan de vos ---

export type Trato = { amigo: string; regalo: string; putea: string; niega: string; robo: string; baile: string };

const TRATOS_ANTES: Record<QuienVecino, Trato> = {
  curandera: {
    amigo: '{n}, sentate. Para vos siempre hay agua caliente.',
    regalo: 'Tomá estos yuyos, {n}. Usalos antes de necesitarme.',
    putea: 'Vos. Qué lo parió. Pedí lo que sea y andate.',
    niega: 'Curar, curo a cualquiera. Hablar, no hablo con vos.',
    robo: 'El que roba al vecino después pide yuyos. Acordate.',
    baile: 'Bailar no bailo, {n}. Miro quién se va a torcer el tobillo.',
  },
  pulpero: {
    amigo: '{n}, mi cliente preferido. No se lo diga a los otros.',
    regalo: 'Galleta por la casa, {n}. No la anoto. Me duele, pero no la anoto.',
    putea: 'Usted tiene una cara... Plata primero y después respira.',
    niega: 'Con usted no hay trato. Ni fiado, ni contado, ni nada.',
    robo: 'Se cuentan las manos que andan en arcones ajenos. Las suyas, dos.',
    baile: 'Vine por la carne, {n}. El vino ajeno sabe mejor.',
  },
  paisano: {
    amigo: '¡{n}, hermano! El caballo y yo te estábamos esperando.',
    regalo: 'Llevate galleta, {n}. A caballo regalado, galleta regalada.',
    putea: 'Mirá quién. Andá a la porra, que me espantás el caballo.',
    niega: 'No te conozco. Y el caballo tampoco.',
    robo: 'Dicen que visitás casas sin que te inviten. Feo, che.',
    baile: '¡Lindo baile, {n}! Yo bailo sentado, que se cansa menos.',
  },
  carneador: {
    amigo: '¡{n}! El mejor pedazo es tuyo. Después del mío.',
    regalo: 'Llevate esta carne, {n}. Fresca de hoy, o de ayer a lo sumo.',
    putea: 'Vos, caradura. Lejos del cuchillo.',
    niega: 'Seguí de largo. Tengo las manos ocupadas y las ganas no.',
    robo: 'El que roba un arcón roba cualquier cosa. Yo cuento los cuchillos.',
    baile: '¡Qué asado, {n}! Lo hubiera hecho mejor, pero qué asado.',
  },
  carneadora: {
    amigo: '{n}, vení, que te guardé del bueno.',
    regalo: 'Tomá esta carne asada, {n}. Y no digas que no te cuido.',
    putea: 'Mirá quién tiene hambre ahora. Qué descaro.',
    niega: 'En mi fogón no. Andá a comer a otra parte.',
    robo: 'En este pago todo se sabe. Lo del arcón también.',
    baile: 'Bailá, {n}, que para juntar los platos estoy yo. Mentira: vos.',
  },
  puestero: {
    amigo: '{n}. Me alegra que vengas. No lo repito.',
    regalo: 'Llevate leña, {n}. Acá sobra y me hace compañía poco.',
    putea: 'Rajá de acá. Solo estaba mejor.',
    niega: 'Ni mate ni palabra. Seguí.',
    robo: '¡Vos me abriste el arcón! Con lo poco que hay, la gran siete.',
    baile: 'Tanta gente junta, {n}. Me va a durar el susto un mes.',
  },
  chacarera: {
    amigo: '¡{n}! Entrá, que sos de la casa. De la viña, al menos.',
    regalo: 'Una damajuana para vos, {n}. De la buena. Traé el envase.',
    putea: '¡Fuera de mis parras, sinvergüenza!',
    niega: 'Con vos no hay viña, ni vino, ni buen día.',
    robo: 'Metiste la mano en mi arcón. Las cuentas las llevo yo, y esa está anotada.',
    baile: 'El vino está flojo, {n}. Menos mal que no es mío. ¿O sí?',
  },
  chacarero: {
    amigo: '{n}, mi amigo. Ya está, lo dije.',
    regalo: 'Unos sarmientos, {n}. Plántelos y no los ahogue.',
    putea: 'Usted. Hum. Mal bicho.',
    niega: 'No. A usted, no.',
    robo: 'Me revolvió la casa. Candelaria no habla de otra cosa. Yo tampoco.',
    baile: 'Yo no bailo, {n}. Esto es que se me durmió una pierna.',
  },
};

const TRATOS_DESPUES = TRATO_DESPUES(TRATOS_ANTES);
const tratosDe = (quien: QuienVecino): Trato => (otraGente() ? TRATOS_DESPUES : TRATOS_ANTES)[quien];

/** Cuánto duran frescos un obsequio y un agravio. */
const RECIEN = 60;
const QUEJA = 3 * MINUTOS_DIA;

const robado = (m: Mundo, quien: QuienVecino): boolean => m.hechos.some((h) => h.quien === quien && h.que === 'robo' && m.minuto - h.minuto < QUEJA);

/** Lo que sale del trato que te tienen: no te atiende, recién te dio algo, te putea o te trata de amigo. null: como siempre. */
export function saludoTrato(m: Mundo, quien: QuienVecino): string | null {
  const t = tratosDe(quien), trato = m.trato[quien];
  const regalo = m.regalos[quien];
  const frase = trato <= TRATO.niega ? t.niega
    : robado(m, quien) ? t.robo
      : trato < TRATO.putea ? t.putea
        : regalo !== undefined && m.minuto - regalo < RECIEN ? t.regalo
          : trato >= TRATO.amigo ? t.amigo : null;
  return frase?.replace('{n}', () => m.nombre) ?? null;
}

const RUMORES: Record<Mundo['hechos'][number]['que'], string> = {
  ayuda: 'Que anduviste dando una mano en la carneada. Sujetando, dicen.',
  regalo: 'Que andás repartiendo cosas. Si sobra algo, acordate de este rumor.',
  robo: 'Que alguien revolvió un arcón ajeno, y que se te parecía bastante.',
  saqueo: 'Que te vieron revisando a un finado. Al finado no le preguntaron.',
  baile: 'Que hubo baile en tu rancho. El que no fue dice que fue.',
  minga: 'Que te levantaron una obra entre varios. Vos cebabas, dicen.',
  pelea: 'Que en tu baile volaron los sombreros. Cada cual cuenta que ganó.',
  vendimia: 'Que anduviste pisando uva en la chacra. Con las patas limpias, espero.',
  faena: 'Que arrimaste el hombro en una faena. Y que después del asado seguías ahí.',
  casorio: 'Que te casaste. Unos dicen que ya era hora; otros, que pobre gente.',
};

/** Lo último que se anda contando de vos. */
function rumores(m: Mundo): string[] {
  const nuevos = [...new Set([...m.hechos].reverse().map((h) => h.que))].slice(0, 2);
  const deuda = cuentoDeuda(m, PUESTOS.paisano);
  return [...nuevos.map((q) => RUMORES[q]), ...(deuda ? [deuda] : [])];
}

/** Lo que dice el del papel al llegar. */
export function fraseVisita(m: Mundo): string {
  if (m.tierra.negada) return 'Ya hablamos. Esta vez vine acompañado.';
  const pide = m.visita?.pide ?? DUENO.pide;
  if (m.fama >= 30) return `Me hablan bien de usted. Igual, el campo tiene dueño: ${reales(pide)}.`;
  if (m.fama <= -30) return `Así que este es el rancho. El campo tiene dueño. ${reales(pide)}, y rápido.`;
  return `Buenas. Este campo tiene dueño, y acá dice que no es usted. Son ${reales(pide)}.`;
}

/** Cómo viene la pelea del baile. */
export function frasePelea(m: Mundo): string[] {
  const [a, b] = (m.baile?.invitados ?? []).map((q) => nombreDe(q).split(',')[0]!);
  if (!a || !b) return ['Se armó una pelea junto al fuego.'];
  return [`${a} y ${b} se trenzaron junto al fuego.`, 'Una versión dice que fue por una copla. La otra, por una costilla.', 'La guitarra paró. Te miran a vos.'];
}

// --- El que no volvió ---

const CORRAL = OBJETOS.filter((o) => o.tipo === 'corral');
const medio = (valores: number[]): number => (Math.min(...valores) + Math.max(...valores)) / 2;

/** Lugares que cualquiera del pago conoce, con su "de". */
const LUGARES: readonly (Punto & { de: string })[] = [
  { ...PUESTOS.pulpero, de: 'de la pulpería' },
  { ...PUESTOS.curandera, de: 'del rancho de Sabina' },
  { ...CARNEADA, de: 'del claro de las carneadas' },
  { ...PASO, de: 'del paso del arroyo' },
  { x: medio(CORRAL.map((o) => o.x)), y: medio(CORRAL.map((o) => o.y)), de: 'del corral' },
  { ...OBJETOS.find((o) => o.tipo === 'rancho' && o.variante === 1)!, de: 'de la estancia' },
  { ...CASAS[0], de: 'de la chacra' },
  { ...CASAS[1], de: 'del puesto' },
];
const CERCA = 110;

/** Dónde quedó, contado desde el lugar conocido más a mano. El norte es arriba. */
function paraje(p: Punto): string {
  const lejos = (q: Punto): number => Math.hypot(p.x - q.x, p.y - q.y);
  const cerca = LUGARES.reduce((a, b) => (lejos(b) < lejos(a) ? b : a));
  const lugar = { ...cerca, de: cerca.de.replace('Sabina', nombreCorto('curandera')) };
  if (lejos(lugar) < CERCA) return `cerca ${lugar.de}`;
  if (distancia(ARROYO, p.x, p.y) < CERCA) return 'por la orilla del arroyo';
  const dx = p.x - lugar.x, dy = p.y - lugar.y;
  const rumbo = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'este' : 'oeste') : (dy > 0 ? 'sur' : 'norte');
  return `al ${rumbo} ${lugar.de}`;
}

/** El cuerpo sin enterrar más nuevo, si hay. */
const perdido = (m: Mundo): Tumba | undefined => m.tumbas.findLast((t) => !t.enterrada);

const PREGUNTA_PERDIDO = 'paisano-difunto';

/** Los temas de siempre y, mientras haya un cuerpo sin enterrar, la pregunta por esa persona. */
function temasDe(m: Mundo, quien: QuienVecino): readonly Tema[] {
  // A quien detestan no le contestan nada.
  if (m.trato[quien] <= TRATO.niega) return [];
  const fijos = quienEsta(quien).temas;
  const t = quien === 'paisano' ? perdido(m) : undefined;
  return t ? [...fijos, {
    id: PREGUNTA_PERDIDO, pregunta: `¿Qué fue de ${t.nombre}?`,
    dice: () => [
      `De ${t.nombre} no se supo más. Dos años van, o más, y nadie trajo noticia.`,
      `Lo último que vi: iba ${paraje(t.pos)}. De vuelta no pasó.`,
      'Si vas para ese lado, mirá bien el suelo. Y si encontrás algo, no lo dejes así.',
    ],
  }] : fijos;
}

/** Cuánto se habla de la vida anterior: los primeros seis meses de la nueva. */
const DUELO = 6 * MINUTOS_DIA;

/** Se conoce a quien ya preguntó algo o, en la carneada, a quien ayudó. */
function conoce(m: Mundo, quien: QuienVecino): boolean {
  if ((quien === 'carneador' || quien === 'carneadora') && m.vida.ayudas > 0) return true;
  if (quien === 'paisano' && m.sabidos.includes(PREGUNTA_PERDIDO)) return true;
  return quienEsta(quien).temas.some((t) => m.sabidos.includes(t.id));
}

function fraseConocido(m: Mundo, quien: QuienVecino, p: Persona, c: Contexto, difunto: Tumba | undefined): string {
  const k = p.conocido;
  const hay = (e: Estado): boolean => c.estados.includes(e);
  const primero = (['veneno', 'herida', 'buscado', 'famaMala', 'mojado'] as const).find(hay);
  if (primero) return k[primero];
  if (difunto) return difunto.enterrada ? k.difunto : k.perdido;
  if (hay('desvestido')) return k.desvestido;
  const lista = [...k.normal];
  if (m.vida.ayudas > 0) lista.push(k.carneada);
  for (const e of ['noche', 'lluvia', 'famaBuena'] as const) if (hay(e)) lista.push(k[e]);
  return variar(m, quien, c, lista);
}

/** Lo que dice cada uno si llegás en un caballo con marca ajena. */
const AJENO: Record<QuienVecino, string> = {
  curandera: 'Ese caballo no es tuyo. A mí no me cuentes nada.',
  pulpero: 'Buen flete. Átelo atrás, donde no lo vea la partida.',
  paisano: '¿Y ese pingo? Le conozco la marca, y no es la tuya.',
  carneador: 'Lindo bicho. Marca ajena, eh. Yo de cueros entiendo.',
  carneadora: 'Ese animal tiene dueño, y come en otro fogón.',
  puestero: 'Vi esa marca en un rodeo. No me hagas acordar cuál.',
  chacarera: 'A ese caballo lo andan buscando. Sacalo de mis parras.',
  chacarero: 'Hum. Caballo ajeno. No lo ate a mi poste.',
};

/** Una distinta de la última que dijo, sin cambiar dentro de la misma hora. */
const variar = (m: Mundo, quien: QuienVecino, c: Contexto, lista: readonly string[]): string => sinRepetir(m, quien, lista, c.f.dia + c.f.hora);

/** A quien conoce lo saluda por el nombre. Si hay algo urgente a la vista, lo dice primero. */
export function saludo(m: Mundo, quien: QuienVecino): string {
  const p = quienEsta(quien), c = contexto(m);
  if (m.baile?.invitados.includes(quien)) return tratosDe(quien).baile.replace('{n}', () => m.nombre);
  const porTrato = saludoTrato(m, quien);
  // Lo urgente le gana al cariño, no al enojo.
  const apurado = c.estados.some((e) => URGENTES.includes(e));
  if (porTrato && m.trato[quien] < 0) return porTrato;
  const agradece = m.minuto - (m.regalos[quien] ?? -RECIEN) < RECIEN;
  const deuda = apurado || agradece ? null : dichoVecino(m, quien);
  if (deuda) return deuda;
  // De confianza no repite siempre el mismo: alterna con lo de cualquier día.
  if (porTrato && !apurado) {
    const amigo = porTrato === tratosDe(quien).amigo.replace('{n}', () => m.nombre) && conoce(m, quien);
    return amigo ? variar(m, quien, c, [porTrato, ...p.conocido.normal.map((s) => s.replace('{n}', () => m.nombre))]) : porTrato;
  }
  if (!apurado && montado(m)?.robado && m.trato[quien] >= 0) return AJENO[quien];
  if (conoce(m, quien)) {
    const ultima = m.minuto - m.vida.nacio < DUELO ? m.tumbas.at(-1) : undefined;
    // Después de dejar correr los años, la última cruz ya es vieja: de esa nadie da el pésame.
    const difunto = ultima && m.vida.nacio - ultima.minuto < 3 * 12 * MINUTOS_DIA ? ultima : undefined;
    return fraseConocido(m, quien, p, c, difunto).replace('{n}', () => m.nombre).replace('{d}', () => difunto?.nombre ?? '');
  }
  const e = c.estados[0];
  const urgente = e !== undefined && URGENTES.includes(e);
  const apellido = urgente ? null : deLosDe(m, quien);
  if (apellido) return apellido;
  // Lo que no es urgente alterna con el saludo de siempre.
  if (e && (urgente || (c.f.dia + c.f.hora) % 2 === 0)) return p.nota[e];
  return variar(m, quien, c, p.saludos);
}

export const temas = (m: Mundo, quien: QuienVecino): { id: string; pregunta: string }[] =>
  temasDe(m, quien).map(({ id, pregunta }) => ({ id, pregunta }));

export function respuesta(m: Mundo, quien: QuienVecino, id: string): string[] {
  const p = quienEsta(quien);
  const lista = temasDe(m, quien);
  const i = lista.findIndex((t) => t.id === id);
  const tema = lista[i];
  if (m.trato[quien] <= TRATO.niega) return [tratosDe(quien).niega];
  if (!tema) return [p.desconocido];
  const c = contexto(m);
  const sabido = m.sabidos.includes(id);
  const dicho = id === 'paisano-rumores' ? [...tema.dice(c), ...rumores(m)] : tema.dice(c);
  const paginas = sabido ? [c.elegir(p.repetido), ...dicho] : dicho;
  // Lo urgente se dice siempre; lo demás, solo la primera vez y cambiando según el tema.
  const urgente = c.estados.find((e) => URGENTES.includes(e));
  const otro = sabido || !c.estados.length ? undefined : c.estados[i % c.estados.length];
  const nota = urgente ?? otro;
  return nota ? [...paginas, p.nota[nota]] : paginas;
}

/** El alto de los peones. */
export function fraseGrito(m: Mundo): string {
  const c = contexto(m);
  const conVaca = m.vacas.some((v) => v.conDueno && (v.estado === 'enlazada' || v.estado === 'muerta'));
  if (conVaca) return c.elegir(['¡Alto! ¡Soltá esa vaca!', '¡Eh! ¡Esa tiene marca!', '¡Dejá esa vaca ahí!']);
  if (c.noche) return c.elegir(['¡Alto! ¿Quién anda ahí?', '¡Quién vive! ¡No te muevas!']);
  return c.elegir(['¡Alto ahí!', '¡Parate, que te conozco!', '¡No des un paso más!']);
}

const MUERTES: Record<Causa, string> = {
  hambre: 'Murió de hambre.',
  sed: 'Murió de sed.',
  frio: 'El frío de la intemperie pudo más.',
  veneno: 'Murió por la picadura de una yarará.',
  bala: 'Murió de un tiro de la gente de la estancia.',
  sangrado: 'La herida no dejó de sangrar.',
  empacho: 'Murió de un mal de vientre, por carne pasada.',
  enfriado: 'Murió de fiebre, después de enfriarse.',
  arbol: 'Le cayó encima el árbol que estaba talando.',
  caida: 'Murió de una caída del caballo.',
  ahogado: 'Lo llevó el agua.',
  infeccion: 'Se le pudrió una herida mal curada.',
  descompostura: 'Murió de un mal de vientre, por tomar agua mala.',
  pulmonia: 'La fiebre le ganó los pulmones.',
  viruela: 'Se lo llevó la viruela.',
  coral: 'Murió por una víbora de coral que ni le dolió.',
  parto: 'Murió de parto.', lanza: 'Murió de un lanzazo, en la pelea.', metralla: 'Murió de un cañonazo, en la pelea.', colmillo: 'Lo mató un chancho cimarrón.',
};

export const fraseMuerte = (causa: Causa): string => MUERTES[causa];
