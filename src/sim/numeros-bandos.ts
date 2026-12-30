/** Los números de los bandos. Minutos de juego, reales y píxeles. */
export const BANDO = {
  /** Trato, media fama, encargos y renombre del lugar que hacen falta para que te propongan algo. */
  conocido: 20, porEncargo: 8,
  /** Con este trato o menos, ese bando te tiene por enemigo. */
  enemigo: -30,
  /** Lo que sube el trato al jurar, y lo que alguien te deja al dejarlo. */
  alJurar: 10, alDejar: -45, famaAlDejar: -6, buscadoAlDejar: 15,
  /** Dos cambios marcan: esto de más, con todos y en la fama; y cuesta más que te crean. */
  marcaTrato: -8, marcaFama: -8, marcaUno: 6, marcaDos: 15,
  /** Días que tarda el nuevo en creerte si venís de otro. */
  creer: 6, /** Y lo que puede llegar a quererte de entrada. */ creerTope: 10,
  /** Días hasta que vuelven a proponerte algo si dijiste que no, o si te fuiste. */
  preguntan: 3, vuelve: 10,
  /** El tuyo: fama y gente que hacen falta, y cuántos más entran. */
  fama: 30, gente: 3, cupoPropio: 2, tope: 8,
  /** Precios donde manda el tuyo y donde manda un enemigo. El tuyo propio, en los pueblos. */
  amigo: 0.9, contrario: 1.15, propio: 0.95,
  /** Lo que te cobra de más una partida enemiga. */
  partida: 10,
  /** Renombre que se mueve en los pueblos al jurar. */
  pueblos: 8,
  /** Tu gente: lo que pierde el que odia lo que juraste, al jurar y por día; lo que gana el que lo quería. */
  odio: -25, odioDia: -2, gusto: 8,
};

export const ENCARGO = {
  exito: 12, fallo: -15, famaFallo: -2, /** Soltarlo a tiempo duele menos. */ soltar: -8,
  /** Minutos hasta que te vuelven a dar algo. */ descanso: 720,
  /** Partes: distancias, paga y plazo. */ lejos: [2500, 18000] as const, parte: { paga: 8, porPx: 1500, tope: 30, dias: 2, porDia: 12000 },
  caballos: { paga: 12, dias: 10 }, cueros: { min: 3, max: 5, paga: 6, dias: 8 }, viveres: { min: 4, max: 8, paga: 3, dias: 6 },
  /** hallan: chance por noche de que lo encuentren en tu rancho. */
  esconder: { paga: 20, dias: 4, hallan: 0.08, hambre: 2, buscado: 30, /** Hora en que come. */ hora: 1200 },
  /** A esta distancia de quien recibe tienen que estar tus caballos. */ caballo: 420,
};
