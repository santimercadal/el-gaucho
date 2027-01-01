# Versión básica para celular

Es el mismo juego y la misma dirección: no hay nada aparte que instalar ni que elegir.

## Cómo se sabe con qué se juega

`src/plataforma/tacto.ts` mira si el aparato se maneja con el dedo. Después manda lo último que se usó: un toque muestra los botones; una tecla del juego o un clic del mouse los saca. Por eso no hace falta preguntar, y anda bien en una notebook con pantalla táctil. El toque con el que se cambia no elige nada en los paneles, porque al cambiar de tamaño podría caer en otro botón.

## Los botones

| Botón | Hace |
|---|---|
| Mano | La acción que dice el cartel |
| Agachado | Agacharse; otro toque, pararse. A caballo no está |
| Bolsa | La bolsa, y desde ahí Construir, Fabricar, Almanaque y el menú |
| Mapa | El mapa, con sus botones de alejar y guardar |
| Corriendo | Correr o galopar. Queda puesto; se saca con otro toque, al agacharse, sin aire (a pie) o parado un segundo y medio |
| Herradura | Montar, bajarse o silbar. Aparece cuando se tiene caballo |
| Arma | Pasa a la siguiente. Muestra la que está en la mano |

Se camina apoyando el pulgar en la mitad izquierda. El cartel de lo que se tiene al lado (el caballo, una obra, el mate) también se toca.

Ningún botón baja de 44 píxeles CSS, parado o acostado, y `tests/interfaz.test.ts` prueba que no se encimen. También prueba que los paneles no nombren teclas al jugar con el dedo.

## Lo que falta

- Probarlo en un teléfono de verdad: hasta ahora fue en la compu, con la pantalla y los toques simulados.
- Instalarlo como aplicación y jugar sin conexión.
