# Etapa 5: el almanaque, las enfermedades, las faenas y la familia

Estado: **terminada** (diciembre de 2026). Queda como referencia de las reglas; lo histórico dudoso lleva **[a verificar]**. Teclas nuevas: **L** abre el almanaque y **G**, los tuyos.

## Almanaque (`src/sim/almanaque.ts`)

- Un panel con el mes, la estación, qué faenas hay, cómo viene el tiempo, las edades de los tuyos y lo importante que pasó.
- El clima cambia por estación: `CLIMA.cambio` pasa a tener una tabla para cada una. En invierno, heladas; en verano, tormentas.
- **Dejar pasar una estación** (3 días de juego): solo en tu rancho hecho, con comida, leña y agua cerca (pozo o arroyo). Corre de a tramos con `pasarMinutos`, gasta lo guardado y mantiene las necesidades. El riesgo corre igual: enfermedad, temporal, ladrones, parto. Si pasa algo grave, se corta y te despierta.
- Como la carne asada dura dos días, hace falta comida que aguante: **charque** (se seca en el estaqueadero propio, con sol), galleta, pan y queso.

## Enfermedades (`src/sim/salud.ts`)

Tres reglas: nada mata sin avisar; casi todo da tiempo; ninguna cura es segura y el remedio equivocado empeora.

| Mal | De dónde sale | Qué se nota | Qué ayuda |
|---|---|---|---|
| Infección | Herida sin lavar: bala, caída, árbol | Se pone roja y late | Lavarla (agua, vino), vendarla, reposo |
| Descompostura | Agua estancada o de creciente, carne pasada | Retortijones, mucha sed | Agua, marcela, reposo |
| Pulmonía | Enfriamiento que se deja estar | Tos, después fiebre | Fuego, techo, guaco, cama |
| Viruela | Brotes en pueblos, avisados por la gente | Fiebre, después las marcas | Cuidado de otro; quien la pasó no la repite |
| Coral | Víbora que no duele al morder | Horas después se ve doble | Quietud y alguien al lado |

- Vacuna contra la viruela en Montevideo desde julio de 1805.
- Yuyos nuevos que se juntan en el campo: marcela y guaco. Los `yuyos` de Sabina siguen para el veneno.
- Reposar en cama cura más rápido; con alguien que te cuide, más todavía.

## Faenas (`src/sim/faenas.ts` y un archivo por faena)

Una sola faena en curso, en `m.faena`. Se hacen en el pago y en las estancias del país. Hacerla mal se nota en la paga y en el trato.

| Faena | Cuándo | Cómo se juega |
|---|---|---|
| **Yerra** | Otoño y primavera **[a verificar]** | Enlazar el ternero, aguantar los tirones y apoyar el hierro el tiempo justo: poco no marca, mucho quema |
| **Trigo** | Diciembre y enero | Segar avanzando, trillar llevando las yeguas en redondo por la era, aventar cuando sopla el viento |
| **Esquila** | Octubre y noviembre | Arrinconar la oveja, maniarla y cortar solo mientras está quieta |
| **Tambo** | Todo el año, de madrugada | Arrimar el ternero para que baje la leche y ordeñar alternando las manos |

Dan plata, fama y artículos: `pan`, `leche`, `queso`, `lana`. Con lana se teje un pañuelo o un poncho para reponer el perdido.

## Pareja (`src/sim/pareja.ts`)

- Hay unas ocho personas solteras por partida, hechas con la semilla: nombre, edad, casa en un sitio real, carácter y un plan de vida. Se las encuentra viviendo: bailes, faenas, su pueblo. También se casan con otros o se van, y aparecen nuevas.
- **Sin lista de candidatos ni medidor.** Lo que piensan se sabe por lo que dicen.
- Recuerdan ayudas, regalos, robos, promesas y ausencias. Al proponerles algo contestan con su razón. Insistir empeora.
- **Siempre adultos, de 18 años para arriba, tanto quien juega como la otra persona. Nada íntimo se muestra.**
- Juntarse pide rancho hecho y que quiera. Casarse pide además un cura: en un pueblo, o cuando pasa por el pago. La fiesta usa el baile que ya existe.
- En el rancho hace su vida por horas: mantiene el fuego, cocina, arregla, cuida de los ladrones, cura, opina y a veces sale. Come. Si faltás mucho se enfría, y al año se puede ir.

## Hijos (`src/sim/hijos.ts`)

- Se conversa y los dos tienen que querer. El embarazo dura unos 9 días de juego. Si lo lleva quien juega, en los últimos meses no galopa ni doma.
- El parto tiene riesgo y se cuenta con respeto. Una partera lo baja; Sabina, más.
- Criar a un huérfano vale lo mismo y está abierto a cualquier pareja o a quien vive solo.
- El aspecto sale de mezclar a los dos padres. Tres tamaños de dibujo: en brazos, gurí y casi grande.
- Desde los 6 años aprenden lo que ven hacer cerca: campo, lazo, caballo y también robar. Desde los 8 pueden acompañarte. Con peligro cerca, vuelven a la casa: no se los hiere.
- A los 16 eligen: quedarse, irse a la ciudad u otro rumbo.

## Quién sigue (`heredar` en `mundo.ts`)

Después de los dos años de siempre se elige: un hijo de 16 o más, la pareja, o alguien que no te conocía. Los dos primeros conservan aspecto, rancho, marca y parte del trato, bueno y malo. No hay noviazgo hasta los 18. `m.arbol` guarda quién fue cada uno, y el panel de la familia lo muestra. También se arregla lo pendiente de la etapa 4: la gente envejece y encanece.

## Código

- Cada tema tiene una entrada como `viaje.ts`: estado nuevo, acción, cuadro, reloj, pedido, `heredar…` y `validar…`. El núcleo llama solo a esas entradas.
- Primero, a mano y de una vez: `tipos.ts`, `numeros.ts`, los enganches en `mundo.ts`, `acciones.ts`, `trato.ts` y `guardado.ts`, y las entradas vacías. Después se reparte sin que dos agentes toquen el mismo archivo.
- Reparto: salud y almanaque (Sonnet), faenas (Sonnet), pareja, hijos y herencia (Opus), dibujos (Sonnet). Al final, paneles y escena en `paneles-etapa5.ts`.

## Cómo quedó de ritmo

Medido con partidas simuladas (los números están en `numeros-familia.ts`):

- Encontrar pareja lleva de 7 a 13 días de juego si se la visita, se le cumple y no se insiste. A veces se compromete con otro antes.
- Sin partera, muere quien pare en 3 a 4 de cada 100 partos, y la criatura en 5 a 6. Con Sabina baja a la cuarta parte.
- Uno de cada cuatro chicos pasa una fiebre antes de los seis años; casi todos se curan.
- Las ventanas con mucho texto se parten en hojas: primero lo que se lee, después lo que se elige.

Quedó para más adelante: un cruce de camino a medias no se guarda, y ayudar al tropero no hace pasar el tiempo.

## Límites

- Partida versión 5, menos de 300.000 caracteres. Las versiones 2, 3 y 4 se abren y se convierten.
- El paso de la simulación no sube más de 0,05 ms en promedio.
- Terminada quiere decir: pruebas, tipos y build en verde, y jugada entera en la compu, incluidas una muerte y la continuación con un hijo.
