# Etapa 16: casa en distintos lugares

## Varios ranchos

- Se pueden tener hasta cuatro, en cualquier campo libre del país. Los muebles y los corrales son de cada uno.
- **Se vive en uno solo.** El primero que se termina es la casa. Para cambiar: ir hasta la puerta del otro, «Ver el rancho», «Vivir acá». Lleva una hora.
- **Se mudan** la pareja, los hijos que están en la casa y los que trabajan para vos. Lo guardado, el perro y los animales quedan donde están: hay que llevarlos.
- No se puede con un baile armado, con alguien reclamando en la puerta ni con una partida en camino.
- El baile, las visitas, la requisa y la familia van a la casa donde se vive. El dueño del campo que alambra va al rancho que tiene en su campo.
- **Los que quedan solos** se gastan igual y no los cuida tu gente: de noche pueden entrar a robar en cualquiera. Se cuenta lo que falta al volver a ese.
- Si se desarma la casa, se pasa a vivir en el primero que quede. Quien hereda sigue en la misma.
- En la carta están todos marcados: donde se vive, con humo y techo rojo.

## De qué se hace

| Rancho | Dónde | Palo | Vara | Paja | Trabajo | Desgaste |
|---|---|---|---|---|---|---|
| Palo y barro | En cualquier lado | 8 | 10 | 16 | 60 s y 4 tragos | normal |
| Terrón | Campo limpio: ni sierra ni bañado | 4 | 7 | 16 | 90 s y 1 trago | un cuarto más |
| Piedra | Sierra | 3 | 6 | 16 | 150 s | la mitad |

El terrón son panes de tierra cortados con el pasto puesto; la piedra va encimada, sin mezcla. Las dos se juntan ahí mismo mientras se trabaja. **[a verificar]** desde cuándo y en qué zonas se usó cada una.

| Qué | Dónde |
|---|---|
| Reglas | `src/sim/obras.ts` (`daLaZona`, `mudarse`), `elHogar` en `src/sim/vivo.ts`, `MANERAS` en `src/sim/numeros.ts` |
| Dibujo | `terron` y `pirca` en `src/arte/iso/telas.ts`, `casaFondo` y `casaFrente` en `tools/arte/iso/campo.ts` |
| Pruebas | `tests/casas-varias.test.ts` |
