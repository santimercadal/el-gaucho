/// <reference path="../../node_modules/phaser/types/phaser.d.ts" />
/** Tipos del Phaser recortado (ver motor.cjs). */
declare module 'motor-phaser' {
  const motor: {
    Game: typeof Phaser.Game;
    Scene: typeof Phaser.Scene;
    WEBGL: number;
    TintModes: { MULTIPLY: number; FILL: number };
    Scale: { NONE: number };
  };
  export default motor;
}
