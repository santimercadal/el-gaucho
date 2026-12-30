# Etapa 7: lo que sabés hacer y los primeros que te siguen

Estado: **terminada**. Sale de [diseno.md](diseno.md), partes 4 y 5. Lo histórico dudoso lleva **[a verificar]** y lo que falta confirmar con Santiago, **[a confirmar]**.

## Los saberes

Ya se cuentan seis por dentro, de 0 a 100 (`m.yo.sabe`), y se suman dos: **pelea** y **monte**. No hay puntos para repartir: suben al hacer, y más rápido si alguien te enseña.

| Rama | Saberes | Sube con |
|---|---|---|
| **Campo** | campo, lazo, manos | Carnear, cuerear, enlazar, construir, las faenas |
| **Caballo** | caballo | Viajar, domar |
| **Pelea** | pelea | Las piñas, los asaltos, ganes o pierdas |
| **Monte** | monte | Andar agachado cerca de quien te puede ver, zafar de una partida, talar, rastrear |
| **Palabra** | palabra, mañas | Conversar, convidar, pedir plazo, mentir, el truco |

- **No alcanza para todo.** Pasado 60 en dos ramas, las otras suben a la cuarta parte arriba de 60. **[a confirmar]**
- **Quien sabe, enseña.** Una vez por día, alguien que te trata bien te enseña lo suyo: lleva dos horas y rinde como varios días. Cada maestro llega hasta donde sabe.
- **Se hereda poco.** Quien sigue trae lo suyo: un hijo, lo que aprendió mirando; un compañero, lo que ya sabía.

## Las destrezas

Cuatro por rama, a los 15, 35, 55 y 75 del saber que piden. Se abren solas y cada una cambia algo que se nota. El efecto vive en un solo lugar: `puede(m, 'destreza')` en `src/sim/destrezas.ts`.

| Rama | Destreza | Pide | Qué cambia |
|---|---|---|---|
| Campo | Lazo firme | lazo 15 | Franja buena más ancha al enlazar |
| Campo | Cuchillo parejo | campo 35 | El cuero no pierde calidad por cortes errados |
| Campo | Buenas manos | manos 55 | Las obras llevan un tercio menos de tiempo |
| Campo | Baqueano | campo 75 | Llegar a un lugar muestra el doble de carta, y los vados se ven antes de llegar |
| Caballo | En pelo | caballo 15 | Sin recado, el caballo se cansa como con recado |
| Caballo | Domador | caballo 35 | Una falla más de aguante en la jineteada |
| Caballo | Buen jinete | caballo 55 | El caballo recupera el aire más rápido |
| Caballo | Tropillero | caballo 75 | Los caballos te siguen de más lejos y no se quedan |
| Pelea | Guardia | pelea 15 | Lo que te entra en las piñas duele menos |
| Pelea | Poncho al brazo | pelea 35 | En un asalto, con poncho puesto y facón, la herida es la mitad |
| Pelea | Leer al otro | pelea 55 | Se ve más seguido el amague de verdad |
| Pelea | Respeto | pelea 75 | Los asaltantes solos siguen de largo, y a cobrar no viene nadie solo |
| Monte | Paso callado | monte 15 | Agachado te ven y te huelen de más cerca |
| Monte | Leer rastros | monte 35 | La carta marca tropas y baguales cercanos |
| Monte | Hacerse humo | monte 55 | Las partidas abandonan antes |
| Monte | Refugio | monte 75 | Dormir en el monte abriga como una enramada y no te encuentran |
| Palabra | Regatear | palabra 15 | Mejor precio al comprar y al vender |
| Palabra | Cara de piedra | mañas 35 | Se te nota menos la mentira, en el truco y afuera |
| Palabra | Labia | palabra 55 | Pedir plazo y convencer sale más seguido |
| Palabra | Mandar | palabra 75 | Entran dos más en tu gente, y aguantan más antes de irse |

Al abrirse una, sale un cartel corto. Tecla **H**: el panel «Lo que sabés», con las cinco ramas, por dónde va cada una y qué abre lo que sigue. Nada de números sueltos: una barra y palabras.

## Tu gente

Los primeros que te siguen salen de los que ya conocés. **Nadie se suma por apretar un botón:** se suma quien tiene motivos.

- **Quiénes.** Los parroquianos de la mesa y la gente de los sitios: vecinos, puesteros, baqueanas y soldados. Los vecinos del pago tienen casa y no la dejan, y don Cosme tampoco. Hace falta que te quieran, que tu fama no los espante y que no estés debiendo del juego.
- **Quien es soldado, deserta.** Se puede sumar, y a partir de ahí te buscan más.
- **Cada uno quiere algo,** y lo dice cuando se lo proponés: techo, plata, caballo propio, volver a ver a los suyos, aprender un oficio. Cumplirlo lo afirma. Olvidarlo lo va sacando.
- **Cuántos.** Tres, y cinco con Mandar. En la etapa 9 crece.
- **Quiénes son.** Charrúas, minuanes, guaraníes, africanos libres, mujeres: personas con intereses propios, nunca decorado. Quien está esclavizado no «se contrata»: ayudar a que se vaya es una decisión con cola, y queda para la etapa 8 con cuidado.

### Qué se les puede pedir

| Pedido | Qué hace |
|---|---|
| **Vení conmigo** | Va atrás tuyo, a pie o a caballo si tiene. Pesa en las piñas, en los cruces y al levantar una obra |
| **Quedate en el rancho** | Lo cuida: baja el robo de noche y mantiene el fuego y el techo |
| **Traé leña y paja** / **Cuidá los animales** | Trabaja de 8 a 18 y deja lo suyo en el arcón o en el corral |
| **Andá a preguntar** | Vuelve al otro día con un rumor, un lugar para la carta o quién te anda buscando |
| **Enseñame** | Lo que sabe |

### Mantenerla

- Comen una vez por día de lo que haya en el arcón, o de tu bolsa si van con vos. Sin comida se nota, y al tercer día se van.
- **Repartir** después de una faena, un robo o una venta los afirma. Quedarse con todo se comenta.
- Todos guardan lealtad de 0 a 100, que no se muestra: se lee en lo que dicen.
- **Se van avisando,** salvo quien se fue con bronca: ese se puede llevar algo.
- Pueden lastimarse y morir. Se los entierra, y los demás se acuerdan.
- **Si morís vos,** un compañero leal puede seguir: aparece entre los sucesores, con su nombre, su ropa y lo que sabe.

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/sim/numeros-gente.ts`, `numeros-seguidores.ts` | Los números de las destrezas y los de tu gente |
| `src/sim/destrezas.ts` | Ramas, destrezas, `puede`, `aprende` con su tope, enseñar |
| `src/sim/seguidores.ts` | Sumar, pedir, mantener, irse, moverse, guardar y heredar |
| `src/sim/charla-seguidores.ts` | Lo que dicen y lo que quieren |
| `src/escenas/paneles-etapa7.ts`, `elegir-etapa7.ts` | «Lo que sabés» |
| `src/escenas/paneles-gente.ts`, `elegir-gente.ts` | «Tu gente» |

## Cómo se juega

- **Sumar a alguien:** hablale en la mesa o en su lugar y elegí «Venite conmigo». Si no viene, dice por qué.
- **Verlos:** `G` abre los tuyos, con la familia y los que te siguen en dos hojas. De frente, `E`.
- **Pedirles algo:** cara a cara. De lejos se ve en qué andan, nada más.
- **La comida:** llevá para todos. Si se quedan en el rancho, dejá en el arcón, el estante o la pila.
- **Lo que sabés:** `H`.

## Límites

- Partida versión 7. Las anteriores se abren: los dos saberes nuevos arrancan en 0 y no hay seguidores.
- Un mundo con cinco siguiéndote no gasta más de 1 ms por cuadro en la simulación.
- Quien juega sin mirar las destrezas nunca queda trabado: ninguna es obligatoria.
- Terminada quiere decir: pruebas, tipos y build en verde, y jugado en la compu sumar a alguien, mandarlo, alimentarlo, perderlo y seguir con él después de morir.
