/** Los números de la pulpería: tragos, fiado, deudas y piñas. Plata en reales; un día de juego son 1440 minutos y un mes del almanaque. */
export const TRAGO = {
  /** borracho se suma en la misma cuenta que la damajuana (VINO). desde: año en que se consigue. */
  cana: { precio: 1, borracho: 70, calor: 14, desde: 1797 },
  vino: { precio: 1, borracho: 40, calor: 8, desde: 1797 },
  ginebra: { precio: 3, borracho: 85, calor: 14, desde: 1804 },
  /** La traen los ingleses, y solo a Montevideo [a verificar]. */
  cerveza: { precio: 3, borracho: 28, calor: 0, desde: 1807 },
} as const;
export const MONA = {
  /** Con esto encima se cae dormido; los minutos que duerme y el piso de salud. */ tumba: 420, minutos: 420,
  caballo: 0.4, /** A qué distancia aparece. */ lejos: [420, 900] as [number, number], robo: 0.25, parte: 0.4,
  /** Pico desde el que hay resaca, minutos de resaca por punto de pico, y lo que seca por minuto. */ resaca: 230, dura: 1.6, seca: 0.03,
  sueno: -4, agua: -3, /** Desde acá se le nota. */ mareado: 300,
};
export const CONVIDAR = { trato: 2, aprecio: 6, fama: 1 };

export const FIADO = {
  /** Crédito: base, más un poco por cada punto de trato y de fama. */ base: 6, trato: 0.35, fama: 0.12, tope: 45,
  /** Minutos hasta que se atrasa y hasta que mandan a cobrar. */ atrasa: 2880, mucha: 5760, plazo: 2880, juego: 1440,
  /** Por hora, de que te cruce quien cobra. */ cruza: 0.22, lejos: 190, pierde: 460, espera: 90, anda: 62,
  /** Faltas desde las que viene con otros, y desde las que se lleva un animal. */ patota: 2, animal: 4,
  trabajo: 14, minutos: 480, /** Lo que cuesta decir que no se paga. */ niega: { fama: -5, trato: -25 }, /** Lo que cuesta hacerse el distraído. */ falta: { fama: -2, trato: -6 }, desde: 7, hasta: 20,
  /** Lo que vale un animal para saldar. */ caballo: 40, vaca: 22,
};
/** La voz de una deuda vencida. */
export const VOZ = {
  /** Píxeles: lo que se sabe enseguida, lo que avanza por día, y lo más lejos que llega por cada real. */ pago: 2500, anda: 9000, porReal: 900,
  /** Cuánto más rápido corre si dijiste que no pagabas. */ niega: 2,
  /** De 0 a 1: quiénes lo gritan, quiénes lo dicen al saludar (hasta), y de los del camino, cuántos. */ grita: 0.35, dice: 0.75, camino: 0.6,
  /** Píxeles a los que se oye. Minutos entre un grito y otro, y entre una mirada y otra. */ oye: 110, calla: 200, mira: 2,
};
export const PINAS = {
  /** Lo que saca un golpe que entra, uno cambiado y uno atajado. */ entra: 24, cambia: 12, azar: 8,
  /** De que muestre lo que de verdad va a hacer; el vino lo tapa. */ avisa: 0.8, mareo: 0.45,
  /** Aguante de más por cada uno que lo acompaña. */ otro: 0.5,
  salud: 26, piso: 12, minutos: 90, gana: 8, fama: 2, pegaDebiendo: -5, correr: 0.6,
};
export const MESA = {
  radio: 40, /** Más lejos que esto, se dejó la partida. */ deja: 110, /** Minutos que se van: por mano, o por tiro de taba. */ minutos: { truco: 8, conga: 15, taba: 2 },
  plata: [2, 5, 10, 20], tiro: [1, 2, 5], /** Lo que se puede poner de palabra, si le alcanza la confianza. */ palabra: [5, 10, 20, 40], /** Lo que vale el poncho arriba de la mesa. */ poncho: 12,
  /** Un parroquiano apuesta hasta su plata por esto. */ estira: 1.5, /** Con menos aprecio no se sienta. */ aprecio: -55,
  gana: 1, pesco: -2, ofende: -5, /** Lo que devuelve el tramposo, en apuestas. */ devuelve: 6,
};
