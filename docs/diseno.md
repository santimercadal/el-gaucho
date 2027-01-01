# El Gaucho: diseño

Banda Oriental, 1797-1828, con un epílogo cuando llega el alambrado (década de 1870). Juego de rol de mundo abierto en pixel art, para navegador.

Lo marcado **(pedido)** lo pidió Santiago. Lo demás es propuesta y se puede cambiar.

## De qué se trata

Empezás siendo nadie: un gaucho sin caballo ni nombre. Buscás qué comer, robás ganado, aprendés oficios y juntás gente. Con lo que te hiciste podés elegir un bando o levantar el tuyo, y llegar a caudillo con un ejército atrás. O no: también se puede vivir tranquilo en un rancho, si la vida te deja. **(pedido)**

## 1. La historia pasa sola (pedido)

No hay una historia que seguir. El almanaque corre desde 1797, y los hechos ocurren estés o no: llegan los ingleses, se levanta la campaña, pasa el Éxodo, cambian los dueños de la tierra. Vos decidís si te metés, si te escapás o si te enterás un mes después por un jinete.

- **Nadie te da la misión siguiente.** Hay gente que pide, ofrece o amenaza, y se le puede decir que no.
- **Quedarse también es jugar.** Levantar el rancho, criar animales, hacer familia. Pero la guerra come vacas, recluta hombres y pasa por tu puerta.
- **Tus actos pesan cerca, no cambian el país.** Podés salvar a un vecino o torcer una pelea; las grandes fechas ocurren igual.

**Ritmo propuesto:** un día de juego dura 10 minutos y cada día es un mes. Un año son 2 horas, y de 1797 a 1828 hay unas 62. En tu rancho, con comida, agua y leña guardadas, podés dejar pasar una estación de golpe: se gasta lo guardado y el riesgo corre igual.

El personaje envejece: si arranca con 18 años, llega a 1828 con 49.

## 2. Vivir es difícil (pedido)

Hay que comer, tomar agua, dormir y abrigarse. Puede picarte una yarará en el pajonal, caerte mal una carne pasada, infectarse una herida o agarrarte la viruela en el pueblo. No hay médico en la campaña: hay curanderas, yuyos y suerte.

También te mojás, con la lluvia o al cruzar un arroyo, y hay que secarse al sol o en el fogón. La ropa se saca, se cuelga y se cambia prenda por prenda **(pedido)**.

**Correr cansa (pedido).** Con Shift se corre a pie, 1,6 veces más rápido que caminando, unos diez segundos con el cuerpo entero. El aire vuelve parado (13 segundos) o caminando (26). Con hambre, sed, sueño, enfermo o cargado dura menos, y correr da sed. El que se queda sin aire tiene que juntar un poco para arrancar otra vez. No se corre agachado, con las manos ocupadas ni con un animal en el lazo, y los animales sienten venir al que corre. A caballo, la misma tecla hace galopar: las barras del caballo van debajo de la propia. Reglas en `src/sim/aguante.ts`.

Es impredecible, pero justo: nada mata sin un aviso, casi todo da un rato para actuar, y ninguna cura es segura. Detalle y base histórica en [supervivencia.md](supervivencia.md).

**La muerte** es de verdad (aprobado por Santiago). Esa vida se termina y queda contada (qué hizo, hasta qué año llegó, quién fue al velorio). Pasan dos años y continuás con otra persona: un hijo, un compañero o un desconocido **(pedido)**. Si morís solo en el campo, el cuerpo queda ahí: podés volver a encontrarlo, juntar lo que tenía y enterrarlo.

## 3. El personaje lo arma cada uno (pedido)

Nombre, piel, peinado, color de pelo, barba, sombrero, prenda, diseño del poncho, color del poncho, color de la guarda, pañuelo y chiripá. La cara, la piel y el pelo no dan ventajas; la ropa sí cuenta (abriga, tapa, dice de qué lado estás). Se cambia cuando quieras, con la que tengas.

## 4. Hacerse a sí mismo (pedido)

El primer acto no tiene bandos: se sale a buscar cosas y se aprende haciendo. Cada habilidad sube al usarla y alguien te la enseña mejor.

| Rama | Se aprende | Ejemplos, de menor a mayor |
|---|---|---|
| **Campo** | carneando, enlazando, rastreando | Lazo firme · Cuerear sin arruinar el cuero · Leer rastros · Baqueano: atajos y pasos del río |
| **Caballo** | domando y viajando | Montar en pelo · Domar · Tropilla propia · Carga a caballo |
| **Pelea** | defendiéndose | Boleadoras · Facón y poncho en el brazo · Lanza · Arma de chispa (un tiro y recarga lenta) |
| **Monte** | escondiéndose, contrabandeando | Paso callado · Refugios · Rutas de contrabando · Emboscada |
| **Palabra** | hablando, cantando, repartiendo | Regatear · Mentir (en el truco y afuera) · Payada · Convencer · Juntar gente · Mandar |

No alcanza el tiempo para dominar todo: dos ramas fuertes definen qué clase de caudillo sos. Las ramas abren caminos distintos para el mismo problema (a una guardia se la pelea, se la esquiva o se la convence).

## 5. Elegir bando o hacer el propio (pedido)

Llega después de tener nombre, no al principio. Cada bando mira qué sabés hacer y qué hiciste. Se puede cambiar, y tiene costo.

| Bando | Qué ofrece | Qué cuesta |
|---|---|---|
| Artiguistas | Tierra para los de abajo, federalismo | Sacrificio: el Éxodo, la derrota de 1820 |
| Españolistas de Montevideo | Paga, armas, legalidad | Perseguís a los tuyos |
| Porteños | Plata y ejército regular | Deciden por vos desde Buenos Aires |
| Portugueses / Brasil | Comercio, orden, protección | La ocupación |
| **Tu bando** | Mandás vos | Hay que darle de comer, armas y una causa |

Los ingleses no son un bando para jurar: comercian con todos y pesan en 1807 y 1828.

**Fama y gente** reemplazan al nivel. Repartir carne, cumplir la palabra o entregar a un compañero cambia quién te sigue y quién te dispara.

## 6. La política (pedido)

La pelea también es de papeles y discursos. El lugar en Montevideo es el **Cabildo** (el Palacio Legislativo es del siglo XX). Curas, escribanos, doctores y comerciantes discuten ahí, en tertulias y en la pulpería; después, en los congresos de 1813 y en Florida en 1825.

El jugador no firma por saber leer, pesa por la gente que trae. Un letrado amigo te escribe cartas, te lee bandos y te consigue audiencia. Detalle en [politica-y-letrados.md](politica-y-letrados.md).

## 7. La gente del mapa (pedido)

Montevideo mezcla canarios, gallegos, catalanes, porteños, portugueses, ingleses, genoveses, africanos esclavizados y libres. En la campaña hay además guaraníes de las misiones, charrúas y minuanes. Cada uno con su manera de hablar y su apodo, y con intereses propios. Detalle en [frontera-y-gente.md](frontera-y-gente.md).

A cualquiera se le puede preguntar. Cuentan cómo se vive, por qué las vacas son flacas y qué se rumorea; los rumores viajan a caballo, llegan tarde y no siempre son ciertos **(pedido)**.

**La gente se acuerda (pedido).** El que ayudaste te saluda por tu nombre y te hace un regalo; al que cagaste te putea o te busca. Se cuentan entre ellos, y la historia de cada partida se arma con esos vínculos. Lo fiado y lo perdido al truco se paga, o te lo cobran a piñas. Detalle, e ideas para Montevideo, en [gente-y-ciudad.md](gente-y-ciudad.md).

**Se puede formar familia (pedido):** casarse o juntarse, tener o criar hijos, y seguir la historia con ellos después de la muerte. Detalle en [familia.md](familia.md).

Los apodos que hoy ofenden se usan solo en boca de personajes y cuando la escena lo justifica.

## 8. El mapa es Uruguay (pedido)

El país entero, con su forma, sus tres litorales y su frontera difusa. Moverse lleva tiempo y pide caballo: cruzarlo de punta a punta toma entre 30 y 45 minutos, sin viaje instantáneo. En el medio del campo la autoridad casi no llega, y por eso conviene vivir ahí y es más fácil escapar.

Los departamentos aparecen con la historia: ninguno en 1797, los primeros en 1816, nueve en 1828 y los 19 en el epílogo. Escala, tratados y pueblos en [territorio-y-mapa.md](territorio-y-mapa.md).

## 9. El campo está vivo (pedido)

Vas andando y te cruzás con gente en lo suyo: una carneada, una vendimia, una yerra, un tambo. Si ayudás, comés, te llevás algo y te hacés conocer. Se puede elaborar vino, cerveza y caña, cada cosa a su tiempo histórico, y tomarlos tiene su gracia y su precio. Detalle en [vida-de-campo.md](vida-de-campo.md).

**Lo tuyo se hace a mano (pedido).** Se talan árboles en montes enteros, se levanta el rancho parte por parte, se estaquean, apilan, curten y venden los cueros, y se arma la casa con lo que uno hizo. En la vendimia te pagan con damajuanas, y vos ves si las tomás o las vendés. Detalle e ideas en [rancho-y-oficios.md](rancho-y-oficios.md).

## 10. Truco, taba y conga (pedido)

El truco es el uruguayo, con muestra, piezas y flor. Se juega en pulperías y fogones, por plata del juego, cueros o la palabra. Es optativo. Reglas en [truco-uruguayo.md](truco-uruguayo.md).

## 11. Lo que no cambia nunca

- **Es el producto final, no un prototipo (pedido):** cada parte se entrega terminada, dibujada, probada y jugable. Lo que no llega a ese nivel no entra todavía.
- **Píxeles:** toda figura cae en la grilla; ampliación entera en píxeles físicos; lo simétrico se dibuja por mitades espejadas. Hay pruebas automáticas.
- **Peso:** arte con paleta, sin librerías de más, lo que está fuera de cámara no se dibuja.
- **Seguridad:** sin cuentas ni datos personales. La partida se guarda en el aparato del jugador y se valida al cargarla.
- **Base de datos:** no hace falta mientras sea de un jugador. Haría falta para partidas en la nube, tabla de posiciones o juego en línea; eso suma cuentas, privacidad y, según el uso, costo.
- **Época:** nada de alambrado, bombacha, boina ni Remington antes del epílogo.

## Etapas

1. **Muestra del arte y creador de personaje** (lista para probar).
2. **Primer pago jugable:** día y noche, hambre y sed, mojarse, secarse y cambiarse de ropa, robar una vaca, que te persigan, carnear, comer o vender el cuero, la yarará en el pajonal, morirse. Y la primera invitación: una carneada donde ayudás y te dan carne. Paisanos con los que se puede conversar.
3. **Tu rancho y tu oficio (pedido):** monte cerrado y tala, rancho por partes, cueros estaqueados, apilados, curtidos y vendidos, y la primera vendimia pagada en damajuanas. Los vecinos te recuerdan. Muertos en el campo para saquear o enterrar. Casas ajenas para robar, y que te roben la tuya. Tu marca, el perro cimarrón, el baile en tu rancho, enterrar cosas y la luz mala.
4. **Caballo y país** ([detalle](etapa-4.md)): el territorio entero por zonas, con ríos, pasos, pueblos, postas, estancias y toldos. Domar, comprar, cambiar y robar caballos. Gente con la que tratar, cruces en el camino y la carta que se va completando.
5. **El año y la familia** ([detalle](etapa-5.md)): almanaque, enfermedades y curas, yerra, trigo, esquila y tambo. Pareja, casamiento, hijos, y seguir con uno de ellos al morir.
6. **La pulpería** ([detalle](etapa-6.md)): truco uruguayo con mentira y señas, taba y conga, con apuestas. Caña, borrachera y resaca. Fiado, deudas, quien viene a cobrar y las piñas.
7. **Lo que sabés y tu gente** ([detalle](etapa-7.md)): cinco ramas y veinte destrezas que se abren haciendo o aprendiendo de otros. Los primeros que te siguen, con lo que cada uno quiere, lo que se les pide y lo que comen; pueden irse, morir o seguir tu vida.
8. **Montevideo, el Cabildo y los bandos** ([detalle](etapa-8.md)): la ciudad amurallada con su puerto, sus oficios y sus noches; papeles, multas, calabozo y fuga; cuatro bandos para jurar según el año, o el tuyo con nombre y divisa. La libertad de João.
9. **Las campañas** ([detalle](etapa-9.md)): los ingleses en Montevideo, el Éxodo, el reparto de tierras, los Treinta y Tres y las Misiones. Campamentos con sargento, guardia y leva. Diez batallas con su fecha: a la lanza, a pie, con la caballada o con los heridos. Caer preso y escaparse.
10. **El alambrado** ([detalle](etapa-10.md)): dejar correr los años hasta 1872 y seguir con un nieto, el viejo a la puerta y el libro «Lo que quedó». Potreros con porteras, la cuadrilla de alambradores, el mayordomo que reclama la tierra, los toros ingleses, los rancheríos y la partida de Latorre.
11. **Correcciones históricas** del alambrado (hecha): fechas, mestizaje y precios de la mestiza en [etapa-10.md](etapa-10.md).
12. **Conga en los boliches** (hecha): apuestas, comodines y reglas de cada mesa, en [etapa-6.md](etapa-6.md).
13. **Apostar el inventario y endeudarse** (hecha): plata y deuda a la vez, y decidir si se paga, en [etapa-6.md](etapa-6.md).
14. **Rumores de la deuda** (hecha): se va sabiendo por pueblos y caminos, te lo dicen, y se apaga al pagar, en [etapa-6.md](etapa-6.md).

Las que faltan, revisadas contra lo hecho para no hacer nada dos veces. **Ya está** no se rehace; **suma** es el trabajo de la etapa.

- **19. Gráficos y estética. (hecha):** todo el juego se mira en isométrico, con gente y caballos en ocho rumbos, casas que se ven por dentro al entrar y paredes que se abren si te tapan. Fue antes de la 15, la 16, la 17 y la 18, para no dibujar dos veces lo de esas cuatro. Conserva su número. Estilo elegido por Santiago: **pixel art isométrico, con arte propio**.
- **15. Monedas y mate** (hecha): la plata y la deuda siempre a la vista, monedas dibujadas y el mate al lado del fuego, en [etapa-15.md](etapa-15.md).
- **16. Casa en distintos lugares** (hecha): hasta cuatro ranchos, se elige en cuál se vive, y se hacen de barro, terrón o piedra según la zona, en [etapa-16.md](etapa-16.md).
- **17. Caza** (hecha): tatú, mulita, peludo, chancho cimarrón y majadas, además del ñandú y el venado; de cada uno se saca lo suyo, en [etapa-17.md](etapa-17.md). Jabalí no: llegó en 1928.
- **Bolsa, fabricar y mapa abierto** (hecha, pedido): casilleros con ficha, hacha y lanza hechas a mano desde una piedra, y todos los pueblos en el mapa con rumbo elegido, en [bolsa-y-fabricar.md](bolsa-y-fabricar.md).
- **Armas** (hecha, pedido): arco, honda, facón caronero, sable y trabuco, que se llevan en la mano, se hacen, se compran o se levantan, en [armas.md](armas.md).
- **Correr con aguante** (hecha, pedido): a pie y a caballo con la misma tecla, en la parte 2.
- **17 bis. El primer caballo.** Ya está: montar, galopar, domar, comprar, cambiar, robar y tropilla (4). Suma: que se consiga pronto y se entienda. Hoy se arranca sin caballo y sin plata, y los dos del pago tienen dueño. Alguien del pago dice cómo hacerse de uno y hay una manera honrada de ganarlo, con los viajes largos como motivo. No se rehace nada de la 4.
- **18. Mejor generación del mapa.** Ya está: el país entero por zonas, con costa, ríos, pasos, caminos, pueblos, postas y estancias (4). Suma: variedad y detalle del campo entre un lugar y otro, distancias que pidan caballo, y dónde anda cada animal de la 17.
- **20. Hacia la Guerra Grande.** Ya está: patrón y papeleta (8), leva, enganche, deserción y libertos hasta 1828 (9), bandos (8). Suma: los años de 1829 a 1843 (hoy se saltan enteros hasta 1872), seguir al patrón, la leva de Rivera (16/1/1843), la Guardia Nacional, la abolición y las legiones extranjeras. Usa lo de la 9, no lo repite.
- **21. Guerra Grande jugable.** Ya está: el combate, la caballada, los heridos, el campamento y la requisa (9). Suma: blancos y colorados, tierra arrasada, guerrillas, convoyes de familias, la deserción tras India Muerta (27/3/1845) y el fin en 1851. Cambia la 10, que hoy cuenta esa guerra en vez de jugarla: el salto de años pasa a empezar después de 1851.
- **22. Pulido general.** Solo detalles sueltos de lo hecho. Nada de arte nuevo, que es de la 19.

## Fuentes

[Historia](historia-banda-oriental.md) · [Territorio y mapa](territorio-y-mapa.md) · [Supervivencia](supervivencia.md) · [Vida de campo](vida-de-campo.md) · [Rancho y oficios](rancho-y-oficios.md) · [Truco](truco-uruguayo.md) · [Armas](armas.md) · [Armas, animales y ropa](armas-animales-ropa.md) · [Frontera y gente](frontera-y-gente.md) · [La gente se acuerda y la ciudad](gente-y-ciudad.md) · [Familia](familia.md) · [Política y letrados](politica-y-letrados.md)
