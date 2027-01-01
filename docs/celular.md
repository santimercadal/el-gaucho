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
| Mapa | El mapa. Se arrastra, se acerca con un pellizco o con su botón, y se sale con «Cerrar» |
| Herradura | Montar, bajarse o silbar. Aparece cuando se tiene caballo |
| Arma | Pasa a la siguiente. Muestra la que está en la mano |

**Andar:** se apoya el pulgar en la mitad izquierda y se arrastra. Adentro del circulito del medio se camina; más allá se corre, o se galopa si se va montado. Si se acaba el aire sin aflojar, sigue al paso y vuelve a correr cuando recuperó más de la mitad. Agachado no corre.

**El botón o el gesto de volver del teléfono** cierra lo que esté abierto: el mapa, un panel, la mesa. Andando no sale del juego, porque el gesto nace en el borde donde va el pulgar.

El cartel de lo que se tiene al lado (el caballo, una obra, el mate) también se toca.

Un dedo nunca está quieto del todo: lo que se toca tiene que aguantar que se corra unos píxeles. Para probarlo hay que mover el toque, no solo apretar y soltar.

**La mesa de juego con el teléfono parado** pone los botones abajo, en dos columnas, y deja todo el ancho para las cartas (`parada` en `src/escenas/mesa-medidas.ts`).

Ningún botón baja de 44 píxeles CSS, parado o acostado, y `tests/interfaz.test.ts` prueba que no se encimen. También prueba que los paneles no nombren teclas al jugar con el dedo.

## Instalarlo y jugar sin internet

La página se puede instalar como aplicación, en el teléfono y en la compu. No pasa por ninguna tienda.

- **Android (Chrome):** menú de tres puntos, «Agregar a la pantalla principal» o «Instalar».
- **iPhone (Safari):** Compartir, «Agregar a inicio».
- **Compu (Chrome o Edge):** el botón de instalar que aparece en la barra de la dirección.

La primera vez hay que abrirla con internet; después anda sin conexión. `public/app.webmanifest` dice cómo se llama y qué ícono lleva (`tools/arte/icono.ts`). Al compilar, `tools/guardia.ts` escribe `guardia.js`, que guarda todos los archivos en el aparato, cada uno con su huella. En desarrollo no se usa.

**Versiones nuevas:** con internet, la nueva se baja mientras se juega y entra la próxima vez que se abre. Nunca cambia en medio de una partida. Si la subida quedó a medias, las huellas no coinciden y sigue la que estaba.

**La partida:** es la misma que en el navegador donde se instaló. En iPhone la aplicación guarda aparte de Safari: para pasar una partida, «Guardar una copia» y «Abrir una copia».

## Publicar

`npm run build` y subir lo que queda en `dist/` a la rama `gh-pages`, con los archivos que empiezan con punto. `.gitattributes` evita que git cambie los fines de línea: si los cambiara, las huellas no coincidirían.

## Lo que falta

- Probarlo en un teléfono de verdad: los controles se probaron en la compu con toques simulados, y la instalación y el juego sin internet, en Chrome de escritorio.
