# Etapa 6: la pulpería

Estado: **terminada**. Lo histórico dudoso lleva **[a verificar]** y lo que falta confirmar con Santiago, **[a confirmar]**.

## Qué se juega

En la pulpería del pago y en la de cada pueblo, de 10 a 22: **truco** (1 contra 1, 2 contra 2, 3 contra 3), **taba** y **conga**. Todo es optativo. Se apuesta plata del juego, cueros, damajuanas, un caballo propio o la palabra (queda anotado como deuda). Nunca dinero real.

- Cada mano hace correr el reloj: truco 8 minutos, conga 15, un tiro de taba 2.
- Cada rival tiene su manera (`Manera`): el que miente siempre, el que no quiere nunca, el que hace trampa.
- La mesa queda guardada con la partida: se puede cerrar el juego y seguir la mano.

## Los motores (puros, sin `Mundo`)

Estado en JSON plano, sin clases, `Map` ni `undefined` adentro. La suerte sale de una semilla que está en el estado: misma semilla y mismas jugadas, misma partida. Un motor nunca muestra a un rival lo que no puede ver: `decide…` usa solo la información de esa silla.

| Archivo | Qué exporta |
|---|---|
| `src/sim/naipes.ts` | `Naipe` (0 a 39), palo, número, mazo mezclado. Hecho |
| `src/sim/truco.ts`, `truco-tantos.ts` | `trucoNuevo(o: OpcionesTruco): Truco`, `jugadasDe(t, silla): JugadaTruco[]`, `jugarTruco(t, silla, j): SucesoTruco[]`, `aQuien(t): number` (silla que tiene que hablar, o -1 si terminó), `tantosDe`, `florDe`, `validarTruco(dato): Truco \| null` |
| `src/sim/truco-rival.ts` | `decideTruco(t, silla, manera): { jugada: JugadaTruco; gesto: Gesto \| null; frase: string }` |
| `src/sim/conga.ts`, `conga-rival.ts` | `congaNueva`, `jugadasDeConga`, `jugarConga`, `aQuienConga`, `mejorJuego(cartas)`, `validarConga`, `decideConga` |
| `src/sim/taba.ts` | `tabaNueva`, `jugarTaba`, `validarTaba`, `decideTaba` |

### Truco

Las reglas son las de [truco-uruguayo.md](truco-uruguayo.md), confirmadas: no se cambian. Lo que hay que resolver en el juego:

- **Decir los tantos es una jugada.** Quien juega elige el número entre cuatro. Decirlo mal cuesta los tantos y la mano. Los rivales también se equivocan, según su manera, y se puede reclamar: `{ tipo: 'reclamar' }`.
- **La flor hay que cantarla.** El juego no avisa que la tenés. Si no la cantás y las cartas se ven, se paga.
- **Mentir.** Cuando cantás sin cartas, el rival lo huele según tu habilidad (`cara`, de 0 a 1). Cuando miente el rival, a veces se le escapa un gesto, según su manera. Un gesto nunca es seguro.
- **Se acuerdan.** Si te pescan mintiendo, por unas manos te quieren más.
- **Señas**, de a cuatro y de a seis: el compañero hace la suya, vos hacés la tuya, verdadera o falsa, y los rivales las pueden pescar.

### Conga

Reglas dadas por Santiago. Baraja de 40 más comodines, de dos a cuatro jugadores, siete cartas. En el turno se levanta del mazo o del pozo y se tira una.

- **Juegos:** tres o cuatro del mismo número, o escalera de tres o más del mismo palo (después del 7 viene el 10).
- **Valores:** del 1 al 7, su número; el 10 vale 8, el 11 vale 9 y el 12 vale 10.
- **Cortar:** con 5 o menos sueltos. Cortar en cero resta 10. Los demás suman lo que les quedó suelto.
- **Conga:** escalera de siete del mismo palo. Termina la partida. Con comodín no vale ni termina: es un corte en cero.
- **Cada mesa** (`reglasConga(lugar)`): a 50 o a 100, corte con 5 o solo en cero, uno o dos comodines. Se avisa antes de sentarse y en «Cómo se juega». El pago juega a 100, con 5 y un comodín.
- **Reenganche:** quien llega a la meta puede volver una vez, con el puntaje del más alto que sigue, pagando otra apuesta.
- El comodín suelto cuesta 25, y va uno solo por juego (confirmado).
- **Un solo mazo por partida:** no puede haber dos cartas iguales.
- El comodín es de juego: en la época no existía en estas barajas **[a verificar]**.

### Taba

Se tira por turnos a una raya. **Suerte** gana, **culo** pierde, de costado se repite, y **pinino** (parada) vale doble. El tiro se hace a compás: la fuerza y el pulso acercan a la suerte, y el vino los tuerce. Hay tabas cargadas: el tramposo tiene una, y se le puede pedir de revisarla.

## Alrededor de la mesa (`src/sim/`)

- `mesa.ts`: junta un motor con el `Mundo`: quiénes se sientan, qué se apuesta, el reloj, cobrar, pagar, las trampas y las broncas.
- `tragos.ts`: caña, vino y ginebra por vaso, convidar una vuelta, la mona y la resaca.
- `deudas.ts`: la libreta del pulpero, lo que se debe del juego, lo que te deben, quién te encara y las piñas.

### Tomar

Un vaso abriga, suelta la lengua (la gente cuenta un rumor de más) y acerca. De más: falla el pulso, se te notan las mentiras, se camina torcido, y con mucho encima uno se cae dormido y despierta a la intemperie, quizás sin el caballo o sin la plata. Al otro día hay resaca. No quita la sed. Nadie te frena por no tomar.

### Apuestas (etapa 13)

- **El montón:** en el truco y la conga se junta lo que uno quiera: plata, palabra, cosas de la bolsa, el poncho puesto y un caballo. El panel dice por cuánto se juega. En la taba sigue siendo plata por tiro.
- **Lo que vale cada cosa:** lo que da un pulpero, o la mitad de lo que la cobra. El poncho vale 12. Los valores son dato de juego.
- **Al ganar** vuelve todo igual, con su calidad. **Al perder**, cada cosa va a quien ganó, y la palabra queda debiendo.
- **Plata y deuda a la vez:** perder de palabra no toca la plata que se lleva encima. La deuda se ve aparte, en negativo: «Tenés 50 reales. Deudas: -60.»
- **Decidir si se paga:** al levantarse se elige pagar todo, la mitad, con cosas, quedar debiendo o decir que no. Quien se niega guarda la plata, pierde fama y trato, no consigue fiado y lo salen a buscar. Poner algo después lo arregla.
- **Quién se sienta:** el que te cobra no juega hasta que le pagues; los demás, mientras la deuda no esté vencida ni negada.

### Deudas

Como en [gente-y-ciudad.md](gente-y-ciudad.md): recién, atrasada, mucha, distraído, seguís. Se paga con plata, cueros, vino o días de trabajo. La deuda de juego es la peor vista: vencida o negada, nadie más se sienta con vos. También te deben: cobrar, perdonar o pegar.

**Hasta dónde se sabe (etapa 14).** Una deuda atrasada corre de boca en boca, desde donde se debe hacia afuera:

- **En el pago,** enseguida. Después avanza unos 37 km por día; el doble si dijiste que no pagabas.
- **Cuanto más se debe, más lejos llega.** Veinte reales no pasan de los pueblos cercanos; cien cruzan el país. Son datos de juego.
- **Te lo dicen:** a los gritos al pasar, al saludarte, o cuando preguntás qué se cuenta. También troperos, chasques y mercachifles por el camino. Cada persona grita una vez por día, como mucho. Quien te aprecia avisa de otra manera, y el cura cita el Padrenuestro.
- **Donde se sabe,** no te fían, y si es de juego no se sientan con vos. Adonde no llegó, sí. A quien le debés no se le pasa en ningún lado.
- **En los toldos** las cuentas de la pulpería no le importan a nadie.
- **Al pagar se apaga** en el acto. Pagar una parte o conseguir plazo la calla hasta que vence otra vez.

Está en `src/sim/voces.ts`. No se guarda nada nuevo: sale de la fecha de la deuda.

**Las piñas** no matan. Son rondas cortas en las que se elige pegar, cubrirse o agarrar, y el otro muestra algo de lo que va a hacer. Quien pierde se despierta en el suelo, y la deuda se cobró con lo que tenía. Nunca contra chicos ni contra la familia.

## Cómo se juega

- **Mesa:** está afuera, cerca de la pulpería, en el pago y en cada pueblo. Con E te arrimás y elegís juego, con quién y qué ponés.
- **Cartas y botones:** flechas y Enter, o el mouse. Escape pregunta antes de levantarte: si te vas del truco o de la conga, perdés lo apostado. La taba se deja cuando quieras.
- **Apurar:** Enter o un clic pasa más rápido lo que juegan los demás.
- **Taba:** se tira soltando la marca cuando pasa por el medio. Con vino encima va más rápido.
- **Tomar y fiar:** hablando con el pulpero, «Tomar algo» y «Libreta».

La pantalla de juego está en `src/escenas/MesaJuego.ts`; lo que se lee y dónde va cada cosa, en `mesa-textos.ts` y `mesa-medidas.ts`, sin Phaser y con pruebas.

## Dibujos

Baraja española propia, dibujada por código: 40 cartas, dorso y dos tamaños. La taba en sus caras, la mesa vista de arriba, vasos y botellas. Todo de la época: baraja sin marcas ni sellos modernos.

## Límites

- Partida versión 6, menos de 300.000 caracteres. Las anteriores se abren y se convierten.
- `decideTruco` y `decideConga`: menos de 5 ms cada una, sin mirar cartas ajenas.
- Un rival justo gana entre 35 % y 65 % contra otro igual; el experto le gana al nuevo.
- Terminada quiere decir: pruebas, tipos y build en verde, y una partida entera de cada juego jugada en la compu.
