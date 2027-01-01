# Plan de mejoras: menús, charla, inventario, mapa y casas

Sale de la revisión del 1 de enero de 2027 y de lo que pidió Santiago. Cada pieza va en su rama, la hace un subagente y la revisa Opus antes de unirla a `main`. Cómo se publica está al final.

## Qué se encontró

- **No hay pausa.** Escape saca del juego y lleva a la portada. No hay ajustes ni ayuda.
- **Hablar con la gente es un formulario.** El cuadro es el mismo que el de comprar o fabricar. El pulpero, los charrúas y la partida salen sin cara. El texto aparece de golpe y las preguntas son una lista larga.
- **La bolsa es fija y hace de menú general.** No se acomoda nada, y abajo lleva hasta ocho botones que van a otras pantallas.
- **El caballo ya carga** (40 kilos, 8 bultos, con recado), pero se ve como una lista y cuesta descubrirlo.
- **Al rancho y a las casas del pago se entra. A las de la ciudad, los pueblos y las estancias, no.**
- **El perro** sigue, avisa y come. No tiene cariño ni aprende nada.
- **El mapa** marca un rumbo, pero no tiene leyenda ni marcas propias.
- **Los botones** no cambian al apretarlos.
- **Al empezar no se enseña nada**, salvo alguna tecla suelta.
- **La lluvia** son gotas sueltas pegadas a la pantalla: no siguen al suelo, y salpican igual sobre un techo que en el aire. Nada se moja.
- **No hay pájaros ni pesca.** Se cazan ñandú, venado, mulita, tatú, peludo, chancho y oveja.
- **El aire** se acababa en diez segundos. Ya dura 22.

Referencias que se pudieron abrir: [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/basic/) (empezar sin pasar por menús, botones táctiles grandes y separados, nada solo por color, enseñar jugando), [Apple, controles de juego](https://developer.apple.com/design/human-interface-guidelines/game-controls.md) (44 puntos para lo frecuente, el botón apretado se tiene que notar), [Don't Starve Together](https://dontstarve.wiki.gg/wiki/Crafting/DST) (fabricar con filtros) y un [análisis de Stardew Valley](https://contra.com/p/gYOs2F7M-stardew-valley-user-experience-redesign) (el inventario se enseña tarde). Lo de Stardew con pestañas, Hades con retratos y Undertale con voz por personaje es conocido, pero **[a verificar]**: sus páginas no abrieron.

## Reglas para todas las piezas

- Cumplir `CLAUDE.md`: reglas en `src/sim/` sin Phaser y con pruebas, colores de `paleta.ts`, posiciones enteras, todo también con el dedo.
- Tocar solo los archivos de la pieza. Si hace falta otro, avisarlo en la entrega.
- Las partidas guardadas de hoy tienen que abrir. Lo nuevo que se guarde se valida entero.
- Mirar cada pantalla en compu (1280×720), teléfono parado (412×915) y acostado (800×360).
- Entregar con tipos, pruebas y build en verde, y un commit en la rama. Sin subir nada.

## Tandas

Dos piezas a la vez como mucho. Una tanda empieza cuando la anterior está unida a `main` y probada entera.

### Tanda 1

**1A. Inicio, pausa y ajustes** · rama `mejora/pausa` · `Inicio.ts`, `Campo.ts` (solo la salida al menú), `entrada.ts` y archivos nuevos `Pausa.ts`, `plataforma/ajustes.ts`

- Escape, o un botón chico en el teléfono, abre la pausa encima del juego: Seguir, Ajustes, Cómo se juega, Guardar una copia, Salir a la portada. El tiempo se detiene.
- Ajustes, guardados aparte y validados: velocidad del texto, tamaño de la interfaz en escalones enteros, avisos cortos o largos, y mostrar u ocultar ayudas.
- Accesibilidad, en los mismos ajustes: letra más grande, más contraste, palanca y botones del lado izquierdo o derecho y de dos tamaños, mantener apretado o tocar una vez, y menos movimiento y destellos. En la compu, cambiar las teclas. Ya lo probó Santiago en un teléfono de verdad: anda bien, pero le falta esto.
- Portada: Continuar primero, con quién sos, la fecha y el lugar. Empezar de nuevo pide confirmación. De fondo, el campo con vida (pasto, un animal, la luz de la hora) en lugar del suelo quieto.
- Listo cuando se entra, se pausa, se ajusta y se sale sin perder nada, con teclado, mouse y dedo.

**1B. Mochila y alforjas, las reglas** · rama `mejora/bolsa-reglas` · `bolsa.ts`, `caballos.ts`, `cosas.ts`, `guardado.ts`, `tipos.ts`, `numeros.ts` y sus pruebas

- Mover un bulto de lugar, partir una pila, juntar dos iguales y ordenar. El lugar de cada cosa se guarda.
- Maleta de cuero (la mochila de la época): se encuentra, se compra o se fabrica, y suma lugares. Alforjas para el caballo: se encuentran en casas o se compran, se le ponen al caballo y suman lugares y kilos. Con la maleta o las alforjas llenas no se pueden sacar. Nombres y uso en la época **[a verificar]** antes de escribirlos.
- Listo cuando hay pruebas de cada movimiento, de no duplicar ni perder cosas, y de abrir una partida vieja.

### Tanda 2: que se vea mejor

Santiago pidió poner acá el énfasis, aunque cueste más. Las muestras se miran ampliadas y al lado de lo de antes; lo que no mejore claramente se rehace.

**2A. Lluvia, clima y luz** · rama `mejora/clima` · `Ambiente.ts`, `tools/arte/extras.ts` y un `Lluvia.ts` nuevo

- Lluvia en capas, inclinada según el viento: cortinas finas atrás y gotas largas adelante. Va con el mundo, no con la pantalla.
- Las gotas pegan donde corresponde: aros en el agua, salpicaduras en piedra y barro, goteo en los aleros, nada adentro de una casa.
- El suelo se oscurece y se forman charcos que reflejan el cielo, y se secan de a poco. La gente se tapa o corre a un techo.
- Antes llega el viento y la sombra de las nubes; la tormenta trae relámpagos que iluminan la escena. También neblina de mañana, helada y sol de tarde, con colores propios por estación y hora.
- Respeta «menos movimiento» de los ajustes y no baja la velocidad en el teléfono.
- Listo cuando se comparan antes y después en campo, ciudad, agua y adentro, de día y de noche, y la diferencia es clara.

**2B. El campo con vida** · rama `mejora/campo-vivo` · `Paisaje.ts`, `tools/arte/iso/campo.ts`, `tools/arte/etapa9-campo.ts`, `src/arte/` (suelo)

- Pasto que se mueve con el viento, orillas y sombras más trabajadas, más variedad de árboles y yuyos según la zona, humo, polvo al galopar y hojas en otoño.
- Transiciones suaves entre pastos, tierra y agua. Casas con desgaste y detalles que no se repiten.
- Listo con seis lugares fotografiados antes y después, todos mejores, y la misma velocidad de juego.

**2C. Sonidos** · rama `mejora/sonido` · `plataforma/sonido.ts` nuevo, `ajustes.ts`, `Pausa.ts` y los avisos en las escenas. Después de 1A, 2A y 2B

- Hechos por código con el audio del navegador: sin archivos de terceros, sin dependencias y sin costo.
- Ambiente según lugar, hora y clima: viento, grillos, arroyo, olas, lluvia sobre pasto o techo, truenos, ciudad. Cosas: pasos según el suelo, cascos, fuego, hacha, agua, golpes, naipes, monedas y botones. Más bajos cuanto más lejos.
- En los ajustes se prende y se apaga, con volumen general, de ambiente y de efectos. Arranca con el primer toque, como pide el navegador, y se calla al pausar o al cambiar de pestaña.
- Nunca es la única señal de algo: lo que se oye también se ve.
- Cada pieza que venga después suma los suyos: voces al hablar, aves, pesca y carretas.
- Listo cuando se oye bien y parejo en compu y teléfono, el apagado queda guardado, no hay zumbidos ni cortes y hay pruebas de qué suena cuándo.

### Tanda 3

**3A. Hablar con la gente** · rama `mejora/charla` · `Ventana.ts`, `ventana-medidas.ts`, `retrato.ts`, `paneles.ts` (charla) y un `Charla.ts` nuevo

- Cuadro propio abajo, con el mundo a la vista y la cámara acomodada para ver a los dos. Nada de tapar la pantalla.
- Retrato grande de todos, hecho con el modelo que ya existe, con tres o cuatro gestos: tranquilo, contento, enojado y apenado, según el trato.
- El texto aparece de a poco. Un toque lo completa y otro sigue. La velocidad sale de los ajustes.
- Hasta cuatro respuestas a la vez, con lo nuevo arriba. Lo ya preguntado queda al final.
- Un saludo corto al pasar sale en un globo, sin abrir nada.
- Tratar, regalar y trabajar se ven separados de conversar.
- Listo cuando se ve bien con el pulpero, un charrúa, una partida, un seguidor y un hijo, en las tres pantallas.

**3B. Barras, monedas y deuda** · rama `mejora/hud` · `Hud.ts`, `tools/arte/extras.ts`

- Barras con más cuerpo y marco, que avisan con forma y latido cuando están bajas, no solo con color. Las que están llenas se achican.
- La plata con dibujo de monedas y la deuda al lado, con signo propio y a quién se le debe. Lo que entra o sale se ve subir o bajar.
- Listo cuando se entiende en una foto, sin leyenda, en las tres pantallas.

### Tanda 4

**4A. Pantalla de la bolsa** · rama `mejora/bolsa` · `ventana-ficha.ts`, `paneles.ts` (bolsa), `Ventana.ts`, `ventana-medidas.ts`

- Más grande, con casilleros amplios y agrupada en pestañas: Bolsa, Fabricar, Construir, Ropa, Saberes, Los tuyos y Almanaque. Se cambia con una tecla o con el dedo.
- Las cosas se arrastran con el mouse o el dedo; con el teclado se levantan y se sueltan. Al lado del caballo, del arcón o de una pila se ven los dos lados y se pasa de uno a otro.
- El caballo muestra su dibujo con el recado y las alforjas puestas.
- Listo cuando todo se puede hacer con teclado, mouse y dedo, y no se pierde nada al soltar afuera.

**4B. Mapa** · rama `mejora/mapa` · `Mapa.ts`, `carta.ts`

- Marcas propias con dibujo para elegir, leyenda que se abre y se cierra, filtro de postas, estancias y pueblos, y centrar en uno mismo. Lo recorrido se distingue mejor de lo que falta.
- Listo cuando se pone, se ve y se borra una marca con cada forma de jugar, y queda guardada.

### Tanda 5

**5A. Entrar a las casas** · rama `mejora/casas` · `mapa.ts`, `sitios.ts`, `casas.ts`, `ciudad*.ts`, `Paisaje.ts`, `tools/arte/iso/`

- Es la más grande, así que va por pasos, y cada uno se puede jugar: primero las pulperías y las estancias; después, en los pueblos, la capilla y la posta; al final, en Montevideo, las casas que ya tienen uso.
- Una casa por dentro se arma con piezas que se repiten (cama, fogón, mesa, arcón, santo), según quién vive. De noche se cierra con tranca, y al que entra sin permiso lo echan o lo denuncian, con las reglas de robo que ya hay.
- Las que no se abren lo dicen al arrimarse: cerrada, de quién es, o que nadie contesta.
- Listo el primer paso cuando se entra y se sale de todas las pulperías y estancias, sin quedar trabado y sin que baje la velocidad del juego.

**5B. El perro amigo** · rama `mejora/perro` · `perro.ts`, `Vida.ts` y su panel

- Cariño que sube al darle de comer, acariciarlo y andar juntos. Con cariño aprende: buscar, cuidar el rancho, arrear y rastrear.
- Viejo, lastimado o perdido, se nota y se lo puede ayudar. Hay más de un perro posible, con pelo distinto.
- Listo cuando cada habilidad sirve para algo y tiene prueba.

### Tanda 6

**6A. Los primeros pasos** · rama `mejora/tutorial` · archivos nuevos y los avisos de `Campo.ts`

- Un vecino del pago acompaña el primer día: moverse, juntar, comer y tomar, el fuego, la bolsa, el caballo y el mapa. Enseña cuando hace falta, no todo junto.
- Se puede saltear al empezar y volver a ver desde la pausa. No tranca a nadie: el que se va, se va.
- Listo cuando alguien que nunca jugó llega a dormir la primera noche siguiendo solo lo que ve.

**6B. Botones y textos** · rama `mejora/textos` · `Ventana.ts` (botones), `charla.ts` y paneles

- Botón normal, elegido, apretado y apagado, todos distintos. Apretado baja un píxel.
- «Chau» cierra una charla, «Volver» vuelve a un menú y «Cerrar» cierra.
- Revisar en su contexto, sin darlo por cierto: «Podés pedir de revisarla», la frase repetida «no se supo más» en ocho personas, «A lo de Sabina, despacio» en casi todos los saludos de veneno, «Lo demás, buscalo», «Así no se arma la mesa» sin decir cuántos faltan, y «Para salir: la bolsa, y ahí Menú».
- El pulpero habla de los africanos solo como carga y trabajo (`charla.ts`, cerca de la línea 345). Darles intereses propios, acá y donde se repita.

### Tanda 7

**7A. Carretas en el camino** · rama `mejora/carretas` · `cruces.ts`, un `carretas.ts` nuevo con sus pruebas, su panel y el modelo en `tools/arte/iso/`

- Carretas con bueyes que andan de verdad por los caminos entre pueblos, postas y estancias, con carretero, a veces escolta, y carga según de dónde vienen: cueros, yerba, géneros, caña, sal. Hoy el tropero aparece en el campo, pero sin carreta.
- Se puede saludar, comerciar, pedir que te lleven, conchabarse de escolta o asaltarla.
- El asalto: cortarle el paso, amenazar o pelear. El carretero se entrega, escapa o se defiende según cuántos son, las armas y tu fama. Lo que llevás pesa: hace falta caballo con alforjas, o llevarse la carreta entera, que va despacio y se reconoce.
- Trae consecuencias: te buscan, sale una partida, se corre la voz y los precios de la zona suben. Si no quedó testigo, tarda más en saberse.
- Listo cuando se ve andar, se puede comerciar y asaltar con teclado, mouse y dedo, y cada final tiene prueba.

**7B. Que tu gente te ayude a robar** · rama `mejora/cuadrilla` · `seguidores.ts`, `charla-seguidores.ts`, `casas.ts` y su panel. Después de 7A y 5A

- No hace falta inteligencia artificial de afuera, que se paga por uso, pide internet y una cuenta. Los seguidores ya deciden solos con reglas; se les suman papeles: vigilar, cortar el paso, cargar, tener los caballos y pelear.
- Cada uno acepta o no según cómo es, cuánto te quiere y a quién se le roba. Alguno se niega, otro se asusta y se va, otro te vende. Después piden su parte.
- Listo cuando una cuadrilla de tres asalta una carreta y una casa, cada papel cambia el resultado y hay pruebas de la negativa, la huida y el reparto.

### Tanda 8: aves y pesca

**8A. Pájaros, y cazarlos** · rama `mejora/aves` · `caza.ts`, `fauna*.ts`, `numeros-caza.ts`, `Criaturas.ts`, `src/arte/iso/`

- Teros que gritan y avisan, perdices que salen de golpe, patos y garzas en el agua, chajás, horneros con su nido, loros en los montes, caranchos y chimangos sobre lo muerto, y bandadas que cruzan el cielo. Cuáles hay, dónde y en qué época **[a verificar]**.
- Se espantan con el ruido y el galope. Se cazan con boleadoras chicas, honda, lazo de perdices, arco o escopeta, cada una con su maña. Dan carne, plumas y huevos, que se comen, se venden o se usan.
- Listo cuando se ven posados, caminando y volando para los ocho lados, y cada forma de cazar tiene prueba.

**8B. Pesca** · rama `mejora/pesca` · un `pesca.ts` nuevo con sus pruebas, su pantalla y `Dibujos.ts`

- Línea de mano, caña de tacuara, espinel que se deja de noche, red en la costa y fija. Anzuelo y carnada se compran, se cambian o se hacen.
- Pez según el lugar, la hora y la estación: tararira, bagre, surubí, dorado, corvina, pejerrey **[a verificar]**. Se espera el pique, se clava a tiempo y se cansa sin cortar la línea. Se hace con una sola tecla o un dedo.
- El pescado se asa, se sala, se vende y se echa a perder.
- Listo cuando se pesca en arroyo, río y costa de punta a punta, y se entiende sin leer nada.

### Etapa final: girar la cámara (espera la confirmación de Santiago)

- Se puede, en cuatro posiciones, de a un cuarto de vuelta. La gente y los animales ya se dibujan para ocho lados, y las casas están modeladas con volumen.
- Falta: dibujar los otros lados de casas, suelo y objetos, girar el orden de lo que tapa a qué, el mapa, las teclas y la palanca. Un giro libre, sin escalones, rompería el pixel art.
- Cuesta mucho y ocupa más memoria, sobre todo en el teléfono. Primero se hace una prueba con un solo lugar para decidir viéndola.
- **No empezar sin su sí.**

## Publicar

Santiago pidió el 1 de enero de 2027 que lo de este plan se publique sin preguntarle. Se publica al cerrar cada tanda, en el repositorio `el-gaucho` y en su página, solo con todas las pruebas en verde y el juego abierto y mirado. Después se comprueba que la página abra bien; si falla, se vuelve a la versión anterior y se avisa. Una pieza a medias no se publica.
