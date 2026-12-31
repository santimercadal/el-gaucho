# Etapa 15: monedas y mate

## La plata

- **A la vista:** un renglón debajo de las barras con lo que se lleva y, si se debe, cuánto. Lo que entra o sale se muestra un momento al lado.
- **Monedas:** el real; el peso fuerte, de ocho reales; y la onza de oro, de dieciséis pesos. Están dibujadas en la bolsa y apiladas arriba de la mesa o al lado de la cancha de taba, según lo que se juega.

## El mate

Hace falta yerba (1 real), mate con bombilla (2) y caldera (6). Los vende cualquier pulpero, también fiado; en las casas suele haber yerba. **[a verificar]** los precios. No hay termo: se toma al lado del fuego.

1. Al lado de un fogón prendido, tuyo o del pago, la F pone la caldera. Gasta un trago del chifle.
2. A los 24 minutos de juego (10 segundos) la caldera canta: el agua está a punto.
3. A los 96 hierve. El mate sale quemado y rinde la mitad, salvo que se le eche un trago de agua fría.
4. Cebar gasta una yerba, lleva 20 minutos y da agua, calor, sueño y algo de comida.

**Convidar:** toman todos los que estén cerca del fuego, hasta seis: vecinos, parroquianos, los que te siguen, tu pareja y los conocidos. Cada uno te quiere un poco más, una vez por día. Con el agua hervida toman, pero no suma. Quien te detesta no lo acepta.

La caldera olvidada queda donde está y se guarda con la partida. Si el fuego se apaga, el agua se enfría.

| Qué | Dónde |
|---|---|
| Reglas | `src/sim/mate.ts`, `MATE` en `src/sim/numeros.ts`, `enMonedas` en `src/sim/avisos.ts` |
| Panel | `src/escenas/paneles-mate.ts` |
| Marcador y mesa | `src/escenas/Hud.ts`, `src/escenas/MesaJuego.ts` |
| Dibujo | `tools/arte/extras.ts`, `calderaAlFuego` en `tools/arte/iso/campo.ts` |
| Pruebas | `tests/mate.test.ts` |
