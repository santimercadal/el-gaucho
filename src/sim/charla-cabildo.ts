/** Lo que se dice en el Cabildo y adentro del calabozo. Sin lógica. */
import { autoridad } from './ciudad-despues.ts';
import { abolida, otraGente } from './epoca.ts';
import type { Saber } from './tipos.ts';
import type { Celda, ClasePapel, ClasePasquin, Falta } from './tipos-cabildo.ts';

export const NOMBRE_PAPEL: Record<ClasePapel, string> = { papeleta: 'la papeleta de conchabo', titulo: 'el título de tu tierra', carta: 'la carta de recomendación' };
export const MOTIVO: Record<Falta, string> = {
  cuero: 'Por cuero de marca ajena.', pelea: 'Por andar a las piñas en la ciudad.', deuda: 'Por multas sin pagar.', sinPapeles: 'Por andar sin papeles y buscado.',
  papelFalso: 'Por presentar un papel falso.', pasquin: 'Por clavar un pasquín.', robo: '«Por robo», dice el papel. Así llaman acá a ayudar a que alguien se vaya libre.', bando: 'Por el bando que seguís.',
};
export const BANDO_DICHO = { realista: 'los del Rey', artiguista: 'los de Artigas', porteno: 'los porteños', portugues: 'los portugueses' } as const;
export const ROTULO_PASQUIN: Record<ClasePasquin, string> = {
  alcalde: 'Contra el alcalde y sus precios', realista: 'Por el Rey', artiguista: 'Por los de Artigas', porteno: 'Por Buenos Aires', portugues: 'Por los portugueses',
};
export const CLAVADO: Record<ClasePasquin, string> = {
  alcalde: 'A la mañana hay corrillo en la plaza: todos leen lo del alcalde, los que saben y los que no.',
  realista: '«Viva el Rey», en letra grande. A la mañana discuten en el mercado.',
  artiguista: 'A la mañana lo leen en voz baja: se habla de los de Artigas en cada puesto.',
  porteno: 'A la mañana hay dos bandos en el mercado, y uno cita tu papel.',
  portugues: 'A la mañana lo arrancan, pero ya lo leyó media plaza.',
};
/** Los que caen presos cuando ya no hay amo del que escaparse ni toldería a la que volver. */
const EN_CELDA_DESPUES: Partial<Record<Celda, DeLaCelda>> = {
  charrua: {
    nombre: 'Avelino', quien: 'un hombre callado, de los que crió otra familia',
    llega: 'El otro preso no saluda: mira la claraboya. Al rato dice su nombre. «El que me pusieron.»',
    charla: ['«A mi madre la trajeron a pie desde Salsipuedes. La dieron en una casa, con un papel. Yo nací atrás de la cocina.»', '«Ella me hablaba en su lengua cuando no había nadie. Me quedan nueve palabras. No las digo acá.»', '«Mirá las hormigas del rincón: suben. Va a caer agua.»'],
    saber: 'monte', leccion: 'Te muestra a dormir con un ojo abierto y el otro escuchando la llave.',
  },
  portugues: {
    nombre: 'Joaquim', quien: 'un contrabandista de Río Grande',
    llega: '«Boa noite. Cama dura, caldo ralo, e você com cara de novo.» Cruza mercadería y lo cuenta riéndose.',
    charla: ['«Yerba, tabaco y ganado. Todo el mundo compra y después me mete preso el mismo que compró.»', '«El sargento cambia la guardia cuando canta el gallo. El gallo a veces se equivoca.»', '«La frontera la corrieron tantas veces que mi casa fue de tres países. La casa no se movió.»'],
    saber: 'mañas', leccion: 'Te cose un dobladillo falso donde entran dos reales y una carta.',
  },
  liberto: {
    nombre: 'Domingo Cabral', quien: 'un veterano acusado sin prueba',
    llega: '«Desapareció un recado y el último que saludó fui yo. Saludar sale caro.» Te hace lugar en el poyo.',
    charla: ['«La ley me hizo libre un lunes y soldado el martes. El sueldo todavía lo estoy esperando.»', '«Tengo una medalla de la guerra. La empeñé dos veces. La segunda no me la quisieron.»', '«Mi mujer le lleva empanadas al alcaide. Por empanadas también se sale.»'],
    saber: 'manos', leccion: 'Te enseña un nudo de talabartero que no se suelta aunque tiren dos.',
  },
};
export const enCelda = (c: Celda): DeLaCelda => ((c === 'liberto' ? abolida() : otraGente()) ? EN_CELDA_DESPUES[c] : undefined) ?? EN_CELDA[c];
/** Con el cargo que tenga hoy quien manda. */
export const rotuloPasquin = (p: ClasePasquin): string => (p === 'alcalde' ? `Contra ${autoridad()} y sus precios` : ROTULO_PASQUIN[p]);
export const clavadoHoy = (p: ClasePasquin): string => CLAVADO[p].replace('del alcalde', () => `d${autoridad()}`);

export type DeLaCelda = { nombre: string; quien: string; llega: string; charla: readonly string[]; saber: Saber; leccion: string };
export const EN_CELDA: Record<Celda, DeLaCelda> = {
  gaucho: {
    nombre: 'Ciriaco', quien: 'un gaucho sin papeles',
    llega: 'Un gaucho descalzo te hace lugar en el banco. «Caí por andar sin patrón. Patrón no tuve nunca.»',
    charla: ['«La papeleta dice que sos de alguien. Yo soy de mi caballo, y mi caballo quedó afuera.»', '«Me quisieron mandar a la tropa. Fui dos veces. A la tercera los perdí en un pajonal.»', '«Si salís antes que yo, buscá un zaino con una oreja cortada y soltalo al campo.»'],
    saber: 'lazo', leccion: 'Con el cinto de uno y la paciencia del otro te muestra cómo arma el lazo.',
  },
  charrua: {
    nombre: 'Guidaí', quien: 'un charrúa agarrado en una partida',
    llega: 'El otro preso no saluda: mira la claraboya. Al rato dice su nombre, una vez.',
    charla: ['«Nos corrieron de noche. A las mujeres y a los chicos los repartieron en las casas de acá.»', '«Ustedes preguntan de quién es la vaca. Yo pregunté de quién era el campo y me trajeron acá.»', '«Me preguntaron el nombre cuatro veces y escribieron cuatro distintos. A ver cuál sueltan.»'],
    saber: 'monte', leccion: 'Te enseña a oír quién pasa por la calle sin verlo: el paso, el peso, el apuro.',
  },
  portugues: {
    nombre: 'Joaquim', quien: 'un contrabandista portugués',
    llega: '«Bom dia. La comida, ruim. La compañía, según. Yo, contrabando, ¿y vos?» Lo dice como quien da la hora.',
    charla: ['«Yerba, tabaco y paños. Todo el mundo compra y después me mete preso el mismo que compró.»', '«El guardia de la noche duerme sentado. El de la madrugada, parado. Los dos duermen.»', '«Mi mujer está en Río Grande. Le mando cartas que escribe otro y lee otro.»'],
    saber: 'mañas', leccion: 'Te muestra cómo se esconde una moneda, un papel y una intención.',
  },
  liberto: {
    nombre: 'Domingo Cabral', quien: 'un liberto acusado sin prueba',
    llega: '«Faltó plata en una casa y yo pasé por la puerta. Con eso les alcanzó.» Te corre el jarro para que tomes.',
    charla: ['«La carta de libertad la tengo cosida adentro de la camisa. La miraron y dijeron que puede ser falsa.»', '«Once años junté, real por real, para comprarme. No me voy a dejar regalar otra vez.»', '«Mi hermana está preguntando por mí en cada puerta. Ella no afloja.»'],
    saber: 'manos', leccion: 'Te enseña a remendar cuero con un clavo y una tira. Era su oficio.',
  },
  bachiller: {
    nombre: 'El bachiller Ledesma', quien: 'un letrado que escribió de más',
    llega: 'Un hombre de levita gastada ordena papeles que no tiene. «Escribí una verdad con nombre y apellido. Error de principiante.»',
    charla: ['«La ley dice que nadie va preso sin causa. Causa siempre aparece.»', '«El que no sabe leer firma con una cruz lo que le pongan adelante. Vi firmar así una casa.»', '«Cuando salga voy a escribir lo mismo, pero sin firmarlo. Se aprende.»'],
    saber: 'palabra', leccion: 'Te dibuja las letras con un carbón en la pared. Borran, y empieza de nuevo.',
  },
};
