/** Todos los números ajustables. "Segundos" son de juego sin dormir; durmiendo pasan DORMIR.ritmo veces más rápido. */
import type { Articulo } from './tipos.ts';

export const NECESIDAD = {
  /** Segundos de 100 a 0. */
  comida: 900, agua: 600, sueno: 900,
  aguaVerano: 1.3,
  /** Segundos en que una necesidad en 0 saca 100 de salud. */
  matar: 240,
  aviso: 25,
  /** Con esta salud y sin haber dormido, te caés dormido. */
  desmayo: 10,
  /** La salud vuelve con todo arriba de esto: 100 en curar segundos. */
  holgura: 50, curar: 600,
};

/** Correr a pie. veces: contra el paso; corre, anda, para, duerme: segundos de 100 a 0 y de 0 a 100. */
export const AGUANTE = {
  veces: 1.6, corre: 22, anda: 17, para: 9, duerme: 5, /** Con menos aire que esto no se arranca. */ minimo: 20,
  /** Lo que achica el aguante cada necesidad en rojo, estar enfermo y llevar la carga completa; peor: de ahí no baja. */
  falta: 0.7, enfermo: 0.75, cargado: 0.55, peor: 0.3, /** Desde qué parte de lo que se carga sin esfuerzo empieza a pesar. */ liviano: 0.5,
  /** Con menos fuelle que esto, el cartel lo dice. */ flojo: 0.6, /** Cuánta sed de más da, contra la de siempre. */ sed: 2,
  /** Los animales sienten venir al que corre. */ espanta: 1.25,
};
export const PASOS = { flojo: 0.8, agachado: 0.55, pesoLibre: 30, porKilo: 0.02, minimo: 0.4 };

export const COMIDA = { carneAsada: 45, carneCruda: 20, galleta: 15, charque: 35, pan: 20, leche: 12, queso: 25, trago: 30, beber: 35, sorbos: 4, /** Lo que suma comer al lado de la mesa. */ mesa: 5 };
/** Kilos. */
export const PESO = { facon: 0.5, lazo: 1.5, chifle: 1, carneCruda: 3, carneAsada: 2.5, galleta: 0.2, cuero: 12, cueroMarcado: 12, yuyos: 0.1,
  hacha: 2, palo: 8, vara: 3, lena: 4, paja: 2, corteza: 1, cueroSeco: 7, cueroSecoMarcado: 7, suela: 5, sarmiento: 0.2, damajuana: 20, alhaja: 0.5, recado: 14,
  charque: 1, pan: 0.4, leche: 1, queso: 1, lana: 2, marcela: 0.1, guaco: 0.1, lanza: 3, boleadoras: 1.5, tenaza: 1.5, yerba: 0.1, mate: 0.2, caldera: 1.2, pluma: 0.1, grasa: 1, cueroChico: 2, vela: 0.1, piedra: 0.5, cuerda: 0.3, hachaPiedra: 2,
  caronero: 0.8, sable: 1.3, arco: 0.8, flecha: 0.05, honda: 0.1, trabuco: 4, polvora: 0.1, maleta: 1, alforjas: 2 };
/** Minutos de juego hasta que se pasa la carne, desde que se obtuvo. */
export const CARNE = { cruda: 1440, crudaVerano: 720, asada: 2880, /** La leche no espera. */ leche: 1440, enferma: 0.5 };
export const TOPES = { bultos: 24, cantidad: 99, sabidos: 120, largoTema: 40, tumbas: 6, /** Con las de la familia, después de dejar correr los años. */ cruces: 14, plata: 99999, viboras: 8,
  caballos: 24, tomados: 120, sitios: 200, vacas: 40, arboles: 200, obras: 60, /** Más ranchos que estos no se atienden. */ ranchos: 4, montones: 60, cortados: 80, hechos: 60,
  /** Kilos que se pueden juntar de un muerto. */
  peso: 50 };
/** La maleta de cuero: lugares que suma a la bolsa. */
export const MALETA = { lugares: 8 };
/** Las alforjas: lugares y kilos que suman al caballo. */
export const ALFORJAS = { lugares: 6, kilos: 20 };

export const MALES = {
  /** Veneno: 100 de fuerza saca 100 de salud en estos segundos; caminando, el doble de rápido. */
  veneno: 240, venenoAndando: 2,
  /** Con fuerza hasta frenado se va solo, a esta velocidad por segundo. */
  frenado: 50, seVa: 0.2,
  yuyos: 10, pisoYuyos: 60,
  sangrado: 200,
  empacho: 180, empachoDano: 600,
  enfriado: 120, enfriadoDano: 600,
};
export const CURA = 0.75;

export const CLIMA = {
  /** Minutos de juego de cada tramo. */
  tramo: 180,
  /**
   * Por estación, probabilidad de pasar a cada clima, en orden: despejado, nublado, lluvia, tormenta. La lluvia sale solo del nublado.
   * Invierno: lluvia mansa y larga. Verano: seco, con tormentas cortas.
   */
  cambio: {
    verano: { despejado: [0.8, 0.2, 0, 0], nublado: [0.55, 0.25, 0.2, 0], lluvia: [0, 0.45, 0.1, 0.45], tormenta: [0, 0.8, 0.2, 0] },
    'otoño': { despejado: [0.75, 0.25, 0, 0], nublado: [0.45, 0.3, 0.25, 0], lluvia: [0, 0.6, 0.25, 0.15], tormenta: [0, 0.5, 0.5, 0] },
    invierno: { despejado: [0.72, 0.28, 0, 0], nublado: [0.38, 0.34, 0.28, 0], lluvia: [0, 0.54, 0.41, 0.05], tormenta: [0, 0.4, 0.6, 0] },
    primavera: { despejado: [0.75, 0.25, 0, 0], nublado: [0.45, 0.3, 0.25, 0], lluvia: [0, 0.6, 0.25, 0.15], tormenta: [0, 0.5, 0.5, 0] },
  },
  /** La helada del invierno: a qué hora cae, con cielo despejado, cada cuánto y lo que saca al que duerme al raso. */
  helada: { hora: 6, probabilidad: 0.6, calor: 20 },
};

export const ROPA = {
  /** Puntos de agua por segundo. */
  lluvia: 0.8, tormenta: 1.4, paso: 45, nado: 160,
  sol: 0.2, sombra: 0.05, fogon: 0.8, colgada: 2,
  /** El poncho protege lo de abajo hasta juntar este agua: un minuto de lluvia. */
  poncho: 48,
  seco: 25, empapado: 65,
  /** Abrigo de cada prenda seca. */
  abrigo: { sombrero: 0.2, torso: 1, panuelo: 0.2, chiripa: 0.6, botas: 0.4 },
};

export const CALOR = {
  estacion: { verano: 0.2, 'otoño': 1.6, invierno: 2.6, primavera: 1.2 },
  noche: 1.8, lluvia: 0.6, tormenta: 1, humedo: 1, empapado: 3.5,
  fogon: 6, techo: 2.5,
  /** El frío que se aguanta sin perder calor, descontado el abrigo. */
  umbral: 1,
  /** Calor por segundo por cada punto de frío de más, y lo que se recupera. */
  cae: 0.12, sube: 0.6,
};

export const RADIO = {
  fogon: 70, techo: 50, hablar: 34, curar: 48, trato: 48, ayudar: 26, agua: 14, pozo: 30, tumba: 24, vibora: 24,
  enlazar: 44, carnear: 34, colgado: 40,
};

export const DORMIR = { ritmo: 20, /** Segundos de 0 a 100. */ reponer: 200, ofrecer: 90,
  /** Con menos sueño que esto no hay forma de levantarse: es más o menos un segundo de reloj. */
  minimo: 10 };

export const LAZO = { periodo: 1.6, desde: 0.35, hasta: 0.65, largo: 100,
  /** A esta distancia deja de seguirte. Más que RADIO.carnear: para carnear hay que arrimarse. */
  sigue: 46 };
export const VACA = {
  andar: 9, seguir: 44, huir: 70, tirar: 30, querencia: 24, susto: 3,
  /** Segundos entre tirones (mínimo y azar) y lo que duran. */
  cadaTiron: 4, azarTiron: 6, tiron: 1.3,
  /** Más lejos que esto de quien juega, no se mueven. */ lejos: 1400,
};
export const FAENA = { segundos: 12, carne: 6, porCorte: 0.25, calidadMinima: 0.25, pudre: 1440, osamenta: 4320 };

export const PEON = {
  /** Más lejos que esto de quien juega, no se mueven. */ dejan: 2300,
  ronda: 28, sospecha: 24, persigue: 56, recarga: 30,
  verDia: 140, verNoche: 70, agachado: 24, pegado: 20,
  /** Coseno de la mitad del cono. */
  cono: 0.55,
  confirma: 1.2, seguro: 60, olvida: 4, apunta: 1.2, carga: 8, busca: 20,
  alcance: 100, oye: 220,
  buscadoBasta: 40,
  /** Probabilidad de acertar: 1 - distancia/lejos, entre min y max; corriendo, por movido. */
  lejos: 160, aciertoMin: 0.15, aciertoMax: 0.9, movido: 0.5, herida: 45,
};
export const BUSCADO = { porDia: 8, grito: 20, venta: 8 };

export const VIBORA = {
  cuantas: { verano: 8, 'otoño': 6, invierno: 2, primavera: 6 },
  alerta: 30, muerde: 14, aviso: 0.9, bota: 0.7, huye: 2, velocidad: 24, descanso: 5,
};

/** Días de juego entre una vida y la siguiente (dos años), y a qué hora arranca la nueva. */
export const HERENCIA = { dias: 24, hora: 7 };
/** cerca: con gente a esta distancia, a quien muere lo entierran. segundos: lo que lleva enterrar un cuerpo. */
/** minutos: lo que lleva desde el panel. fama: lo que sube si se lo entierra con sus cosas. */
export const ENTIERRO = { cerca: 220, segundos: 6, minutos: 30, fama: 3 };
/** Lo que baja la fama si te ven; el doble si la tumba ya estaba cerrada. */
export const SAQUEO = { fama: 8 };

export const CARNEADAS = { probabilidad: 0.85, desde: 480, hasta: 720, segundos: 12, carne: 3, fama: 8 };

/** En reales. compra: lo que paga el pulpero; venta: lo que cobra. */
export const PRECIOS = {
  compra: { cuero: 8, cueroMarcado: 4, cueroSeco: 14, cueroSecoMarcado: 7, suela: 24, damajuana: 18, alhaja: 15, lana: 5, queso: 4, charque: 3, /** [a verificar] */ pluma: 2, grasa: 2, cueroChico: 3, vela: 2 },
  venta: { galleta: 1, yuyos: 3, lazo: 8, facon: 10, hacha: 12, recado: 14, boleadoras: 7, tenaza: 9, yerba: 1, mate: 2, caldera: 6, /** [a verificar] */ caronero: 16, trabuco: 40, polvora: 2, /** [a verificar] */ maleta: 14, alforjas: 18 },
};

/** --- Etapa 3: el rancho y el oficio --- */
export const TALA = {
  radio: 22, /** Segundos entre hachazos. */ golpe: 0.8, /** Con hacha de piedra, y cuántos golpes aguanta. */ golpePiedra: 1.3, aguanta: 36,
  golpes: { sauce: 5, espinillo: 5, tala: 8, coronilla: 14 },
  da: { sauce: { vara: 5, lena: 1 }, espinillo: { lena: 3, vara: 1 }, tala: { lena: 3, vara: 2, corteza: 1 }, coronilla: { palo: 4, lena: 2, corteza: 2 } },
  /** Del crujido al golpe, en segundos; largo y medio ancho de lo que aplasta; salud que saca. */
  cruje: 1.6, largo: 44, ancho: 9, dano: 35, /** Probabilidad de que caiga para tu lado. */ encima: 0.3,
  /** Minutos hasta que el monte vuelve: dos años. */
  vuelve: 34560,
};
/** Lo que se junta a mano, sin hacha. */
export const JUNTAR = {
  piedra: { radio: 30, segundos: 1.5, da: ['piedra', 3] }, ramas: { radio: 22, segundos: 3, da: ['vara', 2] },
} as const;
export const PAJA = { radio: 18, segundos: 3, da: 4, vuelve: 2880 };

/** cuesta: materiales. segundos: trabajo una vez puestos. agua: tragos del chifle para el barro. techo: resguarda en este rectángulo. */
export const OBRAS = {
  enramada: { cuesta: { palo: 4, vara: 5, paja: 4 }, segundos: 20, agua: 0, adentro: false },
  rancho: { cuesta: { palo: 8, vara: 10, paja: 16 }, segundos: 60, agua: 4, adentro: false },
  fogon: { cuesta: { lena: 3 }, segundos: 5, agua: 0, adentro: false },
  pozo: { cuesta: { palo: 3, vara: 2 }, segundos: 45, agua: 0, adentro: false },
  corral: { cuesta: { palo: 12, vara: 4 }, segundos: 40, agua: 0, adentro: false },
  estaqueadero: { cuesta: { vara: 4 }, segundos: 6, agua: 0, adentro: false },
  noque: { cuesta: { palo: 2, cueroSeco: 1 }, segundos: 15, agua: 4, adentro: false },
  parral: { cuesta: { vara: 6, sarmiento: 3 }, segundos: 15, agua: 2, adentro: false },
  catre: { cuesta: { palo: 1, vara: 2, cueroSeco: 1 }, segundos: 8, agua: 0, adentro: true },
  arcon: { cuesta: { palo: 3 }, segundos: 10, agua: 0, adentro: true },
  estante: { cuesta: { palo: 1, vara: 2 }, segundos: 6, agua: 0, adentro: true },
  mesa: { cuesta: { palo: 2, vara: 1 }, segundos: 8, agua: 0, adentro: true },
  percha: { cuesta: { vara: 2 }, segundos: 3, agua: 0, adentro: true },
} as const;
/** El rancho según la zona. Con terrón se ahorra madera y con piedra más, a cambio de trabajo; gasta: cuánto le hace el tiempo, contra la quincha. */
export const MANERAS = {
  quincha: { cuesta: OBRAS.rancho.cuesta, segundos: OBRAS.rancho.segundos, agua: OBRAS.rancho.agua, gasta: 1 },
  terron: { cuesta: { palo: 4, vara: 7, paja: 16 }, segundos: 90, agua: 1, gasta: 1.25 },
  piedra: { cuesta: { palo: 3, vara: 6, paja: 16 }, segundos: 150, agua: 0, gasta: 0.5 },
} as const;
/** Desde cuánta sierra hay piedra para levantar pared, y hasta cuánto bañado el pasto da terrón. */
export const SUELO_RANCHO = { sierra: 0.12, banado: 0.15 };
export const MUDANZA = { minutos: 60 };
/** Lo que pide una obra: el rancho, según de qué sea. */
export const loQuePide = (o: { clase: keyof typeof OBRAS; manera?: keyof typeof MANERAS }): { cuesta: Partial<Record<Articulo, number>>; segundos: number; agua: number } =>
  (o.clase === 'rancho' && o.manera ? MANERAS[o.manera] : OBRAS[o.clase]);
export const DESGASTE = { porDia: 1.2, tormenta: 5, /** Debajo de esto gotea. */ gotea: 45, minimo: 5, /** Lo que devuelve cada arreglo, que gasta una paja (o una vara si no lleva techo). */ arreglo: 25, segundos: 4 };
export const CUERO = {
  /** Fresco: minutos hasta que empieza a perder, y calidad que pierde por día. */
  aguanta: 1440, pierde: 0.3,
  /** Estaqueado: minutos de sol que necesita y calidad que pierde por hora de lluvia. */
  sol: 420, lluvia: 0.1,
  /** Curtir: cueros por noque, corteza por cuero, minutos, y desde cuándo se pasa. */
  noque: 4, corteza: 1, curte: 4320, pasa: 12960, pasado: 0.5,
  /** Apilado: desde cuándo entra la polilla y calidad por día. */
  polilla: 17280, come: 0.02,
};
/** Una carga de leña, en minutos de fuego. */
export const FUEGO = { carga: 300, tope: 1440 };
/** Minutos de juego hasta que el agua está a punto y hasta que hierve. No hay termo: se toma al lado del fuego. */
export const MATE = {
  lista: 24, hierve: 96, /** Lo que lleva tomarlo. */ minutos: 20, alcance: 46, oye: 160, brasa: 24, rueda: 74, cuantos: 6,
  /** Dónde se apoya, desde el fuego. */ lado: { x: 12, y: 3 },
  da: { agua: 25, calor: 25, sueno: 8, comida: 4 }, /** Lo que rinde con el agua hervida. */ quemado: 0.5, quiere: 3, niega: -25,
};
export const CAMA = { catre: 1.6, cueros: 1.2 };
/** pide: cada ingrediente, con lo que sirve para eso, lo más barato primero. filo: con qué cortar. da: lo que sale, si se hace en cualquier lado. */
export const RECETAS = {
  hachaPiedra: { pide: [{ de: ['piedra'], cuantos: 1 }, { de: ['vara', 'palo'], cuantos: 1 }, { de: ['cuerda'], cuantos: 1 }], da: ['hachaPiedra', 1] },
  lanza: { pide: [{ de: ['vara', 'palo'], cuantos: 1 }], filo: true, da: ['lanza', 1] },
  arco: { pide: [{ de: ['vara'], cuantos: 1 }, { de: ['cuerda'], cuantos: 1 }], filo: true, da: ['arco', 1] },
  flecha: { pide: [{ de: ['vara'], cuantos: 1 }, { de: ['piedra'], cuantos: 1 }, { de: ['pluma'], cuantos: 1 }], da: ['flecha', 4] },
  honda: { pide: [{ de: ['cuerda'], cuantos: 2 }], da: ['honda', 1] },
  caronero: { pide: [{ de: ['sable'], cuantos: 1 }, { de: ['palo', 'vara'], cuantos: 1 }], filo: true, da: ['caronero', 1] },
  cuerda: { pide: [{ de: ['paja'], cuantos: 2 }], da: ['cuerda', 1] },
  tientos: { pide: [{ de: ['cueroChico'], cuantos: 1 }], filo: true, da: ['cuerda', 3] },
  boleadoras: { pide: [{ de: ['piedra'], cuantos: 3 }, { de: ['cueroChico', 'cueroSeco'], cuantos: 1 }], filo: true, da: ['boleadoras', 1] },
  velas: { pide: [{ de: ['grasa'], cuantos: 2 }], da: ['vela', 3] },
  maleta: { pide: [{ de: ['cueroSeco', 'suela'], cuantos: 1 }, { de: ['cuerda'], cuantos: 2 }], filo: true, da: ['maleta', 1] },
  lazo: { pide: [{ de: ['suela'], cuantos: 1 }] },
  botas: { pide: [{ de: ['suela'], cuantos: 1 }] },
  charque: { pide: [{ de: ['carneCruda'], cuantos: 1 }] },
  panuelo: { pide: [{ de: ['lana'], cuantos: 1 }] },
  poncho: { pide: [{ de: ['lana'], cuantos: 4 }] },
} as const;
/** arcon y estante: kilos que entran. suelo: a qué distancia se junta con lo que ya está tirado. */
export const MONTON = { radio: 22, arcon: 200, estante: 100, suelo: 14, pila: 400, /** Del escondite: a cuánto hay que cavar. */ cavar: 14, cavarMinutos: 20 };

/** --- Etapa 3: el pago --- */
export const PERRO = { radio: 30, /** A cuánto se abre su panel, cada cuánto ladra y hasta dónde busca un montón. */ cerca: 20, cadaLadrido: 8, come: 100, /** Veces que hay que darle de comer, una por día. */ confianza: 3, huye: 60, andar: 40, seguir: 62, /** Atrás del caballo; y a cuánto reaparece si quedó cortado. */ corre: 210, aparece: 520, oye: 170, hambre: 2880, seVa: 7200, cuida: 0.2 };
export const VENDIMIA = { desdeMes: 1, hastaMes: 3, desde: 8, hasta: 18, golpes: 8, canastos: 3, pisadas: 12, periodo: 1.1, franja: [0.32, 0.68], espera: 4320, damajuanas: [2, 5], sarmientos: 3, radio: 26 };
export const VINO = { calor: 25, sueno: -12, borracho: 150, tope: 600, /** Las que se rompen si te hieren. */ rotas: 1,
  /** Salud perdida de golpe que las rompe; radianes que se tuerce el rumbo; lo que se achica la franja del lazo por lado. */ golpe: 5, tuerce: 0.5, franja: 0.08 };
export const MARCA = { segundos: 5, /** El hierro se calienta en un fogón prendido, a esta distancia del corral. */ fuego: 130, reconoce: 60, chance: 0.5, espera: 1440, buscado: 25 };
export const PELEA = { separar: 6, dejar: -8, fama: 3, /** Minutos antes del final en que ya no se puede separar. */ margen: 60 };
export const TRATO = { ayuda: 12, vendimia: 25, regalo: 8, minga: 6, baile: 12, robo: -45, saqueo: -10, /** Lo que se cuentan entre ellos. */ contagio: 0.3, amigo: 25, regala: 40, putea: -25, niega: -60, cadaRegalo: 8640 };
export const CASA = { ladra: 70, cadaLadrido: 6, /** Probabilidad de alhaja en el arcón, de una maleta y de unas alforjas. */ alhaja: 0.3, maleta: 0.3, alforjas: 0.3, /** Minutos de alerta: por un robo, y por un ladrido. */ alerta: 2880, aviso: 480, repone: 8640, buscado: 25, fama: 12, salen: [8, 18] };
export const LADRONES = { hora: 120, lejos: 420, probabilidad: 0.14, parte: 0.34 };
export const LUZ = { /** Cuánto se corre si vas agachado, y fama por enterrar un hueso. */ agachado: 0.4, fama: 3, probabilidad: 0.25, ve: 260, huye: 90, velocidad: 34, apaga: 26, cavar: 6, plata: [15, 60], hallazgo: [0.35, 0.35] };
export const DUENO = { aparece: 8640, vuelve: 17280, pide: 30, rompe: 45 };
export const BAILE = { fuego: 120, desde: 19, minutos: 360, damajuanas: 1, carne: 4, trato: 10, fama: 10, pelea: 0.35 };
export const MINGA = { amigos: 2, carne: 4, minutos: 480 };

/** --- Etapa 4: el caballo y el país --- */
export const CABALLO = {
  /** Veces la velocidad de a pie. paso: sin fondo, o redomón recién domado cuesta arriba. */
  trote: 2, galope: 2.9, paso: 1.05, monte: 0.45, nado: 0.6, vado: 0.7,
  /** Segundos de 100 a 0 de aire al galope, y de 0 a 100 al trote y parado. */
  galopa: 26, resuella: 55, descansa: 22, /** Con menos aire que esto no arranca a galopar. */ minimoAire: 12,
  /** Segundos de 100 a 0 de fondo al trote; galopando y nadando se va tantas veces más rápido; en pelo, un poco más. */
  aguanta: 420, exige: 2.6, pelo: 1.25, /** Segundos de 0 a 100 suelto o parado, y con vos arriba quieto. */ repone: 260, reponeMontado: 700,
  cansado: 18,
  montar: 28, silbido: 460, seguir: 170, lejos: 34, /** Más lejos que esto, el que te sigue se queda. */ pierde: 900,
  carga: 40, bultos: 8, recado: 14,
  /** Bagual: a cuánto dispara de a pie, agachado y a caballo; velocidad y cuánto corre. */
  huye: 125, huyeAgachado: 46, huyeMontado: 104, dispara: 150, susto: 3.2,
  enlazar: 78, enlazarMontado: 96, largo: 130,
  /** Jineteada: período del pulso, franja buena, aciertos que pide un bagual y uno redomón, fallas que se aguantan. */
  pulso: 0.95, franja: [0.3, 0.7], aciertos: 8, aciertosRedomon: 4, fallas: 3, caida: 12, tiempo: 1.9,
  /** Mansedumbre al domarlo, segundos de andarlo para sumar 100, y chance de corcovear al montar un redomón recién hecho. */
  domado: 40, amansa: 520, corcovea: 0.55,
  /** Chance por noche de que te lleven uno que quedó solo en el campo. */
  roban: 0.07, precio: [18, 34], cambio: 4, venta: 0.6, robado: { buscado: 25, fama: 8 },
};
export const RIO = {
  /** Lo que sube o baja por minuto de juego. */
  chica: { lluvia: 0.3, tormenta: 0.62, baja: 0.11 }, grande: { lluvia: 0.07, tormenta: 0.16, baja: 0.018 },
  /** Desde acá el paso está cerrado. */
  cierra: 55, /** Medio ancho del agua que ya es río grande. */ ancho: 27, /** Salud por segundo que saca el agua a quien se queda sin fuerzas o lo agarra la creciente. */ arrastra: 7,
};
export const FAUNA = { /** Lado del cuadrado que tiene, o no, una tropa. */ bloque: 1700, vacas: 0.34, baguales: 0.15, bichos: 0.42, aparece: 1250, olvida: 1900, vuelve: 17280 };
export const CARTA = { cuadro: 2048, ve: 1500, cuenta: 9000 };

/** --- Etapa 4: la gente de los sitios y del camino --- */
/** Distancias en píxeles. reconoce: con este buscado, un soldado a `alarma` te da la voz de alto. */
export const PAISANOS = { aparece: 1100, seVa: 1500, mira: 90, reconoce: 60, alarma: 140, /** Hasta dónde se cuenta que un caballo está ahí, y que vieron el robo. */ caballo: 200, testigo: 260 };
/** olvida: puntos por día que vuelven a cero. trato: lo que suma cada compra o venta, hasta topeTrato. */
export const RENOMBRE = { niega: -60, frio: -20, amigo: 25, olvida: 1, trato: 1, topeTrato: 30, caballo: 3, rumbos: 1, paces: 10, robo: -40, marca: -3, robado: -8 };
/** En reales, antes de lo que cambie el sitio y el renombre. caro: cuánto varía de un sitio a otro, para cada lado. */
export const TRATOS = {
  caro: 0.15, /** Lo que pesa el renombre: 100 puntos son este tanto. */ renombre: 0.2,
  /** Cerca de Montevideo el cuero se paga hasta esto de más, y se apaga a tantos píxeles. */ puerto: 0.5, lejos: 48000,
  chifle: 3, herrero: { compra: { alhaja: 12, facon: 4, hacha: 5, caronero: 6, sable: 10, trabuco: 14 }, venta: { facon: 9, hacha: 11, caronero: 14, sable: 26 } },
  toldos: { compra: { damajuana: 26, cueroSeco: 10 }, venta: { lazo: 6, yuyos: 2, recado: 12, boleadoras: 5, arco: 7, flecha: 1 } },
  /** Lo más caro que paga alguien por un caballo tuyo: menos que lo más barato que te venden. */ topeCompra: 16,
};
export const CRUCE = {
  /** Segundos de viaje por camino entre uno y otro (mínimo y máximo); a campo traviesa cuentan la mitad. Da menos de ocho por hora. */
  cada: [470, 640], campo: 0.5,
  /** Aparece entre estos píxeles, fuera de la vista. */
  desde: 420, hasta: 560, alcance: 60, llega: 44, andar: 50,
  /** La partida corre parecido a tu trote; después de `aguante` segundos afloja y a los `tope` abandona. */
  persigue: 132, cansada: 112, aguante: 20, tope: 40, pierde: 520,
  /** Segundos que esperan una respuesta, salud que saca una pelea y la que siempre queda. */
  paciencia: 30, pelea: 22, piso: 6,
};
