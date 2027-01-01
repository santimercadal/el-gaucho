# Etapa 2: vivir, robar y que te persigan

Plano de construcción. Tipos en `src/sim/tipos.ts`: es el contrato, y si hay que cambiarlo se avisa en la entrega. Todos los números son un punto de partida, viven juntos en `src/sim/numeros.ts` y se ajustan jugando.

## Reglas generales

- `src/sim/` es puro: sin Phaser, sin `Math.random`, sin reloj. El azar sale de `azar(m)`, con la semilla guardada en el Mundo, así todo se puede probar.
- Nada mata sin un aviso visible antes. Todo lo malo da tiempo para actuar.
- Los textos son en rioplatense, cortos, y pasan por la fuente del juego (con tildes y ñ).

## Funciones que exporta la simulación (`src/sim/mundo.ts`)

| Función | Qué hace |
|---|---|
| `crearMundo(semilla, nombre, aspecto): Mundo` | Partida nueva: 1/3/1797, 7 de la mañana, con facón, lazo, chifle lleno y una galleta |
| `avanzar(m, orden, dt): Aviso[]` | Un paso. `dt` en segundos, con tope `PASO_MAXIMO` |
| `accionPosible(m): AccionPosible \| null` | Lo que haría el botón de acción ahora |
| `pedir(m, pedido): boolean` y `avisosDe(m)` | Pedidos de los paneles; los avisos que generan salen en el próximo `avanzar` |
| `temas(m, quien): {id, pregunta}[]` y `respuesta(m, quien, id): string[]` | Charla (`src/sim/charla.ts`) |
| `precios(m): {compra, venta}` | Pulpería |
| `heredar(m, nombre, aspecto): void` | Después de morir: otra persona, el mismo mundo dos años después, queda el cuerpo o la tumba con lo que tenías |
| `fecha(m): {dia, mes, anio, hora, minuto, estacion, luz}` | `luz` de 0 (noche cerrada) a 1. La estación es la del hemisferio sur |

## Tiempo y clima

Un día dura 600 s reales y equivale a un mes: la fecha mostrada es mes y año, y la hora. Amanece y anochece según la estación. El clima cambia por tramos de horas, decidido por la semilla; la lluvia se anuncia con nublado al menos una hora antes.

## Cuerpo

| | De 100 a 0 en | Cómo sube |
|---|---|---|
| Comida | 900 s | carne asada +45, cruda +20, galleta +15 |
| Agua | 600 s; verano ×1,3 | arroyo, pozo, chifle (4 tragos de +30) |
| Sueño | 900 s despierto | dormir en el rancho de la curandera o junto a un fogón; ahí el tiempo corre ×20 y se corta si algo te ataca |
| Calor | según hora, estación, mojado, ropa puesta, fogón cerca (70 px) | igual |

- En 0, cada una quita salud: 100 en 240 s. Con todo arriba de 50, la salud vuelve sola, despacio.
- Debajo de 25 avisa con un cartel y se camina a 0,8.
- Carne cruda: se pasa al día de juego de obtenida (en verano, a medio día); asada, a los dos. Pasada **se ve** en la bolsa, y comerla enferma seguro la mitad de las veces.

## Ropa y agua

Cada prenda guarda su agua, 0 a 100. La lluvia moja lo puesto (el poncho protege lo de abajo un minuto). El paso del arroyo moja botas y chiripá. Se seca al sol lento, junto al fogón rápido, y colgada junto al fogón el doble. Mojado promedio: seco menos de 25, húmedo menos de 65, empapado el resto. Empapado y de noche o en invierno, el calor cae rápido; si llega a 0, `enfriado`. Descalzo la yarará muerde siempre. Lo colgado queda en su lugar hasta que lo levantes.

## Ganado y robo

- Las vacas dejan de ser objetos fijos del mapa y pasan a ser entidades con su propio choque. Las del este son de la estancia; las dos del oeste, cimarronas.
- **Enlazar:** cerca de una vaca (44 px), con lazo. Se mantiene la acción: `punteria` va y viene entre 0 y 1; se suelta. Entre 0,35 y 0,65 engancha; si no, la vaca se asusta y dispara.
- Enlazada, te sigue más lento que tu paso y a veces tira.
- **Carnear:** con facón y la vaca enlazada, 12 s manteniendo. Soltar pausa. Interrumpir más de una vez baja la calidad del cuero. Da 1 cuero (`cueroMarcado` si tenía dueño) y 6 de carne; queda la osamenta.
- Pesos: lo que pasa de 30 kg te frena.

## Los de la estancia

Dos peones armados, a pie, con ronda propia entre la estancia, el corral y el ganado.

- **Ver:** cono de 140 px de día y 70 de noche (más cerca de un fogón). Los árboles y los edificios tapan. Agachado en un pajonal, te ven solo a 24 px.
- Solo les importa si te ven con una vaca de ellos, carneándola, o si `buscado` pasa de 40.
- ronda → sospecha (se para, mira, se acerca) → **grito de alto** → persigue → apunta (1,2 s, se ve) → dispara un solo tiro → recarga (8 s) → sigue o busca 20 s el último lugar donde te vio → vuelve.
- El tiro acierta más de cerca y si estás quieto. Hiere 45 y deja `sangrado`, que se corta vendándose con el pañuelo (la prenda pasa a `perdida`).
- Corren un poco menos que vos: se los pierde con el monte, el pajonal o la noche.
- `buscado` baja con los días.

## Yarará

Vive en pajonales, más con calor y de día. A 30 px se pone en alerta y **se mueve el pasto** casi un segundo; si seguís a menos de 14, muerde. Con botas puestas, 7 de cada 10 no pasan. Veneno: si no se hace nada, mata en 240 s, y caminar lo apura al doble. La curandera lo para 3 de cada 4 veces y si no lo frena a la mitad. Yuyos: alivian poco. Con el facón se la puede matar.

## Gente

| Quién | Dónde | Para qué |
|---|---|---|
| Sabina, curandera | Rancho del oeste | Techo, cura, consejos. Te levantó del camino: por eso empezás ahí |
| Pulpero | Reja de la pulpería, de 7 a 21 | Compra cueros (el marcado vale la mitad y sube un poco `buscado`), vende galleta, yuyos, lazo, facón |
| Paisano | Entre el palenque y el ombú | Charla: por qué las vacas son flacas, la estancia, la yarará, la guerra que se viene, rumores |
| Dos carneadores | Un claro al sudoeste, algunos días de 8 a 12 | Invitan. Ayudar son tres tareas cortas; te dan 3 de carne y sube la fama |

Al menos 6 temas por persona, con respuestas que cambian según la hora, el clima, tu fama, si te buscan o si estás empapado. En 1797 todavía no hay rumor de vacas inglesas: ese texto queda escrito y aparece desde 1820.

## Muerte (pedido)

La escena de muerte cuenta esa vida: nombre, fecha, de qué murió, qué hizo, quién lo veló (según la fama). Después pasan **dos años** y sigue otra persona en el mismo mundo, con aspecto al azar que se puede cambiar.

- **Si había gente cerca** (un vecino o un peón a menos de 220 px, o el rancho), lo entierran: queda la cruz.
- **Si murió solo, el cuerpo queda donde cayó.** A los dos años son huesos con restos de su ropa, y se reconoce por el color del poncho. Pasados otros dos, huesos desparramados y pasto. Sin sangre ni detalle.
- **Lo que llevaba** sigue ahí: plata, facón, lazo y chifle. La comida ya no existe y los cueros se arruinaron.
- **Se lo puede saquear (pedido):** la acción abre lo que tiene y se elige qué llevar, cosa por cosa o todo, hasta donde dé el peso. Si alguien te ve, baja la fama.
- **Se lo puede enterrar:** 6 s de acción mantenida cuando ya no tiene nada, o desde el panel con lo que le quede, que lleva media hora de juego. Enterrarlo con sus cosas sube un poco la fama. Queda la cruz con su nombre.
- **La gente habla distinto:** del enterrado, con pena; del que no volvió, que no se supo más.
- **En esos dos años el mundo sigue:** nadie busca a la persona nueva, el ganado se repuso, la carneada y las víboras vuelven a empezar.

## Guardado

Versión 2, con todo el Mundo. Se guarda cada 10 s, al cambiar de escena y al cerrar. Se valida **entero** al cargar (tipos, rangos, largos de listas, posiciones pisables); lo inválido vuelve a un valor seguro sin tirar la partida. Una partida versión 1 conserva nombre y aspecto. Tope de tamaño: 40 KB.

La partida vive en ese navegador y ese aparato, así que para no perder progreso:

- Al empezar una partida se pide al navegador que no borre lo guardado (`navigator.storage.persist()`); si dice que no, el juego sigue igual.
- **Llevarse la partida:** desde la pantalla de inicio se guarda una copia de la partida en un archivo y se abre una guardada. A esa pantalla se vuelve con Esc o con "Menú" en la bolsa. Sirve de copia y para pasar de la compu al celular. Lo que se abre pasa por el mismo tope de tamaño y por `validarMundo`; si hay una partida en curso, se avisa antes de pisarla.
- Guardar en la nube pide cuentas y base de datos: queda para más adelante y solo si Santiago lo decide.

## Pantalla

- Barras de comida, agua, sueño, calor y salud, chicas, con ícono; fecha y hora. Aparecen los males activos.
- Un cartel dice qué hace la acción. Teclado: E o espacio acción, Shift correr, Q agacharse, B bolsa y ropa, C pinta solo antes de empezar. Táctil: botón de acción, de agacharse y de bolsa a la derecha, de 44 px físicos CSS o más.
- Paneles: bolsa, ropa, charla, trato, muerte. Con teclado, mouse y dedo. El mundo se detiene con un panel abierto.
- Noche por escalones de color, sin degradé suave, con luz alrededor del fogón. Lluvia de píxeles enteros.
- La vista de los peones se entiende sin leer: un signo arriba de la cabeza en sospecha, grito y mira al apuntar.

## Terminado es

Tipos, pruebas y build limpios; una simulación larga en pruebas (30 días de juego con órdenes al azar) sin valores fuera de rango ni posiciones imposibles; todo lo dibujado, visto ampliado; jugado entero en computadora y teléfono: robar, escapar, carnear, vender, mojarse, secarse, ser picado, curarse, morir y heredar.

## Dibujos: nombres acordados

El atlas `objetos` suma estos cuadros. El que dibuja los hace con estos nombres exactos y el que arma las escenas los usa así.

| Cuadros | Qué es |
|---|---|
| `vibora-quieta`, `vibora-alerta`, `vibora-ataca`, `vibora-muerta`, `vibora-anda-1`, `vibora-anda-2` | Yarará, mira a la derecha |
| `osamenta-0`, `osamenta-1` · `vaca-caida-0` a `vaca-caida-2` | Restos, y la vaca volteada para carnear |
| `cruz` | La tumba |
| `resto-0`, `resto-1`, `resto-ropa` | Huesos de una persona a los dos años y a los cuatro o más; `resto-ropa` son los jirones, en grises claros para teñir, y va encima de `resto-0` con el mismo tamaño |
| `carneada-0`, `carneada-1` | Puesto de la carneada: cuero extendido y carne colgada |
| `cuelga-sombrero`, `cuelga-torso`, `cuelga-panuelo`, `cuelga-chiripa`, `cuelga-botas` | Ropa colgada, en grises claros para teñir |
| `fogon-1`, `fogon-2` | Otros dos cuadros del fuego (el actual queda como `fogon-0`) |
| `item-` más cada artículo de `ARTICULOS`, y `item-carnePasada` | Íconos de 16×16 de la bolsa |
| `icono-comida`, `icono-agua`, `icono-sueno`, `icono-calor`, `icono-salud`, `icono-veneno`, `icono-sangrado`, `icono-empacho`, `icono-enfriado`, `icono-bolsa`, `icono-mano`, `icono-agachado` | 9×9, salvo bolsa, mano y agachado, de 16×16 |
| `signo-duda`, `signo-alerta`, `signo-mira` | Arriba de la cabeza del peón |
| `gota`, `salpica`, `humo`, `fogonazo` | Lluvia, impacto en el suelo, disparo |

El personaje se pide con `dibujarPersonaje(aspecto, vista, paso, figura?)`, donde `figura` es `{ puesta: Record<PrendaCuerpo, boolean>, mojado: 0 | 1 | 2, postura: 'parado' | 'agachado' | 'acostado', arma: 'nada' | 'facon' | 'trabuco' }`. Sin `figura` dibuja exactamente lo mismo que hoy. `hojaPersonaje(aspecto, figura?)` igual. Los vecinos y los peones salen de la misma función, con aspectos fijos en `src/arte/gente.ts` (`GENTE: Record<QuienVecino | 'peon0' | 'peon1', Aspecto>`).
