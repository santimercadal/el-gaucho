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
