/** Todos los números ajustables. "Segundos" son de juego sin dormir; durmiendo pasan DORMIR.ritmo veces más rápido. */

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

export const PASOS = { flojo: 0.8, agachado: 0.55, pesoLibre: 30, porKilo: 0.02, minimo: 0.4 };

export const COMIDA = { carneAsada: 45, carneCruda: 20, galleta: 15, trago: 30, beber: 35, sorbos: 4 };
/** Kilos. */
export const PESO = { facon: 0.5, lazo: 1.5, chifle: 1, carneCruda: 3, carneAsada: 2.5, galleta: 0.2, cuero: 12, cueroMarcado: 12, yuyos: 0.1 };
/** Minutos de juego hasta que se pasa la carne, desde que se obtuvo. */
export const CARNE = { cruda: 1440, crudaVerano: 720, asada: 2880, enferma: 0.5 };
export const TOPES = { bultos: 24, cantidad: 99, sabidos: 120, largoTema: 40, tumbas: 6, plata: 99999, viboras: 8,
  /** Kilos que se pueden juntar de un muerto. */
  peso: 50 };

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
  /** Probabilidad de pasar a cada clima, en orden: despejado, nublado, lluvia, tormenta. La lluvia sale solo del nublado. */
  cambio: {
    despejado: [0.75, 0.25, 0, 0],
    nublado: [0.45, 0.3, 0.25, 0],
    lluvia: [0, 0.6, 0.25, 0.15],
    tormenta: [0, 0.5, 0.5, 0],
  },
};

export const ROPA = {
  /** Puntos de agua por segundo. */
  lluvia: 0.8, tormenta: 1.4, paso: 45,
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
};
export const FAENA = { segundos: 12, carne: 6, porCorte: 0.25, calidadMinima: 0.25, pudre: 1440, osamenta: 4320 };

export const PEON = {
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
  cuantas: { verano: 6, 'otoño': 4, invierno: 1, primavera: 4 },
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
  compra: { cuero: 12, cueroMarcado: 6 },
  venta: { galleta: 1, yuyos: 3, lazo: 8, facon: 10 },
};
