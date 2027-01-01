/**
 * Cómo saluda cada oficio, según el trato, la hora, el tiempo y lo que te ve encima. Puro: solo mira.
 * Cada uno habla desde lo suyo: ninguna frase se comparte entre dos.
 */
import type { OficioSitio } from './sitios.ts';
import type { Mundo } from './tipos.ts';

export type Voz = {
  /** De entrada, de día y con buen tiempo. */ dia: readonly [string, string, string];
  /** Cuando ya sos de confianza. {n}: tu nombre. */ amigo: readonly [string, string, string];
  /** Cuando te miran torcido. */ frio: readonly [string, string];
  noche: string; lluvia: string; invierno: string; verano: string;
  mojado: string; herido: string;
  /** Andás en un caballo con marca ajena. */ ajeno: string;
  buena: string; mala: string;
};

export const VOCES: Record<OficioSitio, Voz> = {
  posta: {
    dia: ['¿Muda de caballo o muda de aire?', 'Desensille, que el chasque no viene hasta la tarde.', 'Acá todos llegan apurados. Usted, ¿de qué dispara?'],
    amigo: ['¡{n}! Te guardé el zaino que no muerde. Casi.', 'Llegaste, {n}. Largá el freno y contá chismes.', '{n}, vos pagás en cuentos y yo en mate.'],
    frio: ['El corral está cerrado para usted.', 'Caballo le doy si deja la plata primero.'],
    noche: 'De noche no cambio caballos: no les veo los dientes.', lluvia: 'Con este barro se me deshacen las herraduras. Pase.',
    invierno: 'Helada fea. Los caballos echan humo y yo, quejas.', verano: 'Con esta calor ni el tordillo quiere salir.',
    mojado: 'Chorrea usted como recado al sereno. Al fogón.', herido: 'Así no monta ni en una silla. Siéntese.',
    ajeno: 'Ese caballo pasó por mi posta con otro jinete.', buena: 'El chasque habló bien de usted. Raro, él habla mal de todos.', mala: 'Me llegó su fama antes que usted. Vino a galope.',
  },
  pulpero: {
    dia: ['Arrime a la reja, que no muerde.', '¿Yerba, caña o consejo? El consejo es lo único sin pesar.', 'Buenas. Si viene a mirar, mire con las manos quietas.'],
    amigo: ['¡{n}! Ya le estaba sacando punta al lápiz.', 'Pase, {n}. Hoy la caña tiene menos agua.', '{n}, el banco de la sombra es suyo hasta que venga otro que pague.'],
    frio: ['Contado y de lejos.', 'A usted le atiendo con la reja baja.'],
    noche: 'Ya iba a atrancar. Pida corto.', lluvia: 'Entre antes de que se me moje el mostrador con usted.',
    invierno: 'Con este frío la ginebra se vende sola.', verano: 'La caña está tibia. El agua también, y sale más barata.',
    mojado: 'No se sacuda arriba de la galleta.', herido: 'Me va a manchar la yerba. Tome un trapo, después lo cobro.',
    ajeno: 'Lindo caballo. Si pregunta el dueño, yo vendo yerba.', buena: 'Dicen que usted paga. Estoy por verlo y emocionarme.', mala: 'Me hablaron de usted. Guardé la alhajera.',
  },
  puestero: {
    dia: ['Bájese, que los perros ya lo olieron.', 'Gente. Hace nueve días que hablo con vacas.', 'Arrímese al palenque y diga si vio una colorada mocha.'],
    amigo: ['¡{n}! Quedate a comer, que si no le hablo al perro.', 'Vos, {n}. Poné la caldera, que sabés dónde está.', 'Menos mal, {n}. Las vacas ya no me contestan.'],
    frio: ['El mate está frío y va a seguir así.', 'Pase de largo, que espanta la hacienda.'],
    noche: 'A esta hora pensé que era el tigre.', lluvia: 'Agua para el pasto y reuma para mí.',
    invierno: 'Anoche heló tanto que ordeñé escarcha.', verano: 'El pozo está bajo y las moscas, altas.',
    mojado: 'Cruzaste mal el bañado, ¿no? Se te nota hasta las orejas.', herido: 'Esa lastimadura pide agua hervida y quietud.',
    ajeno: 'Esa marca no es de por acá. Ni vuestra, me parece.', buena: 'Me dicen que diste una mano con el rodeo. Acá hay otro.', mala: 'Conté las ovejas cuando te vi venir.',
  },
  estanciera: {
    dia: ['Buenas. En mi casa se saluda antes de mirar los corrales.', 'Si busca al patrón, la patrona soy yo.', 'Diga. Tengo yerra que mandar y un pan en el horno.'],
    amigo: ['{n}, pase a la sala. La buena, no la de los peones.', 'Qué alegría, {n}. Quédese, que hay mazamorra.', '{n}, necesito una opinión que no sea para agradarme.'],
    frio: ['Los perros están sueltos. Aviso nomás.', 'Su sombra en mi galpón no me hace falta.'],
    noche: 'De noche recibo con la tranca puesta y el trabuco a mano.', lluvia: 'Que llueva. Las cuentas del año dependen de esto.',
    invierno: 'Este frío me mata los terneros flojos.', verano: 'Con la seca cuento los cueros antes que las nubes.',
    mojado: 'No me pise el piso de ladrillo así. Séquese afuera.', herido: 'Siéntese ya. He curado peones peores que usted.',
    ajeno: 'Conozco esa marca. El dueño toma chocolate conmigo.', buena: 'Mis peones hablan de usted sin insultar. Es mucho.', mala: 'Lo que se cuenta de usted queda del otro lado de la tranquera.',
  },
  cacique: {
    dia: ['Este es nuestro campo. Decí a qué venís.', 'Te vimos desde la loma hace rato. Hablá.', 'Sentate si venís a escuchar. Si venís a contar cabezas, no.'],
    amigo: ['{n}. Volviste y no trajiste soldados. Bien.', 'Hay lugar junto al fuego, {n}. Los gurises preguntaban por vos.', '{n}, vos sabés callarte. Por eso entrás.'],
    frio: ['Tu palabra acá pesa poco.', 'Decí lo tuyo desde donde estás.'],
    noche: 'De noche llega el amigo o el que se perdió. A ver cuál sos.', lluvia: 'La lluvia borra rastros. Por eso hoy dormimos tranquilos.',
    invierno: 'El frío baja y los cueros no alcanzan para todos.', verano: 'El agua se achica. Tus vacas toman donde tomábamos.',
    mojado: 'El río te quiso probar. Arrimate al fuego.', herido: 'Sangrás. Primero eso, la charla espera.',
    ajeno: 'Ese caballo tiene hierro de cristiano. Que no te siga hasta acá.', buena: 'Los que vienen del sur hablan bien de vos.', mala: 'Lo que hiciste se sabe. Nosotros también tenemos chasques.',
  },
  baqueana: {
    dia: ['Por las botas, venís del camino largo.', 'El que no pregunta por el paso, lo aprende tragando agua.', 'Hablá, que el viento está por cambiar.'],
    amigo: ['{n}, te enseño un atajo si no se lo contás a los hombres.', 'Llegaste entero, {n}. Algo aprendiste de mí.', '¡{n}! Vení, que encontré agua donde decían que no había.'],
    frio: ['A vos te marco el camino más largo.', 'Seguí tu olfato. Yo no te presto el mío.'],
    noche: 'De noche el campo miente. Yo no salgo, y mirá que lo conozco.', lluvia: 'Escuchá las ranas: hoy el arroyo sube.',
    invierno: 'Con cerrazón, ni yo pongo la mano en el fuego por el norte.', verano: 'Seguí a las palomas al atardecer: van al agua.',
    mojado: 'Pasaste por lo hondo. El vado estaba veinte pasos más arriba.', herido: 'Dejás un rastro que lo sigue un ciego. Atate eso.',
    ajeno: 'Ese flete no conoce tus piernas. Ni vos su querencia.', buena: 'Dicen que no abandonás a nadie en el monte. Eso vale.', mala: 'Yo guío gente. Lo que cuentan de vos, no sé si es gente.',
  },
  cura: {
    dia: ['La paz sea con usted. Y la limpieza de botas, también.', '¿Viene a confesarse o se le perdió el caballo?', 'Pase, hijo. Dios atiende siempre; yo, hasta la siesta.'],
    amigo: ['{n}, la campana necesita soga y usted tiene brazos.', 'Bendito sea, {n}. Hay chocolate, no lo divulgue.', '{n}, hoy no le pregunto cuándo fue a misa.'],
    frio: ['Rezo por usted. De lejos.', 'La puerta de la iglesia está abierta. La mía, no.'],
    noche: 'A estas horas solo me llaman para los moribundos. ¿Lo es usted?', lluvia: 'Pedimos agua en novena. Nos escucharon de más.',
    invierno: 'La sacristía es una heladera de santos.', verano: 'Con este calor acorto el sermón. Alabado sea.',
    mojado: 'Con un bautismo alcanza, criatura. Séquese.', herido: 'El alma después. Primero veamos esa herida.',
    ajeno: 'Hay un mandamiento sobre lo ajeno, y tiene cuatro patas.', buena: 'Me han hablado de sus obras. Siga, que falta.', mala: 'Lo que oigo de usted no cabe en un confesionario chico.',
  },
  soldado: {
    dia: ['Circule, paisano.', 'Buen día. Sin novedad, y que siga así.', 'Diga. Rápido, que estoy de plantón.'],
    amigo: ['{n}. Si tenés tabaco, no te vi.', 'Otra vez vos, {n}. Menos mal, ya me dormía parado.', '{n}, contame algo de afuera, que acá es todo pared.'],
    frio: ['Las manos donde las vea.', 'Un paso más y te anoto.'],
    noche: 'A estas horas, o sereno o sospechoso. De sereno no tenés nada.', lluvia: 'Con esta agua y yo de guardia. Hablá rápido.',
    invierno: 'No siento los pies desde la diana.', verano: 'Con casaca de paño y este sol, me quiero desertar a la sombra.',
    mojado: 'Venís nadando. Eso por el río no se declara.', herido: '¿Quién te hizo eso? No me digas, que tengo que escribirlo.',
    ajeno: 'Esa marca la tengo que mirar. O no, según apure mi relevo.', buena: 'El sargento te nombró sin escupir.', mala: 'Tu cara figura en los cuentos del cuartel.',
  },
  vecina: {
    dia: ['Buenas. Pase si no trae perro.', 'Estoy amasando. Hable, que la masa no escucha.', '¿Busca a alguien o viene a oler el pan?'],
    amigo: ['¡{n}! Sentate, que te cuento lo de la de enfrente.', '{n}, probá este pastel y mentime que está rico.', 'Justo vos, {n}. Alcanzame esa tinaja.'],
    frio: ['Tengo la ropa tendida y el ojo puesto.', 'En esta puerta no se le da ni agua.'],
    noche: 'A esta hora golpean los borrachos y las parteras.', lluvia: 'Entre, y de paso me pone un tarro bajo la gotera.',
    invierno: 'Con este frío los gurises no salen de abajo del cuero.', verano: 'Se me cortó la leche y se me cortó la paciencia.',
    mojado: '¡Mire cómo me deja la entrada! Sáquese el poncho.', herido: 'Ay, criatura. Venga que le pongo telaraña y un trapo limpio.',
    ajeno: 'Ese caballo lo lloraba una comadre mía el domingo.', buena: 'En el aljibe dicen que usted es gente.', mala: 'Lo suyo se comentó en el aljibe. Dos baldes duró.',
  },
  vecino: {
    dia: ['Buenas. Si hay changa, soy yo.', '¿Anda bien? Yo ando, que ya es algo.', 'Arrime. Estoy descansando de buscar trabajo.'],
    amigo: ['{n}, hermano, ¿jugamos unos porotos?', '¡{n}! Prestame el oído, que plata no te pido. Todavía.', 'Vos sí que caés a tiempo, {n}: hay asado ajeno.'],
    frio: ['No tengo nada que hablar con usted.', 'Siga, que me compromete.'],
    noche: 'Yo vuelvo del juego. No le diga a mi mujer.', lluvia: 'Con agua no hay jornal. Linda manera de empobrecer.',
    invierno: 'Tengo un solo poncho y lo usamos por turnos.', verano: 'Transpiro sin trabajar: es un don.',
    mojado: '¿Se cayó o lo tiraron?', herido: 'Lindo tajo. ¿Fue por polleras o por naipes?',
    ajeno: 'Si ese pingo es suyo, yo soy virrey.', buena: 'Me dijeron que usted convida. Acá estoy.', mala: 'Me aconsejaron no darle la espalda.',
  },
  herrero: {
    dia: ['Hable fuerte, que el yunque me dejó sordo.', 'No toque nada que esté gris: quema igual.', 'Buenas. ¿Qué se le rompió?'],
    amigo: ['¡{n}! Sopleme el fuelle y le cuento.', '{n}, le afilo el facón gratis si no pregunta a quién más.', 'Pasá, {n}. Acá frío no vas a tener.'],
    frio: ['Para usted el hierro está carísimo.', 'No arreglo lo que después me apunta.'],
    noche: 'Apagué la fragua. Lo roto duerme hasta mañana.', lluvia: 'El carbón mojado me pone de un genio bárbaro.',
    invierno: 'En invierno tengo amigos que ni conozco. Vienen al calor.', verano: 'Fragua y enero juntos: el infierno me queda chico.',
    mojado: 'Arrímese a la fragua, pero gírese como asado.', herido: 'Eso no se cauteriza acá, por más que me lo pidan.',
    ajeno: 'Esas herraduras las clavé yo, y no para usted.', buena: 'Dicen que usted no regatea. Lo voy a abrazar.', mala: 'Cuando se habla de usted, cuento los cuchillos.',
  },
  alcalde: {
    dia: ['Buen día tenga. Sea breve, que la ley almuerza.', 'El Cabildo escucha. Yo, a ratos.', '¿Tiene pleito o viene de visita? Cobro distinto.'],
    amigo: ['Don {n}, qué honor sin expediente.', '{n}, pase. Hoy firmo todo lo que no leo.', 'Estimado {n}, siéntese lejos del tintero.'],
    frio: ['Su nombre me produce acidez.', 'Pida audiencia. Para el año que viene.'],
    noche: 'La vara de la justicia ya está guardada.', lluvia: 'Con lluvia no se delibera: se gotea.',
    invierno: 'El brasero del Cabildo lo tiene el síndico. Otro pleito.', verano: 'Se suspende la sesión por sudor.',
    mojado: 'No se comparece chorreando.', herido: 'Si es por riña, no lo vi. Si es otra cosa, vaya al cirujano.',
    ajeno: 'Esa cabalgadura tiene denuncia o la va a tener.', buena: 'Vecinos respetables lo recomiendan. Los dos.', mala: 'Tengo un papel con su fama. Son dos fojas.',
  },
  escribano: {
    dia: ['Doy fe de que lo veo.', 'Buenas. El papel sellado se paga aunque tiemble la mano.', 'Dicte despacio: la tinta es cara y yo, lento.'],
    amigo: ['{n}, para usted la coma va de regalo.', 'Pase, {n}. Le leo lo que firma, cosa rara.', '{n}, qué gusto. Un cliente que vuelve sin pleito.'],
    frio: ['No doy fe de nada suyo.', 'Mi pluma está indispuesta para usted.'],
    noche: 'A la luz del candil no respondo por las cifras.', lluvia: 'No saque papeles con esta humedad, por Dios.',
    invierno: 'Se me hiela la tinta y el carácter.', verano: 'Se me pegan los folios a los dedos.',
    mojado: 'A un metro del archivo, se lo ruego.', herido: 'No sangre sobre la escritura: la invalida.',
    ajeno: 'Boleto de ese animal no redacté. Le consta a quien pregunte.', buena: 'Su firma vale. Mire que eso no se dice de cualquiera.', mala: 'Lo suyo lo asentaría con letra chica.',
  },
  letrado: {
    dia: ['Muy buenos días. La consulta empieza en el saludo.', 'Siéntese. Antes de contarme, piense si conviene.', 'Servidor. ¿Lo demandan o quiere demandar?'],
    amigo: ['{n}, mi pleitista favorito.', 'A usted, {n}, le cito las leyes en castellano.', '{n}, entre. Le debo un consejo y no le cobro la silla.'],
    frio: ['Mis honorarios para usted son otros.', 'Hay causas que no tomo. La suya, por ejemplo.'],
    noche: 'De noche no hay jurisprudencia.', lluvia: 'Día de lluvia, día de expedientes. Y de goteras.',
    invierno: 'Con este frío hasta las Leyes de Indias tiritan.', verano: 'La toga en enero debería ser delito.',
    mojado: 'Su estado es notorio y no necesita testigos. Séquese.', herido: 'Lesiones visibles. ¿Hubo testigos? Primero, un médico.',
    ajeno: 'Sobre ese caballo le aconsejo no decir «mío».', buena: 'Goza usted de buena reputación, que es renta.', mala: 'Lo defiendo, claro. Por adelantado.',
  },
  barraquero: {
    dia: ['¿Trae cueros o trae cuentos?', 'Pase entre las pilas. El olor es gratis.', 'Buenas. Muestre el género del lado de la marca.'],
    amigo: ['{n}, por usted miro la marca con un ojo.', '¡{n}! Llegó barco de Cádiz: hoy soy generoso.', 'Venga, {n}, que la balanza lo extrañaba.'],
    frio: ['Sus cueros apestan más que los otros.', 'No compro lo que después reclama un vecino armado.'],
    noche: 'De noche no se pesa: las polillas suman.', lluvia: 'Cuero mojado lo pago como trapo.',
    invierno: 'Buen tiempo para cueros. Malo para huesos.', verano: 'Con este calor las moscas me hacen competencia.',
    mojado: 'Usted también necesita estaqueada.', herido: 'El cuero sano se paga mejor, y el suyo está abierto.',
    ajeno: 'Animal con marca ajena: hoy cuero, mañana pleito.', buena: 'Me dicen que trae cueros sin agujeros. Lo quiero.', mala: 'A usted le cuento los cueros dos veces.',
  },
  patrona: {
    dia: ['Límpiese los pies. Después, los buenos días.', '¿Cuarto o chisme? El chisme no tiene tranca.', 'Diga. Tengo una olla y tres inquilinos hirviendo.'],
    amigo: ['{n}, le guardé caldo. No pregunte de qué.', 'Llegó mi único inquilino decente, {n}.', '{n}, siéntese y no mire la cuenta, que no la traje.'],
    frio: ['A usted no le fío ni el felpudo.', 'Cuarto no hay. Para usted, menos.'],
    noche: 'Después del toque no entran visitas. Ni primas.', lluvia: 'El techo aguanta. El del fondo, reza.',
    invierno: 'Frazada se cobra aparte.', verano: 'Los que duermen en la azotea pagan lo mismo.',
    mojado: 'Así no sube la escalera, que la encerré.', herido: 'No me ensucie las sábanas. Venga a la cocina.',
    ajeno: 'Ese animal no me lo ate a la puerta, que preguntan.', buena: 'Dicen que paga en fecha. Casi lloro.', mala: 'Me contaron cosas. Pago adelantado, dos meses.',
  },
  capataz: {
    dia: ['Si estorba, que sea cargando.', 'Buenas. Cuidado, que baja un fardo.', 'Hable caminando. El barco no espera.'],
    amigo: ['{n}, tenés espalda y palabra. Hay lugar en la cuadrilla.', '¡{n}! Sentate en ese barril, que te lo ganaste.', '{n}, a vos te pago el mismo día.'],
    frio: ['Mi gente no trabaja al lado suyo.', 'Corra, que ocupa el muelle.'],
    noche: 'Se descarga con la marea, aunque sea de noche. Yo me acuerdo de peores.', lluvia: 'Tapen la yerba primero. Nosotros aguantamos.',
    invierno: 'El pampero corta las manos en la soga.', verano: 'Al mediodía paro la cuadrilla. A mí nadie me paraba.',
    mojado: '¿Se cayó del muelle? No es el primero.', herido: 'Así no carga. No quiero un hombre roto por un real.',
    ajeno: 'Ese caballo no entra en mi cuenta. Ni en la suya.', buena: 'Los muchachos dicen que usted saluda a todos igual. Anotado.', mala: 'Sé cómo tratan algunos. Usted, dicen, es de esos.',
  },
  aguatero: {
    dia: ['¡Agua del pozo! Bueno, casi toda.', 'Buenas. El buey tiene sed y yo, también.', 'Pregunte andando, que la pipa se calienta.'],
    amigo: ['{n}, tomá un jarro, del de arriba.', '¡{n}! Ayudame con la rueda y te cuento quién no se lava.', '{n}, a vos te cobro con una sonrisa y medio real menos.'],
    frio: ['Para usted el agua viene salada.', 'Tome del río, que hay de sobra.'],
    noche: 'Ya desuncí. El agua duerme en la pipa.', lluvia: 'Hoy el cielo me hace la competencia gratis.',
    invierno: 'Rompo hielo para cargar. Los dedos no son míos.', verano: 'Hoy el agua vale oro y yo la cobro en cobre.',
    mojado: 'Ya viene usted servido.', herido: 'Lávese eso con agua de la buena. Esta no la cobro.',
    ajeno: 'Conozco cada caballo de la calle. Ese no vive con usted.', buena: 'En las cocinas lo nombran bien.', mala: 'Las cocineras dicen que con usted, ni un jarro.',
  },
  lavandera: {
    dia: ['Cuidado con lo tendido.', 'Hable mientras friego, que la mancha no espera.', 'Buenas. Por el cuello de la camisa, usted viene de lejos.'],
    amigo: ['{n}, deme esa camisa, que da lástima.', '¡{n}! Sentate en la piedra seca, que la guardo para vos.', 'A vos sí te cuento, {n}. Las otras no saben guardar.'],
    frio: ['Su ropa no la toco.', 'Mis penas no son para sus orejas.'],
    noche: 'Lavé hasta que no vi la espuma. Hable bajo.', lluvia: 'Hoy no seca nada y no cobra nadie.',
    invierno: 'El río en junio muerde las manos.', verano: 'El sol seca rápido y me cocina despacio.',
    mojado: 'Se lavó con todo puesto. Así no se hace.', herido: 'La sangre sale con agua fría. La suya, primero parémosla.',
    ajeno: 'Esa jerga la lavé yo, para otro señor.', buena: 'Entre las lavanderas se dice que usted es derecho. Y sabemos todo.', mala: 'Yo lavo manchas. Las suyas no salen.',
  },
  marinero: {
    dia: ['Oi, amigo. ¿Tabaco? Tabaco good.', 'Buenos días. Yo aprende. ¿Bien dicho?', '¿Puerto? ¿Taberna? Yo perdido, otra vez.'],
    amigo: ['¡{n}! My friend. Hoy yo paga, mañana barco.', '{n}, you enseña palabra nueva. No mala, mi capitán oyó.', 'Ah, {n}. Carta de mi madre. Yo lee, tú escucha.'],
    frio: ['No. Usted problema.', 'Go, go. Capitán mira.'],
    noche: 'Noche. Barco lejos, cama no hay.', lluvia: 'Poca agua. En Cabo de Hornos, eso sí agua.',
    invierno: 'Frío chico. En mi pueblo, mar duro.', verano: 'Calor. Yo quiero mi niebla.',
    mojado: 'Hombre al agua, ha. Yo tira cabo tarde.', herido: 'Sangre. Ron afuera y ron adentro.',
    ajeno: 'Yo no sabe de caballos. Ese cara de otro dueño.', buena: 'En taberna dicen: buen hombre.', mala: 'En taberna dicen: cuidado bolsillo.',
  },
  comica: {
    dia: ['¡Un admirador! O un cobrador. Sonría, así adivino.', 'Buenas. Estoy ensayando un desmayo, sosténgame la silla.', 'Pase, que hoy soy reina hasta las seis.'],
    amigo: ['¡{n}! Mi público entero en una sola persona.', '{n}, escuchame el parlamento y llorá en la coma.', 'Ay, {n}, qué bien: alguien a quien contarle que estuve divina.'],
    frio: ['Para usted, telón.', 'Los silbidos, desde la vereda.'],
    noche: 'Acabo la función y me queda el colorete puesto.', lluvia: 'Con lluvia no viene nadie, y yo con el vestido de cola.',
    invierno: 'Declamo echando vapor. Parece brujería.', verano: 'Se me derrite la reina entera.',
    mojado: 'Qué entrada tan dramática. Ahora séquese.', herido: '¿Es pintura? No es pintura. Siéntese, que me impresiono de veras.',
    ajeno: 'En las comedias, el que llega en caballo prestado termina mal.', buena: 'De usted se habla como de un galán. De segundo galán.', mala: 'Su fama daría para tres actos.',
  },
  tendera: {
    dia: ['Pase, pase. Tocar se cobra poco.', 'Con esa chaqueta precisa verme.', 'Buenas. Llegó percal, y se va volando.'],
    amigo: ['{n}, le aparté un pañuelo que le hace la cara.', 'Venga, {n}, que a usted no le mido con la vara corta.', '{n}, dígame quién estrenó en misa y se lo perdono todo.'],
    frio: ['No se apoye en el mostrador.', 'Para usted no queda talle.'],
    noche: 'Estoy cerrando el postigo. Un botón y se va.', lluvia: 'El paño inglés encoge. Cierre la puerta.',
    invierno: 'Bayeta gruesa, que este año el frío no perdona.', verano: 'Lienzo fresco. El que suda en lana es porque quiere.',
    mojado: '¡Lejos de las sedas!', herido: 'Vendas tengo, a dos reales la vara. La primera va de fiado.',
    ajeno: 'Ese recado no combina con su bolsillo.', buena: 'Las señoras preguntan quién es usted. Bien preguntado.', mala: 'Las señoras cruzan la calle cuando usted pasa.',
  },
  farolero: {
    dia: ['De día limpio vidrios. De noche, reputaciones.', 'Buenas. Téngame la escalera un momento.', 'Yo no vi nada. Duermo de día. Casi.'],
    amigo: ['{n}, te cuento quién salió anoche sin capa.', '¡{n}! Hoy tu farol prende primero.', 'Con vos, {n}, no hago que no oigo.'],
    frio: ['Su cuadra queda a oscuras.', 'Lo tengo visto. De noche, y más de una vez.'],
    noche: 'Quieto, que si me apaga la mecha la prendo con usted.', lluvia: 'Con agua el sebo chisporrotea y me insulta.',
    invierno: 'Anochece temprano y pagan lo mismo.', verano: 'Los bichos se meten todos adentro del vidrio.',
    mojado: 'Gotea usted sobre mis mechas.', herido: 'Arrímese a la luz, a ver qué tan feo es.',
    ajeno: 'Ese caballo dormía anoche en otro zaguán.', buena: 'Los serenos dicen que usted vuelve derecho a casa.', mala: 'Los serenos se codean cuando pasa.',
  },
  oficial: {
    dia: ['Preséntese.', 'Buenas. Nombre, procedencia y apuro.', 'Descanse. Era una costumbre, no una orden.'],
    amigo: ['{n}. Con usted me saco el corbatín.', 'Adelante, {n}. Hay mate, y no es reglamentario.', '{n}, si todos fueran como usted yo dormiría.'],
    frio: ['Usted está en mi lista corta.', 'Hable desde ahí. No me acerque la mugre.'],
    noche: 'Santo y seña. No lo sabe, claro.', lluvia: 'La pólvora se moja y el sargento se queja. Apure.',
    invierno: 'La tropa tose. Yo firmo pedidos de ponchos que no llegan.', verano: 'Se me insolan los reclutas.',
    mojado: 'Eso no es presentarse, es desembarcar.', herido: 'Al cirujano. Es una orden aunque no sea soldado.',
    ajeno: 'Los caballos con marca ajena suelen quedar en mi corral.', buena: 'Tengo buenos partes de usted.', mala: 'Tengo partes de usted, y ninguno lo favorece.',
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

/** Las frases que caben ahora, según el trato y lo que se ve. Nunca menos de tres, para poder no repetir. */
export function opcionesDeSaludo(m: Mundo, o: OficioSitio, trato: 'frio' | 'normal' | 'amigo', v: Vista): readonly string[] {
  const q = VOCES[o];
  if (v.herido) return [q.herido];
  if (v.mojado) return [q.mojado];
  if (trato === 'frio') return q.frio;
  if (v.ajeno) return [q.ajeno];
  const base = trato === 'amigo' ? q.amigo : q.dia;
  const extra = [
    v.noche ? q.noche : '', v.lluvia ? q.lluvia : '', v.invierno ? q.invierno : '', v.verano ? q.verano : '',
    m.fama >= 30 ? q.buena : '', m.fama <= -30 ? q.mala : '',
  ].filter(Boolean);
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
