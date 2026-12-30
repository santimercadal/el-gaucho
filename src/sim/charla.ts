/**
 * Lo que dice la gente. Puro: no cambia el Mundo ni gasta azar de la partida.
 * Para variar se usa el día y la hora. Los ids de tema no se repiten entre personas,
 * así alcanza con mirar m.sabidos para saber si ya se preguntó.
 */
import { ARROYO, CARNEADA, distancia, OBJETOS, PASO, PUESTOS, type Punto } from './mapa.ts';
import { fechaDe, MINUTOS_DIA, type Fecha } from './tiempo.ts';
import type { Causa, Mundo, QuienVecino, Tumba } from './tipos.ts';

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

type Persona = {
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
    perdido: '{n}, de {d} no se supo más. Dos años que guardo su mate.',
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
    ],
    carneada: '{n}, dicen que estuvo de carneada. Si hay cuero, ya sabe dónde queda la reja.',
    veneno: '¡{n}, eso es mordedura! A lo de Sabina, despacio. En el suelo no me compra.',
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
          : 'Mucha gente de África entró encadenada por ese muelle. Hoy pelea, carga y cose como el que más.',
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
    ],
    carneada: '{n}, me contaron que anduviste de carneada. Y que no estorbaste.',
    veneno: '¡{n}, esa pinta es de picadura! A lo de Sabina, despacio.',
    herida: '{n}, venís sangrando. Atate eso, que la charla espera.',
    mojado: '{n}, ¿venís de nadar o te agarró el cielo? Prendé un fuego.',
    desvestido: 'Andás a lo fresco, {n}. Los mosquitos, agradecidos.',
    noche: 'De noche y por acá, {n}. Menos mal que te reconocí la voz.',
    lluvia: 'Linda agua, {n}. Para mirarla desde un techo que no tengo.',
    famaBuena: '{n}, se habla de vos, y bien. Raro en estos pagos.',
    famaMala: 'Mirá quién viene: {n}. La gran siete. Yo te saludo, pero cortito.',
    buscado: '¡Pucha, {n}! Te andan buscando y vos de paseo. Hablá bajo.',
    difunto: '{n}, pasé por la cruz de {d}. Dos años, y todavía me saco el sombrero.',
    perdido: '{n}, de {d} no se supo más. Salió una mañana y ya van dos años.',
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
      dice: () => [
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
    perdido: '{n}, de {d} no se supo más. Dicen que cruzó al lado portugués. Dicen.',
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
    perdido: '{n}, de {d} no se supo más. Dos años y todavía miro el camino.',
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

const GENTE: Record<QuienVecino, Persona> = {
  curandera: SABINA, pulpero: PULPERO, paisano: PAISANO, carneador: CARNEADOR, carneadora: CARNEADORA,
};

export const nombreDe = (quien: QuienVecino): string => GENTE[quien].nombre;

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
];
const CERCA = 110;

/** Dónde quedó, contado desde el lugar conocido más a mano. El norte es arriba. */
function paraje(p: Punto): string {
  const lejos = (q: Punto): number => Math.hypot(p.x - q.x, p.y - q.y);
  const lugar = LUGARES.reduce((a, b) => (lejos(b) < lejos(a) ? b : a));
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
  const fijos = GENTE[quien].temas;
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
  return GENTE[quien].temas.some((t) => m.sabidos.includes(t.id));
}

function fraseConocido(m: Mundo, p: Persona, c: Contexto, difunto: Tumba | undefined): string {
  const k = p.conocido;
  const hay = (e: Estado): boolean => c.estados.includes(e);
  const primero = (['veneno', 'herida', 'buscado', 'famaMala', 'mojado'] as const).find(hay);
  if (primero) return k[primero];
  if (difunto) return difunto.enterrada ? k.difunto : k.perdido;
  if (hay('desvestido')) return k.desvestido;
  const lista = [...k.normal];
  if (m.vida.ayudas > 0) lista.push(k.carneada);
  for (const e of ['noche', 'lluvia', 'famaBuena'] as const) if (hay(e)) lista.push(k[e]);
  return c.elegir(lista);
}

/** A quien conoce lo saluda por el nombre. Si hay algo urgente a la vista, lo dice primero. */
export function saludo(m: Mundo, quien: QuienVecino): string {
  const p = GENTE[quien], c = contexto(m);
  if (conoce(m, quien)) {
    const difunto = m.minuto - m.vida.nacio < DUELO ? m.tumbas.at(-1) : undefined;
    return fraseConocido(m, p, c, difunto).replace('{n}', () => m.nombre).replace('{d}', () => difunto?.nombre ?? '');
  }
  const e = c.estados[0];
  const urgente = e !== undefined && URGENTES.includes(e);
  // Lo que no es urgente alterna con el saludo de siempre.
  if (e && (urgente || (c.f.dia + c.f.hora) % 2 === 0)) return p.nota[e];
  return c.elegir(p.saludos);
}

export const temas = (m: Mundo, quien: QuienVecino): { id: string; pregunta: string }[] =>
  temasDe(m, quien).map(({ id, pregunta }) => ({ id, pregunta }));

export function respuesta(m: Mundo, quien: QuienVecino, id: string): string[] {
  const p = GENTE[quien];
  const lista = temasDe(m, quien);
  const i = lista.findIndex((t) => t.id === id);
  const tema = lista[i];
  if (!tema) return [p.desconocido];
  const c = contexto(m);
  const sabido = m.sabidos.includes(id);
  const paginas = sabido ? [c.elegir(p.repetido), ...tema.dice(c)] : tema.dice(c);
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
};

export const fraseMuerte = (causa: Causa): string => MUERTES[causa];
