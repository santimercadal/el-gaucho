# Etapa 4: el caballo y el país

Se arranca a pie en el pago de siempre y se puede ir a cualquier parte de la Banda Oriental, sin pantallas de carga ni viaje rápido. Con caballo se cruza el país en unos cuarenta minutos; a pie, casi no se puede.

## El mapa

- Escala: 1 km = 240 px. El pago ocupa de (0, 0) a (2048, 1536) y el país crece alrededor: **hay coordenadas negativas**.
- `src/sim/pais.ts`: costa, ríos, arroyos, caminos reales, pasos, pueblos por año, sierras, palmares y bañados.
- `src/sim/terreno.ts`: qué hay en cada punto (`terreno`, `orillaAgua`, `orillaCamino`, `pasoEn`, `tierraAhi`). Se puede pedir por píxel.
- `src/sim/sitios.ts`: pueblos, postas, estancias y tolderías, con sus objetos, su gente y sus caballos. `autoridad(p, anio)` baja con la distancia a los pueblos.
- `src/sim/zonas.ts`: zonas de 512 px (`TROZO`). `objetosDeZona(zx, zy)` da lo que hay parado, siempre igual; en las del pago incluye lo del pago. `objeto(id)` da uno; `cercanos(p, radio, tipos)` los de alrededor. `versionZonas()` cambia cuando se tira lo armado o se funda un pueblo.
- `src/sim/cosas.ts`: `TIPOS`, con las medidas de cada dibujo.
- Posiciones y fechas: aproximadas. Las dudosas llevan **[a verificar]** en `territorio-y-mapa.md`.

## El caballo (`src/sim/caballos.ts`)

- Se consigue de cinco maneras: enlazar un bagual y domarlo, comprarlo o cambiarlo en una posta o estancia, tratar en los toldos, encontrarlo suelto, o robarlo de un palenque.
- **V** monta, baja o silba. **Shift** montado es galope (a pie, correr). **E** montado baja, salvo que haya a quién enlazar. **F** al lado del caballo abre su panel. **M** abre el mapa.
- Trota a 128 px/s y galopa a 186. El galope gasta `aire` (vuelve enseguida); todo gasta `fondo` (vuelve pastando o en el descanso). Sin fondo va al paso: se cambia en una posta o se lleva tropilla.
- El monte lo frena. Cruza a nado los arroyos, no los ríos grandes. En un paso normal la ropa va seca.
- Domar es a compás, como la vendimia. El redomón a veces corcovea; se amansa andándolo.
- Lleva 40 kilos. Los tuyos pueden seguirte (tropilla) o quedarse. Dormido arriba, te caés.

## Creciente (`src/sim/rios.ts`)

La lluvia sube el agua: los arroyos crecen y bajan en horas, los ríos grandes tardan días. Con creciente el paso está cerrado y hay que esperar o buscar otro.

## Gente y caminos (`src/sim/gente.ts`, `src/sim/cruces.ts`, `src/sim/charla-pais.ts`)

- En cada sitio hay gente con nombre, oficio y opinión. Dan rumbos (descubren el mapa), compran, venden, cambian caballos.
- En el camino se cruza gente: troperos, chasques, mercachifles, familias, matreros y partidas de blandengues. La partida mira si te buscan, si llevás cuero marcado o si montás un caballo ajeno.
- Charrúas y minuanes son pueblos con intereses propios: comercian, avisan, desconfían de quien anda con las partidas.

## El mapa de papel (`src/sim/carta.ts`, `src/arte/carta.ts`)

Todos los lugares y los caminos están desde el principio, con su nombre, para saber a dónde ir. El dibujo del campo (monte, arroyos, cerros) se va completando por donde se anda. No hay marcas de misión: el rumbo lo elige quien juega, con clic o Tab sobre un lugar, y queda en pantalla una flecha con el nombre y las leguas (`m.rumbo`). Al llegar se borra.

## Límites

- Dibujar una zona de suelo: menos de 150 ms, fuera del hilo del juego. Un cuadro nunca pasa de 8 ms por cargar zonas.
- La partida no pasa de 300.000 caracteres. Versión 4; la 2 y la 3 se abren y se convierten.
