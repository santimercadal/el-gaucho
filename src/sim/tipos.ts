/** Contrato de la simulación. Las escenas leen el Mundo y mandan órdenes; nunca lo modifican. */
import type { Aspecto, Vista } from '../arte/personaje.ts';
import type { IdCasa, Punto } from './mapa.ts';
import type { OficioSitio } from './sitios.ts';
import type { Conga } from './conga.ts';
import type { Taba } from './taba.ts';
import type { Truco } from './truco.ts';
import type { AccionCiudad, Ciudad, PedidoCiudad } from './tipos-ciudad.ts';
import type { AccionCabildo, Cabildo, PedidoCabildo } from './tipos-cabildo.ts';
import type { Bandos, PedidoBando } from './tipos-bandos.ts';
import type { AccionCampana, PedidoCampana } from './tipos-campana.ts';
import type { Guerra } from './tipos-guerra.ts';
import type { Anos } from './tipos-anos.ts';
import type { Alambre } from './tipos-alambre.ts';
import type { Raza, Razas } from './tipos-razas.ts';
import type { Sueltos } from './tipos-sueltos.ts';
import type { Hechos } from './tipos-hechos.ts';
import type { Tropa } from './tipos-tropa.ts';
import type { JugadaConga, JugadaTaba, JugadaTruco } from './tipos-juegos.ts';

/** Prendas que se sacan por separado. 'torso' es el poncho, la camisa o el chaleco del Aspecto. */
export const PRENDAS_CUERPO = ['sombrero', 'torso', 'panuelo', 'chiripa', 'botas'] as const;
export type PrendaCuerpo = (typeof PRENDAS_CUERPO)[number];
/** puesta: encima. colgada: secándose junto a un fogón. guardada: en la bolsa. perdida: ya no está (o se usó de venda). */
export type EstadoPrenda = { donde: 'puesta' | 'colgada' | 'guardada' | 'perdida'; agua: number; lugar: Punto | null };

export const ARTICULOS = ['facon', 'lazo', 'chifle', 'carneCruda', 'carneAsada', 'galleta', 'cuero', 'cueroMarcado', 'yuyos',
  'hacha', 'palo', 'vara', 'lena', 'paja', 'corteza', 'cueroSeco', 'cueroSecoMarcado', 'suela', 'sarmiento', 'damajuana', 'alhaja', 'recado',
  'charque', 'pan', 'leche', 'queso', 'lana', 'marcela', 'guaco', 'lanza', 'boleadoras', 'tenaza', 'yerba', 'mate', 'caldera', 'pluma', 'grasa', 'cueroChico', 'vela', 'piedra', 'cuerda', 'hachaPiedra',
  'caronero', 'sable', 'arco', 'flecha', 'honda', 'trabuco', 'polvora', 'maleta', 'alforjas'] as const;
export type Articulo = (typeof ARTICULOS)[number];
/** Lo que se puede llevar en la mano, en el orden en que se pasa de una a otra. */
export const ARMAS = ['facon', 'caronero', 'sable', 'lanza', 'boleadoras', 'honda', 'arco', 'trabuco'] as const satisfies readonly Articulo[];
export type Arma = (typeof ARMAS)[number];
/** nacio: minuto de juego en que se obtuvo; decide si la carne se pasó. calidad 0 a 1, para cueros. */
/** lugar: el casillero que ocupa en donde está guardado. Sin él, el primero libre (ver bolsa.ts). */
export type Bulto = { articulo: Articulo; cantidad: number; nacio: number; calidad: number; lugar?: number };
/** Dónde hay cosas guardadas: la bolsa, la carga de un caballo, un montón (arcón, estante, pila o suelo) o el arcón de la ciudad. */
export type Donde = 'bolsa' | 'arconCiudad' | { caballo: number } | { monton: number };

/** Todo de 0 a 100, y 100 es estar bien. */
export type Cuerpo = { salud: number; comida: number; agua: number; sueno: number; calor: number };
/** Los de la segunda línea los lleva salud.ts: valor de 0 a 100, lo grave que está. */
export type Mal = 'veneno' | 'sangrado' | 'empacho' | 'enfriado' | 'borracho'
  | MalHondo;
export const MALES_HONDOS = ['infeccion', 'descompostura', 'pulmonia', 'viruela', 'coral'] as const;
export type MalHondo = (typeof MALES_HONDOS)[number];
export type Causa = 'hambre' | 'sed' | 'frio' | 'veneno' | 'bala' | 'sangrado' | 'empacho' | 'enfriado' | 'arbol' | 'caida' | 'ahogado' | MalHondo | 'parto' | 'lanza' | 'metralla' | 'colmillo';

export type Mirada = { vista: Vista; espejo: boolean; paso: 0 | 1 | 2 };

export type Jugador = {
  pos: Punto; mirada: Mirada; agachado: boolean; durmiendo: boolean;
  /** Va corriendo, y el aire que le queda, de 0 a 100. */ corre: boolean; aire: number;
  cuerpo: Cuerpo; males: Partial<Record<Mal, number>>;
  ropa: Record<PrendaCuerpo, EstadoPrenda>;
  bolsa: Bulto[]; plata: number; chifle: number;
  /** Lleva la maleta de cuero: tiene más lugares. */ maleta: boolean;
};

export const PELAJES = ['zaino', 'alazán', 'bayo', 'gateado', 'lobuno', 'tordillo', 'moro', 'rosillo', 'overo', 'tobiano'] as const;
/**
 * suelto: bagual o ajeno, pasta. enlazado: con tu lazo. asustado: dispara. montado: lo tenés abajo.
 * sigue: va atrás tuyo. queda: te espera donde lo dejaste (casa).
 */
export type EstadoCaballo = 'suelto' | 'enlazado' | 'asustado' | 'montado' | 'sigue' | 'queda';
export type Caballo = {
  /** Positivo: guardado con la partida. Negativo: nació con la zona y se olvida al alejarse. */
  id: number;
  /** Índice en PELAJES. */
  pelaje: number; nombre: string; pos: Punto; mirada: Mirada; estado: EstadoCaballo;
  /** nadie: bagual. ajeno: tiene dueño. */
  dueno: 'mio' | 'ajeno' | 'nadie';
  /** Se lo sacaste a alguien: la partida lo reconoce. */
  robado: boolean;
  /** 0 a 100. Bagual hasta que se doma; redomón hasta 100; después, manso. */
  mansedumbre: number;
  /** 0 a 100. aire: el galope lo gasta y vuelve enseguida. fondo: el cansancio de verdad, vuelve pastando. */
  aire: number; fondo: number;
  /** 0,9 a 1,12: multiplica la velocidad. */
  ligereza: number;
  /** Con apero puesto. Sin apero se monta en pelo: no lleva carga y cansa más. */
  recado: boolean; carga: Bulto[]; casa: Punto;
  /** Van sobre el recado: más lugares y más kilos. Nunca sin recado. */
  alforjas: boolean;
};
/** Animal del campo que solo está y dispara. No se guarda. */
export type ClaseBicho = 'nandu' | 'venado' | 'tatu' | 'mulita' | 'peludo' | 'chancho' | 'oveja';
/** Nace con la zona y no se guarda. faena: lo que va de cavar o de carnear. golpes y humor, del chancho. */
export type Bicho = {
  id: number; clase: ClaseBicho; pos: Punto; espejo: boolean; paso: 0 | 1 | 2; corre: boolean;
  estado?: 'cueva' | 'caido'; faena?: number; conDueno?: boolean; golpes?: number; /** Las que tiene clavadas: vuelven al carnearlo. */ flechas?: number; humor?: 'bufa' | 'embiste' | 'cansado' | undefined;
};
/** Gente de un sitio, armada con su semilla. No se guarda. quien: 'idDelSitio:n'. */
export type Forastero = { quien: string; sitio: string; oficio: OficioSitio; nombre: string; aspecto: Aspecto; pos: Punto; mirada: Mirada };
/** Alguien que se cruza en el camino. Uno por vez. */
export type ClaseCruce = 'tropero' | 'chasque' | 'mercachifle' | 'familia' | 'matrero' | 'partida' | 'charruas';
export type Cruce = {
  clase: ClaseCruce; nombre: string; pos: Punto; rumbo: Punto; mirada: Mirada; aspecto: Aspecto; pelaje: number;
  /** viene: anda por el camino. espera: está parado con vos. seVa. persigue: la partida que te quiere agarrar. */
  estado: 'viene' | 'espera' | 'seVa' | 'persigue';
  /** Cuántos van, contando al que habla. */
  cuantos: number;
  /** Lo que piden, en reales, o 0. */
  pide: number; hasta: number;
};

export type EstadoVaca = 'suelta' | 'enlazada' | 'asustada' | 'muerta' | 'osamenta';
export type Vaca = { id: number; variante: number; pos: Punto; espejo: boolean; paso: 0 | 1 | 2; estado: EstadoVaca; conDueno: boolean; faena: number;
  /** Veces que se cortó la faena. */
  cortes: number;
  /** Minuto de juego en que murió o quedó en osamenta. */
  desde: number;
  /** Lleva tu marca. Con conDueno en true, la tapaste: es una contramarca. Pasta donde la dejaste (casa). */
  mia: boolean; casa: Punto | null;
  /** Sin raza, criolla. */ raza?: Raza;
  /** Descornada de ternera. */ mocha?: true;
  /** Minuto en que nació, mientras es ternera. */ ternera?: number;
  /** La fina que no aguantó la seca o el invierno. */ flaca?: true };

export type EstadoPeon = 'ronda' | 'sospecha' | 'persigue' | 'apunta' | 'recarga' | 'busca' | 'vuelve';
/** apunta: 0 a 1 mientras encara el arma; al llegar a 1 dispara. */
export type Peon = { id: number; pos: Punto; mirada: Mirada; estado: EstadoPeon; apunta: number };

/** coral: roja, negra y blanca; no avisa ni duele. Sin clase: yarará. */
export type Vibora = { id: number; clase?: 'coral'; pos: Punto; espejo: boolean; estado: 'quieta' | 'alerta' | 'ataca' | 'huye' | 'muerta' };

export type QuienVecino = 'curandera' | 'pulpero' | 'paisano' | 'carneador' | 'carneadora' | 'puestero' | 'chacarera' | 'chacarero';
export type Vecino = { quien: QuienVecino; pos: Punto; mirada: Mirada; presente: boolean };

export type Clima = 'despejado' | 'nublado' | 'lluvia' | 'tormenta';
export type Vida = { cueros: number; vacas: number; ayudas: number; viboras: number; nacio: number;
  arboles: number; obras: number; vendimias: number; robos: number; bailes: number };
/**
 * minuto: cuándo murió. enterrada: si había gente cerca, o si alguien lo enterró después; si no, el cuerpo sigue ahí.
 * tela: color del poncho, para reconocerlo. Queda aunque se levante lo que tenía; la más nueva va al final.
 */
export type Tumba = { pos: Punto; nombre: string; minuto: number; enterrada: boolean; tela: number; bolsa: Bulto[]; plata: number;
  /** Ya te vieron sacándole algo: la fama no baja dos veces por el mismo muerto. */
  saqueoVisto?: boolean };

/** Árbol del mapa tocado por el hacha. objeto: su id (ver zonas.ts). cae: segundos desde el crujido; lado: para dónde cae. desde: minuto en que quedó el tocón. */
export type Arbol = { objeto: number; golpes: number; estado: 'herido' | 'cayendo' | 'tocon'; cae: number; lado: 1 | -1; desde: number };

export const CLASES_OBRA = ['enramada', 'rancho', 'fogon', 'pozo', 'corral', 'estaqueadero', 'noque', 'parral', 'catre', 'arcon', 'estante', 'mesa', 'percha'] as const;
export type ClaseObra = (typeof CLASES_OBRA)[number];
/** De qué se hace el rancho, según lo que da la zona. La quincha va en cualquier lado. */
export const MANERAS_RANCHO = ['quincha', 'terron', 'piedra'] as const;
export type Manera = (typeof MANERAS_RANCHO)[number];
/** Algo tuyo levantado en el campo. Los muebles van adentro del rancho. */
export type Obra = {
  id: number; clase: ClaseObra; pos: Punto; /** Solo en el rancho. Sin nada: de quincha. */ manera?: Manera;
  /** Materiales ya puestos. Con todos, se trabaja y avance va de 0 a 1; en 1 está hecha. */
  puesto: Partial<Record<Articulo, number>>; avance: number;
  /** 0 a 100: se gasta con el tiempo y los temporales. */
  estado: number;
  /** estaqueadero: el cuero que se seca (uno). noque: los que se curten. */
  cueros: Bulto[];
  /** estaqueadero: minutos de sol juntados. */
  sol: number;
  /** noque: minuto en que se cargó. parral: minuto en que se plantó. 0: nada. */
  desde: number;
  /** fogón: minuto hasta el que arde. */
  hasta: number;
  /** parral: último año cosechado. */
  cosecha: number;
};

/**
 * Cosas que están en algún lugar del mundo y se pueden sacar o dejar.
 * suelo: tirado. pila: cueros bajo techo. escondite: enterrado, no se dibuja. arcon: el tuyo (obra) o el de una casa ajena (casa).
 */
export type Monton = { id: number; clase: 'suelo' | 'pila' | 'escondite' | 'arcon' | 'estante'; pos: Punto; bolsa: Bulto[]; plata: number; obra: number | null; casa: IdCasa | null; desde: number };

export type Perro = {
  pos: Punto; mirada: { espejo: boolean; paso: 0 | 1 | 2 };
  /** cimarron: anda solo y se aleja. sigue, queda: ya es tuyo. ladra: avisa. se fue: no está. */
  estado: 'cimarron' | 'sigue' | 'queda' | 'ladra' | 'seFue';
  nombre: string; confianza: number;
  /** Minuto en que comió por última vez. */
  comio: number; casa: Punto | null;
};

/** Vendimia de la chacra, de febrero a abril. */
export type Vendimia = {
  /** cortar y pisar se hacen a compás; cargar es llevar el canasto de la viña al lagar. espera: el vino se está haciendo. listo: te deben las damajuanas. */
  paso: 'nada' | 'cortar' | 'cargar' | 'pisar' | 'espera' | 'listo';
  avance: number; canastos: number;
  /** Golpes a compás sobre golpes dados: 0 a 1. Decide cuántas damajuanas y qué tan bueno el vino. */
  aciertos: number; golpes: number; desde: number; anio: number;
};

/** Lo que un vecino recuerda que le hiciste. */
export const HECHOS = ['ayuda', 'regalo', 'robo', 'saqueo', 'baile', 'minga', 'pelea', 'vendimia', 'faena', 'casorio'] as const;
export type Hecho = { quien: QuienVecino; que: (typeof HECHOS)[number]; minuto: number };

export type Luz = { pos: Punto; origen: Punto; estado: 'ronda' | 'apagada'; hasta: number };
export type Visita = { tipo: 'dueno'; pos: Punto; estado: 'viene' | 'espera' | 'seVa'; pide: number };
export type Baile = { obra: number; hasta: number; invitados: QuienVecino[]; pelea: 'no' | 'ahora' | 'paso' };

/** --- Etapa 5: salud --- */
export type Salud = {
  /** La última herida abierta. Lavada y tapada a tiempo no se infecta. */
  herida: { desde: number; lavada: boolean; tapada: boolean } | null;
  /** Lo que ya entró al cuerpo y todavía no se nota: minuto en que aparece. */
  incuba: { mal: MalHondo; desde: number }[];
  /** La viruela da una sola vez; la vacuna vale igual. */
  inmune: boolean;
  /** Pueblos con viruela, por id de sitio, y hasta qué minuto. */
  brotes: { sitio: string; hasta: number }[];
  /** Último remedio de cada mal, en minutos: no se toman de a diez. */
  remedios: Partial<Record<Mal, number>>;
};
/** Lo que pasó, para el almanaque. El más nuevo va al final. */
export type Apunte = { minuto: number; texto: string };

/** --- Etapa 5: faenas --- */
export const FAENAS = ['yerra', 'trigo', 'esquila', 'tambo'] as const;
export type ClaseFaena = (typeof FAENAS)[number];
export type Bestia = { clase: 'ternero' | 'yegua' | 'oveja' | 'lechera'; pos: Punto; espejo: boolean; paso: 0 | 1 | 2; estado: 'suelta' | 'sujeta' | 'lista' };
/** Una sola en curso. Los animales son de la faena: aparecen y se van con ella. */
export type Faena = {
  clase: ClaseFaena; /** 'chacra', 'puesto' o id de sitio. */ lugar: string; pos: Punto; paso: string;
  avance: number; hechos: number; total: number; /** Parte bien hecha, de 0 a 1, sobre las veces que se probó. */ aciertos: number; golpes: number;
  /** Tirón, calor del hierro, viento: lo que cada una mida, de 0 a 1. */ fuerza: number; desde: number; bestias: Bestia[];
};

/** --- Etapa 5: la familia --- */
export type Genero = 'ella' | 'el';
/** Lo que se sabe hacer, de 0 a 100. Los hijos lo aprenden mirando. */
export const SABERES = ['campo', 'lazo', 'caballo', 'manos', 'palabra', 'mañas', 'pelea', 'monte'] as const;
export type Saber = (typeof SABERES)[number];
export const CARACTERES = ['calma', 'camino', 'orgullo', 'fiesta', 'recelo', 'trabajo'] as const;
export const PLANES = ['tierra', 'pueblo', 'familia', 'suelta', 'taller'] as const;
export const VIVIDOS = ['charla', 'regalo', 'baile', 'faena', 'ayuda', 'promesa', 'cumplio', 'fallo', 'robo', 'ausencia', 'pelea', 'no', 'perdon', 'nacimiento', 'duelo'] as const;
export type Vivido = { que: (typeof VIVIDOS)[number]; minuto: number };
/** Gente con vida propia, que se puede conocer. Siempre adulta. aprecio no se muestra nunca. */
export type Persona = {
  id: number; nombre: string; genero: Genero; aspecto: Aspecto; /** Minuto en que nació; negativo si fue antes de 1797. */ nacio: number;
  caracter: (typeof CARACTERES)[number]; plan: (typeof PLANES)[number];
  /** 'pulperia', 'chacra', 'puesto' o id de sitio: donde vive y se la encuentra. */ casa: string;
  /** Quiénes la tuvieron, si se sabe. */ padres?: number[];
  aprecio: number; recuerdos: Vivido[]; /** Minuto en que se conocieron, o -1. */ conocio: number;
  estado: 'libre' | 'comprometida' | 'conmigo' | 'seFue' | 'murio'; murio: number;
  /** null: no está a la vista. */ pos: Punto | null; mirada: Mirada;
};
export type Pareja = {
  persona: number; desde: number; casados: boolean; /** Última vez que estuvieron juntos. */ visto: number;
  embarazo: { desde: number; lleva: 'vos' | 'pareja'; partera: boolean } | null;
  /** Lo que hace ahora en la casa. */ hace: 'fuego' | 'agua' | 'cocina' | 'huerta' | 'duerme' | 'salio' | 'descansa';
};
export type Hijo = {
  id: number; nombre: string; genero: Genero; aspecto: Aspecto; nacio: number; origen: 'sangre' | 'crianza';
  /** Ids de m.arbol, o de personas. */ padres: number[];
  sabe: Record<Saber, number>; carino: number;
  estado: 'casa' | 'sigue' | 'seFue' | 'murio'; /** Con qué se fue: 'ciudad', 'campo', 'armas'. */ rumbo: string; murio: number;
  pos: Punto | null; mirada: Mirada;
};
/** Quien ya no está o ya se jugó. Los hijos vivos y la pareja salen de sus listas. */
export type Ancestro = { id: number; nombre: string; aspecto: Aspecto; nacio: number; murio: number; causa: string; padres: number[]; genero?: Genero; pareja: string; vida: string; tumba: Punto | null };

/** --- Etapa 6: la pulpería --- */
export const TRAGOS = ['cana', 'vino', 'ginebra', 'cerveza'] as const;
export type Trago = (typeof TRAGOS)[number];
/** con: 'pulpero', 'idDelSitio:n' o un parroquiano. plazo: hasta cuándo te esperan. faltas: veces que te hiciste el distraído. */
export type Deuda = { con: string; cuanto: number; clase: 'fiado' | 'juego'; desde: number; plazo: number; faltas: number; /** Le dijiste en la cara que no pagás. */ niega?: true };
/** Viene a pie a cobrar una deuda. cuantos: contando al que habla. */
export type Cobrador = { con: string; pos: Punto; mirada: Mirada; estado: 'viene' | 'espera' | 'seVa'; cuantos: number; hasta: number };
export const GOLPES = ['pegar', 'cubrirse', 'agarrar'] as const;
export type Golpe = (typeof GOLPES)[number];
/** A las piñas. Nadie se muere de esto. vos y otro: aguante, de 0 a 100. viene: lo que va a hacer; amaga: lo que parece. */
export type Pinas = { contra: string; motivo: 'deuda' | 'cobro' | 'trampa'; vos: number; otro: number; ronda: number; cuantos: number; viene: Golpe; amaga: Golpe };
export type Apuesta = { clase: 'plata' | 'palabra'; cuanto: number } | { clase: 'bulto'; articulo: Articulo; cantidad: number; cuanto: number } | { clase: 'caballo'; caballo: number; cuanto: number }
  /** Un poco de cada cosa. palabra: la parte que se pone de fiado. caballo: su id, o 0. */
  | { clase: 'lote'; plata: number; palabra: number; cosas: Bulto[]; poncho: boolean; caballo: number; cuanto: number };
/** Una partida en curso. sillas: quién está en cada una; la 0 es quien juega y va vacía. */
export type Mesa = { lugar: string; sillas: string[]; apuesta: Apuesta; /** Lo que está en juego por cabeza, en reales. En la taba, por tiro. */ vale: number;
  /** Conga: lo que se fue sumando por reenganches. */ pozo: number; /** Ya terminó y se pagó. */ fin: 'gano' | 'perdio' | null }
  & ({ juego: 'truco'; partida: Truco } | { juego: 'conga'; partida: Conga } | { juego: 'taba'; partida: Taba });
/** Lo que cada parroquiano se acuerda de vos. */
export type Conocido = { jugadas: number; ganadas: number; /** Te pescó mintiendo. */ pesco: number; aprecio: number; /** Lo que le queda hoy en el tirador, y de qué día es la cuenta. */ plata: number; dia: number };

/** --- Etapa 7: los que te siguen --- */
/** Lo que cada uno espera de vos, y dice al sumarse. */
export const ANHELOS = ['techo', 'plata', 'caballo', 'vuelta', 'oficio'] as const;
export type Anhelo = (typeof ANHELOS)[number];
/** falta: ya no está, o es quien se juega. seFue: anda por ahí y por un tiempo no vuelve. */
export const LABORES = ['sigue', 'rancho', 'lena', 'animales', 'pregunta', 'falta', 'seFue'] as const;
export type Labor = (typeof LABORES)[number];
export type Companero = {
  /** Un parroquiano o 'idDelSitio:n': de ahí salen el nombre y la cara. */ id: string;
  /** Desde cuándo está así: con vos, afuera o muerto. */ desde: number;
  /** 0 a 100. No se muestra nunca. */ lealtad: number;
  hace: Labor; quiere: Anhelo; cumplido: boolean;
  /** Minuto en que vuelve de averiguar. */ vuelve: number;
  /** Días seguidos sin comer. */ hambre: number;
  /** Ya dijo que se va. */ avisado: boolean;
  /** Hasta qué minuto le dura la herida, o 0. */ herido: number;
  /** Pelaje de su caballo, o -1 si anda a pie. */ caballo: number;
  /** null: no está a la vista. */ pos: Punto | null; mirada: Mirada;
};

export type Mundo = {
  semilla: number;
  /** Minutos de juego desde el 1 de marzo de 1797 a las 0. Un día de juego es un mes del almanaque. */
  minuto: number;
  clima: Clima;
  nombre: string; aspecto: Aspecto;
  jugador: Jugador; vacas: Vaca[]; peones: Peon[]; viboras: Vibora[]; vecinos: Vecino[]; tumbas: Tumba[];
  /** 0 a 100: cuánto te buscan los de la estancia. */
  buscado: number;
  /** -100 a 100. */
  fama: number;
  /** Temas que ya preguntaste en esta vida. Quien hereda empieza sin ninguno. */
  sabidos: string[];
  carneada: { activa: boolean; avance: number; ayudaste: boolean };
  vida: Vida;
  muerte: { causa: Causa; minuto: number } | null;

  arboles: Arbol[]; obras: Obra[]; montones: Monton[];
  /** Minuto en que se cortó cada pajonal, por su id. */
  cortados: { objeto: number; desde: number }[];
  /** Próximo id para obras y montones. */
  serie: number;
  perro: Perro; vendimia: Vendimia;
  /** Tu marca: 11 filas de 11 bits, o null si todavía no la dibujaste. */
  marca: number[] | null;
  /** -100 a 100: cómo te quiere cada uno. */
  trato: Record<QuienVecino, number>;
  hechos: Hecho[];
  /** Último regalo de cada vecino, en minutos. */
  regalos: Partial<Record<QuienVecino, number>>;
  /** Casas ajenas: hasta qué minuto su gente anda alerta, y cuándo repusieron el arcón. */
  casas: Record<IdCasa, { alerta: number; repuso: number }>;
  luz: Luz | null; visita: Visita | null; baile: Baile | null;
  /** La obra donde se vive, entre los ranchos propios. 0: el primero que haya. */ hogar: number; /** El último rancho donde entraron a robar. */ robado: number;
  /** La tierra del rancho: minuto de la última visita y si ya está arreglada. */
  tierra: { visto: number; arreglada: boolean; negada: boolean };
  /** Lo que te robaron del rancho y todavía no viste. */
  falta: Partial<Record<Articulo | 'plata', number>>;
  /** Minuto de la última noche en que te pudieron robar. */
  ronda: number;

  caballos: Caballo[]; bichos: Bicho[]; gente: Forastero[]; cruce: Cruce | null;
  /** Animales de zona que ya no están: se los llevaron o los carnearon. Vuelven con el tiempo. */
  tomados: { id: number; desde: number }[];
  /** Cuánto creció el agua, de 0 a 100: arroyos y ríos grandes. */
  crecida: { chica: number; grande: number };
  /** Lo andado o contado del mapa: un bit por cuadrado, ver carta.ts. */
  visto: number[];
  /** Sitios que conocés, por id. */
  sabe: string[];
  /** El sitio para el que se va, elegido en el mapa. */
  rumbo: string | null;
  /** Cómo te tienen en cada sitio, de -100 a 100. Solo los que cambiaron. */
  renombre: Record<string, number>;

  salud: Salud; apuntes: Apunte[];
  faena: Faena | null;
  /** 'lugar/clase': minuto en que se hizo por última vez. */
  faenas: Record<string, number>;
  /** Quién se juega: su id en el árbol, cuándo nació y lo que sabe. */
  yo: { id: number; nacio: number; sabe: Record<Saber, number>; padres: number[]; genero?: Genero };
  personas: Persona[]; pareja: Pareja | null; hijos: Hijo[]; arbol: Ancestro[];
  /** Última vez que pasó el cura por el pago, y si está hoy. */
  cura: { paso: number; esta: boolean };

  mesa: Mesa | null; deudas: Deuda[];
  /** Lo que te deben a vos. */
  deben: { quien: string; cuanto: number; desde: number }[];
  parroquia: Record<string, Conocido>;
  cobrador: Cobrador | null; pinas: Pinas | null;
  /** pico: lo más borracho de esta vuelta. resaca: hasta qué minuto. convido y rumor: último día. */
  tragos: { pico: number; resaca: number; convido: number; rumor: number };

  /** La caldera puesta al fuego, desde cuándo se calienta, y quiénes ya tomaron con vos hoy. */
  /** mano: null es a mano libre, y se usa lo mejor que se lleve. cargado: el trabuco. */
  armas: { mano: Arma | null; cargado: boolean };
  mate: { caldera: { pos: Punto; desde: number } | null; dia: number; tomaron: string[] };

  companeros: Companero[];
  /** minuto: desde cuándo se espera un reparto. plata: con la que te quedaste. dio: la última vez que repartiste, o -1. */
  reparto: { minuto: number; plata: number; dio: number };

  ciudad: Ciudad; cabildo: Cabildo; bandos: Bandos;
  /** Etapa 9: las batallas; el enganche y el campamento; y los hechos del país (gesta, para no pisar hechos). */
  guerra: Guerra; tropa: Tropa; gesta: Hechos;
  /** Etapa 10: los años que pasan, el alambrado, las vacas mejoradas y la gente que sobra. */
  anos: Anos; alambre: Alambre; razas: Razas; sueltos: Sueltos;
};

/** Lo que el jugador hace en este cuadro. accion se mantiene apretada en enlazar, carnear y sujetar. */
export type Orden = { dir: Punto; accion: boolean; /** Montado es galope. */ agachado: boolean; /** A pie, correr; montado, galope. */ corre?: boolean };

export type AccionPosible =
  | { tipo: 'hablar'; quien: QuienVecino } | { tipo: 'enlazar'; vaca: number; punteria: number } | { tipo: 'soltar'; vaca: number } | { tipo: 'sujetar'; vaca: number }
  | { tipo: 'carnear'; vaca: number; avance: number } | { tipo: 'ayudar'; avance: number } | { tipo: 'tomarAgua' } | { tipo: 'asar' }
  | { tipo: 'cazar'; que: 'agarrar' | 'cavar' | 'herir' | 'carnear'; bicho: number; avance: number }
  | { tipo: 'dormir' } | { tipo: 'matarVibora'; vibora: number } | { tipo: 'recoger'; tumba: number }
  | { tipo: 'enterrar'; tumba: number; avance: number }
  /** Se mantiene apretado. id: árbol o pajonal (su id), obra, o vaca en marcar. */
  | { tipo: 'trabajar'; tarea: Tarea; id: number; avance: number }
  /** A compás: apretar cuando pulso está en la franja del medio. */
  | { tipo: 'compas'; tarea: 'cortar' | 'pisar'; pulso: number; avance: number }
  | { tipo: 'canasto'; que: 'levantar' | 'volcar' }
  /** Los abre la escena. */
  | { tipo: 'verMonton'; monton: number } | { tipo: 'verObra'; obra: number } | { tipo: 'verPerro' } | { tipo: 'verVisita' } | { tipo: 'verPelea' }
  | { tipo: 'convidarPerro' }
  /** Caballo. enlazar, sujetar y soltar valen también para un caballo: ahí viene caballo en vez de vaca. */
  | { tipo: 'enlazarCaballo'; caballo: number; punteria: number } | { tipo: 'sujetarCaballo'; caballo: number } | { tipo: 'soltarCaballo'; caballo: number }
  | { tipo: 'montar'; caballo: number } | { tipo: 'bajarse' }
  /** Corcovea: se aprieta a compás, como en la vendimia. fallas: cuántas van; con la última, al suelo. */
  | { tipo: 'jineteada'; caballo: number; pulso: number; avance: number; fallas: number }
  /** Los abre la escena. */
  | { tipo: 'hablarCon'; quien: string } | { tipo: 'verCruce' }
  | { tipo: 'juntar'; que: 'marcela' | 'guaco'; objeto: number }
  /** El gesto lo lleva faenas.ts, que recibe la orden entera. rotulo: qué hacer. pulso y franja, si hay algo que medir. */
  | { tipo: 'faena'; rotulo: string; avance: number; pulso: number | null; franja: [number, number] }
  /** Los abre la escena. */
  | { tipo: 'verPersona'; persona: number } | { tipo: 'verHijo'; hijo: number }
  | { tipo: 'verMesa'; lugar: string } | { tipo: 'verCobrador' } | { tipo: 'verCompanero'; quien: string }
  /** Etapa 8. */
  | AccionCiudad | AccionCabildo
  /** Etapa 9. */
  | AccionCampana;
export type Tarea = 'talar' | 'paja' | 'levantar' | 'reparar' | 'marcar' | 'cosechar' | 'cavarLuz' | 'piedra' | 'ramas';

/** Pedidos desde los paneles. Devuelven false si no se puede. */
export type Pedido =
  | /** null: ya no se va para ningún lado. */ { tipo: 'rumbo'; sitio: string | null }
  | { tipo: 'mate'; que: 'poner' | 'sacar' | 'enfriar' | 'cebar' }
  | /** null: guardar el arma. */ { tipo: 'empunar'; arma: Arma | null }
  | { tipo: 'comer'; bulto: number } | { tipo: 'tirar'; bulto: number } | { tipo: 'tomarChifle' } | { tipo: 'usarYuyos' } | { tipo: 'vendarse' }
  | { tipo: 'sacarse'; prenda: PrendaCuerpo } | { tipo: 'ponerse'; prenda: PrendaCuerpo } | { tipo: 'colgar'; prenda: PrendaCuerpo }
  | { tipo: 'vender'; bulto: number } | { tipo: 'comprar'; articulo: Articulo } | { tipo: 'curarse' } | { tipo: 'preguntar'; tema: string } | { tipo: 'despertar' }
  /** Sobre un muerto que se tiene al lado. enterrar desde el panel lo entierra con lo que le quede. */
  | { tipo: 'llevar'; tumba: number; que: number | 'plata' | 'todo' } | { tipo: 'enterrar'; tumba: number }
  /** Oficio: obras, montones y cueros. poner entrega de la bolsa todo lo que a la obra le falte. */
  | { tipo: 'plantar'; obra: ClaseObra; pos: Punto; manera?: Manera } | { tipo: 'mudarse'; obra: number } | { tipo: 'poner'; obra: number } | { tipo: 'desarmar'; obra: number }
  | { tipo: 'meter'; monton: number; bulto: number | 'plata' } | { tipo: 'sacar'; monton: number; que: number | 'plata' | 'todo' }
  | { tipo: 'esconder'; que: number | 'plata' } | { tipo: 'cavar' }
  | { tipo: 'cargarCuero'; obra: number; bulto: number } | { tipo: 'sacarCueros'; obra: number } | { tipo: 'echarLena'; obra: number }
  | { tipo: 'fabricar'; que: Receta } | { tipo: 'airear'; monton: number }
  /** Pago: gente, perro, vino y fiesta. */
  | { tipo: 'llamarGente'; obra: number } | { tipo: 'baile'; obra: number } | { tipo: 'pelea'; que: 'separar' | 'dejar' }
  | { tipo: 'marca'; dibujo: number[] } | { tipo: 'nombrarPerro'; nombre: string } | { tipo: 'perro'; que: 'seguir' | 'quedarse' }
  | { tipo: 'sumarseVendimia' } | { tipo: 'cobrarVino' } | { tipo: 'tomarVino' } | { tipo: 'regalar'; quien: QuienVecino; bulto: number }
  | { tipo: 'visita'; que: 'pagar' | 'hablar' | 'negarse' }
  /** Caballo. montar: sube al más cercano tuyo, o se baja. Si no hay ninguno al lado, silba. */
  | { tipo: 'montar' } | { tipo: 'tomarCaballo'; caballo: number } | { tipo: 'nombrarCaballo'; caballo: number; nombre: string }
  | { tipo: 'caballo'; caballo: number; que: 'seguir' | 'quedarse' | 'soltar' | 'ensillar' | 'desensillar' | 'alforjas' | 'sinAlforjas' }
  /** Acomodar lo guardado, por casillero. Sin hasta: junto a lo igual o al primero libre. Sin cantidad: toda la pila. */
  | { tipo: 'mover'; de: Donde; desde: number; a: Donde; hasta?: number; cantidad?: number }
  | { tipo: 'ordenar'; donde: Donde } | { tipo: 'maleta'; que: 'ponerse' | 'sacarse' }
  | { tipo: 'cargar'; caballo: number; bulto: number } | { tipo: 'descargar'; caballo: number; bulto: number }
  /** País: gente de los sitios y del camino. */
  | { tipo: 'preguntarA'; quien: string; tema: string } | { tipo: 'venderA'; quien: string; bulto: number } | { tipo: 'comprarA'; quien: string; articulo: Articulo }
  | { tipo: 'cambiarCaballo'; quien: string } | { tipo: 'comprarCaballo'; quien: string } | { tipo: 'venderCaballo'; quien: string; caballo: number }
  | { tipo: 'cruce'; que: 'hablar' | 'pagar' | 'negarse' | 'comprar' | 'seguir' | 'papeleta' | 'monte' | 'ir'; articulo?: Articulo }
  /** Etapa 5: salud y almanaque. usarYuyos sigue valiendo para los yuyos de Sabina. */
  | { tipo: 'lavarse'; con: 'agua' | 'vino' } | { tipo: 'remedio'; que: 'marcela' | 'guaco' } | { tipo: 'vacunarse' } | { tipo: 'pasarEstacion' }
  /** quien: un vecino o 'idDelSitio:n'. */
  | { tipo: 'sumarseFaena'; clase: ClaseFaena; quien: string } | { tipo: 'dejarFaena' }
  /** que: el id de una opción de vistaPersona o vistaHijo. */
  | { tipo: 'persona'; persona: number; que: string; bulto?: number } | { tipo: 'hijo'; hijo: number; que: string; nombre?: string }
  /** Etapa 6: la pulpería. con y quien: como en Deuda. */
  | { tipo: 'trago'; que: Trago; fiado: boolean } | { tipo: 'convidar' } | { tipo: 'fiar'; articulo: Articulo }
  | /** 'nada' es decirle en la cara que no se paga. */ { tipo: 'pagarDeuda'; con: string; que: 'plata' | 'mitad' | 'trabajo' | 'nada' | number }
  | { tipo: 'cobrador'; que: 'plazo' | 'mentir' | 'pelear' } | { tipo: 'deudor'; quien: string; que: 'cobrar' | 'perdonar' | 'pelear' }
  | { tipo: 'pina'; que: Golpe | 'correr' }
  | { tipo: 'sentarse'; juego: Mesa['juego']; con: string[]; apuesta: Apuesta; hasta?: 30 | 40 }
  | { tipo: 'jugada'; jugada: JugadaTruco | JugadaConga | JugadaTaba } | { tipo: 'turno' } | { tipo: 'levantarse' }
  /** Etapa 7: que te enseñe el que sabe. */
  | { tipo: 'aprenderDe'; quien: string }
  /** Etapa 7: tu gente. caballo: uno de los tuyos, para darle. cuanto: reales entre todos los que estén. */
  | { tipo: 'proponer'; quien: string } | { tipo: 'mandar'; quien: string; que: 'sigue' | 'rancho' | 'lena' | 'animales' | 'pregunta' }
  | { tipo: 'cumplir'; quien: string; caballo?: number } | { tipo: 'repartir'; cuanto: number } | { tipo: 'despedir'; quien: string } | { tipo: 'curarA'; quien: string }
  /** Etapa 8. */
  | PedidoCiudad | PedidoCabildo | PedidoBando
  /** Etapa 9. */
  | PedidoCampana;
/** Quién sigue: 'nadie' es alguien que no te conocía. */
export type Sucesor = 'nadie' | 'pareja' | number | `companero:${string}`;
export type Receta = 'lazo' | 'botas' | 'charque' | 'panuelo' | 'poncho' | 'lanza' | 'boleadoras' | 'velas' | 'cuerda' | 'tientos' | 'hachaPiedra' | 'arco' | 'flecha' | 'honda' | 'caronero' | 'maleta';

/** Cosas que pasaron en este cuadro: la escena las muestra y después las olvida. */
export type Aviso =
  | { tipo: 'cartel'; texto: string } | { tipo: 'grito'; donde: Punto; /** Vacío: lo que grite un peón, según el caso. */ texto: string } | { tipo: 'disparo'; desde: Punto; hasta: Punto; acerto: boolean; canon?: true }
  | { tipo: 'pastoSeMueve'; donde: Punto } | { tipo: 'picadura' } | { tipo: 'herida' } | { tipo: 'consiguio'; articulo: Articulo; cantidad: number } | { tipo: 'murio' }
  | { tipo: 'tiro'; que: 'flecha' | 'piedra'; desde: Punto; hasta: Punto }
  | { tipo: 'golpe'; donde: Punto } | { tipo: 'cruje'; objeto: number } | { tipo: 'cayo'; objeto: number } | { tipo: 'ladrido'; donde: Punto } | { tipo: 'rompio'; donde: Punto }
  | { tipo: 'relincho'; donde: Punto } | { tipo: 'corcovo'; donde: Punto } | { tipo: 'chapuzon'; donde: Punto }
  /** Se entró a un sitio o se descubrió uno. */
  | { tipo: 'llegada'; sitio: string };
