/* Phaser a medida: solo lo que el juego usa (sin física, audio, tweens, luces ni renderer canvas).
   Si una escena pide algo nuevo de Phaser, se agrega acá. */

// Plugins de escena (cada uno se registra al cargarse).
require('../../node_modules/phaser/src/events/EventEmitter');
require('../../node_modules/phaser/src/cameras/2d/CameraManager');
require('../../node_modules/phaser/src/gameobjects/GameObjectCreator');
require('../../node_modules/phaser/src/gameobjects/GameObjectFactory');
require('../../node_modules/phaser/src/scene/ScenePlugin');
require('../../node_modules/phaser/src/gameobjects/DisplayList');
require('../../node_modules/phaser/src/gameobjects/UpdateList');
require('../../node_modules/phaser/src/time/Clock');
require('../../node_modules/phaser/src/data/DataManagerPlugin');
require('../../node_modules/phaser/src/input/InputPlugin');
require('../../node_modules/phaser/src/loader/LoaderPlugin');

// Objetos de juego.
require('../../node_modules/phaser/src/gameobjects/image/ImageFactory');
require('../../node_modules/phaser/src/gameobjects/graphics/GraphicsFactory');
require('../../node_modules/phaser/src/gameobjects/bitmaptext/static/BitmapTextFactory');
// La lluvia (muchas gotas en un solo dibujo) y el mapa de luces de la noche.
require('../../node_modules/phaser/src/gameobjects/blitter/BlitterFactory');
// Las capas del Hud, para correrlo entero mientras se charla.
require('../../node_modules/phaser/src/gameobjects/layer/LayerFactory');
require('../../node_modules/phaser/src/gameobjects/rendertexture/RenderTextureFactory');

// Tipos de archivo del cargador.
require('../../node_modules/phaser/src/loader/filetypes/ImageFile');
require('../../node_modules/phaser/src/loader/filetypes/AtlasJSONFile');
require('../../node_modules/phaser/src/loader/filetypes/BitmapFontFile');

module.exports = {
  Game: require('../../node_modules/phaser/src/core/Game'),
  Scene: require('../../node_modules/phaser/src/scene/Scene'),
  WEBGL: require('../../node_modules/phaser/src/const').WEBGL,
  TintModes: require('../../node_modules/phaser/src/renderer/TintModes'),
  Scale: require('../../node_modules/phaser/src/scale/const'),
};
