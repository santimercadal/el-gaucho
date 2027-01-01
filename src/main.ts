import motor from 'motor-phaser';
import { P } from './arte/paleta.ts';
import { Campo } from './escenas/Campo.ts';
import { Carga } from './escenas/Carga.ts';
import { Creador } from './escenas/Creador.ts';
import { Inicio } from './escenas/Inicio.ts';
import { prepararSinInternet } from './plataforma/instalar.ts';
import { guardarAlIrse } from './plataforma/partida.ts';
import { vigilarManera } from './plataforma/tacto.ts';
import { conectarPantalla, medirPantalla } from './plataforma/pantalla.ts';

const marco = document.getElementById('juego')!;
const { an, al, zoom } = medirPantalla(marco);

const juego = new motor.Game({
  type: motor.WEBGL,
  parent: marco,
  backgroundColor: `#${(P.linea & 0xffffff).toString(16).padStart(6, '0')}`,
  pixelArt: true,
  banner: false,
  disableContextMenu: true,
  // Sin eventos de ventana: un toque en el campo del nombre no es un toque en el juego.
  input: { keyboard: false, gamepad: false, windowEvents: false },
  scale: { mode: motor.Scale.NONE, width: an, height: al, zoom: zoom / (window.devicePixelRatio || 1), expandParent: false },
  scene: [Carga, Inicio, Creador, Campo],
});

guardarAlIrse();
vigilarManera();
if (import.meta.env.PROD) void prepararSinInternet();
juego.events.once('ready', () => conectarPantalla(juego, marco));

if (import.meta.env.DEV) Object.assign(window, { __juego: juego });
