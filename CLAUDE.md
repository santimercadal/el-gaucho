# El Gaucho

Juego de rol de mundo abierto en pixel art, Banda Oriental 1797-1828. Phaser 4 + TypeScript + Vite, corre en el navegador. El diseño está en `docs/diseno.md`; los datos históricos, en el resto de `docs/`, con lo dudoso marcado **[a verificar]**.

Se trabaja siempre a nivel de producto final. Textos del juego y del código en español rioplatense.

## Comandos

- `npm run dev`: juego en http://localhost:5180
- `npm run arte`: regenera `public/arte/` desde código (no editar esos archivos a mano)
- `npm test`, `npm run tipos`, `npm run build`

Node ejecuta los `.ts` directo: imports con extensión `.ts`, sin enums ni parameter properties.

## Estructura

- `src/arte/`: lienzo, paleta y suelo. `src/arte/iso/`: modelos de gente, caballos y animales. Puro, se usa en Node y en el navegador.
- `src/sim/`: reglas del juego, sin Phaser, con pruebas.
- `src/escenas/`, `src/plataforma/`: Phaser, pantalla y entrada. `iso.ts` pasa del mundo a la pantalla; `Album.ts` y `Elenco.ts` dibujan y guardan las figuras.
- `tools/arte/`: generadores de imágenes y muestras. `tools/arte/iso/`: modelos de casas, ciudad y campo.

## Reglas

- **Isométrico:** las reglas del juego andan en el mundo plano; solo `src/escenas/` proyecta. Lo que tiene volumen se modela una vez y se dibuja desde ahí; planos quedan solo los íconos y artículos.
- **Píxeles:** ampliación entera en píxeles físicos, posiciones de dibujo enteras, sin rotar ni escalar a medias. Lo simétrico se escribe por la mitad y se espeja. Colores solo de `paleta.ts`. Todo dibujo nuevo se mira ampliado antes de darlo por bueno.
- **Seguridad:** sin `eval`, `innerHTML` ni recursos de terceros; lo que viene de `localStorage` se valida entero.
- **Pantalla:** primero la compu. El celular tiene una versión básica: lo que se suma tiene que poder hacerse también con el dedo. Con teclado y mouse no aparece nada táctil, y con el dedo no se nombra ninguna tecla (`src/plataforma/tacto.ts`, `docs/celular.md`).
- **Peso:** no sumar dependencias si alcanza con unas líneas.
- **Costo:** solo herramientas gratuitas. Avisar antes si algo necesita pago, cuentas o base de datos.
- **Historia:** charrúas, minuanes, guaraníes, africanos y mujeres son personajes con intereses propios.

## Reparto de modelos

Lo definió Santiago: Opus dirige y revisa, Sonnet desarrolla, Haiku lee archivos y busca. Si Sonnet se traba dos veces con lo mismo, lo toma Opus.
