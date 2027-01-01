# Territorio y mapa

Investigación del 29/12/2026, con resúmenes de búsqueda. **[a verificar]** marca lo que no se confirmó o donde las fuentes no coinciden.

## Cómo se achicó la tierra

| Año | Qué pasó |
|---|---|
| 1777 | San Ildefonso fija una frontera entre España y Portugal que en los hechos nadie respeta del todo |
| 1801 | Portugal se queda con las Misiones Orientales |
| 1819 | Tratado de la Farola: el Cabildo de Montevideo, bajo ocupación, cede tierra del norte (al norte del Arapey según una fuente) a cambio de un faro en la Isla de Flores. Portugal no lo ratificó |
| 1821 | Acta de incorporación como Cisplatina: norte en el Cuareim y la Cuchilla de Santa Ana (hay versiones que dicen Ibicuy **[a verificar]**) |
| 1828 | Nace el Estado independiente, sin límites precisos con Brasil |
| 1851 | Tratado de límites con Brasil, sobre la base de lo que cada uno ocupaba. Queda casi el mapa de hoy |

Los límites que se reclamaban al norte llegaban al río Ibicuy.

## Cómo aparecieron los 19 departamentos

Tu sospecha es correcta: hasta 1828 no estaban todos. Había **nueve**.

| Fecha | Departamentos | Total |
|---|---|---|
| 1816, gobierno de Artigas | Seis en enero: Montevideo, Maldonado, Canelones, San José, Colonia y Soriano **[los nombres, a verificar]**. Después, Cerro Largo y Paysandú | 8 |
| 1825-1828 (según la fuente) | Durazno | 9 |
| Junio de 1837 | Salto, Tacuarembó y Minas (hoy Lavalleja) | 12 |
| 10 de julio de 1856 | Florida | 13 |
| 1880 o 1881 | Río Negro y Rocha | 15 |
| 1884 | Treinta y Tres, Artigas y Rivera | 18 |
| 30 de diciembre de 1885 | Flores | 19 |

Los nueve primeros eran mucho más grandes. Paysandú ocupaba casi todo el norte del río Negro.

## Los litorales

| Litoral | Cómo es | Para qué sirve en el juego |
|---|---|---|
| **Río Uruguay** (oeste) | Puertos de río, monte, cruce a Entre Ríos: Soriano, Mercedes, Paysandú, Belén | Contrabando con el otro lado, desembarco de 1825 |
| **Río de la Plata** (sur) | Colonia y Montevideo | Comercio, ingleses, sitio, política |
| **Océano** (este) | Maldonado, Rocha, sierras, bañados, fuerte de Santa Teresa | Frontera portuguesa por la costa |
| **Frontera seca** (norte y noreste) | Sin río que la marque, poca autoridad, Melo como guardia | Ganado suelto, contrabando, bandos cruzados |

## Pueblos según el año

| Lugar | Fundación |
|---|---|
| Santo Domingo Soriano, Colonia | Anteriores a Montevideo |
| Montevideo | Década de 1720 |
| Maldonado | 1755 |
| San Carlos | 1763 |
| Paysandú | 1772 **[a verificar]** |
| Canelones | 1774 o 1778 |
| San José, Minas | 1783 |
| Mercedes | 1788 **[a verificar]** |
| Rocha | 1793 |
| Melo | 1795 |
| Belén | 1801 |
| Florida | 1809, por traslado de la Villa del Pintado |
| Durazno, Salto | Posteriores a 1811 **[a verificar]** |

En la partida, un pueblo aparece en el mapa cuando se funda. Las postas existen desde 1797. Los caminos reales nacieron de la huella de las carretas, y con creciente había que conocer otros pasos.

## El mapa del juego

**Uruguay entero, con su forma real**, y una franja del otro lado de la frontera, que en 1797 no era una línea.

### Escala propuesta

1 km real = 240 píxeles (15 baldosas). El país mide unos 530 km de norte a sur.

| Tramo | Distancia real | A caballo (140 px/s) | A pie (64 px/s) |
|---|---|---|---|
| Montevideo - Florida | ~100 km | ~3 min | ~6 min |
| Montevideo - Colonia | ~180 km | ~5 min | ~11 min |
| Montevideo - Melo | ~390 km | ~11 min | ~24 min |
| Punta a punta, norte-sur | ~530 km | ~15 min | ~33 min |

Son tiempos en línea recta y sin parar. Con ríos, pasos, cansancio del caballo y noches, cruzar el país lleva entre 30 y 45 minutos (estimación, a ajustar jugando).

### Por qué el caballo es obligatorio

- El mapa es largo a propósito y no hay viaje instantáneo.
- El caballo se cansa: conviene llevar tropilla y cambiar, como se hacía.
- Los ríos se cruzan por los pasos. Con creciente, el paso se cierra y hay que rodear.
- El monte frena al caballo, y por eso sirve para esconderse a pie.

Para que lento no sea aburrido, en el camino pasan cosas: jaurías, partidas, carretas, tormentas, fogones, ganado sin marca.

### Por qué conviene vivir en el medio del campo

La **autoridad** baja con la distancia a los pueblos y guardias. Cerca de Montevideo robar es arriesgado y te buscan. En el medio de la campaña hay más ganado suelto, nadie llega a tiempo y las noticias tardan lo que tarda un jinete. A cambio, se vende lejos y nadie te auxilia.

### Los departamentos en el juego

En 1797 no existen: hay jurisdicciones y pagos. En 1816 aparecen los primeros sobre el mapa, y al llegar a 1828 son nueve. El epílogo muestra cómo se siguió dividiendo hasta los 19.

## Qué implica técnicamente

- El país son unos 100.000 × 127.000 píxeles: no puede ser una imagen. El suelo se **genera por zonas al acercarse**, siempre igual, y se descarta al alejarse. El generador actual ya trabaja por coordenadas del mundo.
- La forma del país, la costa y los ríos grandes pueden salir de **Natural Earth**, datos de dominio público y gratuitos. Los arroyos y pasos se agregan a mano.
- El pago de prueba actual (pulpería, estancia, arroyo) pasa a ser un lugar dentro de ese mapa.

## Fuentes

- [Organización territorial de Uruguay](https://es.wikipedia.org/wiki/Organizaci%C3%B3n_territorial_de_Uruguay)
- [Departamentos de Uruguay](https://uruguay.fandom.com/es/wiki/Anexo:Departamentos_de_Uruguay)
- [Evolución territorial](https://geopoliticaybanderas.wordpress.com/paises/uruguay/uruguay-evolucion-territorial/)
- [Estado Oriental del Uruguay](https://es.wikipedia.org/wiki/Estado_Oriental_del_Uruguay)
- [Misiones Orientales](https://uruguay.fandom.com/es/wiki/Misiones_Orientales)
- [Frontera entre Brasil y Uruguay](https://es.wikipedia.org/wiki/Frontera_entre_Brasil_y_Uruguay)
- [La Redota: caminos, pasos y postas (MEC)](https://www.gub.uy/ministerio-educacion-cultura/sites/ministerio-educacion-cultura/files/documentos/publicaciones/dia_del_patrimonio-revista_2011-_la_redota.pdf)
- [Banda Oriental, poblaciones](https://uruguay.fandom.com/es/wiki/Banda_Oriental)
- [Natural Earth](https://live.osgeo.org/en/overview/naturalearth_overview.html)

## El monte y el viento en el juego

Cada especie tiene su porte para que se reconozca de lejos. Lo que se dibuja y todavía no está confirmado para la Banda Oriental de la época:

- El reparto por zonas: tala y coronilla en el monte de campo, espinillo suelto en la cuchilla, ceibo y sauce contra el agua, ombú solitario, palmera butiá hacia el este. **[a verificar]**
- El sauce de las costas: el llorón es asiático; el criollo tiene la copa menos caída. **[a verificar]**
- La época de flor del ceibo y del espinillo y la de fruto del butiá; en el juego no cambian con el mes. **[a verificar]**
- El viento (`src/sim/viento.ts`) entra casi siempre del sudoeste y va rolando; su fuerza depende del cielo. **[a verificar]**
