# Etapa 10: el alambrado

Estado: **terminada**. Sale de [diseno.md](diseno.md) y de [historia](historia-banda-oriental.md). Lo dudoso lleva **[a verificar]**.

**El campo se cierra.** En 1797 se andaba derecho hasta donde diera el caballo. En 1872 empiezan los hilos, y para 1880 no se va a ningún lado sin pasar una portera. No es un final: es el mismo pago, con otra regla.

## 1. Los años que pasan

- Desde 1829, con la paz hecha, en la puerta de tu rancho o en un fogón se puede **dejar correr los años** hasta marzo de 1872. Se avisa antes qué queda atrás y se confirma dos veces: no se vuelve.
- **Quién sigue:** un nieto o una nieta tuya, con cara, pelo y nombre salidos de tu familia. Sin hijos, sigue alguien que criaste en el rancho. Nadie se queda sin epílogo.
- **El viejo o la vieja del rancho.** Si por la edad da (hasta 85 años), sos vos: te sentás a la puerta, tomás mate y contás lo que está en tu almanaque, mezclado y a tu manera. Si no da, lo cuenta tu hijo. Un día de 1870 y tantos no amanece, y se lo entierra donde quiera la familia.
- **Lo que queda:** el rancho, las tumbas, lo enterrado, la marca, los papeles de la tierra, el apellido y una parte de la fama («¿Usted es de los de…?»). Lo demás se gastó en cuarenta y tres años de guerras que no se juegan; se cuentan en tres renglones.
- También se llega **viviendo**, sin saltar. Todo lo de abajo depende de la fecha, no de haber saltado.

## 2. El alambre

- **Avanza por año:** estancias del litoral y del sur primero; el pago, desde 1874; casi todo hacia 1880. Se ve la obra: postes tirados, rollos, gente cavando.
- **Frena:** a pie se pasa entre los hilos, despacio; a caballo no. Hay porteras (se abren, se cierran; si la dejás abierta, el ganado se va y te la cobran) y se deja libre el camino real.
- **Se corta,** con tenaza, mejor de noche. Se oye. Es delito, y lo arreglan en unos días.
- **Tu tierra.** Con papel, te toca pagar tu parte del medianero o te lo cobran con vacas **[a verificar]**. Sin papel, viene el mayordomo: quedarte de puestero, irte con algo de plata, comprar, o plantarte y perder de a poco. Lo que hayas guardado de 1815 sirve para discutir, no para ganar.
- **Alambrador:** el trabajo nuevo. Cavar el pozo, plantar el poste de coronilla o ñandubay, estirar los hilos y atar los piques; se paga por cuadra. Muchos son vascos y enseñan.

## 3. Las vacas que decían que iban a venir

- **Durham** (colorada, blanca o rosilla), **Hereford** (colorada de cara blanca, desde 1864-65) y **Aberdeen Angus** (negra y mocha de nacimiento). Primero en las cabañas del litoral.
- **Mestizar:** pagar un servicio, comprar un torito o dejar una portera mal cerrada. La cría sale a los dos, y vale más por la carne. La criolla sigue: aguanta la seca y la garrapata; la fina, no tanto.
- **Descornar.** En la yerra, de ternera, con hierro. Es posterior a 1880 en el juego **[fecha a verificar: no se encontró fuente]**. La vaca criolla conserva los cuernos si no la tocás. Nunca aparece antes.
- **El rumor se cierra:** quien lo oyó en 1800 lo cuenta ahora. «Yo dije que las iban a traer. Nadie me creyó.»

## 4. La gente que sobra

- Con el campo cerrado hacen falta menos peones. Agregados y puesteros con lo puesto, en **rancheríos** a la orilla del camino: el juego los muestra con nombre, oficio y bronca, no como decorado.
- **La partida** de Latorre (desde 1876) persigue a quien anda sin trabajo. La papeleta vuelve a valer.
- Trabajos que quedan: alambrar, esquilar, tropear por el camino real, domar. O cuatrerear, que ahora es cortar alambre.

## 5. El libro

En la puerta del rancho, **«Lo que quedó»**: las vidas que jugaste, una por página, con nombre, años, de quién era hija o hijo, qué hizo, dónde está enterrada. Sale del almanaque y de las tumbas, sin puntaje. Se abre cuando se quiera y la vida sigue.

## Lo que cambia solo con el año

Pueblos y departamentos (los 19 salen recién en 1885), Montevideo sin murallas (se tiran desde 1829), bombacha en vez de chiripá para casi todos, y precios. Sin tren dibujado: se lo oye nombrar.

## Fuentes

- Alambrado, pioneros, postes y desocupación: [Arregui, La irrupción del alambrado](https://www.montevideo.com.uy/El-nacimiento-del-Uruguay-moderno/El-proteccionismo-las-primeras-industrias-locales-y-la-irrupcion-del-alambrado-uc916239). El alambre barato llega en los 1860; la importación crece desde 1876, con el Código Rural.
- Estancieros del litoral y mestizaje: [Arregui, El desarrollo ganadero del litoral](https://www.montevideo.com.uy/El-nacimiento-del-Uruguay-moderno/El-desarrollo-ganadero-del-litoral-del-rio-Uruguay-por-iniciativa-de-los-inmigrantes-uc895842).
- Hereford en 1864-65: [El Observador](https://www.elobservador.com.uy/lifestyle/video-genetica-unica-y-alta-productividad-como-son-los-toros-obsequiados-uruguay-china-n6034717/amp). Durham, Angus y Hereford desde 1860-70: [Montevideo Portal](https://www.montevideo.com.uy/El-nacimiento-del-Uruguay-moderno/Las-exportaciones-de-carnes-congeladas-se-volvieron-habituales-en-la-decada-de-1880-uc920342).
- Latorre y los «hombres sueltos»: [El Observador](https://www.elobservador.com.uy/nota/el-gaucho-del-odio-a-la-reivindicacion-201597500).
- Sin fuente todavía: quién pagaba el medianero, cifras de alambre por año, y cuándo se empezó a descornar.

## Cómo se arma

Cuatro piezas nuevas en el mismo reparto de las campañas (`campana.ts`, `paneles-campana.ts`, `elegir-campana.ts`): cada una tiene su estado en `Mundo`, su `src/sim/<pieza>.ts` con las funciones del molde, `tipos-<pieza>.ts`, `paneles-<pieza>.ts`, `elegir-<pieza>.ts`, su arte en `tools/arte/etapa10-<pieza>.ts` y sus pruebas en `tests/<pieza>.test.ts`.

| Pieza | Estado | Hace |
|---|---|---|
| `anos` | `m.anos` | Dejar correr los años, el viejo a la puerta, el apellido, «Lo que quedó», y que el mundo de 1829 en adelante no diga cosas de 1810 |
| `alambre` | `m.alambre` | Trazado, porteras, pasar entre los hilos, cortar, tu tierra, el trabajo de alambrar |
| `razas` | `m.razas` y `Vaca.raza` | Durham, Hereford, Angus, mestizar, descornar, precios, cerrar el rumor |
| `sueltos` | `m.sueltos` | Rancheríos, la partida de Latorre, la papeleta, conchabos, cuatrerear |

**Reglas comunes**

- Todo depende de la fecha (`fecha(m).anio`), no de haber saltado. Antes de 1829 ninguna pieza ofrece, dibuja ni cobra nada, y una partida vieja se abre igual que siempre.
- Números en `numeros-<pieza>.ts`; textos largos en `charla-<pieza>.ts`. Lo guardado se valida entero en `validarX`.
- Lo que se importa arriba de todo no puede dar la vuelta (ver la comprobación de ciclos en las pruebas de tipos). Una pieza no importa `mundo.ts`.
- Archivos compartidos (`tipos.ts`, `guardado.ts`, `mundo.ts`, `charla*.ts`, `Actores.ts`): solo los renglones que hagan falta.

**Lo que se piden entre ellas**

| Función | De | Para |
|---|---|---|
| `saltaron(m): boolean` | `anos.ts` | Si se dejaron correr los años |
| `papelDeTierra(m): boolean` | `anos.ts` | Si la familia tiene papel de la tierra, por la suerte de 1815 o por título |
| `anioAlambre(x, y): number` | `alambre-traza.ts` | Año en que se cierra ese campo |
| `cortarAlambre(m, cerca): boolean` | `alambre.ts` | Corta el tramo más cercano, con lo que se oye. Con un tercer dato en `true`, la tenaza la pone otro |
| `tieneConchabo(m): boolean`, `darConchabo(m, dias, patron): void` | `sueltos.ts` | Trabajar da papeleta de trabajo; la partida la mira |
| `valorPorRaza(v): number` | `razas.ts` | Cuánto multiplica la raza lo que se paga por esa vaca |

## El alambre: cómo quedó, y lo dudoso

- **Trazado:** potreros en todo el país, siempre los mismos. Cada campo se cierra entre 1872 y 1881; la estancia del pago, en 1874. El año anterior se ve la obra. Quedan libres el camino real, el agua, la costa, los pueblos y los rancheríos, y hay una portera por tramo.
- **Porteras:** a pie, un toque; a caballo, manteniendo, sin bajarse. La que queda abierta y lejos se cobra (6 reales) y se paga hablando en cualquier estancia. Por ahí también puede entrar el toro del vecino.
- **Hilos:** a pie se pasa entre medio; el caballo, no. Agachado y con tenaza (en la pulpería desde 1871) se corta. De día se oye más que de noche. Al mes está arreglado.
- **Alambrar:** la cuadrilla paga 7 reales la cuadra, dos por mes: pozo, poste, tirón y atadura. El tirón se suelta a tiempo; de más, el hilo salta. Deja papel de trabajo.
- **Tu tierra:** con papel, viene el medianero: plata, dos vacas o esperar a que se lo cobren. Sin papel, el mayordomo ofrece quedarse de puestero, comprar, irse con plata o plantarse. Plantado se pierde una vaca por mes y a los seis meses hay desalojo. Lo que había en el rancho queda en el pasto.
- **Lo que ya habías levantado** no lo cruza ningún alambre.

Lo dudoso:

- Todos los precios, y que el medianero se pagara a medias antes del Código Rural de 1875 **[a verificar]**.
- El año en que se cerró cada zona es de juego: se sabe el orden general, no el detalle **[a verificar]**.
- Que las cuadrillas fueran sobre todo vascas **[a verificar]**. Los nombres de los capataces son inventados.

## Las razas: cómo quedó, y lo dudoso

- **De dónde salen:** toros en las estancias desde 1860 junto al Uruguay y la costa, hasta 1872 bien adentro; hereford desde 1865. El ganado con dueño de las zonas tiene una parte mestiza que crece con los años.
- **Mestizar:** servicio (20 reales) o torito (90). La cría nace a los nueve meses y «sale a los dos»: mestiza. Otra cruza con el mismo toro la deja pura. Es ternera doce meses.
- **Precio:** mestiza 1,5 y fina 2 veces la criolla, en carne, requisa y deudas.
- **Seca e invierno:** solo sufre la fina sin aguada ni corral cerca; primero enflaquece y recién el mes malo siguiente puede morir.
- **Descornar:** desde 1881, junto al hierro que queda caliente después de una yerra.

Lo dudoso:

- Precios de servicios y toritos, y cuánto más valía la mestiza **[a verificar]**.
- El ritmo del mestizaje por región y por año, y qué años fueron de seca **[a verificar]**: son inventados.
- La fecha del descorne **[a verificar]**.
- La cruza de angus nace mocha, porque el carácter mocho se impone; la cara blanca del hereford, igual **[a verificar en campo de la época]**.

## La gente que sobra: cómo quedó, y lo dudoso

- Doce rancheríos fijos desde 1876, uno a menos de 2 km del pago; crecen hasta 1882 (de 4 a 7 ranchos y de 6 a 10 personas). Gente inventada, con nombres que se repiten entre rancheríos lejanos.
- La partida pide trabajo de marzo de 1876 a 1880: avisa la primera vez; después multa de 12 reales, un mes de obra pública o calabozo. A las mujeres no se lo pide, como la leva **[a verificar]**. La multa, el mes de obra y sus plazos son de juego **[a verificar]**.
- Entre 1829 y 1876 quedó la regla de siempre: la papeleta solo se mira a quien ya da que hablar.
- Dan conchabo (desde 1872): yerra, trigo, esquila, tambo, carneada, arrear con un tropero y la obra pública. No hay doma pagada para otros en el juego.
- Cuatrerear: la salida se arregla de noche y se corta donde haya hilo; la mitad de la carne y el cuero quedan en el rancherío.
- Rancheríos de lata en 1876: la chapa acanalada en el campo oriental tan temprano es **[a verificar]**, igual que la pensión a soldados de la Guerra Grande y del Paraguay.

## Los años: cómo quedó, y lo dudoso

- **El salto:** de 1829 a 1848, en la puerta del rancho propio o junto a un fogón, a pie, si quien juega tendría 50 años o más en 1872. Es la última opción del botón, y además está al pie del almanaque. Pide confirmar dos veces.
- **Quién sigue:** nieto o nieta de 20 a 30, el propio hijo si no pasa de 37, o el hijo de alguien criado en el rancho. Comparte camino con heredar (`relevar`, en `mundo.ts`).
- **El viejo:** a la puerta de 6 a 21, con el almanaque propio contado en primera persona y algún año corrido. Entre 1873 y 1879 no amanece; se elige rancho, árbol o agua, y a los tres días lo entierra la familia.
- **«Lo que quedó»:** en la puerta desde la primera vida anterior, en cualquier año. Una página por vida, hasta 30.
- **Desde 1829:** sin bandos (tampoco el propio), sin murallas ni papeles en los portones; la Ciudadela queda en pie hasta 1877. Bandera de la República. En la ciudad se puede escribir solo contra quien gobierna. Desde 1830 el alcalde es jefe político y los soldados, policías.
- **Desde 1832:** sin tolderías. Si alguien de los que quedaron se cruza en el camino, habla de Salsipuedes. Son pocos, y ya no solo en el norte.
- **Diciembre de 1842:** la ley libera a João, si nadie lo hizo antes.
- **Desde 1850:** otra gente en los puestos del pago, la ciudad y la mesa de juego, con otro nombre, cara y charla. Quien llega viviendo pierde a los que lo seguían y las deudas de entonces.
- **Desde 1860:** bombacha para casi todos. Se decide en un solo lugar (`llevaBombacha`, en `epoca.ts`).

Lo dudoso:

- 1850 como año del cambio de gente es criterio del juego. Lo mismo la edad a la que muere cada uno.
- Desde cuándo la bombacha fue más común que el chiripá **[a verificar]**: se puso 1860.
- Que el cargo de jefe político y el de alcalde no hayan convivido en la ciudad: convivieron, con otra función. Se simplificó **[a verificar]**.
- La Ciudadela como mercado y su demolición en 1877; el San Felipe como nombre de la vieja Casa de Comedias; el gas en los faroles hacia 1857 y las aguas corrientes de 1871 **[a verificar]**.
- Que la separación de los negros en el teatro terminara hacia 1850 **[a verificar]**: seguro terminó más tarde de lo que decía la ley.
- El mes de cada noticia: derribo de murallas (agosto de 1829), abolición en el Cerrito (octubre de 1846), tren a Las Piedras (enero de 1869) y la revolución de las lanzas (1870) **[a verificar]**.
- Desde 1862 la moneda es el peso de cien centésimos. El juego sigue contando en reales, y el pulpero lo dice.
- La Guerra Grande y el sitio de Montevideo se cuentan, no se juegan. En esos años no suben los precios.
