/**
 * Lo que dice la gente que se conoce, la pareja y los hijos. Puro: no cambia el Mundo ni gasta azar de la partida.
 * {n}: nombre de quien juega. {o|a}: según hable él o ella. A quien juega no se le supone género.
 * Los de orgullo tratan de usted siempre; el resto, de vos.
 */
import type { Causa, Hijo, Mundo, Persona } from './tipos.ts';

export type Razon = 'edad' | 'poco' | 'buscado' | 'robo' | 'fama' | 'fallo' | 'insiste' | 'techo' | 'aprecio' | 'otra';
/** Una frase, o varias que se van turnando. */
type Dicho = string | string[];
type Voz = {
  nuevo: string[]; saludo: string[]; calido: string[]; frio: string[]; ausencia: string[]; vida: [string, string, string]; dia: string[];
  buscado: Dicho; famaMala: Dicho; famaBuena: Dicho; robo: Dicho;
  gusta: string[]; igual: string; marcado: Dicho; pasado: string; mucho: Dicho;
  baila: string[]; convidaSi: string; convidaNo: string; lejos: string; visita: string;
  promesa: string; cumplio: string[]; fallo: string; perdonSi: string; perdonNo: string;
  no: Record<Razon, string>; si: string[]; casaSi: string; casaNo: string;
  fuego: string[]; agua: Dicho; cocina: string[]; huerta: string[]; descansa: string[]; sinComida: Dicho; gotea: Dicho; robaron: string; mama: string;
  hijoSi: string; hijoNo: Record<'comida' | 'edad' | 'muchos' | 'reciente' | 'aprecio', string>;
  recado: string; duelo: Dicho; adios: string; ajeno: string;
};

export const VOCES: Record<Persona['caracter'], Voz> = {
  calma: {
    nuevo: ['Buenas. Sentate si querés, que el apuro no lo inventé yo.', 'Ah, una cara nueva. Mirá qué bien.'],
    saludo: ['Buenas, {n}. Está lindo para no hablar mucho.', '¿Cómo andás, {n}? Yo, mirando el cielo.', 'Pasá, {n}. Acá no se corre nadie.', 'Hoy cantó temprano el teru. Le contesté, por las dudas.'],
    calido: ['Me hacía bien pensar que ibas a venir.', '{n}. Justo guardé un lugar a la sombra.', 'Con vos hasta el silencio rinde.'],
    frio: ['Buenas. No, no me pasa nada. Estoy callad{o|a}, nomás.', 'Hoy prefiero la sombra sola.'],
    ausencia: ['Tardaste. No pregunto: cuento los días, nomás.', 'Pensé que te habías olvidado del camino.'],
    vida: ['De mí hay poco. Me gusta la tarde y no me gusta el ruido.', 'Me crié con mi abuela. Ella no levantaba la voz ni para espantar gallinas.', 'Tuve un apuro una vez, y salió mal. Desde entonces miro dos veces antes de caminar.'],
    dia: ['El arroyo viene bajo. Los patos ya se dieron cuenta.', 'Curé un cordero. Hoy me sigue a todos lados.', 'Dormí la siesta entera. No tengo nada que declarar.', 'Si el viento da vuelta, llueve. Y si no, también, pero más tarde.'],
    buscado: ['Preguntaron por vos. Dije que no sabía nada, y me quedé pensando que era cierto.', 'Pasó gente armada preguntando. El perro movió la cola. Yo no moví nada.'],
    famaMala: ['Dicen cosas tuyas. Yo espero a verlas. Pero esperar cansa.', 'Oí lo tuyo, {n}. Lo dejé al sereno una noche y a la mañana seguía ahí.'],
    famaBuena: ['Hablan bien de vos y no lo contás. Eso me gusta más que lo que dicen.', 'Una vecina te nombró y se le aflojó la cara. Yo la vi.'],
    robo: ['Lo ajeno pesa, {n}. A mí me pesa hasta oírlo.', 'Ese recado que trajiste no tiene tu olor. El perro tampoco se lo cree.'],
    gusta: ['Esto sí. Lo voy a hacer durar.', 'Qué cosa buena. Y sin moño, como tiene que ser.'], igual: 'Gracias. Le voy a encontrar lugar.',
    marcado: ['Tiene la marca de otro. Llevátelo despacio, que no te vean.', 'Ahí hay una marca. Yo no la vi, y vos tampoco me la mostraste.'], pasado: 'Eso ya se pasó. Dejáselo a los caranchos.', mucho: ['Otro más. No hace falta que traigas nada para venir.', 'El arcón ya no cierra, {n}. Sentate vos en él, a ver.'],
    baila: ['Despacito, {n}, que la guitarra no se escapa.', 'Bailo mal, pero en paz.'], convidaSi: 'Voy mañana, a media mañana. Con la fresca.', convidaNo: 'Todavía no. Las visitas, cuando maduran.', lejos: 'Es lejos para ir y volver con luz. Vení vos.', visita: 'Se está bien acá. Se oye el monte.',
    promesa: 'Bueno. Voy a mirar el camino ese día.', cumplio: ['Dijiste hoy y es hoy. No sabés lo que vale eso.', 'Viniste. Yo ya había puesto el agua.'], fallo: 'Te esperé hasta que no se vio más el camino.',
    perdonSi: 'Ya está. El agua que pasó, pasó.', perdonNo: 'Todavía no se me fue. Dejalo asentar unos días.',
    no: {
      edad: 'Hay muchos años entre vos y yo. Está bien así, como amigos.', poco: 'Nos conocemos de tres tardes. Un árbol lleva más.', buscado: 'No voy a dormir escuchando caballos. Arreglá eso primero.',
      robo: 'Traés cosas de otros. Un día va a venir alguien a buscarlas, y yo voy a estar ahí.', fama: 'Con lo que cuentan de vos, no. Y no es que crea todo.', fallo: 'Me prometiste y no viniste. Una casa es prometer todos los días.',
      insiste: 'Ya te contesté, {n}. Si sacudís el árbol, la fruta cae verde.', techo: '¿Y dónde? Primero un techo hecho. Después hablamos abajo.', aprecio: 'Te aprecio, {n}. Pero no para eso, y te lo digo ahora para que no duela después.', otra: 'Ya compartís la casa con alguien. No me pongas en ese lugar.',
    },
    si: ['Sí. Lo venía pensando desde antes que vos, me parece.', 'Vamos. Dejame juntar mis cosas, que son pocas.'], casaSi: 'Me parece bien. Sin apuro llegamos, ¿viste?', casaNo: 'Así estamos bien. Preguntame más adelante.',
    fuego: ['El fuego no se apagó en todo el día. Lo fui cuidando.', 'Arrimate, que las brasas están buenas.'], agua: ['Traje agua. La del fondo es la más fresca.', 'Había un sapo en la cachimba. Le pedí permiso y cargué.'], cocina: ['Está al fuego. Cuando se haga, se hizo.', 'Probá. Le puse unos yuyos.'],
    huerta: ['Até lo que el viento soltó. Algo hay siempre.', 'Un rancho es como un perro: si no lo mirás, se pone triste.'], descansa: ['Sentate un rato. Los pájaros ya terminaron, nosotros también.', 'Me gusta esta hora. No le falta nada.'],
    sinComida: ['No queda nada guardado. No me quejo, pero la panza no sabe callarse.', 'Hoy herví agua y le puse sal. Hagamos de cuenta.'], gotea: ['Adentro llueve un poco más tarde que afuera. Habría que mirar ese techo.', 'Puse la tinaja abajo de la gotera. De noche suena lindo, pero igual hay que arreglarlo.'], robaron: 'Entró alguien. Me dio más tristeza que miedo.', mama: 'Hoy patea. Tiene más apuro que yo.',
    hijoSi: 'Sí. Me lo imaginaba en silencio, para no asustarlo.', hijoNo: { comida: 'Primero que haya algo guardado. Después, una boca más.', edad: 'Para eso ya se nos hizo la tarde. Pero criar, se puede criar.', muchos: 'Con los que hay, no alcanzan las rodillas.', reciente: 'Esperemos. Este todavía ocupa todo.', aprecio: 'Todavía no estamos para eso, vos y yo. Dejanos encontrarnos.' },
    recado: 'que el camino sigue en el mismo lugar', duelo: ['Hay días que pongo un plato de más. Después lo guardo.', 'Le hablo cuando riego. Las plantas no se ofenden.'], adios: 'Me cansé de mirar el camino. No te guardo rabia.', ajeno: 'Encontré con quién sentarme a la tarde. Me hace bien.',
  },
  camino: {
    nuevo: ['¡Epa! ¿Venís o vas?', 'Hola. No me quedo mucho en ningún lado, así que aprovechá.'],
    saludo: ['¡{n}! ¿Qué hay para el lado de donde venís?', 'Llegás justo, estaba por irme. O por quedarme, no sé.', '¿Trajiste noticias, {n}? De lejos, si puede ser.', 'Hoy hay viento de afuera. Se me van los pies.'],
    calido: ['{n}, vos sos de las pocas razones para quedarse quiet{o|a}.', 'Si salís para algún lado, contame. Capaz que voy.', '¡Mirá quién viene! Contame todo, y empezá por lo más lejos.'],
    frio: ['Hola. Ando de paso.', 'Hoy no tengo ganas de conversación de palenque.'],
    ausencia: ['¡Mirá vos! Y después dicen que {el|la} que se va soy yo.', 'Anduviste lejos. Por lo menos contame cómo era.'],
    vida: ['¿Yo? De acá, de allá. Más de allá.', 'Dormí una temporada bajo una carreta. Fue la mejor pieza que tuve.', 'Salí de casa siguiendo una tropa. La tropa llegó. Yo todavía no.'],
    dia: ['Pasaron unos troperos. Venían del norte y no se acordaban de cuándo.', 'Me dijeron que en la costa se ve el agua hasta que se termina el mundo. Quiero ir.', 'Le cambié las clavijas a la guitarra por un mapa. El mapa está mal.', 'Conté dieciocho carretas en el día. Alguien se muda.'],
    buscado: ['Che, preguntan por vos en los caminos. Y no para saludarte.', 'Hay un papel con tu cara en la pulpería de arriba. Te sacaron narigón.'],
    famaMala: ['Tu nombre llega antes que vos, {n}. Y llega con barro.', 'En una posta me preguntaron si te conocía. Dije que de vista. Me dio vergüenza, mirá.'],
    famaBuena: ['Te nombraron en una posta, y bien. Yo dije que te conocía, para que me sirvieran más.', 'Nombré tu rancho y me dieron la cama seca. Seguí así, que viajo mejor.'],
    robo: ['Lo de llevarte lo ajeno se sabe hasta donde se termina el camino.', 'Dos puertas se me cerraron por decir tu nombre. Dos, en un mismo día.'],
    gusta: ['¡Esto sirve para andar! Me conocés.', 'Mirá qué bueno. Ya sé adónde lo llevo primero.'], igual: 'Gracias. Si no pesa, lo guardo.',
    marcado: ['Con esa marca no se cruza ni un arroyo. Guardalo.', 'Conozco al dueño de esa marca. Camina rápido.'], pasado: 'Eso camina solo. No, gracias.', mucho: ['Pará, que después no puedo ni moverme con tanta cosa.', 'Todo lo que tengo tiene que entrar en una alforja. Sacá la cuenta.'],
    baila: ['¡Dale! Que el piso aguante.', '¡Otra! Esta me la aprendí en Soriano, creo.'], convidaSi: '¿A tu rancho? Mañana caigo. No me esperes a hora fija. Bueno, a media mañana.', convidaNo: 'Por ahora no. Te veo por el camino.', lejos: 'Queda lejos hasta para mí, que me gusta.', visita: 'Lindo lugar. Tiene buena salida para los cuatro lados.',
    promesa: 'Te tomo la palabra. Y yo las palabras no las pierdo, que pesan poco.', cumplio: ['¡Viniste! Te había apostado a favor.', 'El día justo. Ni las carretas hacen eso.'], fallo: 'Me quedé quiet{o|a} un día entero por vos. ¿Sabés lo que me cuesta?',
    perdonSi: 'Listo, ya quedó atrás. Atrás hay de todo.', perdonNo: 'Todavía lo traigo en las alforjas. Preguntame otro día.',
    no: {
      edad: 'Vos y yo salimos de casa en siglos distintos. Dejémoslo en charla.', poco: '¿Ya? Si todavía no sé ni para qué lado roncás.', buscado: 'Me gusta andar, no disparar. Sacate esa gente de encima.',
      robo: 'Con lo que te llevás de otros, las puertas se cierran. Y yo vivo de las puertas abiertas.', fama: 'Me piden que elija compañía, y la tuya hoy no me conviene.', fallo: 'Dijiste que venías y no viniste. Para plantón, me planto sol{o|a}.',
      insiste: 'Apurás el caballo y lo reventás, {n}. Te dije que no.', techo: 'Yo duermo en cualquier lado, sí. Pero para juntarse hace falta uno.', aprecio: 'Sos buena compañía de camino. De casa, no sé.', otra: 'Vos ya tenés quien te espere. Yo no hago cola.',
    },
    si: ['¡Vamos! Pero el día que salga a dar una vuelta, vuelvo. ¿Trato?', 'Sí. Nunca pensé que quedarse también fuera un viaje.'], casaSi: '¿Casarnos? ¡Dale! Eso no lo hice nunca.', casaNo: 'Papeles no, todavía. Me pican.',
    fuego: ['Prendí el fuego. Se ve desde la loma, fui a mirar.', 'Calentate, y contame hasta dónde llegaste.'], agua: ['Fui por agua y volví por el camino largo. Vi un venado.', 'Agua hay. Me demoré porque el arroyo sigue para allá, y yo lo seguí un poco.'], cocina: ['Hice algo que aprendí de unos misioneros. O lo inventé, ya no sé.', 'Comé, que con hambre no se llega ni a la puerta.'],
    huerta: ['Arreglé lo que pude. La paja no es lo mío, pero me aplico.', 'Quedó firme. Con esto me puedo ir tranquil{o|a} un día.'], descansa: ['¿Te conté de la carreta? Bueno, te la cuento de nuevo.', 'Un día vamos hasta el mar. Decí que sí, aunque no vayamos.'],
    sinComida: ['No hay nada guardado. Para pasar hambre, mejor pasarla viajando.', 'Comí raíces una semana, cerca del Queguay. Hoy me acordé del gusto.'], gotea: ['Se llueve adentro. Bajo la carreta estaba más seco, te aviso.', 'Anoche soñé que cruzaba un río. Me desperté y era el techo.'], robaron: 'Nos entraron. Y yo escuchando, con el corazón al galope.', mama: 'Este va a salir andariego. No para un minuto.',
    hijoSi: '¡Sí! Le voy a mostrar todo. Todo.', hijoNo: { comida: 'Con la despensa así, no. A una criatura no se le puede decir que ya vamos a llegar.', edad: 'Para ese viaje se nos fue la carreta. Pero criar a alguien, eso sí.', muchos: 'Ya somos una tropa. Paremos acá.', reciente: 'Dejame volver a caminar derech{o|a} primero.', aprecio: 'Todavía no sé si me quedo yo. No voy a traer a otro.' },
    recado: 'que hasta l{os|as} que andamos volvemos alguna vez', duelo: ['Cuando me falta el aire salgo a caminar. Vuelvo. Pero salgo.', 'Le cuento por dónde anduve. Como cuando venía a preguntarme.'], adios: 'Para esperar no sirvo, ya sabías. Me voy a ver qué hay.', ajeno: 'Encontré alguien que camina a mi paso. Imaginate.',
  },
  orgullo: {
    nuevo: ['Buenas tardes. ¿Usted es de presentarse, o hay que adivinar?', 'No nos conocemos. Eso se arregla con buenos modales.'],
    saludo: ['Buen día, {n}. Límpiese las botas.', 'Ah, usted. Justo terminaba algo que quedó muy bien.', 'Lo que tenga para decirme, dígalo de frente.', 'Hoy me levanté con razón. Se lo aviso.'],
    calido: ['{n}. Con usted da gusto discutir.', 'Siéntese acá, que esta silla no se la doy a cualquiera.', 'Esperaba la conversación, y de paso a usted.'],
    frio: ['Buenas. Diga.', 'Usted sabrá por qué viene. Yo no.'],
    ausencia: ['Vaya. Creí que se había mudado sin avisar, que es lo que hace la gente.', 'Tanto tiempo. Yo no lo conté, desde luego.'],
    vida: ['Lo que tengo me lo hice. Con eso le alcanza por hoy.', 'Sé leer. Me enseñé con un misal y una lista de deudas ajenas.', 'Una vez me echaron de una casa por contestar. Tenía razón. La sigo teniendo.'],
    dia: ['Me quisieron pagar menos y les mostré la cuenta. Dos veces.', 'Hoy un hombre me explicó cómo se hace lo que hago hace diez años.', 'Remendé un poncho y no se nota dónde. Busque, busque.', 'Le escribí una carta a un vecino. La firma con una cruz, pero la dictó como un gobernador.'],
    buscado: ['Anda la autoridad detrás suyo. Yo no miento por nadie, así que no me cuente.', 'Dos soldados revolvieron mi costurero buscándolo a usted. Les hice ordenar todo.'],
    famaMala: ['De usted se dicen cosas. Yo pido la cuenta antes de juzgar, pero la cuenta va larga.', 'Lo defendí en una mesa, {n}. No me haga quedar como una persona crédula.'],
    famaBuena: ['Me hablaron bien de usted. No me sorprendió: elijo bien con quién hablo.', 'Repitieron un elogio de usted y lo habían gastado. Lo mejoré yo.'],
    robo: ['Quien toma lo que no es suyo no me da la mano. Todavía no se la doy.', 'Devuélvalo usted, de día y por la puerta. Lo espero con la mesa puesta.'],
    gusta: ['Esto es cosa buena. Usted tiene ojo, lo reconozco.', 'Se lo acepto. Y no se lo acepto a cualquiera.'], igual: 'Le agradezco la intención.',
    marcado: ['Eso tiene dueño, y no es usted. Ofenderme es un arte y a usted le sale.', '¿Y qué le contesto al dueño cuando me lo vea puesto?'], pasado: '¿Me trae eso? Lléveselo, y de paso piense.', mucho: ['No me compre. No estoy en venta, ni por partes.', 'Otro paquete. ¿Qué hizo?'],
    baila: ['Una pieza. Y mire para adelante.', 'Lleva bien el compás. Podría haberlo dicho antes.'], convidaSi: 'Iré mañana, a media mañana. Espero que haya dónde sentarse.', convidaNo: 'A una casa se va cuando hay confianza. No la hay.', lejos: 'Queda muy lejos para una visita. Venga usted.', visita: 'Está más ordenado de lo que pensaba. Se lo digo como elogio.',
    promesa: 'Bien. A mí una vez se me falla, no dos.', cumplio: ['Vino el día que dijo. Tome asiento.', 'Palabra cumplida. Lo anoto.'], fallo: 'Dijo un día y ese día pasó. No necesito que me lo expliquen.',
    perdonSi: 'Está bien. Pedirlo cuesta, y usted lo pagó.', perdonNo: 'Le agradezco la palabra, pero no me alcanza. Vuelva cuando se me pase, si se me pasa.',
    no: {
      edad: 'Entre su edad y la mía entra otra persona. No, gracias.', poco: 'Apenas nos tratamos. Yo no me mudo por una corazonada.', buscado: 'No voy a abrirle la puerta a una partida. Arregle sus cuentas.',
      robo: 'Usted carga con lo ajeno. A mi nombre no se lo cuelga nadie.', fama: 'Mi nombre está limpio y pienso dejarlo así.', fallo: 'Me falló una vez con un día. No le voy a dar los demás.',
      insiste: 'Le contesté, y contesté bien. No me haga repetirlo.', techo: '¿Y la casa? Hágala. Con puerta, si es posible.', aprecio: 'Lo respeto a usted. No confundamos una cosa con otra.', otra: '¿Y a su casa quién la atiende? No me ofenda.',
    },
    si: ['Sí. Y conste que lo decido yo.', 'Acepto. Las llaves de todo, a medias.'], casaSi: 'Corresponde. Me voy a poner lo mejor que tengo.', casaNo: 'Todavía no se lo ganó. Siga.',
    fuego: ['El fuego lo mantuve yo. Por si pregunta quién.', 'Arrímese, que para eso está.'], agua: ['El agua está. Los baldes pesan lo mismo para todos, dicho sea.', 'Traje el agua y de paso lavé su jarro. Parecía de otro siglo.'], cocina: ['Coma y después opine.', 'Le puse lo que había. Quedó mejor de lo que había.'],
    huerta: ['Arreglé lo que usted dejó a medias.', 'Ahora está derecho. Antes estaba con buena voluntad.'], descansa: ['Siéntese. Quiero que me discuta algo.', 'Hoy hicimos las cosas bien. No se acostumbre a que lo diga.'],
    sinComida: ['No hay una galleta en esta casa. Yo no me junté para ayunar.', 'Serví la mesa igual. Plato, cuchillo y nada. Para que se vea.'], gotea: ['Gotea sobre mi cabeza. Tómelo como un mensaje.', 'Corrí la cama cuatro veces. La próxima corro al que tenía que arreglar el techo.'], robaron: 'Nos robaron. Quiero saber quién, y quiero decírselo en la cara.', mama: 'Se mueve cuando hablo. Ya sabe quién manda.',
    hijoSi: 'Sí. Y va a saber leer, se lo advierto.', hijoNo: { comida: 'Con esa despensa, no. Traiga y conversamos.', edad: 'Ya no estamos en edad, y no lo discuto. Criar es otra cosa.', muchos: 'Los que hay ya son una asamblea. Basta.', reciente: 'Todavía no. Uno por vez, y bien criado.', aprecio: 'No así como estamos. Un hijo no arregla nada, le avisan mal.' },
    recado: 'que la puerta tiene tranca y sé usarla', duelo: ['No me diga nada. Quédese, pero no me diga nada.', 'Planché su ropa. No pregunte por qué. Estaba arrugada.'], adios: 'No soy mueble para que me dejen esperando. Buenos días.', ajeno: 'Me comprometí. Con alguien que llega a horario.',
  },
  fiesta: {
    nuevo: ['¡Hola! ¿Tocás algo? ¿Cantás? ¿Por lo menos aplaudís?', '¡Gente nueva! Con lo que aburren los de siempre.'],
    saludo: ['¡{n}! Decime que hay baile en algún lado.', 'Vení, que te cuento una y me contás dos.', 'Hoy me reí tanto que se fue el perro.', '¿Esa cara, {n}? Prestámela, que asusto a los loros.'],
    calido: ['¡Al fin! Sin vos esto es una misa.', '{n}, te guardé un chiste. Es malísimo.', 'Vení, sentate. Hoy pagan las visitas con risa.'],
    frio: ['Hola. Hoy no tengo música.', 'Mirá, hasta a mí se me acaban las ganas.'],
    ausencia: ['¡Hace un siglo que no venís! Ya me estaba enojando, y no me queda bien.', 'Conté tres bailes sin vos. En los tres me hiciste falta, un poquito.'],
    vida: ['Nací cantando. Los vecinos todavía lo comentan.', 'Mi madre lavaba para afuera y cantaba para adentro. Yo lo hago al revés.', 'Me río fuerte para no oír otras cosas. Eso no se lo digo a nadie, así que no lo oíste.'],
    dia: ['Le puse letra a la tonada del vecino. Ahora no me saluda.', 'Se cayó un cura del caballo. Está bien. Pero qué cara, el caballo.', 'Estoy enseñándole a bailar a un gurí. Pisa como buey, pero con alegría.', 'Hoy hubo pelea por una taba cargada. Yo solo sostenía los ponchos.'],
    buscado: ['Te andan buscando, {n}, y no es para que toques la guitarra.', '¡Te buscan, {n}! Les canté una larga para demorarlos. Pidieron otra, ahí tenés.'],
    famaMala: ['Dicen cada cosa de vos… Y ninguna sirve para cantarla.', 'Te quise defender con un chiste y no se rió nadie. Así de feo está.'],
    famaBuena: ['¡Ya te hicieron copla, {n}! Y de las buenas, que se pueden cantar delante de cualquiera.', 'Dije que te conocía y me sacaron a bailar. ¡Conocerte rinde!'],
    robo: ['Robar no tiene gracia, {n}. Y mirá que yo le encuentro gracia a todo.', 'El del arcón vacío también baila acá, {n}. Anoche no bailó.'],
    gusta: ['¡Me muero! Bueno, no. Pero casi.', '¡Esto es una fiesta! Falta la otra gente, nomás.'], igual: '¡Un regalo es un regalo! Gracias.',
    marcado: ['¿Con marca ajena? Eso no es regalo, es una changa para el alcalde.', '¡Escondé eso! Con esa marca nos bailan a los dos, y en el calabozo.'], pasado: '¡Puaj! Eso ya bailó lo suyo.', mucho: ['Otro regalo… Traé un cuento, que ocupa menos.', '¡Otro! ¿Y cuándo me vas a traer malas noticias, para variar?'],
    baila: ['¡Por fin! Agarrate, que acá se baila en serio.', '¡No aflojes, que recién arranca!'], convidaSi: '¿Mañana? ¡Voy! Llevo la risa, poné el resto.', convidaNo: 'Todavía no. Primero reíte de mis chistes.', lejos: 'Lejísimos. Llego y ya se terminó la fiesta.', visita: '¡Qué rancho! Acá entra un baile y sobra para el pleito.',
    promesa: '¡Prometido! Mirá que me acuerdo, eh. De las deudas alegres me acuerdo.', cumplio: ['¡Viniste! ¡Y el día que era!', '¿Ves? Así da gusto. Merecés una copla.'], fallo: 'Me vestí y todo, {n}. Quedé como santo sin procesión.',
    perdonSi: '¡Bueno, ya está! No me sale estar enojad{o|a}, me duele la cara.', perdonNo: 'No me hagas reír, que todavía estoy ofendid{o|a}.',
    no: {
      edad: '¡Pero si me llevás una generación, o te la llevo yo! Bailamos, y gracias.', poco: '¡Pará! Si todavía no me contaste ni un cuento largo.', buscado: 'A tus fiestas viene la partida, {n}. Así no se baila.',
      robo: 'Me río de todo menos de lo que le falta a otro. No.', fama: 'Con vos entro a un baile y se calla la guitarra. No puedo.', fallo: 'Me dejaste plantad{o|a} y con peinado nuevo. No.',
      insiste: 'La misma copla otra vez no, {n}. La segunda no rima.', techo: '¿Y vivimos en el estribo? Hacé el rancho, después la fiesta.', aprecio: 'Te quiero para reír. Para lo otro… no me sale, qué sé yo.', otra: '¿Y a quien tenés en casa, le aviso yo? No. Ni loc{o|a}.',
    },
    si: ['¡Sí! ¡Sí! Bueno, una sola vez: sí.', '¡Vamos! Pero conmigo se canta de mañana. Que después no digan que no avisé.'], casaSi: '¡Hay que hacer fiesta! ¡Que vengan todos, hasta los que no nos quieren!', casaNo: 'Casarnos todavía no. Dejame extrañar un poco más la soltería.',
    fuego: ['Le canté al fuego y prendió. A la gente no siempre le pasa.', 'Vení, que está calentito y sobra lugar.'], agua: ['Traje agua. La mitad llegó. La otra mitad regó los yuyos.', '¡Agua! La traje cantando, así que está batida.'], cocina: ['No preguntes qué es. Es rico.', 'Se me fue la mano con el ají. O la mano se me fue sola.'],
    huerta: ['Arreglé una pared a los cantos. Está torcida, pero afinada.', 'Hoy trabajé tanto que me desconocí.'], descansa: ['Cantá algo. Mal, no importa.', '¿Y si invitamos gente? Dos o veinte.'],
    sinComida: ['No hay nada para comer. Hice un chiste con eso y no me reí ni yo.', 'Hoy toca ayuno con música. La música la pongo yo.'], gotea: ['Llueve adentro y a compás. Le puse un balde: hace de tambor.', 'Son cuatro goteras ya. Con una más, hacemos conjunto.'], robaron: 'Nos robaron. Se llevaron las cosas y las ganas.', mama: 'Baila. Te juro que baila.',
    hijoSi: '¡Sí! ¡Que cante! Y si no canta, que aplauda.', hijoNo: { comida: 'Con la olla vacía no se festeja nada, menos eso.', edad: 'Para eso ya sonó la última pieza. Pero criar a un gurí, ¡cuando quieras!', muchos: '¡Más no, que ya no se oye la guitarra!', reciente: 'Dejame dormir una noche entera. Una. Después vemos.', aprecio: 'No. Me estoy riendo poco últimamente, ¿no te diste cuenta?' },
    recado: 'que la guitarra ya se destempló de esperarte', duelo: ['Canto bajito. Es lo que me sale.', 'Toqué la que le gustaba y la dejé por la mitad. Ahí termina ahora.'], adios: 'Se me terminó la risa, {n}. Me voy a buscarla.', ajeno: '¡Me comprometí! Baila horrible, pobre. Pero cómo me mira.',
  },
  recelo: {
    nuevo: ['¿Y vos quién sos?', 'Quedate ahí, que te veo mejor.'],
    saludo: ['Ah. Sos vos.', '¿Venís sin nadie atrás? ¿Miraste bien?', 'Buenas. ¿Cerraste la tranquera?', 'Te oí llegar hace rato.'],
    calido: ['Pasá. A vos ni el perro te ladra ya.', 'Con vos bajo la guardia. No se lo digas a nadie.', '{n}. Bueno. Me alegro. Ya está, ya lo dije.'],
    frio: ['¿Qué querés?', 'Hoy no.'],
    ausencia: ['Desapareciste. La gente hace eso, ya sé.', 'No pregunté por vos. Pregunté por el camino, que es distinto.'],
    vida: ['¿Para qué querés saber?', 'Me vendieron una yegua ciega, una vez. Desde entonces miro los ojos de todo.', 'Confié en un hermano y se fue con lo mío. Ahora sabés más que la mayoría.'],
    dia: ['Anoche pasó alguien. Tres caballos. No saludaron.', 'Conté la leña. Falta un palo. Sé quién fue.', 'No me gusta el cielo. Ni el vecino.', 'Cambié de lugar lo que guardo. Es costumbre.'],
    buscado: ['Te siguen. Y vos venís derecho a mi puerta. Pensalo.', 'Ayer dos a caballo dieron la vuelta al rancho. Despacio. Sé que no me buscaban a mí.'],
    famaMala: ['Lo que dicen de vos ya lo suponía. Ojalá me hubiera equivocado.', 'Me contaron una cosa tuya y cerré con tranca. Después pensé que vos ya estabas adentro.'],
    famaBuena: ['Todos hablan bien de vos. Eso me puso nervios{o|a}. Después vi que era cierto.', 'Pregunté por vos a uno que no te quiere. También habló bien. Me dejó sin excusas.'],
    robo: ['Sacaste de una casa ajena. La mía también es una casa.', 'Conté mis cosas cuando supe. Están todas. Las conté igual.'],
    gusta: ['Esto sirve. ¿Qué querés a cambio? ¿Nada? Mirá vos.', 'Lo guardo donde no se ve. Es lo mejor que te puedo decir.'], igual: 'Bueno. Gracias. Lo voy a revisar.',
    marcado: ['Eso es robado. Sacalo de acá antes de que alguien lo vea.', '¿Te vio alguien entrar con eso? ¿Seguro? Pensá.'], pasado: 'Eso está podrido. ¿Lo hiciste a propósito?', mucho: ['Mucho regalo. Cuando dan tanto, algo piden.', 'Otro. Ya no sé dónde esconderlos, y a cada uno le tengo que mirar el fondo.'],
    baila: ['Una. Y de espaldas a la pared.', 'No me pises. Y no me sueltes.'], convidaSi: 'Voy mañana, con luz. Si hay más gente, me doy vuelta.', convidaNo: 'No voy a casa de quien no conozco bien.', lejos: 'No. Muy lejos para volver si algo sale mal.', visita: 'Hay una sola puerta. Bien. Se cuida fácil.',
    promesa: 'Eso ya me lo dijeron otros. Veremos.', cumplio: ['Viniste. No lo tenía pensado.', 'Era cierto, entonces. Me vas a obligar a creerte.'], fallo: 'No viniste. Ya sabía. Me dio rabia tener razón.',
    perdonSi: 'Está bien. Pero me acuerdo.', perdonNo: 'No. Las disculpas son gratis.',
    no: {
      edad: 'La edad no nos da. No me preguntes más.', poco: 'No te conozco. Te vi unas veces. No es lo mismo.', buscado: 'Donde vos dormís cae gente armada. No.',
      robo: 'Le robaste a un vecino. ¿Quién me dice que yo no sigo?', fama: 'Cuando tantos dicen lo mismo, algo hay.', fallo: 'Dijiste que venías. Con eso me alcanza.',
      insiste: 'Que insistas me asusta más que lo otro.', techo: 'Sin paredes no. Necesito una puerta para cerrar.', aprecio: 'Te creo casi todo. Casi.', otra: 'Vivís con otra persona y me hablás de esto. Andate.',
    },
    si: ['Sí. No me hagas arrepentir.', 'Bueno. Pero la tranca la pongo yo.'], casaSi: 'Sí. Delante de testigos, mejor.', casaNo: 'Todavía estoy mirando. No me apures.',
    fuego: ['El fuego quedó bajo. Alto se ve de lejos.', 'Arrimate. Ya miré alrededor.'], agua: ['Fui por agua. Había huellas, pero de carpincho.', 'Traje agua. Tomé yo primero. Estoy bien.'], cocina: ['Comé sin miedo, que lo hice yo.', 'Hay para hoy. Lo demás lo escondí.'],
    huerta: ['Reforcé la puerta. Y la otra pared.', 'Tapé un agujero. Por ahí entraba frío, o algo.'], descansa: ['Escuchá. Nada. Así me gusta.', 'Quedate de este lado, que miro el camino.'],
    sinComida: ['No hay comida. Lo dije hace días. A ver si me creen.', 'Tenía algo guardado para un día así. Ese día fue la semana pasada.'], gotea: ['El techo gotea. Lo primero que se cae es lo que nadie mira.', 'Esa gotera no estaba anoche. Las goteras empiezan por algo.'], robaron: 'Entraron. Te dije que había que cuidar. Te lo dije.', mama: 'Se mueve de noche. Hace guardia, como yo.',
    hijoSi: 'Sí. Nadie lo va a tocar. Nadie.', hijoNo: { comida: '¿Con esta despensa? No.', edad: 'Ya es tarde para eso. Criar uno que esté solo, eso sí.', muchos: 'No puedo cuidar a tantos a la vez.', reciente: 'No. Todavía no duermo tranquil{o|a} con el que hay.', aprecio: 'No estoy segur{o|a} de vos. De eso, primero.' },
    recado: 'que no pregunta nada, pero que cuenta las noches', duelo: ['Reviso la cama vacía. Cada noche. No sé qué busco.', 'Sigo dejando la tranca sin poner hasta tarde. Yo, que la pongo siempre.'], adios: 'Sabía que esto iba a pasar. Me llevo lo mío.', ajeno: 'Estoy con alguien. Lo averigüé bien primero.',
  },
  trabajo: {
    nuevo: ['Buenas. Hablá, que con las manos puedo seguir.', 'Hola. Si te quedás, alcanzame eso.'],
    saludo: ['{n}, justo. Teneme esta punta.', 'Buenas. Dos cosas hechas y cuatro por hacer.', 'El sol ya va por la mitad y yo también.', 'Hablá, {n}, que mientras tanto trenzo.'],
    calido: ['Con vos el día rinde. Lo tengo medido.', '{n}, dejé lo más pesado para cuando vinieras. Es un cumplido.', 'Sentate. Hoy corto temprano, y no corto por cualquiera.'],
    frio: ['Estoy ocupad{o|a}.', 'Decí rápido, que se me seca el barro.'],
    ausencia: ['Faltaste. Acá las cosas siguieron, por si querés saber.', 'Tanto tiempo sin verte… Me dio para techar medio galpón.'],
    vida: ['Trabajo. ¿Qué más hay?', 'Aprendí mirando a mi tía hacer velas. A los nueve hacía mejores que ella.', 'Si paro, pienso. Y si pienso, me acuerdo de los que ya no están. Alcanzame el tiento.'],
    dia: ['Hice doce velas y me sobró sebo para dos.', 'Un cuero bien estirado se oye. Probá, golpealo.', 'Me pagaron con un gallo. Canta a cualquier hora: también trabaja mal.', 'Mañana, con sol, termino. Sin sol, termino igual.'],
    buscado: ['Con la partida atrás no se puede ni clavar un poste. Arreglalo.', 'Vinieron a buscarte y me pisaron lo recién sembrado. Eso lo resembrás vos.'],
    famaMala: ['Me dijeron cosas de vos. Yo miro las manos. Pero algo miro.', 'Un arriero no me quiso vender tientos por andar con vos. Trenzo con lo que hay.'],
    famaBuena: 'Dicen que terminás lo que empezás. Vení, que tengo un techo empezado.',
    robo: 'Eso que te llevaste alguien lo hizo a mano. Se ven las horas, mirá la costura.',
    gusta: ['Esto es herramienta, no regalo. Mejor todavía.', '¡Buen material! Ya sé lo que sale de acá.'], igual: 'Gracias. Algo se le va a poder hacer.',
    marcado: ['Con marca ajena no lo trabajo. Llevátelo.', 'Le miré el fierro. Para borrarlo hay que arruinar el cuero. No.'], pasado: 'Se echó a perder. Qué lástima, con lo que cuesta.', mucho: ['Ya me trajiste bastante. Traé las manos la próxima.', 'Dejá de traer y ayudame a colgar el estante, que no hay dónde poner nada.'],
    baila: ['Un rato, que mañana se madruga.', 'Mirá que también sé hacer esto.'], convidaSi: 'Voy mañana, a media mañana. Y llevo el cuchillo, que algo habrá para arreglar.', convidaNo: 'Tengo trabajo. Más adelante.', lejos: 'Ir y volver me come dos días. No puedo.', visita: 'Está bien plantado. A ese horcón le falta una cuña, nada más.',
    promesa: 'Bien. Ese día dejo la tarde libre.', cumplio: ['El día que dijiste. Así se trabaja.', 'Llegaste. Una cosa menos que esperar.'], fallo: 'Dejé el trabajo por la mitad esperándote.',
    perdonSi: 'Bueno. Se remienda y se sigue.', perdonNo: 'Eso no se arregla hablando. Dame unos días.',
    no: {
      edad: 'No dan las cuentas de los años. Sigamos como estamos.', poco: 'No te vi trabajar ni una semana. Falta.', buscado: 'No puedo sembrar donde un día hay que salir corriendo.',
      robo: 'Yo lo mío me lo gano. No sé vivir de lo otro.', fama: 'La gente no te daría trabajo. Yo tampoco, por ahora.', fallo: 'El que falla un día falla la cosecha.',
      insiste: 'No es no, {n}. Un clavo no entra mejor por gritarle.', techo: 'Primero levantá el rancho. Te ayudo, si querés. Pero primero eso.', aprecio: 'Trabajo bien al lado tuyo. Pero para eso falta otra cosa, y no está.', otra: 'Ya tenés con quien repartir el trabajo. Y lo demás.',
    },
    si: ['Sí. ¿Por dónde empezamos?', 'Bueno. Traigo mis herramientas. Es todo lo que tengo, y es mucho.'], casaSi: 'Sí. Lo que se hace, se hace entero.', casaNo: 'Todavía hay cosas flojas entre vos y yo. Primero eso.',
    fuego: ['El fuego está. La leña, también. Vos llegaste tarde, pero llegaste.', 'Le hice reparo al fogón. Gasta menos.'], agua: ['Agua hay para dos días. Mañana voy de nuevo.', 'Traje cuatro baldes. El quinto lo dejé para vos, no es olvido.'], cocina: ['Comé caliente, que rinde más.', 'Asé lo que quedaba crudo, antes que se perdiera.'],
    huerta: ['Emparejé la paja del techo. Aguanta el invierno.', 'Un poco cada día. Así se hizo todo.'], descansa: ['Me siento, pero las manos siguen solas. Mirá.', 'Hoy alcanzó el día. No pasa siempre.'],
    sinComida: ['La despensa está vacía. Con hambre no se levanta ni un poste.', 'Raspé el fondo del arcón. Salió para un mate y media galleta.'], gotea: ['Ese techo pide paja. Yo hago mi parte; traé vos.', 'Tengo la paja cortada y la escalera puesta. Faltás vos abajo, sosteniendo.'], robaron: 'Nos robaron. Meses de trabajo, una noche de otro.', mama: 'Me deja trabajar sentad{o|a}, nomás. Ya da órdenes.',
    hijoSi: 'Sí. Ya sé dónde va la cuna. La medí.', hijoNo: { comida: 'No hay reserva. Primero la reserva.', edad: 'Para eso se nos pasó la estación. Criar, se cría a cualquier edad.', muchos: 'No me dan las manos. Y mirá que me dan.', reciente: 'Esperemos una cosecha.', aprecio: 'Entre nosotros hay algo flojo. No se construye arriba de eso.' },
    recado: 'que la mitad del trabajo es tuya', duelo: ['Trabajo. No me preguntes, alcanzame algo.', 'Terminé lo que había dejado empezado. No sé en qué seguir.'], adios: 'Hice mi parte y la tuya. Se terminó.', ajeno: 'Me junté con alguien. Entre dos se levanta más rápido.',
  },
};

/** Lo que quiere hacer con su vida, de a poco: según la confianza. */
export const PLANES_DICE: Record<Persona['plan'], { dice: [string, string, string]; no: string }> = {
  tierra: { dice: ['¿Planes? Algo hay. Es largo de contar.', 'Quiero un pedazo de tierra que nadie me venga a sacar.', 'Un corral, un pozo y un papel que lo diga. Con eso me quedo a vivir en cualquier lado.'], no: 'Quiero tierra que se note que es de uno: un corral, un pozo, un parral. Ahí hay un rancho parado en el pasto, y nada más.' },
  pueblo: { dice: ['Acá no me quedo para siempre. Eso seguro.', 'Me tira el pueblo. Gente, campanas, una calle para caminar sin barro.', 'Junto para una pieza en el pueblo. El campo es lindo, pero de noche no tiene a nadie.'], no: 'Yo me quiero ir al pueblo. Para quedarme en el campo tendría que quererte mucho, y todavía no llego.' },
  familia: { dice: ['Me gustan las mesas largas. Por ahí va la cosa.', 'Vengo de una casa con once. El silencio me despierta.', 'Quiero una casa con gurises y con comida guardada. Las dos cosas, y en ese orden no.'], no: 'Quiero una casa con despensa: un arcón, una mesa, algo guardado. Hoy ahí no come ni un ratón.' },
  suelta: { dice: ['Planes no hago. Me hacen sentir en un corral.', 'No le debo explicaciones a nadie, y me gusta cómo suena.', 'Si un día me quedo con alguien, va a ser porque puedo irme y no quiero.'], no: 'Yo así, sin dueño, estoy bien. Para cambiar eso haría falta alguien que me haya cumplido más.' },
  taller: { dice: ['Tengo una idea. Pero es mía por ahora.', 'Me gusta hacer cosas con las manos. Cosas que duren más que yo.', 'Quiero un lugar con sombra y una mesa firme, y que la gente venga a encargarme trabajo.'], no: 'Necesito dónde trabajar: una mesa, una enramada. En tu rancho no tengo ni dónde apoyar el cuchillo.' },
};

export const CAUSAS_DICE: Record<Causa, string> = {
  colmillo: 'Por un chancho cimarrón',
  hambre: 'De hambre', sed: 'De sed', frio: 'De frío', veneno: 'Por una víbora', bala: 'De un balazo', sangrado: 'Por una herida', empacho: 'Por algo que comió', enfriado: 'De un enfriamiento',
  arbol: 'Bajo un árbol', caida: 'De una caída', ahogado: 'En el agua', infeccion: 'De una herida infectada', descompostura: 'De una descompostura', pulmonia: 'De pulmonía', viruela: 'De viruela', coral: 'Por una coral', parto: 'En un parto', lanza: 'De un lanzazo', metralla: 'De un cañonazo',
};

const llenar = (texto: string, m: Mundo, genero: Persona['genero']): string =>
  texto.replaceAll('{n}', m.nombre).replace(/\{([^|{}]*)\|([^|{}]*)\}/g, (_, el: string, ella: string) => (genero === 'el' ? el : ella));
type DeLista = { [K in keyof Voz]: Voz[K] extends string | string[] ? K : never }[keyof Voz];
/** Cada cuatro horas cambia la frase, siempre igual para la misma hora. */
export function di(m: Mundo, p: Persona, clave: DeLista): string {
  const v = VOCES[p.caracter][clave];
  return llenar(typeof v === 'string' ? v : v[(Math.floor(m.minuto / 240) + p.id) % v.length]!, m, p.genero);
}
export const diVida = (m: Mundo, p: Persona, hondo: 0 | 1 | 2): string => llenar(VOCES[p.caracter].vida[hondo], m, p.genero);
export const diNo = (m: Mundo, p: Persona, razon: Razon): string => llenar(VOCES[p.caracter].no[razon], m, p.genero);
export const diHijoNo = (m: Mundo, p: Persona, razon: keyof Voz['hijoNo']): string => llenar(VOCES[p.caracter].hijoNo[razon], m, p.genero);

/** Lo que dice un gurí según la edad; de grande, según lo que mejor sabe. */
const GURI = {
  chico: ['Hoy vi un sapo. Era así. No, más.', '¿Las vacas saben cómo se llaman?', '¿Me llevás a upa? Un poquito.', 'Le puse nombre a una piedra. Se llama Piedra.', '¿Por qué el agua no se cansa?'],
  medio: ['Junté leña. Bueno, palitos. Pero muchos.', 'El perro me hace caso. Cuando quiere.', '¿Cuando sea grande voy a ser más alt{o|a} que vos?', 'Conté las gallinas y me dio distinto dos veces.', 'Encontré un nido y no lo toqué. Casi no lo toqué.'],
  grande: ['Ya sé hacer eso. No me mires así, que me equivoco.', 'Hoy trabajé como cualquiera. Que conste.', 'A veces miro el camino y no sé. Después se me pasa.', '¿A vos también te retaban tanto?', 'Dejame a mí. En serio, dejame a mí.'],
};
export const SABER_DICE: Record<keyof Hijo['sabe'], [string, string]> = {
  campo: ['carnear', 'El cuero sale entero si no te apurás. Lo aprendí mirándote.'], lazo: ['enlazar', 'Tiré el lazo a un poste y embocó. Tres veces seguidas.'], caballo: ['andar a caballo', 'El zaino me deja. Los otros se hacen rogar.'],
  manos: ['levantar y arreglar', 'Ese horcón lo puse yo. Empujalo, a ver.'], palabra: ['hablar con la gente', 'Hablé con el pulpero y me rebajó. Le pregunté por la familia.'], 'mañas': ['arreglárselas de cualquier modo', 'Sé por dónde se entra a la chacra sin que ladre nadie. Lo vi hacer.'],
  pelea: ['pararse de manos', 'El de al lado me buscó. Le gané corriendo, que también es ganar.'], monte: ['andar en el monte', 'Caminé entre los talas y no pisé una rama. Bueno, una.'],
};
export function diHijo(m: Mundo, h: Hijo, edad: number): string {
  const lista = edad < 6 ? GURI.chico : edad < 12 ? GURI.medio : GURI.grande;
  const mejor = (Object.keys(h.sabe) as (keyof Hijo['sabe'])[]).reduce((a, b) => (h.sabe[b] > h.sabe[a] ? b : a));
  const turno = Math.floor(m.minuto / 240) + h.id;
  return llenar(edad >= 6 && h.sabe[mejor] >= 15 && turno % 3 === 0 ? SABER_DICE[mejor][1] : lista[turno % lista.length]!, m, h.genero);
}
/** Lo que dice al elegir, a los 16. */
export const RUMBO_DICE: Record<string, string> = {
  casa: 'se queda en el rancho', ciudad: 'se va a la ciudad, a buscar trabajo', campo: 'se va a recorrer el campo por su cuenta', armas: 'se va con la gente de armas',
};
