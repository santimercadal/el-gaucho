/**
 * Lo que se dice en la pelea. Los jefes conocidos se nombran y no hablan: hablan los de la fila, cada cual con su motivo.
 * Nombres inventados. Lo que no se sabe va en boca de alguien. Lo dudoso, en docs/etapa-9.md.
 */
import type { Batalla0, IdBatalla, Lado } from './campanas.ts';
import { puestosDe, type Voz } from './guerra-campo.ts';
import { mes } from './tiempo.ts';
import type { Papel } from './tipos-guerra.ts';

export const GRITOS = {
  apunten: { artiguista: '¡Apunten!', realista: '¡Apunten!', porteno: '¡Apunten!', portugues: 'Apontar!', ingles: 'Present!' } satisfies Record<Lado, string>,
  carga: { artiguista: ['¡A ese!', '¡Vamos!'], realista: ['¡A ese!', '¡A la carga!'], porteno: ['¡A la carga!', '¡A ese!'], portugues: ['Em frente!', 'Esse aí!'], ingles: ['Charge!'] } satisfies Record<Lado, readonly string[]>,
  bala: '¡Al suelo!',
  rendite: { artiguista: '¡Rendite!', realista: '¡Ríndase!', porteno: '¡Rendite!', portugues: 'Renda-se!', ingles: 'Surrender!' } satisfies Record<Lado, string>,
  bajen: '¡Bájenlo!', baja: '¡Bájenla!',
  manada: '¡La caballada!',
};

// ---------- Cómo se llaman ----------
export const BANDO_PELEA = (l: Lado, k: number): string =>
  ({ artiguista: k < mes(1825, 1) ? 'los artiguistas' : 'los orientales', realista: 'los del Rey', porteno: 'los porteños', portugues: k < mes(1822, 10) ? 'los portugueses' : 'los del Imperio', ingles: 'los ingleses' })[l];

const NOMBRES: Record<Voz, readonly string[]> = {
  oficial: [], mozo: ['Lorenzo Báez', 'Fermín Olmos', 'Justo Cardozo', 'Nicanor Paz', 'Isidro Luna'], veterano: ['Ciriaco Benítez', 'Rufino Suárez', 'Gregorio Maciel', 'Tadeo Ferreira'],
  liberto: ['Manuel Antonio', 'Joaquín Congo', 'José Mozambique', 'Mateo Cabinda', 'Pedro Benguela'], lancera: ['Juana Bautista', 'María Abiaré', 'Felipa Ríos'],
  charrua: ['Avelino', 'Ventura', 'Perico'], guarani: ['Ignacio Guaracy', 'Pascual Arapí'], recluta: [], caballerizo: ['Baltasar', 'Crispín', 'Zoilo', 'Hermenegildo'], enfermera: ['Ña Paula', 'Encarnación', 'Doña Simona', 'Rosario la partera'],
};
const DE_LADO: Record<Lado, Partial<Record<Voz, readonly string[]>>> = {
  artiguista: { oficial: ['Alférez Medina', 'Teniente Silveira', 'Capitán Cuadra'], recluta: ['Venancio'] },
  realista: { oficial: ['Teniente Bustillo', 'Alférez Arrúe'], recluta: ['Blas Otero', 'Andrés Pazos'] },
  porteno: { oficial: ['Teniente Ibarguren', 'Capitán Lezica'], recluta: ['Saturnino', 'Cosme Díaz'] },
  portugues: { oficial: ['Alferes Teixeira', 'Tenente Moura'], recluta: ['João Pinto', 'Vicente Alves'], caballerizo: ['Zeferino', 'Belmiro'], enfermera: ['Dona Rita', 'Benedita'] },
  ingles: { oficial: ['Lieutenant Moore'], recluta: ['Tom Kelly'], caballerizo: ['Dan Hughes'], enfermera: ['Mary Doyle'] },
};
export function nombreDeVoz(q: Batalla0, n: number): string {
  const p = puestosDe(q)[n];
  if (!p?.voz) return '';
  const l = DE_LADO[q.lados[p.lado]][p.voz] ?? NOMBRES[p.voz];
  return l[(q.mes + p.lado) % l.length]!;
}

// ---------- El oficial ----------
/** Lo que se cuenta en la fila esa mañana. El 0 y el 1 son los lados. */
const PARTE: Record<IdBatalla, readonly [string, string]> = {
  cardal: ['«Salimos de la plaza a buscarlos. Adentro había muralla. No me pregunte a mí.»', '«You. Local? We need hands for the horses and the wounded. No guns.»'],
  piedras: ['«Posadas quiere aguantar en la loma hasta que llegue gente de la plaza. Si llega.»', '«Artigas mandó rodearlos despacio. A caballo, por los costados, y sin apuro.»'],
  cerrito: ['«Nos agarraron durmiendo y nos sacaron del cerro. Soler dice que el cerro se vuelve a subir.»', '«Vigodet nos sacó de noche, y el cerro es nuestro. Ahora hay que quedárselo.»'],
  guayabos: ['«Dorrego viene cansado de buscarnos. Rivera dice que hoy lo dejemos encontrarnos.»', '«Hace meses que los corremos. Dorrego está contento de que hayan parado. Yo no tanto.»'],
  indiaMuerta: ['«Son menos, pero forman mejor. Rivera quiere pelear igual. Acá estamos.»', '«Eles são mais. Nós temos canhão e botas. Fique perto de mim.»'],
  catalan: ['«Latorre quiere caerles antes de que aclare. Si salen del campamento, son nuestros.»', '«Vêm antes do sol. Quem dorme hoje, dorme muito.»'],
  tacuarembo: ['«O conde diz que eles não esperam visita. Vamos ver.»', '«Los caballos están del otro lado del agua, y ellos de este. Latorre no lo vio venir. Yo tampoco.»'],
  rincon: ['«Aqui só tem cavalo e capim. Quem vai vir aqui?»', '«Rivera vino por los caballos, no por la gloria. Los caballos después sirven para algo.»'],
  sarandi: ['«Lavalleja dio la orden más corta que oí: carabina a la espalda y sable en mano.»', '«Bento Manuel manda e nós vamos. São muitos. Nós também.»'],
  ituzaingo: ['«Alvear manda una cosa, los jefes hacen otra, y por ahora viene saliendo bien.»', '«O marquês pensa que é só a retaguarda deles. Tomara.»'],
};
export const parteDe = (q: Batalla0, lado: 0 | 1): string => PARTE[q.id][lado];
export const YA_FORMADO: Record<Papel, string> = {
  lanza: 'Mantené la acción para bajar la lanza, y galopá.', pie: 'A pie. Pegá cuando se abren, y atajá cuando amagan.',
  caballada: 'Atrás, con los caballos. Que no disparen, y que no se los lleven.', heridos: 'Levantando gente. Vendala, cargala y llevala a la carreta.',
};
export const ROTULO_PAPEL: Record<Papel, string> = { lanza: 'A caballo, con la lanza', pie: 'A pie, con la gente', caballada: 'Cuidar la caballada', heridos: 'Levantar heridos' };
export const NOMBRE_PAPEL: Record<Papel, string> = { lanza: 'con la lanza', pie: 'a pie', caballada: 'con la caballada', heridos: 'con los heridos' };

// ---------- La fila ----------
type Dice = { antes: readonly string[]; gano: string; perdio: string };
const DICE: Record<Exclude<Voz, 'oficial'>, Dice> = {
  mozo: {
    antes: ['«Vine porque vino mi hermano. Él vino porque vine yo. Nadie se fijó.»', '«No me tiemblan las manos. Es el caballo.»', '«En casa dejé una vaca por parir. Pienso más en la vaca que en esto.»'],
    gano: '«Ganamos, dicen. Busco a mi hermano desde hace rato.»', perdio: '«Corrí. Los que no corrieron no te lo pueden contar.»',
  },
  veterano: {
    antes: ['«Comé algo ahora. Después no te va a pasar por la garganta.»', '«El que te apunta se arrodilla. Cuando se arrodilla, movete.»', '«No te pares nunca en el medio. A los parados los bajan.»'],
    gano: '«Ganamos. La última vez también, y acá estoy, igual de pobre.»', perdio: '«He perdido mejores. Vamos, antes de que nos cuenten.»',
  },
  liberto: {
    antes: [
      '«Me dieron el fusil y un papel: tantos años de servicio, y libre. El papel lo tiene el capitán.»', '«El que era mi amo cobró por mí. Ahora formo gratis. Raro, ¿no?»',
      '«Yo no peleo por el que manda. Peleo por el papel que dice que soy mío.»',
    ],
    gano: '«Subimos nosotros. Fijate quién sale en el parte.»', perdio: '«Si caigo preso me venden. Yo no me puedo rendir, ¿entendés?»',
  },
  lancera: {
    antes: ['«Vine atrás de mi compañero. Él cayó en otra. Yo ya tenía la lanza.»', '«Dicen que cocinar es más seguro. Se ve que nunca cocinaron para esta gente.»', '«La vara es liviana. Lo que pesa es el que te mira raro.»'],
    gano: '«Mañana van a contar que hubo mujeres. Pasado, que cuidábamos la olla.»', perdio: '«Hay criaturas en las carretas. Peleo hasta que crucen, y después corro.»',
  },
  charrua: {
    antes: [
      '«Vamos aparte, y nos vamos cuando queremos. Así quedó hablado.»', '«Los de enfrente nos corren de la tierra. Los de acá, todavía no. Hoy alcanza.»',
      '«Nos piden que carguemos primero. Después, para el reparto, nos piden que esperemos.»',
    ],
    gano: '«Nos llevamos los caballos que son nuestros. Y alguno más.»', perdio: '«Por el monte no entran a caballo. Vení, y pisá donde piso.»',
  },
  guarani: {
    antes: ['«Mi pueblo ardió. No quedó campana ni techo. De ahí vengo.»', '«Andresito nos enseñó a formar, y a leer la orden antes de cumplirla.»', '«Somos los de a pie, los del frío. Somos los que más venimos cayendo.»'],
    gano: '«Pudimos. No hay adónde volver a contarlo, pero pudimos.»', perdio: '«De los míos no veo a ninguno en pie. Ayudame a mirar.»',
  },
  recluta: {
    antes: ['«A mí me trajeron. Una tarde salí a comprar yerba, y acá estoy.»', '«No tengo nada contra esa gente. Ni los conozco.»', '«Me deben ocho meses. Si me matan, se los ahorran.»'],
    gano: '«Dicen que mañana reparten galleta. Eso sí es una victoria.»', perdio: '«¿Ya puedo soltar esto? Pesa.»',
  },
  caballerizo: {
    antes: ['«El cañón no los mata: los asusta. Y asustados no hay ejército que alcance.»', '«Sin caballos no hay pelea, y sin mí no hay caballos. Nadie me saluda.»'],
    gano: '«Los conté tres veces. Sobran. Eso no me había pasado nunca.»', perdio: '«Se fue la mitad. Con la otra mitad nos vamos nosotros.»',
  },
  enfermera: {
    antes: ['«Traé agua y trapos. Lo demás es rezo, y de eso hay de sobra.»', '«A la carreta sube cualquiera. Acá no pregunto por la divisa.»'],
    gano: '«Ganaron, me dicen. Yo cuento los mismos de siempre.»', perdio: '«Los tuyos ya se fueron. Los que no pueden caminar siguen acá.»',
  },
};
/** Del otro lado, los mismos miedos en otro idioma. */
const AFUERA: Partial<Record<Lado, Partial<Record<Voz, Dice>>>> = {
  portugues: { recluta: { antes: ['«Em casa é tempo de colheita. Aqui também, mas de gente.»', '«Disseram: três meses. Faz dois anos.»'], gano: '«Ganhamos. Minha mãe não sabe nem onde é isto.»', perdio: '«Água. Só isso. Depois me prende.»' } },
  ingles: { recluta: { antes: ['«I took the shilling for boots. Look at the boots.»'], gano: '«We won. Nobody told me what.»', perdio: '«Water, please.»' }, caballerizo: { antes: ['«They swam ashore half dead. Mind their feet.»'], gano: '«Fine horses here. Poor devils.»', perdio: '«Gone.»' }, enfermera: { antes: ['«Hold this. No, tighter.»'], gano: '«We won. Hold this.»', perdio: '«Hold this.»' } },
};
export function diceVoz(q: Batalla0, n: number, momento: 'antes' | 'gano' | 'perdio', vuelta: number): string {
  const p = puestosDe(q)[n];
  if (!p?.voz || p.voz === 'oficial') return p?.voz ? parteDe(q, p.lado) : '';
  const d = AFUERA[q.lados[p.lado]]?.[p.voz] ?? DICE[p.voz];
  return momento === 'antes' ? d.antes[(q.mes + n + vuelta) % d.antes.length]! : d[momento];
}

// ---------- Lo que se cuenta después ----------
/** Va al almanaque. Primero lo que se vio, sin adornos. */
const VISTO: Record<IdBatalla, string> = {
  cardal: 'Los de la plaza salieron y no volvieron la mitad.', piedras: 'A la tarde, Posadas entregó la espada.', cerrito: 'Los pardos y morenos subieron el cerro de vuelta.',
  guayabos: 'Mucha gente de Dorrego se pasó o se fue.', indiaMuerta: 'Cuatro horas y media. Los de Rivera quedaron deshechos.', catalan: 'Se los sorprendió al alba, y casi alcanza.',
  tacuarembo: 'El río crecido, y los caballos del otro lado.', rincon: 'Se fueron con miles de caballos. Los contó cada uno a su modo.', sarandi: 'Duró poco. El arroyo quedó atrás de los que perdían.',
  ituzaingo: 'Ganaron desobedeciendo. El pasto ardía.',
};
export const vistoEn = (id: IdBatalla): string => VISTO[id];

// ---------- El que te cuida ----------
export const DICE_GUARDIA: Record<Lado, readonly string[]> = {
  artiguista: ['«No me mires así. A mí también me agarraron una vez.»', '«Comé. Es lo mismo que comemos nosotros, así que no te quejes.»', '«Yo cuido hasta la madrugada. A la madrugada me duermo, siempre. Es un defecto.»'],
  realista: ['«Yo soy de Cádiz. No sé qué hago acá, y vos tampoco.»', '«El rey no sabe tu nombre. El mío tampoco.»', '«Del lado del corral no hay nadie. Te lo digo para que no vayas.»'],
  porteno: ['«En Buenos Aires hay calles con nombre. Acá hay viento.»', '«Me deben seis meses. A vos por lo menos te dan de comer.»', '«El sargento ronca. Cuando para de roncar, es peor.»'],
  portugues: ['«Come, que amanhã tem marcha.»', '«Minha mulher é de Rio Pardo. A tua?»', '«De noite faz frio e eu durmo. Tu não viste nada.»'],
  ingles: ['«Eat. It is not good, but it is hot.»', '«My brother has a farm. No sea near it.»', '«I sleep at four. Do not tell the sergeant.»'],
};
