/**
 * Cómo saluda cada oficio, según el trato, la hora, el tiempo y lo que te ve encima. Puro: solo mira.
 * Cada uno habla desde lo suyo: ninguna frase se comparte entre dos.
 */
import type { OficioSitio } from './sitios.ts';
import type { Mundo } from './tipos.ts';

type Dos = readonly [string, string];
type Tres = readonly [string, string, string];
export type Voz = {
  /** De entrada, de día y con buen tiempo. */ dia: readonly [string, string, string];
  /** Cuando ya sos de confianza. {n}: tu nombre. */ amigo: readonly [string, string, string];
  /** Cuando te miran torcido. */ frio: readonly [string, string];
  noche: Dos; lluvia: Dos; invierno: Dos; verano: Dos;
  mojado: Tres; herido: Tres;
  /** Andás en un caballo con marca ajena. */ ajeno: Tres;
  /** Según tu fama. */ buena: Dos; mala: Dos;
};

export const VOCES: Record<OficioSitio, Voz> = {
  posta: {
    dia: ['¿Muda de caballo o muda de aire?', 'Desensille, que el chasque no viene hasta la tarde.', 'Acá todos llegan apurados. Usted, ¿de qué dispara?'],
    amigo: ['¡{n}! Te guardé el zaino que no muerde. Casi.', 'Llegaste, {n}. Largá el freno y contá chismes.', '{n}, vos pagás en cuentos y yo en mate.'],
    frio: ['El corral está cerrado para usted.', 'Caballo le doy si deja la plata primero.'],
    noche: ['De noche no cambio caballos: no les veo los dientes.', 'El que llega a esta hora trae un muerto o una mentira. ¿Cuál trae usted?'], lluvia: ['Con este barro se me deshacen las herraduras. Pase.', 'Llueve, y el camino me devuelve a todos los que despaché ayer.'],
    invierno: ['Helada fea. Los caballos echan humo y yo, quejas.', 'Duermo con el freno adentro de la cama. Si no, mañana no hay caballo que lo acepte.'], verano: ['Con este calor ni el tordillo quiere salir.', 'A la siesta no se corre. Se lo enseñé al chasque y reventó otro caballo igual.'],
    mojado: ['Chorrea usted como recado al sereno. Al fogón.', '¿Pasó el vado o lo pasó el vado a usted?', 'El caballo viene menos mojado. Él sabe por dónde.'], herido: ['Así no monta ni en una silla. Siéntese.', 'Me sangra el apero. Primero la venda, después el galope.', 'Caballo no le doy: se me cae a la legua y vuelve solo el animal.'],
    ajeno: ['Ese caballo pasó por mi posta con otro jinete.', 'A ese lo herré yo en otoño. Usted no estaba.', 'No me lo deje en el corral. Los caballos ajenos atraen visitas.'], buena: ['El chasque habló bien de usted. Raro, él habla mal de todos.', 'Me devolvieron un caballo suyo sin mataduras. Eso lo cuento en todas las postas.'], mala: ['Me llegó su fama antes que usted. Vino a galope.', 'De usted me avisaron tres jinetes. Uno iba sin recado.'],
  },
  pulpero: {
    dia: ['Arrime a la reja, que no muerde.', '¿Yerba, caña o consejo? El consejo es lo único sin pesar.', 'Buenas. Si viene a mirar, mire con las manos quietas.'],
    amigo: ['¡{n}! Ya le estaba sacando punta al lápiz.', 'Pase, {n}. Hoy la caña tiene menos agua.', '{n}, el banco de la sombra es suyo hasta que venga otro que pague.'],
    frio: ['Contado y de lejos.', 'A usted le atiendo con la reja baja.'],
    noche: ['Ya iba a atrancar. Pida corto.', 'De noche vendo caña y guardo el vuelto para mañana.'], lluvia: ['Entre antes de que se me moje el mostrador con usted.', 'Con lluvia nadie se va y nadie paga. Hermoso negocio.'],
    invierno: ['Con este frío la ginebra se vende sola.', 'Ponchos no me quedan. Me queda uno, pero lo tengo puesto.'], verano: ['La caña está tibia. El agua también, y sale más barata.', 'Con este calor se me derriten las velas y me las piden fiadas igual.'],
    mojado: ['No se sacuda arriba de la galleta.', 'Si viene a secarse, la silla se paga.', 'La sal no me la mire de cerca, que se moja.'], herido: ['Me va a manchar la yerba. Tome un trapo, después lo cobro.', 'Caña tengo. Por afuera arde y por adentro ayuda.', 'Apoye el codo sano, hágame el favor.'],
    ajeno: ['Lindo caballo. Si pregunta el dueño, yo vendo yerba.', 'Esa marca me compró yerba el martes. Montada por otro.', 'Átelo al fondo. Adelante me arruina la clientela.'], buena: ['Dicen que usted paga. Estoy por verlo y emocionarme.', 'Lo nombraron bien en el mostrador, y estaban sobrios.'], mala: ['Me hablaron de usted. Guardé la alhajera.', 'A usted le cuento el vuelto en voz alta, para los testigos.'],
  },
  puestero: {
    dia: ['Bájese, que los perros ya lo olieron.', 'Gente. Hace nueve días que hablo con vacas.', 'Arrímese al palenque y diga si vio una colorada mocha.'],
    amigo: ['¡{n}! Quedate a comer, que si no le hablo al perro.', 'Vos, {n}. Poné la caldera, que sabés dónde está.', 'Menos mal, {n}. Las vacas ya no me contestan.'],
    frio: ['El mate está frío y va a seguir así.', 'Pase de largo, que espanta la hacienda.'],
    noche: ['A esta hora pensé que era el tigre.', 'Si no ladró el perro, o es conocido o le dio carne.'], lluvia: ['Agua para el pasto y reuma para mí.', 'Con agua la hacienda se viene sola al reparo. Me ahorra el galope.'],
    invierno: ['Anoche heló tanto que ordeñé escarcha.', 'Tapé la puerta con un cuero. Ahora entra el frío y la vaca no.'], verano: ['El pozo está bajo y las moscas, altas.', 'Las vacas están echadas en la sombra. Yo soy menos vivo y sigo parado.'],
    mojado: ['Cruzaste mal el bañado, ¿no? Se te nota hasta las orejas.', 'Colgá eso en la cumbrera, que ahí se secan los quesos y yo.', 'El bañado queda con las botas del que no pregunta.'], herido: ['Esa lastimadura pide agua hervida y quietud.', 'Hay un trapo limpio. Limpio de esta semana.', 'Así de abierto trajeron al ternero del norte, y el ternero anda.'],
    ajeno: ['Esa marca no es de por acá. Ni tuya, me parece.', 'Acá se cuentan los animales todas las noches. Que el tuyo no aparezca en la cuenta.', 'Conozco a ese por la oreja. Tenía otro apuro y otro dueño.'], buena: ['Me dicen que diste una mano con el rodeo. Acá hay otro.', 'Me contaron de vos, y el que me contó no te debía nada.'], mala: ['Conté las ovejas cuando te vi venir.', 'El perro no te saca la vista. Él también oyó.'],
  },
  estanciera: {
    dia: ['Buenas. En mi casa se saluda antes de mirar los corrales.', 'Si busca al patrón, la patrona soy yo.', 'Diga. Tengo yerra que mandar y un pan en el horno.'],
    amigo: ['{n}, pase a la sala. La buena, no la de los peones.', 'Qué alegría, {n}. Quédese, que hay mazamorra.', '{n}, necesito una opinión que no sea para agradarme.'],
    frio: ['Los perros están sueltos. Aviso nomás.', 'Su sombra en mi galpón no me hace falta.'],
    noche: ['De noche recibo con la tranca puesta y el trabuco a mano.', 'A esta hora en mi casa se reza o se duerme. Usted dirá qué interrumpe.'], lluvia: ['Que llueva. Las cuentas del año dependen de esto.', 'Mandé entrar los recados y los peones. En ese orden, y lo saben.'],
    invierno: ['Este frío me mata los terneros flojos.', 'Repartí bayeta a los peones. Después dicen que soy dura.'], verano: ['Con la seca cuento los cueros antes que las nubes.', 'El pozo bajó dos varas. Hoy el baño es para los caballos.'],
    mojado: ['No me pise el piso de ladrillo así. Séquese afuera.', 'En la cocina hay fogón y manda la cocinera. A mí tampoco me deja pasar así.', 'Trae el arroyo puesto. Déjelo del lado de afuera.'], herido: ['Siéntese ya. He curado peones peores que usted.', 'Tomasa, agua hervida. Y usted, calladito.', 'No me impresiona la sangre. Me impresiona que siga de pie.'],
    ajeno: ['Conozco esa marca. El dueño toma chocolate conmigo.', 'Ese animal nació en campo de un compadre mío. Lo vi mamar.', 'Mande decir de dónde lo sacó, antes de que lo mande decir yo.'], buena: ['Mis peones hablan de usted sin insultar. Es mucho.', 'Un vecino me pidió permiso para conchabarlo primero. Le dije que no.'], mala: ['Lo que se cuenta de usted queda del otro lado de la tranquera.', 'De usted me escribieron. Y eso que el papel está caro.'],
  },
  cacique: {
    dia: ['Este es nuestro campo. Decí a qué venís.', 'Te vimos desde la loma hace rato. Hablá.', 'Sentate si venís a escuchar. Si venís a contar cabezas, no.'],
    amigo: ['{n}. Volviste y no trajiste soldados. Bien.', 'Hay lugar junto al fuego, {n}. Los gurises preguntaban por vos.', '{n}, vos sabés callarte. Por eso entrás.'],
    frio: ['Tu palabra acá pesa poco.', 'Decí lo tuyo desde donde estás.'],
    noche: ['De noche llega el amigo o el que se perdió. A ver cuál sos.', 'Los perros te dejaron pasar. Mañana los reto.'], lluvia: ['La lluvia borra rastros. Hoy dormimos tranquilos.', 'Los viejos dicen que va a llover tres días. Los viejos lo dicen siempre y alguna vez aciertan.'],
    invierno: ['El frío baja y los cueros no alcanzan para todos.', 'Este invierno nacieron dos. Hay que buscar más leña y mejor viento.'], verano: ['El agua se achica. Tus vacas toman donde tomábamos.', 'Vamos a mudar los toldos al agua. Nosotros nos mudamos; el que marca el campo se queda a cuidarlo.'],
    mojado: ['El río te quiso probar. Arrimate al fuego.', 'Mi hija cruza ese río parada en el caballo. Se va a reír de vos toda la noche.', 'Sacate eso. Un quillapí seco te queda mejor.'], herido: ['Sangrás. Primero eso, la charla espera.', 'La vieja Juana cose cueros y gente. Andá con ella.', 'El que te hizo eso, ¿viene atrás? Contestá eso nomás.'],
    ajeno: ['Ese caballo tiene hierro de cristiano. Que no te siga hasta acá.', 'Lindo caballo. Cuando lo tenemos nosotros dicen que es robado. ¿Y cuando lo tenés vos?', 'Soltalo antes de la loma. Las partidas nos cuentan los caballos a nosotros, no a vos.'], buena: ['Los que vienen del sur hablan bien de vos.', 'Me contaron que cumpliste lo que dijiste. Mis primos no me lo creían.'], mala: ['Lo que hiciste se sabe. Nosotros también tenemos chasques.', 'Los gurises te señalan. No les enseñé yo.'],
  },
  baqueana: {
    dia: ['Por las botas, venís del camino largo.', 'El que no pregunta por el paso, lo aprende tragando agua.', 'Hablá, que el viento está por cambiar.'],
    amigo: ['{n}, te enseño un atajo si no se lo contás a los hombres.', 'Llegaste entero, {n}. Algo aprendiste de mí.', '¡{n}! Vení, que encontré agua donde decían que no había.'],
    frio: ['A vos te marco el camino más largo.', 'Seguí tu olfato. Yo no te presto el mío.'],
    noche: ['De noche el campo miente. Yo no salgo, y mirá que lo conozco.', 'Esa luz de allá es un rancho. La otra no sé, y hace años que la miro.'], lluvia: ['Escuchá las ranas: hoy el arroyo sube.', 'Con agua el camino se borra. El pasto doblado, no.'],
    invierno: ['Con cerrazón, ni yo pongo la mano en el fuego por el norte.', 'Las estrellas de junio están más bajas. Me sirven más que un vecino.'], verano: ['Seguí a las palomas al atardecer: van al agua.', 'El pasto seco cruje. Hoy te oyeron venir hasta los ñanduces.'],
    mojado: ['Pasaste por lo hondo. El vado estaba veinte pasos más arriba.', '¿Quién te dijo que eso era un paso? Decime, así no le creo más.', 'El agua te llegó al cinto. Con dos dedos más, hablábamos por señas.'], herido: ['Dejás un rastro que lo sigue un ciego. Atate eso.', 'Sangre oscura, paso corto. Hoy no llegás a ningún lado.', 'Con marcela y un trapo se tapa. Lo que no se tapa es la huella.'],
    ajeno: ['Ese flete no conoce tus piernas. Ni vos su querencia.', 'Soltale la rienda y vas a ver adónde vive el dueño.', 'Pisa abierto de la derecha. Ese rastro lo vienen siguiendo desde ayer.'], buena: ['Dicen que no abandonás a nadie en el monte. Eso vale.', 'Un tropero me dijo que con vos se puede dormir en el camino. Poca gente da para eso.'], mala: ['Yo guío gente. Lo que cuentan de vos, no sé si es gente.', 'A los que dicen que te guié, les digo que te perdí a propósito.'],
  },
  cura: {
    dia: ['La paz sea con usted. Y la limpieza de botas, también.', '¿Viene a confesarse o se le perdió el caballo?', 'Pase, hijo. Dios atiende siempre; yo, hasta la siesta.'],
    amigo: ['{n}, la campana necesita soga y usted tiene brazos.', 'Bendito sea, {n}. Hay chocolate, no lo divulgue.', '{n}, hoy no le pregunto cuándo fue a misa.'],
    frio: ['Rezo por usted. De lejos.', 'La puerta de la iglesia está abierta. La mía, no.'],
    noche: ['A estas horas solo me llaman para los moribundos. ¿Lo es usted?', 'Velas quedan dos, y una es del santo. Abrevie.'], lluvia: ['Pedimos agua en novena. Nos escucharon de más.', 'Gotea justo sobre San Antonio. Lo corrí de lugar y la gotera lo siguió.'],
    invierno: ['Los santos no tiritan. Yo sí, y doy misa a las seis.', 'Con esta helada vienen todos a la iglesia. Traigo brasas, no me hago ilusiones.'], verano: ['Con este calor acorto el sermón. Alabado sea.', 'El incienso, en enero, es un acto de fe del que respira.'],
    mojado: ['Con un bautismo alcanza, criatura. Séquese.', 'Noé trajo más animales y menos barro.', 'Hay una sotana vieja, si no le molesta la responsabilidad.'], herido: ['El alma después. Primero veamos esa herida.', 'No se arrodille, que después no lo levanto. Siéntese.', 'Los óleos todavía no. Traigo vino, que desinfecta y anima.'],
    ajeno: ['Hay un mandamiento sobre lo ajeno, y tiene cuatro patas.', 'Ese caballo ya vino a misa. Con otro feligrés.', 'Si quiere confesarse del caballo, dejo la puerta abierta. La del corral también.'], buena: ['Me han hablado de sus obras. Siga, que falta.', 'Una viuda pidió una misa por usted. Le aclaré que estaba vivo.'], mala: ['Lo que oigo de usted no cabe en un confesionario chico.', 'Me pidieron que lo saque del sermón. Le cambié el nombre, nada más.'],
  },
  soldado: {
    dia: ['Circule, paisano.', 'Buen día. Sin novedad, y que siga así.', 'Diga. Rápido, que estoy de plantón.'],
    amigo: ['{n}. Si tenés tabaco, no te vi.', 'Otra vez vos, {n}. Menos mal, ya me dormía parado.', '{n}, contame algo de afuera, que acá es todo pared.'],
    frio: ['Las manos donde las vea.', 'Un paso más y te anoto.'],
    noche: ['A estas horas, o sereno o sospechoso. De sereno no tenés nada.', 'Si fuera la ronda ya te habría pedido el santo. Como soy yo, te pido fuego.'], lluvia: ['Con esta agua y yo de guardia. Hablá rápido.', 'Se me mojó el cebo. No lo andes contando.'],
    invierno: ['No siento los pies desde la diana.', 'Las mantas llegaron para la oficialidad. A nosotros nos llegó la noticia.'], verano: ['Con casaca de paño y este sol, sueño con desertar a la sombra.', 'Uno se desmayó en la formación. Le anotaron la falta.'],
    mojado: ['Venís nadando. Por el río también se paga aduana.', 'Estás igual que mis botas, y a mí no me dejan sacármelas.', 'Escurrite lejos de la pólvora, hacé el favor.'], herido: ['¿Quién te hizo eso? No me digas, que tengo que escribirlo.', 'Al hospital, si hay lugar. Si hay lugar, desconfiá.', 'Apretate eso con el pañuelo. Yo vi morirse a uno por quedarse conversando.'],
    ajeno: ['Esa marca la tengo que mirar. O no, según apure mi relevo.', 'Si pregunto por esa marca, hay papeles para todo el día. ¿Pregunto?', 'Lindo caballo. Al sargento le gustan lindos, tené cuidado.'], buena: ['El sargento te nombró sin escupir.', 'En la guardia apostamos a que eras honrado. Gané un tabaco.'], mala: ['Tu cara figura en los cuentos del cuartel.', 'Hay orden de mirarte. Te estoy mirando.'],
  },
  vecina: {
    dia: ['Buenas. Pase si no trae perro.', 'Estoy amasando. Hable, que la masa no escucha.', '¿Busca a alguien o viene a oler el pan?'],
    amigo: ['¡{n}! Sentate, que te cuento lo de la de enfrente.', '{n}, probá este pastel y mentime que está rico.', 'Justo vos, {n}. Alcanzame esa tinaja.'],
    frio: ['Tengo la ropa tendida y el ojo puesto.', 'En esta puerta no se le da ni agua.'],
    noche: ['A esta hora golpean los borrachos y las parteras.', 'Hable bajito, que recién se durmió el más chico.'], lluvia: ['Entre, y de paso me pone un tarro bajo la gotera.', 'Se me mojó la leña y la ropa. El que no se moja nunca es mi marido.'],
    invierno: ['Con este frío los gurises no salen de abajo del cuero.', 'Herví los ladrillos para meterlos en la cama. Somos seis y hay cuatro ladrillos.'], verano: ['Se me cortó la leche y se me cortó la paciencia.', 'Saqué el catre al patio. Ahora los mosquitos saben dónde vivo.'],
    mojado: ['¡Mire cómo me deja la entrada! Sáquese el poncho.', 'Quédese en el umbral, que tengo el piso recién barrido. Tome, séquese con esto.', '¿No tiene a nadie que le diga que va a llover?'], herido: ['Ay, criatura. Venga que le pongo telaraña y un trapo limpio.', 'Siéntese, que cosí al nene el martes y me quedó derechito.', 'No mire. Cuénteme algo mientras aprieto.'],
    ajeno: ['Ese caballo lo lloraba una comadre mía el domingo.', 'Yo no pregunto, pero el de la esquina pregunta todo. Entre ese caballo.', 'Los gurises ya lo reconocieron. Ellos le saben hasta el nombre.'], buena: ['En el aljibe dicen que usted es gente.', 'Mi madre lo puso de ejemplo. Mis hermanos ya lo odian.'], mala: ['Lo suyo se comentó en el aljibe. Dos baldes duró.', 'Entré a los chicos cuando dobló la esquina. No se ofenda.'],
  },
  vecino: {
    dia: ['Buenas. Si hay changa, soy yo.', '¿Anda bien? Yo ando, que ya es algo.', 'Arrime. Estoy descansando de buscar trabajo.'],
    amigo: ['{n}, hermano, ¿jugamos unos porotos?', '¡{n}! Prestame el oído, que plata no te pido. Todavía.', 'Vos sí que caés a tiempo, {n}: hay asado ajeno.'],
    frio: ['No tengo nada que hablar con usted.', 'Siga, que me compromete.'],
    noche: ['Yo vuelvo del juego. No le diga a mi mujer.', 'De noche busco trabajo igual que de día. Encuentro lo mismo.'], lluvia: ['Con agua no hay jornal. Linda manera de empobrecer.', 'Llueve y el techo es de paja. La paja es de esperanza.'],
    invierno: ['Tengo un solo poncho y lo usamos por turnos.', 'Quemé la silla el lunes. Siéntese donde quiera.'], verano: ['Transpiro sin trabajar: es un don.', 'En la siesta nadie me niega trabajo. Es mi mejor hora.'],
    mojado: ['¿Se cayó o lo tiraron?', 'Tenga este poncho. Está seco, lo demás no se lo prometo.', 'Yo también crucé por ahí una vez. Una.'], herido: ['Lindo tajo. ¿Fue por polleras o por naipes?', 'Venga, que lo llevo del brazo hasta donde haya un trapo.', 'Al otro cómo lo dejó no le pregunto. Diga usted si corro.'],
    ajeno: ['Si ese pingo es suyo, yo soy obispo.', 'Yo no vi el caballo. Precioso, el que no vi.', 'Me ofrecieron dos reales por decir quién anda en esa marca. Todavía lo estoy pensando.'], buena: ['Me dijeron que usted convida. Acá estoy.', 'Hablaron bien de usted y nadie le debía plata. Yo me fijé.'], mala: ['Me aconsejaron no darle la espalda.', 'Mi compadre me hizo prometer que no le jugara a nada.'],
  },
  herrero: {
    dia: ['Hable fuerte, que el yunque me dejó sordo.', 'No toque nada que esté gris: quema igual.', 'Buenas. ¿Qué se le rompió?'],
    amigo: ['¡{n}! Sopleme el fuelle y le cuento.', '{n}, le afilo el facón gratis si no pregunta a quién más.', 'Pasá, {n}. Acá frío no vas a tener.'],
    frio: ['Para usted el hierro está carísimo.', 'No arreglo lo que después me apunta.'],
    noche: ['Apagué la fragua. Lo roto duerme hasta mañana.', 'Con la fragua apagada no veo ni quién me debe.'], lluvia: ['El carbón mojado me pone de un genio bárbaro.', 'El agua es para templar, no para el techo. Dígaselo al techo.'],
    invierno: ['En invierno tengo amigos que ni conozco. Vienen al calor.', 'Agarrar el hierro a la mañana, con esta helada, es dejar un pedazo de mano.'], verano: ['Fragua y enero juntos: el infierno me queda chico.', 'Trabajo antes de que salga el sol. Dos fuegos a la vez no aguanto.'],
    mojado: ['Arrímese a la fragua, pero gírese como asado.', 'Lejos de los clavos, que después me los pide derechos y sin óxido.', '¿Ese facón se mojó? Démelo ya. Usted espera, él no.'], herido: ['Eso no se cauteriza acá, por más que me lo pidan.', 'Ese tajo es de hoja mellada. Lo digo por oficio.', 'No se siente en el yunque. Ahí lo sangro yo sin querer.'],
    ajeno: ['Esas herraduras las clavé yo, y no para usted.', 'Le miro la marca por la costumbre. Fierros sé leer, letras no.', 'A ese le limé los cascos hace poco. Me pagó un señor de bota fina.'], buena: ['Dicen que usted no regatea. Lo voy a abrazar.', 'Me dijeron que devolvió una herramienta prestada. Pensé que era un cuento.'], mala: ['Cuando se habla de usted, cuento los cuchillos.', 'Facones le vendo. Afilados, otro día.'],
  },
  alcalde: {
    dia: ['Buen día tenga. Sea breve, que la ley almuerza.', 'La justicia escucha. Yo, a ratos.', '¿Tiene pleito o viene de visita? Cobro distinto.'],
    amigo: ['Don {n}, qué honor sin expediente.', '{n}, pase. Hoy firmo todo lo que no leo.', 'Estimado {n}, siéntese lejos del tintero.'],
    frio: ['Su nombre me produce acidez.', 'Pida audiencia. Para el año que viene.'],
    noche: ['La vara ya está guardada. Yo también.', 'De noche solo atiendo incendios, y que sean grandes.'], lluvia: ['Con lluvia no se delibera: se gotea.', 'Se nos mojó el expediente de las goteras.'],
    invierno: ['El brasero lo tiene el síndico. Otro pleito.', 'Con este frío los pleitos se arreglan solos. Nadie quiere ir a la audiencia.'], verano: ['Hoy se levantó la sesión por sudor.', 'En la sesión opinan con los ojos cerrados. Es por el calor, dicen.'],
    mojado: ['No se comparece chorreando.', 'Aquí se viene a ventilar asuntos, no camisas.', 'Deje el charco afuera. El escribano patina.'], herido: ['Si es por riña, no lo vi. Si es otra cosa, vaya al cirujano.', 'Siéntese lejos de los sellos.', '¿Viene a denunciar o a desangrarse? Para lo segundo no hay formulario.'],
    ajeno: ['Esa cabalgadura tiene denuncia o la va a tener.', 'Qué coincidencia: tengo esa marca dibujada en una queja.', 'Un consejo que no doy en público: vuelva a pie.'], buena: ['Vecinos respetables lo recomiendan. Los dos.', 'Lo nombraron en la sesión sin que hubiera acusación. Quedó en actas.'], mala: ['Tengo un papel con su fama. Son dos fojas.', 'Se pidió su nombre completo. Yo pregunté si entraba en el renglón.'],
  },
  escribano: {
    dia: ['Doy fe de que lo veo.', 'Buenas. El papel sellado se paga aunque tiemble la mano.', 'Dicte despacio: la tinta es cara y yo, lento.'],
    amigo: ['{n}, para usted la coma va de regalo.', 'Pase, {n}. Le leo lo que firma, cosa rara.', '{n}, qué gusto. Un cliente que vuelve sin pleito.'],
    frio: ['No doy fe de nada suyo.', 'Mi pluma está indispuesta para usted.'],
    noche: ['A la luz del candil no respondo por las cifras.', 'De noche se firman testamentos y tonterías. ¿Lo suyo qué es?'], lluvia: ['No saque papeles con esta humedad, por Dios.', 'Se corrió la tinta de una escritura. Ahora el campo es del vecino.'],
    invierno: ['Se me hiela la tinta y el carácter.', 'Firman con guantes y salen herederos que no existen.'], verano: ['Se me pegan los folios a los dedos.', 'Un pliego pegado al brazo no es un documento. Lo consulté.'],
    mojado: ['A un metro del archivo, se lo ruego.', 'Gotea usted sobre una testamentaría. Ya había bastante llanto ahí.', 'No toque nada. Dícteme desde la puerta.'], herido: ['No sangre sobre la escritura: la invalida.', '¿Quiere testar? No lo digo por nada.', 'La sangre no reemplaza al lacre, aunque se parezca.'],
    ajeno: ['Boleto de ese animal no redacté. Le consta a quien pregunte.', 'Puedo escribir «caballo». Lo de «suyo» tendría que pensarlo.', 'Ante mí no diga cómo lo obtuvo. Yo anoto todo, es un vicio.'], buena: ['Su firma vale. Mire que eso no se dice de cualquiera.', 'Me pidieron referencias suyas y me alcanzó con un renglón.'], mala: ['Lo suyo lo asentaría con letra chica.', 'Le pido dos testigos. Por usted, serían cuatro.'],
  },
  letrado: {
    dia: ['Muy buenos días. La consulta empieza en el saludo.', 'Siéntese. Antes de contarme, piense si conviene.', 'Servidor. ¿Lo demandan o quiere demandar?'],
    amigo: ['{n}, mi pleitista favorito.', 'A usted, {n}, le cito las leyes en castellano.', '{n}, entre. Le debo un consejo y no le cobro la silla.'],
    frio: ['Mis honorarios para usted son otros.', 'Hay causas que no tomo. La suya, por ejemplo.'],
    noche: ['De noche consultan los culpables. Adelante.', 'A la luz de una vela todos los contratos parecen justos.'], lluvia: ['Día de lluvia, día de expedientes. Y de goteras.', 'Se me inundó el derecho romano. Estaba en el estante de abajo.'],
    invierno: ['Con este frío hasta las Leyes de Indias tiritan.', 'Le tomo la consulta junto al brasero. El brasero también cobra.'], verano: ['La toga en enero debería ser delito.', 'En verano la parte contraria llega dormida. Aprovechemos.'],
    mojado: ['Su estado es notorio y no necesita testigos. Séquese.', '¿Fuerza mayor o falta de techo? La diferencia son tres fojas.', 'No me firme nada con esos dedos.'], herido: ['Lesiones visibles. ¿Hubo testigos? Primero, un médico.', 'Guarde la camisa, que es prueba. Y busque quien lo cosa, que es urgente.', 'Si fue en riña, usted se defendía. Lo dijo usted, no yo.'],
    ajeno: ['Sobre ese caballo le aconsejo no decir «mío».', '«Lo encontré» es una defensa vieja. Ganó una vez, en Salamanca.', 'Venda el caballo no puedo aconsejarle. Callarse, sí.'], buena: ['Goza usted de buena reputación, que es renta.', 'Lo nombré a usted y el juez me saludó primero. Voy a nombrarlo más.'], mala: ['Lo defiendo, claro. Por adelantado.', 'Su caso lo tomaría por vanidad. Por dinero habría que hablar.'],
  },
  barraquero: {
    dia: ['¿Trae cueros o trae cuentos?', 'Pase entre las pilas. El olor es gratis.', 'Buenas. Muestre el género del lado de la marca.'],
    amigo: ['{n}, por usted miro la marca con un ojo.', '¡{n}! Llegó barco de Cádiz: hoy soy generoso.', 'Venga, {n}, que la balanza lo extrañaba.'],
    frio: ['Sus cueros apestan más que los otros.', 'No compro lo que después reclama un vecino armado.'],
    noche: ['De noche no se pesa. Las marcas tampoco se leen.', 'A esta hora entran los cueros que no entran de día. Hoy no, gracias.'], lluvia: ['Cuero mojado lo pago como trapo.', 'Tape esa pila. La humedad come más que los socios.'],
    invierno: ['Buen tiempo para cueros. Malo para huesos.', 'El frío no deja podrir el género ni calentar al que lo apila.'], verano: ['Con este calor las moscas me hacen competencia.', 'Ya no siento el olor. Mi mujer dice que ella sí.'],
    mojado: ['Por usted mojado no le doy ni medio real.', 'Lo que trae, ¿también se le mojó? Diga que no.', 'Póngase a la sombra y estirado. Seca mejor, se lo digo por oficio.'], herido: ['El cuero sano se paga mejor, y el suyo está abierto.', 'No gotee sobre los secos, que esos ya están contados.', 'Ese corte es de cuchillo desprolijo. En un cuero se lo descontaba.'],
    ajeno: ['Animal con marca ajena: hoy cuero, mañana pleito.', 'Esa marca la tengo en doce cueros. Por derecha, los doce.', 'Si me lo ofrece en lonjas ni le contesto. Si pregunta otro, le conté que no vino.'], buena: ['Me dicen que trae cueros sin agujeros. Lo quiero.', 'Un proveedor me dijo «ese no mete piedras en el fardo». Me lo dijo con asombro.'], mala: ['A usted le cuento los cueros dos veces.', 'Abra los fardos usted mismo. Yo me paro atrás.'],
  },
  patrona: {
    dia: ['Límpiese los pies. Después, los buenos días.', '¿Cuarto o chisme? El chisme no tiene tranca.', 'Diga. Tengo una olla y tres inquilinos hirviendo.'],
    amigo: ['{n}, le guardé caldo. No pregunte de qué.', 'Llegó mi único inquilino decente, {n}.', '{n}, siéntese y no mire la cuenta, que no la traje.'],
    frio: ['A usted no le fío ni el felpudo.', 'Cuarto no hay. Para usted, menos.'],
    noche: ['Después del toque no entran visitas. Ni primas.', 'Tranca a las nueve. Si canta, canta en la calle.'], lluvia: ['El techo aguanta. El del fondo, reza.', 'Puse una olla en cada cuarto. Las goteras van incluidas.'],
    invierno: ['Frazada se cobra aparte.', 'El del fondo duerme con el perro. Le cobro por los dos.'], verano: ['Los que duermen en la azotea pagan lo mismo.', 'Agua para lavarse, un balde. Ya sé que hace calor, por eso es uno.'],
    mojado: ['Así no sube la escalera, que está encerada.', 'Deje las botas ahí. Lo demás lo cuelga arriba, y no quiero ver lo demás.', 'Con esta traza asusta a los que pagan.'], herido: ['No me ensucie las sábanas. Venga a la cocina.', 'Enterré a un marido por menos que eso. Siéntese y no discuta.', 'Trapos hay. De los buenos, no; de los limpios.'],
    ajeno: ['Ese animal no me lo ate a la puerta, que preguntan.', 'Vino un señor preguntando por un caballo así. Le ofrecí un cuarto.', 'Yo alquilo a personas. Ese animal trae compañía.'], buena: ['Dicen que paga en fecha. Casi lloro.', 'La de la vereda de enfrente lo quiere de inquilino. Llegó tarde.'], mala: ['Me contaron cosas. Pago adelantado, dos meses.', 'Tengo su descripción de tres casas. En las tres falta una sábana.'],
  },
  capataz: {
    dia: ['Si estorba, que sea cargando.', 'Buenas. Cuidado, que baja un fardo.', 'Hable caminando. El barco no espera.'],
    amigo: ['{n}, tenés espalda y palabra. Hay lugar en la cuadrilla.', '¡{n}! Sentate en ese barril, que te lo ganaste.', '{n}, a vos te pago el mismo día.'],
    frio: ['Mi gente no trabaja al lado suyo.', 'Corra, que ocupa el muelle.'],
    noche: ['Se descarga con la marea, aunque sea de noche.', 'Con farol se cae uno por noche. Mire dónde pisa.'], lluvia: ['Tapen la yerba primero. Nosotros aguantamos.', 'Tabla mojada, hombre al agua. Hoy se camina, no se corre.'],
    invierno: ['El pampero corta las manos en la soga.', 'Les doy caña antes de arrancar. Sale de mi bolsillo y vuelve en bultos.'], verano: ['Al mediodía paro la cuadrilla. Cuando cargaba yo, no paraba nadie.', 'El hierro del pescante quema. Agárrelo con la camisa.'],
    mojado: ['¿Se cayó del muelle? No es el primero.', 'El agua de la bahía no es para tomar. Escupa.', 'Ahí hay una lona seca. Devuélvala doblada.'], herido: ['Así no carga. No quiero un hombre roto por un real.', 'Conozco esa mano apretada contra el cuerpo. Muestre.', 'A mí me cosieron con hilo de vela y trabajé al otro día. Usted no.'],
    ajeno: ['Ese caballo no entra en mi cuenta. Ni en la suya.', 'En el muelle se pierde de todo, pero con cuatro patas es mucho.', 'Hay un barco que sale mañana y no pregunta marcas. Yo tampoco se lo dije.'], buena: ['Los muchachos dicen que usted saluda a todos igual. Anotado.', 'El más viejo de la cuadrilla lo quiere al lado. Ese no quiere a nadie.'], mala: ['Sé cómo tratan algunos. Usted, dicen, es de esos.', 'Los hombres bajaron la voz cuando llegó. Eso me alcanza.'],
  },
  aguatero: {
    dia: ['¡Agua del pozo! Bueno, casi toda.', 'Buenas. El buey tiene sed y yo, también.', 'Pregunte andando, que la pipa se calienta.'],
    amigo: ['{n}, tomá un jarro, del de arriba.', '¡{n}! Ayudame con la rueda y te cuento quién no se lava.', '{n}, a vos te cobro con una sonrisa y medio real menos.'],
    frio: ['Para usted el agua viene salada.', 'Tome del río, que hay de sobra.'],
    noche: ['Ya desuncí. El agua duerme en la pipa.', 'De noche llevo agua solo si hay parto o incendio. ¿Cuál de los dos?'], lluvia: ['Hoy el cielo me hace la competencia gratis.', 'Los aljibes llenos y mi bolsillo seco.'],
    invierno: ['Rompo hielo para cargar. Los dedos no son míos.', 'El buey no quiere bajar a la costa. Le doy la razón y bajamos igual.'], verano: ['Hoy el agua vale oro y yo la cobro en cobre.', 'Hoy me siguen los perros, los gurises y un cura. Todos con sed.'],
    mojado: ['Ya viene servido.', 'Y pensar que yo la cobro.', 'Si me escurre eso en la pipa, le doy la mitad de la ganancia.'], herido: ['Lávese eso con agua de la buena. Esta no la cobro.', 'Tome despacio, que el herido se atora. Lo vi muchas veces.', 'Suba al carro, entre los barriles. El buey no apura a nadie.'],
    ajeno: ['Conozco cada caballo de la calle. Ese no vive con usted.', 'Le doy agua al animal, que no eligió nada.', 'Ayer bebió de este balde, atado a otra puerta.'], buena: ['En las cocinas lo nombran bien.', 'La cocinera del doctor le manda saludos. Y cuidado, que es soltera.'], mala: ['Las cocineras dicen que con usted, ni un jarro.', 'Le cuento lo que dicen de usted y se me vacía la pipa.'],
  },
  lavandera: {
    dia: ['Cuidado con lo tendido.', 'Hable mientras friego, que la mancha no espera.', 'Buenas. Por el cuello de la camisa, usted viene de lejos.'],
    amigo: ['{n}, deme esa camisa, que da lástima.', '¡{n}! Sentate en la piedra seca, que la guardo para vos.', 'A vos sí te cuento, {n}. Las otras no saben guardar.'],
    frio: ['Su ropa no la toco.', 'Mis penas no son para sus orejas.'],
    noche: ['Lavé hasta que no vi la espuma. Hable bajo.', 'Cuento la plata de noche, que no me mira nadie. Guárdeme el secreto.'], lluvia: ['Hoy no seca nada y no cobra nadie.', 'Ropa mojada pesa el doble. La canasta no entiende de lluvia.'],
    invierno: ['El río en junio muerde las manos.', 'Las manos se me abren. Con sebo se pasa; con sebo y sin lavar, pero de qué vivo.'], verano: ['El sol seca rápido y me cocina despacio.', 'Enero es bueno: lavo a la mañana, seca al mediodía y a la tarde me deben lo mismo.'],
    mojado: ['Se lavó con todo puesto. Así no se hace.', 'Deme el poncho, que yo sé torcerlo. Usted lo arruina.', 'Agua de río y barro del camino. Esa mancha la conozco.'], herido: ['La sangre sale con agua fría. La suya, primero hay que pararla.', 'Quédese quieto. Tengo lienzo limpio, era de un señorito.', 'No se asuste por lo que se ve en la camisa. Siempre parece más.'],
    ajeno: ['Esa jerga la lavé yo, para otro señor.', 'Ese pelo se pega en la tela. Lo saqué toda la semana de la casaca del dueño.', 'En las casas preguntan por un caballo perdido. Yo lavo y oigo.'], buena: ['Entre las lavanderas se dice que usted es derecho. Y sabemos todo.', 'Cuando pasó usted se callaron todas. Después dijeron «ese sí».'], mala: ['Yo lavo manchas. Las suyas no salen.', 'No me cuente su parte. La otra ya la lavé.'],
  },
  marinero: {
    dia: ['Buenas. El castellano lo aprendí en tres puertos. Perdone los tres.', '¿Del campo? Mira el agua como si le fuera a cocear.', 'Busco una taberna donde no me conozcan. Cada vez quedan menos.'],
    amigo: ['¡{n}! Hoy pago yo. Mañana, si hay viento, no pago nunca más.', '{n}, enseñame otra palabra. La de ayer hizo reír a una señora.', '{n}, llegó carta de mi madre. Te la leo. Hay una parte triste, la salteo.'],
    frio: ['No. Ya perdí dos sueldos por gente simpática.', 'Siga, que el contramaestre está mirando.'],
    noche: ['El bote se fue sin mí. O yo sin él, no recuerdo bien.', 'De noche, con las luces, todos los puertos se parecen al mío.'], lluvia: ['Esto no es lluvia. En el Cabo la lluvia viene de costado y con sal.', 'Por fin un día de mi tierra.'],
    invierno: ['En mi pueblo ya estaríamos caminando sobre el puerto. Helado, digo.', 'Frío, sí. Pero acá el piso se queda quieto.'], verano: ['Me quemé la nariz. Es la tercera este mes, la nariz es la misma.', 'Calor sin viento. A bordo, con esto, la gente se pelea por una cuchara.'],
    mojado: ['Nado mal y vivo en un barco. Usted por lo menos tiene excusa.', 'Sáquese las botas. Con botas se fue al fondo mi primo.', 'El agua fría se cura con ron. La tibia también.'], herido: ['Siéntese. Cosí velas once años, la piel es más blanda.', 'Nuestro cirujano es el carpintero. Búsquese otro.', 'Ron en la herida y ron en usted. Muerda esto.'],
    ajeno: ['No sé de caballos, pero sé cuándo algo no es del que lo lleva.', 'En mi barco por un bote ajeno dan doce azotes. ¿Acá por un caballo?', 'Ese animal me miró como pidiendo que avise.'], buena: ['En la taberna levantaron un vaso por usted. Yo levanté dos.', 'Un marinero confía en el que le devuelve la gorra. Me dijeron que usted la devuelve.'], mala: ['En la taberna dicen su nombre y se tocan el bolsillo. Esa palabra la entendí.', 'De usted me avisaron en dos idiomas.'],
  },
  comica: {
    dia: ['¡Un admirador! O un cobrador. Sonría, así adivino.', 'Buenas. Estoy ensayando un desmayo, sosténgame la silla.', 'Pase, que hoy soy reina hasta las seis.'],
    amigo: ['¡{n}! Mi público entero en una sola persona.', '{n}, escuchame el parlamento y llorá en la coma.', 'Ay, {n}, qué bien: alguien a quien contarle que estuve divina.'],
    frio: ['Para usted, telón.', 'Los silbidos, desde la vereda.'],
    noche: ['Acabo la función y me queda el colorete puesto.', 'La reina ya se sacó la corona. Hable con la que queda.'], lluvia: ['Con lluvia no viene nadie, y yo con el vestido de cola.', 'Truenos de verdad, por fin. Los nuestros son una chapa y el sobrino del dueño.'],
    invierno: ['Declamo echando vapor. Parece brujería.', 'Muero en el tercer acto y me quedo ahí, tiesa. El frío me ayuda.'], verano: ['Se me derrite la reina entera.', 'El abanico era del personaje. Ahora es mío.'],
    mojado: ['Qué entrada. Lástima que no haya nadie en la platea.', 'Hice de náufraga una temporada. Usted lo hace mejor y sin sueldo.', 'No me salpique la corona, que es de cartón.'], herido: ['¿Es pintura? No es pintura. Siéntese, que me impresiono de veras.', 'Yo caigo mejor, pero lo suyo es más sincero. Apriete ahí.', 'Tengo vendas del segundo acto. Están limpias, el muerto era un caballero.'],
    ajeno: ['En las comedias, el que llega en caballo prestado termina mal.', 'Cambie de caballo o cambie de papel.', 'Ese flete lo vi salir de un palco. Del lado del dueño, digo.'], buena: ['De usted se habla como de un galán. De segundo galán.', 'Una señora suspiró al oír su nombre. Le robé el suspiro para el domingo.'], mala: ['Su fama daría para tres actos.', 'Lo malo de usted lo cuentan muy bien. Tome nota de quién.'],
  },
  tendera: {
    dia: ['Pase, pase. Tocar se cobra poco.', 'Con esa chaqueta precisa verme.', 'Buenas. Llegó percal, y se va volando.'],
    amigo: ['{n}, le aparté un pañuelo que le hace la cara.', 'Venga, {n}, que a usted no le mido con la vara corta.', '{n}, dígame quién estrenó en misa y se lo perdono todo.'],
    frio: ['No se apoye en el mostrador.', 'Para usted no queda talle.'],
    noche: ['Estoy cerrando el postigo. Un botón y se va.', 'Con vela todo el paño parece negro. Vuelva de día y no discutimos.'], lluvia: ['El paño inglés encoge. Cierre la puerta.', 'Vendí dos capas antes de la misa. La lluvia me quiere.'],
    invierno: ['Bayeta gruesa, que este año el frío no perdona.', 'Mitones tengo. Medias también. Coraje para la helada, no.'], verano: ['Lienzo fresco. El que suda en lana es porque quiere.', 'Hoy todas preguntan por muselina y ninguna por el precio.'],
    mojado: ['¡Lejos de las sedas!', 'Eso que trae puesto encogió delante de mí. Lo vi.', 'Chorree del lado del percal feo, por lo menos.'], herido: ['Vendas tengo, a dos reales la vara. La primera va de fiado.', 'La mancha no sale, ya se lo digo. El agujero se zurce. El de la camisa.', 'Sentado. Coso ojales con los ojos cerrados, pero con usted los abro.'],
    ajeno: ['Ese recado no combina con su bolsillo.', 'Esas riendas son de un cliente mío. Las eligió él, con ese gusto.', 'Cúbrale la marca con una manta. Tengo una a nueve reales.'], buena: ['Las señoras preguntan quién es usted. Algo bueno hizo.', 'Me preguntaron su talla. Yo la sé, pero la cobro.'], mala: ['Las señoras cruzan la calle cuando usted pasa.', 'A usted le muestro el género del lado de la ventana y con la puerta abierta.'],
  },
  farolero: {
    dia: ['De día limpio vidrios. De noche, reputaciones.', 'Buenas. Téngame la escalera un momento.', 'Yo no vi nada. Duermo de día. Casi.'],
    amigo: ['{n}, te cuento quién salió anoche sin capa.', '¡{n}! Hoy tu farol prende primero.', 'Con vos, {n}, no hago que no oigo.'],
    frio: ['Su cuadra queda a oscuras.', 'Lo tengo visto. De noche, y más de una vez.'],
    noche: ['Quieto, que si me apaga la mecha la prendo con usted.', 'Andá por donde hay luz. Ahí roban igual, pero los veo.'], lluvia: ['Con agua el sebo chisporrotea y me insulta.', 'Me faltan once faroles y ya se me apagaron nueve.'],
    invierno: ['Anochece temprano y pagan lo mismo.', 'Con esta helada la escalera resbala. Ayer vi la calle desde muy cerca.'], verano: ['Los bichos se meten todos adentro del vidrio.', 'Anochece tarde y me pagan lo mismo. En verano no me quejo.'],
    mojado: ['Gotea usted sobre mis mechas.', 'Ese rastro de agua lo voy a ver hasta mañana. Sabré dónde durmió.', 'La luz calienta poco, pero arrímese.'], herido: ['Arrímese a la luz, a ver qué tan feo es.', 'Anoche encontré a uno así, tirado contra un zaguán. Ese no caminaba.', 'Le alumbro hasta lo del cirujano. Apóyese en la escalera.'],
    ajeno: ['Ese caballo dormía anoche en otro zaguán.', 'Pasó ayer por mi cuadra, a oscuras, con otro arriba.', 'Tápele el anca. De día la marca se ve hasta sin farol.'], buena: ['Los serenos dicen que usted vuelve derecho a casa.', 'Me dijeron que ayudó a un borracho a llegar a su casa. Era mi cuñado.'], mala: ['Los serenos se codean cuando pasa.', 'Cuando pasa usted, prendo primero y saludo después.'],
  },
  oficial: {
    dia: ['Preséntese.', 'Buenas. Nombre, procedencia y apuro.', 'Descanse. Era una costumbre, no una orden.'],
    amigo: ['{n}. Con usted me saco el corbatín.', 'Adelante, {n}. Hay mate, y no es reglamentario.', '{n}, si todos fueran como usted yo dormiría.'],
    frio: ['Usted está en mi lista corta.', 'Hable desde ahí. No me acerque la mugre.'],
    noche: ['Santo y seña. No lo sabe, claro.', 'Después de la retreta hablan los grillos y yo.'], lluvia: ['La pólvora se moja y el sargento se queja. Apure.', 'Hoy no hay ejercicio. Lo decidió el cielo, que tiene más grado.'],
    invierno: ['La tropa tose. Yo firmo pedidos de ponchos que no llegan.', 'Dos centinelas helados y un pedido de leña sin respuesta. Así se defiende una plaza.'], verano: ['Se me insolan los reclutas.', 'La orden es casaca abrochada. La orden la escribió alguien a la sombra.'],
    mojado: ['Eso no es presentarse, es desembarcar.', 'Séquese en la cuadra. Entre ochenta hombres nadie va a notar el olor.', '¿Vino por el río? Conteste pensando.'], herido: ['Al cirujano. Es una orden aunque no sea soldado.', 'Siéntese. He visto hombres saludar con menos sangre que eso y caerse.', '¿Arma blanca? Diga dónde, no con quién.'],
    ajeno: ['Los caballos con marca ajena suelen quedar en mi corral.', 'Esa marca es de un vecino que cena conmigo. Piense rápido.', 'Desmonte y explíquese. En ese orden.'], buena: ['Tengo buenos partes de usted.', 'Lo quise para la compañía. Después pensé que no le deseaba tanto mal.'], mala: ['Tengo partes de usted, y ninguno lo favorece.', 'Mi sargento pidió permiso para conocerlo. Se lo negué, por hoy.'],
  },
};

/** Gente del pueblo con su propia historia, según de dónde viene la familia: lo que cuenta además de lo del oficio. */
export const DE_DONDE: Partial<Record<string, Partial<Record<OficioSitio, string>>>> = {
  guarani: { vecina: 'Mi madre bordaba ornamentos en las Misiones. Yo bordo iniciales, que pagan.', vecino: 'Soy de San Borja. Sé leer y hacer violines, y me ofrecen cavar zanjas.' },
  africano: { vecina: 'Los domingos voy a la sala de mi nación. Ahí me llaman por el otro nombre.', vecino: 'Soy oficial zapatero. El maestro firma las botas que coso.' },
  canario: { vecina: 'De mi isla traje semillas en el dobladillo. Dos prendieron.', vecino: 'Me prometieron tierra al bajar del barco. Sigo bajando, parece.' },
  portugues: { vecina: 'Hablo como en mi casa y me miran de reojo. El dulce lo compran igual.', vecino: 'Crucé la línea por trabajo. La línea después me cruzó a mí.' },
};

/** Lo que se le ve encima a quien llega, de lo más urgente a lo menos. */
export type Vista = { herido: boolean; mojado: boolean; ajeno: boolean; noche: boolean; lluvia: boolean; invierno: boolean; verano: boolean };

/** Las frases que caben ahora, según el trato y lo que se ve. Nunca menos de dos, para poder no repetir. */
export function opcionesDeSaludo(m: Mundo, o: OficioSitio, trato: 'frio' | 'normal' | 'amigo', v: Vista): readonly string[] {
  const q = VOCES[o];
  if (v.herido) return q.herido;
  if (v.mojado) return q.mojado;
  if (trato === 'frio') return q.frio;
  if (v.ajeno) return q.ajeno;
  const base = trato === 'amigo' ? q.amigo : q.dia;
  const extra = [
    v.noche && q.noche, v.lluvia && q.lluvia, v.invierno && q.invierno, v.verano && q.verano,
    m.fama >= 30 && q.buena, m.fama <= -30 && q.mala,
  ].flatMap((l) => l || []);
  // De noche o lloviendo, eso es lo primero que se comenta.
  return v.noche || v.lluvia ? [...extra, ...base.slice(0, 2)] : [...base, ...extra];
}

const ultimos = new WeakMap<Mundo, Map<string, { cuando: number; cual: string }>>();

/** Elige una sin repetir la última que dijo esa persona. En la misma hora vuelve a dar la misma: la charla no cambia sola. */
export function sinRepetir(m: Mundo, quien: string, lista: readonly string[], azar: number): string {
  let mapa = ultimos.get(m);
  if (!mapa) ultimos.set(m, (mapa = new Map()));
  const cuando = Math.floor(m.minuto / 60), antes = mapa.get(quien);
  if (antes && antes.cuando === cuando && lista.includes(antes.cual)) return antes.cual;
  let i = Math.abs(Math.floor(azar)) % lista.length;
  if (lista.length > 1 && lista[i] === antes?.cual) i = (i + 1) % lista.length;
  mapa.set(quien, { cuando, cual: lista[i]! });
  return lista[i]!;
}

/** Las respuestas cortas de todos los días (un no, un cobro, un pase): cada persona arranca por una distinta y no repite la última. */
export function turna(m: Mundo, quien: string, lista: readonly string[]): string {
  const suya = [...quien].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
  return sinRepetir(m, `${quien}:${lista[0]}`, lista, suya + Math.floor(m.minuto / 1440));
}
