/**
 * Lo que se dice en el campamento y en la leva. Puro y liviano: charla-pais.ts lo usa.
 * Gente inventada. Lo histórico dudoso, en docs/etapa-9.md.
 */
import { reales } from './avisos.ts';
import { papeleta } from './cabildo-papeles.ts';
import type { Vista } from './charla-pais.ts';
import { ENGANCHE, LEVA } from './numeros-tropa.ts';
import { MINUTOS_DIA, mesDe, mes } from './tiempo.ts';
import type { IdBando } from './tipos-bandos.ts';
import type { ClaseTarea } from './tipos-tropa.ts';
import type { Cruce, Mundo } from './tipos.ts';

export const ROLES = ['sargento', 'pagador', 'jefe', 'cantor', 'jugador', 'curandera', 'volvedor', 'liberto', 'lancera', 'cocinera'] as const;
export type Rol = (typeof ROLES)[number];
export const NOMBRE_ROL: Record<Exclude<Rol, 'jefe'>, string> = {
  sargento: 'El sargento Ferreira', pagador: 'El pagador', cantor: 'Lucero, el cantor', jugador: 'El tuerto Ibarra', curandera: 'Ña Rosaura',
  volvedor: 'Nicanor', liberto: 'Joaquín', lancera: 'La Melchora chica', cocinera: 'Doña Sinforosa',
};
export const PARA_ROTULO: Record<Rol, string> = {
  sargento: 'con el sargento', pagador: 'con el pagador', jefe: 'con quien manda', cantor: 'con el cantor', jugador: 'con el de los naipes',
  curandera: 'con la curandera', volvedor: 'con el del rincón', liberto: 'con Joaquín', lancera: 'con la lancera', cocinera: 'con la cocinera',
};

export const TAREA_DICHA: Record<ClaseTarea, { orden: string; corto: string }> = {
  lena: { orden: 'Leña para los fogones. Al noroeste hay un árbol caído.', corto: 'traer leña' },
  agua: { orden: 'Agua. El pozo queda al nordeste. Traela y no la derrames.', corto: 'traer agua' },
  lanza: { orden: 'Lanza al poste, a caballo y al galope. Dos de tres.', corto: 'ejercicio de lanza' },
  guardia: { orden: 'Guardia esta noche, en el puesto del norte. Sin dormirse.', corto: 'guardia de noche' },
  arreo: { orden: 'Se desbandó la caballada. Juntala desde las sogas.', corto: 'juntar la caballada' },
};

/** Cada cual con su motivo y su duda. */
export function loQueDice(m: Mundo, rol: Rol, jefe: string): string[] {
  const f = m.yo.genero === 'ella';
  const k = mesDe(m.minuto);
  const dia = Math.floor(m.minuto / MINUTOS_DIA);
  const de = <T>(q: readonly T[]): T => q[dia % q.length]!;
  switch (rol) {
    case 'jefe':
      return jefe === 'Artigas'
        ? ['Te hace lugar junto al fuego y te alcanza un mate.', de(['Escucha hasta el final, sin apurarte. Después pregunta por el pago: cómo están las casas.', 'Oye más de lo que habla. Pregunta si la gente come, y anota algo.'])]
        : [`${jefe} tiene la mesa llena de papeles y poco tiempo.`, '«Lo que tenga que decir, dígaselo al sargento.»'];
    case 'cantor': return de([['«Canto lo que pasó. Si pasó mal, le cambio el final.»'], ['«Hay una del que se fue a la guerra por tres meses. Ya lleva seis coplas.»'], ['«Me pagan con charque. Por eso las canciones son duras.»']]);
    case 'jugador': return de([['«Truco, taba o lo que sea. Fío no, que mañana capaz no estás.»'], ['«El ojo lo perdí mirando cartas ajenas. Con el otro me alcanza.»'], ['«Acá se juega la paga antes de cobrarla. Por eso nadie pierde nada.»']]);
    case 'curandera': return [de(['«Yuyos, trapo limpio y paciencia. De lo último queda poco.»', '«El que grita, aguanta. Yo miro primero al que se quedó callado.»', '«Me traen heridos y me piden milagros. Agua les pido yo, y no traen.»'])];
    case 'volvedor': return de([['«Tengo el trigo sin juntar y una mujer que no sabe si vivo.»', '«Esta noche, capaz. O la otra. No me mires así, que no dije nada.»'], ['«Vine por tres meses. Ya van dos cosechas.»']]);
    case 'liberto': return [de(['«Me anotaron con la palabra libertad al lado. Todavía no vi que la cumplan.»', '«Aprendí a leer para leer mi papel. Le falta una firma.»']), de(['«Mientras tanto pongo el pecho adelante, que es donde nos ponen.»', '«Si la cumplen, me voy a buscar a mi madre.»'])];
    case 'lancera': return [f ? '«¿Venís a quedarte? Traé tu lanza, que acá nadie te la carga.»' : '«¿Que si las mujeres pelean? Preguntale al que me quiso sacar el caballo.»', '«Curo, cocino y cargo. El orden lo pone el enemigo.»'];
    case 'cocinera': return de([['«Charque y galleta. El que quiera otra cosa, que la cace.»'], ['«Seguí a mi hombre hasta acá. Él siguió de largo y yo me quedé.»'], ['«Hay guiso. No preguntes de qué.»']]);
    case 'pagador': return k < mes(1815, 1) ? [de(['«La paga viene en camino. Hace rato que camina.»', '«Traje el cofre, el libro y la llave. Plata, no me dieron.»'])] : [de(['«Yo anoto todo. Lo que no tengo es con qué.»', '«Los muertos me firman más rápido que los vivos. Esos no vuelven a preguntar.»'])];
    case 'sargento': return [de(['«Acá se come poco, se duerme menos y no se pregunta cuánto falta.»', '«Al que llora de noche lo pongo de guardia. Que por lo menos mire.»', '«No me digas señor. Decime qué se rompió.»'])];
  }
}

/** Te fuiste de ese bando hace poco: te siguen buscando. */
export const desertorDe = (m: Mundo, bando: IdBando): boolean => {
  const cuando = m.tropa.desertor[bando];
  return cuando !== undefined && m.minuto - cuando < ENGANCHE.rencor * MINUTOS_DIA;
};

export type OpcionLeva = 'papeleta' | 'pagar' | 'hablar' | 'monte' | 'ir';
/** Lo que se ve cuando la partida viene a llevar gente. */
export function vistaLeva(m: Mundo, c: Cruce, d: { hablado: boolean; alcanzado: boolean; montado: boolean; final: string[] }, bando: IdBando): Vista {
  const desertor = desertorDe(m, bando);
  const titulo = `${c.nombre}, la leva`;
  if (d.final.length) return { titulo, parrafos: d.final, opciones: [{ que: 'seguir', rotulo: 'Seguir viaje' }] };
  const quienes = bando === 'artiguista' ? 'la patria' : bando === 'porteno' ? 'Buenos Aires' : 'su majestad';
  const dicho = desertor ? '«A vos te conozco. Te fuiste sin saludar.»' : d.alcanzado ? '«Corriste lindo. Los que corren así nos sirven.»' : `«Alto. Sin papeleta ni patrón, a servir a ${quienes}.»`;
  return {
    titulo,
    parrafos: [dicho],
    opciones: [
      ...(!desertor && papeleta(m) ? [{ que: 'papeleta', rotulo: 'Mostrar la papeleta' } as const] : []),
      ...(m.jugador.plata >= LEVA.precio ? [{ que: 'pagar', rotulo: `Pagar al cabo (${reales(LEVA.precio)})` } as const] : []),
      ...(!d.hablado && !d.alcanzado ? [{ que: 'hablar', rotulo: 'Convencerlo de que no servís' } as const] : []),
      ...(!d.alcanzado ? [{ que: 'monte', rotulo: d.montado ? 'Picar para el monte' : 'Correr para el monte' } as const] : []),
      { que: 'ir', rotulo: 'Ir con ellos' },
    ],
  };
}
