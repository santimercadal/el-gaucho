/** Para qué sirve cada cosa y cómo se consigue lo que falta. Sin Phaser. */
import type { Articulo, Receta } from '../sim/tipos.ts';

export const PARA_QUE: Record<Articulo, string> = {
  facon: 'Para carnear, cortar y defenderte.', lazo: 'Para enlazar vacas y baguales.', chifle: 'Lleva agua. Se llena en el pozo o el arroyo.',
  carneCruda: 'Asala al lado de un fogón.', carneAsada: 'Lo que más llena.', galleta: 'Llena poco, pero no se pasa.', cuero: 'Se vende, o se estaquea al sol.',
  cueroMarcado: 'Tiene dueño: te pagan la mitad.', yuyos: 'Alivian el veneno y el empacho.', hacha: 'Para voltear árboles.', palo: 'Para construir.', vara: 'Para construir, y para mangos y lanzas.',
  lena: 'Alimenta el fogón.', paja: 'Para techar, y para hacer cuerda.', corteza: 'Curte los cueros en el noque.', cueroSeco: 'Se curte, o se vende mejor que fresco.', cueroSecoMarcado: 'Seco, pero con marca ajena.',
  suela: 'Cuero curtido: da lazos y botas.', sarmiento: 'Para plantar un parral.', damajuana: 'Vino. Se toma, se convida o se vende.', alhaja: 'Se vende bien. O se regala.', recado: 'Para montar sin cansar al caballo.',
  charque: 'Carne seca: dura mucho.', pan: 'Pan casero.', leche: 'De hoy: mañana ya no sirve.', queso: 'Llena y se guarda.', lana: 'Para tejer un pañuelo o un poncho.',
  marcela: 'Yuyo para la panza.', guaco: 'Yuyo contra la víbora.', lanza: 'Para pelear y para el chancho cimarrón.', boleadoras: 'Para voltear ñandúes y venados.', tenaza: 'Corta el alambre.',
  yerba: 'Para el mate.', mate: 'Falta yerba, caldera y un fuego.', caldera: 'Calienta el agua del mate.', pluma: 'De ñandú. La compra la pulpería.', grasa: 'Con dos, al fuego, salen velas.',
  cueroChico: 'Da tientos o retoba boleadoras.', vela: 'La compra la pulpería.', piedra: 'Corta, y es la cabeza de un hacha.', cuerda: 'Para atar.', hachaPiedra: 'Voltea árboles, más lento. Se gasta.',
  caronero: 'El facón largo: llega más lejos. También carnea.', sable: 'Para pelear, a pie y a caballo.', arco: 'Caza y pelea de lejos, sin ruido. Lleva flechas.', flecha: 'Para el arco. La que acierta se recupera.',
  honda: 'Tira piedras. Voltea animales chicos.', trabuco: 'Un tiro de cerca. Cargarlo lleva su rato.', polvora: 'Una carga de trabuco cada una.', maleta: 'De cuero. Cruzada al cuerpo, te entra más.',
  alforjas: 'Van sobre el recado: el caballo lleva más.',
};

export const QUE_ES: Record<Receta, string> = {
  cuerda: 'Paja retorcida. Se hace en cualquier lado.', tientos: 'Cuero cortado en tiras: tres cuerdas.', hachaPiedra: 'Para voltear árboles sin comprar una. Se gasta.',
  lanza: 'Una vara con punta.', arco: 'Una vara doblada y una cuerda.', flecha: 'Cortas, con punta de piedra. Salen cuatro.', honda: 'Cuerda trenzada, con un hueco para la piedra.', caronero: 'De una hoja de sable, acortada.', boleadoras: 'Tres piedras retobadas en cuero.', velas: 'Al lado de un fogón. Salen tres.', lazo: 'Trenzado de cuero curtido.', botas: 'Te las ponés al terminar.',
  charque: 'Con sol, en tu estaqueadero.', maleta: 'Un cuero curtido o seco, atado con tientos.', panuelo: 'Se teje en tu rancho, si perdiste el tuyo.', poncho: 'Se teje en tu rancho, si perdiste el tuyo.',
};

/** Cómo se consigue un ingrediente. */
export const DE_DONDE: Partial<Record<Articulo, string>> = {
  cueroSeco: 'El cuero se seca en el estaqueadero.',
  piedra: 'Las piedras se juntan al pie de las rocas.', vara: 'Las varas se cortan de un árbol, con facón o con una piedra.', palo: 'Los palos salen de voltear un coronilla.',
  paja: 'La paja se corta parándote en un pajonal.', cuerda: 'La cuerda se hace con paja o con un cuero chico.', cueroChico: 'Los cueros chicos salen de la caza.', grasa: 'La grasa sale de la caza.',
  suela: 'La suela es cuero curtido en el noque.', carneCruda: 'La carne sale de carnear.', lana: 'La lana sale de las ovejas.',
  pluma: 'Las plumas son de ñandú.', sable: 'Lo vende el herrero, o queda tras una batalla.',
};
