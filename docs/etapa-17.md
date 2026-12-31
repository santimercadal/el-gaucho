# Etapa 17: caza

Los animales nacen con la zona, fuera del pago donde se arranca. El que se caza no vuelve hasta que pasa un año.

## Cómo se caza cada uno

| Animal | Dónde | Cómo |
|---|---|---|
| Ñandú, venado | Campo; el venado también en el bañado | Con boleadoras: cae y hay que carnearlo |
| Tatú, mulita, peludo | Campo. El peludo, de noche; la mulita, de día | A mano y agachado. Asustado corre y se entierra: se lo saca cavando con el facón, 4 segundos |
| Chancho cimarrón | Bañado, y algo en el campo | No dispara del que anda a pie: bufa, embiste derecho y queda cansado. Ahí se le entra con el facón, tres veces. Con lanza, también de frente y a caballo. Boleado, queda quieto un rato |
| Oveja | Majadas de cinco a nueve | A mano. Cerca de los pueblos casi todas tienen dueño, y el botón lo dice |

- **El perro** acorrala al tatú, la mulita y el peludo: a su lado no corren ni se entierran.
- **El chancho lastima:** 16 de salud, menos con las botas puestas, y puede dejar sangrando. Se puede morir de eso.
- **Carnear oveja ajena** a la vista de alguien baja el nombre en ese lugar, la mitad que robar un caballo.
- Sin facón no se carnea ni se agarra.

## Qué se saca **[a verificar]**

| Animal | Carne | Grasa | Cuero chico | Otra cosa |
|---|---|---|---|---|
| Ñandú | 3 | 1 | | 4 plumas |
| Venado | 3 | | 1 | |
| Tatú | 2 | | | |
| Mulita | 1 | | | |
| Peludo | 1 | 1 | | |
| Chancho cimarrón | 4 | 3 | 1 | |
| Oveja | 3 | 1 | 1 | 2 lanas |

## Para qué sirve

- La pulpería compra pluma (2), grasa (2), cuero chico (3) y velas (2), en reales. **[a verificar]**
- **Velas:** dos grasas al lado de un fogón dan tres.
- **Boleadoras:** se retoban tres piedras con un cuero chico, sin gastar uno seco.

| Qué | Dónde |
|---|---|
| Reglas | `src/sim/caza.ts`, `src/sim/fauna-bichos.ts` (cómo se mueven), `src/sim/fauna.ts` (dónde nacen), `src/sim/numeros-caza.ts` |
| Dibujo | `src/arte/iso/animales.ts`, `cueva` en `tools/arte/iso/campo.ts`, artículos en `tools/arte/extras.ts` |
| Pruebas | `tests/caza.test.ts` |
