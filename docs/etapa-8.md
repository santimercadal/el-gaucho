# Etapa 8: Montevideo, el Cabildo y los bandos

Estado: **terminada**. Sale de [diseno.md](diseno.md), partes 5 y 6; lo histórico, de [gente-y-ciudad.md](gente-y-ciudad.md) y [politica-y-letrados.md](politica-y-letrados.md). Lo dudoso lleva **[a verificar]**.

La regla de siempre: nada se consigue por apretar un botón. Todo tiene un motivo, un costo y una cola, y siempre hay más de una manera.

## La ciudad

La traza vive en `src/sim/traza.ts`: península con la bahía al norte y el mar al sur, muro de norte a sur con dos portones (San Pedro y San Juan), la Ciudadela entre los dos, siete filas de casas, la plaza con la Matriz y el Cabildo, el puerto con su muelle y el recinto al sur. El sitio es `intramuros` (`CIUDAD` en `sitios.ts`); afuera sigue estando `montevideo`, el arrabal.

El Cabildo cambia con los años (`desde`/`hasta` de cada objeto): obra desde 1804. La Matriz nueva, también desde 1804. La bandera del mástil y los uniformes siguen a quien manda (`mandaEnMontevideo`).

### Entrar y salir

- **De día los portones están abiertos,** pero la guardia para a quien no conoce: hay que mostrar un papel, pagar un real, convencer (labia) o pegar la vuelta. Con eso tenés paso por ese día. Quien vive adentro, tiene papeleta buena o es del bando que manda, pasa sin que lo paren.
- **Si te andan buscando** la guardia te puede reconocer. Un papel falso puede pasar o no: depende de tus mañas.
- **De noche se cierran** (de 21 a 6) **[a verificar]**, de los dos lados. Durante los sitios (`sitiada`) no se abren para el campo.
- **Por las peñas**, en la punta sur del muro, se cuela el que se anima: de noche y agachado casi siempre; de día te ven. La primera vez te echan para atrás; si insistís el mismo día sin papeleta, o si te buscan, calabozo.
- **La multa del Cabildo** que quedó sin pagar se cobra en el portón: hasta que no la pagues, no hay paso libre.
- Salir de día no lo pregunta nadie.

### Vivir

- **Cuarto** alquilado a doña Encarnación, por mes, y **casa** en venta por el escribano: con cama y arcón propios. Dormir ahí es dormir bajo techo. Si el cuarto se vence, ella te guarda las cosas un mes; después las vende y te lo dice.
- **Casa de Comedias:** función a la noche. Entradas distintas según quién fuera, y se muestra como era: gente parada atrás, mujeres en la cazuela, africanos arriba. Ver una función levanta el ánimo y suma palabra. Josefa Luna, la cómica, habla de lo que pasa.
- **Los tambores:** el 6 de enero, día de Reyes, en el recinto. Se va si alguien te invitó: hay que haberse ganado a Tomás Benguela o a Jacinta. Se mira y se escucha con respeto; no es un número para comprar.
- **La tienda** de doña Rita: ropa. Vestido de ciudad te tratan distinto en el Cabildo y en la guardia.

### Trabajar

- **Changador** en el puerto (Antonio Viana): cargar bultos del muelle a la barraca, uno por uno, con el peso encima. La carga se ve: el bulto al hombro, los baldes del aguatero.
- **Aguatero** (Tomás Benguela): del pozo a las casas que piden.
- **Farolero** (Casimiro): al anochecer se prenden los faroles, uno por uno; si llueve cuesta más. De día o de noche entrada, están como corresponde aunque no trabajes vos.
- **La barraca** (don Jaume) compra la pila entera de cueros, más caro que la pulpería, y mira las marcas: por cuero marcado ajeno baja el precio, y si está el soldado cerca, avisa.
- **Contrabando:** Tom Reilly, el marinero, vende yerba, tabaco y géneros sin papeles. Se gana más y, si te revisan en el portón, se pierde.

### La libertad de João

Jacinta Maciel, lavandera libre, junta para comprar la libertad de su hermano João, esclavizado en la barraca. Se puede poner plata, pedirle al letrado que haga valer el pedido (los defensores existían **[a verificar]**), o ayudarlo a irse de noche por las peñas y sacarlo al campo. Cada camino tiene su cola, y la decisión es de ellos: João elige qué hace después.

### La ciudad: cómo quedó, y lo dudoso

- **Portones:** horario de 21 a 6, el real para la vela del guardia y que de noche se pudiera pasar por las piedras de la punta sur: **[a verificar]**.
- **Precios** (cuarto 4 reales por mes, casa 120, ropa de ciudad 30, changas de 5 a 6, entradas de 1 a 4): son de juego, no históricos **[a verificar]**.
- **Casa de Comedias:** la cazuela para las mujeres y el lugar aparte para negros y mulatos, los horarios y el repertorio: **[a verificar]**.
- **Libertad de João:** el precio (200 reales, 150 tasado), que el amo pudiera subirlo, el trámite ante el defensor y el plazo: **[a verificar]**. El cuerpo de libertos se ofrece como destino solo entre 1811 y 1828.
- **Tambores:** las naciones, sus mayores y la fiesta del 6 de enero dentro del recinto: **[a verificar]**. Un mes del juego es un día del almanaque, así que valen todo enero.

## El Cabildo

- **El escribano** (don Fulgencio) hace papeles: **papeleta de conchabo** (que tenés patrón: vence al año), **título** de la tierra de tu rancho (caro; con eso nadie te corre) y **carta** de recomendación. También los hace **falsos** por menos plata y a riesgo: se notan según tus mañas.
- **La papeleta** sirve en el campo: la partida que te para la mira y te deja seguir, si no llevás nada raro.
- **El alcalde** (don Melchor) da audiencia de mañana: se paga la multa, se pide que levanten una causa, se denuncia. Pesa cómo vas vestido, quién te presenta y si entrás con el facón.
- **El letrado** (doctor Olivencia) escribe el pedido y consigue la audiencia que a vos no te dan. Cobra, o te pide un favor.
- **Pasquín:** de noche se puede clavar uno en la plaza. Mueve lo que se dice y a los bandos; si te ven, calabozo.

### Preso

Se cae preso por cuero ajeno, pelea en la ciudad, deuda, andar sin papeles y buscado, papel falso, robo, pasquín o por el bando. Te llevan al calabozo del Cabildo y quedás ahí de verdad: lo prohibido se pierde, lo demás te lo devuelven al salir.

Se sale **pagando**, **cumpliendo** (los días pasan, tu casa y tu gente siguen sin vos), **por un amigo** que habla por vos, **por el letrado**, por **leva** (te sueltan si servís) o **escapando** de noche. Adentro hay alguien más: se conversa, se aprende y se hacen amigos.

**Cómo quedó** (números en `numeros-cabildo.ts`): la partida mira la papeleta; con ella de ley y sin nada raro te perdona el «andan buscándote» si es poco, y sin ella, a quien ya da que hablar, le cobra por vago. La partida te lleva solo si estás muy buscado y sin papeleta, si debés demasiado o si andás cargado de cueros ajenos; la multa que no alcanzaste a pagar queda anotada. Las condenas van de dos a seis días de juego (meses del almanaque).

Queda **[a verificar]**: la papeleta de conchabo (vigencia de un año y que la hiciera un escribano), los precios de los papeles y las multas, el horario de audiencia del alcalde, las penas y la salida por leva, y que se clavaran pasquines en la plaza de Montevideo.

## Los bandos

| Bando | Se le puede jurar | Cómo te piden | A quién tiene enfrente |
|---|---|---|---|
| Artiguistas (Orientales desde 1825) | 1811–1820 y 1825–1828 | En los campamentos y pueblos de la campaña | Realistas, porteños (1814–1820) y portugueses |
| Realistas | 1797–1814 | En la plaza: el oficial, el alcalde | Artiguistas y porteños |
| Porteños | 1810–1815 y 1825–1828 | Sus oficiales | Realistas; artiguistas de 1814 a 1820 |
| Portugueses (Imperio del Brasil desde 1822) | 1816–1828 | Sus oficiales | Artiguistas; orientales y porteños desde 1825 |
| El tuyo | Siempre | Con nombre hecho y tres que te sigan | Lo que hagas |

- **Hasta 1811 casi no hay bandos** que jurar: está el Rey, y los que andan por la suya. Se nota en lo que dicen.
- **Para jurar hace falta que te conozcan.** Cuando te conocen, alguien te lo propone. Decir que no también queda.
- **Qué cambia:** quién te para y quién te deja seguir, la guardia, los precios, dónde te reciben, quién se anima a seguirte. Tu gente opina: hay quien se va si jurás a los que odia.
- **La partida** es de quien manda en ese lugar: si es de los tuyos te saluda y no te pide papeles; si es enemiga te cobra más, y sin plata te lleva.
- **Encargos:** llevar un parte de un pueblo a otro, juntar caballos, conseguir yerba y cueros, esconder a uno. Se cumplen o no, con plazo.
- **Cambiarse** cuesta: los que dejaste te lo cobran, y los nuevos tardan en creerte. Cambiar dos veces te marca. En la historia pasó, y mucho.
- **El tuyo:** nombre y divisa. Más cupo de gente, los pueblos te miran distinto y todos los demás te tienen en cuenta.
- **La guerra grande** (batallas, sitios, Éxodo) es la etapa 9: acá los bandos existen, mandan, recuerdan y piden.

### Cómo quedó, y lo dudoso

- **Fechas en el juego** (por mes): artiguistas de febrero de 1811 a setiembre de 1820 y orientales desde abril de 1825; realistas hasta julio de 1814; porteños de junio de 1810 a marzo de 1815 y de octubre de 1825 a 1828; portugueses de agosto de 1816 a 1828, Imperio desde octubre de 1822. Los cortes finos: **[a verificar]**.
- **Quién manda en la campaña** está simplificado (un solo dueño por época; de 1816 a 1820 el río Negro parte el país): **[a verificar]**.
- **Encargos:** no hay yerba en la bolsa, así que se piden cueros o raciones (charque, galleta, pan, queso).
- **Divisas:** artiguistas punzó, realistas amarilla, porteños azul, portugueses verde. **[a verificar]**: hubo de todo y cambió con los años.
- **Lo que opinan** charrúas, minuanes, guaraníes, africanos y mujeres: **[a verificar]** el batallón de libertos, la libertad por enrolarse, el alcance del reglamento de 1815 para negros libres, la libertad de vientres de 1825, Andresito, las Misiones con Rivera (1828) y quiénes eran minuanes en las tolderías.

## Cómo se arma

Cada pieza tiene sus archivos. Lo compartido ya está conectado y no se toca salvo lo que dice cada una.

| Pieza | Archivos |
|---|---|
| Dibujos | `tools/arte/ciudad.ts`, `tests/arte8.test.ts` |
| Ciudad | `src/sim/ciudad*.ts`, `src/sim/tipos-ciudad.ts`, `src/escenas/paneles-ciudad.ts`, `elegir-ciudad.ts`, `tests/ciudad.test.ts` |
| Cabildo | `src/sim/cabildo*.ts`, `src/sim/tipos-cabildo.ts`, `src/escenas/paneles-cabildo.ts`, `elegir-cabildo.ts`, `tests/cabildo.test.ts` |
| Bandos | `src/sim/bandos*.ts`, `src/sim/tipos-bandos.ts`, `src/escenas/paneles-bandos.ts`, `elegir-bandos.ts`, `tests/bandos.test.ts` |

Lo que se prestan: `papeleta(m)`, `prender(m, falta)` (Cabildo); `mandaEnMontevideo`, `sitiada`, `banderaEn`, `tratarBando`, `m.bandos` (Bandos); `m.ciudad` (Ciudad).
