# Etapa 3: tu rancho y tu oficio

Plano de construcción, con las reglas generales de [etapa-2.md](etapa-2.md). Contrato: `src/sim/tipos.ts`. Números: `src/sim/numeros.ts`. Base histórica: [rancho-y-oficios.md](rancho-y-oficios.md) y [gente-y-ciudad.md](gente-y-ciudad.md). Se hace y se prueba para la compu.

## Cómo se arma

| Archivo | Qué es |
|---|---|
| `mapa.ts` | Lo fijo: pago de 2048×1536, monte cerrado al sur (`espesura`), chacra con viña y lagar, puesto del este, `CASAS` con puerta y arcón |
| `vivo.ts` | Lo que cambia: `choque(m)`, `choqueVaca(m)`, `cambioEn(m, donde)` después de talar, levantar o desarmar, `sacarDeEncima(m)`, `CHOQUES`, `PLANTA` |
| `oficio.ts` | Entrada del oficio. El núcleo llama solo a sus funciones; el resto se reparte en `tala.ts`, `obras.ts`, `montones.ts`, `cueros.ts` |
| `pago.ts` | Entrada del pago; el resto en `vendimia.ts`, `perro.ts`, `casas.ts`, `recuerdos.ts`, `luz.ts`, `visita.ts`, `fiesta.ts`, `marca.ts` |

Las posiciones se prueban siempre con `choque(m)`, nunca con `libre` suelto. Todo lo que se guarda se valida entero en `validarOficio` y `validarPago`: tipos, rangos, topes de `TOPES`, ids sin repetir, referencias que existen.

## Oficio

**Tala.** Con hacha (o una de piedra, más lenta: [bolsa-y-fabricar.md](bolsa-y-fabricar.md)), junto a un árbol (`TALA.radio`), se mantiene la acción: un hachazo cada `golpe`, aviso `golpe`. Los golpes quedan guardados. Con el último, `cruje` (aviso y 1,6 s) y cae para el lado contrario al tuyo, salvo 3 de cada 10 veces. Si quedaste en la franja donde cae, quita 35 de salud (causa `arbol`). Al caer (aviso `cayo`) deja un montón en el suelo con `TALA.da`; la corteza y la leña van también. Ombú: no se tala. El tocón vuelve a ser árbol a los dos años si no hay obra encima ni nadie parado ahí.

**Paja.** Con facón o una piedra, en un pajonal: 3 s, 4 de paja a la bolsa. El pajonal cortado no esconde y vuelve en dos días. Si hay yarará a menos de 30 px, va primero la yarará.

**Montones.** Tirar algo lo deja en el suelo y se junta con lo que haya a menos de 14 px. Los cueros que se dejan bajo un techo tuyo forman una `pila`. Un montón vacío desaparece (el arcón y el estante no). `sacar` y `meter` respetan peso y lugar igual que `llevar`. Los troncos y las damajuanas pesan: hay que hacer viajes. Lo que queda al aire se arruina: la carne a los dos días, los cueros frescos según su regla; las herramientas, la madera y la plata no.

**Esconder.** Con facón, `esconder` entierra un bulto o la plata donde estés (20 minutos de juego). No se dibuja nada y nadie te lo marca. `cavar` en el lugar, a menos de 14 px, lo saca a la vista como montón de suelo; en otro lado, se pierden 20 minutos y sale un cartel. A los escondites no los tocan los ladrones.

**Obras.** `plantar` marca el lugar: libre en toda su `PLANTA`, sobre pasto, lejos del agua (20 px), sin pisar otra obra, objeto ni casa, y a más de 160 px de la pulpería, la estancia y las casas ajenas. El rancho redondea su x a 8 + 16n; se pueden tener varios ([etapa-16.md](etapa-16.md)). Los muebles van adentro del rancho y no pueden tapar la puerta (franja de 24 px frente a ella). `poner` entrega lo que haya en la bolsa. Con todo puesto y el agua del chifle (`agua`, en tragos) se trabaja manteniendo la acción; se puede soltar y seguir. Al terminar frena el paso, se avisa a `vivo.ts`, y suma `vida.obras`. `desarmar` devuelve la mitad.

- **Rancho y enramada:** techo. En el rancho se duerme en el piso, mejor sobre dos cueros secos guardados ahí (×1,2) y mejor en catre (×1,6 lo que se repone).
- **Fogón:** arde mientras tenga leña; `echarLena` suma 300 minutos, hasta 1440. La lluvia lo apaga al doble de velocidad si no está bajo techo.
- **Pozo:** agua. **Corral:** las vacas tuyas que quedan adentro no se van. **Percha:** se puede colgar ropa adentro del rancho, que seca al doble que al aire.
- **Arcón y estante:** guardan. **Mesa:** comer al lado suma 5 más.
- **Desgaste:** 1,2 por día y 5 por cada hora de tormenta en lo que lleva paja. Debajo de 45, el techo gotea: resguarda la mitad. Nunca baja de 5 ni se cae solo. `reparar` aparece debajo de 80: gasta una paja (una vara si no lleva techo) y devuelve 25.
- **Parral:** se planta con los sarmientos de la chacra; da uva a los tres años (36 días), una vez por año, de febrero a abril. `cosechar` lleva 10 s y a los dos días hay dos damajuanas tuyas al lado.

**Cueros.** El fresco pierde calidad después del primer día. Estaqueado, junta minutos de sol (luz mayor a 0,5, sin lluvia) hasta 420 y pasa a `cueroSeco` o `cueroSecoMarcado`; cada hora de lluvia le saca 0,1. Seco se apila; pasado un año, la polilla le saca 0,02 por día hasta que se lo airea (`airear` renueva la pila). En el noque entran hasta cuatro secos con una corteza cada uno y agua: en tres días son `suela`; si pasan nueve, valen la mitad. Con una suela se hace un lazo o unas botas (`fabricar`).

## Pago

**Vendimia.** De febrero a abril, de 8 a 18, la chacarera invita desde la charla (`sumarseVendimia`). Tres vueltas de cortar (8 toques a compás junto a una parra), levantar el canasto, llevarlo al lagar y volcarlo; al final, pisar (12 toques). El pulso va y viene en 1,1 s y vale si cae en la franja. Errar no frena: baja `aciertos`. Después el vino espera tres días. Al volver, `cobrarVino` deja al lado del lagar entre 2 y 5 damajuanas, con la calidad según los aciertos, y da 3 sarmientos la primera vez. Una vendimia por año. Irse a mitad de camino no castiga: se sigue otro día de esa temporada.

**Vino.** Tomar una damajuana calienta, da sueño y deja `borracho`: el rumbo se tuerce suave y la puntería del lazo se achica. Si te hieren, se rompe una (aviso `rompio`). Vender: el pulpero paga según calidad. Regalar sube el trato.

**Perro cimarrón.** Anda por el sudoeste, se aleja si te arrimás parado y no si vas agachado o quieto. Se lo convida con carne a menos de 30 px, una vez por día. A la tercera es tuyo y le ponés nombre. Sigue o se queda; ladra (aviso `ladrido`, cada tanto) si a menos de 170 px hay un peón que te busca, una yarará alerta, una visita o alguien escondido. Come un pedazo de carne tuyo (de la bolsa o de un montón cerca) cada dos días; a los cinco sin comer se va, y hay que ganarlo otra vez. No muere.

**Casas ajenas.** La chacra y el puesto tienen gente: de 8 a 18 trabajan afuera, lejos de la puerta, y de noche están adentro. En la puerta hay un perro que ladra a menos de 70 px si no vas agachado: la casa queda alerta ocho horas y su gente vuelve. A los amigos de la casa no les ladra. Sacar algo del arcón sin que te vean no tiene costo ese día; si te ven o la casa está alerta, gritan, baja la fama 12, el trato 45 y sube `buscado` 25. Adentro hay comida, algo de plata y a veces una `alhaja`, que solo compra el pulpero con mala cara. Se repone a los seis días.

**Tu casa.** Cada noche que pasás lejos (420 px) y hay cosas en montones, pilas o arcones de tu rancho, pueden robarte: hasta un tercio de lo que haya. Con el perro en casa, cinco veces menos. Al volver se avisa qué falta.

**La gente se acuerda.** `trato` por persona, de -100 a 100, y `hechos`. Todo pasa por `recordar`: anota, cambia el trato y a los demás les llega la tercera parte. Desde 25 te tratan de amigo; desde 40, cada seis días te dan algo al saludarte, según quién sea; debajo de -25 te putean; debajo de -60 no te atienden, salvo Sabina, que cura a cualquiera, y la única vuelta es un regalo por día. Quien hereda empieza en cero.

**Tu marca.** Una grilla de 11×11 que se dibuja una vez y se puede cambiar mientras no haya animales marcados. Con marca, tu corral, una vaca enlazada adentro y un fogón prendido cerca para calentar el hierro, `marcar` lleva 5 s y la vaca es tuya: pasta donde está. Una vaca ajena marcada así es una contramarca: el cuero sale limpio, y si un peón la ve a menos de 60 px, una de cada dos veces la reconoce, sube `buscado` 25 y la reclama.

**Luz mala.** Algunas noches, lejos de los fuegos, se ve una luz sobre el campo. Si te acercás se corre; agachado, menos. A menos de 26 px se apaga y queda el lugar: se puede cavar 6 s esa noche. Un tercio de las veces hay plata, un tercio un hueso (enterrarlo bien suma un poco de fama, automático) y el resto, nada.

**El dueño de la tierra.** A los seis días de tener rancho aparece un hombre con un papel. Se le paga (30 reales), se le habla (la suerte depende de la fama y del trato promedio) o se le dice que no. Arreglada, no vuelve. Con un no, vuelve al año con gente y rompen (45 de estado a lo que tenga techo).

**Minga.** Con dos amigos o más (trato 25) y 4 de carne asada, `llamarGente` termina en ocho horas una obra que ya tiene los materiales. Sube el trato de los que vinieron.

**Baile.** En tu rancho, desde las 19, con el fogón prendido a menos de 120 px, una damajuana y 4 de carne asada: vienen los que te tratan bien (10 o más) y se quedan seis horas alrededor del fuego. Se charla con ellos. Una de cada tres noches hay una pelea: la separás o la dejás, y cada cosa tiene su efecto en el trato. Termina con fama y trato para todos.

## Herencia

El rancho, los montones, los escondites, la marca, la tierra arreglada y las vacas marcadas quedan para quien sigue, con dos años de desgaste. Los cueros sin curtir y la comida se perdieron. Si había perro, espera en el rancho y sigue a la persona nueva. El trato, la vendimia, la luz, la visita y el baile vuelven a empezar.

## Dibujos: nombres acordados

Atlas `objetos`. Los que van en el mapa fijo se piden como `tipo-variante` desde `TIPOS`. Apoyo: centro abajo, con 2 px libres, como los de la etapa 2.

| Cuadros | Medida | Qué es |
|---|---|---|
| `sauce-0/1`, `coronilla-0/1`, `parra-0/1`, `lagar-0` | las de `TIPOS` | Árboles nuevos, hilera de vid y lagar de cuero con patas |
| `tocon-tala`, `tocon-espinillo`, `tocon-sauce`, `tocon-coronilla` | 20×14 | Lo que queda |
| `caido-tala`, `caido-espinillo`, `caido-sauce`, `caido-coronilla` | 60×30 | Árbol volteado hacia la derecha, se espeja; se ve un momento al caer |
| `pajonal-cortado` | 24×12 | Rastrojo |
| `casa-fondo`, `casa-frente`, `casa-techo` | 132×100, los tres calzan uno sobre otro | Piso con pared del fondo y costados; pared del frente con el hueco de la puerta; techo de paja a dos aguas. El apoyo del frente es el punto de la casa. Medidas de `PAREDES` |
| `rancho-obra-1` a `rancho-obra-3` | 132×100 | Horcones; con cumbrera y tijeras; con paredes a medio embarrar |
| `enramada-0`, `corral-obra`, `noque-0`, `noque-1`, `parral-0` a `parral-2` | 84×56, 120×88, 32×24, 32×24, 72×44 | Enramada; corral entero (se separa en `corral-obra-fondo` y `corral-obra-frente` para que las vacas queden en el medio); noque vacío y cargado; parral recién plantado, crecido y con uva |
| `estaqueadero-0`, `estaqueadero-1`, `estaqueadero-2` | 40×32 | Estacas solas, cuero fresco, cuero seco |
| `planta-obra` | 16×16 | Estaca con hilo: marca de obra empezada |
| `catre-0`, `arcon-0`, `arcon-1`, `estante-0`, `mesa-0`, `percha-0` | 30×20, 22×20, 22×20, 26×26, 26×20, 14×26 | Muebles; `arcon-1` abierto |
| `fogon-apagado` | 24×28 | Cenizas y piedras |
| `monton-0` a `monton-2`, `lenos`, `pila-1` a `pila-4`, `damajuana-suelo`, `tierra-removida` | 24×18, 28×18, 34×(10 a 28), 14×18, 20×10 | Bulto chico, mediano y grande; troncos; pila de cueros que crece |
| `perro-quieto`, `perro-1`, `perro-2`, `perro-ladra`, `perro-echado` | 28×20 | Bayo y flaco, mira a la derecha. `perro-ajeno` igual, manchado, para las casas |
| `luz-1`, `luz-2` | 16×16 | Luz mala |
| `canasto-lleno` | 16×14 | Canasto con uva, para llevar en la cabeza |
| `guitarra` | 12×20 | Para el que toca en el baile |
| `item-` más cada artículo nuevo | 16×16 | hacha, palo, vara, lena, paja, corteza, cueroSeco, cueroSecoMarcado, suela, sarmiento, damajuana, alhaja |
| `icono-borracho`, `signo-nota` | 9×9 | Mal nuevo; nota musical del baile |

`src/arte/gente.ts` suma `puestero`, `chacarera`, `chacarero` y `dueno` (el del papel).

## Terminado es

Lo mismo que en la etapa 2: tipos, pruebas y build limpios; la simulación larga al azar también tala, levanta, guarda y saca sin salirse de rango; ida y vuelta del guardado con todo adentro; cada dibujo visto ampliado; jugado entero en la compu.
