# La bolsa, el fabricar y el mapa abierto

Pedido de Santiago: que el inventario se entienda, que un hacha se pueda armar con piedra, palo y cuerda, y saber desde el principio para dónde queda cada pueblo.

## Con las manos (`src/sim/manos.ts`)

- **Piedras:** al pie de cualquier piedra o roca, manteniendo la acción 1,5 s, salen 3.
- **Varas:** sin hacha pero con filo, 3 s junto a un árbol, salen 2. El árbol queda en pie.
- **Filo** es el facón, una piedra o el hacha de piedra. También alcanza para cortar paja.
- De cada lugar se saca una vez cada dos días (`m.cortados`, como los pajonales).

| Se hace | Con | Dónde |
|---|---|---|
| Hacha de piedra | 1 piedra, 1 vara o palo, 1 cuerda | en cualquier lado |
| Lanza | 1 vara o palo, y filo | en cualquier lado |
| Cuerda | 2 de paja | en cualquier lado |
| 3 cuerdas (tientos) | 1 cuero chico, y filo | en cualquier lado |
| Boleadoras | 3 piedras, 1 cuero chico o seco, y filo | en cualquier lado |
| 3 velas | 2 de grasa | junto a un fogón |

El lazo, las botas, el charque, el pañuelo y el poncho siguen como estaban. Todo está en `RECETAS` (`src/sim/numeros.ts`): el panel y las reglas leen de ahí.

**El hacha de piedra** tarda 1,3 s por golpe (la de fierro, 0,8) y aguanta 36: unos siete sauces. Lo que le queda se guarda en `calidad`. Si se tiene la de fierro, se usa esa.

## La bolsa (`src/escenas/ventana-ficha.ts`)

- Un casillero por cosa, con la cantidad y lo que le queda; los vacíos se ven. Arriba, la carga y la marca de cuándo empieza a frenar.
- A la derecha, la ficha de lo elegido: para qué sirve y qué se puede hacer con eso. Abajo, lo que no depende de la cosa.
- **Fabricar (T)** usa el mismo panel: apagado lo que no se puede, y en la ficha cada ingrediente con lo que hay, lo que falta y dónde conseguirlo.
- Las flechas andan por los casilleros; Enter pasa a los botones de la ficha.
- Hay dos talles. El apretado es para 1920×1080 completa, que da 384×216. Si no entra ninguno (el celular), el mismo panel se muestra como lista.

## El mapa

Está en [etapa-4.md](etapa-4.md).

## Acomodar, maleta y alforjas (reglas)

Cada cosa tiene su casillero (`Bulto.lugar`) y se guarda con la partida. Bolsa, caballo, arcón del cuarto o de la casa y pilas del campo se tratan igual (`Donde`):

| Pedido | Qué hace |
|---|---|
| `mover` | `de`, `desde` (casillero), `a`, `hasta` y `cantidad`. Mueve, parte la pila, junta dos iguales (tope 99) o las cambia de lugar. Sin `hasta` busca solo |
| `ordenar` | Junta las pilas y deja todo seguido, por clase |
| `maleta` | Ponérsela o sacársela |
| `caballo` con `alforjas` o `sinAlforjas` | Ponerlas o sacarlas |

`casilleros(m, donde)` (`src/sim/acomodo.ts`) da los casilleros para dibujarlos, o `null` si no se llega. De un arcón ajeno solo se saca.

- **Maleta:** 8 casilleros más. Se compra (14 reales en la pulpería), se fabrica (un cuero seco o una suela, 2 cuerdas y filo) o se encuentra en una casa.
- **Alforjas:** 6 casilleros y 20 kg más para el caballo. Van sobre el recado. Se compran (18 reales, también en la posta) o se encuentran.
- Llenas no se sacan: primero hay que bajar lo que no entra sin ellas.
- **El caballo que se pierde:** si lo roban de noche o lo confiscan a la fuerza por robado, se va con todo y se dice. Si se lo llevan por una deuda, la requisa o una apuesta, o si se da de regalo, la carga y las alforjas quedan (en la bolsa o en el suelo).
- **Al morir:** la maleta queda con el cuerpo. De los caballos que no vuelven al rancho quedan en el suelo las alforjas y lo que aguanta dos años.
- Las partidas de antes (versión 8) abren sin maleta ni alforjas y con todo en el orden en que estaba.

### Lo histórico

- Alforjas: dos bolsas unidas que iban a los costados del animal. Un [vocabulario criollo](https://elarcondelahistoria.com/vocabulario-criollo-abreviado/) las nombra así en la bestia de carga que llevaba el jinete, y dice que la gente de campo usaba árganas (cilindros de cuero abiertos en una punta) como maletas para llevar sus cosas a caballo. El texto no da fecha.
- **[a verificar]** Que se usaran con esos nombres en la Banda Oriental entre 1797 y 1828, y que fueran sobre la parte de atrás del recado.
- **[a verificar]** «Maleta» como bolso que lleva la persona cruzado al cuerpo: no lo confirmamos. En el habla de campo parece más bien una bolsa que iba en el caballo. Se usa por ser el nombre que se entiende.
- **[a verificar]** Los precios, pesos y lugares son de juego.
